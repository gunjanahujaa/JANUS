import uuid
from typing import Dict, Any, List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.db.models import AgentTraceModel

class AgentTraceService:
    """
    Agent Activity Trace & Timeline Service (Feature 2).
    Records and retrieves step-by-step trace graph history for LangGraph agent execution.
    """

    @classmethod
    async def create_trace(
        cls,
        db: AsyncSession,
        execution_id: str,
        user_id: str,
        prompt: str,
        status: str,
        duration_ms: float,
        steps: List[Dict[str, Any]],
        final_response: str = ""
    ) -> AgentTraceModel:
        trace_id = f"trace-{uuid.uuid4().hex[:8]}"
        trace = AgentTraceModel(
            id=trace_id,
            execution_id=execution_id,
            user_id=user_id,
            prompt=prompt,
            status=status,
            duration_ms=duration_ms,
            steps_json=steps,
            final_response=final_response
        )
        db.add(trace)
        await db.commit()
        await db.refresh(trace)
        return trace

    @classmethod
    async def get_recent_traces(cls, db: AsyncSession, limit: int = 20) -> List[Dict[str, Any]]:
        result = await db.execute(
            select(AgentTraceModel).order_by(AgentTraceModel.created_at.desc()).limit(limit)
        )
        traces = result.scalars().all()
        return [
            {
                "id": t.id,
                "execution_id": t.execution_id,
                "user_id": t.user_id,
                "prompt": t.prompt,
                "status": t.status,
                "duration_ms": t.duration_ms,
                "steps": t.steps_json,
                "final_response": t.final_response,
                "created_at": t.created_at.isoformat() if t.created_at else None
            }
            for t in traces
        ]

    @classmethod
    async def get_trace_by_id(cls, db: AsyncSession, execution_id: str) -> Optional[Dict[str, Any]]:
        result = await db.execute(
            select(AgentTraceModel).filter(AgentTraceModel.execution_id == execution_id)
        )
        t = result.scalars().first()
        if not t:
            return None
        return {
            "id": t.id,
            "execution_id": t.execution_id,
            "user_id": t.user_id,
            "prompt": t.prompt,
            "status": t.status,
            "duration_ms": t.duration_ms,
            "steps": t.steps_json,
            "final_response": t.final_response,
            "created_at": t.created_at.isoformat() if t.created_at else None
        }

trace_service = AgentTraceService()
