import { pgTable, text, timestamp, boolean, integer, numeric, date, jsonb } from "drizzle-orm/pg-core";

// Better Auth tables
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("emailVerified").notNull(),
  image: text("image"),
  createdAt: timestamp("createdAt").notNull(),
  updatedAt: timestamp("updatedAt").notNull(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expiresAt").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("createdAt").notNull(),
  updatedAt: timestamp("updatedAt").notNull(),
  ipAddress: text("ipAddress"),
  userAgent: text("userAgent"),
  userId: text("userId").notNull().references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("accountId").notNull(),
  providerId: text("providerId").notNull(),
  userId: text("userId").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("accessToken"),
  refreshToken: text("refreshToken"),
  idToken: text("idToken"),
  expiresAt: timestamp("expiresAt"),
  password: text("password"),
  createdAt: timestamp("createdAt").notNull(),
  updatedAt: timestamp("updatedAt").notNull(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  createdAt: timestamp("createdAt"),
  updatedAt: timestamp("updatedAt"),
});

// Risk Profiles configuration
export const riskProfiles = pgTable("risk_profiles", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  startingCapital: numeric("starting_capital", { precision: 15, scale: 2 }).notNull(),
  currentCapital: numeric("current_capital", { precision: 15, scale: 2 }).notNull(),
  capitalUsedPerLot: numeric("capital_used_per_lot", { precision: 15, scale: 2 }).notNull(),
  lotSize: integer("lot_size").notNull(),
  defaultStopLossPoints: numeric("default_stop_loss_points", { precision: 6, scale: 2 }).notNull(),
  defaultRewardRiskRatio: numeric("default_reward_risk_ratio", { precision: 4, scale: 2 }).notNull(),
  brokeragePerOrder: numeric("brokerage_per_order", { precision: 6, scale: 2 }).notNull(),
  // Additional charges: sttRate, exchangeRate, gstRate, sebiRate, stampDutyRate, slippagePoints
  additionalChargesJson: jsonb("additional_charges_json").notNull(),
  maxRiskPerTradePct: numeric("max_risk_per_trade_pct", { precision: 4, scale: 2 }).notNull(),
  maxDailyLossPct: numeric("max_daily_loss_pct", { precision: 4, scale: 2 }).notNull(),
  maxDailyTrades: integer("max_daily_trades").notNull(),
  maxSlHitsPerDay: integer("max_sl_hits_per_day").notNull(),
  maxLotsAllowed: integer("max_lots_allowed").notNull(),
  defaultWithdrawalAmount: numeric("default_withdrawal_amount", { precision: 15, scale: 2 }).notNull(),
  withdrawalFrequencyDays: integer("withdrawal_frequency_days").notNull(),
  firstWithdrawalDay: integer("first_withdrawal_day").notNull(),
  timezone: text("timezone").default("Asia/Kolkata").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Strategies
export const strategies = pgTable("strategies", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Trading Days
export const tradingDays = pgTable("trading_days", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  date: date("date").notNull(), // YYYY-MM-DD
  startingCapital: numeric("starting_capital", { precision: 15, scale: 2 }).notNull(),
  endingCapital: numeric("ending_capital", { precision: 15, scale: 2 }),
  status: text("status").default("OPEN").notNull(), // OPEN, CLOSED
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Trades
export const trades = pgTable("trades", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  tradingDayId: text("trading_day_id").notNull().references(() => tradingDays.id, { onDelete: "cascade" }),
  tradeDate: date("trade_date").notNull(),
  entryTime: text("entry_time").notNull(), // HH:MM
  exitTime: text("exit_time"), // HH:MM
  isPaper: boolean("is_paper").default(false).notNull(),
  instrumentType: text("instrument_type").notNull(), // OPTIONS, FUTURES
  optionType: text("option_type"), // CE, PE, null
  underlyingSymbol: text("underlying_symbol").notNull(), // NIFTY, BANKNIFTY
  strikePrice: numeric("strike_price", { precision: 10, scale: 2 }),
  expiryDate: date("expiry_date"),
  lotSize: integer("lot_size").notNull(),
  numberOfLots: integer("number_of_lots").notNull(),
  quantity: integer("quantity").notNull(),
  entryPrice: numeric("entry_price", { precision: 10, scale: 2 }).notNull(),
  exitPrice: numeric("exit_price", { precision: 10, scale: 2 }),
  stopLossPrice: numeric("stop_loss_price", { precision: 10, scale: 2 }),
  targetPrice: numeric("target_price", { precision: 10, scale: 2 }),
  plannedRisk: numeric("planned_risk", { precision: 15, scale: 2 }),
  plannedReward: numeric("planned_reward", { precision: 15, scale: 2 }),
  rewardRiskRatio: numeric("reward_risk_ratio", { precision: 5, scale: 2 }),
  strategyId: text("strategy_id").references(() => strategies.id, { onDelete: "set null" }),
  marketCondition: text("market_condition"), // TRENDING_UP, TRENDING_DOWN, RANGEBOUND, VOLATILE
  entryReason: text("entry_reason"),
  emotionBefore: text("emotion_before"),
  emotionAfter: text("emotion_after"),
  ruleFollowed: boolean("rule_followed").default(true).notNull(),
  mistakeTags: jsonb("mistake_tags").notNull(), // array of strings
  notes: text("notes"),
  netPnl: numeric("net_pnl", { precision: 15, scale: 2 }),
  grossPnl: numeric("gross_pnl", { precision: 15, scale: 2 }),
  brokerage: numeric("brokerage", { precision: 15, scale: 2 }),
  charges: numeric("charges", { precision: 15, scale: 2 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Trade Executions (for partial scaling)
export const tradeExecutions = pgTable("trade_executions", {
  id: text("id").primaryKey(),
  tradeId: text("trade_id").notNull().references(() => trades.id, { onDelete: "cascade" }),
  executionTime: text("execution_time").notNull(), // HH:MM
  quantity: integer("quantity").notNull(),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  action: text("action").notNull(), // BUY, SELL
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Trade Screenshots
export const tradeScreenshots = pgTable("trade_screenshots", {
  id: text("id").primaryKey(),
  tradeId: text("trade_id").notNull().references(() => trades.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // BEFORE, AFTER
  imageUrl: text("image_url").notNull(),
  key: text("key").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Daily Reviews
export const dailyReviews = pgTable("daily_reviews", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  tradingDayId: text("trading_day_id").notNull().references(() => tradingDays.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  netPnl: numeric("net_pnl", { precision: 15, scale: 2 }).notNull(),
  numTrades: integer("num_trades").notNull(),
  rulesFollowedCount: integer("rules_followed_count").notNull(),
  rulesBrokenCount: integer("rules_broken_count").notNull(),
  bestTradeId: text("best_trade_id").references(() => trades.id, { onDelete: "set null" }),
  worstTradeId: text("worst_trade_id").references(() => trades.id, { onDelete: "set null" }),
  emotionalPattern: text("emotional_pattern"),
  aiReviewText: text("ai_review_text"),
  actionFocus: text("action_focus"),
  reflectionQuestion: text("reflection_question"),
  reflectionAnswer: text("reflection_answer"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Cash Withdrawals & Expenses
export const cashWithdrawals = pgTable("cash_withdrawals", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  amount: numeric("amount", { precision: 15, scale: 2 }).notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Saved Simulations
export const simulations = pgTable("simulations", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  startingCapital: numeric("starting_capital", { precision: 15, scale: 2 }).notNull(),
  mode: text("mode").notNull(), // FIXED, COMPOUNDING, RISK_PCT
  lotsLimit: integer("lots_limit").notNull(),
  stopLossPoints: numeric("stop_loss_points", { precision: 6, scale: 2 }).notNull(),
  rewardRiskRatio: numeric("reward_risk_ratio", { precision: 4, scale: 2 }).notNull(),
  capitalUsedPerLot: numeric("capital_used_per_lot", { precision: 15, scale: 2 }).notNull(),
  lotSize: integer("lot_size").notNull(),
  brokeragePerOrder: numeric("brokerage_per_order", { precision: 6, scale: 2 }).notNull(),
  ordersPerTrade: integer("orders_per_trade").notNull(),
  otherChargesJson: jsonb("other_charges_json").notNull(),
  withdrawalAmount: numeric("withdrawal_amount", { precision: 15, scale: 2 }).notNull(),
  withdrawalFrequencyDays: integer("withdrawal_frequency_days").notNull(),
  firstWithdrawalDay: integer("first_withdrawal_day").notNull(),
  slippagePoints: numeric("slippage_points", { precision: 6, scale: 2 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Simulation Rows
export const simulationRows = pgTable("simulation_rows", {
  id: text("id").primaryKey(),
  simulationId: text("simulation_id").notNull().references(() => simulations.id, { onDelete: "cascade" }),
  dayNumber: integer("day_number").notNull(),
  tradeSequence: text("trade_sequence").notNull(), // Trade 1, Withdrawal, etc.
  startingCapital: numeric("starting_capital", { precision: 15, scale: 2 }).notNull(),
  lots: integer("lots").notNull(),
  result: text("result"), // WIN, LOSS, null
  grossPnL: numeric("gross_pnl", { precision: 15, scale: 2 }),
  netPnL: numeric("net_pnl", { precision: 15, scale: 2 }),
  brokerage: numeric("brokerage", { precision: 15, scale: 2 }),
  otherCharges: numeric("other_charges", { precision: 15, scale: 2 }),
  withdrawalAmount: numeric("withdrawal_amount", { precision: 15, scale: 2 }),
  endingCapital: numeric("ending_capital", { precision: 15, scale: 2 }).notNull(),
  isWithdrawalRow: boolean("is_withdrawal_row").default(false).notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Cached AI analysis
export const aiAnalyses = pgTable("ai_analyses", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  dateRangeStart: date("date_range_start").notNull(),
  dateRangeEnd: date("date_range_end").notNull(),
  type: text("type").notNull(), // DAILY, WEEKLY
  analysisJson: jsonb("analysis_json").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
