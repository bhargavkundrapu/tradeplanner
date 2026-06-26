"use client";

import React, { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  CartesianGrid,
} from "recharts";
import {
  LineChart,
  Line,
} from "recharts";
import {
  PieChart,
  Pie,
} from "recharts";
import {
  LineChart as RechartLineChart,
} from "recharts";
import {
  TrendingUp,
  TrendingDown,
  Filter,
  RotateCcw,
  Percent,
  Layers,
  Activity,
  Smile,
  ShieldCheck,
  Briefcase,
  Download,
} from "lucide-react";

interface TradeItem {
  id: string;
  tradeDate: string;
  entryTime: string;
  isPaper: boolean;
  instrumentType: string;
  optionType: string | null;
  underlyingSymbol: string;
  strikePrice: string | null;
  numberOfLots: number;
  quantity: number;
  entryPrice: string;
  exitPrice: string | null;
  stopLossPrice: string | null;
  targetPrice: string | null;
  plannedRisk: string | null;
  plannedReward: string | null;
  rewardRiskRatio: string | null;
  ruleFollowed: boolean;
  mistakeTags: any;
  notes: string | null;
  netPnl: string | null;
  grossPnl: string | null;
  brokerage: string | null;
  charges: string | null;
  strategyName: string;
  strategyId: string | null;
  marketCondition: string | null;
  emotionBefore: string | null;
  emotionAfter: string | null;
  createdAt: any;
}

interface AnalyticsClientProps {
  tradesList: TradeItem[];
  strategies: { id: string; name: string }[];
  totalWithdrawals: number;
}

export default function AnalyticsClient({ tradesList, strategies, totalWithdrawals }: AnalyticsClientProps) {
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
    const day = d.getDay();
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    return days[day];
  };

  // Filter Logic
  const filteredTrades = tradesList.filter((t) => {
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

  // Metric Computations
  let totalNet = 0;
  let totalGross = 0;
  let totalBrokerage = 0;
  let totalCharges = 0;
  let winCount = 0;
  let lossCount = 0;
  let ruleFollowedCount = 0;
  
  let sumWinPnl = 0;
  let sumLossPnl = 0;

  let sumRMultiple = 0;
  let rMultipleCount = 0;

  // Streak calculators
  let longestWinStreak = 0;
  let longestLossStreak = 0;
  let currentWinStreak = 0;
  let currentLossStreak = 0;

  // Sort filtered trades chronologically to compute drawdown and streaks correctly
  const chronoTrades = [...filteredTrades].sort((a, b) => {
    if (a.tradeDate !== b.tradeDate) return a.tradeDate.localeCompare(b.tradeDate);
    return a.entryTime.localeCompare(b.entryTime);
  });

  // Peak/drawdown trackers
  let runningEquity = 0;
  let peakEquity = 0;
  let maxDD = 0;

  chronoTrades.forEach((t) => {
    const netPnl = Number(t.netPnl || 0);
    const grossPnl = Number(t.grossPnl || 0);
    const brok = Number(t.brokerage || 0);
    const chg = Number(t.charges || 0);

    totalNet += netPnl;
    totalGross += grossPnl;
    totalBrokerage += brok;
    totalCharges += chg;

    runningEquity += netPnl;
    if (runningEquity > peakEquity) peakEquity = runningEquity;
    const currentDD = peakEquity - runningEquity;
    if (currentDD > maxDD) maxDD = currentDD;

    if (t.exitPrice) {
      if (netPnl > 0) {
        winCount++;
        sumWinPnl += netPnl;
        currentWinStreak++;
        if (currentWinStreak > longestWinStreak) longestWinStreak = currentWinStreak;
        currentLossStreak = 0;
      } else if (netPnl < 0) {
        lossCount++;
        sumLossPnl += Math.abs(netPnl);
        currentLossStreak++;
        if (currentLossStreak > longestLossStreak) longestLossStreak = currentLossStreak;
        currentWinStreak = 0;
      }

      // R multiple calculation
      if (t.plannedRisk && Number(t.plannedRisk) > 0) {
        const rMult = netPnl / Number(t.plannedRisk);
        sumRMultiple += rMult;
        rMultipleCount++;
      }
    }

    if (t.ruleFollowed) ruleFollowedCount++;
  });

  const totalClosed = winCount + lossCount;
  const winRate = totalClosed > 0 ? (winCount / totalClosed) * 100 : 0;
  const expectancy = totalClosed > 0 ? totalNet / totalClosed : 0;
  const averageWin = winCount > 0 ? sumWinPnl / winCount : 0;
  const averageLoss = lossCount > 0 ? sumLossPnl / lossCount : 0;
  const profitFactor = sumLossPnl > 0 ? sumWinPnl / sumLossPnl : sumWinPnl > 0 ? 999 : 0;
  const ruleAdherence = filteredTrades.length > 0 ? (ruleFollowedCount / filteredTrades.length) * 100 : 100;
  const avgRMultiple = rMultipleCount > 0 ? sumRMultiple / rMultipleCount : 0;

  // Breakdown aggregations
  // 1. Strategy Breakdown
  const strategyStats: Record<string, { trades: number; netPnl: number; wins: number; closed: number }> = {};
  filteredTrades.forEach((t) => {
    const sName = t.strategyName || "No Strategy";
    if (!strategyStats[sName]) {
      strategyStats[sName] = { trades: 0, netPnl: 0, wins: 0, closed: 0 };
    }
    strategyStats[sName].trades++;
    const netVal = Number(t.netPnl || 0);
    strategyStats[sName].netPnl += netVal;
    if (t.exitPrice) {
      strategyStats[sName].closed++;
      if (netVal > 0) strategyStats[sName].wins++;
    }
  });
  const strategyChartData = Object.entries(strategyStats).map(([name, s]) => ({
    name,
    trades: s.trades,
    netPnl: s.netPnl,
    winRate: s.closed > 0 ? (s.wins / s.closed) * 100 : 0,
  })).sort((a, b) => b.netPnl - a.netPnl);

  // 2. Emotion Breakdown
  const emotionStats: Record<string, { trades: number; netPnl: number; wins: number; closed: number }> = {};
  filteredTrades.forEach((t) => {
    const emo = t.emotionBefore || "NEUTRAL";
    if (!emotionStats[emo]) {
      emotionStats[emo] = { trades: 0, netPnl: 0, wins: 0, closed: 0 };
    }
    emotionStats[emo].trades++;
    const netVal = Number(t.netPnl || 0);
    emotionStats[emo].netPnl += netVal;
    if (t.exitPrice) {
      emotionStats[emo].closed++;
      if (netVal > 0) emotionStats[emo].wins++;
    }
  });
  const emotionChartData = Object.entries(emotionStats).map(([name, s]) => ({
    name,
    trades: s.trades,
    netPnl: s.netPnl,
    winRate: s.closed > 0 ? (s.wins / s.closed) * 100 : 0,
  }));

  // 3. Weekday Breakdown
  const weekdayStats: Record<string, { trades: number; netPnl: number; wins: number; closed: number }> = {};
  filteredTrades.forEach((t) => {
    const wDay = getWeekday(t.tradeDate);
    if (!weekdayStats[wDay]) {
      weekdayStats[wDay] = { trades: 0, netPnl: 0, wins: 0, closed: 0 };
    }
    weekdayStats[wDay].trades++;
    const netVal = Number(t.netPnl || 0);
    weekdayStats[wDay].netPnl += netVal;
    if (t.exitPrice) {
      weekdayStats[wDay].closed++;
      if (netVal > 0) weekdayStats[wDay].wins++;
    }
  });
  const weekdaysOrder = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
  const weekdayChartData = weekdaysOrder.map((day) => {
    const s = weekdayStats[day] || { trades: 0, netPnl: 0, wins: 0, closed: 0 };
    return {
      name: day.slice(0, 3),
      trades: s.trades,
      netPnl: s.netPnl,
      winRate: s.closed > 0 ? (s.wins / s.closed) * 100 : 0,
    };
  });

  const formatINR = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-100 flex items-center gap-2">
          <Activity className="h-6 w-6 text-emerald-500" />
          Strategy & Behavior Analytics
        </h1>
        <p className="text-sm text-zinc-400">
          Trace psychological triggers, identify leaking setups, and calculate mathematical expectancy.
        </p>
      </div>

      {/* Filters block */}
      <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 text-zinc-200 font-semibold text-xs uppercase tracking-wider">
          <Filter className="h-4 w-4 text-emerald-400" />
          Filter Analytics Dataset
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          <div>
            <label className="block text-[10px] font-medium text-zinc-500 uppercase tracking-wider mb-1">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-1.5 px-3 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-[10px] font-medium text-zinc-500 uppercase tracking-wider mb-1">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-1.5 px-3 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-[10px] font-medium text-zinc-500 uppercase tracking-wider mb-1">Trade Mode</label>
            <select
              value={tradeType}
              onChange={(e) => setTradeType(e.target.value as any)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-xs text-zinc-100 focus:outline-none"
            >
              <option value="ALL">All Modes</option>
              <option value="LIVE">Live Trades Only</option>
              <option value="PAPER">Paper Trades Only</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-medium text-zinc-500 uppercase tracking-wider mb-1">Strategy</label>
            <select
              value={selectedStrategy}
              onChange={(e) => setSelectedStrategy(e.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-xs text-zinc-100 focus:outline-none"
            >
              <option value="ALL">All Strategies</option>
              {strategies.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-between items-center pt-2 border-t border-zinc-900">
          <p className="text-xs text-zinc-500">
            Selected dataset size: {filteredTrades.length} trades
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

      {/* Analytics KPIs grid */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {/* Net P&L */}
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-4 text-center">
          <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Net P&L</span>
          <span className={`text-xl font-extrabold mt-1 block ${totalNet >= 0 ? "text-emerald-400" : "text-red-400"}`}>
            {totalNet >= 0 ? "+" : ""}
            {formatINR(totalNet)}
          </span>
          <span className="text-[9px] text-zinc-500 block mt-1">
            Charges: {formatINR(totalBrokerage + totalCharges)}
          </span>
        </div>

        {/* Win Rate */}
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-4 text-center">
          <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Win Rate</span>
          <span className="text-xl font-extrabold mt-1 block text-zinc-100">
            {winRate.toFixed(1)}%
          </span>
          <span className="text-[9px] text-zinc-500 block mt-1">
            Wins: {winCount} | Losses: {lossCount}
          </span>
        </div>

        {/* Profit Factor */}
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-4 text-center">
          <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Profit Factor</span>
          <span className={`text-xl font-extrabold mt-1 block ${profitFactor >= 1.5 ? "text-emerald-400" : "text-amber-400"}`}>
            {profitFactor === 999 ? "∞" : profitFactor.toFixed(2)}
          </span>
          <span className="text-[9px] text-zinc-500 block mt-1">
            Expectancy: {expectancy >= 0 ? "+" : ""}
            {formatINR(expectancy)}
          </span>
        </div>

        {/* Adherence */}
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-4 text-center">
          <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Rule Adherence</span>
          <span className={`text-xl font-extrabold mt-1 block ${ruleAdherence >= 80 ? "text-emerald-400" : "text-red-400"}`}>
            {ruleAdherence.toFixed(0)}%
          </span>
          <span className="text-[9px] text-zinc-500 block mt-1">
            Adherent: {ruleFollowedCount} | Violated: {filteredTrades.length - ruleFollowedCount}
          </span>
        </div>
      </div>

      {/* Secondary Metrics Row */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4 text-xs">
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-3 text-center">
          <span className="text-zinc-500 block">Avg Win</span>
          <span className="font-bold text-emerald-400 mt-0.5 block">{formatINR(averageWin)}</span>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-3 text-center">
          <span className="text-zinc-500 block">Avg Loss</span>
          <span className="font-bold text-red-400 mt-0.5 block">-{formatINR(averageLoss)}</span>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-3 text-center">
          <span className="text-zinc-500 block">Avg R Multiple</span>
          <span className={`font-bold mt-0.5 block ${avgRMultiple >= 0 ? "text-emerald-400" : "text-red-400"}`}>
            {avgRMultiple.toFixed(2)}R
          </span>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-3 text-center">
          <span className="text-zinc-500 block">Max Streaks (W/L)</span>
          <span className="font-bold text-zinc-200 mt-0.5 block">
            {longestWinStreak} Wins / {longestLossStreak} Losses
          </span>
        </div>
      </div>

      {/* Charts breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Strategy Performance Chart */}
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-5 lg:col-span-8">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-4">
            Strategy-wise Net Realized P&L
          </h3>
          <div className="h-[250px] w-full min-w-0">
            {strategyChartData.length === 0 ? (
              <p className="text-xs text-zinc-500 py-12 text-center">No strategy performance logs.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={strategyChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f1f23" vertical={false} />
                  <XAxis dataKey="name" stroke="#52525b" fontSize={10} tickLine={false} />
                  <YAxis stroke="#52525b" fontSize={10} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#09090b", borderColor: "#27272a" }}
                    itemStyle={{ fontSize: "12px" }}
                    labelStyle={{ fontSize: "10px", color: "#52525b" }}
                  />
                  <Bar dataKey="netPnl">
                    {strategyChartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.netPnl >= 0 ? "#10b981" : "#ef4444"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Emotion breakdown */}
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-5 lg:col-span-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-4">
            Emotion vs Win Rate (%)
          </h3>
          <div className="h-[250px] w-full min-w-0">
            {emotionChartData.length === 0 ? (
              <p className="text-xs text-zinc-500 py-12 text-center">No emotional performance logs.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={emotionChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f1f23" vertical={false} />
                  <XAxis dataKey="name" stroke="#52525b" fontSize={10} tickLine={false} />
                  <YAxis stroke="#52525b" fontSize={10} tickFormatter={(v) => `${v}%`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#09090b", borderColor: "#27272a" }}
                    itemStyle={{ fontSize: "12px" }}
                  />
                  <Bar dataKey="winRate" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Weekdays performance */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-5 lg:col-span-6">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-4">
            Weekday-wise Performance (Net P&L)
          </h3>
          <div className="h-[200px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekdayChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f1f23" vertical={false} />
                <XAxis dataKey="name" stroke="#52525b" fontSize={10} tickLine={false} />
                <YAxis stroke="#52525b" fontSize={10} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#09090b", borderColor: "#27272a" }}
                  itemStyle={{ fontSize: "12px" }}
                />
                <Bar dataKey="netPnl">
                  {weekdayChartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.netPnl >= 0 ? "#10b981" : "#ef4444"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Paper vs Live Performance breakdown */}
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-5 lg:col-span-6 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Live vs Paper Performance Analysis
          </h3>
          
          <div className="grid grid-cols-2 gap-4 text-xs pt-2">
            {/* Live Stats */}
            <div className="bg-zinc-950 p-4 rounded-lg border border-zinc-900 space-y-2">
              <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Live Trades</span>
              <p className="text-lg font-bold text-zinc-200">
                {formatINR(chronoTrades.filter(t => !t.isPaper).reduce((acc, curr) => acc + Number(curr.netPnl || 0), 0))}
              </p>
              <p className="text-[10px] text-zinc-500">
                Trades count: {chronoTrades.filter(t => !t.isPaper).length}
              </p>
            </div>

            {/* Paper Stats */}
            <div className="bg-zinc-950 p-4 rounded-lg border border-zinc-900 space-y-2">
              <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Paper Trades</span>
              <p className="text-lg font-bold text-zinc-400">
                {formatINR(chronoTrades.filter(t => t.isPaper).reduce((acc, curr) => acc + Number(curr.netPnl || 0), 0))}
              </p>
              <p className="text-[10px] text-zinc-500">
                Trades count: {chronoTrades.filter(t => t.isPaper).length}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
