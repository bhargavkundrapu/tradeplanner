"use client";

import React, { useState } from "react";
import { generateAiWeeklyReview, saveWeeklyGoal } from "@/app/actions/reviews";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Sparkles,
  Award,
  CheckCircle,
  AlertTriangle,
  Target,
  FileText,
  DollarSign,
  TrendingUp,
} from "lucide-react";

interface WeeklyReviewClientProps {
  initialStart: string;
  initialEnd: string;
  tradesCount: number;
  netPnl: number;
  charges: number;
  withdrawals: number;
  drawdown: { max: number; maxPct: number };
  bestStrategy: string;
  worstStrategy: string;
  mainMistake: string;
  disciplineScore: number;
  existingGoal: string;
  cachedReview: any;
}

export default function WeeklyReviewClient({
  initialStart,
  initialEnd,
  tradesCount,
  netPnl,
  charges,
  withdrawals,
  drawdown,
  bestStrategy,
  worstStrategy,
  mainMistake,
  disciplineScore,
  existingGoal,
  cachedReview,
}: WeeklyReviewClientProps) {
  const router = useRouter();
  const [startDate, setStartDate] = useState(initialStart);
  const [endDate, setEndDate] = useState(initialEnd);
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Goal Form State
  const [goal, setGoal] = useState(existingGoal);

  // AI Review Output
  const [aiReview, setAiReview] = useState<any>(cachedReview);

  const handleWeekChange = () => {
    router.push(`/reviews/weekly?start=${startDate}&end=${endDate}`);
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await saveWeeklyGoal(startDate, endDate, goal);
      if (res.success) {
        setSuccess("Weekly goals and objectives saved successfully.");
        router.refresh();
      }
    } catch (err: any) {
      setError(err?.message || "Failed to save weekly goal.");
    } finally {
      setLoading(false);
    }
  };

  const handleAiReviewTrigger = async () => {
    if (tradesCount === 0) {
      setError("No trades logged for this week. Cannot trigger AI analysis.");
      return;
    }

    setAiLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await generateAiWeeklyReview(startDate, endDate);
      if (res.success) {
        setAiReview(res.review);
        setSuccess("Weekly AI performance audit generated successfully.");
        router.refresh();
      } else {
        setError(res.message || "Failed to generate AI weekly audit.");
      }
    } catch (err: any) {
      setError(err?.message || "Gemini review compilation failed.");
    } finally {
      setAiLoading(false);
    }
  };

  const formatINR = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val);
  };

  return (
    <div className="space-y-6">
      {/* Header and Week Selection */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-zinc-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-100 flex items-center gap-2">
            <Award className="h-6 w-6 text-emerald-500" />
            Weekly Performance Audit & Goal Setting
          </h1>
          <p className="text-sm text-zinc-400">
            Analyze compounding P&L, evaluate strategy execution, and consult the AI coach.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-[#09090b] py-1.5 px-2 text-zinc-100 focus:outline-none focus:border-emerald-500"
          />
          <span className="text-zinc-500">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-[#09090b] py-1.5 px-2 text-zinc-100 focus:outline-none focus:border-emerald-500"
          />
          <button
            onClick={handleWeekChange}
            className="rounded-lg bg-zinc-850 hover:bg-zinc-800 text-zinc-200 py-1.5 px-3 border border-zinc-700 min-h-[36px]"
          >
            Go
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-950/20 border border-red-900/60 p-4 flex gap-3">
          <AlertTriangle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
          <p className="text-xs text-red-300 font-medium">{error}</p>
        </div>
      )}

      {success && (
        <div className="rounded-lg bg-emerald-950/20 border border-emerald-900/60 p-4 flex gap-3">
          <CheckCircle className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
          <p className="text-xs text-emerald-300 font-medium">{success}</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left column: metrics & goal input (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Week summary cards */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-4 text-center">
              <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Net P&L This Week</span>
              <span className={`text-lg font-bold mt-1 block ${netPnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                {netPnl >= 0 ? "+" : ""}
                {formatINR(netPnl)}
              </span>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-4 text-center">
              <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Charges & Fees</span>
              <span className="text-lg font-bold text-zinc-300 mt-1 block">{formatINR(charges)}</span>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-4 text-center">
              <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Weekly Withdrawals</span>
              <span className="text-lg font-bold text-amber-400 mt-1 block">{formatINR(withdrawals)}</span>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-4 text-center">
              <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Discipline score</span>
              <span className={`text-lg font-bold mt-1 block ${disciplineScore >= 80 ? "text-emerald-400" : "text-red-400"}`}>
                {disciplineScore.toFixed(0)}%
              </span>
            </div>
          </div>

          {/* Qualitative summary blocks */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-4">
              <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block mb-1">Best Strategy</span>
              <span className="text-xs font-bold text-emerald-400 block truncate">{bestStrategy}</span>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-4">
              <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block mb-1">Worst Strategy</span>
              <span className="text-xs font-bold text-red-400 block truncate">{worstStrategy}</span>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-4">
              <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block mb-1">Main Repeat Mistake</span>
              <span className="text-xs font-bold text-amber-400 block truncate">{mainMistake}</span>
            </div>
          </div>

          {/* Weekly goal setting form */}
          <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-6">
            <form onSubmit={handleSaveGoal} className="space-y-4 text-xs">
              <h3 className="text-sm font-bold text-zinc-200 border-b border-zinc-900 pb-3 flex items-center gap-2">
                <Target className="h-4 w-4 text-emerald-400" />
                Discipline Objective for Next Week
              </h3>

              <div>
                <label className="block text-zinc-400 font-medium mb-1">Behavioral Focus & Risk Target</label>
                <textarea
                  required
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder="e.g. Cut losses at original stop-loss levels immediately. Limit position size to max 2 lots."
                  rows={4}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500 placeholder-zinc-700"
                />
              </div>

              <div className="flex justify-between items-center">
                <button
                  type="button"
                  onClick={handleAiReviewTrigger}
                  disabled={aiLoading || tradesCount === 0}
                  className="flex items-center gap-1.5 rounded-lg border border-emerald-900/60 bg-emerald-950/20 hover:bg-emerald-950/40 py-2 px-4 text-xs font-semibold text-emerald-400 transition-colors disabled:opacity-50 min-h-[44px]"
                >
                  <Sparkles className="h-4 w-4" />
                  {aiLoading ? "Consulting AI Analyst..." : "Trigger AI Weekly Report"}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 py-2 px-6 text-xs font-semibold text-white transition-colors disabled:opacity-50 min-h-[44px]"
                >
                  Save Weekly Goal
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right column: AI analyst widget (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-5 shadow-sm space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 border-b border-zinc-900 pb-2 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-400" />
              AI Weekly Performance Audit
            </h3>

            {aiReview ? (
              <div className="space-y-4 text-xs leading-relaxed text-zinc-300">
                <div className="bg-zinc-950 p-3 rounded border border-zinc-900 italic text-[11px] font-sans text-zinc-400">
                  "{aiReview.summary || (aiReview as any).nextWeekGoal ? "Goal Loaded. Run AI Report to analyze weekly logs." : ""}"
                </div>

                {aiReview.factual_observations && (
                  <div>
                    <h4 className="font-bold text-zinc-200 uppercase text-[9px] tracking-wider mb-1">Observations</h4>
                    <ul className="list-disc list-inside space-y-1 text-zinc-300">
                      {aiReview.factual_observations.map((o: string, idx: number) => (
                        <li key={idx}>{o}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {aiReview.rule_violations && aiReview.rule_violations.length > 0 && (
                  <div className="rounded-lg bg-red-950/10 border border-red-900/30 p-2.5 space-y-1">
                    <h4 className="font-bold text-red-400 uppercase text-[9px] tracking-wider">Discipline Flags</h4>
                    <ul className="list-disc list-inside space-y-1 text-red-300">
                      {aiReview.rule_violations.map((v: string, idx: number) => (
                        <li key={idx}>{v}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {aiReview.positive_behaviours && aiReview.positive_behaviours.length > 0 && (
                  <div className="rounded-lg bg-emerald-950/10 border border-emerald-900/30 p-2.5 space-y-1">
                    <h4 className="font-bold text-emerald-400 uppercase text-[9px] tracking-wider">Strengths</h4>
                    <ul className="list-disc list-inside space-y-1 text-emerald-300">
                      {aiReview.positive_behaviours.map((v: string, idx: number) => (
                        <li key={idx}>{v}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {aiReview.next_session_focus && (
                  <div>
                    <h4 className="font-bold text-zinc-200 uppercase text-[9px] tracking-wider mb-1">Next Week Focus</h4>
                    <p className="font-semibold text-emerald-400">{aiReview.next_session_focus}</p>
                  </div>
                )}

                <div className="border-t border-zinc-900 pt-3 text-[9px] text-zinc-500 leading-normal">
                  * AI review is based on your journal data and is not financial advice.
                </div>
              </div>
            ) : (
              <p className="text-xs text-zinc-500 leading-normal py-6 text-center">
                Click "Trigger AI Weekly Report" to run the Gemini weekly performance audit for this range.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
