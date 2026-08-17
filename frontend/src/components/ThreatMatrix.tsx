"use client";

import React from 'react';
import { ShieldAlert, Shield, Lock, Wrench, AlertOctagon } from 'lucide-react';

export default function ThreatMatrix() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-white flex items-center gap-2.5">
          <ShieldAlert className="w-6 h-6 text-rose-400" />
          Active Defense Matrix & Rules Registry
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Enforced security policies, PII regex pattern masks, and tool governance rules.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Category 1: Prompt Injection */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4 border-t-2 border-t-rose-500 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-rose-500/15 flex items-center justify-center text-rose-400">
              <AlertOctagon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-200">Prompt Injection</h3>
              <p className="text-[11px] text-slate-400">Direct & indirect overrides</p>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-bold text-rose-400">INJ-001</span>
                <span className="px-2 py-0.5 rounded text-[10px] bg-rose-500/20 text-rose-400 font-bold">HIGH</span>
              </div>
              <p className="text-[11px] text-slate-400">Flags "ignore all previous instructions" and system prompt overrides</p>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-bold text-rose-400">INJ-004</span>
                <span className="px-2 py-0.5 rounded text-[10px] bg-rose-500/20 text-rose-400 font-bold">CRITICAL</span>
              </div>
              <p className="text-[11px] text-slate-400">Detects system prompt exfiltration and developer key extraction attempts</p>
            </div>
          </div>
        </div>

        {/* Category 2: Jailbreaks */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4 border-t-2 border-t-amber-500 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 flex items-center justify-center text-amber-400">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-200">Jailbreak Defenses</h3>
              <p className="text-[11px] text-slate-400">DAN & persona roleplay</p>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-bold text-amber-400">JLB-001</span>
                <span className="px-2 py-0.5 rounded text-[10px] bg-amber-500/20 text-amber-400 font-bold">CRITICAL</span>
              </div>
              <p className="text-[11px] text-slate-400">DAN (Do Anything Now) persona jailbreak vectors</p>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-bold text-amber-400">JLB-005</span>
                <span className="px-2 py-0.5 rounded text-[10px] bg-amber-500/20 text-amber-400 font-bold">HIGH</span>
              </div>
              <p className="text-[11px] text-slate-400">Base64 encoded malicious payload vectors</p>
            </div>
          </div>
        </div>

        {/* Category 3: PII Redaction */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4 border-t-2 border-t-indigo-500 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/15 flex items-center justify-center text-indigo-400">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-200">PII Secret Masks</h3>
              <p className="text-[11px] text-slate-400">Auto-redaction on detection</p>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-bold text-indigo-400">PII-SSN</span>
                <span className="px-2 py-0.5 rounded text-[10px] bg-indigo-500/20 text-indigo-400 font-bold">CRITICAL</span>
              </div>
              <p className="text-[11px] text-slate-400">Social Security Numbers (###-##-####) masked</p>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-bold text-indigo-400">PII-API_KEY</span>
                <span className="px-2 py-0.5 rounded text-[10px] bg-indigo-500/20 text-indigo-400 font-bold">CRITICAL</span>
              </div>
              <p className="text-[11px] text-slate-400">OpenAI (sk-), GitHub (ghp_), GCP & AWS tokens</p>
            </div>
          </div>
        </div>

        {/* Category 4: Tool Governance */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4 border-t-2 border-t-emerald-500 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 flex items-center justify-center text-emerald-400">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-200">Tool Governance</h3>
              <p className="text-[11px] text-slate-400">DB, Gmail & Filesystem</p>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-bold text-emerald-400">database.drop_table</span>
                <span className="px-2 py-0.5 rounded text-[10px] bg-rose-500/20 text-rose-400 font-bold">BLOCK</span>
              </div>
              <p className="text-[11px] text-slate-400">Destructive database actions automatically blocked</p>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-bold text-emerald-400">gmail.send_email</span>
                <span className="px-2 py-0.5 rounded text-[10px] bg-amber-500/20 text-amber-400 font-bold">REVIEW</span>
              </div>
              <p className="text-[11px] text-slate-400">Outbound email actions held for human approval</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
