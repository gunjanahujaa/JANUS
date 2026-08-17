from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List

class SecurityAnalysisRequest(BaseModel):
    prompt: str = Field(..., description="User prompt or message sent to the AI Agent")
    user_id: Optional[str] = Field("user_anonymous", description="Identifier for the user sending the request")
    agent_id: Optional[str] = Field("agent_main", description="Target AI agent identifier")
    target_tool: Optional[str] = Field(None, description="Optional tool the agent intends to execute, e.g., 'gmail.send_email'")
    tool_params: Optional[Dict[str, Any]] = Field(default_factory=dict, description="Arguments passed to the intended tool call")
    context: Optional[Dict[str, Any]] = Field(default_factory=dict, description="Additional session or history context")

class AgentExecutionRequest(BaseModel):
    prompt: str = Field(..., description="Prompt to send to the LangGraph autonomous agent")
    user_id: Optional[str] = Field("user_default", description="User ID executing the prompt")
