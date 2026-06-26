"use client";

import React, { useState, useEffect } from "react";
import { runSimulation, generateRandomSequence, generateLosingStreakSequence, runRRComparison, SimulationResult } from "@/lib/simulator";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";
import {
  Gauge,
  Play,
  RotateCcw,
  Sparkles,
  DollarSign,
  TrendingUp,
  AlertOctagon,
  Award,
  BookOpen,
} from "lucide-react";

interface SimulatorClientProps {
  riskProfile: any;
}

export default function SimulatorClient({ riskProfile }: SimulatorClientProps) {
  // Simulator inputs state (initialized with user settings)
  const [startingCapital, setStartingCapital] = useState(Number(riskProfile.startingCapital));
  const [mode, setMode] = useState<"FIXED" | "COMPOUNDING" | "RISK_PCT">("COMPOUNDING");
  const [fixedLots, setFixedLots] = useState(1);
  const [riskPercentage, setRiskPercentage] = useState(2);
  const [lotsLimit, setLotsLimit] = useState(Number(riskProfile.maxLotsAllowed));
  const [stopLossPoints, setStopLossPoints] = useState(Number(riskProfile.defaultStopLossPoints));
  const [rewardRiskRatio, setRewardRiskRatio] = useState(Number(riskProfile.defaultRewardRiskRatio));
  const [capitalUsedPerLot, setCapitalUsedPerLot] = useState(Number(riskProfile.capitalUsedPerLot));
  const [lotSize, setLotSize] = useState(Number(riskProfile.lotSize));
  const [brokeragePerOrder, setBrokeragePerOrder] = useState(Number(riskProfile.brokeragePerOrder));
  const [ordersPerTrade, setOrdersPerTrade] = useState(2);
  const [otherChargesPerLot, setOtherChargesPerLot] = useState(15); // flat fee assumption for simulator
  
  const [withdrawalAmount, setWithdrawalAmount] = useState(Number(riskProfile.defaultWithdrawalAmount));
  const [withdrawalFrequencyDays, setWithdrawalFrequencyDays] = useState(Number(riskProfile.withdrawalFrequencyDays));
  const [firstWithdrawalDay, setFirstWithdrawalDay] = useState(Number(riskProfile.firstWithdrawalDay));
  const [slippagePoints, setSlippagePoints] = useState(Number(riskProfile.additionalChargesJson.slippagePoints));
  
  const [numDays, setNumDays] = useState(50);
  const [winRate, setWinRate] = useState(55); // default 55% win rate

  // Stress tests and modes
  const [runType, setRunType] = useState<"STANDARD" | "MONTE_CARLO" | "LOSING_STREAK" | "RR_COMPARISON">("STANDARD");
  const [consecutiveLosses, setConsecutiveLosses] = useState(5); // losing streak length

  // Results State
  const [results, setResults] = useState<SimulationResult | null>(null);
  const [rrComparisonResults, setRrComparisonResults] = useState<Record<number, SimulationResult> | null>(null);

  // Run simulation function
  const handleRun = () => {
    const params = {
      startingCapital,
      mode,
      fixedLots,
      riskPercentage,
      lotsLimit,
      stopLossPoints,
      rewardRiskRatio,
      capitalUsedPerLot,
      lotSize,
      brokeragePerOrder,
      ordersPerTrade,
      otherChargesPerLot,
      withdrawalAmount,
      withdrawalFrequencyDays,
      firstWithdrawalDay,
      slippagePoints,
      numDays,
      winRate,
    };

    if (runType === "STANDARD") {
      // Generate a static balanced sequence based on win rate
      // e.g. alternate win/loss based on count
      const winsCount = Math.floor((numDays * winRate) / 100);
      const sequence: ("WIN" | "LOSS")[] = [];
      for (let i = 0; i < numDays; i++) {
        if (i < winsCount) sequence.push("WIN");
        else sequence.push("LOSS");
      }
      // Shuffle sequence for realistic alternation
      sequence.sort(() => Math.random() - 0.5);

      const simResults = runSimulation({ ...params, sequence });
      setResults(simResults);
      setRrComparisonResults(null);
    } else if (runType === "MONTE_CARLO") {
      // Pure random sequence
      const simResults = runSimulation(params);
      setResults(simResults);
      setRrComparisonResults(null);
    } else if (runType === "LOSING_STREAK") {
      // Force starting losing streak
      const sequence = generateLosingStreakSequence(numDays, consecutiveLosses);
      const simResults = runSimulation({ ...params, sequence });
      setResults(simResults);
      setRrComparisonResults(null);
    } else if (runType === "RR_COMPARISON") {
      // Runs R:R 1.0, 2.0, 3.0 comparisons
      const ratios = [1.0, 1.5, 2.0, 3.0];
      const comparison = runRRComparison(params, ratios);
      setRrComparisonResults(comparison);
      setResults(comparison[2.0] || comparison[1.5]); // default show 2.0 in text results
    }
  };

  // Run on mount
  useEffect(() => {
    handleRun();
  }, []);

  // Format currency
  const formatINR = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val);
  };

  // Prepare chart data
  let chartData: any[] = [];
  if (runType === "RR_COMPARISON" && rrComparisonResults) {
    // Merge capitals for comparison
    const maxRowsLength = Math.max(
      ...Object.values(rrComparisonResults).map((r) => r.rows.length)
    );
    for (let i = 0; i < maxRowsLength; i++) {
      const rowData: any = { day: i };
      for (const [rr, res] of Object.entries(rrComparisonResults)) {
        if (res.rows[i]) {
          rowData[`RR_${rr}`] = res.rows[i].endingCapital;
        } else {
          rowData[`RR_${rr}`] = res.endingCapital; // default to final capital if stopped early
        }
      }
      chartData.push(rowData);
    }
  } else if (results) {
    chartData = results.rows.map((row, idx) => ({
      day: idx + 1,
      Capital: row.endingCapital,
    }));
    // Insert starting capital at beginning
    chartData.unshift({ day: 0, Capital: startingCapital });
  }

  const getRowBgColor = (result: string | null) => {
    if (result === "WIN") return "bg-emerald-950/20 text-emerald-400";
    if (result === "LOSS") return "bg-red-950/20 text-red-400";
    if (result === "WITHDRAWAL") return "bg-amber-950/20 text-amber-400";
    if (result === "STOPPED") return "bg-red-950/40 border border-red-900 text-red-300 font-semibold";
    return "";
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-100 flex items-center gap-2">
          <Gauge className="h-6 w-6 text-emerald-500" />
          Trade Discipline Simulator
        </h1>
        <p className="text-sm text-zinc-400">
          Run compounding math simulations, test consecutive losing streaks, and analyze R:R impact on your capital curve.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Inputs panel (takes 4 cols) */}
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-5 shadow-sm space-y-5 lg:col-span-4 max-h-[85vh] overflow-y-auto">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 border-b border-zinc-900 pb-2">
            Simulation Parameters
          </h3>

          <div className="space-y-4 text-xs">
            {/* Mode selection */}
            <div>
              <label className="block text-[10px] text-zinc-500 uppercase font-semibold mb-1">Lot Sizing Mode</label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as any)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100 focus:border-emerald-500 focus:outline-none"
              >
                <option value="COMPOUNDING">Compounding Lots (Auto-scale)</option>
                <option value="FIXED">Fixed Lots</option>
                <option value="RISK_PCT">Risk Percentage of Capital</option>
              </select>
            </div>

            {mode === "FIXED" && (
              <div>
                <label className="block text-[10px] text-zinc-500 uppercase font-semibold mb-1">Fixed Lots Quantity</label>
                <input
                  type="number"
                  min={1}
                  value={fixedLots}
                  onChange={(e) => setFixedLots(parseInt(e.target.value) || 1)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            )}

            {mode === "RISK_PCT" && (
              <div>
                <label className="block text-[10px] text-zinc-500 uppercase font-semibold mb-1">Risk Percentage Per Trade (%)</label>
                <input
                  type="number"
                  step="0.5"
                  min={0.5}
                  max={100}
                  value={riskPercentage}
                  onChange={(e) => setRiskPercentage(parseFloat(e.target.value) || 2)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-zinc-500 uppercase font-semibold mb-1">Starting Capital (₹)</label>
                <input
                  type="number"
                  value={startingCapital}
                  onChange={(e) => setStartingCapital(parseFloat(e.target.value) || 0)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100 focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[10px] text-zinc-500 uppercase font-semibold mb-1">Max Lots Limit</label>
                <input
                  type="number"
                  value={lotsLimit}
                  onChange={(e) => setLotsLimit(parseInt(e.target.value) || 1)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100 focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-zinc-500 uppercase font-semibold mb-1">Capital Per Lot (₹)</label>
                <input
                  type="number"
                  value={capitalUsedPerLot}
                  onChange={(e) => setCapitalUsedPerLot(parseFloat(e.target.value) || 1)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100 focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[10px] text-zinc-500 uppercase font-semibold mb-1">Lot Size (Qty)</label>
                <input
                  type="number"
                  value={lotSize}
                  onChange={(e) => setLotSize(parseInt(e.target.value) || 1)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-zinc-500 uppercase font-semibold mb-1">SL Points</label>
                <input
                  type="number"
                  value={stopLossPoints}
                  onChange={(e) => setStopLossPoints(parseFloat(e.target.value) || 0)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-[10px] text-zinc-500 uppercase font-semibold mb-1">Reward:Risk (Ratio)</label>
                <input
                  type="number"
                  step="0.1"
                  value={rewardRiskRatio}
                  onChange={(e) => setRewardRiskRatio(parseFloat(e.target.value) || 1)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100"
                />
              </div>
            </div>

            {/* Run Types */}
            <div>
              <label className="block text-[10px] text-zinc-500 uppercase font-semibold mb-1">Simulation Mode</label>
              <select
                value={runType}
                onChange={(e) => setRunType(e.target.value as any)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100 focus:border-emerald-500"
              >
                <option value="STANDARD">Standard Balanced Sequence</option>
                <option value="MONTE_CARLO">Monte Carlo (Random Sequence)</option>
                <option value="LOSING_STREAK">Losing Streak Stress Test</option>
                <option value="RR_COMPARISON">R:R Comparison Mode</option>
              </select>
            </div>

            {runType === "LOSING_STREAK" && (
              <div>
                <label className="block text-[10px] text-zinc-500 uppercase font-semibold mb-1">Starting Losing Streak (Trades)</label>
                <input
                  type="number"
                  min={1}
                  value={consecutiveLosses}
                  onChange={(e) => setConsecutiveLosses(parseInt(e.target.value) || 3)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100 focus:border-emerald-500"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-zinc-500 uppercase font-semibold mb-1">Total Days</label>
                <input
                  type="number"
                  value={numDays}
                  onChange={(e) => setNumDays(parseInt(e.target.value) || 10)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-[10px] text-zinc-500 uppercase font-semibold mb-1">Win Rate (%)</label>
                <input
                  type="number"
                  max={100}
                  value={winRate}
                  onChange={(e) => setWinRate(parseInt(e.target.value) || 50)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100"
                />
              </div>
            </div>

            {/* Charges */}
            <div className="border-t border-zinc-900 pt-3 grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-zinc-500 uppercase font-semibold mb-1">Slippages (Points)</label>
                <input
                  type="number"
                  step="0.05"
                  value={slippagePoints}
                  onChange={(e) => setSlippagePoints(parseFloat(e.target.value) || 0)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-[10px] text-zinc-500 uppercase font-semibold mb-1">Flat Charges/Lot (₹)</label>
                <input
                  type="number"
                  value={otherChargesPerLot}
                  onChange={(e) => setOtherChargesPerLot(parseInt(e.target.value) || 0)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100"
                />
              </div>
            </div>

            {/* Withdrawals */}
            <div className="border-t border-zinc-900 pt-3 grid grid-cols-3 gap-2">
              <div className="col-span-1">
                <label className="block text-[9px] text-zinc-500 uppercase font-semibold mb-1">Withdrawal (₹)</label>
                <input
                  type="number"
                  value={withdrawalAmount}
                  onChange={(e) => setWithdrawalAmount(parseFloat(e.target.value) || 0)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-1 text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-[9px] text-zinc-500 uppercase font-semibold mb-1">Freq (Days)</label>
                <input
                  type="number"
                  value={withdrawalFrequencyDays}
                  onChange={(e) => setWithdrawalFrequencyDays(parseInt(e.target.value) || 1)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-1 text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-[9px] text-zinc-500 uppercase font-semibold mb-1">First Day</label>
                <input
                  type="number"
                  value={firstWithdrawalDay}
                  onChange={(e) => setFirstWithdrawalDay(parseInt(e.target.value) || 1)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-1 text-zinc-100"
                />
              </div>
            </div>

            <button
              onClick={handleRun}
              className="flex w-full justify-center items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 py-2.5 text-xs font-semibold text-white transition-colors focus:outline-none min-h-[44px]"
            >
              <Play className="h-4 w-4 fill-white" />
              Run Simulation Sequence
            </button>
          </div>
        </div>

        {/* Results panel (takes 8 cols) */}
        <div className="space-y-6 lg:col-span-8">
          {/* Summary KPIs card */}
          {results && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {/* Ending Capital */}
              <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-4 text-center">
                <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Ending Capital</span>
                <span className="text-lg font-bold text-zinc-100 mt-1 block">
                  {formatINR(results.endingCapital)}
                </span>
              </div>

              {/* Drawdown */}
              <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-4 text-center">
                <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Max Drawdown</span>
                <span className="text-lg font-bold text-red-400 mt-1 block">
                  {formatINR(results.maxDrawdown)} ({results.maxDrawdownPct.toFixed(1)}%)
                </span>
              </div>

              {/* Survival */}
              <div className={`rounded-xl border border-zinc-800 p-4 text-center ${
                results.survivalStatus === "SURVIVED"
                  ? "bg-emerald-950/20 border-emerald-900/60"
                  : "bg-red-950/20 border-red-900/60"
              }`}>
                <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block">Survival Status</span>
                <span className={`text-sm font-black mt-1 block ${
                  results.survivalStatus === "SURVIVED" ? "text-emerald-400" : "text-red-400"
                }`}>
                  {results.survivalStatus}
                  {results.failureReason && <span className="text-[9px] block font-normal mt-0.5">{results.failureReason}</span>}
                </span>
              </div>

              {/* Net profit */}
              <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-4 text-center">
                <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Net Profit</span>
                <span className={`text-lg font-bold mt-1 block ${
                  results.netProfit >= 0 ? "text-emerald-400" : "text-red-400"
                }`}>
                  {results.netProfit >= 0 ? "+" : ""}
                  {formatINR(results.netProfit)}
                </span>
              </div>

              {/* Withdrawals */}
              <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-4 text-center">
                <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Total Withdrawals</span>
                <span className="text-lg font-bold text-amber-400 mt-1 block">
                  {formatINR(results.totalWithdrawals)}
                </span>
              </div>

              {/* Charges */}
              <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-4 text-center">
                <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Total Charges</span>
                <span className="text-lg font-bold text-zinc-400 mt-1 block">
                  {formatINR(results.totalCharges)}
                </span>
              </div>
            </div>
          )}

          {/* Growth Chart */}
          <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-4">
              {runType === "RR_COMPARISON" ? "Reward:Risk Ratio Curve Comparison" : "Account Value Projection"}
            </h3>

            <div className="h-[300px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f1f23" vertical={false} />
                  <XAxis dataKey="day" stroke="#52525b" fontSize={10} />
                  <YAxis
                    stroke="#52525b"
                    fontSize={10}
                    tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#09090b", borderColor: "#27272a" }}
                    itemStyle={{ fontSize: "12px" }}
                    labelStyle={{ fontSize: "10px", color: "#52525b" }}
                  />
                  <Legend wrapperStyle={{ fontSize: "10px", paddingTop: "10px" }} />
                  {runType === "RR_COMPARISON" ? (
                    <>
                      <Line type="monotone" dataKey="RR_1" name="R:R = 1:1" stroke="#f87171" strokeWidth={1.5} dot={false} />
                      <Line type="monotone" dataKey="RR_1.5" name="R:R = 1:1.5" stroke="#fbbf24" strokeWidth={1.5} dot={false} />
                      <Line type="monotone" dataKey="RR_2" name="R:R = 1:2" stroke="#34d399" strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="RR_3" name="R:R = 1:3" stroke="#818cf8" strokeWidth={1.5} dot={false} />
                    </>
                  ) : (
                    <Line
                      type="monotone"
                      dataKey="Capital"
                      name="Capital"
                      stroke="#10b981"
                      strokeWidth={2}
                      dot={false}
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Ledger Table */}
          {results && (
            <div className="rounded-xl border border-zinc-800 bg-[#09090b] overflow-hidden">
              <div className="px-5 py-4 border-b border-zinc-800">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Simulation Ledger</h3>
              </div>
              <div className="max-h-[300px] overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-zinc-800 bg-zinc-950 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      <th className="px-4 py-2">Sequence</th>
                      <th className="px-4 py-2">Capital</th>
                      <th className="px-4 py-2 text-center">Lots</th>
                      <th className="px-4 py-2 text-center">Result</th>
                      <th className="px-4 py-2 text-right">P&L (Net)</th>
                      <th className="px-4 py-2 text-right">Withdrawal</th>
                      <th className="px-4 py-2 text-right">Ending Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-900">
                    {results.rows.map((row, idx) => (
                      <tr key={idx} className={`hover:bg-zinc-900/10 ${getRowBgColor(row.result)}`}>
                        <td className="px-4 py-2 whitespace-nowrap font-medium text-zinc-300">
                          {row.tradeSequence}
                        </td>
                        <td className="px-4 py-2 whitespace-nowrap text-zinc-400 font-mono">
                          {formatINR(row.startingCapital)}
                        </td>
                        <td className="px-4 py-2 whitespace-nowrap text-center font-bold">
                          {row.lots > 0 ? row.lots : "-"}
                        </td>
                        <td className="px-4 py-2 whitespace-nowrap text-center font-bold">
                          {row.result}
                        </td>
                        <td className={`px-4 py-2 whitespace-nowrap text-right font-mono font-bold ${
                          row.netPnL >= 0 ? "text-emerald-400" : "text-red-400"
                        }`}>
                          {row.netPnL !== 0 ? (row.netPnL > 0 ? "+" : "") + formatINR(row.netPnL) : "-"}
                        </td>
                        <td className="px-4 py-2 whitespace-nowrap text-right text-amber-400 font-mono font-bold">
                          {row.withdrawalAmount > 0 ? `-${formatINR(row.withdrawalAmount)}` : "-"}
                        </td>
                        <td className="px-4 py-2 whitespace-nowrap text-right text-zinc-200 font-mono font-bold">
                          {formatINR(row.endingCapital)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
