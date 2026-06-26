"use client";

import React, { useState, useEffect } from "react";
import { saveDailyReview, generateAiDailyReview } from "@/app/actions/reviews";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Sparkles,
  BookOpen,
  CheckCircle,
  AlertTriangle,
  Flame,
  Award,
  ChevronRight,
} from "lucide-react";

interface TradeItem {
  id: string;
  underlyingSymbol: string;
  optionType: string | null;
  strikePrice: string | null;
  netPnl: string | null;
  entryTime: string;
}

interface DailyReviewClientProps {
  initialDate: string;
  tradesToday: TradeItem[];
  existingReview: any;
  stats: {
    netPnl: number;
    totalTrades: number;
    rulesFollowed: number;
    rulesBroken: number;
  };
}

const REFLECTION_QUESTIONS = [
  "What triggered you to take a trade outside your strategy today?",
  "Did you feel an urge to trade after your stop loss was hit? How did you respond?",
  "Were you focusing on the P&L value or the chart pattern during execution?",
  "What is the single most important adjustment you need to make for tomorrow?",
];

export default function DailyReviewClient({
  initialDate,
  tradesToday,
  existingReview,
  stats,
}: DailyReviewClientProps) {
  const router = useRouter();
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form State
  const [bestTradeId, setBestTradeId] = useState(existingReview?.bestTradeId || "");
  const [worstTradeId, setWorstTradeId] = useState(existingReview?.worstTradeId || "");
  const [emotionalPattern, setEmotionalPattern] = useState(existingReview?.emotionalPattern || "CALM");
  const [actionFocus, setActionFocus] = useState(existingReview?.actionFocus || "");
  const [reflectionAnswer, setReflectionAnswer] = useState(existingReview?.reflectionAnswer || "");

  // AI Review Output
  const [aiReview, setAiReview] = useState<any>(null);

  // Dynamic question based on day
  const dayIndex = new Date(selectedDate).getDate() % REFLECTION_QUESTIONS.length;
  const reflectionQuestion = REFLECTION_QUESTIONS[dayIndex];

  // Refresh data when date changes
  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const d = e.target.value;
    setSelectedDate(d);
    router.push(`/reviews/daily?date=${d}`);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await saveDailyReview({
        date: selectedDate,
        bestTradeId: bestTradeId || null,
        worstTradeId: worstTradeId || null,
        emotionalPattern,
        actionFocus,
        reflectionAnswer,
      });

      if (res.success) {
        setSuccess("Review logs saved successfully.");
        router.refresh();
      }
    } catch (err: any) {
      setError(err?.message || "Failed to save daily review.");
    } finally {
      setLoading(false);
    }
  };

  const handleAiReviewTrigger = async () => {
    if (tradesToday.length === 0) {
      setError("No trades logged for today. Cannot trigger AI analysis.");
      return;
    }

    setAiLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await generateAiDailyReview(selectedDate);
      if (res.success) {
        setAiReview(res.review);
        setSuccess("AI review generated successfully and saved to logs.");
        router.refresh();
      } else {
        setError(res.message || "Failed to generate AI daily review.");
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
    }).format(val);
  };

  return (
    <div className="space-y-6">
      {/* Header and Date Selector */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-zinc-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-100 flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-emerald-500" />
            Daily Trading Plan & Reflection Review
          </h1>
          <p className="text-sm text-zinc-400">
            Log psychological states, evaluate execution compliance, and consult the AI coach.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs text-zinc-400 font-semibold uppercase">Review Date:</label>
          <input
            type="date"
            value={selectedDate}
            onChange={handleDateChange}
            className="rounded-lg border border-zinc-800 bg-[#09090b] py-1.5 px-3 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500"
          />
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

      {/* Grid: Stats and Action form */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Side: Stats & Form (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Day metrics card */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-4 text-center">
              <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Net P&L Today</span>
              <span className={`text-lg font-bold mt-1 block ${stats.netPnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                {stats.netPnl >= 0 ? "+" : ""}
                {formatINR(stats.netPnl)}
              </span>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-4 text-center">
              <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Trades Logged</span>
              <span className="text-lg font-bold text-zinc-200 mt-1 block">{stats.totalTrades}</span>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-4 text-center">
              <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Rules Followed</span>
              <span className="text-lg font-bold text-emerald-400 mt-1 block">{stats.rulesFollowed}</span>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-4 text-center">
              <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Rules Broken</span>
              <span className={`text-lg font-bold mt-1 block ${stats.rulesBroken > 0 ? "text-red-400" : "text-zinc-400"}`}>
                {stats.rulesBroken}
              </span>
            </div>
          </div>

          {/* Form */}
          <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-6 shadow-sm">
            <form onSubmit={handleSave} className="space-y-5 text-xs">
              <h3 className="text-sm font-bold text-zinc-200 border-b border-zinc-900 pb-3">
                Review & Journal Logs
              </h3>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {/* Best trade selection */}
                <div>
                  <label className="block text-zinc-400 font-medium mb-1">Best Trade Today</label>
                  <select
                    disabled={tradesToday.length === 0}
                    value={bestTradeId}
                    onChange={(e) => setBestTradeId(e.target.value)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2.5 px-3 text-zinc-100 focus:outline-none focus:border-emerald-500 disabled:opacity-50"
                  >
                    <option value="">Select Best Trade</option>
                    {tradesToday.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.underlyingSymbol} {t.strikePrice ? Number(t.strikePrice) : ""} {t.optionType} ({t.entryTime})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Worst trade selection */}
                <div>
                  <label className="block text-zinc-400 font-medium mb-1">Worst Trade Today</label>
                  <select
                    disabled={tradesToday.length === 0}
                    value={worstTradeId}
                    onChange={(e) => setWorstTradeId(e.target.value)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2.5 px-3 text-zinc-100 focus:outline-none focus:border-emerald-500 disabled:opacity-50"
                  >
                    <option value="">Select Worst Trade</option>
                    {tradesToday.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.underlyingSymbol} {t.strikePrice ? Number(t.strikePrice) : ""} {t.optionType} ({t.entryTime})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Emotional Pattern */}
                <div>
                  <label className="block text-zinc-400 font-medium mb-1">Emotional Pattern</label>
                  <select
                    value={emotionalPattern}
                    onChange={(e) => setEmotionalPattern(e.target.value)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2.5 px-3 text-zinc-100 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="CALM">Calm & Balanced</option>
                    <option value="IMPONENT">Impatient / FOMO</option>
                    <option value="ANGER">Angry / Revengeful</option>
                    <option value="GREED">Greedy / Overscaling</option>
                    <option value="FEARFUL">Fearful / Reluctant</option>
                    <option value="DISCIPLINED">Disciplined</option>
                  </select>
                </div>
              </div>

              {/* Action Focus */}
              <div>
                <label className="block text-zinc-400 font-medium mb-1">Action Focus for Next Session</label>
                <textarea
                  required
                  value={actionFocus}
                  onChange={(e) => setActionFocus(e.target.value)}
                  placeholder="e.g. Wait for VWAP pullbacks, do not take more than 2 trades."
                  rows={2}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100 focus:outline-none focus:border-emerald-500 placeholder-zinc-700"
                />
              </div>

              {/* Reflection question */}
              <div className="bg-zinc-950 p-4 rounded-lg border border-zinc-900 space-y-2">
                <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider block">Mindfulness Question</span>
                <p className="text-zinc-200 font-semibold text-xs leading-relaxed">
                  {reflectionQuestion}
                </p>
                <textarea
                  required
                  value={reflectionAnswer}
                  onChange={(e) => setReflectionAnswer(e.target.value)}
                  placeholder="Write your honest response here. Reflect on your psychology."
                  rows={2}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100 focus:outline-none focus:border-emerald-500 placeholder-zinc-700 mt-2"
                />
              </div>

              {/* Save Review Button */}
              <div className="flex justify-between items-center pt-2">
                <button
                  type="button"
                  onClick={handleAiReviewTrigger}
                  disabled={aiLoading || tradesToday.length === 0}
                  className="flex items-center gap-1.5 rounded-lg border border-emerald-900/60 bg-emerald-950/20 hover:bg-emerald-950/40 py-2 px-4 text-xs font-semibold text-emerald-400 transition-colors disabled:opacity-50 min-h-[44px]"
                >
                  <Sparkles className="h-4 w-4" />
                  {aiLoading ? "Consulting AI Coach..." : "Trigger AI Review"}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 py-2 px-6 text-xs font-semibold text-white transition-colors disabled:opacity-50 min-h-[44px]"
                >
                  Save Review Logs
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Side: AI Coach structured review box (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-5 shadow-sm space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 border-b border-zinc-900 pb-2 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-400" />
              AI Discipline Coach Report
            </h3>

            {aiReview ? (
              <div className="space-y-4 text-xs leading-relaxed text-zinc-300">
                <div className="bg-zinc-950 p-3 rounded border border-zinc-900 italic text-[11px] font-sans text-zinc-400">
                  "{aiReview.summary}"
                </div>

                {/* Factual observations */}
                <div>
                  <h4 className="font-bold text-zinc-200 uppercase text-[9px] tracking-wider mb-1">Observations</h4>
                  <ul className="list-disc list-inside space-y-1 text-zinc-300">
                    {aiReview.factual_observations.map((o: string, idx: number) => (
                      <li key={idx}>{o}</li>
                    ))}
                  </ul>
                </div>

                {/* Rule violations */}
                {aiReview.rule_violations.length > 0 && (
                  <div className="rounded-lg bg-red-950/10 border border-red-900/30 p-2.5 space-y-1">
                    <h4 className="font-bold text-red-400 uppercase text-[9px] tracking-wider">Rule Violations</h4>
                    <ul className="list-disc list-inside space-y-1 text-red-300">
                      {aiReview.rule_violations.map((v: string, idx: number) => (
                        <li key={idx}>{v}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Positive behaviour */}
                {aiReview.positive_behaviours.length > 0 && (
                  <div className="rounded-lg bg-emerald-950/10 border border-emerald-900/30 p-2.5 space-y-1">
                    <h4 className="font-bold text-emerald-400 uppercase text-[9px] tracking-wider">Strengths</h4>
                    <ul className="list-disc list-inside space-y-1 text-emerald-300">
                      {aiReview.positive_behaviours.map((v: string, idx: number) => (
                        <li key={idx}>{v}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Mistakes */}
                {aiReview.repeated_mistakes.length > 0 && (
                  <div>
                    <h4 className="font-bold text-zinc-200 uppercase text-[9px] tracking-wider mb-1">Mistake Pattern</h4>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {aiReview.repeated_mistakes.map((m: string, idx: number) => (
                        <span key={idx} className="bg-red-950/40 text-red-400 border border-red-900/40 px-1.5 py-0.2 rounded text-[10px]">
                          {m}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Next focus */}
                <div>
                  <h4 className="font-bold text-zinc-200 uppercase text-[9px] tracking-wider mb-1">Next Session Objective</h4>
                  <p className="font-semibold text-emerald-400">{aiReview.next_session_focus}</p>
                </div>

                <div className="border-t border-zinc-900 pt-3 text-[9px] text-zinc-500 leading-normal">
                  * AI review is based on your journal data and is not financial advice.
                </div>
              </div>
            ) : existingReview?.aiReviewText ? (
              <div className="text-xs leading-relaxed text-zinc-300 whitespace-pre-line font-mono bg-zinc-950 p-4 rounded-xl border border-zinc-900 max-h-[400px] overflow-y-auto">
                {existingReview.aiReviewText}
              </div>
            ) : (
              <p className="text-xs text-zinc-500 leading-normal py-6 text-center">
                Click "Trigger AI Review" to run the Gemini structured discipline report for today's logs.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
