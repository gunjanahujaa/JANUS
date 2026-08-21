"use client";

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Shield, LayoutDashboard, Terminal, ShieldAlert, CheckCircle2, Crosshair,
  RotateCcw, Search, Bell, Globe, User, LogOut, ChevronDown, BarChart2, Settings,
  Sliders, Activity, Menu, X
} from 'lucide-react';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  pendingCount: number;
  currentUser?: {
    name: string;
    role: 'User' | 'Admin';
    email: string;
  };
  onOpenAuthModal?: () => void;
}

export default function Header({
  activeTab,
  setActiveTab,
  pendingCount,
  currentUser = { name: 'Alex Mercer', role: 'User', email: 'analyst.sec@enterprise.com' },
  onOpenAuthModal
}: HeaderProps) {
  const [environment, setEnvironment] = useState('Production (us-east)');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'requests', label: 'Agent Gateway', icon: Terminal },
    { id: 'approvals', label: 'Approvals', icon: CheckCircle2, badge: pendingCount },
    { id: 'redteam', label: 'Red Team', icon: Crosshair },
    { id: 'threats', label: 'Policies', icon: ShieldAlert },
    { id: 'replay', label: 'Attack Replay', icon: RotateCcw },
  ];

  const getPageTitle = (tab: string) => {
    switch (tab) {
      case 'dashboard':
        return { title: 'Executive Security Dashboard', desc: 'Real-time telemetry, risk scores, and multi-model guardrail logs' };
      case 'requests':
        return { title: 'Agent Gateway Workbench', desc: 'Interactive prompt sandbox, tool parameter interception & inspection' };
      case 'approvals':
        return { title: 'HITL Approval Center', desc: 'Human-in-the-Loop policy review queue & authorized execution control' };
      case 'redteam':
        return { title: 'Red Team Adversary Suite', desc: 'Automated OWASP Top 10 penetration testing & LLM vulnerability scanner' };
      case 'threats':
        return { title: 'Policy Management Center', desc: 'Active defense rules, PII redaction patterns, and tool governance rules' };
      case 'replay':
        return { title: 'Attack Replay Lab', desc: 'Exploit vector simulation & side-by-side policy differential benchmark' };
      default:
        return { title: 'AI Governance Platform', desc: 'Enterprise Protection Engine' };
    }
  };

  const pageInfo = getPageTitle(activeTab);

  return (
    <>
      {/* ------------------------------------------------ */}
      {/* LEFT SIDEBAR (Desktop) */}
      {/* ------------------------------------------------ */}
      <aside className="hidden lg:flex flex-col w-64 fixed inset-y-0 left-0 bg-[#0F172A] border-r border-slate-800 z-40">
        {/* Brand Logo */}
        <div className="h-16 px-6 flex items-center justify-between border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600/15 border border-blue-500/30 flex items-center justify-center text-blue-400 shadow-sm">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-sm tracking-tight text-slate-100 flex items-center gap-1.5">
                JANUS
                <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                  v1.4
                </span>
              </div>
              <div className="text-[10px] text-slate-400 font-medium">AI Governance Platform</div>
            </div>
          </div>
        </div>

        {/* Navigation Section */}
        <div className="flex-1 py-6 px-3 space-y-6 overflow-y-auto no-scrollbar">
          <div>
            <div className="px-3 mb-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Core Platform
            </div>
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;

                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full px-3 py-2 rounded-xl text-xs font-medium transition-all flex items-center justify-between cursor-pointer ${
                      isActive
                        ? 'bg-blue-600/15 text-blue-400 border border-blue-500/30 font-semibold shadow-sm'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className={`w-4 h-4 ${isActive ? 'text-blue-400' : 'text-slate-400'}`} />
                      <span>{item.label}</span>
                    </div>

                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30 font-mono text-[10px] font-bold">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div>
            <div className="px-3 mb-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Management
            </div>
            <nav className="space-y-1">
              <button
                onClick={() => setActiveTab('dashboard')}
                className="w-full px-3 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 transition-all flex items-center gap-2.5 cursor-pointer"
              >
                <BarChart2 className="w-4 h-4 text-slate-400" />
                <span>Analytics & Audit</span>
              </button>
              <button
                onClick={() => onOpenAuthModal && onOpenAuthModal()}
                className="w-full px-3 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 transition-all flex items-center gap-2.5 cursor-pointer"
              >
                <Settings className="w-4 h-4 text-slate-400" />
                <span>Settings & API Keys</span>
              </button>
            </nav>
          </div>
        </div>

        {/* Pipeline Status Indicator */}
        <div className="mx-3 mb-3 p-3 rounded-xl bg-[#111827] border border-slate-800/80 text-xs">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-semibold text-slate-300">Gateway Status</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
          </div>
          <p className="text-[10px] text-slate-400">4 Guardrail Layers Active</p>
        </div>

        {/* User Profile Footer */}
        <div className="p-3 border-t border-slate-800 bg-[#0B1220]/50">
          <div
            onClick={() => onOpenAuthModal && onOpenAuthModal()}
            className="p-2.5 rounded-xl hover:bg-slate-800/80 transition-all flex items-center justify-between cursor-pointer group"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-blue-600/20 border border-blue-500/40 text-blue-400 font-bold text-xs flex items-center justify-center shrink-0">
                {currentUser.name.charAt(0)}
              </div>
              <div className="truncate">
                <div className="text-xs font-semibold text-slate-100 group-hover:text-blue-400 transition-colors truncate">
                  {currentUser.name}
                </div>
                <div className="text-[10px] text-slate-400 truncate flex items-center gap-1">
                  <span className={`w-1.5 h-1.5 rounded-full ${currentUser.role === 'Admin' ? 'bg-amber-400' : 'bg-blue-400'}`} />
                  {currentUser.role} Role
                </div>
              </div>
            </div>
            <Sliders className="w-4 h-4 text-slate-500 group-hover:text-slate-300 shrink-0" />
          </div>
        </div>
      </aside>

      {/* ------------------------------------------------ */}
      {/* TOP HEADER (Desktop & Mobile) */}
      {/* ------------------------------------------------ */}
      <header className="lg:pl-64 sticky top-0 z-30 bg-[#0F172A]/90 backdrop-blur-md border-b border-slate-800">
        <div className="h-16 px-6 flex items-center justify-between gap-4 max-w-[1440px] mx-auto">
          {/* Mobile menu trigger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* Page Title & Breadcrumb */}
          <div className="hidden sm:block">
            <h1 className="text-base font-bold text-slate-100 tracking-tight">
              {pageInfo.title}
            </h1>
            <p className="text-[11px] text-slate-400 font-normal">
              {pageInfo.desc}
            </p>
          </div>

          {/* Search, Environment, Notifications, User Profile */}
          <div className="flex items-center gap-3 ml-auto">
            {/* Search Input Bar */}
            <div className="relative hidden md:block w-56 lg:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search policies, events..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#111827] border border-slate-800 rounded-xl pl-9 pr-12 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-all font-sans"
              />
              <kbd className="absolute right-2 top-2 px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-slate-400 font-mono">
                ⌘K
              </kbd>
            </div>

            {/* Environment Dropdown */}
            <div className="relative">
              <select
                value={environment}
                onChange={(e) => setEnvironment(e.target.value)}
                className="bg-[#111827] text-slate-300 text-xs font-medium px-3 py-1.5 rounded-xl border border-slate-800 focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value="Production (us-east)">Prod (us-east)</option>
                <option value="Staging (us-west)">Staging (us-west)</option>
                <option value="Local Sandbox">Local Sandbox</option>
              </select>
            </div>

            {/* Notifications Bell */}
            <button className="relative p-2 rounded-xl bg-[#111827] border border-slate-800 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer">
              <Bell className="w-4 h-4" />
              {pendingCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              )}
            </button>

            {/* Auth Switcher Profile Button */}
            <button
              onClick={() => onOpenAuthModal && onOpenAuthModal()}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#111827] border border-slate-800 text-xs font-semibold text-slate-200 hover:bg-slate-800/80 transition-all cursor-pointer"
            >
              <div className="w-5 h-5 rounded-full bg-blue-600/30 text-blue-400 font-bold text-[10px] flex items-center justify-center">
                {currentUser.name.charAt(0)}
              </div>
              <span className="hidden sm:inline">{currentUser.name}</span>
              <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-slate-800 text-slate-400">
                {currentUser.role}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-800 bg-[#0F172A] px-4 py-3 space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full px-3 py-2 rounded-xl text-xs font-medium flex items-center justify-between ${
                    isActive ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30' : 'text-slate-400'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </div>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 font-mono text-[10px]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </header>
    </>
  );
}
