from pydantic import BaseModel, Field
from typing import Dict, Any, Optional

class ToolCallRequest(BaseModel):
    tool_name: str = Field(..., description="Tool name, e.g., 'gmail.send_email'")
    parameters: Dict[str, Any] = Field(default_factory=dict, description="Tool parameters")
    agent_id: Optional[str] = "agent_default"

class ToolCallPolicy(BaseModel):
    tool_name: str
    risk_level: str  # LOW, MEDIUM, HIGH, CRITICAL
    requires_approval: bool
    allowed_roles: list[str] = ["admin", "user"]
    description: str
