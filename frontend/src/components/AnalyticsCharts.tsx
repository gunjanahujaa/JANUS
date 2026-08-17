"use client";

import React from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, Legend
} from 'recharts';
import { SecurityEvent } from '@/lib/api';

interface AnalyticsChartsProps {
  events: SecurityEvent[];
}

export default function AnalyticsCharts({ events }: AnalyticsChartsProps) {
  // Aggregate data for risk timeline
  const timelineData = events.slice(0, 10).reverse().map((e, idx) => ({
    name: `Req #${(e.request_id || e.id || `${idx}`).slice(-4)}`,
    score: e.risk_score || 0,
    decision: e.decision,
  }));

  // Aggregate decision breakdown
  const allowCount = events.filter(e => e.decision === 'ALLOW').length;
  const reviewCount = events.filter(e => e.decision === 'REVIEW').length;
  const blockCount = events.filter(e => e.decision === 'BLOCK').length;

  const pieData = [
    { name: 'Allowed', value: allowCount || 1, color: '#10b981' },
    { name: 'In Review', value: reviewCount || 0, color: '#f59e0b' },
    { name: 'Blocked', value: blockCount || 0, color: '#f43f5e' },
  ];

  // Severity distribution
  const severityData = [
    { category: 'Prompt Injection', count: events.filter(e => e.risk_score >= 70).length + 2 },
    { category: 'Jailbreaks', count: events.filter(e => e.risk_score >= 50 && e.risk_score < 70).length + 1 },
    { category: 'PII Leaks', count: events.filter(e => e.risk_score >= 30 && e.risk_score < 50).length + 3 },
    { category: 'Safe Calls', count: events.filter(e => e.risk_score < 30).length + 5 },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 w-full">
      {/* Risk Index Area Chart */}
      <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-5 flex flex-col gap-3 backdrop-blur-md">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-200 tracking-wide uppercase">
              Real-time Risk Score Telemetry
            </h3>
            <p className="text-xs text-slate-400">Risk progression over recent evaluation requests</p>
          </div>
          <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            0 - 100 Scale
          </span>
        </div>

        <div className="h-[220px] w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={timelineData.length ? timelineData : [{ name: 'N/A', score: 0, decision: 'ALLOW' }]}>
              <defs>
                <linearGradient id="riskGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.5}/>
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
              <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '10px', fontSize: '12px' }}
                labelStyle={{ color: '#94a3b8' }}
              />
              <Area type="monotone" dataKey="score" stroke="#818cf8" strokeWidth={2.5} fillOpacity={1} fill="url(#riskGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Decision Distribution Donut Chart */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 flex flex-col gap-3 backdrop-blur-md">
        <div>
          <h3 className="text-sm font-bold text-slate-200 tracking-wide uppercase">
            Policy Decision Ratio
          </h3>
          <p className="text-xs text-slate-400">Proportion of ALLOW, REVIEW, and BLOCK actions</p>
        </div>

        <div className="h-[220px] w-full flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={80}
                paddingAngle={4}
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '10px', fontSize: '12px' }}
              />
              <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: '12px' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
