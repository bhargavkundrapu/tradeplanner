import { db } from "@/db";
import { riskProfiles, trades, strategies, tradingDays, dailyReviews, cashWithdrawals } from "@/db/schema";
import { eq, and, gte, lte, desc, asc, sql } from "drizzle-orm";
import { Decimal } from "decimal.js";

// Type definitions
export interface DateRange {
  start: string; // YYYY-MM-DD
  end: string;   // YYYY-MM-DD
}

// Helper to get today's date in Asia/Kolkata timezone
export function getKolkataDateStrings() {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = formatter.formatToParts(new Date());
  const m = parts.find(p => p.type === "month")?.value;
  const d = parts.find(p => p.type === "day")?.value;
  const y = parts.find(p => p.type === "year")?.value;
  
  const todayStr = `${y}-${m}-${d}`;

  // Week start (Monday of the current week)
  const now = new Date();
  const day = now.getDay(); // 0 is Sun, 1 is Mon
  const diff = now.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
  const monday = new Date(now.setDate(diff));
  const mondayParts = formatter.formatToParts(monday);
  const mm = mondayParts.find(p => p.type === "month")?.value;
  const md = mondayParts.find(p => p.type === "day")?.value;
  const my = mondayParts.find(p => p.type === "year")?.value;
  const weekStartStr = `${my}-${mm}-${md}`;

  // Month start
  const monthStartStr = `${y}-${m}-01`;

  return { todayStr, weekStartStr, monthStartStr };
}

// 1. Get Open Risk Profile
export async function getOpenRiskProfile(userId: string) {
  return await db.query.riskProfiles.findFirst({
    where: eq(riskProfiles.userId, userId),
  });
}

// 2. Get Daily Stats for a given date
export async function getDailyStats(userId: string, dateStr: string) {
  const day = await db.query.tradingDays.findFirst({
    where: and(eq(tradingDays.userId, userId), eq(tradingDays.date, dateStr)),
  });

  const dayTrades = await db.query.trades.findMany({
    where: and(eq(trades.userId, userId), eq(trades.tradeDate, dateStr)),
  });

  let netPnlTotal = new Decimal(0);
  let grossPnlTotal = new Decimal(0);
  let brokerageTotal = new Decimal(0);
  let chargesTotal = new Decimal(0);
  let wins = 0;
  let losses = 0;
  let rulesFollowed = 0;
  let rulesBroken = 0;

  for (const t of dayTrades) {
    const net = new Decimal(t.netPnl || "0");
    const gross = new Decimal(t.grossPnl || "0");
    const brok = new Decimal(t.brokerage || "0");
    const chg = new Decimal(t.charges || "0");

    netPnlTotal = netPnlTotal.plus(net);
    grossPnlTotal = grossPnlTotal.plus(gross);
    brokerageTotal = brokerageTotal.plus(brok);
    chargesTotal = chargesTotal.plus(chg);

    if (net.greaterThan(0)) {
      wins++;
    } else if (net.lessThan(0)) {
      losses++;
    }

    if (t.ruleFollowed) {
      rulesFollowed++;
    } else {
      rulesBroken++;
    }
  }

  const totalTrades = dayTrades.length;
  const winRate = totalTrades > 0 ? (wins / totalTrades) * 100 : 0;

  return {
    date: dateStr,
    tradingDayExists: !!day,
    status: day?.status || "NOT_STARTED",
    notes: day?.notes || "",
    startingCapital: day?.startingCapital ? Number(day.startingCapital) : null,
    endingCapital: day?.endingCapital ? Number(day.endingCapital) : null,
    totalTrades,
    netPnl: netPnlTotal.toNumber(),
    grossPnl: grossPnlTotal.toNumber(),
    brokerage: brokerageTotal.toNumber(),
    charges: chargesTotal.toNumber(),
    winRate,
    wins,
    losses,
    rulesFollowed,
    rulesBroken,
  };
}

// 3. Get Recent Trades
export async function getRecentTrades(userId: string, limit: number = 10) {
  const list = await db.query.trades.findMany({
    where: eq(trades.userId, userId),
    orderBy: [desc(trades.tradeDate), desc(trades.entryTime)],
    limit,
  });

  const strats = await db.query.strategies.findMany({
    where: eq(strategies.userId, userId),
  });
  const stratMap = new Map(strats.map(s => [s.id, s.name]));

  return list.map(t => ({
    ...t,
    strategyName: t.strategyId ? stratMap.get(t.strategyId) || "Unknown" : "No Strategy",
  }));
}

// 4. Get Rule Violations in date range
export async function getRuleViolations(userId: string, dateRange: DateRange) {
  const queryTrades = await db.query.trades.findMany({
    where: and(
      eq(trades.userId, userId),
      gte(trades.tradeDate, dateRange.start),
      lte(trades.tradeDate, dateRange.end)
    ),
  });

  const violations = queryTrades.filter(t => !t.ruleFollowed || (t.mistakeTags as string[]).length > 0);

  return violations.map(t => ({
    id: t.id,
    date: t.tradeDate,
    symbol: t.underlyingSymbol,
    optionType: t.optionType,
    strikePrice: t.strikePrice,
    netPnl: t.netPnl ? Number(t.netPnl) : 0,
    mistakes: t.mistakeTags as string[],
    notes: t.notes,
  }));
}

// 5. Get Strategy Performance in date range
export async function getStrategyPerformance(userId: string, strategyId: string | null, dateRange: DateRange) {
  const queryTrades = await db.query.trades.findMany({
    where: and(
      eq(trades.userId, userId),
      strategyId ? eq(trades.strategyId, strategyId) : sql`${trades.strategyId} IS NULL`,
      gte(trades.tradeDate, dateRange.start),
      lte(trades.tradeDate, dateRange.end)
    ),
  });

  let totalNet = new Decimal(0);
  let totalGross = new Decimal(0);
  let totalBrokerage = new Decimal(0);
  let totalCharges = new Decimal(0);
  let wins = 0;
  let losses = 0;

  for (const t of queryTrades) {
    totalNet = totalNet.plus(t.netPnl || "0");
    totalGross = totalGross.plus(t.grossPnl || "0");
    totalBrokerage = totalBrokerage.plus(t.brokerage || "0");
    totalCharges = totalCharges.plus(t.charges || "0");

    if (new Decimal(t.netPnl || "0").greaterThan(0)) {
      wins++;
    } else if (new Decimal(t.netPnl || "0").lessThan(0)) {
      losses++;
    }
  }

  const totalTrades = queryTrades.length;
  const winRate = totalTrades > 0 ? (wins / totalTrades) * 100 : 0;
  const avgWin = wins > 0 ? totalNet.div(wins).toNumber() : 0;
  const avgLoss = losses > 0 ? totalNet.div(losses).toNumber() : 0;
  const expectancy = totalTrades > 0 ? totalNet.div(totalTrades).toNumber() : 0;

  let grossProfits = new Decimal(0);
  let grossLosses = new Decimal(0);
  for (const t of queryTrades) {
    const net = new Decimal(t.netPnl || "0");
    if (net.greaterThan(0)) grossProfits = grossProfits.plus(net);
    else grossLosses = grossLosses.plus(net.abs());
  }
  const profitFactor = grossLosses.greaterThan(0) ? grossProfits.div(grossLosses).toNumber() : grossProfits.greaterThan(0) ? 999 : 0;

  return {
    strategyId,
    totalTrades,
    netPnl: totalNet.toNumber(),
    grossPnl: totalGross.toNumber(),
    brokerage: totalBrokerage.toNumber(),
    charges: totalCharges.toNumber(),
    winRate,
    wins,
    losses,
    avgWin,
    avgLoss,
    expectancy,
    profitFactor,
  };
}

// 6. Get Emotion Performance in date range
export async function getEmotionPerformance(userId: string, dateRange: DateRange) {
  const queryTrades = await db.query.trades.findMany({
    where: and(
      eq(trades.userId, userId),
      gte(trades.tradeDate, dateRange.start),
      lte(trades.tradeDate, dateRange.end)
    ),
  });

  const emotionsMap: Record<string, { tradesCount: number; netPnl: Decimal; wins: number }> = {};

  for (const t of queryTrades) {
    const emo = t.emotionBefore || "UNKNOWN";
    if (!emotionsMap[emo]) {
      emotionsMap[emo] = { tradesCount: 0, netPnl: new Decimal(0), wins: 0 };
    }
    emotionsMap[emo].tradesCount++;
    const netVal = new Decimal(t.netPnl || "0");
    emotionsMap[emo].netPnl = emotionsMap[emo].netPnl.plus(netVal);
    if (netVal.greaterThan(0)) {
      emotionsMap[emo].wins++;
    }
  }

  return Object.entries(emotionsMap).map(([emotion, stats]) => ({
    emotion,
    count: stats.tradesCount,
    netPnl: stats.netPnl.toNumber(),
    winRate: stats.tradesCount > 0 ? (stats.wins / stats.tradesCount) * 100 : 0,
  }));
}

// 7. Get Drawdown Stats in date range
export async function getDrawdownStats(userId: string, dateRange: DateRange) {
  const days = await db.query.tradingDays.findMany({
    where: and(
      eq(tradingDays.userId, userId),
      gte(tradingDays.date, dateRange.start),
      lte(tradingDays.date, dateRange.end),
      eq(tradingDays.status, "CLOSED")
    ),
    orderBy: [tradingDays.date],
  });

  if (days.length === 0) {
    return { maxDrawdown: 0, maxDrawdownPct: 0 };
  }

  let peak = new Decimal(days[0].startingCapital);
  let maxDD = new Decimal(0);
  let maxDDPct = new Decimal(0);

  for (const d of days) {
    const endCap = new Decimal(d.endingCapital || d.startingCapital);
    if (endCap.greaterThan(peak)) {
      peak = endCap;
    }
    const dd = peak.minus(endCap);
    if (dd.greaterThan(maxDD)) {
      maxDD = dd;
    }
    if (peak.greaterThan(0)) {
      const ddPct = dd.div(peak).times(100);
      if (ddPct.greaterThan(maxDDPct)) {
        maxDDPct = ddPct;
      }
    }
  }

  return {
    maxDrawdown: maxDD.toNumber(),
    maxDrawdownPct: maxDDPct.toNumber(),
  };
}

// 8. Get Cashflow Summary in date range
export async function getCashflowSummary(userId: string, dateRange: DateRange) {
  const withdrawalsList = await db.query.cashWithdrawals.findMany({
    where: and(
      eq(cashWithdrawals.userId, userId),
      gte(cashWithdrawals.date, dateRange.start),
      lte(cashWithdrawals.date, dateRange.end)
    ),
  });

  const totalWithdrawals = withdrawalsList.reduce((acc, curr) => acc.plus(curr.amount), new Decimal(0));

  const queryTrades = await db.query.trades.findMany({
    where: and(
      eq(trades.userId, userId),
      gte(trades.tradeDate, dateRange.start),
      lte(trades.tradeDate, dateRange.end)
    ),
  });

  const totalNetProfits = queryTrades.reduce((acc, curr) => acc.plus(curr.netPnl || "0"), new Decimal(0));

  return {
    totalWithdrawals: totalWithdrawals.toNumber(),
    totalNetTradingProfits: totalNetProfits.toNumber(),
    netCashflow: totalNetProfits.minus(totalWithdrawals).toNumber(),
    withdrawalsList: withdrawalsList.map(w => ({
      id: w.id,
      date: w.date,
      amount: Number(w.amount),
      description: w.description,
    })),
  };
}

// Complete dashboard aggregations
export async function getDashboardData(userId: string) {
  const riskProfile = await getOpenRiskProfile(userId);
  if (!riskProfile) return null;

  const { todayStr, weekStartStr, monthStartStr } = getKolkataDateStrings();

  // Load all trades
  const allTrades = await db.query.trades.findMany({
    where: eq(trades.userId, userId),
    orderBy: [asc(trades.tradeDate), asc(trades.entryTime)],
  });

  // 1. Today's P&L
  let netPnlToday = new Decimal(0);
  let tradesTodayCount = 0;
  let slHitsTodayCount = 0;
  for (const t of allTrades) {
    if (t.tradeDate === todayStr) {
      netPnlToday = netPnlToday.plus(t.netPnl || "0");
      tradesTodayCount++;
      // A trade counts as a SL hit if exit price <= stop loss price (for buying) or exit price is a net loss matching SL points
      if (t.netPnl && new Decimal(t.netPnl).lessThan(0)) {
        // Let's assume negative net P&L means a loss, let's treat any loss as potential SL or check exact hit
        // To be safe, if exitPrice is close to or below stopLossPrice
        if (t.exitPrice && t.stopLossPrice && new Decimal(t.exitPrice).lessThanOrEqualTo(new Decimal(t.stopLossPrice))) {
          slHitsTodayCount++;
        }
      }
    }
  }

  // 2. Weekly P&L
  let netPnlThisWeek = new Decimal(0);
  for (const t of allTrades) {
    if (t.tradeDate >= weekStartStr) {
      netPnlThisWeek = netPnlThisWeek.plus(t.netPnl || "0");
    }
  }

  // 3. Monthly P&L
  let netPnlThisMonth = new Decimal(0);
  for (const t of allTrades) {
    if (t.tradeDate >= monthStartStr) {
      netPnlThisMonth = netPnlThisMonth.plus(t.netPnl || "0");
    }
  }

  // 4. Withdrawals
  const withdrawals = await db.query.cashWithdrawals.findMany({
    where: eq(cashWithdrawals.userId, userId),
  });
  const totalWithdrawals = withdrawals.reduce((acc, curr) => acc.plus(curr.amount), new Decimal(0));

  // 5. Adherence & Win Rate
  const totalTrades = allTrades.length;
  let ruleFollowingCount = 0;
  let winningTradesCount = 0;
  for (const t of allTrades) {
    if (t.ruleFollowed) ruleFollowingCount++;
    if (t.netPnl && new Decimal(t.netPnl).greaterThan(0)) winningTradesCount++;
  }
  const winRate = totalTrades > 0 ? (winningTradesCount / totalTrades) * 100 : 0;
  const ruleFollowingScore = totalTrades > 0 ? (ruleFollowingCount / totalTrades) * 100 : 100;

  // 6. Streaks
  let currentStreak = 0;
  let currentStreakType: "WINNING" | "LOSING" | "NEUTRAL" = "NEUTRAL";
  if (totalTrades > 0) {
    // Traverse trades in reverse chronological order
    const reverseTrades = [...allTrades].reverse();
    const firstNet = new Decimal(reverseTrades[0].netPnl || "0");
    if (!firstNet.isZero()) {
      currentStreakType = firstNet.greaterThan(0) ? "WINNING" : "LOSING";
      for (const t of reverseTrades) {
        const net = new Decimal(t.netPnl || "0");
        if (net.isZero()) continue;
        const isWin = net.greaterThan(0);
        if (currentStreakType === "WINNING" && isWin) {
          currentStreak++;
        } else if (currentStreakType === "LOSING" && !isWin) {
          currentStreak++;
        } else {
          break;
        }
      }
    }
  }

  // 7. Drawdown calculations
  const ddStats = await getDrawdownStats(userId, { start: "1970-01-01", end: "2099-12-31" });

  // 8. Daily remaining risk
  // Daily loss limit in rupees = currentCapital * maxDailyLossPct / 100
  const maxLoss = new Decimal(riskProfile.currentCapital).times(new Decimal(riskProfile.maxDailyLossPct).div(100));
  // Remaining = maxLoss - abs(netPnlToday) [if netPnlToday is negative]
  let dailyRiskRemaining = maxLoss;
  if (netPnlToday.lessThan(0)) {
    dailyRiskRemaining = maxLoss.minus(netPnlToday.abs());
  }
  if (dailyRiskRemaining.lessThan(0)) {
    dailyRiskRemaining = new Decimal(0);
  }

  // 9. Equity Curve points
  const equityCurve: { date: string; balance: number }[] = [];
  let cap = new Decimal(riskProfile.startingCapital);
  equityCurve.push({ date: "Start", balance: cap.toNumber() });

  // Group trades by date to plot equity curve day-by-day
  const dailyPnLs: Record<string, Decimal> = {};
  for (const t of allTrades) {
    if (!dailyPnLs[t.tradeDate]) {
      dailyPnLs[t.tradeDate] = new Decimal(0);
    }
    dailyPnLs[t.tradeDate] = dailyPnLs[t.tradeDate].plus(t.netPnl || "0");
  }

  // Group withdrawals by date
  const dailyWithdrawals: Record<string, Decimal> = {};
  for (const w of withdrawals) {
    if (!dailyWithdrawals[w.date]) {
      dailyWithdrawals[w.date] = new Decimal(0);
    }
    dailyWithdrawals[w.date] = dailyWithdrawals[w.date].plus(w.amount);
  }

  // Merge dates chronologically
  const allDates = Array.from(new Set([...Object.keys(dailyPnLs), ...Object.keys(dailyWithdrawals)])).sort();
  for (const d of allDates) {
    const pnl = dailyPnLs[d] || new Decimal(0);
    const wd = dailyWithdrawals[d] || new Decimal(0);
    cap = cap.plus(pnl).minus(wd);
    equityCurve.push({ date: d, balance: cap.toNumber() });
  }

  // 10. Strategy performance list
  const strats = await db.query.strategies.findMany({
    where: eq(strategies.userId, userId),
  });
  const stratMap = new Map(strats.map(s => [s.id, s.name]));
  
  const strategyStatsMap: Record<string, { name: string; tradesCount: number; netPnl: Decimal; wins: number }> = {};
  for (const t of allTrades) {
    const sId = t.strategyId || "none";
    const name = stratMap.get(sId) || "No Strategy";
    if (!strategyStatsMap[sId]) {
      strategyStatsMap[sId] = { name, tradesCount: 0, netPnl: new Decimal(0), wins: 0 };
    }
    strategyStatsMap[sId].tradesCount++;
    const net = new Decimal(t.netPnl || "0");
    strategyStatsMap[sId].netPnl = strategyStatsMap[sId].netPnl.plus(net);
    if (net.greaterThan(0)) {
      strategyStatsMap[sId].wins++;
    }
  }
  const strategyPerformance = Object.values(strategyStatsMap).map(s => ({
    name: s.name,
    trades: s.tradesCount,
    netPnl: s.netPnl.toNumber(),
    winRate: s.tradesCount > 0 ? (s.wins / s.tradesCount) * 100 : 0,
  })).sort((a, b) => b.netPnl - a.netPnl);

  // 11. Top repeated mistakes
  const mistakeCounts: Record<string, number> = {};
  for (const t of allTrades) {
    const tags = t.mistakeTags as string[] | undefined;
    if (tags && Array.isArray(tags)) {
      for (const tag of tags) {
        mistakeCounts[tag] = (mistakeCounts[tag] || 0) + 1;
      }
    }
  }
  const mistakes = Object.entries(mistakeCounts).map(([tag, count]) => ({
    tag,
    count,
  })).sort((a, b) => b.count - a.count);

  // 12. Recent Trades
  const recentTrades = await getRecentTrades(userId, 5);

  // 13. Latest AI Review Text
  const latestReview = await db.query.dailyReviews.findFirst({
    where: eq(dailyReviews.userId, userId),
    orderBy: [desc(dailyReviews.date)],
  });

  return {
    capital: {
      starting: Number(riskProfile.startingCapital),
      current: Number(riskProfile.currentCapital),
      available: Number(riskProfile.currentCapital), // simplified as available capital equal to current
    },
    todayStr,
    netPnlToday: netPnlToday.toNumber(),
    netPnlThisWeek: netPnlThisWeek.toNumber(),
    netPnlThisMonth: netPnlThisMonth.toNumber(),
    totalWithdrawals: totalWithdrawals.toNumber(),
    winRate,
    ruleFollowingScore,
    dailyRiskRemaining: dailyRiskRemaining.toNumber(),
    tradesTodayCount,
    slHitsTodayCount,
    currentStreak,
    currentStreakType,
    drawdown: {
      max: ddStats.maxDrawdown,
      maxPct: ddStats.maxDrawdownPct,
    },
    latestAiReview: latestReview?.aiReviewText || "No AI review generated yet. Complete a daily review to generate your first AI report.",
    equityCurve,
    recentTrades,
    strategyPerformance,
    mistakes,
    riskProfileSettings: {
      maxDailyTrades: riskProfile.maxDailyTrades,
      maxSlHitsPerDay: riskProfile.maxSlHitsPerDay,
    }
  };
}
