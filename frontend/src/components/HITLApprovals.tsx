"use client";

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2, AlertTriangle, RefreshCw, XCircle, User, Code, ShieldCheck, ShieldAlert, MessageSquareWarning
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

  const pendingList = approvals.filter((a) => a.status === 'PENDING' && !resolvedStatus[a.id]);

  const getRiskColor = (s: number) => {
    if (s >= 75) return '#f43f5e';
    if (s >= 50) return '#f59e0b';
    if (s >= 25) return '#facc15';
    return '#10b981';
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-white flex items-center gap-2.5">
            <CheckCircle2 className="w-6 h-6 text-amber-400" />
            Human-in-the-Loop (HITL) SOC Control Room
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Review and resolve high-risk tool actions held by the gateway policy engine.
          </p>
        </div>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onRefresh}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-slate-800/80 hover:bg-slate-800 text-slate-200 border border-slate-700/80 transition-all cursor-pointer shadow-sm"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Queue
        </motion.button>
      </div>

      {/* Queue Stat Bar */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex items-center justify-between gap-4 flex-wrap backdrop-blur-md">
        <div className="flex items-center gap-6 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
            Pending Reviews: <span className="font-mono font-bold text-amber-400 text-sm">{pendingList.length}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            Approved Today: <span className="font-mono font-bold text-emerald-400 text-sm">{Object.values(resolvedStatus).filter(v => v.status === 'APPROVED').length}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
            Rejected Today: <span className="font-mono font-bold text-rose-400 text-sm">{Object.values(resolvedStatus).filter(v => v.status === 'REJECTED').length}</span>
          </div>
        </div>

        <div className="text-[11px] text-slate-500 font-medium">
          Polling queue active <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 ml-1 animate-ping" />
        </div>
      </div>

      {/* Approvals List */}
      {approvals.length === 0 ? (
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-16 text-center text-slate-500 flex flex-col items-center gap-3">
          <ShieldCheck className="w-12 h-12 stroke-1 text-emerald-400/60" />
          <div className="text-sm font-bold text-slate-200">Approval Queue Clear</div>
          <div className="text-xs text-slate-400 max-w-md">
            No agent requests currently awaiting human sign-off. High-risk actions will automatically route here.
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <AnimatePresence>
            {approvals.map((item) => {
              const res = resolvedStatus[item.id];
              const isResolved = item.status !== 'PENDING' || !!res;
              const currentStatus = res ? res.status : item.status;
              const score = item.risk_score || 0;
              const col = getRiskColor(score);

              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  className={`bg-slate-900/90 border rounded-2xl p-6 space-y-4 transition-all ${
                    isResolved
                      ? currentStatus === 'APPROVED'
                        ? 'border-emerald-500/30 bg-emerald-500/5'
                        : 'border-rose-500/30 bg-rose-500/5'
                      : 'border-amber-500/30 shadow-lg shadow-amber-500/5'
                  }`}
                >
                  {/* Top Bar */}
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-black tracking-wider uppercase border ${
                          currentStatus === 'APPROVED'
                            ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                            : currentStatus === 'REJECTED'
                            ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                            : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                        }`}
                      >
                        {currentStatus}
                      </span>
                      {item.risk_level && (
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-black tracking-wider uppercase border ${
                            item.risk_level === 'CRITICAL'
                              ? 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                              : item.risk_level === 'HIGH'
                              ? 'bg-orange-500/20 text-orange-400 border-orange-500/40'
                              : item.risk_level === 'MEDIUM'
                              ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/40'
                              : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                          }`}
                        >
                          {item.risk_level}
                        </span>
                      )}
                      <span className="text-xs font-mono text-slate-500">ID: {item.id}</span>
                    </div>

                    <span className="text-xs text-slate-500">
                      Received {item.created_at ? new Date(item.created_at).toLocaleString() : ''}
                    </span>
                  </div>

                  {/* Risk Progress Bar */}
                  <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(Math.max(score, 4), 100)}%`, backgroundColor: col }}
                    />
                  </div>

                  {/* Main Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div className="md:col-span-2 space-y-2">
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Prompt Payload</span>
                      <div className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-4 text-xs font-mono text-slate-200 leading-relaxed">
                        "{item.prompt}"
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Target Tool</span>
                        <code className="text-xs font-mono font-bold text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-lg border border-indigo-500/20">
                          {item.tool_name}
                        </code>
                      </div>

                      <div>
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Risk Score</span>
                        <span className="text-lg font-black font-mono" style={{ color: col }}>
                          {score.toFixed(0)}/100
                        </span>
                      </div>

                      <div>
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">User Context</span>
                        <span className="text-xs font-semibold text-slate-300">{item.user_id}</span>
                      </div>
                    </div>
                  </div>

                  {/* Why Was This Request Flagged? */}
                  {item.threat_summary && (
                    <div className="p-4 rounded-xl bg-amber-500/8 border border-amber-500/25 space-y-2">
                      <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-amber-400">
                        <MessageSquareWarning className="w-4 h-4 flex-shrink-0" />
                        Why this request was flagged
                      </div>
                      <p className="text-[11px] font-mono text-amber-200/75 leading-relaxed">
                        {item.threat_summary}
                      </p>
                    </div>
                  )}

                  {/* Warnings */}
                  {item.threat_reasons && item.threat_reasons.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">Gateway Warnings</span>
                      {item.threat_reasons.map((r, i) => (
                        <div key={i} className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 flex items-center gap-2">
                          <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                          <span>{r}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Terminal Exec Output if Resolved */}
                  {res && (
                    <div className={`p-4 rounded-xl text-xs space-y-2 ${res.status === 'APPROVED' ? 'bg-emerald-500/10 border border-emerald-500/30' : 'bg-rose-500/10 border border-rose-500/30'}`}>
                      <div className="font-bold flex items-center gap-2" style={{ color: res.status === 'APPROVED' ? '#10b981' : '#f43f5e' }}>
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

                  {/* Reject Reason Form Input */}
                  {rejectingId === item.id && !isResolved && (
                    <div className="space-y-3 pt-2">
                      <label className="text-xs font-bold text-rose-400 uppercase tracking-wider block">Mandatory Rejection Rationale</label>
                      <textarea
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        rows={2}
                        placeholder="Specify safety policy violation reason..."
                        className="w-full bg-slate-950/90 border border-rose-500/40 rounded-xl p-3 text-xs font-mono text-slate-100 focus:outline-none focus:border-rose-500"
                      />
                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={() => { setRejectingId(null); setReason(''); }}
                          className="px-3.5 py-1.5 rounded-lg text-xs font-bold text-slate-400 hover:text-white"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleConfirmReject(item.id)}
                          disabled={loadingId === item.id}
                          className="px-4 py-1.5 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
                        >
                          Confirm Rejection
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  {!isResolved && rejectingId !== item.id && (
                    <div className="flex items-center gap-3 justify-end pt-3 border-t border-slate-800">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setRejectingId(item.id)}
                        disabled={loadingId === item.id}
                        className="px-4 py-2 rounded-xl text-xs font-bold border border-rose-500/40 text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                      >
                        ✕ Deny & Block Action
                      </motion.button>

                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleApprove(item.id)}
                        disabled={loadingId === item.id}
                        className="px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-emerald-500 text-white shadow-lg shadow-emerald-600/30 hover:brightness-110 cursor-pointer flex items-center gap-2"
                      >
                        {loadingId === item.id ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                        ✓ Approve & Authorize Action
                      </motion.button>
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
