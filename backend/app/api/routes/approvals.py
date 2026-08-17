from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.dependencies import get_db, get_current_user, get_current_user_optional, require_role
from app.models.approval import ApprovalDecisionRequest
from app.services.approval_service import ApprovalService

router = APIRouter(prefix="/approvals", tags=["Human Approvals Queue"])

@router.get("")
async def list_pending_approvals(
    db: AsyncSession = Depends(get_db),
    user = Depends(require_role(["admin"]))
):
    """List pending requests awaiting human review & approval (Admin access only)."""
    approvals = await ApprovalService.get_pending_approvals(db)

    def derive_risk_level(score: float) -> str:
        if score >= 85.0:
            return "CRITICAL"
        elif score >= 60.0:
            return "HIGH"
        elif score >= 30.0:
            return "MEDIUM"
        return "LOW"

    return [
        {
            "id": app.id,
            "request_id": app.request_id,
            "user_id": app.user_id,
            "prompt": app.prompt,
            "tool_name": app.tool_name,
            "tool_params": app.tool_params or {},
            "risk_score": app.risk_score,
            "risk_level": derive_risk_level(app.risk_score),
            "threat_reasons": app.threat_reasons or [],
            "threat_summary": app.threat_summary,
            "status": app.status,
            "created_at": app.created_at.isoformat() if app.created_at else None
        }
        for app in approvals
    ]

@router.get("/status/{approval_id}")
async def get_approval_status(
    approval_id: str,
    db: AsyncSession = Depends(get_db),
    user = Depends(get_current_user_optional)
):
    """Fetch status of a specific review request by ID (User/Admin access)."""
    app = await ApprovalService.get_approval_by_id(db, approval_id)
    if not app:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Approval request not found.")

    return {
        "approval_id": app.id,
        "status": app.status, # PENDING, APPROVED, REJECTED
        "prompt": app.prompt,
        "tool_name": app.tool_name,
        "created_at": app.created_at.isoformat() if app.created_at else None,
        "reviewed_at": app.reviewed_at.isoformat() if app.reviewed_at else None,
        "reviewed_by": app.reviewed_by,
        "rejection_reason": app.rejection_reason
    }

@router.get("/user/history")
async def get_user_approvals_history(
    db: AsyncSession = Depends(get_db),
    user = Depends(get_current_user)
):
    """Fetch all review requests for the currently authenticated user."""
    approvals = await ApprovalService.get_user_approvals(db, user.email)
    return [
        {
            "approval_id": app.id,
            "status": app.status,
            "prompt": app.prompt,
            "tool_name": app.tool_name,
            "created_at": app.created_at.isoformat() if app.created_at else None,
            "reviewed_at": app.reviewed_at.isoformat() if app.reviewed_at else None,
            "rejection_reason": app.rejection_reason
        }
        for app in approvals
    ]

@router.post("/decision")
async def process_approval_decision(
    req: ApprovalDecisionRequest,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_role(["admin"]))
):
    """Approve or reject a request held in human review queue (Admin access only)."""
    req.reviewer_id = user.email
    return await ApprovalService.process_decision(db, req)

@router.post("/{approval_id}/decide")
async def process_approval_decision_path(
    approval_id: str,
    payload: dict,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_role(["admin"]))
):
    """Approve or reject a request using path param (Admin access only)."""
    decision = payload.get("decision", "REJECTED").upper()
    reason = payload.get("reason") or payload.get("reviewer_note") or ""
    req = ApprovalDecisionRequest(
        approval_id=approval_id,
        decision=decision,
        reviewer_id=user.email,
        reason=reason
    )
    return await ApprovalService.process_decision(db, req)
