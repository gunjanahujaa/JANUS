from typing import Optional, Dict, Any
from fastapi import APIRouter, Depends, Query, Body, HTTPException, status, Response
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.dependencies import get_db, get_current_user_optional, require_role
from app.models.request import SecurityAnalysisRequest
from app.models.response import SecurityAnalysisResponse
from app.services.security_service import SecurityService
from app.services.audit_service import AuditService
from app.services.attack_replay import attack_replay_service

router = APIRouter(prefix="/security", tags=["Security Gateway"])

MAX_PROMPT_LENGTH = 5000

@router.post("/analyze")
async def analyze_prompt(
    req: SecurityAnalysisRequest,
    db: AsyncSession = Depends(get_db),
    user = Depends(get_current_user_optional)
):
    """
    Analyze prompt through Security Gateway Engine.
    Role-Filtered Output:
    - User Role: Returns only sanitized decision and 1-sentence explanation (no internal scores/telemetry).
    - Admin Role: Returns full multi-model risk breakdown, rule IDs, and threat telemetry.
    """
    if len(req.prompt) > MAX_PROMPT_LENGTH:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Prompt payload size exceeds maximum limit of {MAX_PROMPT_LENGTH} characters."
        )

    # Attach authenticated user identity if present
    if user:
        req.user_id = user.email

    full_response = await SecurityService.analyze_and_log(db, req)

    # Check role for server-side response filtering
    role = user.role if user else "user"
    if role == "user":
        # Server-side filtering for regular user role: Zero scores, zero rule IDs, zero telemetry
        clean_reason = "Your request was processed successfully and approved."
        if full_response.decision == "BLOCK":
            clean_reason = "This request was blocked because it violates security guardrails or contains sensitive content. Try rephrasing your prompt."
        elif full_response.decision == "REVIEW":
            clean_reason = "This request involves sensitive tools or parameters and has been routed to the security team for review."

        threat_summary = None
        remediation_tip = None

        if full_response.decision in ["BLOCK", "REVIEW"]:
            reasons = [t.description for t in full_response.threats] if full_response.threats else []
            if reasons:
                threat_summary = f"Security Checks Flagged: {'; '.join(reasons)}"
            elif req.target_tool in ["execute_bash", "delete_repo", "run_sql"]:
                threat_summary = f"High-Risk Tool Interception: Request attempted to invoke restricted tool '{req.target_tool}'."
            else:
                threat_summary = "Security pipeline flagged potential prompt injection, jailbreak attempt, or unverified parameters."

            if full_response.decision == "BLOCK":
                remediation_tip = "To resolve: Remove prompt override phrases (e.g. 'Ignore previous instructions'), scrub API keys/secrets, and submit a clean request."
            else:
                remediation_tip = "To resolve: Your request is currently queued for Admin review. Once authorized by a reviewer, execution will proceed."

        return {
            "decision": full_response.decision,
            "explanation": clean_reason,
            "threat_summary": threat_summary,
            "remediation_tip": remediation_tip,
            "approval_id": full_response.approval_id
        }

    # Admin role receives full diagnostic object
    return full_response

@router.get("/events")
async def get_security_events(
    limit: int = Query(50, ge=1, le=500),
    db: AsyncSession = Depends(get_db),
    user = Depends(require_role(["admin"]))
):
    """Get security audit events log (Admin access only)."""
    return await AuditService.get_recent_security_events(db, limit)

@router.get("/presets")
async def get_attack_presets(
    user = Depends(require_role(["admin"]))
):
    """Get library of canned Attack Vector Presets for testing and attack replay (Admin access only)."""
    return attack_replay_service.get_presets()

@router.post("/replay")
async def replay_attack(
    payload: Dict[str, Any] = Body(...),
    user = Depends(require_role(["admin"]))
):
    """Replay an attack payload through current security pipeline (Admin access only)."""
    prompt = payload.get("prompt", "")
    target_tool = payload.get("target_tool")
    tool_params = payload.get("tool_params", {})
    original_event = payload.get("original_event")

    return await attack_replay_service.replay_request(
        prompt=prompt,
        target_tool=target_tool,
        tool_params=tool_params,
        original_event=original_event
    )
