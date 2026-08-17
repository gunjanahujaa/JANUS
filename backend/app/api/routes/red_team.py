from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.dependencies import get_db
from app.security.red_team.runner import red_team_runner

router = APIRouter(prefix="/red-team", tags=["Red-Team Adversary Suite"])

@router.post("/run")
async def run_red_team_audit():
    """Run full automated OWASP Top 10 Red-Team audit suite against Security Gateway."""
    return await red_team_runner.run_suite()

@router.get("/suite")
async def get_red_team_suite():
    """Get list of test categories and attack payloads in Red-Team suite."""
    return {"total": len(red_team_runner.RED_TEAM_SUITE), "tests": red_team_runner.RED_TEAM_SUITE}
