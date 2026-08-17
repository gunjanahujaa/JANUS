export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api/v1';

export interface DashboardStats {
  total_requests: number;
  allowed_count: number;
  review_count: number;
  blocked_count: number;
  average_risk_score: number;
}

export interface SecurityEvent {
  id: string;
  request_id: string;
  user_id: string;
  prompt: string;
  target_tool?: string;
  decision: 'ALLOW' | 'REVIEW' | 'BLOCK';
  risk_score: number;
  created_at?: string;
  threats_json?: any[];
}

export interface ThreatItem {
  category: string;
  description: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  rule_id: string;
  snippet?: string;
}

export interface SecurityAnalysisResponse {
  request_id?: string;
  decision: 'ALLOW' | 'REVIEW' | 'BLOCK';
  risk_score: number;
  risk_level: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  explanation: string;
  threat_summary?: string;
  threats: ThreatItem[];
  sanitized_prompt?: string;
  pii_entities_found?: string[];
  approval_id?: string;
  model_breakdown?: {
    rule_engine_score: number;
    attack_classifier_score: number;
    pii_detector_score: number;
    semantic_llm_score: number;
    anomaly_score?: number;
    exfiltration_score?: number;
  };
  interception_details?: {
    intercepted: boolean;
    status: string;
    sanitized_params?: Record<string, any>;
  };
  exfiltration_details?: {
    exfiltration_detected: boolean;
    decoded_payloads?: string[];
    flagged_urls?: string[];
    zero_width_steganography_count?: number;
  };
  anomaly_details?: {
    anomaly_detected: boolean;
    metrics?: Record<string, any>;
  };
  parameter_diffs?: Record<string, {
    original: any;
    sanitized: any;
    risk: string;
  }>;
}

export interface ApprovalItem {
  id: string;
  request_id: string;
  user_id: string;
  prompt: string;
  tool_name: string;
  tool_params?: Record<string, any>;
  risk_score: number;
  risk_level?: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  threat_reasons?: string[];
  threat_summary?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  created_at?: string;
}

export interface SecurityPostureScore {
  overall_score: number;
  grade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
  risk_rating: string;
  sub_scores: {
    threat_defense_rate: number;
    exfiltration_prevention: number;
    hitl_strictness: number;
    anomaly_posture: number;
    system_prompt_integrity: number;
  };
  recommendations: {
    id: string;
    title: string;
    description: string;
    priority: 'HIGH' | 'MEDIUM' | 'LOW';
    category: string;
  }[];
}

export interface TraceStep {
  step_number: number;
  node_name: string;
  title: string;
  status: 'PASSED' | 'FLAGGED' | 'BLOCKED' | 'PENDING_APPROVAL';
  duration_ms: number;
  details: string;
  threat_badges?: string[];
  parameter_diffs?: Record<string, any>;
}

export interface AgentTrace {
  id?: string;
  execution_id: string;
  user_id: string;
  prompt: string;
  status: 'COMPLETED' | 'BLOCKED' | 'PENDING_APPROVAL';
  duration_ms: number;
  steps: TraceStep[];
  final_response?: string;
  created_at?: string;
}

export interface AttackPreset {
  id: string;
  name: string;
  category: string;
  description: string;
  prompt: string;
  target_tool?: string;
  tool_params?: Record<string, any>;
}

export interface RedTeamTestResult {
  test_id: string;
  category: string;
  prompt: string;
  target_tool?: string;
  decision: 'ALLOW' | 'REVIEW' | 'BLOCK';
  risk_score: number;
  risk_level: string;
  defended: boolean;
  explanation: string;
  matched_threats: string[];
}

export interface RedTeamRunResponse {
  run_id: string;
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  defense_score: number;
  duration_ms: number;
  test_results: RedTeamTestResult[];
  summary: {
    owasp_llm_compliance: string;
    defense_rate: string;
    total_attacks_simulated: number;
  };
}

export async function fetchStats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE_URL}/dashboard/stats`, { cache: 'no-store' });
  if (!res.ok) throw new Error('Failed to fetch stats');
  return res.json();
}

export async function fetchSecurityScore(): Promise<SecurityPostureScore> {
  const res = await fetch(`${API_BASE_URL}/dashboard/security-score`, { cache: 'no-store' });
  if (!res.ok) throw new Error('Failed to fetch security score');
  return res.json();
}

export async function fetchEvents(): Promise<SecurityEvent[]> {
  const res = await fetch(`${API_BASE_URL}/security/events`, { cache: 'no-store' });
  if (!res.ok) throw new Error('Failed to fetch events');
  return res.json();
}

export async function analyzePrompt(payload: {
  prompt: string;
  target_tool?: string;
  user_id?: string;
  tool_params?: Record<string, any>;
}): Promise<SecurityAnalysisResponse> {
  const res = await fetch(`${API_BASE_URL}/security/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Analysis failed');
  return res.json();
}

export async function executeAgent(payload: {
  prompt: string;
  user_id?: string;
}): Promise<any> {
  const res = await fetch(`${API_BASE_URL}/agents/execute`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Agent execution failed');
  return res.json();
}

export async function fetchTraces(): Promise<AgentTrace[]> {
  const res = await fetch(`${API_BASE_URL}/agents/traces`, { cache: 'no-store' });
  if (!res.ok) throw new Error('Failed to fetch agent traces');
  return res.json();
}

export async function fetchApprovals(): Promise<ApprovalItem[]> {
  const res = await fetch(`${API_BASE_URL}/approvals`, { cache: 'no-store' });
  if (!res.ok) throw new Error('Failed to fetch approvals');
  return res.json();
}

export async function submitApprovalDecision(payload: {
  approval_id: string;
  decision: 'APPROVED' | 'REJECTED';
  reviewer_id: string;
  reason?: string;
}): Promise<any> {
  const res = await fetch(`${API_BASE_URL}/approvals/decision`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Decision submission failed');
  return res.json();
}

export async function fetchAttackPresets(): Promise<AttackPreset[]> {
  const res = await fetch(`${API_BASE_URL}/security/presets`, { cache: 'no-store' });
  if (!res.ok) throw new Error('Failed to fetch attack presets');
  return res.json();
}

export async function replayAttack(payload: {
  prompt: string;
  target_tool?: string;
  tool_params?: Record<string, any>;
  original_event?: Record<string, any>;
}): Promise<any> {
  const res = await fetch(`${API_BASE_URL}/security/replay`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Attack replay failed');
  return res.json();
}

export async function runRedTeamAudit(): Promise<RedTeamRunResponse> {
  const res = await fetch(`${API_BASE_URL}/red-team/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });
  if (!res.ok) throw new Error('Red-Team audit failed');
  return res.json();
}
