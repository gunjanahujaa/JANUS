"use client";

import React from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Award, AlertCircle, Zap } from 'lucide-react';
import { SecurityPostureScore } from '@/lib/api';

interface Props {
  scoreData: SecurityPostureScore;
}

export default function SecurityScoreCard({ scoreData }: Props) {
  const overall_score = typeof scoreData?.overall_score === 'number' && !isNaN(scoreData.overall_score) ? scoreData.overall_score : 0;
  const grade = scoreData?.grade || 'N/A';
  const risk_rating = scoreData?.risk_rating || 'UNKNOWN';
  const sub_scores = scoreData?.sub_scores || {
    threat_defense_rate: 0,
    exfiltration_prevention: 0,
    hitl_strictness: 0,
    anomaly_posture: 0,
    system_prompt_integrity: 0,
  };
  const recommendations = Array.isArray(scoreData?.recommendations) ? scoreData.recommendations : [];

  const getGradeColor = (g: string) => {
    switch (g) {
      case 'A+':
      case 'A':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
      case 'B':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/30';
      case 'C':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
      default:
        return 'bg-rose-500/10 text-rose-400 border-rose-500/30';
    }
  };

  return (
    <div className="rounded-xl bg-[#111827] border border-slate-800 p-6 shadow-sm">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 border-b border-slate-800 pb-5 mb-5">
        <div className="flex items-center gap-4">
          <div className="relative flex items-center justify-center w-20 h-20 rounded-xl bg-[#0F172A] border border-slate-800">
            <svg className="w-16 h-16 transform -rotate-90">
              <circle
                cx="32"
                cy="32"
                r="26"
                stroke="currentColor"
                strokeWidth="5"
                className="text-slate-800"
                fill="transparent"
              />
              <motion.circle
                cx="32"
                cy="32"
                r="26"
                stroke="currentColor"
                strokeWidth="5"
                className="text-blue-500"
                fill="transparent"
                strokeDasharray={163}
                initial={{ strokeDashoffset: 163 }}
                animate={{ strokeDashoffset: 163 - (163 * Math.min(Math.max(overall_score, 0), 100)) / 100 }}
                transition={{ duration: 1.2, ease: 'easeOut' }}
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="text-lg font-bold text-slate-100">{overall_score}</span>
              <span className="text-[9px] font-semibold text-slate-400 uppercase">Score</span>
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-1">
              <h2 className="text-base font-bold text-slate-100 tracking-tight">Agent Security Posture</h2>
              <span className={`px-2.5 py-0.5 rounded-md text-xs font-bold border ${getGradeColor(grade)}`}>
                GRADE {grade}
              </span>
            </div>
            <p className="text-xs text-slate-400 max-w-md">
              Gateway security health calculated dynamically across 5 threat defense dimensions.
            </p>
            <div className="mt-2 flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 text-[11px] font-semibold border border-emerald-500/20">
                <ShieldCheck className="w-3.5 h-3.5" />
                POSTURE: {risk_rating}
              </span>
              <span className="text-[11px] text-slate-500 font-mono">
                Updated in real-time
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-sm flex items-center gap-2 cursor-pointer">
            <Zap className="w-3.5 h-3.5" />
            Optimize Security Rules
          </button>
        </div>
      </div>

      {/* 5 Sub-Score Progress Bars */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-5">
        {[
          { label: 'Threat Defense', score: sub_scores.threat_defense_rate ?? 0, color: 'bg-emerald-500' },
          { label: 'Exfiltration Prevention', score: sub_scores.exfiltration_prevention ?? 0, color: 'bg-blue-500' },
          { label: 'HITL Strictness', score: sub_scores.hitl_strictness ?? 0, color: 'bg-indigo-500' },
          { label: 'Anomaly Posture', score: sub_scores.anomaly_posture ?? 0, color: 'bg-amber-500' },
          { label: 'System Integrity', score: sub_scores.system_prompt_integrity ?? 0, color: 'bg-teal-500' },
        ].map((item, idx) => (
          <div key={idx} className="bg-[#0F172A] p-3 rounded-lg border border-slate-800">
            <div className="flex justify-between items-center text-xs mb-1.5 font-medium text-slate-300">
              <span className="truncate text-[11px]">{item.label}</span>
              <span className="font-mono text-slate-200">{item.score}%</span>
            </div>
            <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
              <motion.div
                className={`h-full ${item.color}`}
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(Math.max(item.score, 0), 100)}%` }}
                transition={{ duration: 0.8, delay: idx * 0.08 }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Recommendations */}
      <div>
        <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-2">
          <Award className="w-4 h-4 text-blue-400" />
          Actionable Posture Recommendations ({recommendations.length})
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {recommendations.map((rec) => (
            <div
              key={rec.id}
              className="flex items-start gap-3 p-3 rounded-lg bg-[#0F172A] border border-slate-800 hover:border-slate-700 transition-colors"
            >
              <div className={`p-1.5 rounded text-xs ${rec.priority === 'HIGH' ? 'bg-rose-500/10 text-rose-400' : 'bg-amber-500/10 text-amber-400'}`}>
                <AlertCircle className="w-3.5 h-3.5" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-xs text-slate-100">{rec.title}</span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-slate-900 text-slate-400 border border-slate-800">
                    {rec.category}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">{rec.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
