import { db } from "@/db";
import { strategies } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getOpenRiskProfile } from "@/lib/db-helpers";
import { getServerSession } from "@/lib/session";
import { redirect } from "next/navigation";
import SettingsClient from "./SettingsClient";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const userId = session.user.id;

  const riskProfile = await getOpenRiskProfile(userId);
  if (!riskProfile) {
    redirect("/onboarding");
  }

  // Load all user strategies
  const userStrategies = await db.query.strategies.findMany({
    where: eq(strategies.userId, userId),
  });

  return (
    <SettingsClient
      riskProfile={riskProfile}
      strategiesList={userStrategies}
    />
  );
}
