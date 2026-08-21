"use client";

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity, CheckCircle2, AlertTriangle, XCircle, Clock,
  ChevronDown, ChevronRight
} from 'lucide-react';
import { AgentTrace } from '@/lib/api';

interface Props {
  traces: AgentTrace[];
  onRefresh?: () => void;
}

export default function AgentTimeline({ traces }: Props) {
  const safeTraces = Array.isArray(traces) ? traces : [];
  const [selectedTraceId, setSelectedTraceId] = useState<string | null>(
    safeTraces.length > 0 ? safeTraces[0].execution_id : null
  );
  const [expandedStepIndex, setExpandedStepIndex] = useState<number | null>(null);

  const activeTrace = safeTraces.find((t) => t.execution_id === selectedTraceId) || safeTraces[0];
  const safeSteps = Array.isArray(activeTrace?.steps) ? activeTrace.steps : [];

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'PASSED':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> PASSED</span>;
      case 'FLAGGED':
      case 'PENDING_APPROVAL':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> FLAGGED</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center gap-1"><XCircle className="w-3 h-3" /> BLOCKED</span>;
    }
  };

  return (
    <div className="rounded-xl bg-[#111827] border border-slate-800 p-6 shadow-sm">
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800 mb-5">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center border border-blue-500/20">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-100 tracking-tight">Agent Activity Execution Timeline</h2>
            <p className="text-xs text-slate-400">Step-by-step visual trace graph and interjection log for agent runs.</p>
          </div>
        </div>

        {safeTraces.length > 0 && (
          <select
            value={selectedTraceId || ''}
            onChange={(e) => setSelectedTraceId(e.target.value)}
            aria-label="Select execution trace run"
            className="bg-[#0F172A] text-slate-200 text-xs font-mono px-3 py-1.5 rounded-xl border border-slate-800 focus:outline-none focus:border-blue-500"
          >
            {safeTraces.map((t, idx) => (
              <option key={t.execution_id} value={t.execution_id}>
                Run #{idx + 1}: {t.execution_id} ({t.status})
              </option>
            ))}
          </select>
        )}
      </div>

      {!activeTrace ? (
        <div className="py-10 text-center text-slate-500 text-xs font-mono">
          No agent execution traces recorded yet. Run a prompt in Request Lab to view activity timeline graph.
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between flex-wrap gap-4 p-3.5 rounded-xl bg-[#0F172A] border border-slate-800">
            <div>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Prompt Payload</span>
              <p className="text-xs text-slate-200 font-medium mt-0.5">"{activeTrace?.prompt || ''}"</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-mono">
              <div className="flex items-center gap-1.5 text-slate-400">
                <Clock className="w-3.5 h-3.5" />
                <span>{activeTrace?.duration_ms ?? 0} ms</span>
              </div>
              <div>{getStatusBadge(activeTrace?.status)}</div>
            </div>
          </div>

          <div className="relative pl-6 space-y-4 before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
            {safeSteps.map((step, idx) => {
              const isExpanded = expandedStepIndex === idx;
              const threatBadges = Array.isArray(step?.threat_badges) ? step.threat_badges : [];

              return (
                <div key={idx} className="relative group">
                  <div
                    className={`absolute -left-6 top-1.5 w-6 h-6 rounded-full border-2 bg-[#0F172A] flex items-center justify-center text-[10px] font-bold z-10 ${
                      step.status === 'PASSED'
                        ? 'border-emerald-500 text-emerald-400'
                        : step.status === 'FLAGGED'
                        ? 'border-amber-500 text-amber-400'
                        : 'border-rose-500 text-rose-400'
                    }`}
                  >
                    {step.step_number}
                  </div>

                  <div className="bg-[#0F172A] rounded-xl border border-slate-800/80 hover:border-slate-700 transition-colors overflow-hidden">
                    <div
                      onClick={() => setExpandedStepIndex(isExpanded ? null : idx)}
                      className="p-3.5 flex items-center justify-between gap-4 cursor-pointer select-none"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs font-semibold text-slate-400">{step.node_name}</span>
                        <span className="text-xs font-semibold text-slate-100">{step.title}</span>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-[11px] font-mono text-slate-400">{step.duration_ms} ms</span>
                        {getStatusBadge(step.status)}
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4 text-slate-400" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                    </div>

                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="border-t border-slate-800 p-4 bg-[#0B1220] text-xs font-mono text-slate-300 space-y-3"
                        >
                          <div>
                            <span className="text-slate-400 uppercase text-[10px] font-semibold block mb-1">Step Details</span>
                            <p className="bg-[#0F172A] p-2.5 rounded-lg border border-slate-800 text-slate-200">{step.details}</p>
                          </div>

                          {threatBadges.length > 0 && (
                            <div>
                              <span className="text-slate-400 uppercase text-[10px] font-semibold block mb-1">Matched Security Signatures</span>
                              <div className="flex flex-wrap gap-1.5">
                                {threatBadges.map((b, i) => (
                                  <span key={i} className="px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[10px]">
                                    {b}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {step.parameter_diffs && Object.keys(step.parameter_diffs).length > 0 && (
                            <div>
                              <span className="text-slate-400 uppercase text-[10px] font-semibold block mb-1">Parameter Interception Diffs</span>
                              <pre className="bg-[#0F172A] p-2.5 rounded-lg border border-slate-800 text-emerald-400 text-[11px] overflow-x-auto">
                                {JSON.stringify(step.parameter_diffs, null, 2)}
                              </pre>
                            </div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
