import { db } from "@/db";
import { trades, strategies } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { getServerSession } from "@/lib/session";
import { redirect } from "next/navigation";
import TradesJournalClient from "./TradesJournalClient";

export const dynamic = "force-dynamic";

export default async function TradesPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const userId = session.user.id;

  // Load all trades in reverse chronological order
  const list = await db.query.trades.findMany({
    where: eq(trades.userId, userId),
    orderBy: [desc(trades.tradeDate), desc(trades.entryTime)],
  });

  // Load strategies to map strategy name and pass to filters
  const userStrategies = await db.query.strategies.findMany({
    where: eq(strategies.userId, userId),
  });

  const strategyMap = new Map(userStrategies.map((s) => [s.id, s.name]));

  const mappedTrades = list.map((t) => ({
    ...t,
    strategyName: t.strategyId ? strategyMap.get(t.strategyId) || "Unknown" : "No Strategy",
  }));

  return (
    <TradesJournalClient
      initialTrades={mappedTrades}
      strategies={userStrategies.map((s) => ({ id: s.id, name: s.name }))}
    />
  );
}
