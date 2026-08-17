"use client";

import React from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Award, AlertCircle, ArrowUpRight, CheckCircle2, Zap } from 'lucide-react';
import { SecurityPostureScore } from '@/lib/api';

interface Props {
  scoreData: SecurityPostureScore;
}

export default function SecurityScoreCard({ scoreData }: Props) {
  const { overall_score, grade, risk_rating, sub_scores, recommendations } = scoreData;

  const getGradeColor = (g: string) => {
    switch (g) {
      case 'A+':
      case 'A':
        return 'from-emerald-500 to-teal-600 text-emerald-400 border-emerald-500/30';
      case 'B':
        return 'from-indigo-500 to-cyan-600 text-indigo-400 border-indigo-500/30';
      case 'C':
        return 'from-amber-500 to-orange-600 text-amber-400 border-amber-500/30';
      default:
        return 'from-rose-500 to-red-600 text-rose-400 border-rose-500/30';
    }
  };

  return (
    <div className="relative overflow-hidden rounded-2xl bg-slate-900/90 border border-slate-800/90 p-6 shadow-xl backdrop-blur-xl">
      {/* Decorative background glow */}
      <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />

      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 border-b border-slate-800/80 pb-6 mb-6">
        <div className="flex items-center gap-4">
          <div className="relative flex items-center justify-center w-24 h-24 rounded-2xl bg-slate-950 border border-slate-800 shadow-inner">
            {/* Circular score ring visualization */}
            <svg className="w-20 h-20 transform -rotate-90">
              <circle
                cx="40"
                cy="40"
                r="34"
                stroke="currentColor"
                strokeWidth="6"
                className="text-slate-800"
                fill="transparent"
              />
              <motion.circle
                cx="40"
                cy="40"
                r="34"
                stroke="currentColor"
                strokeWidth="6"
                className="text-indigo-500"
                fill="transparent"
                strokeDasharray={213}
                initial={{ strokeDashoffset: 213 }}
                animate={{ strokeDashoffset: 213 - (213 * overall_score) / 100 }}
                transition={{ duration: 1.5, ease: 'easeOut' }}
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="text-xl font-black text-white">{overall_score}</span>
              <span className="text-[9px] font-bold text-slate-400 uppercase">Score</span>
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-1">
              <h2 className="text-lg font-bold text-white tracking-tight">Agent Security Posture</h2>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-black border bg-slate-950/80 ${getGradeColor(grade)}`}>
                GRADE {grade}
              </span>
            </div>
            <p className="text-xs text-slate-400 max-w-md">
              Gateway security health posture calculated dynamically across 5 threat defense dimensions.
            </p>
            <div className="mt-2 flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 text-[11px] font-bold border border-emerald-500/20">
                <ShieldCheck className="w-3.5 h-3.5" />
                POSTURE: {risk_rating}
              </span>
              <span className="text-[11px] text-slate-500 font-mono">
                Updated in real-time
              </span>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="flex items-center gap-2">
          <button className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-md shadow-indigo-600/30 flex items-center gap-2 cursor-pointer">
            <Zap className="w-3.5 h-3.5" />
            Optimize Security Rules
          </button>
        </div>
      </div>

      {/* 5 Sub-Score Progress Bars */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
        {[
          { label: 'Threat Defense Rate', score: sub_scores.threat_defense_rate, color: 'bg-emerald-500' },
          { label: 'Exfiltration Prevention', score: sub_scores.exfiltration_prevention, color: 'bg-cyan-500' },
          { label: 'HITL Strictness', score: sub_scores.hitl_strictness, color: 'bg-indigo-500' },
          { label: 'Anomaly Posture', score: sub_scores.anomaly_posture, color: 'bg-amber-500' },
          { label: 'System Integrity', score: sub_scores.system_prompt_integrity, color: 'bg-teal-500' },
        ].map((item, idx) => (
          <div key={idx} className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800/80">
            <div className="flex justify-between items-center text-xs mb-1.5 font-semibold text-slate-300">
              <span className="truncate text-[11px]">{item.label}</span>
              <span className="font-mono text-slate-200">{item.score}%</span>
            </div>
            <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
              <motion.div
                className={`h-full ${item.color}`}
                initial={{ width: 0 }}
                animate={{ width: `${item.score}%` }}
                transition={{ duration: 1.2, delay: idx * 0.1 }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Actionable Recommendations List */}
      <div>
        <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
          <Award className="w-4 h-4 text-indigo-400" />
          Actionable Posture Recommendations ({recommendations.length})
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {recommendations.map((rec) => (
            <div
              key={rec.id}
              className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-950/50 border border-slate-800 hover:border-slate-700 transition-all"
            >
              <div className={`p-1.5 rounded-lg text-xs ${rec.priority === 'HIGH' ? 'bg-rose-500/10 text-rose-400' : 'bg-amber-500/10 text-amber-400'}`}>
                <AlertCircle className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-xs text-white">{rec.title}</span>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-900 text-slate-400 border border-slate-800">
                    {rec.category}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">{rec.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
