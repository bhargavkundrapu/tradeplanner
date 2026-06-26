import { getOpenRiskProfile } from "@/lib/db-helpers";
import { getServerSession } from "@/lib/session";
import { redirect } from "next/navigation";
import SimulatorClient from "./SimulatorClient";

export const dynamic = "force-dynamic";

export default async function SimulatorPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const riskProfile = await getOpenRiskProfile(session.user.id);
  if (!riskProfile) {
    redirect("/onboarding");
  }

  return <SimulatorClient riskProfile={riskProfile} />;
}
