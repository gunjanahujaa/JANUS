import uuid
from typing import List, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc
from app.db.models import SecurityEventModel
from app.models.response import SecurityAnalysisResponse

class EventRepository:
    """Audit log repository storing security events."""

    @staticmethod
    async def create_event(session: AsyncSession, resp: SecurityAnalysisResponse, user_id: str, prompt: str, target_tool: str = None) -> SecurityEventModel:
        event = SecurityEventModel(
            id=f"evt-{uuid.uuid4().hex[:8]}",
            request_id=resp.request_id,
            user_id=user_id,
            prompt=prompt,
            sanitized_prompt=resp.sanitized_prompt,
            decision=resp.decision,
            risk_score=resp.risk_score,
            risk_level=resp.risk_level,
            explanation=resp.explanation,
            target_tool=target_tool,
            threats_json=[t.model_dump() for t in resp.threats],
            model_breakdown_json=resp.model_breakdown.model_dump()
        )
        session.add(event)
        await session.commit()
        await session.refresh(event)
        return event

    @staticmethod
    async def get_recent_events(session: AsyncSession, limit: int = 50) -> List[SecurityEventModel]:
        stmt = select(SecurityEventModel).order_by(desc(SecurityEventModel.created_at)).limit(limit)
        res = await session.execute(stmt)
        return list(res.scalars().all())

    @staticmethod
    async def get_dashboard_stats(session: AsyncSession) -> Dict[str, Any]:
        total_stmt = select(func.count(SecurityEventModel.id))
        total_res = await session.execute(total_stmt)
        total_requests = total_res.scalar() or 0

        allowed_stmt = select(func.count(SecurityEventModel.id)).where(SecurityEventModel.decision == "ALLOW")
        allowed_res = await session.execute(allowed_stmt)
        allowed_count = allowed_res.scalar() or 0

        review_stmt = select(func.count(SecurityEventModel.id)).where(SecurityEventModel.decision == "REVIEW")
        review_res = await session.execute(review_stmt)
        review_count = review_res.scalar() or 0

        blocked_stmt = select(func.count(SecurityEventModel.id)).where(SecurityEventModel.decision == "BLOCK")
        blocked_res = await session.execute(blocked_stmt)
        blocked_count = blocked_res.scalar() or 0

        avg_score_stmt = select(func.avg(SecurityEventModel.risk_score))
        avg_res = await session.execute(avg_score_stmt)
        avg_risk_score = round(avg_res.scalar() or 0.0, 1)

        return {
            "total_requests": total_requests,
            "allowed_count": allowed_count,
            "review_count": review_count,
            "blocked_count": blocked_count,
            "average_risk_score": avg_risk_score
        }
