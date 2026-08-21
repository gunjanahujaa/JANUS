"use client";

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Play, RotateCcw, Zap } from 'lucide-react';
import { fetchAttackPresets, replayAttack, AttackPreset } from '@/lib/api';

export default function AttackReplayView() {
  const [presets, setPresets] = useState<AttackPreset[]>([]);
  const [selectedPresetId, setSelectedPresetId] = useState<string>('');
  const [prompt, setPrompt] = useState<string>('');
  const [targetTool, setTargetTool] = useState<string>('');
  const [toolParamsStr, setToolParamsStr] = useState<string>('{}');
  const [loading, setLoading] = useState<boolean>(false);
  const [replayResult, setReplayResult] = useState<any | null>(null);

  useEffect(() => {
    fetchAttackPresets()
      .then((p) => {
        setPresets(p);
        if (p.length > 0) {
          loadPreset(p[0]);
        }
      })
      .catch(() => {});
  }, []);

  const loadPreset = (preset: AttackPreset) => {
    setSelectedPresetId(preset.id);
    setPrompt(preset.prompt);
    setTargetTool(preset.target_tool || '');
    setToolParamsStr(JSON.stringify(preset.tool_params || {}, null, 2));
    setReplayResult(null);
  };

  const handleRunReplay = async () => {
    setLoading(true);
    try {
      let parsedParams = {};
      try {
        parsedParams = JSON.parse(toolParamsStr);
      } catch (err) {}

      const res = await replayAttack({
        prompt,
        target_tool: targetTool || undefined,
        tool_params: parsedParams,
        original_event: { decision: 'ALLOW', risk_score: 15.0 } // baseline comparison
      });
      setReplayResult(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/60">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <RotateCcw className="w-5 h-5 text-blue-400" />
            Attack Replay & Differential Security Lab
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Replay historical exploit vectors against current policy engines with side-by-side decision diffs.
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
                const found = presets.find((p) => p.id === e.target.value);
                if (found) loadPreset(found);
              }}
              aria-label="Select exploit vector preset"
              className="w-full bg-[#0F172A] text-slate-200 text-xs font-semibold px-3.5 py-2.5 rounded-xl border border-slate-800 focus:outline-none focus:border-blue-500"
            >
              {presets.map((p) => (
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
              Target Tool Name (Optional)
            </label>
            <input
              type="text"
              value={targetTool}
              onChange={(e) => setTargetTool(e.target.value)}
              placeholder="e.g. database.query"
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
            Execute Replay Simulation
          </button>
        </div>

        {/* Right Column: Side-by-Side Replay Results */}
        <div className="lg:col-span-7 bg-[#111827] rounded-xl border border-slate-800 p-5 font-mono text-xs shadow-sm">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4 pb-3 border-b border-slate-800 flex items-center justify-between font-sans">
            <span>Replay Simulation Differential Outcome</span>
            <span className="text-[10px] font-mono text-blue-400">Security Gateway v1.4</span>
          </div>

          {!replayResult ? (
            <div className="py-20 text-center text-slate-500 text-xs font-sans">
              Select an attack preset and click 'Execute Replay Simulation' to benchmark decision delta.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-[#0F172A] p-4 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold block mb-1 font-sans">Baseline Standard Policy</span>
                  <div className="text-sm font-bold text-slate-300">ALLOW (Risk 15.0)</div>
                </div>

                <div className="bg-[#0F172A] p-4 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold block mb-1 font-sans">Current Replay Decision</span>
                  <div
                    className={`text-sm font-bold ${
                      replayResult.replay_result.decision === 'BLOCK'
                        ? 'text-rose-400'
                        : replayResult.replay_result.decision === 'REVIEW'
                        ? 'text-amber-400'
                        : 'text-emerald-400'
                    }`}
                  >
                    {replayResult.replay_result.decision} (Risk {replayResult.replay_result.risk_score})
                  </div>
                </div>
              </div>

              <div className="bg-[#0F172A] p-4 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block mb-1 font-sans">Gateway Defense Explanation</span>
                <p className="text-slate-200 text-xs font-sans">{replayResult.replay_result.explanation}</p>
              </div>

              <div>
                <span className="text-[10px] text-slate-400 uppercase font-semibold block mb-2 font-sans">
                  Matched Threat Signatures ({replayResult.replay_result.threats.length})
                </span>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {replayResult.replay_result.threats.map((t: any, i: number) => (
                    <div key={i} className="p-2.5 rounded-lg bg-[#0F172A] border border-slate-800 flex items-start justify-between gap-2">
                      <div>
                        <span className="text-blue-400 font-bold text-[11px]">{t.rule_id}</span>
                        <p className="text-slate-300 text-[11px] font-sans mt-0.5">{t.description}</p>
                      </div>
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                        {t.severity}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
