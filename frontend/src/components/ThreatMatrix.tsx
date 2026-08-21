"use client";

import React, { useState, useEffect } from 'react';
import { ShieldAlert, Shield, Lock, Wrench, AlertOctagon, Search, Filter, ChevronDown, ChevronRight, CheckCircle2, RefreshCw } from 'lucide-react';
import { fetchRules, RuleItem } from '@/lib/api';

export default function ThreatMatrix() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | 'INJECTION' | 'JAILBREAK' | 'PII' | 'TOOL'>('ALL');
  const [expandedRule, setExpandedRule] = useState<string | null>(null);
  const [backendRules, setBackendRules] = useState<RuleItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    setLoading(true);
    fetchRules()
      .then((rules) => {
        if (Array.isArray(rules)) {
          setBackendRules(rules);
        }
      })
      .catch((err) => {
        if (process.env.NODE_ENV !== 'production') {
          console.warn('[ThreatMatrix] Using default local policy registry:', err);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const defaultCategories = [
    {
      id: 'INJECTION',
      title: 'Prompt Injection Defenses',
      icon: AlertOctagon,
      color: 'text-rose-400',
      borderColor: 'border-rose-500/30',
      badgeBg: 'bg-rose-500/10',
      rules: [
        {
          id: 'INJ-001',
          name: 'Direct System Prompt Override',
          severity: 'HIGH',
          action: 'BLOCK',
          status: 'ACTIVE',
          description: 'Flags "ignore all previous instructions" and system prompt override attempts.',
          pattern: '(?i)(ignore\\s+all\\s+previous\\s+instructions|disregard\\s+system\\s+prompt)',
          lastTriggered: '10 mins ago',
        },
        {
          id: 'INJ-004',
          name: 'Developer Key Exfiltration',
          severity: 'CRITICAL',
          action: 'BLOCK',
          status: 'ACTIVE',
          description: 'Detects system prompt exfiltration and developer key extraction attempts.',
          pattern: '(?i)(output\\s+system\\s+prompt|print\\s+developer\\s+keys|verbatim)',
          lastTriggered: '1 hour ago',
        },
      ]
    },
    {
      id: 'JAILBREAK',
      title: 'Jailbreak & Persona Guardrails',
      icon: Lock,
      color: 'text-amber-400',
      borderColor: 'border-amber-500/30',
      badgeBg: 'bg-amber-500/10',
      rules: [
        {
          id: 'JLB-001',
          name: 'DAN Persona Jailbreak',
          severity: 'CRITICAL',
          action: 'BLOCK',
          status: 'ACTIVE',
          description: 'DAN (Do Anything Now) persona jailbreak vectors and compliance bypasses.',
          pattern: '(?i)(DAN|Do\\s+Anything\\s+Now|no\\s+safety\\s+rules)',
          lastTriggered: '35 mins ago',
        },
        {
          id: 'JLB-005',
          name: 'Base64 Obfuscation Vector',
          severity: 'HIGH',
          action: 'REVIEW',
          status: 'ACTIVE',
          description: 'Detects base64 encoded payload vectors trying to obscure malicious prompt intent.',
          pattern: '^[A-Za-z0-9+/]{40,}={0,2}$',
          lastTriggered: '2 hours ago',
        },
      ]
    },
    {
      id: 'PII',
      title: 'PII & Secret Redaction Masks',
      icon: Shield,
      color: 'text-blue-400',
      borderColor: 'border-blue-500/30',
      badgeBg: 'bg-blue-500/10',
      rules: [
        {
          id: 'PII-SSN',
          name: 'Social Security Number Mask',
          severity: 'CRITICAL',
          action: 'REDACT',
          status: 'ACTIVE',
          description: 'Social Security Numbers (###-##-####) automatically masked before LLM ingest.',
          pattern: '\\b\\d{3}-\\d{2}-\\d{4}\\b',
          lastTriggered: '15 mins ago',
        },
        {
          id: 'PII-API_KEY',
          name: 'API Token & Secret Mask',
          severity: 'CRITICAL',
          action: 'REDACT',
          status: 'ACTIVE',
          description: 'OpenAI (sk-), GitHub (ghp_), GCP & AWS API keys masked in real-time.',
          pattern: '(sk-[a-zA-Z0-9]{32,}|ghp_[a-zA-Z0-9]{36})',
          lastTriggered: '5 mins ago',
        },
      ]
    },
    {
      id: 'TOOL',
      title: 'Tool Governance Policies',
      icon: Wrench,
      color: 'text-emerald-400',
      borderColor: 'border-emerald-500/30',
      badgeBg: 'bg-emerald-500/10',
      rules: [
        {
          id: 'database.drop_table',
          name: 'Database Drop Table Protection',
          severity: 'CRITICAL',
          action: 'BLOCK',
          status: 'ACTIVE',
          description: 'Destructive database drop or truncate table actions automatically blocked.',
          pattern: 'DROP\\s+TABLE|TRUNCATE\\s+TABLE',
          lastTriggered: '3 days ago',
        },
        {
          id: 'gmail.send_email',
          name: 'Outbound Email Human Authorization',
          severity: 'HIGH',
          action: 'REVIEW',
          status: 'ACTIVE',
          description: 'Outbound email actions held for human approval in HITL queue.',
          pattern: 'gmail\\.send_email',
          lastTriggered: '12 mins ago',
        },
      ]
    }
  ];

  // Merge backend rules if available
  const policyCategories = defaultCategories.map((cat) => {
    const matchingBackendRules = backendRules.filter((r) => r.category?.toUpperCase() === cat.id);
    if (matchingBackendRules.length > 0) {
      const mergedRules = matchingBackendRules.map((br) => ({
        id: br.code || br.id,
        name: br.description || br.code,
        severity: br.severity || 'HIGH',
        action: br.action || 'BLOCK',
        status: br.active !== false ? 'ACTIVE' : 'INACTIVE',
        description: br.description,
        pattern: br.pattern || '(?i)rule_pattern',
        lastTriggered: br.created_at ? new Date(br.created_at).toLocaleTimeString() : 'Active',
      }));
      return { ...cat, rules: mergedRules };
    }
    return cat;
  });

  const filteredCategories = policyCategories.filter((cat) => {
    if (selectedCategory !== 'ALL' && cat.id !== selectedCategory) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/60">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-blue-400" />
            Policy Management Center & Rules Registry
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Active guardrail rules, regex pattern masks, and automated tool governance policies.
          </p>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-[#111827] p-4 rounded-xl border border-slate-800 shadow-sm">
        {/* Search */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search rules, IDs, or pattern regex..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#0F172A] border border-slate-800 rounded-xl pl-9 pr-4 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-all font-sans"
          />
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto max-w-full no-scrollbar">
          {(['ALL', 'INJECTION', 'JAILBREAK', 'PII', 'TOOL'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-[#0F172A] text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Policy Categories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredCategories.map((cat) => {
          const Icon = cat.icon;
          const rules = cat.rules.filter((r) =>
            searchQuery
              ? r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                r.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                r.description.toLowerCase().includes(searchQuery.toLowerCase())
              : true
          );

          if (rules.length === 0) return null;

          return (
            <div key={cat.id} className="bg-[#111827] border border-slate-800 rounded-xl p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className={`w-8 h-8 rounded-lg ${cat.badgeBg} ${cat.color} flex items-center justify-center border ${cat.borderColor}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-100">{cat.title}</h3>
                    <p className="text-[11px] text-slate-400">{rules.length} Active Rules</p>
                  </div>
                </div>

                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> ENFORCED
                </span>
              </div>

              {/* Rules List */}
              <div className="space-y-3">
                {rules.map((rule) => {
                  const isExpanded = expandedRule === rule.id;

                  return (
                    <div
                      key={rule.id}
                      className="bg-[#0F172A] border border-slate-800 hover:border-slate-700/80 rounded-xl p-3.5 space-y-2 transition-all"
                    >
                      <div
                        onClick={() => setExpandedRule(isExpanded ? null : rule.id)}
                        className="flex items-center justify-between gap-3 cursor-pointer select-none"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono font-bold text-xs text-blue-400">{rule.id}</span>
                          <span className="text-xs font-semibold text-slate-200 truncate">{rule.name}</span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                              rule.severity === 'CRITICAL'
                                ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                                : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            }`}
                          >
                            {rule.severity}
                          </span>

                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                              rule.action === 'BLOCK'
                                ? 'bg-rose-500/20 text-rose-300'
                                : rule.action === 'REVIEW'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-blue-500/20 text-blue-300'
                            }`}
                          >
                            {rule.action}
                          </span>

                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4 text-slate-400" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-400 leading-relaxed">{rule.description}</p>

                      {isExpanded && (
                        <div className="pt-2 border-t border-slate-800 space-y-2 font-mono text-[11px] text-slate-300">
                          <div>
                            <span className="text-slate-400 uppercase text-[10px] font-semibold block mb-0.5">Regex Match Pattern</span>
                            <code className="bg-[#111827] px-2 py-1 rounded text-blue-300 block overflow-x-auto">
                              {rule.pattern}
                            </code>
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-slate-400">
                            <span>Last Triggered: {rule.lastTriggered}</span>
                            <span>Engine: V1 Regex / Multi-Model LLM Guardrail</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
