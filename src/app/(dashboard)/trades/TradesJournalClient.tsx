"use client";

import React, { useState } from "react";
import Link from "next/link";
import { deleteTrade } from "@/app/actions/trades";
import { useRouter } from "next/navigation";
import {
  Search,
  Filter,
  Plus,
  Trash2,
  Eye,
  TrendingUp,
  TrendingDown,
  Calendar,
  Layers,
  Smile,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";

interface TradeItem {
  id: string;
  tradeDate: string;
  entryTime: string;
  exitTime: string | null;
  isPaper: boolean;
  instrumentType: string;
  optionType: string | null;
  underlyingSymbol: string;
  strikePrice: string | null;
  expiryDate: string | null;
  numberOfLots: number;
  quantity: number;
  entryPrice: string;
  exitPrice: string | null;
  stopLossPrice: string | null;
  targetPrice: string | null;
  ruleFollowed: boolean;
  mistakeTags: any;
  notes: string | null;
  netPnl: string | null;
  grossPnl: string | null;
  brokerage: string | null;
  charges: string | null;
  strategyName?: string;
  strategyId?: string | null;
  marketCondition: string | null;
  emotionBefore: string | null;
  emotionAfter: string | null;
}

interface TradesJournalClientProps {
  initialTrades: TradeItem[];
  strategies: { id: string; name: string }[];
}

export default function TradesJournalClient({ initialTrades, strategies }: TradesJournalClientProps) {
  const router = useRouter();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Filters State
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [tradeType, setTradeType] = useState<"ALL" | "LIVE" | "PAPER">("ALL");
  const [selectedStrategy, setSelectedStrategy] = useState("ALL");
  const [selectedOptionType, setSelectedOptionType] = useState("ALL");
  const [selectedMarketCondition, setSelectedMarketCondition] = useState("ALL");
  const [selectedEmotion, setSelectedEmotion] = useState("ALL");
  const [selectedRuleStatus, setSelectedRuleStatus] = useState("ALL");
  const [selectedWeekday, setSelectedWeekday] = useState("ALL");

  const resetFilters = () => {
    setStartDate("");
    setEndDate("");
    setTradeType("ALL");
    setSelectedStrategy("ALL");
    setSelectedOptionType("ALL");
    setSelectedMarketCondition("ALL");
    setSelectedEmotion("ALL");
    setSelectedRuleStatus("ALL");
    setSelectedWeekday("ALL");
  };

  const getWeekday = (dateStr: string) => {
    const d = new Date(dateStr);
    const day = d.getDay(); // 0 is Sun, 1 is Mon...
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    return days[day];
  };

  // Filter Logic
  const filteredTrades = initialTrades.filter((t) => {
    if (startDate && t.tradeDate < startDate) return false;
    if (endDate && t.tradeDate > endDate) return false;
    
    if (tradeType === "LIVE" && t.isPaper) return false;
    if (tradeType === "PAPER" && !t.isPaper) return false;

    if (selectedStrategy !== "ALL" && t.strategyId !== selectedStrategy) return false;
    
    if (selectedOptionType !== "ALL" && t.optionType !== selectedOptionType) return false;

    if (selectedMarketCondition !== "ALL" && t.marketCondition !== selectedMarketCondition) return false;

    if (selectedEmotion !== "ALL" && t.emotionBefore !== selectedEmotion) return false;

    if (selectedRuleStatus === "COMPLIANT" && !t.ruleFollowed) return false;
    if (selectedRuleStatus === "VIOLATED" && t.ruleFollowed) return false;

    if (selectedWeekday !== "ALL") {
      const wDay = getWeekday(t.tradeDate);
      if (wDay !== selectedWeekday) return false;
    }

    return true;
  });

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this trade? This will reverse any P&L impact on your account capital.")) {
      return;
    }
    setDeletingId(id);
    try {
      await deleteTrade(id);
      router.refresh();
    } catch (err) {
      console.error(err);
      alert("Failed to delete trade.");
    } finally {
      setDeletingId(null);
    }
  };

  // Format currency helper
  const formatINR = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);
  };

  const weekdaysList = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-100">Trade Journal</h1>
          <p className="text-sm text-zinc-400">View, search, and audit your execution logs.</p>
        </div>
        <div>
          <Link
            href="/trades/add"
            className="flex items-center justify-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 py-2.5 px-4 text-sm font-semibold text-white transition-colors min-h-[44px]"
          >
            <Plus className="h-4 w-4" />
            Add Trade Log
          </Link>
        </div>
      </div>

      {/* Filters Card */}
      <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 text-zinc-200 font-semibold text-xs uppercase tracking-wider">
          <Filter className="h-4 w-4 text-emerald-400" />
          Filter Logs
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {/* Start Date */}
          <div>
            <label className="block text-[10px] font-medium text-zinc-500 uppercase tracking-wider mb-1">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-1.5 px-3 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {/* End Date */}
          <div>
            <label className="block text-[10px] font-medium text-zinc-500 uppercase tracking-wider mb-1">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-1.5 px-3 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {/* Trade Type */}
          <div>
            <label className="block text-[10px] font-medium text-zinc-500 uppercase tracking-wider mb-1">Trade Mode</label>
            <select
              value={tradeType}
              onChange={(e) => setTradeType(e.target.value as any)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
            >
              <option value="ALL">All Modes</option>
              <option value="LIVE">Live Trades Only</option>
              <option value="PAPER">Paper Trades Only</option>
            </select>
          </div>

          {/* Strategy */}
          <div>
            <label className="block text-[10px] font-medium text-zinc-500 uppercase tracking-wider mb-1">Strategy</label>
            <select
              value={selectedStrategy}
              onChange={(e) => setSelectedStrategy(e.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
            >
              <option value="ALL">All Strategies</option>
              {strategies.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {/* Option Type */}
          <div>
            <label className="block text-[10px] font-medium text-zinc-500 uppercase tracking-wider mb-1">Option Type</label>
            <select
              value={selectedOptionType}
              onChange={(e) => setSelectedOptionType(e.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
            >
              <option value="ALL">CE & PE</option>
              <option value="CE">CE Only</option>
              <option value="PE">PE Only</option>
            </select>
          </div>

          {/* Market Condition */}
          <div>
            <label className="block text-[10px] font-medium text-zinc-500 uppercase tracking-wider mb-1">Market Condition</label>
            <select
              value={selectedMarketCondition}
              onChange={(e) => setSelectedMarketCondition(e.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
            >
              <option value="ALL">All Conditions</option>
              <option value="TRENDING_UP">Trending Up</option>
              <option value="TRENDING_DOWN">Trending Down</option>
              <option value="RANGEBOUND">Rangebound</option>
              <option value="VOLATILE">Highly Volatile</option>
            </select>
          </div>

          {/* Emotion */}
          <div>
            <label className="block text-[10px] font-medium text-zinc-500 uppercase tracking-wider mb-1">Emotion (Entry)</label>
            <select
              value={selectedEmotion}
              onChange={(e) => setSelectedEmotion(e.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
            >
              <option value="ALL">All Emotions</option>
              <option value="CALM">Calm</option>
              <option value="ANXIOUS">Anxious</option>
              <option value="EXCITED">Excited</option>
              <option value="GREEDY">Greedy</option>
              <option value="FEARFUL">Fearful</option>
              <option value="NEUTRAL">Neutral</option>
            </select>
          </div>

          {/* Weekday */}
          <div>
            <label className="block text-[10px] font-medium text-zinc-500 uppercase tracking-wider mb-1">Weekday</label>
            <select
              value={selectedWeekday}
              onChange={(e) => setSelectedWeekday(e.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
            >
              <option value="ALL">All Days</option>
              {weekdaysList.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {/* Compliance Status */}
          <div>
            <label className="block text-[10px] font-medium text-zinc-500 uppercase tracking-wider mb-1">Rule Compliance</label>
            <select
              value={selectedRuleStatus}
              onChange={(e) => setSelectedRuleStatus(e.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
            >
              <option value="ALL">All Status</option>
              <option value="COMPLIANT">Compliant Only</option>
              <option value="VIOLATED">Violated Only</option>
            </select>
          </div>
        </div>

        {/* Filters action buttons */}
        <div className="flex justify-between items-center pt-2 border-t border-zinc-900">
          <p className="text-xs text-zinc-500">
            Showing {filteredTrades.length} of {initialTrades.length} entries
          </p>
          <button
            onClick={resetFilters}
            className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors py-1 px-2 rounded hover:bg-zinc-900 border border-zinc-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Filters
          </button>
        </div>
      </div>

      {/* Trades List */}
      <div className="rounded-xl border border-zinc-800 bg-[#09090b] overflow-hidden shadow-sm">
        {filteredTrades.length === 0 ? (
          <div className="p-12 text-center text-zinc-500 text-xs">
            No journal entries match the selected filters. Clear your filters or log a new trade.
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-800 bg-zinc-950 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    <th className="px-6 py-3.5">Date / Time</th>
                    <th className="px-6 py-3.5">Contract Details</th>
                    <th className="px-6 py-3.5">Position Specs</th>
                    <th className="px-6 py-3.5">Pricing (In/Out)</th>
                    <th className="px-6 py-3.5">Strategy / Rule</th>
                    <th className="px-6 py-3.5 text-right">Net P&L</th>
                    <th className="px-6 py-3.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-900 text-xs">
                  {filteredTrades.map((t) => {
                    const netNum = Number(t.netPnl || 0);
                    const isProfit = netNum >= 0;
                    const wDay = getWeekday(t.tradeDate);
                    return (
                      <tr key={t.id} className="hover:bg-zinc-900/10 transition-colors">
                        {/* Date */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <p className="font-semibold text-zinc-200">{t.tradeDate}</p>
                          <p className="text-[10px] text-zinc-500 font-mono">
                            {t.entryTime} ({wDay.slice(0, 3)})
                          </p>
                        </td>

                        {/* Contract details */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <p className="font-bold text-zinc-200">
                            {t.underlyingSymbol} {t.strikePrice ? Number(t.strikePrice) : ""}{" "}
                            {t.optionType}
                          </p>
                          <p className="text-[10px] text-zinc-500 font-mono">
                            Exp: {t.expiryDate || "N/A"}
                          </p>
                        </td>

                        {/* Lots/Qty */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <p className="text-zinc-300 font-medium">
                            {t.numberOfLots} Lots ({t.quantity} Qty)
                          </p>
                          <span className={`inline-block mt-1 text-[9px] font-bold px-1.5 py-0.2 rounded border ${
                            t.isPaper
                              ? "bg-zinc-950 text-zinc-400 border-zinc-800"
                              : "bg-emerald-950/20 text-emerald-400 border-emerald-900/40"
                          }`}>
                            {t.isPaper ? "Paper" : "Live"}
                          </span>
                        </td>

                        {/* Pricing */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <p className="text-zinc-300">
                            Buy: <span className="font-mono">₹{Number(t.entryPrice).toFixed(1)}</span>
                          </p>
                          <p className="text-[10px] text-zinc-500">
                            Sell:{" "}
                            <span className="font-mono font-semibold">
                              {t.exitPrice ? `₹${Number(t.exitPrice).toFixed(1)}` : "Open"}
                            </span>
                          </p>
                        </td>

                        {/* Strategy / Compliance */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <p className="text-zinc-300 font-medium">{t.strategyName}</p>
                          <span
                            className={`inline-block mt-1 rounded-full px-2 py-0.2 text-[9px] font-bold border ${
                              t.ruleFollowed
                                ? "bg-emerald-950/20 text-emerald-400 border-emerald-900/40"
                                : "bg-red-950/20 text-red-400 border-red-900/40"
                            }`}
                          >
                            {t.ruleFollowed ? "Rule Compliant" : "Rule Broken"}
                          </span>
                        </td>

                        {/* P&L */}
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          {t.exitPrice ? (
                            <>
                              <p className={`font-bold text-sm ${isProfit ? "text-emerald-400" : "text-red-400"}`}>
                                {isProfit ? "+" : ""}
                                {formatINR(netNum)}
                              </p>
                              <p className="text-[9px] text-zinc-500">
                                Charges: ₹{(Number(t.brokerage) + Number(t.charges)).toFixed(0)}
                              </p>
                            </>
                          ) : (
                            <span className="text-zinc-500 italic">Position Open</span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="px-6 py-4 whitespace-nowrap text-center">
                          <div className="flex items-center justify-center gap-2">
                            <Link
                              href={`/trades/${t.id}`}
                              className="p-1 text-zinc-400 hover:text-white rounded hover:bg-zinc-800 transition-colors"
                              title="View Details"
                            >
                              <Eye className="h-4 w-4" />
                            </Link>
                            <button
                              onClick={() => handleDelete(t.id)}
                              disabled={deletingId === t.id}
                              className="p-1 text-zinc-500 hover:text-red-400 rounded hover:bg-zinc-800 transition-colors disabled:opacity-50"
                              title="Delete Trade"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Cards View */}
            <div className="md:hidden divide-y divide-zinc-900">
              {filteredTrades.map((t) => {
                const netNum = Number(t.netPnl || 0);
                const isProfit = netNum >= 0;
                const wDay = getWeekday(t.tradeDate);
                return (
                  <div key={t.id} className="p-4 space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-zinc-200">
                            {t.underlyingSymbol} {t.strikePrice ? Number(t.strikePrice) : ""}{" "}
                            {t.optionType}
                          </span>
                          <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${
                            t.isPaper
                              ? "bg-zinc-950 text-zinc-400 border-zinc-800"
                              : "bg-emerald-950/20 text-emerald-400 border-emerald-900/40"
                          }`}>
                            {t.isPaper ? "Paper" : "Live"}
                          </span>
                        </div>
                        <p className="text-[10px] text-zinc-500 font-mono mt-0.5">
                          {t.tradeDate} {t.entryTime} ({wDay.slice(0, 3)})
                        </p>
                      </div>

                      {t.exitPrice ? (
                        <div className="text-right">
                          <p className={`font-bold text-sm ${isProfit ? "text-emerald-400" : "text-red-400"}`}>
                            {isProfit ? "+" : ""}
                            {formatINR(netNum)}
                          </p>
                        </div>
                      ) : (
                        <span className="text-xs text-zinc-500 italic">Open</span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] text-zinc-400">
                      <div>
                        <span className="text-zinc-500">Position:</span> {t.numberOfLots} Lots ({t.quantity} qty)
                      </div>
                      <div>
                        <span className="text-zinc-500">Entry:</span> ₹{Number(t.entryPrice).toFixed(1)}
                      </div>
                      <div>
                        <span className="text-zinc-500">Exit:</span> {t.exitPrice ? `₹${Number(t.exitPrice).toFixed(1)}` : "Open"}
                      </div>
                      <div>
                        <span className="text-zinc-500">Strategy:</span> {t.strategyName}
                      </div>
                    </div>

                    <div className="flex justify-between items-center pt-2 border-t border-zinc-900/60">
                      <span
                        className={`rounded-full px-2 py-0.2 text-[9px] font-bold border ${
                          t.ruleFollowed
                            ? "bg-emerald-950/20 text-emerald-400 border-emerald-900/40"
                            : "bg-red-950/20 text-red-400 border-red-900/40"
                        }`}
                      >
                        {t.ruleFollowed ? "Compliant" : "Violated"}
                      </span>
                      
                      <div className="flex gap-2">
                        <Link
                          href={`/trades/${t.id}`}
                          className="flex items-center gap-1 text-[11px] font-semibold text-zinc-400 hover:text-white py-1 px-2.5 rounded bg-zinc-950 border border-zinc-900 min-h-[44px]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Link>
                        <button
                          onClick={() => handleDelete(t.id)}
                          className="flex items-center gap-1 text-[11px] font-semibold text-red-400 hover:text-red-300 py-1 px-2.5 rounded bg-red-950/10 border border-red-900/20 min-h-[44px]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
