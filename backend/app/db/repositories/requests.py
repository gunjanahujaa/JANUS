from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from app.db.models import SecurityEventModel

class RequestRepository:
    """Query audit history requests by user or ID."""

    @staticmethod
    async def get_by_id(session: AsyncSession, request_id: str) -> Optional[SecurityEventModel]:
        stmt = select(SecurityEventModel).where(SecurityEventModel.request_id == request_id)
        res = await session.execute(stmt)
        return res.scalars().first()

    @staticmethod
    async def get_by_user(session: AsyncSession, user_id: str, limit: int = 20) -> List[SecurityEventModel]:
        stmt = select(SecurityEventModel).where(SecurityEventModel.user_id == user_id).order_by(desc(SecurityEventModel.created_at)).limit(limit)
        res = await session.execute(stmt)
        return list(res.scalars().all())
