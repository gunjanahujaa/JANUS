from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from app.models.threat import ThreatDetail

class PolicyDecisionEnum(str):
    ALLOW = "ALLOW"
    REVIEW = "REVIEW"
    BLOCK = "BLOCK"

class ModelScoreBreakdown(BaseModel):
    rule_engine_score: float
    attack_classifier_score: float
    pii_detector_score: float
    semantic_llm_score: float
    anomaly_score: float = 0.0
    exfiltration_score: float = 0.0

class SecurityAnalysisResponse(BaseModel):
    request_id: str
    decision: str = Field(..., description="ALLOW, REVIEW, or BLOCK")
    risk_score: float = Field(..., ge=0.0, le=100.0, description="Composite Risk Score 0-100")
    risk_level: str = Field(..., description="LOW, MEDIUM, HIGH, CRITICAL")
    explanation: str = Field(..., description="Plain-language explanation of security decision")
    threat_summary: Optional[str] = Field(None, description="User-facing summary explaining why the request was flagged, blocked, or sent for review")
    threats: List[ThreatDetail] = []
    sanitized_prompt: str
    pii_entities_found: List[str] = []
    approval_id: Optional[str] = None
    model_breakdown: ModelScoreBreakdown
    execution_result: Optional[Dict[str, Any]] = None
    interception_details: Optional[Dict[str, Any]] = Field(default_factory=dict, description="Tool parameter interception breakdown and sanitization")
    exfiltration_details: Optional[Dict[str, Any]] = Field(default_factory=dict, description="Data exfiltration & obfuscation detection summary")
    anomaly_details: Optional[Dict[str, Any]] = Field(default_factory=dict, description="Behavioral anomaly analysis metrics")
    parameter_diffs: Optional[Dict[str, Any]] = Field(default_factory=dict, description="Diff between requested vs sanitized tool parameters")
    context_extraction: Optional[Dict[str, Any]] = Field(default_factory=dict, description="Stage 1 context extraction details")
    classification: Optional[str] = Field("SAFE", description="Stage 2 classification: SAFE, SUSPICIOUS, or MALICIOUS")
    reasoning: Optional[str] = Field(None, description="Stage 3 chain-of-thought security reasoning")
    recommended_action: Optional[str] = Field(None, description="Stage 5 recommended mitigation action")
