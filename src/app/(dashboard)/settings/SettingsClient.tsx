"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { saveRiskProfile } from "@/app/actions/risk-profile";
import { createStrategy, toggleStrategy } from "@/app/actions/strategies";
import {
  Settings,
  ShieldCheck,
  Plus,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  Info,
} from "lucide-react";

interface StrategyItem {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
}

interface SettingsClientProps {
  riskProfile: any;
  strategiesList: StrategyItem[];
}

export default function SettingsClient({ riskProfile, strategiesList }: SettingsClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"risk" | "strategies">("risk");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Strategy Form states
  const [stratName, setStratName] = useState("");
  const [stratDesc, setStratDesc] = useState("");
  const [stratLoading, setStratLoading] = useState(false);

  // Risk profile Form state (load current settings)
  const [formData, setFormData] = useState({
    startingCapital: Number(riskProfile.startingCapital),
    currentCapital: Number(riskProfile.currentCapital),
    capitalUsedPerLot: Number(riskProfile.capitalUsedPerLot),
    lotSize: Number(riskProfile.lotSize),
    defaultStopLossPoints: Number(riskProfile.defaultStopLossPoints),
    defaultRewardRiskRatio: Number(riskProfile.defaultRewardRiskRatio),
    brokeragePerOrder: Number(riskProfile.brokeragePerOrder),
    sttRate: Number(riskProfile.additionalChargesJson.sttRate),
    exchangeRate: Number(riskProfile.additionalChargesJson.exchangeRate),
    gstRate: Number(riskProfile.additionalChargesJson.gstRate),
    sebiRate: Number(riskProfile.additionalChargesJson.sebiRate),
    stampDutyRate: Number(riskProfile.additionalChargesJson.stampDutyRate),
    slippagePoints: Number(riskProfile.additionalChargesJson.slippagePoints),
    maxRiskPerTradePct: Number(riskProfile.maxRiskPerTradePct),
    maxDailyLossPct: Number(riskProfile.maxDailyLossPct),
    maxDailyTrades: Number(riskProfile.maxDailyTrades),
    maxSlHitsPerDay: Number(riskProfile.maxSlHitsPerDay),
    maxLotsAllowed: Number(riskProfile.maxLotsAllowed),
    defaultWithdrawalAmount: Number(riskProfile.defaultWithdrawalAmount),
    withdrawalFrequencyDays: Number(riskProfile.withdrawalFrequencyDays),
    firstWithdrawalDay: Number(riskProfile.firstWithdrawalDay),
    timezone: riskProfile.timezone,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "number" ? parseFloat(value) : value,
    }));
  };

  const handleRiskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await saveRiskProfile(formData);
      if (res.success) {
        setSuccess(res.message);
        router.refresh();
      } else {
        setError(res.message);
      }
    } catch (err: any) {
      setError(err?.message || "Failed to update risk profile.");
    } finally {
      setLoading(false);
    }
  };

  const handleStrategySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stratName.trim()) return;

    setStratLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await createStrategy(stratName, stratDesc);
      if (res.success) {
        setStratName("");
        setStratDesc("");
        setSuccess("Strategy created successfully.");
        router.refresh();
      } else {
        setError(res.message);
      }
    } catch (err: any) {
      setError(err?.message || "Failed to create strategy.");
    } finally {
      setStratLoading(false);
    }
  };

  const handleStrategyToggle = async (id: string, active: boolean) => {
    setError(null);
    setSuccess(null);
    try {
      const res = await toggleStrategy(id, !active);
      if (res.success) {
        setSuccess(res.message);
        router.refresh();
      }
    } catch (err: any) {
      setError(err?.message || "Failed to update strategy status.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-100 flex items-center gap-2">
          <Settings className="h-6 w-6 text-emerald-500" />
          Settings & Configurations
        </h1>
        <p className="text-sm text-zinc-400">
          Manage your trading profile constraints, options fees, and setup strategies.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-zinc-800 gap-4">
        <button
          onClick={() => {
            setActiveTab("risk");
            setError(null);
            setSuccess(null);
          }}
          className={`pb-2.5 text-xs font-semibold uppercase tracking-wider border-b-2 transition-all ${
            activeTab === "risk"
              ? "border-emerald-500 text-emerald-400"
              : "border-transparent text-zinc-400 hover:text-white"
          } min-h-[44px]`}
        >
          Risk Guardrails & Charges
        </button>
        <button
          onClick={() => {
            setActiveTab("strategies");
            setError(null);
            setSuccess(null);
          }}
          className={`pb-2.5 text-xs font-semibold uppercase tracking-wider border-b-2 transition-all ${
            activeTab === "strategies"
              ? "border-emerald-500 text-emerald-400"
              : "border-transparent text-zinc-400 hover:text-white"
          } min-h-[44px]`}
        >
          Trading Strategies
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-950/20 border border-red-900/60 p-4 flex gap-3">
          <AlertTriangle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
          <p className="text-xs text-red-300 font-medium">{error}</p>
        </div>
      )}

      {success && (
        <div className="rounded-lg bg-emerald-950/20 border border-emerald-900/60 p-4 flex gap-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
          <p className="text-xs text-emerald-300 font-medium">{success}</p>
        </div>
      )}

      {/* Risk Profile Tab Content */}
      {activeTab === "risk" ? (
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-6 shadow-sm">
          <form onSubmit={handleRiskSubmit} className="space-y-8">
            {/* Capital Setting */}
            <div>
              <h2 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-4">
                Capital & Margin Variables
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 text-xs">
                <div>
                  <label className="block text-zinc-500 mb-1">Starting Capital (₹)</label>
                  <input
                    type="number"
                    name="startingCapital"
                    required
                    value={formData.startingCapital}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">Current Available Capital (₹)</label>
                  <input
                    type="number"
                    name="currentCapital"
                    required
                    value={formData.currentCapital}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">Capital Used Per Lot (₹)</label>
                  <input
                    type="number"
                    name="capitalUsedPerLot"
                    required
                    value={formData.capitalUsedPerLot}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">Lot Size (Qty)</label>
                  <input
                    type="number"
                    name="lotSize"
                    required
                    value={formData.lotSize}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">Default Stop-Loss (Points)</label>
                  <input
                    type="number"
                    name="defaultStopLossPoints"
                    required
                    value={formData.defaultStopLossPoints}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">Default Reward:Risk (Ratio)</label>
                  <input
                    type="number"
                    step="0.1"
                    name="defaultRewardRiskRatio"
                    required
                    value={formData.defaultRewardRiskRatio}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Brokerage & Charges Settings */}
            <div>
              <h2 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-4">
                Brokerage & Regulatory Charges (%)
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 text-xs">
                <div>
                  <label className="block text-zinc-500 mb-1">Flat Brokerage/Order (₹)</label>
                  <input
                    type="number"
                    name="brokeragePerOrder"
                    required
                    value={formData.brokeragePerOrder}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">STT Rate (%)</label>
                  <input
                    type="number"
                    step="0.000001"
                    name="sttRate"
                    required
                    value={formData.sttRate}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">Exchange Transaction Rate (%)</label>
                  <input
                    type="number"
                    step="0.000001"
                    name="exchangeRate"
                    required
                    value={formData.exchangeRate}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">GST Rate (%)</label>
                  <input
                    type="number"
                    step="0.01"
                    name="gstRate"
                    required
                    value={formData.gstRate}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">SEBI Turnover Fee Rate (%)</label>
                  <input
                    type="number"
                    step="0.0000001"
                    name="sebiRate"
                    required
                    value={formData.sebiRate}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">Stamp Duty Rate (%)</label>
                  <input
                    type="number"
                    step="0.000001"
                    name="stampDutyRate"
                    required
                    value={formData.stampDutyRate}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">Estimated Slippage Points</label>
                  <input
                    type="number"
                    step="0.05"
                    name="slippagePoints"
                    required
                    value={formData.slippagePoints}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100"
                  />
                </div>
              </div>
            </div>

            {/* Risk controls */}
            <div>
              <h2 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-4">
                Active Discipline Guards
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 text-xs">
                <div>
                  <label className="block text-zinc-500 mb-1">Max Risk Per Trade (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    name="maxRiskPerTradePct"
                    required
                    value={formData.maxRiskPerTradePct}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">Max Daily Loss Limit (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    name="maxDailyLossPct"
                    required
                    value={formData.maxDailyLossPct}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">Max Daily Trade Count</label>
                  <input
                    type="number"
                    name="maxDailyTrades"
                    required
                    value={formData.maxDailyTrades}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">Max SL Hits Per Day</label>
                  <input
                    type="number"
                    name="maxSlHitsPerDay"
                    required
                    value={formData.maxSlHitsPerDay}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">Max Position Size Allowed (Lots)</label>
                  <input
                    type="number"
                    name="maxLotsAllowed"
                    required
                    value={formData.maxLotsAllowed}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100"
                  />
                </div>
              </div>
            </div>

            {/* Withdrawals */}
            <div>
              <h2 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-4">
                Withdrawal Scheduling & Localizations
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 text-xs">
                <div>
                  <label className="block text-zinc-500 mb-1">Default Withdrawal Amount (₹)</label>
                  <input
                    type="number"
                    name="defaultWithdrawalAmount"
                    required
                    value={formData.defaultWithdrawalAmount}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">Interval (Trading Days)</label>
                  <input
                    type="number"
                    name="withdrawalFrequencyDays"
                    required
                    value={formData.withdrawalFrequencyDays}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">First Withdrawal Day</label>
                  <input
                    type="number"
                    name="firstWithdrawalDay"
                    required
                    value={formData.firstWithdrawalDay}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">Local Timezone</label>
                  <select
                    name="timezone"
                    value={formData.timezone}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2.5 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                    <option value="UTC">UTC</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Save Buttons */}
            <div className="pt-6 border-t border-zinc-900 flex justify-end">
              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 py-2.5 px-6 text-sm font-semibold text-white transition-colors focus:outline-none disabled:opacity-50 min-h-[44px]"
              >
                {loading ? (
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                ) : (
                  "Update Parameters"
                )}
              </button>
            </div>
          </form>
        </div>
      ) : (
        /* Strategies Tab Content */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Add Strategy Form (4 cols) */}
          <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-5 shadow-sm space-y-4 lg:col-span-4 max-h-fit">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 border-b border-zinc-900 pb-2">
              Create New Strategy
            </h3>

            <form onSubmit={handleStrategySubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-[10px] text-zinc-500 uppercase font-semibold mb-1">Strategy Name</label>
                <input
                  type="text"
                  required
                  value={stratName}
                  onChange={(e) => setStratName(e.target.value)}
                  placeholder="e.g. VWAP Pullback"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] text-zinc-500 uppercase font-semibold mb-1">Description</label>
                <textarea
                  value={stratDesc}
                  onChange={(e) => setStratDesc(e.target.value)}
                  placeholder="e.g. Log option buy at VWAP support line with 15 mins chart validation"
                  rows={3}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={stratLoading || !stratName.trim()}
                className="flex w-full justify-center items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 py-2.5 text-xs font-semibold text-white transition-colors focus:outline-none min-h-[44px]"
              >
                {stratLoading ? (
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    Add Strategy
                  </>
                )}
              </button>
            </form>
          </div>

          {/* List of Strategies (8 cols) */}
          <div className="rounded-xl border border-zinc-800 bg-[#09090b] overflow-hidden shadow-sm lg:col-span-8">
            <div className="px-5 py-4 border-b border-zinc-800">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Available Strategies</h3>
            </div>

            {strategiesList.length === 0 ? (
              <p className="p-8 text-center text-xs text-zinc-500">No custom strategies created yet.</p>
            ) : (
              <div className="divide-y divide-zinc-900 text-xs">
                {strategiesList.map((s) => (
                  <div key={s.id} className="p-4 flex items-center justify-between hover:bg-zinc-900/10 transition-colors">
                    <div className="space-y-1 pr-4">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-zinc-200">{s.name}</span>
                        <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${
                          s.isActive
                            ? "bg-emerald-950/20 text-emerald-400 border-emerald-900/40"
                            : "bg-zinc-950 text-zinc-500 border-zinc-850"
                        }`}>
                          {s.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400">{s.description || "No description provided."}</p>
                    </div>

                    <button
                      onClick={() => handleStrategyToggle(s.id, s.isActive)}
                      className={`px-3 py-1.5 text-[10px] font-bold rounded-lg border transition-all min-h-[44px] min-w-[80px] ${
                        s.isActive
                          ? "bg-red-950/20 text-red-400 border-red-900/40 hover:bg-red-950/40"
                          : "bg-emerald-950/20 text-emerald-400 border-emerald-900/40 hover:bg-emerald-950/40"
                      }`}
                    >
                      {s.isActive ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
