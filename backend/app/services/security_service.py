from sqlalchemy.ext.asyncio import AsyncSession
from app.models.request import SecurityAnalysisRequest
from app.models.response import SecurityAnalysisResponse
from app.security.pipeline import security_pipeline
from app.db.repositories.events import EventRepository
from app.db.repositories.approvals import ApprovalRepository

class SecurityService:
    @staticmethod
    async def analyze_and_log(session: AsyncSession, req: SecurityAnalysisRequest) -> SecurityAnalysisResponse:
        # Process request through security gateway pipeline
        response = await security_pipeline.process_request(req)
        
        # Save audit event log
        await EventRepository.create_event(
            session=session,
            resp=response,
            user_id=req.user_id or "anonymous",
            prompt=req.prompt,
            target_tool=req.target_tool
        )

        # LAYER 6 — HUMAN REVIEW ENGINE
        # Only queue high-risk requests (risk_score > 70 or decision is REVIEW/BLOCK)
        if (response.risk_score > 70.0 or response.decision in ("REVIEW", "BLOCK")) and response.approval_id:
            await ApprovalRepository.create_approval(
                session=session,
                resp=response,
                user_id=req.user_id or "anonymous",
                prompt=req.prompt,
                tool_name=req.target_tool,
                tool_params=req.tool_params
            )

        return response
