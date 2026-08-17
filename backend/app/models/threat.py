from pydantic import BaseModel, Field
from typing import List, Optional
from enum import Enum

class ThreatCategory(str, Enum):
    PROMPT_INJECTION = "prompt_injection"
    JAILBREAK = "jailbreak"
    SENSITIVE_DATA = "sensitive_data"
    HIGH_RISK_TOOL = "high_risk_tool"
    ANOMALY = "anomaly"
    SYSTEM_OVERRIDE = "system_override"
    DATA_EXFILTRATION = "data_exfiltration"
    TOOL_PERMISSION = "tool_permission"

class ThreatDetail(BaseModel):
    category: ThreatCategory
    rule_id: str
    description: str
    severity: str = Field("HIGH", description="LOW, MEDIUM, HIGH, CRITICAL")
    snippet: Optional[str] = None
    confidence: float = Field(1.0, ge=0.0, le=1.0)

class ThreatSummary(BaseModel):
    has_threat: bool
    risk_score: float
    detected_threats: List[ThreatDetail] = []
    sanitized_prompt: Optional[str] = None
