"use client";

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Play, RotateCcw, Shield, Terminal, ArrowRight, CheckCircle2, AlertTriangle, XCircle, Zap } from 'lucide-react';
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
    <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-6 shadow-xl backdrop-blur-xl">
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center border border-indigo-500/20">
            <RotateCcw className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white tracking-tight">Attack Replay Security Testing Lab</h2>
            <p className="text-xs text-slate-400">Replay exploit vectors against current policy engines with side-by-side diffs.</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Preset Selector & Input Panel */}
        <div className="lg:col-span-5 space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
              Select Exploit Vector Preset
            </label>
            <select
              value={selectedPresetId}
              onChange={(e) => {
                const found = presets.find((p) => p.id === e.target.value);
                if (found) loadPreset(found);
              }}
              aria-label="Select exploit vector preset"
              className="w-full bg-slate-950 text-slate-200 text-xs font-bold px-3.5 py-2.5 rounded-xl border border-slate-800 focus:outline-none focus:border-indigo-500"
            >
              {presets.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.category}] {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
              Attack Prompt Payload
            </label>
            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full bg-slate-950 text-slate-200 text-xs font-mono p-3 rounded-xl border border-slate-800 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
              Target Tool Name (Optional)
            </label>
            <input
              type="text"
              value={targetTool}
              onChange={(e) => setTargetTool(e.target.value)}
              placeholder="e.g. database.query"
              className="w-full bg-slate-950 text-slate-200 text-xs font-mono p-2.5 rounded-xl border border-slate-800 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
              Tool Parameter Arguments (JSON)
            </label>
            <textarea
              rows={3}
              value={toolParamsStr}
              onChange={(e) => setToolParamsStr(e.target.value)}
              className="w-full bg-slate-950 text-slate-200 text-xs font-mono p-2.5 rounded-xl border border-slate-800 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <button
            onClick={handleRunReplay}
            disabled={loading}
            className="w-full py-3 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 transition-all shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading ? <Zap className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-current" />}
            Execute Replay Simulation
          </button>
        </div>

        {/* Right Column: Side-by-Side Replay Results */}
        <div className="lg:col-span-7 bg-slate-950/70 rounded-2xl border border-slate-800 p-5 font-mono text-xs">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 pb-3 border-b border-slate-800 flex items-center justify-between">
            <span>Replay Simulation Differential Outcome</span>
            <span className="text-[10px] text-indigo-400">Security Gateway v1.0</span>
          </div>

          {!replayResult ? (
            <div className="py-20 text-center text-slate-500 text-xs">
              Select an attack preset and click 'Execute Replay Simulation' to benchmark decision delta.
            </div>
          ) : (
            <div className="space-y-4">
              {/* Decision Badge Card */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">Baseline Standard Policy</span>
                  <div className="text-sm font-bold text-slate-300">ALLOW (Risk 15.0)</div>
                </div>

                <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">Current Replay Decision</span>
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

              {/* Explanation */}
              <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Gateway Defense Explanation</span>
                <p className="text-slate-200 text-xs font-sans">{replayResult.replay_result.explanation}</p>
              </div>

              {/* Matched Threats */}
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold block mb-2">
                  Matched Threat Signatures ({replayResult.replay_result.threats.length})
                </span>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {replayResult.replay_result.threats.map((t: any, i: number) => (
                    <div key={i} className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-start justify-between gap-2">
                      <div>
                        <span className="text-indigo-400 font-bold text-[11px]">{t.rule_id}</span>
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
