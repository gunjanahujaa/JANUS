"use client";

import React from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { SecurityEvent } from '@/lib/api';

interface AnalyticsChartsProps {
  events: SecurityEvent[];
}

export default function AnalyticsCharts({ events }: AnalyticsChartsProps) {
  const safeEvents = Array.isArray(events) ? events : [];

  // Aggregate data for risk timeline
  const timelineData = safeEvents.slice(0, 10).reverse().map((e, idx) => ({
    name: `Req #${(e?.request_id || e?.id || `${idx}`).slice(-4)}`,
    score: typeof e?.risk_score === 'number' && !isNaN(e.risk_score) ? e.risk_score : 0,
    decision: e?.decision || 'ALLOW',
  }));

  // Aggregate decision breakdown
  const allowCount = safeEvents.filter(e => e?.decision === 'ALLOW').length;
  const reviewCount = safeEvents.filter(e => e?.decision === 'REVIEW').length;
  const blockCount = safeEvents.filter(e => e?.decision === 'BLOCK').length;

  const pieData = [
    { name: 'Allowed', value: allowCount || 1, color: '#22C55E' },
    { name: 'In Review', value: reviewCount || 0, color: '#F59E0B' },
    { name: 'Blocked', value: blockCount || 0, color: '#EF4444' },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 w-full">
      {/* Risk Index Area Chart */}
      <div className="lg:col-span-2 bg-[#111827] border border-slate-800 rounded-xl p-5 flex flex-col gap-3 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
              Real-time Risk Score Telemetry
            </h3>
            <p className="text-[11px] text-slate-400">Risk progression over recent evaluation requests</p>
          </div>
          <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/20">
            0 - 100 Scale
          </span>
        </div>

        <div className="h-[200px] w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={timelineData.length ? timelineData : [{ name: 'N/A', score: 0, decision: 'ALLOW' }]}>
              <defs>
                <linearGradient id="riskGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
              <XAxis dataKey="name" stroke="#64748B" fontSize={11} />
              <YAxis stroke="#64748B" fontSize={11} domain={[0, 100]} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }}
                labelStyle={{ color: '#94A3B8' }}
              />
              <Area type="monotone" dataKey="score" stroke="#3B82F6" strokeWidth={2} fillOpacity={1} fill="url(#riskGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Decision Distribution Donut Chart */}
      <div className="bg-[#111827] border border-slate-800 rounded-xl p-5 flex flex-col gap-3 shadow-sm">
        <div>
          <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
            Policy Decision Ratio
          </h3>
          <p className="text-[11px] text-slate-400">Proportion of ALLOW, REVIEW, and BLOCK actions</p>
        </div>

        <div className="h-[200px] w-full flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={75}
                paddingAngle={4}
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }}
              />
              <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: '11px', color: '#94A3B8' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
