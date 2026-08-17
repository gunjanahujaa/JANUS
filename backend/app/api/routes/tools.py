from fastapi import APIRouter
from app.security.rules.tool_rules import TOOL_POLICIES

router = APIRouter(prefix="/tools", tags=["Tool Registry & Policies"])

@router.get("")
async def list_tools():
    """List supported tools and security policies."""
    return [
        {
            "tool_name": name,
            "risk_level": policy["risk_level"],
            "requires_approval": policy["requires_approval"],
            "description": policy["description"]
        }
        for name, policy in TOOL_POLICIES.items()
    ]
