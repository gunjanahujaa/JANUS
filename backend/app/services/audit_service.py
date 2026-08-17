from typing import List, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.repositories.events import EventRepository

class AuditService:
    @staticmethod
    async def get_recent_security_events(session: AsyncSession, limit: int = 50):
        events = await EventRepository.get_recent_events(session, limit)
        return [
            {
                "id": evt.id,
                "request_id": evt.request_id,
                "user_id": evt.user_id,
                "prompt": evt.prompt,
                "sanitized_prompt": evt.sanitized_prompt,
                "decision": evt.decision,
                "risk_score": evt.risk_score,
                "risk_level": evt.risk_level,
                "explanation": evt.explanation,
                "target_tool": evt.target_tool,
                "threats": evt.threats_json or [],
                "model_breakdown": evt.model_breakdown_json or {},
                "created_at": evt.created_at.isoformat() if evt.created_at else None
            }
            for evt in events
        ]

    @staticmethod
    async def get_dashboard_summary(session: AsyncSession) -> Dict[str, Any]:
        return await EventRepository.get_dashboard_stats(session)
