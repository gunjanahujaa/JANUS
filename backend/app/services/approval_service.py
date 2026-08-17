from typing import List, Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.repositories.approvals import ApprovalRepository
from app.models.approval import ApprovalDecisionRequest
from app.agent.tools.gmail import GmailTool
from app.agent.tools.database import DatabaseTool
from app.agent.tools.github import GitHubTool
from app.agent.tools.filesystem import FilesystemTool

class ApprovalService:
    @staticmethod
    async def get_pending_approvals(session: AsyncSession):
        return await ApprovalRepository.get_pending_approvals(session)

    @staticmethod
    async def get_approval_by_id(session: AsyncSession, approval_id: str):
        return await ApprovalRepository.get_approval_by_id(session, approval_id)

    @staticmethod
    async def get_user_approvals(session: AsyncSession, user_id: str):
        return await ApprovalRepository.get_user_approvals(session, user_id)

    @staticmethod
    async def process_decision(session: AsyncSession, req: ApprovalDecisionRequest) -> Dict[str, Any]:
        updated = await ApprovalRepository.update_status(
            session=session,
            approval_id=req.approval_id,
            status=req.decision,
            reviewer_id=req.reviewer_id,
            rejection_reason=req.reason
        )
        
        if not updated:
            return {"status": "error", "message": "Approval request not found"}

        execution_output = None
        if req.decision == "APPROVED" and updated.tool_name:
            # Execute approved tool action
            tool = updated.tool_name
            params = updated.tool_params or {}
            
            if tool == "gmail.send_email":
                execution_output = GmailTool.send_email(params.get("to", "recipient"), params.get("subject", "Approved Email"), params.get("body", "Body"))
            elif tool == "database.drop_table":
                execution_output = DatabaseTool.drop_table(params.get("table_name", "users"))
            elif tool == "github.delete_repo":
                execution_output = GitHubTool.delete_repo(params.get("repo", "repo"))
            elif tool == "filesystem.delete_file":
                execution_output = FilesystemTool.delete_file(params.get("filepath", "/file"))
            else:
                execution_output = {"status": "success", "message": f"Executed tool {tool}"}

        return {
            "status": "success",
            "approval_id": updated.id,
            "decision": updated.status,
            "execution_output": execution_output
        }
