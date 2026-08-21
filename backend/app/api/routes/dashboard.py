from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.dependencies import get_db, get_current_user_optional, require_role
from app.services.audit_service import AuditService
from app.security.risk.posture_scorer import posture_scorer

router = APIRouter(tags=["Dashboard Telemetry Analytics"])

@router.get("/dashboard/stats")
async def get_dashboard_stats(
    db: AsyncSession = Depends(get_db),
    user = Depends(get_current_user_optional)
):
    """Fetch gateway security telemetry summary."""
    return await AuditService.get_dashboard_summary(db)

@router.get("/telemetry/summary")
async def get_telemetry_summary(
    db: AsyncSession = Depends(get_db),
    user = Depends(require_role(["admin"]))
):
    """Fetch gateway security telemetry summary (Admin access only)."""
    return await AuditService.get_dashboard_summary(db)

@router.get("/dashboard/security-score")
async def get_security_posture_score(
    db: AsyncSession = Depends(get_db),
    user = Depends(get_current_user_optional)
):
    """Fetch overall Agent Security Posture Score, letter grade, and recommendations."""
    stats = await AuditService.get_dashboard_summary(db)
    events = await AuditService.get_recent_security_events(db, limit=50)
    return posture_scorer.calculate_posture_score(events=events, stats=stats)
