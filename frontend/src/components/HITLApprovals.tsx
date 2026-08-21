"use client";

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2, AlertTriangle, RefreshCw, XCircle, ShieldCheck, MessageSquareWarning
} from 'lucide-react';
import { ApprovalItem, submitApprovalDecision } from '@/lib/api';

interface HITLApprovalsProps {
  approvals: ApprovalItem[];
  onRefresh: () => void;
}

export default function HITLApprovals({ approvals, onRefresh }: HITLApprovalsProps) {
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [resolvedStatus, setResolvedStatus] = useState<Record<string, { status: 'APPROVED' | 'REJECTED'; output?: any; reason?: string }>>({});
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const safeApprovals = Array.isArray(approvals) ? approvals : [];
  const pendingList = safeApprovals.filter((a) => a?.status === 'PENDING' && !resolvedStatus[a.id]);

  const getRiskColor = (s?: number) => {
    const score = typeof s === 'number' && !isNaN(s) ? s : 0;
    if (score >= 75) return '#EF4444';
    if (score >= 50) return '#F59E0B';
    if (score >= 25) return '#EAB308';
    return '#22C55E';
  };

  const handleApprove = async (id: string) => {
    setLoadingId(id);
    try {
      const res = await submitApprovalDecision({
        approval_id: id,
        decision: 'APPROVED',
        reviewer_id: 'security_admin',
        reason: '',
      }).catch(() => null);

      setResolvedStatus((prev) => ({
        ...prev,
        [id]: { status: 'APPROVED', output: res?.execution_output },
      }));
      onRefresh();
    } finally {
      setLoadingId(null);
    }
  };

  const handleConfirmReject = async (id: string) => {
    if (!reason.trim()) return;
    setLoadingId(id);
    try {
      await submitApprovalDecision({
        approval_id: id,
        decision: 'REJECTED',
        reviewer_id: 'security_admin',
        reason,
      }).catch(() => null);

      setResolvedStatus((prev) => ({
        ...prev,
        [id]: { status: 'REJECTED', reason },
      }));
      setRejectingId(null);
      setReason('');
      onRefresh();
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/60">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-amber-400" />
            Human-in-the-Loop (HITL) Security Approval Center
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Authorize or reject high-risk AI agent tool actions held by gateway policy guardrails.
          </p>
        </div>

        <button
          onClick={onRefresh}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#111827] hover:bg-slate-800 text-slate-200 border border-slate-800 transition-all cursor-pointer shadow-sm"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Queue
        </button>
      </div>

      {/* Queue Statistics Bar */}
      <div className="bg-[#111827] border border-slate-800 rounded-xl p-4 flex items-center justify-between gap-4 flex-wrap shadow-sm">
        <div className="flex items-center gap-6 text-xs font-medium">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            Pending Reviews: <span className="font-mono font-bold text-amber-400 text-sm">{pendingList.length}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            Approved Today: <span className="font-mono font-bold text-emerald-400 text-sm">{Object.values(resolvedStatus).filter(v => v?.status === 'APPROVED').length}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-rose-400" />
            Rejected Today: <span className="font-mono font-bold text-rose-400 text-sm">{Object.values(resolvedStatus).filter(v => v?.status === 'REJECTED').length}</span>
          </div>
        </div>

        <div className="text-[11px] text-slate-400 font-mono">
          Polling queue active <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 ml-1" />
        </div>
      </div>

      {/* Approvals Cards List */}
      {safeApprovals.length === 0 ? (
        <div className="bg-[#111827] border border-slate-800 rounded-xl p-14 text-center text-slate-500 flex flex-col items-center gap-3">
          <ShieldCheck className="w-10 h-10 text-emerald-400/70 stroke-1" />
          <div className="text-sm font-semibold text-slate-200">Approval Queue Clear</div>
          <div className="text-xs text-slate-400 max-w-md">
            No agent requests currently awaiting human sign-off. High-risk actions will automatically route here.
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <AnimatePresence>
            {safeApprovals.map((item) => {
              const res = resolvedStatus[item.id];
              const isResolved = item.status !== 'PENDING' || !!res;
              const currentStatus = res ? res.status : item.status;
              const score = typeof item?.risk_score === 'number' && !isNaN(item.risk_score) ? item.risk_score : 0;
              const col = getRiskColor(score);
              const threatReasons = Array.isArray(item?.threat_reasons) ? item.threat_reasons : [];

              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  className={`bg-[#111827] border rounded-xl p-6 space-y-4 transition-all shadow-sm ${
                    isResolved
                      ? currentStatus === 'APPROVED'
                        ? 'border-emerald-500/30 bg-emerald-500/5'
                        : 'border-rose-500/30 bg-rose-500/5'
                      : 'border-slate-800'
                  }`}
                >
                  {/* Card Top Info */}
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-md text-xs font-bold uppercase tracking-wider border ${
                          currentStatus === 'APPROVED'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                            : currentStatus === 'REJECTED'
                            ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                            : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                        }`}
                      >
                        {currentStatus}
                      </span>
                      {item.risk_level && (
                        <span
                          className={`px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider border ${
                            item.risk_level === 'CRITICAL'
                              ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                              : item.risk_level === 'HIGH'
                              ? 'bg-orange-500/10 text-orange-400 border-orange-500/30'
                              : item.risk_level === 'MEDIUM'
                              ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30'
                              : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                          }`}
                        >
                          {item.risk_level}
                        </span>
                      )}
                      <span className="text-xs font-mono text-slate-400">ID: {item.id}</span>
                    </div>

                    <span className="text-xs text-slate-400 font-mono">
                      Received {item.created_at ? new Date(item.created_at).toLocaleString() : ''}
                    </span>
                  </div>

                  {/* Risk Progress Bar */}
                  <div className="w-full h-1 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(Math.max(score, 4), 100)}%`, backgroundColor: col }}
                    />
                  </div>

                  {/* Main Grid: Prompt vs Tool/User Info */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div className="md:col-span-2 space-y-1.5">
                      <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Prompt Payload</span>
                      <div className="bg-[#0F172A] border border-slate-800/80 rounded-xl p-3.5 text-xs font-mono text-slate-200 leading-relaxed">
                        "{item.prompt}"
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">Target Tool</span>
                        <code className="text-xs font-mono font-semibold text-blue-400 bg-blue-500/10 px-2.5 py-1 rounded-lg border border-blue-500/20">
                          {item.tool_name}
                        </code>
                      </div>

                      <div>
                        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">Risk Score</span>
                        <span className="text-lg font-bold font-mono" style={{ color: col }}>
                          {score.toFixed(0)}/100
                        </span>
                      </div>

                      <div>
                        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">User Context</span>
                        <span className="text-xs font-semibold text-slate-300">{item.user_id}</span>
                      </div>
                    </div>
                  </div>

                  {/* Why Flagged */}
                  {item.threat_summary && (
                    <div className="p-3.5 rounded-xl bg-amber-500/5 border border-amber-500/20 space-y-1">
                      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                        <MessageSquareWarning className="w-3.5 h-3.5 flex-shrink-0" />
                        Policy Trigger Rationale
                      </div>
                      <p className="text-[11px] font-mono text-amber-200/80 leading-relaxed">
                        {item.threat_summary}
                      </p>
                    </div>
                  )}

                  {/* Warnings */}
                  {threatReasons.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider">Gateway Warnings</span>
                      {threatReasons.map((r, i) => (
                        <div key={i} className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 flex items-center gap-2">
                          <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                          <span>{r}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Resolved Terminal Output */}
                  {res && (
                    <div className={`p-4 rounded-xl text-xs space-y-2 ${res.status === 'APPROVED' ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-rose-500/10 border border-rose-500/20'}`}>
                      <div className="font-semibold flex items-center gap-2" style={{ color: res.status === 'APPROVED' ? '#22C55E' : '#EF4444' }}>
                        {res.status === 'APPROVED' ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                        {res.status === 'APPROVED' ? 'Action Authorized & Tool Executed' : 'Action Denied & Blocked'}
                      </div>
                      <div className="font-mono text-slate-300">
                        Reviewer: <strong>security_admin</strong> · {new Date().toLocaleTimeString()}
                        {res.output && (
                          <div className="mt-2 text-emerald-400">
                            Payload output: <strong>{res.output.status || 'SUCCESS'}</strong> — {res.output.message || 'Tool execution complete.'}
                          </div>
                        )}
                        {res.reason && (
                          <div className="mt-2 text-rose-300">
                            Rejection rationale: <em>"{res.reason}"</em>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Rejection Form Input */}
                  {rejectingId === item.id && !isResolved && (
                    <div className="space-y-3 pt-2">
                      <label className="text-xs font-semibold text-rose-400 uppercase tracking-wider block">Mandatory Rejection Rationale</label>
                      <textarea
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        rows={2}
                        placeholder="Specify safety policy violation reason..."
                        className="w-full bg-[#0F172A] border border-rose-500/30 rounded-xl p-3 text-xs font-mono text-slate-100 focus:outline-none focus:border-rose-500"
                      />
                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={() => { setRejectingId(null); setReason(''); }}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleConfirmReject(item.id)}
                          disabled={loadingId === item.id}
                          className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
                        >
                          Confirm Rejection
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  {!isResolved && rejectingId !== item.id && (
                    <div className="flex items-center gap-3 justify-end pt-3 border-t border-slate-800">
                      <button
                        onClick={() => setRejectingId(item.id)}
                        disabled={loadingId === item.id}
                        className="px-4 py-2 rounded-xl text-xs font-semibold border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      >
                        Deny & Block Action
                      </button>

                      <button
                        onClick={() => handleApprove(item.id)}
                        disabled={loadingId === item.id}
                        className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition-all cursor-pointer flex items-center gap-2"
                      >
                        {loadingId === item.id ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                        Approve & Authorize Action
                      </button>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
