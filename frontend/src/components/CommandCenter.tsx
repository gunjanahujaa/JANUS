"use client";

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity, ShieldCheck, Clock, ShieldX, TrendingUp, RefreshCw,
  Filter, Terminal, ChevronRight, User, AlertCircle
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

  const filteredEvents = events.filter((e) => {
    if (filter === 'ALL') return true;
    return e.decision === filter;
  });

  const getDecisionBadge = (decision: string) => {
    switch (decision) {
      case 'ALLOW':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            ALLOW
          </span>
        );
      case 'REVIEW':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase bg-amber-500/15 text-amber-400 border border-amber-500/30">
            REVIEW
          </span>
        );
      case 'BLOCK':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase bg-rose-500/15 text-rose-400 border border-rose-500/30">
            BLOCK
          </span>
        );
      default:
        return null;
    }
  };

  const getRiskColor = (score: number) => {
    if (score >= 75) return '#f43f5e';
    if (score >= 50) return '#f59e0b';
    if (score >= 25) return '#facc15';
    return '#10b981';
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Refresh */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-white flex items-center gap-2.5">
            <Activity className="w-6 h-6 text-indigo-400" />
            Security Telemetry & Command Center
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Real-time threat monitoring, multi-model analysis stats, and policy enforcement logs.
          </p>
        </div>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => {
            onRefresh();
            fetchSecurityScore().then(setScoreData).catch(() => {});
            fetchTraces().then(setTraces).catch(() => {});
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-slate-800/80 hover:bg-slate-800 text-slate-200 border border-slate-700/80 transition-all cursor-pointer shadow-sm"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Telemetry
        </motion.button>
      </div>

      {/* Feature 7: Agent Security Score Card */}
      {scoreData && <SecurityScoreCard scoreData={scoreData} />}

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Card 1: Total */}
        <motion.div
          whileHover={{ y: -2 }}
          className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 relative overflow-hidden flex flex-col justify-between backdrop-blur-md"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Ingested</span>
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-400">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-black font-mono text-indigo-400">{stats.total_requests || 0}</div>
            <div className="text-[11px] text-slate-500 font-medium mt-1">Total evaluated prompts</div>
          </div>
          <div className="absolute top-0 left-0 right-0 h-1 bg-indigo-500/60" />
        </motion.div>

        {/* Card 2: Allowed */}
        <motion.div
          whileHover={{ y: -2 }}
          className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 relative overflow-hidden flex flex-col justify-between backdrop-blur-md"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Passed Clean</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-black font-mono text-emerald-400">{stats.allowed_count || 0}</div>
            <div className="text-[11px] text-emerald-500/80 font-medium mt-1">Safe agent executions</div>
          </div>
          <div className="absolute top-0 left-0 right-0 h-1 bg-emerald-500/60" />
        </motion.div>

        {/* Card 3: In Review */}
        <motion.div
          whileHover={{ y: -2 }}
          className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 relative overflow-hidden flex flex-col justify-between backdrop-blur-md"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">In Review</span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-black font-mono text-amber-400">{stats.review_count || 0}</div>
            <div className="text-[11px] text-amber-500/80 font-medium mt-1">Held in HITL queue</div>
          </div>
          <div className="absolute top-0 left-0 right-0 h-1 bg-amber-500/60" />
        </motion.div>

        {/* Card 4: Blocked */}
        <motion.div
          whileHover={{ y: -2 }}
          className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 relative overflow-hidden flex flex-col justify-between backdrop-blur-md"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Blocked Threats</span>
            <div className="w-8 h-8 rounded-lg bg-rose-500/10 flex items-center justify-center text-rose-400">
              <ShieldX className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-black font-mono text-rose-400">{stats.blocked_count || 0}</div>
            <div className="text-[11px] text-rose-500/80 font-medium mt-1">Attacks neutralized</div>
          </div>
          <div className="absolute top-0 left-0 right-0 h-1 bg-rose-500/60" />
        </motion.div>

        {/* Card 5: Avg Risk */}
        <motion.div
          whileHover={{ y: -2 }}
          className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 relative overflow-hidden flex flex-col justify-between backdrop-blur-md"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Avg Risk Index</span>
            <div className="w-8 h-8 rounded-lg bg-cyan-500/10 flex items-center justify-center text-cyan-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-black font-mono text-cyan-400">
              {(stats.average_risk_score || 0).toFixed(1)}
            </div>
            <div className="text-[11px] text-slate-500 font-medium mt-1">Out of 100 max index</div>
          </div>
          <div className="absolute top-0 left-0 right-0 h-1 bg-cyan-500/60" />
        </motion.div>
      </div>

      {/* Feature 5 & 6: Behavioral Anomaly Widget & Data Exfiltration Radar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <BehavioralAnomalyWidget threats={events.flatMap((e) => e.threats_json || [])} />
        <ExfiltrationRadar />
      </div>

      {/* Feature 2: Agent Activity Execution Timeline */}
      <AgentTimeline traces={traces} />

      {/* 3D Network Topology & Recharts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        <div className="lg:col-span-1 h-full min-h-[260px]">
          <Network3D />
        </div>
        <div className="lg:col-span-3">
          <AnalyticsCharts events={events} />
        </div>
      </div>

      {/* Security Events Stream */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-cyan-400" />
            <h2 className="text-base font-bold text-slate-200">Live Security Events Stream</h2>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 bg-slate-900/80 p-1 rounded-xl border border-slate-800 text-xs font-semibold">
            <span className="text-[11px] text-slate-500 px-2 flex items-center gap-1">
              <Filter className="w-3 h-3" /> Filter:
            </span>
            {(['ALL', 'ALLOW', 'REVIEW', 'BLOCK'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  filter === f ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Events Cards Stream */}
        {filteredEvents.length === 0 ? (
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-12 text-center text-slate-500 text-xs flex flex-col items-center gap-2">
            <AlertCircle className="w-8 h-8 stroke-1 text-slate-600" />
            No events match the selected decision filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <AnimatePresence>
              {filteredEvents.map((evt, idx) => {
                const score = evt.risk_score || 0;
                const col = getRiskColor(score);

                return (
                  <motion.div
                    key={evt.id || idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.2, delay: idx * 0.03 }}
                    className="bg-slate-900/90 border border-slate-800 hover:border-slate-700/80 rounded-2xl p-4 flex flex-col justify-between gap-3 shadow-md hover:shadow-xl transition-all"
                  >
                    <div className="flex items-center justify-between">
                      {getDecisionBadge(evt.decision)}
                      <span className="text-[10px] font-mono text-slate-500">
                        #{(evt.request_id || evt.id || '').slice(-8)}
                      </span>
                      <span className="text-xs font-mono font-bold" style={{ color: col }}>
                        {score.toFixed(0)}/100
                      </span>
                    </div>

                    {/* Risk Bar */}
                    <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(Math.max(score, 4), 100)}%`, backgroundColor: col }}
                      />
                    </div>

                    {/* Prompt Box */}
                    <div className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-3 text-xs text-slate-300 font-mono line-clamp-3 leading-relaxed">
                      "{evt.prompt}"
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-800/60">
                      <span className="flex items-center gap-1 text-slate-400">
                        <User className="w-3 h-3 text-slate-500" />
                        {evt.user_id || 'anonymous'}
                        {evt.target_tool && (
                          <span className="font-mono text-indigo-400 ml-1">· {evt.target_tool}</span>
                        )}
                      </span>
                      <span>{evt.created_at ? new Date(evt.created_at).toLocaleTimeString() : ''}</span>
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
