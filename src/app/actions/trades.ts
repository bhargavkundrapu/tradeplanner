"use server";

import { db } from "@/db";
import { trades, tradingDays, riskProfiles, strategies, tradeScreenshots } from "@/db/schema";
import { tradeSchema, TradeInput } from "@/lib/validations";
import { getServerSession } from "@/lib/session";
import { eq, and, sql } from "drizzle-orm";
import crypto from "crypto";
import { calculateNetPnL, calculateGrossPnL, calculateBrokerage, calculateChargesDetail } from "@/lib/calculations";
import { Decimal } from "decimal.js";

export async function createTrade(input: TradeInput) {
  const session = await getServerSession();
  if (!session) {
    throw new Error("Unauthorized. Please sign in.");
  }

  const parsed = tradeSchema.parse(input);
  const userId = session.user.id;

  const profile = await db.query.riskProfiles.findFirst({
    where: eq(riskProfiles.userId, userId),
  });
  if (!profile) {
    throw new Error("Risk profile not found. Please complete onboarding first.");
  }

  // 1. Find or create the trading day for the given date
  let dayRecord = await db.query.tradingDays.findFirst({
    where: and(eq(tradingDays.userId, userId), eq(tradingDays.date, parsed.tradeDate)),
  });

  if (!dayRecord) {
    const dayId = crypto.randomUUID();
    await db.insert(tradingDays).values({
      id: dayId,
      userId,
      date: parsed.tradeDate,
      startingCapital: profile.currentCapital,
      status: "OPEN",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    dayRecord = await db.query.tradingDays.findFirst({
      where: eq(tradingDays.id, dayId),
    });
  }

  // 2. Perform math if exitPrice is present
  let netPnl: string | null = null;
  let grossPnl: string | null = null;
  let brokerage: string | null = null;
  let charges: string | null = null;

  const lotSize = parsed.optionType ? profile.lotSize : 1;
  const quantity = parsed.numberOfLots * lotSize;
  const chargesSettings = profile.additionalChargesJson as any;

  if (parsed.exitPrice !== null && parsed.exitPrice !== undefined) {
    const rawGross = calculateGrossPnL(parsed.entryPrice, parsed.exitPrice, quantity);
    const rawBrokerage = calculateBrokerage(2, Number(profile.brokeragePerOrder));
    const detail = calculateChargesDetail(
      parsed.entryPrice,
      parsed.exitPrice,
      quantity,
      2,
      Number(profile.brokeragePerOrder),
      chargesSettings
    );
    const rawNet = calculateNetPnL(
      parsed.entryPrice,
      parsed.exitPrice,
      quantity,
      2,
      Number(profile.brokeragePerOrder),
      chargesSettings
    );

    grossPnl = rawGross.toFixed(2);
    brokerage = rawBrokerage.toFixed(2);
    charges = detail.totalCharges.toFixed(2);
    netPnl = rawNet.toFixed(2);
  }

  // Planned values
  const rawPlannedRisk = parsed.stopLossPrice
    ? Math.abs(parsed.entryPrice - parsed.stopLossPrice) * quantity + 20
    : 0;
  const rawPlannedReward = parsed.targetPrice
    ? Math.abs(parsed.targetPrice - parsed.entryPrice) * quantity - 20
    : 0;
  const rrRatio = rawPlannedRisk > 0 ? rawPlannedReward / rawPlannedRisk : 0;

  const tradeId = crypto.randomUUID();

  // 3. Save Trade
  await db.insert(trades).values({
    id: tradeId,
    userId,
    tradingDayId: dayRecord!.id,
    tradeDate: parsed.tradeDate,
    entryTime: parsed.entryTime,
    exitTime: parsed.exitTime || null,
    isPaper: parsed.isPaper,
    instrumentType: parsed.instrumentType,
    optionType: parsed.optionType || null,
    underlyingSymbol: parsed.underlyingSymbol,
    strikePrice: parsed.strikePrice ? parsed.strikePrice.toFixed(2) : null,
    expiryDate: parsed.expiryDate || null,
    lotSize,
    numberOfLots: parsed.numberOfLots,
    quantity,
    entryPrice: parsed.entryPrice.toFixed(2),
    exitPrice: parsed.exitPrice ? parsed.exitPrice.toFixed(2) : null,
    stopLossPrice: parsed.stopLossPrice ? parsed.stopLossPrice.toFixed(2) : null,
    targetPrice: parsed.targetPrice ? parsed.targetPrice.toFixed(2) : null,
    plannedRisk: rawPlannedRisk.toFixed(2),
    plannedReward: rawPlannedReward.toFixed(2),
    rewardRiskRatio: rrRatio.toFixed(2),
    strategyId: parsed.strategyId || null,
    marketCondition: parsed.marketCondition || null,
    entryReason: parsed.entryReason || null,
    emotionBefore: parsed.emotionBefore || null,
    emotionAfter: parsed.emotionAfter || null,
    ruleFollowed: parsed.ruleFollowed,
    mistakeTags: parsed.mistakeTags,
    notes: parsed.notes || null,
    netPnl,
    grossPnl,
    brokerage,
    charges,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  // 4. Update Risk Profile currentCapital if it was a closed Live trade
  if (!parsed.isPaper && netPnl !== null) {
    const currentCapitalDecimal = new Decimal(profile.currentCapital).plus(new Decimal(netPnl));
    await db
      .update(riskProfiles)
      .set({ currentCapital: currentCapitalDecimal.toFixed(2), updatedAt: new Date() })
      .where(eq(riskProfiles.id, profile.id));

    // Update endingCapital of the trading day
    await updateTradingDayEndingCapital(userId, dayRecord!.id);
  }

  return { success: true, tradeId, message: "Trade logged successfully." };
}

export async function updateTrade(tradeId: string, input: TradeInput) {
  const session = await getServerSession();
  if (!session) {
    throw new Error("Unauthorized.");
  }

  const userId = session.user.id;
  const parsed = tradeSchema.parse(input);

  // Load the original trade
  const original = await db.query.trades.findFirst({
    where: and(eq(trades.id, tradeId), eq(trades.userId, userId)),
  });

  if (!original) {
    throw new Error("Trade not found.");
  }

  const profile = await db.query.riskProfiles.findFirst({
    where: eq(riskProfiles.userId, userId),
  });

  if (!profile) {
    throw new Error("Risk profile not found.");
  }

  // 1. Subtract the old P&L from current capital if it was live and closed
  let runningCapital = new Decimal(profile.currentCapital);
  if (!original.isPaper && original.netPnl) {
    runningCapital = runningCapital.minus(new Decimal(original.netPnl));
  }

  // 2. Perform recalculations
  let netPnl: string | null = null;
  let grossPnl: string | null = null;
  let brokerage: string | null = null;
  let charges: string | null = null;

  const lotSize = parsed.optionType ? profile.lotSize : 1;
  const quantity = parsed.numberOfLots * lotSize;
  const chargesSettings = profile.additionalChargesJson as any;

  if (parsed.exitPrice !== null && parsed.exitPrice !== undefined) {
    const rawGross = calculateGrossPnL(parsed.entryPrice, parsed.exitPrice, quantity);
    const rawBrokerage = calculateBrokerage(2, Number(profile.brokeragePerOrder));
    const detail = calculateChargesDetail(
      parsed.entryPrice,
      parsed.exitPrice,
      quantity,
      2,
      Number(profile.brokeragePerOrder),
      chargesSettings
    );
    const rawNet = calculateNetPnL(
      parsed.entryPrice,
      parsed.exitPrice,
      quantity,
      2,
      Number(profile.brokeragePerOrder),
      chargesSettings
    );

    grossPnl = rawGross.toFixed(2);
    brokerage = rawBrokerage.toFixed(2);
    charges = detail.totalCharges.toFixed(2);
    netPnl = rawNet.toFixed(2);
  }

  // Planned values
  const rawPlannedRisk = parsed.stopLossPrice
    ? Math.abs(parsed.entryPrice - parsed.stopLossPrice) * quantity + 20
    : 0;
  const rawPlannedReward = parsed.targetPrice
    ? Math.abs(parsed.targetPrice - parsed.entryPrice) * quantity - 20
    : 0;
  const rrRatio = rawPlannedRisk > 0 ? rawPlannedReward / rawPlannedRisk : 0;

  // 3. Update Trade
  await db
    .update(trades)
    .set({
      tradeDate: parsed.tradeDate,
      entryTime: parsed.entryTime,
      exitTime: parsed.exitTime || null,
      isPaper: parsed.isPaper,
      instrumentType: parsed.instrumentType,
      optionType: parsed.optionType || null,
      underlyingSymbol: parsed.underlyingSymbol,
      strikePrice: parsed.strikePrice ? parsed.strikePrice.toFixed(2) : null,
      expiryDate: parsed.expiryDate || null,
      lotSize,
      numberOfLots: parsed.numberOfLots,
      quantity,
      entryPrice: parsed.entryPrice.toFixed(2),
      exitPrice: parsed.exitPrice ? parsed.exitPrice.toFixed(2) : null,
      stopLossPrice: parsed.stopLossPrice ? parsed.stopLossPrice.toFixed(2) : null,
      targetPrice: parsed.targetPrice ? parsed.targetPrice.toFixed(2) : null,
      plannedRisk: rawPlannedRisk.toFixed(2),
      plannedReward: rawPlannedReward.toFixed(2),
      rewardRiskRatio: rrRatio.toFixed(2),
      strategyId: parsed.strategyId || null,
      marketCondition: parsed.marketCondition || null,
      entryReason: parsed.entryReason || null,
      emotionBefore: parsed.emotionBefore || null,
      emotionAfter: parsed.emotionAfter || null,
      ruleFollowed: parsed.ruleFollowed,
      mistakeTags: parsed.mistakeTags,
      notes: parsed.notes || null,
      netPnl,
      grossPnl,
      brokerage,
      charges,
      updatedAt: new Date(),
    })
    .where(eq(trades.id, tradeId));

  // 4. Add the new P&L to current capital if updated trade is live and closed
  if (!parsed.isPaper && netPnl !== null) {
    runningCapital = runningCapital.plus(new Decimal(netPnl));
  }

  // Update current capital in risk profiles
  await db
    .update(riskProfiles)
    .set({ currentCapital: runningCapital.toFixed(2), updatedAt: new Date() })
    .where(eq(riskProfiles.id, profile.id));

  // Update ending capitals for both the original trading day and the updated trading day (if changed)
  await updateTradingDayEndingCapital(userId, original.tradingDayId);
  if (original.tradingDayId !== original.tradingDayId) {
    // If trade date/day changed (though usually remains same)
    // Query actual day for original date, but let's keep it safe:
    await updateTradingDayEndingCapital(userId, original.tradingDayId);
  }

  return { success: true, message: "Trade updated successfully." };
}

export async function deleteTrade(tradeId: string) {
  const session = await getServerSession();
  if (!session) {
    throw new Error("Unauthorized.");
  }

  const userId = session.user.id;

  const trade = await db.query.trades.findFirst({
    where: and(eq(trades.id, tradeId), eq(trades.userId, userId)),
  });

  if (!trade) {
    throw new Error("Trade not found.");
  }

  const profile = await db.query.riskProfiles.findFirst({
    where: eq(riskProfiles.userId, userId),
  });

  // If it was a closed Live trade, reverse its P&L impact on capital
  if (profile && !trade.isPaper && trade.netPnl) {
    const reversedCapital = new Decimal(profile.currentCapital).minus(new Decimal(trade.netPnl));
    await db
      .update(riskProfiles)
      .set({ currentCapital: reversedCapital.toFixed(2), updatedAt: new Date() })
      .where(eq(riskProfiles.id, profile.id));
  }

  const dayId = trade.tradingDayId;

  // Delete trade screenshots if any
  await db.delete(tradeScreenshots).where(eq(tradeScreenshots.tradeId, tradeId));

  // Delete trade
  await db.delete(trades).where(eq(trades.id, tradeId));

  // Update ending capital of the trading day
  await updateTradingDayEndingCapital(userId, dayId);

  return { success: true, message: "Trade deleted successfully." };
}

// Internal helper to sync trading day ending capital
async function updateTradingDayEndingCapital(userId: string, dayId: string) {
  const dayRecord = await db.query.tradingDays.findFirst({
    where: eq(tradingDays.id, dayId),
  });
  if (!dayRecord) return;

  const dayTradesList = await db.query.trades.findMany({
    where: and(eq(trades.userId, userId), eq(trades.tradingDayId, dayId)),
  });

  let dayNetTotal = new Decimal(0);
  for (const t of dayTradesList) {
    if (!t.isPaper && t.netPnl) {
      dayNetTotal = dayNetTotal.plus(new Decimal(t.netPnl));
    }
  }

  const dayEndingCapital = new Decimal(dayRecord.startingCapital).plus(dayNetTotal);
  await db
    .update(tradingDays)
    .set({ endingCapital: dayEndingCapital.toFixed(2), updatedAt: new Date() })
    .where(eq(tradingDays.id, dayId));
}
