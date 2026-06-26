"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  Gauge,
  LineChart,
  ShieldCheck,
  Calendar,
  Layers,
  DollarSign,
  Settings,
  Download,
  LogOut,
  Menu,
  X,
  TrendingUp,
  AlertTriangle,
} from "lucide-react";

interface DashboardShellProps {
  children: React.ReactNode;
  user: {
    name: string;
    email: string;
  };
  timezone: string;
}

export default function DashboardShell({ children, user, timezone }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const navigation = [
    { name: "Dashboard", href: "/", icon: LayoutDashboard },
    { name: "Trade Journal", href: "/trades", icon: BookOpen },
    { name: "Add Trade", href: "/trades/add", icon: Layers },
    { name: "Simulator", href: "/simulator", icon: Gauge },
    { name: "Strategy Analytics", href: "/analytics", icon: LineChart },
    { name: "Risk Rules", href: "/risk-rules", icon: ShieldCheck },
    { name: "Daily Review", href: "/reviews/daily", icon: Calendar },
    { name: "Weekly Review", href: "/reviews/weekly", icon: TrendingUp },
    { name: "Cashflow", href: "/cashflow", icon: DollarSign },
    { name: "Export Data", href: "/export", icon: Download },
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  // Removed handleLogout for single-user passwordless mode

  return (
    <div className="min-h-screen bg-[#030303] text-zinc-100 flex flex-col antialiased">
      {/* Mobile Top Navigation Bar */}
      <header className="flex h-16 items-center justify-between border-b border-zinc-800 bg-[#09090b] px-4 md:px-6 lg:hidden">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-6 w-6 text-emerald-500" />
          <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-emerald-400 to-teal-500 bg-clip-text text-transparent">
            Trade Discipline OS
          </span>
        </div>
        <button
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          className="rounded-md p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white focus:outline-none min-h-[44px]"
          aria-label="Toggle Menu"
        >
          {isMobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </header>

      <div className="flex flex-1 overflow-hidden relative">
        {/* Sidebar for Desktop */}
        <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-zinc-800 lg:bg-[#09090b]">
          <div className="flex h-16 items-center gap-2 border-b border-zinc-800 px-6">
            <TrendingUp className="h-6 w-6 text-emerald-500" />
            <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-emerald-400 to-teal-500 bg-clip-text text-transparent">
              Trade Discipline OS
            </span>
          </div>

          <nav className="flex-1 space-y-1 px-4 py-4 overflow-y-auto">
            {navigation.map((item) => {
              const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                    isActive
                      ? "bg-emerald-950/40 text-emerald-400 border border-emerald-900/60"
                      : "text-zinc-400 hover:bg-zinc-900 hover:text-white"
                  }`}
                >
                  <item.icon
                    className={`h-4 w-4 transition-colors ${
                      isActive ? "text-emerald-400" : "text-zinc-500 group-hover:text-zinc-300"
                    }`}
                  />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* User profile footer in sidebar */}
          <div className="border-t border-zinc-800 p-4 bg-[#050507]">
            <div className="mb-2 px-2">
              <p className="text-sm font-medium text-zinc-200 truncate">{user.name}</p>
              <p className="text-xs text-zinc-500 truncate">{user.email}</p>
              <p className="text-[10px] text-emerald-500 mt-1 font-mono">{timezone}</p>
            </div>
            <div className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-xs font-semibold text-emerald-500 bg-emerald-950/20 border border-emerald-900/30">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Single User Mode
            </div>
          </div>
        </aside>

        {/* Mobile Navigation Drawer Overlay */}
        {isMobileOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setIsMobileOpen(false)}
            />

            {/* Sidebar drawer content */}
            <aside className="relative z-50 flex w-64 flex-col bg-[#09090b] border-r border-zinc-800">
              <div className="flex h-16 items-center justify-between border-b border-zinc-800 px-6">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-6 w-6 text-emerald-500" />
                  <span className="font-bold text-md bg-gradient-to-r from-emerald-400 to-teal-500 bg-clip-text text-transparent">
                    Trade Discipline OS
                  </span>
                </div>
                <button
                  onClick={() => setIsMobileOpen(false)}
                  className="rounded-md p-1 text-zinc-400 hover:text-white focus:outline-none min-h-[44px]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="flex-1 space-y-1 px-4 py-4 overflow-y-auto">
                {navigation.map((item) => {
                  const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={() => setIsMobileOpen(false)}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                        isActive
                          ? "bg-emerald-950/40 text-emerald-400 border border-emerald-900/60"
                          : "text-zinc-400 hover:bg-zinc-900 hover:text-white"
                      }`}
                    >
                      <item.icon className="h-4 w-4" />
                      {item.name}
                    </Link>
                  );
                })}
              </nav>

              <div className="border-t border-zinc-800 p-4 bg-[#050507]">
                <div className="mb-2 px-2">
                  <p className="text-sm font-medium text-zinc-200 truncate">{user.name}</p>
                  <p className="text-xs text-zinc-500 truncate">{user.email}</p>
                  <p className="text-[10px] text-emerald-500 mt-1 font-mono">{timezone}</p>
                </div>
                <div className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-xs font-semibold text-emerald-500 bg-emerald-950/20 border border-emerald-900/30">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  Single User Mode
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto px-4 py-6 md:px-8 max-w-7xl mx-auto w-full min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}
