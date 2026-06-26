import { db } from "@/db";
import { trades, strategies, cashWithdrawals } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { getServerSession } from "@/lib/session";
import { redirect } from "next/navigation";
import AnalyticsClient from "./AnalyticsClient";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const userId = session.user.id;

  // Load all trades
  const list = await db.query.trades.findMany({
    where: eq(trades.userId, userId),
    orderBy: [desc(trades.tradeDate), desc(trades.entryTime)],
  });

  // Load strategies
  const userStrategies = await db.query.strategies.findMany({
    where: eq(strategies.userId, userId),
  });

  const strategyMap = new Map(userStrategies.map((s) => [s.id, s.name]));

  const mappedTrades = list.map((t) => ({
    ...t,
    strategyName: t.strategyId ? strategyMap.get(t.strategyId) || "Unknown" : "No Strategy",
  }));

  // Query withdrawals to compute all-time sums
  const withdrawalsList = await db.query.cashWithdrawals.findMany({
    where: eq(cashWithdrawals.userId, userId),
  });
  const totalWithdrawals = withdrawalsList.reduce(
    (acc, curr) => acc + Number(curr.amount),
    0
  );

  return (
    <AnalyticsClient
      tradesList={mappedTrades}
      strategies={userStrategies.map((s) => ({ id: s.id, name: s.name }))}
      totalWithdrawals={totalWithdrawals}
    />
  );
}
