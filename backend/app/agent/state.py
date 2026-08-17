from typing import TypedDict, List, Dict, Any, Optional

class AgentState(TypedDict):
    user_id: str
    prompt: str
    plan: List[str]
    current_step: int
    tool_to_execute: Optional[str]
    tool_params: Optional[Dict[str, Any]]
    security_decision: Optional[str]  # ALLOW, REVIEW, BLOCK
    risk_score: float
    approval_status: Optional[str]   # PENDING, APPROVED, REJECTED
    approval_id: Optional[str]
    tool_results: Dict[str, Any]
    final_response: str
    error: Optional[str]
