import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/session";
import { getOpenRiskProfile } from "@/lib/db-helpers";
import DashboardShell from "./DashboardShell";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const riskProfile = await getOpenRiskProfile(session.user.id);
  if (!riskProfile) {
    redirect("/onboarding");
  }

  return (
    <DashboardShell
      user={{
        name: session.user.name,
        email: session.user.email,
      }}
      timezone={riskProfile.timezone}
    >
      {children}
    </DashboardShell>
  );
}
