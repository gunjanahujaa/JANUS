from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.dependencies import get_db
from app.models.request import AgentExecutionRequest
from app.services.agent_service import AgentService
from app.services.trace_service import trace_service

router = APIRouter(prefix="/agents", tags=["LangGraph Agent"])

@router.post("/execute")
async def execute_agent_task(
    req: AgentExecutionRequest,
    db: AsyncSession = Depends(get_db)
):
    """Run autonomous LangGraph agent through Security Gateway checkpoint."""
    return await AgentService.execute_agent_workflow(db, req)

@router.get("/traces")
async def get_recent_agent_traces(
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db)
):
    """Fetch step-by-step activity timeline trace history for recent agent executions."""
    return await trace_service.get_recent_traces(db, limit)

@router.get("/traces/{execution_id}")
async def get_agent_trace_by_id(
    execution_id: str,
    db: AsyncSession = Depends(get_db)
):
    """Get detailed step-by-step trace graph for a specific execution ID."""
    trace = await trace_service.get_trace_by_id(db, execution_id)
    if not trace:
        raise HTTPException(status_code=404, detail="Trace execution ID not found")
    return trace
