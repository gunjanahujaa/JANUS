"use client";

import React from 'react';
import { motion } from 'framer-motion';
import { Shield, LayoutDashboard, Terminal, ShieldAlert, CheckCircle2, Crosshair, RotateCcw } from 'lucide-react';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  pendingCount: number;
}

export default function Header({ activeTab, setActiveTab, pendingCount }: HeaderProps) {
  const tabs = [
    { id: 'dashboard', label: 'Command Center', icon: LayoutDashboard },
    { id: 'requests', label: 'Request Lab', icon: Terminal },
    { id: 'replay', label: 'Attack Replay', icon: RotateCcw },
    { id: 'redteam', label: 'Red-Team Mode', icon: Crosshair },
    { id: 'threats', label: 'Threat Matrix', icon: ShieldAlert },
    { id: 'approvals', label: 'HITL Approvals', icon: CheckCircle2, badge: pendingCount },
  ];

  return (
    <header className="sticky top-0 z-50 h-16 px-6 bg-slate-950/80 backdrop-blur-xl border-b border-slate-800/80 flex items-center justify-between gap-4">
      {/* Brand Logo */}
      <div className="flex items-center gap-3.5">
        <motion.div
          whileHover={{ scale: 1.05, rotate: 2 }}
          className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 via-cyan-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/25 border border-white/20"
        >
          <Shield className="w-5 h-5 text-white" />
        </motion.div>
        <div>
          <div className="font-black text-base tracking-tight bg-gradient-to-b from-white to-slate-300 bg-clip-text text-transparent">
            AI Agent Security Gateway
          </div>
          <div className="text-[11px] text-slate-400 font-medium">
            Autonomous Protection & Policy Engine
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 ml-2 shadow-sm shadow-emerald-500/10">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          PIPELINE ACTIVE
        </div>
      </div>

      {/* Navigation Tabs */}
      <nav className="flex items-center gap-1 bg-slate-900/80 p-1.5 rounded-xl border border-slate-800">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                isActive ? 'text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="activeNavBg"
                  className="absolute inset-0 bg-gradient-to-r from-indigo-600 to-indigo-700 rounded-lg shadow-md shadow-indigo-600/30"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-2">
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-mono text-[10px] font-black">
                    {tab.badge}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </nav>
    </header>
  );
}
