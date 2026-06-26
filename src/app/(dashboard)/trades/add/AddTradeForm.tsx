"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createTrade } from "@/app/actions/trades";
import {
  TrendingUp,
  AlertTriangle,
  FileText,
  Lock,
  Layers,
  Sparkles,
  CheckSquare,
  Eye,
  DollarSign,
  Calendar,
  Clock,
  ChevronRight,
  Plus,
} from "lucide-react";

interface AddTradeFormProps {
  strategies: { id: string; name: string }[];
  riskProfile: any;
  dashboardData: any;
}

const COMMON_MISTAKES = [
  "FOMO entry",
  "Revenge trade",
  "No stop-loss",
  "Moved stop-loss",
  "Overtrading",
  "Early exit",
  "Late entry",
  "Entered without setup",
  "Ignored daily loss limit",
  "Increased lot size emotionally",
  "Held loser too long",
  "Exited winner too early",
];

export default function AddTradeForm({ strategies, riskProfile, dashboardData }: AddTradeFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [isPaper, setIsPaper] = useState(false);
  const [tradeDate, setTradeDate] = useState(dashboardData.todayStr);
  const [entryTime, setEntryTime] = useState("09:15");
  const [exitTime, setExitTime] = useState("");
  const [instrumentType, setInstrumentType] = useState<"OPTIONS" | "FUTURES">("OPTIONS");
  const [optionType, setOptionType] = useState<"CE" | "PE" | "">("CE");
  const [underlyingSymbol, setUnderlyingSymbol] = useState("NIFTY");
  const [strikePrice, setStrikePrice] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [numberOfLots, setNumberOfLots] = useState(1);
  const [entryPrice, setEntryPrice] = useState("");
  const [exitPrice, setExitPrice] = useState("");
  const [stopLossPrice, setStopLossPrice] = useState("");
  const [targetPrice, setTargetPrice] = useState("");
  const [strategyId, setStrategyId] = useState("");
  const [marketCondition, setMarketCondition] = useState("RANGEBOUND");
  const [entryReason, setEntryReason] = useState("");
  const [emotionBefore, setEmotionBefore] = useState("CALM");
  const [emotionAfter, setEmotionAfter] = useState("NEUTRAL");
  const [ruleFollowed, setRuleFollowed] = useState(true);
  const [selectedMistakes, setSelectedMistakes] = useState<string[]>([]);
  const [notes, setNotes] = useState("");

  // Rule break acknowledgment
  const [acknowledged, setAcknowledged] = useState(false);

  // Calculate live values
  const lotSize = instrumentType === "OPTIONS" ? riskProfile.lotSize : 1;
  const quantity = numberOfLots * lotSize;

  const currentCapital = Number(riskProfile.currentCapital);
  const capitalUsedPerLot = Number(riskProfile.capitalUsedPerLot);
  const maxLotsAllowed = Number(riskProfile.maxLotsAllowed);
  const maxDailyTrades = Number(riskProfile.maxDailyTrades);
  const maxSlHitsPerDay = Number(riskProfile.maxSlHitsPerDay);
  const maxRiskPerTradePct = Number(riskProfile.maxRiskPerTradePct);

  // Calculate Risk Gate on the fly (prevents useEffect setState cascading renders)
  const getRiskGateResults = () => {
    if (isPaper) {
      return {
        violates: false,
        violations: [],
        riskAmount: 0,
        riskPct: 0,
        sufficientCapital: true,
      };
    }

    const violations: string[] = [];
    let violates = false;

    // 1. Capital sufficiency
    const capitalRequired = numberOfLots * capitalUsedPerLot;
    const sufficientCapital = currentCapital >= capitalRequired;
    if (!sufficientCapital) {
      violations.push(`Insufficient capital: Required ₹${capitalRequired.toLocaleString("en-IN")}, but current balance is ₹${currentCapital.toLocaleString("en-IN")}.`);
      violates = true;
    }

    // 2. Max daily trades count
    if (dashboardData.tradesTodayCount >= maxDailyTrades) {
      violations.push(`Daily trade count limit reached: Taken ${dashboardData.tradesTodayCount} of max ${maxDailyTrades} allowed daily trades.`);
      violates = true;
    }

    // 3. Max lots allowed
    if (numberOfLots > maxLotsAllowed) {
      violations.push(`Lots limit exceeded: Proposed ${numberOfLots} lots, exceeding your configured maximum of ${maxLotsAllowed} lots.`);
      violates = true;
    }

    // 4. Planned Risk check
    const entryNum = parseFloat(entryPrice) || 0;
    const slNum = parseFloat(stopLossPrice) || 0;
    let riskAmt = 0;
    let riskPct = 0;

    if (entryNum > 0 && slNum > 0) {
      riskAmt = Math.abs(entryNum - slNum) * quantity;
      riskPct = (riskAmt / currentCapital) * 100;

      if (riskPct > maxRiskPerTradePct) {
        violations.push(`Trade risk exceeds limit: Proposed risk of ₹${riskAmt.toFixed(0)} (${riskPct.toFixed(1)}% of capital) exceeds your max limit of ${maxRiskPerTradePct}%.`);
        violates = true;
      }

      if (riskAmt > dashboardData.dailyRiskRemaining) {
        violations.push(`Daily remaining risk margin exceeded: Trade risk ₹${riskAmt.toFixed(0)} exceeds your remaining daily loss allowance of ₹${dashboardData.dailyRiskRemaining.toFixed(0)}.`);
        violates = true;
      }
    }

    // 5. Daily SL hits
    if (dashboardData.slHitsTodayCount >= maxSlHitsPerDay) {
      violations.push(`Daily stop-loss limit breached: Already hit ${dashboardData.slHitsTodayCount} of ${maxSlHitsPerDay} allowed daily SL hits.`);
      violates = true;
    }

    // 6. Explicit rule followed flag or mistakes checked
    if (!ruleFollowed || selectedMistakes.length > 0) {
      violations.push(`Manual Rule Override: You have marked this trade as non-compliant or attached mistake tags.`);
      violates = true;
    }

    return {
      violates,
      violations,
      riskAmount: riskAmt,
      riskPct,
      sufficientCapital,
    };
  };

  const riskGateResults = getRiskGateResults();

  const handleMistakeToggle = (tag: string) => {
    setSelectedMistakes((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (riskGateResults.violates && !acknowledged) {
      setError("You must acknowledge and check the confirmation box for rule-breaking trades before saving.");
      return;
    }

    setLoading(true);
    setError(null);

    const payload = {
      tradeDate,
      entryTime,
      exitTime: exitTime || null,
      isPaper,
      instrumentType,
      optionType: instrumentType === "OPTIONS" && optionType ? optionType : null,
      underlyingSymbol,
      strikePrice: strikePrice ? parseFloat(strikePrice) : null,
      expiryDate: expiryDate || null,
      numberOfLots,
      entryPrice: parseFloat(entryPrice),
      exitPrice: exitPrice ? parseFloat(exitPrice) : null,
      stopLossPrice: stopLossPrice ? parseFloat(stopLossPrice) : null,
      targetPrice: targetPrice ? parseFloat(targetPrice) : null,
      strategyId: strategyId || null,
      marketCondition,
      entryReason: entryReason || null,
      emotionBefore,
      emotionAfter,
      ruleFollowed: ruleFollowed && selectedMistakes.length === 0,
      mistakeTags: selectedMistakes,
      notes: notes || null,
    };

    try {
      const res = await createTrade(payload);
      if (res.success) {
        router.push("/trades");
        router.refresh();
      } else {
        setError(res.message);
      }
    } catch (err: any) {
      setError(err?.message || "Failed to log trade.");
    } finally {
      setLoading(false);
    }
  };

  const plannedRiskPoints = entryPrice && stopLossPrice ? Math.abs(parseFloat(entryPrice) - parseFloat(stopLossPrice)) : 0;
  const plannedRewardPoints = entryPrice && targetPrice ? Math.abs(parseFloat(targetPrice) - parseFloat(entryPrice)) : 0;
  const calculatedRR = plannedRiskPoints > 0 ? (plannedRewardPoints / plannedRiskPoints).toFixed(1) : "0.0";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-100">Add Trade Journal Entry</h1>
        <p className="text-sm text-zinc-400">Record a new trade and run the risk gate safety checks.</p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-950/20 border border-red-900/60 p-4 flex gap-3">
          <AlertTriangle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
          <p className="text-xs text-red-300 font-medium">{error}</p>
        </div>
      )}

      {/* Main Grid */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Core details column */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-6 space-y-5">
            <h3 className="text-sm font-bold text-zinc-200 border-b border-zinc-900 pb-3 flex items-center gap-2">
              <Layers className="h-4 w-4 text-emerald-400" />
              Execution Parameters
            </h3>

            {/* Paper / Live toggle */}
            <div className="flex items-center justify-between p-3 rounded-lg bg-zinc-950 border border-zinc-900">
              <div>
                <p className="text-xs font-semibold text-zinc-300">Trading Mode</p>
                <p className="text-[10px] text-zinc-500">Live trades enforce risk gate checking; paper trades do not affect capital.</p>
              </div>
              <div className="flex bg-zinc-900 p-0.5 rounded-md border border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsPaper(false)}
                  className={`px-3 py-1 text-xs font-semibold rounded ${
                    !isPaper ? "bg-emerald-600 text-white" : "text-zinc-400 hover:text-white"
                  } min-h-[36px]`}
                >
                  Live
                </button>
                <button
                  type="button"
                  onClick={() => setIsPaper(true)}
                  className={`px-3 py-1 text-xs font-semibold rounded ${
                    isPaper ? "bg-zinc-800 text-white" : "text-zinc-400 hover:text-white"
                  } min-h-[36px]`}
                >
                  Paper
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Trade Date */}
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Trade Date</label>
                <input
                  type="date"
                  required
                  value={tradeDate}
                  onChange={(e) => setTradeDate(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {/* Times */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Entry Time</label>
                  <input
                    type="time"
                    required
                    value={entryTime}
                    onChange={(e) => setEntryTime(e.target.value)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Exit Time</label>
                  <input
                    type="time"
                    value={exitTime}
                    onChange={(e) => setExitTime(e.target.value)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Instrument & Type */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Instrument</label>
                  <select
                    value={instrumentType}
                    onChange={(e) => setInstrumentType(e.target.value as any)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2.5 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="OPTIONS">Options</option>
                    <option value="FUTURES">Futures</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Option Type</label>
                  <select
                    disabled={instrumentType !== "OPTIONS"}
                    value={optionType}
                    onChange={(e) => setOptionType(e.target.value as any)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2.5 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none disabled:opacity-50"
                  >
                    <option value="CE">CE (Call)</option>
                    <option value="PE">PE (Put)</option>
                  </select>
                </div>
              </div>

              {/* Symbol & Strike */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Underlying Symbol</label>
                  <input
                    type="text"
                    required
                    value={underlyingSymbol}
                    onChange={(e) => setUnderlyingSymbol(e.target.value.toUpperCase())}
                    placeholder="NIFTY"
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Strike Price (₹)</label>
                  <input
                    type="number"
                    disabled={instrumentType !== "OPTIONS"}
                    value={strikePrice}
                    onChange={(e) => setStrikePrice(e.target.value)}
                    placeholder="23500"
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none disabled:opacity-50"
                  />
                </div>
              </div>

              {/* Expiry */}
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Expiry Date</label>
                <input
                  type="date"
                  disabled={instrumentType !== "OPTIONS"}
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none disabled:opacity-50"
                />
              </div>

              {/* Lots & Size */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Number of Lots</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={numberOfLots}
                    onChange={(e) => setNumberOfLots(parseInt(e.target.value) || 1)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Total Quantity</label>
                  <input
                    type="number"
                    readOnly
                    value={quantity}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 py-2 px-3 text-sm text-zinc-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Entry, SL, Target, Exit Prices */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4 border-t border-zinc-900 pt-4">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Entry Price (₹)</label>
                <input
                  type="number"
                  step="0.05"
                  required
                  value={entryPrice}
                  onChange={(e) => setEntryPrice(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Stop Loss Price (₹)</label>
                <input
                  type="number"
                  step="0.05"
                  value={stopLossPrice}
                  onChange={(e) => setStopLossPrice(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Target Price (₹)</label>
                <input
                  type="number"
                  step="0.05"
                  value={targetPrice}
                  onChange={(e) => setTargetPrice(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Exit Price (₹)</label>
                <input
                  type="number"
                  step="0.05"
                  value={exitPrice}
                  onChange={(e) => setExitPrice(e.target.value)}
                  placeholder="Leave empty if open"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Planned stats row */}
            <div className="flex flex-wrap justify-between items-center gap-4 bg-zinc-950 p-3 rounded-lg border border-zinc-900 text-xs text-zinc-400">
              <span>Risk: <strong>{plannedRiskPoints.toFixed(1)} points</strong> (₹{(plannedRiskPoints * quantity).toFixed(0)})</span>
              <span>Reward: <strong>{plannedRewardPoints.toFixed(1)} points</strong> (₹{(plannedRewardPoints * quantity).toFixed(0)})</span>
              <span>Planned Reward:Risk: <strong className="text-emerald-400">{calculatedRR}:1</strong></span>
            </div>
          </div>

          {/* Qualitative Metrics */}
          <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-6 space-y-5">
            <h3 className="text-sm font-bold text-zinc-200 border-b border-zinc-900 pb-3 flex items-center gap-2">
              <FileText className="h-4 w-4 text-emerald-400" />
              Behavioral & Execution Context
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Trading Strategy</label>
                <select
                  value={strategyId}
                  onChange={(e) => setStrategyId(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2.5 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                >
                  <option value="">Select Strategy</option>
                  {strategies.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Market Condition</label>
                <select
                  value={marketCondition}
                  onChange={(e) => setMarketCondition(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2.5 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                >
                  <option value="TRENDING_UP">Trending Up</option>
                  <option value="TRENDING_DOWN">Trending Down</option>
                  <option value="RANGEBOUND">Rangebound</option>
                  <option value="VOLATILE">Highly Volatile</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Timezone</label>
                <input
                  type="text"
                  readOnly
                  value={riskProfile.timezone}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 py-2 px-3 text-sm text-zinc-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Emotion Before Entry</label>
                <select
                  value={emotionBefore}
                  onChange={(e) => setEmotionBefore(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2.5 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                >
                  <option value="CALM">Calm & Confident</option>
                  <option value="ANXIOUS">Anxious / Impatient</option>
                  <option value="EXCITED">Excited / Overconfident</option>
                  <option value="GREEDY">Greedy / Chasing profit</option>
                  <option value="FEARFUL">Fearful / Reluctant</option>
                  <option value="NEUTRAL">Neutral</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Emotion After Exit</label>
                <select
                  value={emotionAfter}
                  onChange={(e) => setEmotionAfter(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2.5 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                >
                  <option value="SATISFIED">Satisfied / Relieved</option>
                  <option value="ANGRY">Angry / Frustrated</option>
                  <option value="DISAPPOINTED">Disappointed / Sad</option>
                  <option value="RELIEVED">Relieved / Lucky</option>
                  <option value="FEARFUL">Fearful / Stressed</option>
                  <option value="NEUTRAL">Neutral</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Entry Reason & Setup Details</label>
              <textarea
                value={entryReason}
                onChange={(e) => setEntryReason(e.target.value)}
                placeholder="Describe why you took this trade. What technical levels or triggers did you see?"
                rows={2}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none placeholder-zinc-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Notes & Trade Log Comments</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any additional observations, execution slippage, or psychological notes."
                rows={2}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none placeholder-zinc-600"
              />
            </div>
          </div>
        </div>

        {/* Rule check and confirmation sidebar */}
        <div className="space-y-6">
          {/* Compliance & Mistakes Card */}
          <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-6 space-y-4">
            <h3 className="text-sm font-bold text-zinc-200 border-b border-zinc-900 pb-3 flex items-center gap-2">
              <CheckSquare className="h-4 w-4 text-emerald-400" />
              Discipline & Adherence
            </h3>

            {/* Rule compliant toggle */}
            <div className="flex items-center justify-between p-3 rounded-lg bg-zinc-950 border border-zinc-900">
              <div>
                <p className="text-xs font-semibold text-zinc-300">Rules Followed?</p>
                <p className="text-[9px] text-zinc-500">Uncheck if you broke your own trading setup rules.</p>
              </div>
              <input
                type="checkbox"
                checked={ruleFollowed}
                onChange={(e) => setRuleFollowed(e.target.checked)}
                className="h-5 w-5 rounded border-zinc-800 bg-zinc-950 text-emerald-600 focus:ring-emerald-500 focus:ring-offset-[#09090b]"
              />
            </div>

            {/* Common Mistakes Tags */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-zinc-400">Attach Mistake Tags</label>
              <div className="flex flex-wrap gap-1.5">
                {COMMON_MISTAKES.map((tag) => {
                  const isChecked = selectedMistakes.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleMistakeToggle(tag)}
                      className={`text-[10px] font-semibold px-2 py-1 rounded transition-colors border ${
                        isChecked
                          ? "bg-red-950/40 text-red-400 border-red-900/60"
                          : "bg-zinc-950 text-zinc-400 border-zinc-800 hover:border-zinc-700"
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Risk Gate Warnings Box */}
          {riskGateResults.violates && (
            <div className="rounded-xl border border-red-900/60 bg-red-950/10 p-5 space-y-4 animate-pulse">
              <div className="flex items-center gap-2 text-red-400">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                <h4 className="text-xs font-bold uppercase tracking-wider">Risk Gate Blocked</h4>
              </div>

              <div className="text-xs text-red-300/90 leading-relaxed space-y-2">
                <p>This trade violates the following risk rules you configured in your profile:</p>
                <ul className="list-disc list-inside space-y-1 font-medium pl-1 text-[11px]">
                  {riskGateResults.violations.map((v, idx) => (
                    <li key={idx}>{v}</li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-red-900/30 pt-3 flex items-start gap-3">
                <input
                  type="checkbox"
                  id="acknowledge"
                  checked={acknowledged}
                  onChange={(e) => setAcknowledged(e.target.checked)}
                  className="h-5 w-5 shrink-0 rounded border-red-900/40 bg-zinc-950 text-red-600 focus:ring-red-500 focus:ring-offset-[#09090b]"
                />
                <label htmlFor="acknowledge" className="text-[10px] font-semibold text-red-300 cursor-pointer select-none leading-snug">
                  I acknowledge that I am breaking my rules and take full responsibility for this trade.
                </label>
              </div>
            </div>
          )}

          {/* Save button */}
          <button
            type="submit"
            disabled={loading || (riskGateResults.violates && !acknowledged)}
            className="flex w-full justify-center items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 disabled:text-zinc-600 disabled:border-zinc-900 disabled:opacity-50 py-3 px-4 text-sm font-semibold text-white transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 focus:ring-offset-[#09090b] min-h-[44px]"
          >
            {loading ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                Log Trade to Journal
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
