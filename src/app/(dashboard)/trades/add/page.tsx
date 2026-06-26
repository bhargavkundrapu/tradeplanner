import { db } from "@/db";
import { strategies } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getDashboardData, getOpenRiskProfile } from "@/lib/db-helpers";
import AddTradeForm from "./AddTradeForm";
import { getServerSession } from "@/lib/session";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function AddTradePage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const activeStrategies = await db.query.strategies.findMany({
    where: eq(strategies.userId, session.user.id),
  });

  const dashboardData = await getDashboardData(session.user.id);
  const riskProfile = await getOpenRiskProfile(session.user.id);

  if (!riskProfile || !dashboardData) {
    redirect("/onboarding");
  }

  return (
    <AddTradeForm
      strategies={activeStrategies.map((s) => ({ id: s.id, name: s.name }))}
      riskProfile={riskProfile}
      dashboardData={dashboardData}
    />
  );
}
