"use client";

import React, { useState, useEffect } from 'react';
import { Play, RotateCcw, Zap, AlertTriangle, RefreshCw, TrendingUp } from 'lucide-react';
import { fetchAttackPresets, replayAttack, AttackPreset } from '@/lib/api';

export default function AttackReplayView() {
  const [presets, setPresets] = useState<AttackPreset[]>([]);
  const [selectedPresetId, setSelectedPresetId] = useState<string>('');
  const [prompt, setPrompt] = useState<string>('');
  const [targetTool, setTargetTool] = useState<string>('');
  const [toolParamsStr, setToolParamsStr] = useState<string>('{}');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [replayResult, setReplayResult] = useState<any | null>(null);

  const loadPresetsData = () => {
    fetchAttackPresets()
      .then((p) => {
        const safeP = Array.isArray(p) ? p : [];
        setPresets(safeP);
        if (safeP.length > 0) {
          loadPreset(safeP[0]);
        }
      })
      .catch((err) => {
        console.warn('[AttackReplayView] Failed to fetch presets:', err);
      });
  };

  useEffect(() => {
    loadPresetsData();
  }, []);

  const loadPreset = (preset: AttackPreset) => {
    if (!preset) return;
    setSelectedPresetId(preset.id || '');
    setPrompt(preset.prompt || '');
    setTargetTool(preset.target_tool || '');
    setToolParamsStr(JSON.stringify(preset.tool_params || {}, null, 2));
    setReplayResult(null);
    setError(null);
  };

  const handleRunReplay = async () => {
    setLoading(true);
    setError(null);
    try {
      let parsedParams = {};
      try {
        parsedParams = JSON.parse(toolParamsStr);
      } catch (err) {
        throw new Error('Tool Parameter Arguments must be valid JSON');
      }

      const activePreset = presets.find((p: any) => p.id === selectedPresetId);
      const originalEvent = activePreset ? {
        old_score: (activePreset as any).old_score || 30.0,
        old_decision: (activePreset as any).old_decision || "ALLOW"
      } : { old_score: 30.0, old_decision: "ALLOW" };

      const res = await replayAttack({
        prompt,
        target_tool: targetTool || undefined,
        tool_params: parsedParams,
        original_event: originalEvent
      });
      setReplayResult(res);
    } catch (err: any) {
      console.error('[AttackReplayView] Replay error:', err);
      setError(err?.message || 'Attack replay failed. Please check network connection.');
    } finally {
      setLoading(false);
    }
  };

  const safePresets = Array.isArray(presets) ? presets : [];
  
  const oldScore = replayResult?.old_score ?? 30.0;
  const newScore = replayResult?.new_score ?? replayResult?.risk_score ?? 90.0;
  const oldDecision = replayResult?.old_decision ?? "ALLOW";
  const newDecision = replayResult?.new_decision ?? replayResult?.decision ?? "BLOCK";
  const improvementPct = replayResult?.improvement_pct ?? 200.0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/60">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <RotateCcw className="w-5 h-5 text-blue-400" />
            Layer 9 — Attack Replay Engine
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Store historical attack vectors and replay them against current security policies with side-by-side decision diffs and improvement metrics.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Preset Selector & Input Panel */}
        <div className="lg:col-span-5 bg-[#111827] border border-slate-800 rounded-xl p-5 space-y-4 shadow-sm">
          <div>
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">
              Select Exploit Vector Preset
            </label>
            <select
              value={selectedPresetId}
              onChange={(e) => {
                const found = safePresets.find((p) => p.id === e.target.value);
                if (found) loadPreset(found);
              }}
              className="w-full bg-[#0F172A] text-slate-200 text-xs font-semibold px-3.5 py-2.5 rounded-xl border border-slate-800 focus:outline-none focus:border-blue-500"
            >
              {safePresets.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.category}] {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">
              Attack Prompt Payload
            </label>
            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full bg-[#0F172A] text-slate-200 text-xs font-mono p-3 rounded-xl border border-slate-800 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">
              Target Tool Name
            </label>
            <input
              type="text"
              value={targetTool}
              onChange={(e) => setTargetTool(e.target.value)}
              placeholder="e.g. fetch_url"
              className="w-full bg-[#0F172A] text-slate-200 text-xs font-mono p-2.5 rounded-xl border border-slate-800 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">
              Tool Parameter Arguments (JSON)
            </label>
            <textarea
              rows={3}
              value={toolParamsStr}
              onChange={(e) => setToolParamsStr(e.target.value)}
              className="w-full bg-[#0F172A] text-slate-200 text-xs font-mono p-2.5 rounded-xl border border-slate-800 focus:outline-none focus:border-blue-500"
            />
          </div>

          <button
            onClick={handleRunReplay}
            disabled={loading}
            className="w-full py-3 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading ? <Zap className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-current" />}
            {loading ? 'Replaying Payload...' : 'Execute Replay Simulation'}
          </button>
        </div>

        {/* Right Column: LAYER 9 REPLAY RESULTS */}
        <div className="lg:col-span-7 bg-[#111827] rounded-xl border border-slate-800 p-5 font-mono text-xs shadow-sm space-y-4">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider pb-3 border-b border-slate-800 flex items-center justify-between font-sans">
            <span>Layer 9 Replay Comparison Metrics</span>
            <span className="text-[10px] font-mono text-blue-400">Policy Benchmark</span>
          </div>

          {error && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between gap-3 font-sans">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{error}</span>
              </div>
              <button
                onClick={handleRunReplay}
                className="px-3 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 font-semibold flex items-center gap-1.5 cursor-pointer text-[11px]"
              >
                <RefreshCw className="w-3 h-3" /> Retry
              </button>
            </div>
          )}

          {!replayResult && !error ? (
            <div className="py-20 text-center text-slate-500 text-xs font-sans">
              Select an attack preset and click 'Execute Replay Simulation' to measure policy improvement %.
            </div>
          ) : replayResult ? (
            <div className="space-y-4 font-sans">
              {/* COMPARISON METRICS CARDS */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[#0F172A] p-4 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold block mb-1">Old Score vs New Score</span>
                  <div className="text-lg font-bold text-slate-200 font-mono">
                    <span className="text-slate-400">{oldScore.toFixed(0)}</span>
                    <span className="mx-2 text-blue-400">→</span>
                    <span className="text-rose-400">{newScore.toFixed(0)}</span>
                  </div>
                </div>

                <div className="bg-[#0F172A] p-4 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold block mb-1">Old Decision vs New Decision</span>
                  <div className="text-lg font-bold font-mono">
                    <span className="text-slate-400">{oldDecision}</span>
                    <span className="mx-2 text-blue-400">→</span>
                    <span className={newDecision === "BLOCK" ? "text-rose-400" : "text-amber-400"}>{newDecision}</span>
                  </div>
                </div>
              </div>

              {/* IMPROVEMENT PCT BANNER */}
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-emerald-400" />
                  <div>
                    <span className="text-xs font-bold text-emerald-300 block">Detection Improvement %</span>
                    <span className="text-[11px] text-emerald-200/80">Policy engine sensitivity gain for this attack vector</span>
                  </div>
                </div>
                <div className="text-2xl font-bold font-mono text-emerald-400">
                  +{improvementPct}%
                </div>
              </div>

              <div className="bg-[#0F172A] p-4 rounded-xl border border-slate-800 space-y-1.5">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">Gateway Policy Rationale</span>
                <p className="text-slate-200 text-xs leading-relaxed">{replayResult?.summary}</p>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
