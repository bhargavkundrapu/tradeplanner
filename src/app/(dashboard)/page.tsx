import React from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/session";
import { getDashboardData } from "@/lib/db-helpers";
import Link from "next/link";
import {
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  PlusCircle,
  PlayCircle,
  HelpCircle,
  Flame,
  ShieldAlert,
  Percent,
  CheckCircle2,
  CalendarDays,
  Target,
  Frown,
} from "lucide-react";
import EquityChart from "./_components/EquityChart";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const data = await getDashboardData(session.user.id);
  if (!data) {
    redirect("/onboarding");
  }

  // Format currency helper
  const formatINR = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);
  };

  const formatINRPact = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val);
  };

  const isProfitToday = data.netPnlToday >= 0;
  const isProfitWeek = data.netPnlThisWeek >= 0;
  const isProfitMonth = data.netPnlThisMonth >= 0;

  // Compile active warnings based on limits
  const warnings: string[] = [];
  const rules = data.riskProfileSettings;

  if (data.tradesTodayCount >= rules.maxDailyTrades) {
    warnings.push(`Daily trade limit reached: Taken ${data.tradesTodayCount} of max ${rules.maxDailyTrades} trades.`);
  } else if (data.tradesTodayCount >= rules.maxDailyTrades - 1 && rules.maxDailyTrades > 1) {
    warnings.push(`Warning: You have only 1 daily trade remaining.`);
  }

  if (data.slHitsTodayCount >= rules.maxSlHitsPerDay) {
    warnings.push(`Daily stop-loss limit hit: ${data.slHitsTodayCount} SL hit(s) today. Avoid taking further trades.`);
  }

  if (data.drawdown.maxPct >= 10) {
    warnings.push(`Critical drawdown warning: Maximum historical drawdown has hit ${data.drawdown.maxPct.toFixed(1)}%. Protect capital.`);
  }

  if (data.ruleFollowingScore < 80 && data.recentTrades.length > 0) {
    warnings.push(`Discipline score is critical (${data.ruleFollowingScore.toFixed(0)}%). Review your mistakes to prevent revenge trading.`);
  }

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl text-zinc-100">
            Welcome Back, {session.user.name.split(" ")[0]}
          </h1>
          <p className="text-sm text-zinc-400">
            Tracking discipline, managing options risk, and analyzing trade execution.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/trades/add"
            className="flex items-center justify-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 py-2 px-4 text-sm font-semibold text-white transition-colors min-h-[44px] sm:min-h-0"
          >
            <PlusCircle className="h-4 w-4" />
            Quick Add Trade
          </Link>
          <Link
            href="/simulator"
            className="flex items-center justify-center gap-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 py-2 px-4 text-sm font-semibold text-white transition-colors border border-zinc-700 min-h-[44px] sm:min-h-0"
          >
            <PlayCircle className="h-4 w-4" />
            Run Simulation
          </Link>
        </div>
      </div>

      {/* Risk Alert Banner */}
      {warnings.length > 0 && (
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-amber-400">Risk Gate Alerts</h4>
              <ul className="list-disc list-inside text-xs text-amber-300/90 space-y-1">
                {warnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Available Capital */}
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-5 shadow-sm">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Available Capital</span>
            <Target className="h-4 w-4 text-zinc-500" />
          </div>
          <div className="text-2xl font-bold tracking-tight text-zinc-100">
            {formatINRPact(data.capital.available)}
          </div>
          <p className="text-[10px] text-zinc-500 mt-1">
            Starting capital: {formatINRPact(data.capital.starting)}
          </p>
        </div>

        {/* Net P&L Today */}
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-5 shadow-sm">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Net P&L Today</span>
            {isProfitToday ? (
              <TrendingUp className="h-4 w-4 text-emerald-500" />
            ) : (
              <TrendingDown className="h-4 w-4 text-red-500" />
            )}
          </div>
          <div className={`text-2xl font-bold tracking-tight ${isProfitToday ? "text-emerald-500" : "text-red-500"}`}>
            {data.netPnlToday >= 0 ? "+" : ""}
            {formatINR(data.netPnlToday)}
          </div>
          <p className="text-[10px] text-zinc-500 mt-1">
            Trades today: {data.tradesTodayCount}
          </p>
        </div>

        {/* Net P&L This Week */}
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-5 shadow-sm">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Net P&L This Week</span>
            {isProfitWeek ? (
              <TrendingUp className="h-4 w-4 text-emerald-500" />
            ) : (
              <TrendingDown className="h-4 w-4 text-red-500" />
            )}
          </div>
          <div className={`text-2xl font-bold tracking-tight ${isProfitWeek ? "text-emerald-500" : "text-red-500"}`}>
            {data.netPnlThisWeek >= 0 ? "+" : ""}
            {formatINR(data.netPnlThisWeek)}
          </div>
          <p className="text-[10px] text-zinc-500 mt-1">
            This Month: <span className={isProfitMonth ? "text-emerald-500" : "text-red-500"}>{data.netPnlThisMonth >= 0 ? "+" : ""}{formatINRPact(data.netPnlThisMonth)}</span>
          </p>
        </div>

        {/* Adherence & Win Rate */}
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-5 shadow-sm">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Win Rate & Discipline</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-zinc-100">
              {data.winRate.toFixed(1)}%
            </span>
            <span className="text-xs text-zinc-500 font-medium">Win Rate</span>
          </div>
          <div className="text-[10px] text-zinc-500 mt-1 flex justify-between items-center">
            <span>Discipline Score:</span>
            <span className={`font-semibold ${data.ruleFollowingScore >= 80 ? "text-emerald-400" : "text-amber-400"}`}>
              {data.ruleFollowingScore.toFixed(0)}%
            </span>
          </div>
        </div>
      </div>

      {/* Secondary KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Drawdown */}
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-zinc-500">Max Drawdown</p>
            <p className="text-lg font-bold text-zinc-200 mt-0.5">
              {formatINRPact(data.drawdown.max)} ({data.drawdown.maxPct.toFixed(1)}%)
            </p>
          </div>
          <ShieldAlert className="h-5 w-5 text-zinc-600" />
        </div>

        {/* Daily Risk Remaining */}
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-zinc-500">Daily Risk Margin</p>
            <p className="text-lg font-bold text-zinc-200 mt-0.5">
              {formatINRPact(data.dailyRiskRemaining)}
            </p>
          </div>
          <AlertTriangle className="h-5 w-5 text-zinc-600" />
        </div>

        {/* Streak */}
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-zinc-500">Active Streak</p>
            <p className="text-lg font-bold text-zinc-200 mt-0.5 flex items-center gap-1">
              {data.currentStreak > 0 ? (
                <>
                  <Flame className={`h-4 w-4 ${data.currentStreakType === "WINNING" ? "text-emerald-400 fill-emerald-400/20" : "text-red-400 fill-red-400/20"}`} />
                  {data.currentStreak} {data.currentStreakType === "WINNING" ? "Wins" : "Losses"}
                </>
              ) : (
                "No active streak"
              )}
            </p>
          </div>
          <CalendarDays className="h-5 w-5 text-zinc-600" />
        </div>

        {/* Withdrawals */}
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-zinc-500">Total Withdrawals</p>
            <p className="text-lg font-bold text-zinc-200 mt-0.5">
              {formatINRPact(data.totalWithdrawals)}
            </p>
          </div>
          <Percent className="h-5 w-5 text-zinc-600" />
        </div>
      </div>

      {/* AI Analyst Review Widget */}
      <div className="rounded-xl border border-zinc-800 bg-[#0c0d12] p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <div className="rounded-full bg-emerald-500/10 p-1 text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <h3 className="text-sm font-bold text-zinc-200">Latest AI Analyst Review</h3>
        </div>
        <p className="text-xs text-zinc-300 leading-relaxed font-sans italic">
          "{data.latestAiReview}"
        </p>
        <div className="mt-4 pt-3 border-t border-zinc-800 flex justify-between items-center text-[10px] text-zinc-500">
          <span>AI review is based on your journal data and is not financial advice.</span>
          <Link href="/reviews/daily" className="text-emerald-400 hover:text-emerald-300 font-medium">
            Trigger Review &rarr;
          </Link>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Equity Curve Card */}
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-6 shadow-sm lg:col-span-8">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-sm font-bold text-zinc-200">Equity Growth Curve</h3>
              <p className="text-xs text-zinc-500">Account valuation tracked over trading days</p>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/40 border border-emerald-900/60 px-2 py-0.5 rounded">
              IST Timezone
            </span>
          </div>
          <EquityChart data={data.equityCurve} />
        </div>

        {/* Performance Sidebar Cards */}
        <div className="space-y-6 lg:col-span-4">
          {/* Strategy Card */}
          <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-5 shadow-sm">
            <h3 className="text-sm font-bold text-zinc-200 mb-4">Strategy Performance</h3>
            {data.strategyPerformance.length === 0 ? (
              <p className="text-xs text-zinc-500 py-2">No strategy data logged yet.</p>
            ) : (
              <div className="space-y-3">
                {data.strategyPerformance.slice(0, 4).map((s, idx) => (
                  <div key={idx} className="flex justify-between items-center text-xs">
                    <div>
                      <p className="font-semibold text-zinc-300">{s.name}</p>
                      <p className="text-[10px] text-zinc-500">{s.trades} trades</p>
                    </div>
                    <div className="text-right">
                      <p className={`font-bold ${s.netPnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                        {s.netPnl >= 0 ? "+" : ""}
                        {formatINRPact(s.netPnl)}
                      </p>
                      <p className="text-[10px] text-zinc-400 font-semibold">{s.winRate.toFixed(0)}% WR</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Mistakes Card */}
          <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-5 shadow-sm">
            <h3 className="text-sm font-bold text-zinc-200 mb-4">Top Repeated Mistakes</h3>
            {data.mistakes.length === 0 ? (
              <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-950/20 border border-emerald-900/40 p-3 rounded-lg">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Excellent discipline! No mistake tags registered yet.</span>
              </div>
            ) : (
              <div className="space-y-3">
                {data.mistakes.slice(0, 3).map((m, idx) => (
                  <div key={idx} className="flex justify-between items-center text-xs border-b border-zinc-900 pb-2 last:border-0 last:pb-0">
                    <span className="font-medium text-zinc-300">{m.tag}</span>
                    <span className="rounded bg-red-950/40 px-2 py-0.5 text-[10px] font-bold text-red-400 border border-red-900/40">
                      {m.count} times
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Trades Table */}
      <div className="rounded-xl border border-zinc-800 bg-[#09090b] shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-zinc-800 flex justify-between items-center">
          <div>
            <h3 className="text-sm font-bold text-zinc-200">Recent Journal Entries</h3>
            <p className="text-xs text-zinc-500">Overview of the last 5 executed trades</p>
          </div>
          <Link href="/trades" className="text-xs font-semibold text-emerald-400 hover:text-emerald-300">
            View Journal &rarr;
          </Link>
        </div>

        {data.recentTrades.length === 0 ? (
          <div className="p-8 text-center text-xs text-zinc-500">
            <Frown className="h-8 w-8 text-zinc-600 mx-auto mb-2" />
            No trades recorded yet. Click "Quick Add Trade" to log your first trade.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-950 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  <th className="px-6 py-3">Date/Time</th>
                  <th className="px-6 py-3">Instrument</th>
                  <th className="px-6 py-3">Lots/Qty</th>
                  <th className="px-6 py-3">Strategy</th>
                  <th className="px-6 py-3">Status/Adherence</th>
                  <th className="px-6 py-3 text-right">Net P&L</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900 text-xs">
                {data.recentTrades.map((t) => {
                  const pnl = Number(t.netPnl || 0);
                  const isProfit = pnl >= 0;
                  return (
                    <tr key={t.id} className="hover:bg-zinc-900/20 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <p className="font-semibold text-zinc-300">{t.tradeDate}</p>
                        <p className="text-[10px] text-zinc-500">{t.entryTime}</p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="font-bold text-zinc-200">
                          {t.underlyingSymbol} {t.strikePrice ? Number(t.strikePrice) : ""} {t.optionType}
                        </span>
                        <span className="ml-2 rounded px-1.5 py-0.5 text-[10px] font-semibold bg-zinc-800 text-zinc-400">
                          {t.isPaper ? "Paper" : "Live"}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <p className="text-zinc-300">{t.numberOfLots} Lots</p>
                        <p className="text-[10px] text-zinc-500">Qty: {t.quantity}</p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-zinc-400">
                        {t.strategyName}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold border ${
                            t.ruleFollowed
                              ? "bg-emerald-950/20 text-emerald-400 border-emerald-900/40"
                              : "bg-red-950/20 text-red-400 border-red-900/40"
                          }`}
                        >
                          {t.ruleFollowed ? "Compliant" : "Violated"}
                        </span>
                      </td>
                      <td className={`px-6 py-4 whitespace-nowrap text-right font-bold ${isProfit ? "text-emerald-400" : "text-red-400"}`}>
                        {isProfit ? "+" : ""}
                        {formatINR(pnl)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
