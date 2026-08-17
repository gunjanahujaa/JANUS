from typing import Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.request import AgentExecutionRequest
from app.agent.graph import agent_graph
from app.db.repositories.events import EventRepository
from app.db.repositories.approvals import ApprovalRepository
from app.services.trace_service import trace_service

class AgentService:
    @staticmethod
    async def execute_agent_workflow(session: AsyncSession, req: AgentExecutionRequest) -> Dict[str, Any]:
        result = await agent_graph.run(user_id=req.user_id, prompt=req.prompt)
        
        # Save trace to DB
        try:
            await trace_service.create_trace(
                db=session,
                execution_id=result.get("execution_id", "exec-000"),
                user_id=req.user_id,
                prompt=req.prompt,
                status=result.get("status", "COMPLETED"),
                duration_ms=result.get("duration_ms", 0.0),
                steps=result.get("steps", []),
                final_response=str(result.get("final_response", ""))
            )
        except Exception as e:
            print(f"[WARN] Failed to save trace: {e}")

        # Save audit event and approval record if review required
        sec_res = result.get("sec_res")
        if sec_res:
            try:
                await EventRepository.create_event(
                    session=session,
                    resp=sec_res,
                    user_id=req.user_id,
                    prompt=req.prompt,
                    target_tool=result.get("tool_used")
                )

                if sec_res.decision == "REVIEW" and sec_res.approval_id:
                    await ApprovalRepository.create_approval(
                        session=session,
                        resp=sec_res,
                        user_id=req.user_id,
                        prompt=req.prompt,
                        tool_name=result.get("tool_used"),
                        tool_params=result.get("tool_params")
                    )
            except Exception as e:
                print(f"[WARN] Failed to persist event/approval: {e}")

        return result
