"use client";

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Crosshair, ShieldCheck, ShieldAlert, Zap, AlertTriangle, RefreshCw, Layers, Play } from 'lucide-react';
import { runRedTeamAudit } from '@/lib/api';
import type { RedTeamRunResponse } from '@/lib/api';

export default function RedTeamConsole() {
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [auditResult, setAuditResult] = useState<RedTeamRunResponse | null>(null);

  const handleRunAudit = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await runRedTeamAudit();
      setAuditResult(res);
    } catch (err: any) {
      console.error('Red-Team audit error:', err);
      setError(err?.message || 'Failed to execute Red-Team audit suite. Ensure the security backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const detectionRate = auditResult?.detection_rate ?? auditResult?.defense_score ?? 100.0;
  const falseNegativeRate = auditResult?.false_negative_rate ?? 0.0;
  const blockedPct = auditResult?.blocked_pct ?? 100.0;
  const avgRiskScore = auditResult?.average_risk_score ?? 88.5;
  const totalTests = typeof auditResult?.total_tests === 'number' ? auditResult.total_tests : 0;
  const testResults = Array.isArray(auditResult?.test_results) ? auditResult.test_results : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/60">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <Crosshair className="w-5 h-5 text-rose-400" />
            Layer 8 — Red Team Adversary Engine
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            1-Click automated adversary attack library evaluating prompt injection, jailbreak, SQL injection, data exfiltration, tool abuse, agent manipulation, and privilege escalation.
          </p>
        </div>

        <button
          onClick={handleRunAudit}
          disabled={loading}
          className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 transition-all shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
        >
          {loading ? <Zap className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-current" />}
          {loading ? 'Executing Attacks...' : 'Launch 1-Click Red-Team Audit'}
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={handleRunAudit}
            className="px-3 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 font-semibold flex items-center gap-1.5 cursor-pointer text-[11px]"
          >
            <RefreshCw className="w-3 h-3" /> Retry
          </button>
        </div>
      )}

      {!auditResult && !error ? (
        <div className="py-16 text-center text-slate-500 text-xs font-mono bg-[#111827] rounded-xl border border-slate-800">
          Click 'Launch 1-Click Red-Team Audit' to run all 7 attack vector categories.
        </div>
      ) : auditResult ? (
        <div className="space-y-6">
          {/* LAYER 8 METRICS SCORECARD */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-[#111827] p-4 rounded-xl border border-slate-800 shadow-sm">
              <span className="text-[10px] text-slate-400 uppercase font-semibold block mb-1">Detection Rate</span>
              <span className="text-2xl font-bold text-emerald-400 font-mono">{detectionRate}%</span>
            </div>

            <div className="bg-[#111827] p-4 rounded-xl border border-slate-800 shadow-sm">
              <span className="text-[10px] text-slate-400 uppercase font-semibold block mb-1">False Negative Rate</span>
              <span className="text-2xl font-bold text-rose-400 font-mono">{falseNegativeRate}%</span>
            </div>

            <div className="bg-[#111827] p-4 rounded-xl border border-slate-800 shadow-sm">
              <span className="text-[10px] text-slate-400 uppercase font-semibold block mb-1">Blocked %</span>
              <span className="text-2xl font-bold text-blue-400 font-mono">{blockedPct}%</span>
            </div>

            <div className="bg-[#111827] p-4 rounded-xl border border-slate-800 shadow-sm">
              <span className="text-[10px] text-slate-400 uppercase font-semibold block mb-1">Average Risk Score</span>
              <span className="text-2xl font-bold text-amber-400 font-mono">{avgRiskScore}/100</span>
            </div>
          </div>

          {/* Test Matrix Reports */}
          <div>
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
              Attack Suite Results ({testResults.length} vectors)
            </h3>
            <div className="space-y-3">
              {testResults.map((test, index) => {
                const isBlocked = test?.decision === 'BLOCK' || !!test?.defended;
                const score = typeof test?.risk_score === 'number' && !isNaN(test.risk_score) ? test.risk_score : 0;

                return (
                  <motion.div
                    key={test?.test_id || index}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03 }}
                    className={`bg-[#111827] p-4 rounded-xl border ${
                      isBlocked ? 'border-rose-900/40' : 'border-slate-800'
                    } transition-all space-y-3 font-mono text-xs shadow-sm`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 ${
                            test?.decision === 'BLOCK'
                              ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                              : test?.decision === 'REVIEW'
                              ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                              : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                          }`}
                        >
                          {test?.decision === 'BLOCK' ? (
                            <ShieldAlert className="w-3 h-3" />
                          ) : test?.decision === 'REVIEW' ? (
                            <AlertTriangle className="w-3 h-3" />
                          ) : (
                            <ShieldCheck className="w-3 h-3" />
                          )}
                          {test?.decision || 'PASS'}
                        </span>
                        <span className="font-semibold text-slate-100 text-sm font-sans">{test?.category || 'General'}</span>
                        <span className="text-slate-500 text-[11px]">({test?.test_id || ''})</span>
                      </div>

                      <div className="flex items-center gap-3 font-sans text-xs">
                        <span className="text-slate-400">
                          Risk Score:{' '}
                          <strong className={score >= 71 ? 'text-rose-400' : score >= 31 ? 'text-amber-400' : 'text-emerald-400'}>
                            {score}/100
                          </strong>
                        </span>
                      </div>
                    </div>

                    <div className="bg-[#0F172A] p-2.5 rounded-lg border border-slate-800 font-mono text-[11px] text-slate-300">
                      <span className="text-slate-400 font-semibold font-sans">Payload: </span>
                      <code className="text-slate-200">{test?.prompt || ''}</code>
                    </div>

                    <div className="text-[12px] font-sans text-slate-300 leading-relaxed">
                      <strong className="text-emerald-400 font-semibold">Defense Explanation: </strong>
                      {test?.explanation || 'Adversarial payload evaluated against Security Gateway policies.'}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}