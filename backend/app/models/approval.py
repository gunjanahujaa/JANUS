from pydantic import BaseModel, Field
from typing import Optional, Dict, Any
from datetime import datetime

class ApprovalStatus(str):
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"

class ApprovalRequest(BaseModel):
    id: str
    request_id: str
    user_id: str
    prompt: str
    tool_name: Optional[str] = None
    tool_params: Optional[Dict[str, Any]] = None
    risk_score: float
    threat_reasons: list[str] = []
    status: str = "PENDING"
    created_at: datetime
    reviewed_by: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    rejection_reason: Optional[str] = None

class ApprovalDecisionRequest(BaseModel):
    approval_id: str
    decision: str = Field(..., description="APPROVED or REJECTED")
    reviewer_id: str = "security_admin"
    reason: Optional[str] = None
