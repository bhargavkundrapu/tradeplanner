import { getOpenRiskProfile } from "@/lib/db-helpers";
import { getServerSession } from "@/lib/session";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ShieldCheck, ShieldAlert, Edit, Info, Compass, HelpCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function RiskRulesPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const riskProfile = await getOpenRiskProfile(session.user.id);
  if (!riskProfile) {
    redirect("/onboarding");
  }

  // Format currency helper
  const formatINRPact = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val);
  };

  const cap = Number(riskProfile.currentCapital);
  const maxLossAmt = cap * (Number(riskProfile.maxDailyLossPct) / 100);
  const maxRiskPerTradeAmt = cap * (Number(riskProfile.maxRiskPerTradePct) / 100);

  const rules = [
    {
      title: "Position Size Limit",
      value: `${riskProfile.maxLotsAllowed} Lots`,
      subText: `Capped at max ${riskProfile.maxLotsAllowed} lots of ${riskProfile.lotSize} shares (Max ${riskProfile.maxLotsAllowed * riskProfile.lotSize} Qty).`,
      description: "Restricts emotional scaling and over-leveraging on option premiums. Capital required is ₹" + (riskProfile.maxLotsAllowed * Number(riskProfile.capitalUsedPerLot)).toLocaleString("en-IN") + ".",
      severity: "CRITICAL",
    },
    {
      title: "Daily Overtrading Filter",
      value: `${riskProfile.maxDailyTrades} Trades`,
      subText: `Maximum of ${riskProfile.maxDailyTrades} entry executions allowed per session.`,
      description: "Enforces a strict cooling-off period to prevent impulse entries, revenge trading, and compounding commission charges.",
      severity: "CRITICAL",
    },
    {
      title: "Daily Drawdown Stop",
      value: `${riskProfile.maxDailyLossPct}% of Capital`,
      subText: `Equal to ₹${maxLossAmt.toLocaleString("en-IN")} maximum daily loss limit.`,
      description: "If your realized net loss today exceeds this threshold, the risk gate warns you immediately. Cease all trading for the day.",
      severity: "CRITICAL",
    },
    {
      title: "Trade Level Risk Cap",
      value: `${riskProfile.maxRiskPerTradePct}% Per Trade`,
      subText: `Equal to ₹${maxRiskPerTradeAmt.toLocaleString("en-IN")} maximum risk budget.`,
      description: "Calculated dynamically based on your stop-loss points. If a proposed SL exceeds this amount, the gate blocks entry.",
      severity: "WARNING",
    },
    {
      title: "Daily Stop-Loss Hit Limit",
      value: `${riskProfile.maxSlHitsPerDay} SL Hits`,
      subText: `Maximum of ${riskProfile.maxSlHitsPerDay} trades closing in loss.`,
      description: "Stops you from trading if you encounter consecutive market invalidations. Prevents fighting market trends.",
      severity: "WARNING",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-100 flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-emerald-500" />
            Safety Risk Rules
          </h1>
          <p className="text-sm text-zinc-400">
            Active guardrails computed dynamically to enforce self-discipline and capital protection.
          </p>
        </div>
        <div>
          <Link
            href="/settings"
            className="flex items-center justify-center gap-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 py-2.5 px-4 text-xs font-semibold text-zinc-200 transition-colors border border-zinc-700 min-h-[44px] sm:min-h-0"
          >
            <Edit className="h-3.5 w-3.5" />
            Adjust Risk Parameters
          </Link>
        </div>
      </div>

      {/* Info Warning Card */}
      <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">
        <div className="flex gap-3">
          <Info className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" />
          <div className="text-xs text-blue-300 leading-normal space-y-1">
            <h4 className="font-bold text-blue-200">How the Risk Gate Works</h4>
            <p>
              When you log a new trade in the journal, our Risk Gate reads these parameters. If your proposed lots, trade risk, or today's logs exceed these values, a <strong>Risk Gate Blocked warning banner</strong> is displayed. You will not be prevented from saving, but you are required to check an acknowledgment box to proceed.
            </p>
          </div>
        </div>
      </div>

      {/* Rules Grid */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {rules.map((rule, idx) => (
          <div key={idx} className="rounded-xl border border-zinc-800 bg-[#09090b] p-5 shadow-sm space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-zinc-200">{rule.title}</h3>
                <span className={`text-[9px] font-bold px-2 py-0.5 rounded border ${
                  rule.severity === "CRITICAL"
                    ? "bg-red-950/20 text-red-400 border-red-900/40"
                    : "bg-amber-950/20 text-amber-400 border-amber-900/40"
                }`}>
                  {rule.severity}
                </span>
              </div>
              <p className="text-lg font-extrabold text-zinc-100">{rule.value}</p>
              <p className="text-xs font-medium text-emerald-400 font-mono">{rule.subText}</p>
              <p className="text-xs text-zinc-400 leading-relaxed font-sans pt-1">
                {rule.description}
              </p>
            </div>
            
            <div className="border-t border-zinc-900 pt-3 flex items-center gap-1.5 text-[10px] text-zinc-500">
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>Enforced for underlying index: NIFTY</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
