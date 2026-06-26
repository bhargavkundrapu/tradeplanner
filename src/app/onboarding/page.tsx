import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/session";
import { getOpenRiskProfile } from "@/lib/db-helpers";
import OnboardingForm from "./OnboardingForm";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const riskProfile = await getOpenRiskProfile(session.user.id);
  if (riskProfile) {
    redirect("/");
  }

  return (
    <div className="min-h-screen bg-[#030303] text-zinc-100 flex flex-col justify-center py-6 px-4 sm:px-6 lg:px-8">
      <OnboardingForm />
    </div>
  );
}
