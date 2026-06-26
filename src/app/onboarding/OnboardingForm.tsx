"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { saveRiskProfile } from "@/app/actions/risk-profile";
import { TrendingUp, ShieldAlert, Check } from "lucide-react";

export default function OnboardingForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form State with standard defaults for Indian Nifty Options Trader
  const [formData, setFormData] = useState({
    startingCapital: 100000,
    currentCapital: 100000,
    capitalUsedPerLot: 25000,
    lotSize: 75, // standard Nifty lot size
    defaultStopLossPoints: 15,
    defaultRewardRiskRatio: 2.0,
    brokeragePerOrder: 20, // Zerodha option standard flat brokerage
    sttRate: 0.000625,     // 0.0625% on sell value
    exchangeRate: 0.000505, // 0.0505% on total value (NSE option txn)
    gstRate: 0.18,         // 18% GST
    sebiRate: 0.000001,    // 0.0001% SEBI fee (Rs 10/crore)
    stampDutyRate: 0.00003, // 0.003% Stamp duty on buy
    slippagePoints: 0.1,    // 0.1 slippage point default
    maxRiskPerTradePct: 2.0, // 2% risk limit
    maxDailyLossPct: 5.0,    // 5% max daily drawdown
    maxDailyTrades: 4,
    maxSlHitsPerDay: 2,
    maxLotsAllowed: 4,
    defaultWithdrawalAmount: 5000,
    withdrawalFrequencyDays: 10,
    firstWithdrawalDay: 36,
    timezone: "Asia/Kolkata",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "number" ? parseFloat(value) : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const result = await saveRiskProfile(formData);
      if (result.success) {
        router.push("/");
        router.refresh();
      } else {
        setError(result.message || "Failed to save profile.");
      }
    } catch (err: any) {
      setError(err?.message || "An unexpected validation error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 md:p-8 bg-[#09090b] border border-zinc-800 rounded-2xl shadow-2xl my-8 relative z-10">
      <div className="flex items-center gap-3 border-b border-zinc-800 pb-6 mb-6">
        <div className="rounded-lg bg-emerald-500/10 p-2 text-emerald-500">
          <TrendingUp className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            Configure Your Risk Profile
          </h1>
          <p className="text-sm text-zinc-400">
            Set up Trade Discipline OS according to your capital and self-defined risk rules.
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-lg bg-red-950/20 border border-red-900/60 p-4 flex gap-3">
          <ShieldAlert className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
          <p className="text-xs text-red-300 font-medium">{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Section 1: Capital Configuration */}
        <div>
          <h2 className="text-sm font-semibold text-emerald-400 uppercase tracking-wider mb-4">
            1. Capital & Leverage Configuration
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Starting Capital (₹)</label>
              <input
                type="number"
                name="startingCapital"
                required
                value={formData.startingCapital}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Current Available Capital (₹)</label>
              <input
                type="number"
                name="currentCapital"
                required
                value={formData.currentCapital}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Capital Used Per Lot (₹)</label>
              <input
                type="number"
                name="capitalUsedPerLot"
                required
                value={formData.capitalUsedPerLot}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Lot Size (Qty)</label>
              <input
                type="number"
                name="lotSize"
                required
                value={formData.lotSize}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Default Stop-Loss (Points)</label>
              <input
                type="number"
                name="defaultStopLossPoints"
                required
                value={formData.defaultStopLossPoints}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Default Reward:Risk Ratio</label>
              <input
                type="number"
                step="0.1"
                name="defaultRewardRiskRatio"
                required
                value={formData.defaultRewardRiskRatio}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Brokerage & Charge Settings */}
        <div>
          <h2 className="text-sm font-semibold text-emerald-400 uppercase tracking-wider mb-4">
            2. Brokerage & Charges Configuration
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Flat Brokerage Per Order (₹)</label>
              <input
                type="number"
                name="brokeragePerOrder"
                required
                value={formData.brokeragePerOrder}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">STT Rate (Option Sell) (%)</label>
              <input
                type="number"
                step="0.000001"
                name="sttRate"
                required
                value={formData.sttRate}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Exchange Transaction Rate (%)</label>
              <input
                type="number"
                step="0.000001"
                name="exchangeRate"
                required
                value={formData.exchangeRate}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">GST Rate (on Brokerage + Txn) (%)</label>
              <input
                type="number"
                step="0.01"
                name="gstRate"
                required
                value={formData.gstRate}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">SEBI Turnover Fee Rate (%)</label>
              <input
                type="number"
                step="0.0000001"
                name="sebiRate"
                required
                value={formData.sebiRate}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Stamp Duty Rate (Buy Premium) (%)</label>
              <input
                type="number"
                step="0.000001"
                name="stampDutyRate"
                required
                value={formData.stampDutyRate}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Estimated Slippage Points</label>
              <input
                type="number"
                step="0.05"
                name="slippagePoints"
                required
                value={formData.slippagePoints}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Risk Limits & Discipline Rules */}
        <div>
          <h2 className="text-sm font-semibold text-emerald-400 uppercase tracking-wider mb-4">
            3. Discipline & Risk Controls
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Max Risk Per Trade (%)</label>
              <input
                type="number"
                step="0.1"
                name="maxRiskPerTradePct"
                required
                value={formData.maxRiskPerTradePct}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Max Daily Loss Limit (%)</label>
              <input
                type="number"
                step="0.1"
                name="maxDailyLossPct"
                required
                value={formData.maxDailyLossPct}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Max Daily Trade Count</label>
              <input
                type="number"
                name="maxDailyTrades"
                required
                value={formData.maxDailyTrades}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Max SL Hits Per Day</label>
              <input
                type="number"
                name="maxSlHitsPerDay"
                required
                value={formData.maxSlHitsPerDay}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Max Position Size Allowed (Lots)</label>
              <input
                type="number"
                name="maxLotsAllowed"
                required
                value={formData.maxLotsAllowed}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>
        </div>

        {/* Section 4: Withdrawal Schedule */}
        <div>
          <h2 className="text-sm font-semibold text-emerald-400 uppercase tracking-wider mb-4">
            4. Withdrawal & Localizations
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Default Personal Withdrawal (₹)</label>
              <input
                type="number"
                name="defaultWithdrawalAmount"
                required
                value={formData.defaultWithdrawalAmount}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Withdrawal Interval (Trading Days)</label>
              <input
                type="number"
                name="withdrawalFrequencyDays"
                required
                value={formData.withdrawalFrequencyDays}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">First Withdrawal Day (e.g. Day 36)</label>
              <input
                type="number"
                name="firstWithdrawalDay"
                required
                value={formData.firstWithdrawalDay}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Preferred Timezone</label>
              <select
                name="timezone"
                value={formData.timezone}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                <option value="UTC">UTC</option>
              </select>
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="pt-6 border-t border-zinc-800 flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 py-2.5 px-6 text-sm font-semibold text-white transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 focus:ring-offset-[#09090b] disabled:opacity-50 min-h-[44px]"
          >
            {loading ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
            ) : (
              <>
                <Check className="h-4 w-4" />
                Initialize Dashboard
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
