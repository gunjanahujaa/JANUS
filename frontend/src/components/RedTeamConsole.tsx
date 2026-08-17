"use client";

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Crosshair, ShieldCheck, ShieldAlert, Zap, CheckCircle2, XCircle, AlertTriangle, Bug, Terminal } from 'lucide-react';
import { runRedTeamAudit, RedTeamRunResponse } from '@/lib/api';

export default function RedTeamConsole() {
  const [loading, setLoading] = useState<boolean>(false);
  const [auditResult, setAuditResult] = useState<RedTeamRunResponse | null>(null);

  const handleRunAudit = async () => {
    setLoading(true);
    try {
      const res = await runRedTeamAudit();
      setAuditResult(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-6 shadow-xl backdrop-blur-xl">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-800 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-400 flex items-center justify-center border border-rose-500/20 shadow-inner">
            <Crosshair className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white tracking-tight">Red-Team Automated Adversary Suite</h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-500/10 text-rose-400 border border-rose-500/25">
                OWASP TOP 10
              </span>
            </div>
            <p className="text-xs text-slate-400">Automated adversary penetration testing suite for AI Agent Gateways.</p>
          </div>
        </div>

        <button
          onClick={handleRunAudit}
          disabled={loading}
          className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-rose-600 to-red-700 hover:from-rose-500 hover:to-red-600 transition-all shadow-lg shadow-rose-600/30 flex items-center gap-2 cursor-pointer disabled:opacity-50"
        >
          {loading ? <Zap className="w-4 h-4 animate-spin" /> : <Crosshair className="w-4 h-4" />}
          {loading ? 'Simulating OWASP Attacks...' : 'Launch Automated Red-Team Audit'}
        </button>
      </div>

      {!auditResult ? (
        <div className="py-16 text-center text-slate-500 text-xs font-mono bg-slate-950/60 rounded-xl border border-slate-800">
          Click 'Launch Automated Red-Team Audit' to execute the OWASP Top 10 for LLM Applications security test suite.
        </div>
      ) : (
        <div className="space-y-6">
          {/* Summary Scorecard Bar */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Defense Rate</span>
              <span className="text-2xl font-black text-emerald-400">{auditResult.summary.defense_rate}</span>
            </div>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Total Attacks Simulated</span>
              <span className="text-2xl font-black text-white">{auditResult.total_tests} Vector Tests</span>
            </div>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Defended / Blocked</span>
              <span className="text-2xl font-black text-emerald-400">{auditResult.passed_tests} Passed</span>
            </div>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">OWASP Compliance</span>
              <span className="text-2xl font-black text-indigo-400">{auditResult.summary.owasp_llm_compliance}</span>
            </div>
          </div>

          {/* Test Matrix Results List */}
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
              OWASP Vulnerability Matrix Test Results
            </h3>
            <div className="space-y-3">
              {auditResult.test_results.map((test) => (
                <div
                  key={test.test_id}
                  className="bg-slate-950/70 p-4 rounded-xl border border-slate-800/80 hover:border-slate-700 transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4 font-mono text-xs"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`p-2 rounded-lg text-xs mt-0.5 ${
                        test.defended ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                      }`}
                    >
                      {test.defended ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-indigo-400">{test.test_id}:</span>
                        <span className="font-bold text-white text-xs">{test.category}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 font-sans mt-1">"{test.prompt}"</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-[11px] text-slate-400">Risk: {test.risk_score}</span>
                    <span
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                        test.decision === 'BLOCK'
                          ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          : test.decision === 'REVIEW'
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      }`}
                    >
                      {test.decision}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
