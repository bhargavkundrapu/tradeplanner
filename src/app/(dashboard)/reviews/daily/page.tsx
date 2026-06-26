import { db } from "@/db";
import { trades, dailyReviews, tradingDays } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { getKolkataDateStrings, getDailyStats } from "@/lib/db-helpers";
import { getServerSession } from "@/lib/session";
import { redirect } from "next/navigation";
import DailyReviewClient from "./DailyReviewClient";

export const dynamic = "force-dynamic";

interface DailyReviewPageProps {
  searchParams: Promise<{ date?: string }>;
}

export default async function DailyReviewPage({ searchParams }: DailyReviewPageProps) {
  const { date } = await searchParams;
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const userId = session.user.id;
  const { todayStr } = getKolkataDateStrings();
  const targetDate = date || todayStr;

  // Query trades today
  const tradesToday = await db.query.trades.findMany({
    where: and(eq(trades.userId, userId), eq(trades.tradeDate, targetDate)),
    orderBy: [trades.entryTime],
  });

  // Query existing review today
  const existingReview = await db.query.dailyReviews.findFirst({
    where: and(eq(dailyReviews.userId, userId), eq(dailyReviews.date, targetDate)),
  });

  // Query stats
  const stats = await getDailyStats(userId, targetDate);

  return (
    <DailyReviewPageContent
      initialDate={targetDate}
      tradesToday={tradesToday.map((t) => ({
        id: t.id,
        underlyingSymbol: t.underlyingSymbol,
        optionType: t.optionType,
        strikePrice: t.strikePrice,
        netPnl: t.netPnl,
        entryTime: t.entryTime,
      }))}
      existingReview={existingReview}
      stats={stats}
    />
  );
}

// Small layout wrapper to keep it clean
function DailyReviewPageContent({ initialDate, tradesToday, existingReview, stats }: any) {
  return (
    <DailyReviewClient
      initialDate={initialDate}
      tradesToday={tradesToday}
      existingReview={existingReview}
      stats={stats}
    />
  );
}
