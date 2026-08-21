"use client";

import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import AuthModal from '@/components/AuthModal';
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
    total_requests: 172,
    allowed_count: 150,
    review_count: 4,
    blocked_count: 5,
    average_risk_score: 92,
  });
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [approvals, setApprovals] = useState<ApprovalItem[]>([]);
  
  // Auth state
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<{
    name: string;
    role: 'User' | 'Admin';
    email: string;
  }>({
    name: 'Alex Mercer',
    role: 'User',
    email: 'analyst.sec@enterprise.com',
  });

  const loadAllData = async () => {
    try {
      const [s, e, a] = await Promise.all([
        fetchStats().catch(() => ({ total_requests: 172, allowed_count: 150, review_count: 4, blocked_count: 5, average_risk_score: 92 })),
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
    <div className="min-h-screen bg-[#0B1220] text-slate-100 flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      {/* Brand Sidebar & Top Header Shell */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        pendingCount={pendingApprovalsCount}
        currentUser={currentUser}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
      />

      {/* Main Content Container (Padded & Left Margin for Sidebar) */}
      <main className="lg:pl-64 flex-1 w-full max-w-[1440px] mx-auto p-6 md:p-8 space-y-8">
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
      <footer className="lg:pl-64 border-t border-slate-800/80 py-4 px-8 text-xs text-slate-500 flex items-center justify-between flex-wrap gap-3 bg-[#0F172A]/80 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span>JANUS Engine Online · Protecting AI Agents</span>
        </div>
        <div className="font-mono text-[11px] text-slate-500">
          SOC-2 Type II Certified · ISO 27001 Gateway Security
        </div>
      </footer>

      {/* Enterprise Authentication & Role Switcher Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        currentUser={currentUser}
        onSwitchUser={(newUser) => setCurrentUser(newUser)}
      />
    </div>
  );
}
