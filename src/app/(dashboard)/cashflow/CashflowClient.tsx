"use client";

import React, { useState } from "react";
import { createWithdrawal, deleteWithdrawal } from "@/app/actions/cashflow";
import { useRouter } from "next/navigation";
import {
  DollarSign,
  Plus,
  Trash2,
  AlertTriangle,
  Calendar,
  Layers,
  ArrowUpRight,
  TrendingDown,
} from "lucide-react";

interface WithdrawalItem {
  id: string;
  date: string;
  amount: number;
  description: string | null;
}

interface CashflowClientProps {
  initialWithdrawals: WithdrawalItem[];
  totalWithdrawals: number;
  totalNetTradingProfits: number;
  netCashflow: number;
  todayStr: string;
}

export default function CashflowClient({
  initialWithdrawals,
  totalWithdrawals,
  totalNetTradingProfits,
  netCashflow,
  todayStr,
}: CashflowClientProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [date, setDate] = useState(todayStr);
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const parsedAmount = parseFloat(amount);
      if (isNaN(parsedAmount) || parsedAmount <= 0) {
        throw new Error("Amount must be a positive number.");
      }

      const res = await createWithdrawal({
        date,
        amount: parsedAmount,
        description: description || null,
      });

      if (res.success) {
        setAmount("");
        setDescription("");
        router.refresh();
      } else {
        setError(res.message);
      }
    } catch (err: any) {
      setError(err?.message || "Failed to log withdrawal.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this withdrawal? This will add the amount back to your available capital.")) {
      return;
    }
    setDeletingId(id);
    try {
      await deleteWithdrawal(id);
      router.refresh();
    } catch (err) {
      console.error(err);
      setError("Failed to delete withdrawal.");
    } finally {
      setDeletingId(null);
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
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-100 flex items-center gap-2">
          <DollarSign className="h-6 w-6 text-emerald-500" />
          Capital Withdrawals & Personal Expenses
        </h1>
        <p className="text-sm text-zinc-400">
          Track personal withdrawals, hardware upgrades, and business expenses deducted from your trading capital.
        </p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-950/20 border border-red-900/60 p-4 flex gap-3">
          <AlertTriangle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
          <p className="text-xs text-red-300 font-medium">{error}</p>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-5 shadow-sm">
          <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider block mb-1">Total Trading Net Profits</span>
          <span className={`text-xl font-extrabold ${totalNetTradingProfits >= 0 ? "text-emerald-400" : "text-red-400"}`}>
            {formatINR(totalNetTradingProfits)}
          </span>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-5 shadow-sm">
          <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider block mb-1">Total Cash Withdrawn</span>
          <span className="text-xl font-extrabold text-amber-400">
            {formatINR(totalWithdrawals)}
          </span>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-5 shadow-sm">
          <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider block mb-1">Net Flow Margin</span>
          <span className={`text-xl font-extrabold ${netCashflow >= 0 ? "text-emerald-400" : "text-amber-400"}`}>
            {formatINR(netCashflow)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Add withdrawal form (takes 4 cols) */}
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-5 shadow-sm space-y-4 lg:col-span-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 border-b border-zinc-900 pb-2">
            Log Cash Withdrawal
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block text-[10px] text-zinc-500 uppercase font-semibold mb-1">Withdrawal Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] text-zinc-500 uppercase font-semibold mb-1">Amount (₹)</label>
              <input
                type="number"
                required
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="5000"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] text-zinc-500 uppercase font-semibold mb-1">Description / Category</label>
              <input
                type="text"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Personal Expenses / Router Upgrade"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-3 text-zinc-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full justify-center items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 py-2.5 text-xs font-semibold text-white transition-colors focus:outline-none min-h-[44px]"
            >
              {loading ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Deduct Capital
                </>
              )}
            </button>
          </form>
        </div>

        {/* List of withdrawals (takes 8 cols) */}
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] overflow-hidden shadow-sm lg:col-span-8">
          <div className="px-5 py-4 border-b border-zinc-800 flex justify-between items-center">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Withdrawal Ledger</h3>
            <span className="text-[10px] text-zinc-500">Historical records</span>
          </div>

          {initialWithdrawals.length === 0 ? (
            <div className="p-12 text-center text-zinc-500 text-xs">
              No withdrawals or expenses logged yet. Complete the form to record a withdrawal.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 bg-zinc-950 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Description</th>
                    <th className="px-5 py-3 text-right">Amount (₹)</th>
                    <th className="px-5 py-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-900">
                  {initialWithdrawals.map((w) => (
                    <tr key={w.id} className="hover:bg-zinc-900/10 transition-colors">
                      <td className="px-5 py-3 whitespace-nowrap font-medium text-zinc-300">
                        {w.date}
                      </td>
                      <td className="px-5 py-3 text-zinc-400">
                        {w.description}
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap text-right font-mono font-bold text-amber-400">
                        -{formatINR(w.amount)}
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap text-center">
                        <button
                          onClick={() => handleDelete(w.id)}
                          disabled={deletingId === w.id}
                          className="p-1 text-zinc-500 hover:text-red-400 rounded hover:bg-zinc-800 transition-colors disabled:opacity-50 min-h-[44px] min-w-[44px] flex items-center justify-center mx-auto"
                          title="Delete withdrawal record"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
