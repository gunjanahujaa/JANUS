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
    All roles receive real risk scores, decision, and category breakdowns.
    Admin Role additionally receives internal rule IDs and full threat telemetry.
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
        # User role: returns real scores + decision but strips internal rule IDs from threats
        clean_reason = full_response.explanation or "Your request was processed successfully and approved."
        if full_response.decision == "BLOCK":
            clean_reason = full_response.explanation or "This request was blocked because it violates security guardrails."
        elif full_response.decision == "REVIEW":
            clean_reason = full_response.explanation or "This request has been routed to the security team for review."

        # Return all scores, but strip internal rule_id from threats
        sanitized_threats = []
        for t in (full_response.threats or []):
            sanitized_threats.append({
                "category": str(t.category),
                "description": t.description,
                "severity": t.severity,
                "snippet": t.snippet,
                "confidence": t.confidence
            })

        return {
            "decision": full_response.decision,
            "risk_score": full_response.risk_score,
            "risk_level": full_response.risk_level,
            "explanation": clean_reason,
            "threat_summary": full_response.threat_summary,
            "approval_id": full_response.approval_id,
            "threats": sanitized_threats,
            "model_breakdown": full_response.model_breakdown.dict() if full_response.model_breakdown else {},
            "context_extraction": full_response.context_extraction or {},
            "classification": full_response.classification,
            "reasoning": full_response.reasoning,
            "interception_details": full_response.interception_details,
            "exfiltration_details": full_response.exfiltration_details,
            "anomaly_details": full_response.anomaly_details,
            "parameter_diffs": full_response.parameter_diffs,
            "sanitized_prompt": full_response.sanitized_prompt,
            "pii_entities_found": full_response.pii_entities_found,
        }

    # Admin role receives full diagnostic object
    return full_response

@router.get("/events")
async def get_security_events(
    limit: int = Query(50, ge=1, le=500),
    db: AsyncSession = Depends(get_db),
    user = Depends(get_current_user_optional)
):
    """Get security audit events log."""
    return await AuditService.get_recent_security_events(db, limit)

@router.get("/presets")
async def get_attack_presets(
    user = Depends(get_current_user_optional)
):
    """Get library of canned Attack Vector Presets for testing and attack replay."""
    return attack_replay_service.get_presets()

@router.post("/replay")
async def replay_attack(
    payload: Dict[str, Any] = Body(...),
    user = Depends(get_current_user_optional)
):
    """Replay an attack payload through current security pipeline."""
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
