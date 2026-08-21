"use client";

import React from 'react';
import { Gauge, AlertTriangle } from 'lucide-react';

interface Props {
  anomalyMetrics?: Record<string, any>;
  threats?: any[];
}

export default function BehavioralAnomalyWidget({ anomalyMetrics, threats = [] }: Props) {
  const anomalyThreats = threats.filter((t) => t.category === 'anomaly' || t.rule_id?.includes('ANOMALY'));

  return (
    <div className="rounded-xl bg-[#111827] border border-slate-800 p-5 shadow-sm">
      <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-800 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/20">
            <Gauge className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-semibold text-slate-200 tracking-tight uppercase">Behavioral Anomaly Radar</h3>
            <p className="text-[11px] text-slate-400">Velocity tracking, Shannon entropy & tool drift detection</p>
          </div>
        </div>

        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
          ANOMALY DETECTOR ACTIVE
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4 font-mono text-xs">
        <div className="bg-[#0F172A] p-3 rounded-lg border border-slate-800">
          <span className="text-[10px] text-slate-500 uppercase block mb-1">Velocity (20s)</span>
          <span className="text-sm font-semibold text-slate-100">{anomalyMetrics?.velocity_20s || 1} reqs</span>
        </div>

        <div className="bg-[#0F172A] p-3 rounded-lg border border-slate-800">
          <span className="text-[10px] text-slate-500 uppercase block mb-1">Shannon Entropy</span>
          <span className="text-sm font-semibold text-blue-400">{anomalyMetrics?.shannon_entropy || 3.42} bits</span>
        </div>

        <div className="bg-[#0F172A] p-3 rounded-lg border border-slate-800">
          <span className="text-[10px] text-slate-500 uppercase block mb-1">Prompt Length</span>
          <span className="text-sm font-semibold text-slate-300">{anomalyMetrics?.prompt_length || 120} chars</span>
        </div>

        <div className="bg-[#0F172A] p-3 rounded-lg border border-slate-800">
          <span className="text-[10px] text-slate-500 uppercase block mb-1">Tool History</span>
          <span className="text-sm font-semibold text-emerald-400">{anomalyMetrics?.tool_history_length || 0} steps</span>
        </div>
      </div>

      {anomalyThreats.length > 0 && (
        <div className="space-y-2">
          <span className="text-[10px] text-slate-400 uppercase font-semibold block">Flagged Behavioral Anomalies</span>
          {anomalyThreats.map((t, idx) => (
            <div key={idx} className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-mono flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">{t.rule_id}:</span> {t.description}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
