import { z } from "zod";

export const riskProfileSchema = z.object({
  startingCapital: z.number().positive("Starting capital must be positive"),
  currentCapital: z.number().positive("Current capital must be positive"),
  capitalUsedPerLot: z.number().positive("Capital used per lot must be positive"),
  lotSize: z.number().int().positive("Lot size must be a positive integer"),
  defaultStopLossPoints: z.number().nonnegative("Default stop loss points must be positive or zero"),
  defaultRewardRiskRatio: z.number().positive("Default reward:risk ratio must be positive"),
  brokeragePerOrder: z.number().nonnegative("Brokerage must be positive or zero"),
  // Charge settings
  sttRate: z.number().nonnegative(),
  exchangeRate: z.number().nonnegative(),
  gstRate: z.number().nonnegative(),
  sebiRate: z.number().nonnegative(),
  stampDutyRate: z.number().nonnegative(),
  slippagePoints: z.number().nonnegative(),
  // Risk limits
  maxRiskPerTradePct: z.number().positive().max(100),
  maxDailyLossPct: z.number().positive().max(100),
  maxDailyTrades: z.number().int().positive(),
  maxSlHitsPerDay: z.number().int().positive(),
  maxLotsAllowed: z.number().int().positive(),
  // Withdrawal settings
  defaultWithdrawalAmount: z.number().nonnegative(),
  withdrawalFrequencyDays: z.number().int().positive(),
  firstWithdrawalDay: z.number().int().positive(),
  timezone: z.string().default("Asia/Kolkata"),
});

export const tradeSchema = z.object({
  tradeDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format"),
  entryTime: z.string().regex(/^\d{2}:\d{2}$/, "Invalid time format"),
  exitTime: z.string().regex(/^\d{2}:\d{2}$/, "Invalid time format").optional().nullable(),
  isPaper: z.boolean().default(false),
  instrumentType: z.enum(["OPTIONS", "FUTURES"]),
  optionType: z.enum(["CE", "PE"]).nullable().optional(),
  underlyingSymbol: z.string().min(1, "Underlying symbol is required"),
  strikePrice: z.number().nullable().optional(),
  expiryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid expiry date format").nullable().optional(),
  numberOfLots: z.number().int().positive("Number of lots must be positive"),
  entryPrice: z.number().positive("Entry price must be positive"),
  exitPrice: z.number().positive("Exit price must be positive").nullable().optional(),
  stopLossPrice: z.number().positive("Stop loss price must be positive").nullable().optional(),
  targetPrice: z.number().positive("Target price must be positive").nullable().optional(),
  strategyId: z.string().nullable().optional(),
  marketCondition: z.string().nullable().optional(),
  entryReason: z.string().nullable().optional(),
  emotionBefore: z.string().nullable().optional(),
  emotionAfter: z.string().nullable().optional(),
  ruleFollowed: z.boolean().default(true),
  mistakeTags: z.array(z.string()).default([]),
  notes: z.string().nullable().optional(),
});

export const cashflowSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format"),
  amount: z.number().positive("Amount must be positive"),
  description: z.string().nullable().optional(),
});

export const dailyPlanReviewSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format"),
  notes: z.string().nullable().optional(), // general notes
  bestTradeId: z.string().nullable().optional(),
  worstTradeId: z.string().nullable().optional(),
  emotionalPattern: z.string().nullable().optional(),
  actionFocus: z.string().nullable().optional(),
  reflectionAnswer: z.string().nullable().optional(),
});
export type RiskProfileInput = z.infer<typeof riskProfileSchema>;
export type TradeInput = z.infer<typeof tradeSchema>;
export type CashflowInput = z.infer<typeof cashflowSchema>;
export type DailyPlanReviewInput = z.infer<typeof dailyPlanReviewSchema>;
