"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { updateTrade, deleteTrade } from "@/app/actions/trades";
import { calculateChargesDetail, calculateGrossPnL, calculateNetPnL } from "@/lib/calculations";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Layers,
  Sparkles,
  Smile,
  AlertTriangle,
  FileText,
  Image as ImageIcon,
  DollarSign,
  Trash2,
  Edit2,
  CheckCircle,
  FileUp,
} from "lucide-react";

interface ScreenshotItem {
  id: string;
  type: string;
  imageUrl: string;
}

interface TradeDetailsClientProps {
  trade: any;
  screenshots: ScreenshotItem[];
  strategies: { id: string; name: string }[];
  riskProfile: any;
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

export default function TradeDetailsClient({
  trade,
  screenshots: initialScreenshots,
  strategies,
  riskProfile,
}: TradeDetailsClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"overview" | "edit">("overview");
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Screenshots state
  const [screenshots, setScreenshots] = useState<ScreenshotItem[]>(initialScreenshots);
  const [uploadingBefore, setUploadingBefore] = useState(false);
  const [uploadingAfter, setUploadingAfter] = useState(false);

  // Form State for Editing
  const [tradeDate, setTradeDate] = useState(trade.tradeDate);
  const [entryTime, setEntryTime] = useState(trade.entryTime);
  const [exitTime, setExitTime] = useState(trade.exitTime || "");
  const [numberOfLots, setNumberOfLots] = useState(Number(trade.numberOfLots));
  const [entryPrice, setEntryPrice] = useState(trade.entryPrice);
  const [exitPrice, setExitPrice] = useState(trade.exitPrice || "");
  const [stopLossPrice, setStopLossPrice] = useState(trade.stopLossPrice || "");
  const [targetPrice, setTargetPrice] = useState(trade.targetPrice || "");
  const [strategyId, setStrategyId] = useState(trade.strategyId || "");
  const [marketCondition, setMarketCondition] = useState(trade.marketCondition || "RANGEBOUND");
  const [entryReason, setEntryReason] = useState(trade.entryReason || "");
  const [emotionBefore, setEmotionBefore] = useState(trade.emotionBefore || "CALM");
  const [emotionAfter, setEmotionAfter] = useState(trade.emotionAfter || "NEUTRAL");
  const [ruleFollowed, setRuleFollowed] = useState(trade.ruleFollowed);
  const [selectedMistakes, setSelectedMistakes] = useState<string[]>(trade.mistakeTags || []);
  const [notes, setNotes] = useState(trade.notes || "");

  // Format currency helper
  const formatINR = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);
  };

  const chargesSettings = riskProfile.additionalChargesJson;
  const quantity = numberOfLots * (trade.optionType ? riskProfile.lotSize : 1);

  // Live calculations for Overview
  const gross = trade.exitPrice
    ? calculateGrossPnL(Number(trade.entryPrice), Number(trade.exitPrice), trade.quantity)
    : 0;

  const chargesDetail = trade.exitPrice
    ? calculateChargesDetail(
        Number(trade.entryPrice),
        Number(trade.exitPrice),
        trade.quantity,
        2,
        Number(riskProfile.brokeragePerOrder),
        chargesSettings
      )
    : null;

  const net = trade.exitPrice
    ? calculateNetPnL(
        Number(trade.entryPrice),
        Number(trade.exitPrice),
        trade.quantity,
        2,
        Number(riskProfile.brokeragePerOrder),
        chargesSettings
      )
    : 0;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: "BEFORE" | "AFTER") => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (type === "BEFORE") setUploadingBefore(true);
    else setUploadingAfter(true);

    setError(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`/api/screenshots/upload?tradeId=${trade.id}&type=${type}`, {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (data.success) {
        setScreenshots((prev) => [
          ...prev.filter((img) => !(img.type === type)),
          { id: data.id, type, imageUrl: data.url },
        ]);
        setSuccessMsg(`Uploaded ${type} screenshot successfully.`);
      } else {
        setError(data.error || "Failed to upload image.");
      }
    } catch (err) {
      console.error(err);
      setError("Image upload failed due to server error.");
    } finally {
      setUploadingBefore(false);
      setUploadingAfter(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    const payload = {
      tradeDate,
      entryTime,
      exitTime: exitTime || null,
      isPaper: trade.isPaper,
      instrumentType: trade.instrumentType,
      optionType: trade.optionType,
      underlyingSymbol: trade.underlyingSymbol,
      strikePrice: trade.strikePrice ? parseFloat(trade.strikePrice) : null,
      expiryDate: trade.expiryDate,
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
      const res = await updateTrade(trade.id, payload);
      if (res.success) {
        setSuccessMsg(res.message);
        setActiveTab("overview");
        router.refresh();
      } else {
        setError(res.message);
      }
    } catch (err: any) {
      setError(err?.message || "Failed to update trade.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this trade? This will reverse its P&L impact on your capital.")) {
      return;
    }
    setDeleting(true);
    try {
      await deleteTrade(trade.id);
      router.push("/trades");
      router.refresh();
    } catch (err) {
      console.error(err);
      setError("Delete failed.");
      setDeleting(false);
    }
  };

  const beforeImg = screenshots.find((s) => s.type === "BEFORE");
  const afterImg = screenshots.find((s) => s.type === "AFTER");

  return (
    <div className="space-y-6">
      {/* Top back line */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/trades"
          className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Journal
        </Link>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab(activeTab === "overview" ? "edit" : "overview")}
            className="flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 hover:bg-zinc-700 py-1.5 px-3.5 text-xs font-semibold text-zinc-200 transition-all min-h-[44px] sm:min-h-0"
          >
            <Edit2 className="h-3.5 w-3.5" />
            {activeTab === "overview" ? "Edit Trade" : "View Overview"}
          </button>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="flex items-center gap-1.5 rounded-lg border border-red-900/40 bg-red-950/20 hover:bg-red-950/40 py-1.5 px-3.5 text-xs font-semibold text-red-400 transition-all disabled:opacity-50 min-h-[44px] sm:min-h-0"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete Log
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-950/20 border border-red-900/60 p-4 flex gap-3">
          <AlertTriangle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
          <p className="text-xs text-red-300 font-medium">{error}</p>
        </div>
      )}

      {successMsg && (
        <div className="rounded-lg bg-emerald-950/20 border border-emerald-900/60 p-4 flex gap-3">
          <CheckCircle className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
          <p className="text-xs text-emerald-300 font-medium">{successMsg}</p>
        </div>
      )}

      {/* Main Tabs Container */}
      {activeTab === "overview" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Overview column (left 2/3) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Header metrics card */}
            <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-900 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold text-zinc-100">
                      {trade.underlyingSymbol} {trade.strikePrice ? Number(trade.strikePrice) : ""}{" "}
                      {trade.optionType}
                    </h2>
                    <span className="rounded bg-zinc-800 px-2 py-0.5 text-[10px] font-bold text-zinc-400 border border-zinc-700">
                      {trade.isPaper ? "Paper Trade" : "Live Execution"}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500 mt-1 flex items-center gap-4">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" /> {trade.tradeDate}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> Entry: {trade.entryTime} | Exit:{" "}
                      {trade.exitTime || "Position Open"}
                    </span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] uppercase font-bold tracking-wider text-zinc-500">Position Details</p>
                  <p className="text-sm font-bold text-zinc-300">
                    {trade.numberOfLots} Lots ({trade.quantity} Qty)
                  </p>
                </div>
              </div>

              {/* P&L Display Card */}
              {trade.exitPrice ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 bg-zinc-950 p-4 rounded-xl border border-zinc-900 text-center">
                  <div>
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block mb-1">
                      Gross Profit / Loss
                    </span>
                    <span className={`text-base font-bold ${gross >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                      {gross >= 0 ? "+" : ""}
                      {formatINR(gross)}
                    </span>
                  </div>
                  <div className="border-t border-zinc-900 sm:border-t-0 sm:border-x sm:border-zinc-900 py-2 sm:py-0">
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block mb-1">
                      Charges & Slippages
                    </span>
                    <span className="text-base font-bold text-zinc-300">
                      -{formatINR(chargesDetail ? chargesDetail.totalCharges + chargesDetail.brokerage : 0)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block mb-1">
                      Net Realized P&L
                    </span>
                    <span className={`text-xl font-extrabold ${net >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                      {net >= 0 ? "+" : ""}
                      {formatINR(net)}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="bg-amber-950/10 border border-amber-900/40 p-4 rounded-xl text-center text-xs text-amber-400">
                  ⚠️ This trade is currently open. Mark an exit price to calculate net P&L and charges.
                </div>
              )}

              {/* Execution details */}
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 text-xs">
                <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-900">
                  <span className="text-zinc-500 block mb-0.5">Entry Price</span>
                  <span className="font-bold text-zinc-300 font-mono">₹{Number(trade.entryPrice).toFixed(2)}</span>
                </div>
                <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-900">
                  <span className="text-zinc-500 block mb-0.5">Stop Loss</span>
                  <span className="font-bold text-zinc-300 font-mono">
                    {trade.stopLossPrice ? `₹${Number(trade.stopLossPrice).toFixed(2)}` : "None"}
                  </span>
                </div>
                <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-900">
                  <span className="text-zinc-500 block mb-0.5">Target Price</span>
                  <span className="font-bold text-zinc-300 font-mono">
                    {trade.targetPrice ? `₹${Number(trade.targetPrice).toFixed(2)}` : "None"}
                  </span>
                </div>
                <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-900">
                  <span className="text-zinc-500 block mb-0.5">Exit Price</span>
                  <span className="font-bold text-zinc-300 font-mono">
                    {trade.exitPrice ? `₹${Number(trade.exitPrice).toFixed(2)}` : "Open"}
                  </span>
                </div>
              </div>
            </div>

            {/* Screenshots grid */}
            <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-6 space-y-6">
              <h3 className="text-sm font-bold text-zinc-200 border-b border-zinc-900 pb-3 flex items-center gap-2">
                <ImageIcon className="h-4 w-4 text-emerald-400" />
                Execution Screenshots
              </h3>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                {/* BEFORE entry */}
                <div className="rounded-lg border border-zinc-900 bg-zinc-950 p-4 space-y-3 flex flex-col justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-zinc-300 mb-1">Before Entry Screenshot</h4>
                    <p className="text-[10px] text-zinc-500">Image of option chart or index setup before buying.</p>
                  </div>
                  {beforeImg ? (
                    <div className="relative aspect-video rounded border border-zinc-800 overflow-hidden bg-zinc-900">
                      <img
                        src={beforeImg.imageUrl}
                        alt="Before Entry Setup"
                        className="object-cover w-full h-full"
                      />
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center p-6 border border-dashed border-zinc-800 rounded bg-[#070709] text-center text-xs text-zinc-500">
                      <FileUp className="h-8 w-8 text-zinc-700 mb-2" />
                      {uploadingBefore ? (
                        <span>Uploading...</span>
                      ) : (
                        <label className="cursor-pointer text-emerald-400 hover:text-emerald-300 font-semibold">
                          Upload Screenshot
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleFileUpload(e, "BEFORE")}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>
                  )}
                </div>

                {/* AFTER exit */}
                <div className="rounded-lg border border-zinc-900 bg-zinc-950 p-4 space-y-3 flex flex-col justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-zinc-300 mb-1">After Exit Screenshot</h4>
                    <p className="text-[10px] text-zinc-500">Image of exit level and emotional execution trace.</p>
                  </div>
                  {afterImg ? (
                    <div className="relative aspect-video rounded border border-zinc-800 overflow-hidden bg-zinc-900">
                      <img
                        src={afterImg.imageUrl}
                        alt="After Exit Setup"
                        className="object-cover w-full h-full"
                      />
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center p-6 border border-dashed border-zinc-800 rounded bg-[#070709] text-center text-xs text-zinc-500">
                      <FileUp className="h-8 w-8 text-zinc-700 mb-2" />
                      {uploadingAfter ? (
                        <span>Uploading...</span>
                      ) : (
                        <label className="cursor-pointer text-emerald-400 hover:text-emerald-300 font-semibold">
                          Upload Screenshot
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleFileUpload(e, "AFTER")}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Qualitative cards */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {/* Context & Reasons */}
              <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-5 space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Trade Rationale</h4>
                <div>
                  <span className="text-[10px] text-zinc-500 block">Entry Reason</span>
                  <p className="text-xs text-zinc-200 mt-1 leading-relaxed bg-zinc-950 p-2.5 rounded border border-zinc-900">
                    {trade.entryReason || "No rationale recorded."}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] text-zinc-500 block">Notes & Analysis</span>
                  <p className="text-xs text-zinc-200 mt-1 leading-relaxed bg-zinc-950 p-2.5 rounded border border-zinc-900">
                    {trade.notes || "No notes recorded."}
                  </p>
                </div>
              </div>

              {/* Psychology & Context */}
              <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-5 space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Psychology & Market</h4>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-zinc-950 p-2.5 rounded border border-zinc-900">
                    <span className="text-[10px] text-zinc-500 block mb-0.5">Emotion Before</span>
                    <span className="font-bold text-zinc-300">{trade.emotionBefore || "CALM"}</span>
                  </div>
                  <div className="bg-zinc-950 p-2.5 rounded border border-zinc-900">
                    <span className="text-[10px] text-zinc-500 block mb-0.5">Emotion After</span>
                    <span className="font-bold text-zinc-300">{trade.emotionAfter || "NEUTRAL"}</span>
                  </div>
                  <div className="bg-zinc-950 p-2.5 rounded border border-zinc-900">
                    <span className="text-[10px] text-zinc-500 block mb-0.5">Market Condition</span>
                    <span className="font-bold text-zinc-300">{trade.marketCondition || "RANGEBOUND"}</span>
                  </div>
                  <div className="bg-zinc-950 p-2.5 rounded border border-zinc-900">
                    <span className="text-[10px] text-zinc-500 block mb-0.5">Compliant?</span>
                    <span className={`font-bold ${trade.ruleFollowed ? "text-emerald-400" : "text-red-400"}`}>
                      {trade.ruleFollowed ? "Yes" : "No"}
                    </span>
                  </div>
                </div>

                {/* Mistake Tags */}
                <div>
                  <span className="text-[10px] text-zinc-500 block mb-2">Attached Mistake Tags</span>
                  {(!trade.mistakeTags || trade.mistakeTags.length === 0) ? (
                    <span className="text-xs text-emerald-400 bg-emerald-950/20 border border-emerald-900/30 px-2 py-1 rounded inline-block">
                      ✓ No mistakes registered
                    </span>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {(trade.mistakeTags as string[]).map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] font-bold text-red-400 bg-red-950/40 border border-red-900/40 px-2 py-0.5 rounded"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Charges and Fees sidebar breakdown (right 1/3) */}
          <div className="space-y-6">
            <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-6 space-y-4 shadow-sm">
              <h3 className="text-sm font-bold text-zinc-200 border-b border-zinc-900 pb-3 flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-emerald-400" />
                Indian Option Charges
              </h3>

              {chargesDetail ? (
                <div className="space-y-3.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Brokerage Fee</span>
                    <span className="font-mono text-zinc-300">{formatINR(chargesDetail.brokerage)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">STT (0.0625% Sell Side)</span>
                    <span className="font-mono text-zinc-300">{formatINR(chargesDetail.stt)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Exchange Charges (NSE option)</span>
                    <span className="font-mono text-zinc-300">{formatINR(chargesDetail.exchangeCharges)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">GST (18% on Brok + Exch)</span>
                    <span className="font-mono text-zinc-300">{formatINR(chargesDetail.gst)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">SEBI Turnover Fee</span>
                    <span className="font-mono text-zinc-300">{formatINR(chargesDetail.sebiCharges)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Stamp Duty (0.003% Buy)</span>
                    <span className="font-mono text-zinc-300">{formatINR(chargesDetail.stampDuty)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Slippages ({riskProfile.additionalChargesJson.slippagePoints} points)</span>
                    <span className="font-mono text-zinc-300">{formatINR(chargesDetail.slippage)}</span>
                  </div>

                  <div className="border-t border-zinc-800 pt-3 flex justify-between font-bold text-zinc-200">
                    <span>Total Deductions</span>
                    <span className="font-mono text-emerald-400">
                      {formatINR(chargesDetail.totalCharges + chargesDetail.brokerage)}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-zinc-500 leading-normal">
                  Charges calculations are available once you enter an exit price and close this option trade.
                </p>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Edit Tab Form */
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-6">
          <form onSubmit={handleUpdate} className="space-y-6">
            <h3 className="text-sm font-bold text-zinc-200 border-b border-zinc-900 pb-3 flex items-center gap-2">
              <Layers className="h-4 w-4 text-emerald-400" />
              Modify Execution Parameters
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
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

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Lots</label>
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

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Stop Loss (₹)</label>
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
                <label className="block text-xs font-medium text-zinc-400 mb-1">Emotion Before</label>
                <select
                  value={emotionBefore}
                  onChange={(e) => setEmotionBefore(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2.5 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                >
                  <option value="CALM">Calm</option>
                  <option value="ANXIOUS">Anxious</option>
                  <option value="EXCITED">Excited</option>
                  <option value="GREEDY">Greedy</option>
                  <option value="FEARFUL">Fearful</option>
                  <option value="NEUTRAL">Neutral</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Emotion After</label>
                <select
                  value={emotionAfter}
                  onChange={(e) => setEmotionAfter(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2.5 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                >
                  <option value="SATISFIED">Satisfied</option>
                  <option value="ANGRY">Angry</option>
                  <option value="DISAPPOINTED">Disappointed</option>
                  <option value="RELIEVED">Relieved</option>
                  <option value="FEARFUL">Fearful</option>
                  <option value="NEUTRAL">Neutral</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Entry Reason</label>
                <textarea
                  value={entryReason}
                  onChange={(e) => setEntryReason(e.target.value)}
                  rows={2}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Notes</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Compliance details */}
            <div className="p-4 rounded-xl border border-zinc-900 bg-zinc-950 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-zinc-300">Self-Discipline Rule Followed?</p>
                  <p className="text-[10px] text-zinc-500">Check if you respected your plan and stop losses.</p>
                </div>
                <input
                  type="checkbox"
                  checked={ruleFollowed}
                  onChange={(e) => setRuleFollowed(e.target.checked)}
                  className="h-5 w-5 rounded border-zinc-800 bg-zinc-950 text-emerald-600 focus:ring-emerald-500"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-zinc-400">Attach Mistake Tags</label>
                <div className="flex flex-wrap gap-1.5">
                  {COMMON_MISTAKES.map((tag) => {
                    const isChecked = selectedMistakes.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => {
                          setSelectedMistakes((prev) =>
                            prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
                          );
                        }}
                        className={`text-[10px] font-semibold px-2 py-1 rounded border transition-all ${
                          isChecked
                            ? "bg-red-950/40 text-red-400 border-red-900/60"
                            : "bg-zinc-950 text-zinc-500 border-zinc-850 hover:border-zinc-700"
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Save buttons */}
            <div className="flex justify-end gap-3 pt-4 border-t border-zinc-900">
              <button
                type="button"
                onClick={() => setActiveTab("overview")}
                className="rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 py-2 px-4 text-xs font-semibold text-zinc-400 transition-colors min-h-[44px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 py-2 px-6 text-xs font-semibold text-white transition-colors disabled:opacity-50 min-h-[44px]"
              >
                {loading ? (
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                ) : (
                  "Save Changes"
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
