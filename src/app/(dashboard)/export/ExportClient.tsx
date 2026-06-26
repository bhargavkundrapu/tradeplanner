"use client";

import React from "react";
import { Download, FileText, Printer, CheckCircle } from "lucide-react";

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
  numberOfLots: number;
  quantity: number;
  entryPrice: string;
  exitPrice: string | null;
  ruleFollowed: boolean;
  mistakeTags: any;
  netPnl: string | null;
  grossPnl: string | null;
  brokerage: string | null;
  charges: string | null;
  strategyName: string;
  notes: string | null;
}

interface ExportClientProps {
  trades: TradeItem[];
}

export default function ExportClient({ trades }: ExportClientProps) {
  
  // 1. Generate and Download CSV
  const handleExportCSV = () => {
    if (trades.length === 0) {
      alert("No trades available to export.");
      return;
    }

    const headers = [
      "Trade ID",
      "Date",
      "Entry Time",
      "Exit Time",
      "Mode",
      "Instrument",
      "Option Type",
      "Symbol",
      "Strike Price",
      "Lots",
      "Quantity",
      "Entry Price",
      "Exit Price",
      "Strategy",
      "Rule Followed",
      "Mistake Tags",
      "Gross P&L",
      "Brokerage",
      "Charges",
      "Net P&L",
      "Notes",
    ];

    const rows = trades.map((t) => [
      t.id,
      t.tradeDate,
      t.entryTime,
      t.exitTime || "Open",
      t.isPaper ? "Paper" : "Live",
      t.instrumentType,
      t.optionType || "",
      t.underlyingSymbol,
      t.strikePrice || "",
      t.numberOfLots,
      t.quantity,
      t.entryPrice,
      t.exitPrice || "",
      t.strategyName,
      t.ruleFollowed ? "TRUE" : "FALSE",
      (t.mistakeTags as string[] || []).join("; "),
      t.grossPnl || "",
      t.brokerage || "",
      t.charges || "",
      t.netPnl || "",
      (t.notes || "").replace(/\n/g, " "),
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.map((val) => `"${val}"`).join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `trade_discipline_os_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 2. Trigger Print Dialog for PDF Save
  const handleExportPDF = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-100 flex items-center gap-2">
          <Download className="h-6 w-6 text-emerald-500" />
          Export Trade Logs & Reports
        </h1>
        <p className="text-sm text-zinc-400">
          Download structured CSV logs for spreadsheet backtesting, or generate printable PDF statements of your compliance.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* CSV Exporter */}
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-6 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="rounded-lg bg-emerald-500/10 p-2.5 text-emerald-400 w-fit">
              <FileText className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-bold text-zinc-200">Spreadsheet CSV Data Export</h3>
            <p className="text-xs text-zinc-400 leading-relaxed font-sans">
              Generates a comma-separated values (CSV) sheet containing all execution parameters, profit records, rule-breaking flags, and emotional context tags. Perfect for external logging or spreadsheet modeling.
            </p>
          </div>
          <button
            onClick={handleExportCSV}
            className="flex items-center justify-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 py-2.5 px-4 text-xs font-semibold text-white transition-colors min-h-[44px]"
          >
            <Download className="h-4 w-4" />
            Download CSV Statement
          </button>
        </div>

        {/* PDF Exporter */}
        <div className="rounded-xl border border-zinc-800 bg-[#09090b] p-6 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="rounded-lg bg-emerald-500/10 p-2.5 text-emerald-400 w-fit">
              <Printer className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-bold text-zinc-200">Printable PDF Compliance Statement</h3>
            <p className="text-xs text-zinc-400 leading-relaxed font-sans">
              Reformats the dashboard summary, equity curve, strategy statistics, and compliance streak records into a clean, black-and-white printable stylesheet. Save it directly to a local PDF file via the system dialog.
            </p>
          </div>
          <button
            onClick={handleExportPDF}
            className="flex items-center justify-center gap-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 py-2.5 px-4 text-xs font-semibold text-zinc-200 transition-colors border border-zinc-700 min-h-[44px]"
          >
            <Printer className="h-4 w-4" />
            Export to PDF (Print)
          </button>
        </div>
      </div>

      {/* Printable Area - Hidden on screen, shown only when printing */}
      <div className="hidden print:block text-black bg-white p-8 space-y-8 font-sans text-xs">
        <div className="text-center space-y-2 border-b-2 border-black pb-4">
          <h1 className="text-2xl font-black uppercase">Trade Discipline OS Report</h1>
          <p className="text-sm font-bold">Trading Journal & Discipline Adherence Statement</p>
          <p className="text-[10px]">Generated on: {new Date().toLocaleDateString("en-IN")} | Total Trades logged: {trades.length}</p>
        </div>

        <div className="grid grid-cols-2 gap-4 pt-4">
          <div className="border border-black p-3 space-y-1">
            <span className="font-bold text-[9px] uppercase text-gray-500">Realized Performance</span>
            <p className="text-base font-extrabold">
              Net P&L: ₹
              {trades
                .reduce((acc, curr) => acc + Number(curr.netPnl || 0), 0)
                .toLocaleString("en-IN", { maximumFractionDigits: 0 })}
            </p>
          </div>
          <div className="border border-black p-3 space-y-1">
            <span className="font-bold text-[9px] uppercase text-gray-500">Discipline Adherence Rate</span>
            <p className="text-base font-extrabold">
              Adherence:{" "}
              {(
                (trades.filter((t) => t.ruleFollowed).length / (trades.length || 1)) *
                100
              ).toFixed(0)}
              %
            </p>
          </div>
        </div>

        <div>
          <h3 className="font-bold text-sm border-b border-black pb-1 mb-2">Logged Trade Ledgers</h3>
          <table className="w-full text-left border-collapse text-[10px]">
            <thead>
              <tr className="border-b border-black font-bold">
                <th className="py-2">Date</th>
                <th className="py-2">Contract</th>
                <th className="py-2">Mode</th>
                <th className="py-2">Lots/Qty</th>
                <th className="py-2">Rule Adherence</th>
                <th className="py-2 text-right">Net P&L</th>
              </tr>
            </thead>
            <tbody>
              {trades.slice(0, 30).map((t, idx) => (
                <tr key={idx} className="border-b border-gray-200">
                  <td className="py-1.5">{t.tradeDate}</td>
                  <td className="py-1.5 font-bold">
                    {t.underlyingSymbol} {t.strikePrice ? Number(t.strikePrice) : ""} {t.optionType}
                  </td>
                  <td className="py-1.5">{t.isPaper ? "Paper" : "Live"}</td>
                  <td className="py-1.5">
                    {t.numberOfLots} Lots ({t.quantity} Qty)
                  </td>
                  <td className="py-1.5 font-semibold">{t.ruleFollowed ? "Compliant" : "Violated"}</td>
                  <td className="py-1.5 text-right font-bold">
                    ₹{Number(t.netPnl || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {trades.length > 30 && (
            <p className="text-[9px] text-gray-500 text-center mt-2 italic">
              * Showing first 30 log records. Full statements are exported inside the CSV document.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
