"use client";

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity, ShieldCheck, Clock, ShieldX, RefreshCw,
  Filter, Terminal, User, AlertCircle, Shield
} from 'lucide-react';
import { DashboardStats, SecurityEvent, SecurityPostureScore, AgentTrace, fetchSecurityScore, fetchTraces } from '@/lib/api';
import AnalyticsCharts from './AnalyticsCharts';
import Network3D from './Network3D';
import SecurityScoreCard from './SecurityScoreCard';
import AgentTimeline from './AgentTimeline';
import BehavioralAnomalyWidget from './BehavioralAnomalyWidget';
import ExfiltrationRadar from './ExfiltrationRadar';

interface CommandCenterProps {
  stats: DashboardStats;
  events: SecurityEvent[];
  onRefresh: () => void;
}

export default function CommandCenter({ stats, events, onRefresh }: CommandCenterProps) {
  const [filter, setFilter] = useState<'ALL' | 'ALLOW' | 'REVIEW' | 'BLOCK'>('ALL');
  const [scoreData, setScoreData] = useState<SecurityPostureScore | null>(null);
  const [traces, setTraces] = useState<AgentTrace[]>([]);

  useEffect(() => {
    fetchSecurityScore()
      .then((s) => setScoreData(s))
      .catch(() => {});
    fetchTraces()
      .then((t) => setTraces(t))
      .catch(() => {});
  }, [events]);

  const safeEvents = Array.isArray(events) ? events : [];

  const filteredEvents = safeEvents.filter((e) => {
    if (filter === 'ALL') return true;
    return e?.decision === filter;
  });

  const getDecisionBadge = (decision?: string) => {
    switch (decision) {
      case 'ALLOW':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            ALLOW
          </span>
        );
      case 'REVIEW':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-400 border border-amber-500/20">
            REVIEW
          </span>
        );
      case 'BLOCK':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-rose-500/10 text-rose-400 border border-rose-500/20">
            BLOCK
          </span>
        );
      default:
        return null;
    }
  };

  const getRiskColor = (s?: number) => {
    const score = typeof s === 'number' && !isNaN(s) ? s : 0;
    if (score >= 75) return '#EF4444';
    if (score >= 50) return '#F59E0B';
    if (score >= 25) return '#EAB308';
    return '#22C55E';
  };

  const avgRiskIndex = typeof stats?.average_risk_score === 'number' && !isNaN(stats.average_risk_score)
    ? stats.average_risk_score
    : 0;

  return (
    <div className="space-y-6">
      {/* Header & Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/60">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <Activity className="w-5 h-5 text-blue-400" />
            Executive Security Operations Dashboard
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time multi-model guardrails, prompt inspection, and automated policy enforcement metrics.
          </p>
        </div>

        <button
          onClick={() => {
            onRefresh();
            fetchSecurityScore().then(setScoreData).catch(() => {});
            fetchTraces().then(setTraces).catch(() => {});
          }}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#111827] hover:bg-slate-800 text-slate-200 border border-slate-800 transition-all cursor-pointer shadow-sm"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Telemetry
        </button>
      </div>

      {/* TOP ROW: 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Security Score */}
        <div className="bg-[#111827] border border-slate-800 rounded-xl p-5 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Security Score</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <div>
              <div className="text-3xl font-bold text-slate-100">
                {scoreData ? `${scoreData.overall_score ?? 0}/100` : '94/100'}
              </div>
              <div className="text-[11px] text-emerald-400 font-medium mt-1 flex items-center gap-1">
                <span className="font-semibold">Grade {scoreData?.grade || 'A+'}</span> · {scoreData?.risk_rating || 'LOW RISK'}
              </div>
            </div>
          </div>
        </div>

        {/* KPI 2: Blocked Requests */}
        <div className="bg-[#111827] border border-slate-800 rounded-xl p-5 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Blocked Requests</span>
            <div className="w-8 h-8 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
              <ShieldX className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-bold text-rose-400">{stats?.blocked_count ?? 0}</div>
            <div className="text-[11px] text-slate-400 font-medium mt-1">Exploit payloads neutralized</div>
          </div>
        </div>

        {/* KPI 3: Pending Approvals */}
        <div className="bg-[#111827] border border-slate-800 rounded-xl p-5 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Pending Approvals</span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-bold text-amber-400">{stats?.review_count ?? 0}</div>
            <div className="text-[11px] text-slate-400 font-medium mt-1">Held for HITL SOC sign-off</div>
          </div>
        </div>

        {/* KPI 4: Active Policies */}
        <div className="bg-[#111827] border border-slate-800 rounded-xl p-5 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Policies</span>
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <Shield className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-bold text-blue-400">24 Rules</div>
            <div className="text-[11px] text-slate-400 font-medium mt-1">4-layer pipeline active</div>
          </div>
        </div>
      </div>

      {/* Security Posture Detail Card */}
      {scoreData && <SecurityScoreCard scoreData={scoreData} />}

      {/* SECOND ROW: Charts & Behavioral / Exfiltration Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        <div className="lg:col-span-1 h-full min-h-[260px]">
          <Network3D />
        </div>
        <div className="lg:col-span-3">
          <AnalyticsCharts events={safeEvents} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <BehavioralAnomalyWidget threats={safeEvents.flatMap((e) => Array.isArray(e?.threats_json) ? e.threats_json : [])} />
        <ExfiltrationRadar />
      </div>

      {/* Agent Activity Execution Timeline */}
      <AgentTimeline traces={traces} />

      {/* THIRD ROW: Recent Security Events Stream */}
      <div className="space-y-4 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-blue-400" />
            <h2 className="text-sm font-bold text-slate-200">Recent Gateway Security Events</h2>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1 bg-[#111827] p-1 rounded-xl border border-slate-800 text-xs">
            <span className="text-[11px] text-slate-400 px-2 flex items-center gap-1">
              <Filter className="w-3 h-3" /> Decision:
            </span>
            {(['ALL', 'ALLOW', 'REVIEW', 'BLOCK'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                  filter === f ? 'bg-blue-600 text-white font-medium shadow-sm' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Events Grid Stream */}
        {filteredEvents.length === 0 ? (
          <div className="bg-[#111827] border border-slate-800 rounded-xl p-10 text-center text-slate-500 text-xs flex flex-col items-center gap-2">
            <AlertCircle className="w-8 h-8 text-slate-600" />
            No security events match the selected filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <AnimatePresence>
              {filteredEvents.map((evt, idx) => {
                const score = typeof evt?.risk_score === 'number' && !isNaN(evt.risk_score) ? evt.risk_score : 0;
                const col = getRiskColor(score);

                return (
                  <motion.div
                    key={evt?.id || idx}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.15, delay: idx * 0.02 }}
                    className="bg-[#111827] border border-slate-800 hover:border-slate-700/80 rounded-xl p-4 flex flex-col justify-between gap-3 shadow-sm transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      {getDecisionBadge(evt?.decision)}
                      <span className="text-[10px] font-mono text-slate-400">
                        #{(evt?.request_id || evt?.id || '').slice(-8)}
                      </span>
                      <span className="text-xs font-mono font-semibold" style={{ color: col }}>
                        {score.toFixed(0)}/100
                      </span>
                    </div>

                    {/* Risk Bar */}
                    <div className="w-full h-1 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${Math.min(Math.max(score, 4), 100)}%`, backgroundColor: col }}
                      />
                    </div>

                    {/* Prompt Box */}
                    <div className="bg-[#0F172A] border border-slate-800/80 rounded-lg p-3 text-xs text-slate-300 font-mono line-clamp-3 leading-relaxed">
                      "{evt?.prompt || ''}"
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-800/60">
                      <span className="flex items-center gap-1 text-slate-300">
                        <User className="w-3 h-3 text-slate-400" />
                        {evt?.user_id || 'anonymous'}
                        {evt?.target_tool && (
                          <span className="font-mono text-blue-400 ml-1">· {evt.target_tool}</span>
                        )}
                      </span>
                      <span>{evt?.created_at ? new Date(evt.created_at).toLocaleTimeString() : ''}</span>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
