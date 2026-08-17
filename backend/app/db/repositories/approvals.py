from typing import List, Optional, Dict, Any
from datetime import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from app.db.models import ApprovalModel
from app.models.response import SecurityAnalysisResponse

class ApprovalRepository:
    """Approval queue management repository."""

    @staticmethod
    async def create_approval(
        session: AsyncSession,
        resp: SecurityAnalysisResponse,
        user_id: str,
        prompt: str,
        tool_name: str = None,
        tool_params: Dict[str, Any] = None
    ) -> ApprovalModel:
        approval = ApprovalModel(
            id=resp.approval_id,
            request_id=resp.request_id,
            user_id=user_id,
            prompt=prompt,
            tool_name=tool_name,
            tool_params=tool_params or {},
            risk_score=resp.risk_score,
            threat_reasons=[t.description for t in resp.threats],
            threat_summary=resp.threat_summary,
            status="PENDING"
        )
        session.add(approval)
        await session.commit()
        await session.refresh(approval)
        return approval

    @staticmethod
    async def get_pending_approvals(session: AsyncSession) -> List[ApprovalModel]:
        stmt = (
            select(ApprovalModel)
            .where(ApprovalModel.status == "PENDING")
            .order_by(desc(ApprovalModel.created_at))
            .limit(50)
        )
        res = await session.execute(stmt)
        return list(res.scalars().all())

    @staticmethod
    async def get_approval_by_id(session: AsyncSession, approval_id: str) -> Optional[ApprovalModel]:
        stmt = select(ApprovalModel).where(ApprovalModel.id == approval_id)
        res = await session.execute(stmt)
        return res.scalars().first()

    @staticmethod
    async def get_user_approvals(session: AsyncSession, user_id: str) -> List[ApprovalModel]:
        stmt = (
            select(ApprovalModel)
            .where(ApprovalModel.user_id == user_id)
            .order_by(desc(ApprovalModel.created_at))
            .limit(20)
        )
        res = await session.execute(stmt)
        return list(res.scalars().all())

    @staticmethod
    async def update_status(
        session: AsyncSession,
        approval_id: str,
        status: str,
        reviewer_id: str,
        rejection_reason: Optional[str] = None
    ) -> Optional[ApprovalModel]:
        stmt = select(ApprovalModel).where(ApprovalModel.id == approval_id)
        res = await session.execute(stmt)
        approval = res.scalars().first()
        if approval:
            approval.status = status
            approval.reviewed_by = reviewer_id
            approval.reviewed_at = datetime.utcnow()
            approval.rejection_reason = rejection_reason
            await session.commit()
            await session.refresh(approval)
        return approval

