import { getKolkataDateStrings, getCashflowSummary } from "@/lib/db-helpers";
import { getServerSession } from "@/lib/session";
import { redirect } from "next/navigation";
import CashflowClient from "./CashflowClient";

export const dynamic = "force-dynamic";

export default async function CashflowPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const userId = session.user.id;

  // Load all withdrawals (from 1970 to 2099)
  const summary = await getCashflowSummary(userId, {
    start: "1970-01-01",
    end: "2099-12-31",
  });

  const { todayStr } = getKolkataDateStrings();

  return (
    <CashflowClient
      initialWithdrawals={summary.withdrawalsList}
      totalWithdrawals={summary.totalWithdrawals}
      totalNetTradingProfits={summary.totalNetTradingProfits}
      netCashflow={summary.netCashflow}
      todayStr={todayStr}
    />
  );
}
