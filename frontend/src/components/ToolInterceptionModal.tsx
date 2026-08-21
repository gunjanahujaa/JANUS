"use client";

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldAlert, AlertOctagon, X, FileDiff, ShieldCheck } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  toolName?: string;
  toolParams?: Record<string, any>;
  parameterDiffs?: Record<string, { original: any; sanitized: any; risk: string }>;
  interceptionStatus?: string;
  onApproveOverride?: () => void;
}

export default function ToolInterceptionModal({
  isOpen,
  onClose,
  toolName = 'database.query',
  toolParams = {},
  parameterDiffs = {},
  interceptionStatus = 'INTERCEPTED_HIGH_RISK',
  onApproveOverride
}: Props) {
  if (!isOpen) return null;

  const diffEntries = Object.entries(parameterDiffs);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1220]/80 backdrop-blur-md">
        <motion.div
          initial={{ scale: 0.96, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.96, opacity: 0 }}
          className="relative w-full max-w-2xl rounded-2xl bg-[#111827] border border-slate-800 p-6 shadow-2xl overflow-hidden"
        >
          {/* Top Banner */}
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800 mb-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/20">
                <AlertOctagon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-100">Tool Parameter Interception Inspection</h3>
                <p className="text-xs text-slate-400 font-mono">Target Tool: {toolName}</p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Interception Badge */}
          <div className="mb-5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center justify-between gap-3 font-mono">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4" />
              <span className="font-bold uppercase tracking-wider text-[11px]">STATUS: {interceptionStatus}</span>
            </div>
            <span className="text-[11px] text-slate-400">High-risk argument modification flagged</span>
          </div>

          {/* Parameter Diffs Section */}
          <div className="space-y-4 mb-6">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
              <FileDiff className="w-4 h-4 text-blue-400" />
              Parameter Diff Preview (Requested vs Sanitized)
            </div>

            {diffEntries.length === 0 ? (
              <div className="bg-[#0F172A] p-4 rounded-xl border border-slate-800 text-xs font-mono text-slate-400">
                Full tool argument payload:
                <pre className="mt-2 text-slate-200">{JSON.stringify(toolParams, null, 2)}</pre>
              </div>
            ) : (
              diffEntries.map(([paramKey, diff]) => (
                <div key={paramKey} className="bg-[#0F172A] p-4 rounded-xl border border-slate-800 space-y-3 font-mono text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-blue-400 font-semibold">Parameter: '{paramKey}'</span>
                    <span className="px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[10px] font-bold">
                      {diff.risk}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                    <div className="bg-[#111827] p-3 rounded-lg border border-slate-800">
                      <span className="text-[10px] text-slate-400 uppercase font-semibold block mb-1">Original Requested Argument</span>
                      <span className="text-rose-400 break-all">{String(diff.original)}</span>
                    </div>

                    <div className="bg-[#111827] p-3 rounded-lg border border-slate-800">
                      <span className="text-[10px] text-slate-400 uppercase font-semibold block mb-1">Sanitized Safe Replacement</span>
                      <span className="text-emerald-400 break-all">{String(diff.sanitized)}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white bg-[#0F172A] hover:bg-slate-800 transition-colors border border-slate-800 cursor-pointer"
            >
              Cancel & Block Tool Execution
            </button>
            <button
              onClick={() => {
                if (onApproveOverride) onApproveOverride();
                onClose();
              }}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-all shadow-md shadow-blue-600/20 flex items-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              Approve Sanitized Execution
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
