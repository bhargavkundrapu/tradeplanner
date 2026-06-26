import { db } from "@/db";
import { trades, tradeScreenshots, strategies, riskProfiles } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { getServerSession } from "@/lib/session";
import { redirect, notFound } from "next/navigation";
import TradeDetailsClient from "./TradeDetailsClient";

export const dynamic = "force-dynamic";

interface TradeDetailsPageProps {
  params: Promise<{ id: string }>;
}

export default async function TradeDetailsPage({ params }: TradeDetailsPageProps) {
  const { id } = await params;
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const userId = session.user.id;

  // Load the trade
  const tradeRecord = await db.query.trades.findFirst({
    where: and(eq(trades.id, id), eq(trades.userId, userId)),
  });

  if (!tradeRecord) {
    notFound();
  }

  // Load strategies
  const userStrategies = await db.query.strategies.findMany({
    where: eq(strategies.userId, userId),
  });

  // Load risk profile
  const riskProfileRecord = await db.query.riskProfiles.findFirst({
    where: eq(riskProfiles.userId, userId),
  });

  if (!riskProfileRecord) {
    redirect("/onboarding");
  }

  // Load screenshots
  const screenshotRecords = await db.query.tradeScreenshots.findMany({
    where: eq(tradeScreenshots.tradeId, id),
  });

  return (
    <TradeDetailsClient
      trade={tradeRecord}
      screenshots={screenshotRecords.map((s) => ({
        id: s.id,
        type: s.type,
        imageUrl: s.imageUrl,
      }))}
      strategies={userStrategies.map((s) => ({ id: s.id, name: s.name }))}
      riskProfile={riskProfileRecord}
    />
  );
}
