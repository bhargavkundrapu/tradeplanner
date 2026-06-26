import { db } from "@/db";
import { trades, strategies, aiAnalyses, cashWithdrawals } from "@/db/schema";
import { eq, and, gte, lte, desc } from "drizzle-orm";
import { getKolkataDateStrings, getDrawdownStats, getCashflowSummary } from "@/lib/db-helpers";
import { getServerSession } from "@/lib/session";
import { redirect } from "next/navigation";
import WeeklyReviewClient from "./WeeklyReviewClient";
import { Decimal } from "decimal.js";

export const dynamic = "force-dynamic";

interface WeeklyReviewPageProps {
  searchParams: Promise<{ start?: string; end?: string }>;
}

export default async function WeeklyReviewPage({ searchParams }: WeeklyReviewPageProps) {
  const { start, end } = await searchParams;
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const userId = session.user.id;
  const { weekStartStr, todayStr } = getKolkataDateStrings();

  const rangeStart = start || weekStartStr;
  const rangeEnd = end || todayStr;

  // 1. Query trades in this week range
  const weeklyTrades = await db.query.trades.findMany({
    where: and(
      eq(trades.userId, userId),
      gte(trades.tradeDate, rangeStart),
      lte(trades.tradeDate, rangeEnd)
    ),
  });

  // Load strategy names mapping
  const userStrategies = await db.query.strategies.findMany({
    where: eq(strategies.userId, userId),
  });
  const stratMap = new Map(userStrategies.map((s) => [s.id, s.name]));

  // Calculate weekly stats
  let totalNet = new Decimal(0);
  let totalCharges = new Decimal(0);
  let totalBrokerage = new Decimal(0);
  let ruleFollowingCount = 0;

  const strategyPnLs: Record<string, Decimal> = {};
  const mistakeCounts: Record<string, number> = {};

  weeklyTrades.forEach((t) => {
    totalNet = totalNet.plus(t.netPnl || "0");
    totalCharges = totalCharges.plus(t.charges || "0");
    totalBrokerage = totalBrokerage.plus(t.brokerage || "0");
    if (t.ruleFollowed) ruleFollowingCount++;

    // Strategy group
    const sId = t.strategyId || "none";
    if (!strategyPnLs[sId]) strategyPnLs[sId] = new Decimal(0);
    strategyPnLs[sId] = strategyPnLs[sId].plus(t.netPnl || "0");

    // Mistakes group
    const tags = t.mistakeTags as string[] | undefined;
    if (tags && Array.isArray(tags)) {
      tags.forEach((tag) => {
        mistakeCounts[tag] = (mistakeCounts[tag] || 0) + 1;
      });
    }
  });

  const totalClosed = weeklyTrades.length;
  const disciplineScore = totalClosed > 0 ? (ruleFollowingCount / totalClosed) * 100 : 100;

  // Best & Worst Strategy mapping
  let bestStrategy = "None logged";
  let worstStrategy = "None logged";
  let bestPnl = new Decimal(-9999999);
  let worstPnl = new Decimal(9999999);

  Object.entries(strategyPnLs).forEach(([sId, pnl]) => {
    const sName = stratMap.get(sId) || (sId === "none" ? "No Strategy" : "Unknown");
    if (pnl.greaterThan(bestPnl)) {
      bestPnl = pnl;
      bestStrategy = `${sName} (${pnl.toNumber() >= 0 ? "+" : ""}₹${pnl.toNumber().toFixed(0)})`;
    }
    if (pnl.lessThan(worstPnl)) {
      worstPnl = pnl;
      worstStrategy = `${sName} (₹${pnl.toNumber().toFixed(0)})`;
    }
  });

  // If no strategy recorded at all
  if (Object.keys(strategyPnLs).length === 0) {
    bestStrategy = "No data";
    worstStrategy = "No data";
  }

  // Main mistake
  let mainMistake = "None registered";
  let maxMistakeCount = 0;
  Object.entries(mistakeCounts).forEach(([tag, count]) => {
    if (count > maxMistakeCount) {
      maxMistakeCount = count;
      mainMistake = `${tag} (${count} times)`;
    }
  });

  // Drawdown & Cashflow in week range
  const dd = await getDrawdownStats(userId, { start: rangeStart, end: rangeEnd });
  const cash = await getCashflowSummary(userId, { start: rangeStart, end: rangeEnd });

  // Query cached AI Review & Goal
  const cached = await db.query.aiAnalyses.findFirst({
    where: and(
      eq(aiAnalyses.userId, userId),
      eq(aiAnalyses.dateRangeStart, rangeStart),
      eq(aiAnalyses.dateRangeEnd, rangeEnd),
      eq(aiAnalyses.type, "WEEKLY")
    ),
  });

  const cachedJson = cached?.analysisJson as any;
  const existingGoal = cachedJson?.nextWeekGoal || "";

  return (
    <WeeklyReviewClient
      initialStart={rangeStart}
      initialEnd={rangeEnd}
      tradesCount={totalClosed}
      netPnl={totalNet.toNumber()}
      charges={totalCharges.plus(totalBrokerage).toNumber()}
      withdrawals={cash.totalWithdrawals}
      drawdown={{ max: dd.maxDrawdown, maxPct: dd.maxDrawdownPct }}
      bestStrategy={bestStrategy}
      worstStrategy={worstStrategy}
      mainMistake={mainMistake}
      disciplineScore={disciplineScore}
      existingGoal={existingGoal}
      cachedReview={cachedJson}
    />
  );
}
