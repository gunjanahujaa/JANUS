"use client";

import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import CommandCenter from '@/components/CommandCenter';
import RequestLab from '@/components/RequestLab';
import ThreatMatrix from '@/components/ThreatMatrix';
import HITLApprovals from '@/components/HITLApprovals';
import AttackReplayView from '@/components/AttackReplayView';
import RedTeamConsole from '@/components/RedTeamConsole';
import {
  fetchStats, fetchEvents, fetchApprovals,
  DashboardStats, SecurityEvent, ApprovalItem
} from '@/lib/api';

export default function Home() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState<DashboardStats>({
    total_requests: 0,
    allowed_count: 0,
    review_count: 0,
    blocked_count: 0,
    average_risk_score: 0,
  });
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [approvals, setApprovals] = useState<ApprovalItem[]>([]);

  const loadAllData = async () => {
    try {
      const [s, e, a] = await Promise.all([
        fetchStats().catch(() => ({ total_requests: 0, allowed_count: 0, review_count: 0, blocked_count: 0, average_risk_score: 0 })),
        fetchEvents().catch(() => []),
        fetchApprovals().catch(() => []),
      ]);
      setStats(s);
      setEvents(e);
      setApprovals(a);
    } catch (err) {
      console.warn('API error:', err);
    }
  };

  useEffect(() => {
    loadAllData();
    const interval = setInterval(loadAllData, 10000);
    return () => clearInterval(interval);
  }, []);

  const pendingApprovalsCount = approvals.filter((a) => a.status === 'PENDING').length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      {/* Brand Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        pendingCount={pendingApprovalsCount}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 md:p-8">
        {activeTab === 'dashboard' && (
          <CommandCenter stats={stats} events={events} onRefresh={loadAllData} />
        )}
        {activeTab === 'requests' && <RequestLab onNavigateToHITL={() => setActiveTab('approvals')} />}
        {activeTab === 'replay' && <AttackReplayView />}
        {activeTab === 'redteam' && <RedTeamConsole />}
        {activeTab === 'threats' && <ThreatMatrix />}
        {activeTab === 'approvals' && (
          <HITLApprovals approvals={approvals} onRefresh={loadAllData} />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-4 px-8 text-xs text-slate-500 flex items-center justify-between flex-wrap gap-3 bg-slate-950/80 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>Security Gateway Engine Online & Protecting AI Agents</span>
        </div>
        <div className="font-mono text-[11px]">
          FastAPI + Next.js + Three.js + Framer Motion + Recharts
        </div>
      </footer>
    </div>
  );
}
