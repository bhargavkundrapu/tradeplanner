import { Decimal } from "decimal.js";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";
import { eq } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";

const databaseUrl = process.env.DATABASE_URL;
const allowedEmail = process.env.ALLOWED_EMAIL || "trader@example.com";

if (!databaseUrl) {
  console.error("DATABASE_URL is required to run seed script.");
  process.exit(1);
}

const sql = neon(databaseUrl);
const db = drizzle({ client: sql, schema });

async function seed() {
  console.log("Seeding started...");

  // 1. Clean old seed data (Optional but good for fresh runs)
  // Deleting user cascades to other tables
  const existingUser = await db.query.user.findFirst({
    where: (u, { eq }) => eq(u.email, allowedEmail),
  });

  if (existingUser) {
    console.log(`User ${allowedEmail} already exists. Deleting to re-seed...`);
    await db.delete(schema.user).where(eq(schema.user.email, allowedEmail));
  }

  // 2. Insert User
  // Dynamically hash password using Better Auth's native scrypt algorithm
  const passwordHash = await hashPassword("password123");
  const userId = "seed_user_id";

  await db.insert(schema.user).values({
    id: userId,
    name: "Nifty Trader",
    email: allowedEmail,
    emailVerified: true,
    image: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  await db.insert(schema.account).values({
    id: "seed_account_id",
    accountId: allowedEmail,
    providerId: "email",
    userId: userId,
    password: passwordHash,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  console.log(`Created user: ${allowedEmail} with password: password123`);

  // 3. Insert Risk Profile
  await db.insert(schema.riskProfiles).values({
    id: "seed_risk_profile_id",
    userId: userId,
    startingCapital: "100000.00",
    currentCapital: "100000.00",
    capitalUsedPerLot: "25000.00",
    lotSize: 75,
    defaultStopLossPoints: "15.00",
    defaultRewardRiskRatio: "2.00",
    brokeragePerOrder: "20.00",
    additionalChargesJson: {
      sttRate: 0.000625,
      exchangeRate: 0.000505,
      gstRate: 0.18,
      sebiRate: 0.000001,
      stampDutyRate: 0.00003,
      slippagePoints: 0.1,
    },
    maxRiskPerTradePct: "2.00", // 2% risk per trade (Rs 2,000 on 1L capital)
    maxDailyLossPct: "5.00",    // 5% max daily loss (Rs 5,000)
    maxDailyTrades: 4,
    maxSlHitsPerDay: 2,
    maxLotsAllowed: 4,          // max 4 lots (1L / 25k = 4 lots max capacity)
    defaultWithdrawalAmount: "10000.00",
    withdrawalFrequencyDays: 10,
    firstWithdrawalDay: 36,
    timezone: "Asia/Kolkata",
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  console.log("Risk profile created.");

  // 4. Insert Strategies
  const strat1 = { id: "strat_orb", name: "ORB Breakout", description: "Opening Range Breakout inside first 15 mins", userId, isActive: true };
  const strat2 = { id: "strat_vwap", name: "VWAP Pullback", description: "Buying option at VWAP support with trend", userId, isActive: true };
  const strat3 = { id: "strat_selling", name: "Option Selling", description: "Intraday theta decay selling", userId, isActive: true };
  
  await db.insert(schema.strategies).values([strat1, strat2, strat3]);
  console.log("Strategies created.");

  // 5. Insert Trading Days & Trades
  // Let's create two closed trading days: June 24 and June 25, 2026.
  // Day 1: June 24, 2026
  const day1Id = "day_20260624";
  await db.insert(schema.tradingDays).values({
    id: day1Id,
    userId,
    date: "2026-06-24",
    startingCapital: "100000.00",
    endingCapital: "103280.00",
    status: "CLOSED",
    notes: "Good start, followed rules perfectly. Took two trades, both in ORB strategy.",
  });

  // Day 1 - Trade 1: Winner
  // NIFTY 23500 CE, buy 150, sell 180, 2 lots (150 qty)
  // Gross P&L = (180 - 150) * 150 = 4500
  // Brokerage = 2 orders * 20 = 40
  // Charges: buy_val = 22500, sell_val = 27000, total_val = 49500
  // stt = 27000 * 0.000625 = 16.875
  // exchange = 49500 * 0.000505 = 24.9975
  // gst = (40 + 24.9975) * 0.18 = 11.6995
  // sebi = 49500 * 0.000001 = 0.0495
  // stamp = 22500 * 0.00003 = 0.675
  // slippage = 0.1 * 150 = 15.0
  // total charges = 16.875 + 24.9975 + 11.6995 + 0.0495 + 0.675 + 15.0 = 69.2965
  // Net PnL = 4500 - 40 - 69.2965 = 4390.70
  await db.insert(schema.trades).values({
    id: "trade_1",
    userId,
    tradingDayId: day1Id,
    tradeDate: "2026-06-24",
    entryTime: "09:20",
    exitTime: "09:45",
    isPaper: false,
    instrumentType: "OPTIONS",
    optionType: "CE",
    underlyingSymbol: "NIFTY",
    strikePrice: "23500.00",
    expiryDate: "2026-06-25",
    lotSize: 75,
    numberOfLots: 2,
    quantity: 150,
    entryPrice: "150.00",
    exitPrice: "180.00",
    stopLossPrice: "135.00", // 15 points SL
    targetPrice: "180.00",   // 30 points Target (1:2 RR)
    plannedRisk: "2290.00",  // 15 * 150 = 2250 + charges
    plannedReward: "4460.00", // 30 * 150 = 4500 - charges
    rewardRiskRatio: "2.00",
    strategyId: "strat_orb",
    marketCondition: "TRENDING_UP",
    entryReason: "Opening range broke to upside with high volume.",
    emotionBefore: "CALM",
    emotionAfter: "SATISFIED",
    ruleFollowed: true,
    mistakeTags: [],
    notes: "Target hit cleanly. Disciplined entry and exit.",
    netPnl: "4390.70",
    grossPnl: "4500.00",
    brokerage: "40.00",
    charges: "69.30",
  });

  // Day 1 - Trade 2: Loser
  // NIFTY 23600 PE, buy 120, sell 110 (manual exit), 2 lots (150 qty)
  // Gross P&L = (110 - 120) * 150 = -1500
  // Brokerage = 2 orders * 20 = 40
  // Charges: buy_val = 18000, sell_val = 16500, total_val = 34500
  // stt = 16500 * 0.000625 = 10.3125
  // exchange = 34500 * 0.000505 = 17.4225
  // gst = (40 + 17.4225) * 0.18 = 10.336
  // sebi = 34500 * 0.000001 = 0.0345
  // stamp = 18000 * 0.00003 = 0.54
  // slippage = 15.0
  // total charges = 53.645
  // Net PnL = -1500 - 40 - 53.645 = -1593.65
  await db.insert(schema.trades).values({
    id: "trade_2",
    userId,
    tradingDayId: day1Id,
    tradeDate: "2026-06-24",
    entryTime: "11:15",
    exitTime: "11:30",
    isPaper: false,
    instrumentType: "OPTIONS",
    optionType: "PE",
    underlyingSymbol: "NIFTY",
    strikePrice: "23600.00",
    expiryDate: "2026-06-25",
    lotSize: 75,
    numberOfLots: 2,
    quantity: 150,
    entryPrice: "120.00",
    exitPrice: "110.00",
    stopLossPrice: "105.00", // 15 points SL
    targetPrice: "150.00",
    plannedRisk: "2290.00",
    plannedReward: "4460.00",
    rewardRiskRatio: "2.00",
    strategyId: "strat_orb",
    marketCondition: "RANGEBOUND",
    entryReason: "False breakout of range high.",
    emotionBefore: "CALM",
    emotionAfter: "NEUTRAL",
    ruleFollowed: true,
    mistakeTags: [],
    notes: "Exited early because momentum died. Good exit, saved 5 points.",
    netPnl: "-1593.65",
    grossPnl: "-1500.00",
    brokerage: "40.00",
    charges: "53.65",
  });

  // Day 2: June 25, 2026
  const day2Id = "day_20260625";
  await db.insert(schema.tradingDays).values({
    id: day2Id,
    userId,
    date: "2026-06-25",
    startingCapital: "102797.05",
    endingCapital: "98320.00",
    status: "CLOSED",
    notes: "Broke rules today. FOMO entry led to a bad trade, and then overtraded to make back losses.",
  });

  // Day 2 - Trade 3: Loser with rule break (FOMO entry)
  // NIFTY 23550 CE, buy 150, sell 120 (SL hit), 2 lots
  // Gross P&L = (120 - 150) * 150 = -4500
  // Brokerage = 40
  // Charges = 65.50
  // Net = -4605.50
  await db.insert(schema.trades).values({
    id: "trade_3",
    userId,
    tradingDayId: day2Id,
    tradeDate: "2026-06-25",
    entryTime: "10:30",
    exitTime: "10:55",
    isPaper: false,
    instrumentType: "OPTIONS",
    optionType: "CE",
    underlyingSymbol: "NIFTY",
    strikePrice: "23550.00",
    expiryDate: "2026-07-02",
    lotSize: 75,
    numberOfLots: 2,
    quantity: 150,
    entryPrice: "150.00",
    exitPrice: "120.00",
    stopLossPrice: "135.00",
    targetPrice: "180.00",
    plannedRisk: "2290.00",
    plannedReward: "4460.00",
    rewardRiskRatio: "2.00",
    strategyId: "strat_vwap",
    marketCondition: "VOLATILE",
    entryReason: "Chased a candle without proper pullback confirmation.",
    emotionBefore: "ANXIOUS",
    emotionAfter: "ANGRY",
    ruleFollowed: false,
    mistakeTags: ["FOMO entry", "Moved stop-loss"],
    notes: "Broke my stop loss rule and moved it down. Paid the price.",
    netPnl: "-4605.50",
    grossPnl: "-4500.00",
    brokerage: "40.00",
    charges: "65.50",
  });

  // Daily review for June 24
  await db.insert(schema.dailyReviews).values({
    id: "review_20260624",
    userId,
    tradingDayId: day1Id,
    date: "2026-06-24",
    netPnl: "2797.05", // 4390.70 - 1593.65 = 2797.05
    numTrades: 2,
    rulesFollowedCount: 2,
    rulesBrokenCount: 0,
    bestTradeId: "trade_1",
    worstTradeId: "trade_2",
    emotionalPattern: "Remained calm and composed.",
    aiReviewText: "Excellent performance today. Both trades were taken with rules followed and aligned to the ORB strategy. A clean 1:2 winner covered the minor loss. Adherence was 100%.",
    actionFocus: "Continue waiting for high volume breakouts.",
    reflectionQuestion: "What did you feel when the second trade started stalling?",
    reflectionAnswer: "I felt a bit impatient but exited manually as momentum was dead, which was a good decision.",
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  // Daily review for June 25
  await db.insert(schema.dailyReviews).values({
    id: "review_20260625",
    userId,
    tradingDayId: day2Id,
    date: "2026-06-25",
    netPnl: "-4605.50",
    numTrades: 1,
    rulesFollowedCount: 0,
    rulesBrokenCount: 2,
    bestTradeId: null,
    worstTradeId: "trade_3",
    emotionalPattern: "Felt anxious before entry and angry after stop-loss hit.",
    aiReviewText: "Rule violation detected today. You chased a volatile market (FOMO entry) and failed to respect your initial stop-loss price. This resulted in a drawdown of 4.6%. Next session must prioritize strict risk limits.",
    actionFocus: "Accept stop loss targets immediately without moving them.",
    reflectionQuestion: "Why did you choose to move the stop loss down instead of taking the exit?",
    reflectionAnswer: "I was hoping for a quick rebound and didn't want to accept a loss on a FOMO entry.",
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  console.log("Mock daily reviews created.");
  console.log("Seeding completed successfully!");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seeding failed: ", err);
    process.exit(1);
  });
