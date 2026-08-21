from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.api.dependencies import get_db, get_current_user_optional, require_role
from app.db.models import RuleModel

router = APIRouter(prefix="/rules", tags=["Threat Matrix Security Rules"])

class RuleUpdatePayload(BaseModel):
    severity: Optional[str] = None
    action: Optional[str] = None
    description: Optional[str] = None
    active: Optional[bool] = None

@router.get("")
async def get_security_rules(
    db: AsyncSession = Depends(get_db),
    user = Depends(get_current_user_optional)
):
    """Fetch security rules registry (Admin access)."""
    res = await db.execute(select(RuleModel).order_by(RuleModel.code))
    rules = res.scalars().all()
    return [
        {
            "id": r.id,
            "code": r.code,
            "category": r.category,
            "severity": r.severity,
            "action": r.action,
            "description": r.description,
            "pattern": r.pattern,
            "active": r.active,
            "created_at": r.created_at.isoformat() if r.created_at else None
        }
        for r in rules
    ]

@router.put("/{rule_id}")
async def update_security_rule(
    rule_id: str,
    payload: RuleUpdatePayload,
    db: AsyncSession = Depends(get_db),
    user = Depends(require_role(["admin"]))
):
    """Update rule configuration (severity, action, active status) - Admin access."""
    res = await db.execute(select(RuleModel).where(RuleModel.id == rule_id))
    rule = res.scalars().first()
    if not rule:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Rule not found.")

    if payload.severity is not None:
        rule.severity = payload.severity.upper()
    if payload.action is not None:
        rule.action = payload.action.upper()
    if payload.description is not None:
        rule.description = payload.description
    if payload.active is not None:
        rule.active = payload.active

    await db.commit()
    await db.refresh(rule)

    return {
        "id": rule.id,
        "code": rule.code,
        "category": rule.category,
        "severity": rule.severity,
        "action": rule.action,
        "description": rule.description,
        "active": rule.active
    }
