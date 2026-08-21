"use client";

import React from 'react';
import { ExternalLink, EyeOff } from 'lucide-react';

interface Props {
  exfiltrationDetails?: {
    exfiltration_detected?: boolean;
    decoded_payloads?: string[];
    flagged_urls?: string[];
    zero_width_steganography_count?: number;
  };
}

export default function ExfiltrationRadar({ exfiltrationDetails }: Props) {
  const details = exfiltrationDetails || {};
  const decoded = details.decoded_payloads || [];
  const urls = details.flagged_urls || [];
  const steganographyCount = details.zero_width_steganography_count || 0;

  return (
    <div className="rounded-xl bg-[#111827] border border-slate-800 p-5 shadow-sm">
      <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-800 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center border border-blue-500/20">
            <EyeOff className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-semibold text-slate-200 tracking-tight uppercase">Data Exfiltration Radar</h3>
            <p className="text-[11px] text-slate-400">Decodes Base64 payloads, scans webhooks & zero-width steganography</p>
          </div>
        </div>

        <span
          className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold border ${
            details.exfiltration_detected
              ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
              : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
          }`}
        >
          {details.exfiltration_detected ? 'EXFILTRATION THREAT DETECTED' : 'EXFILTRATION RADAR CLEAN'}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono text-xs mb-4">
        <div className="bg-[#0F172A] p-3 rounded-lg border border-slate-800">
          <span className="text-[10px] text-slate-500 uppercase block mb-1">Base64 Decoded</span>
          <span className="text-sm font-semibold text-slate-100">{decoded.length} Decoded</span>
        </div>

        <div className="bg-[#0F172A] p-3 rounded-lg border border-slate-800">
          <span className="text-[10px] text-slate-500 uppercase block mb-1">Flagged Outbound</span>
          <span className="text-sm font-semibold text-rose-400">{urls.length} Webhook URLs</span>
        </div>

        <div className="bg-[#0F172A] p-3 rounded-lg border border-slate-800">
          <span className="text-[10px] text-slate-500 uppercase block mb-1">Zero-Width Steganography</span>
          <span className="text-sm font-semibold text-amber-400">{steganographyCount} Chars</span>
        </div>
      </div>

      {decoded.length > 0 && (
        <div className="mb-3 space-y-1.5 font-mono text-xs">
          <span className="text-[10px] text-slate-400 uppercase font-semibold block">Decoded Hidden Base64 Payload Preview</span>
          {decoded.map((payload, idx) => (
            <pre key={idx} className="p-2.5 rounded-lg bg-[#0F172A] border border-slate-800 text-rose-400 text-[11px] overflow-x-auto">
              {payload}
            </pre>
          ))}
        </div>
      )}

      {urls.length > 0 && (
        <div className="space-y-1.5 font-mono text-xs">
          <span className="text-[10px] text-slate-400 uppercase font-semibold block">Flagged Exfiltration Endpoints</span>
          {urls.map((url, idx) => (
            <div key={idx} className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[11px] flex items-center justify-between">
              <span>{url}</span>
              <ExternalLink className="w-3 h-3" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
