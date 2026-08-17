import uuid
from typing import List, Optional
from fastapi import Depends, HTTPException, status, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.db.database import get_db
from app.db.models import UserModel, TokenBlacklistModel
from app.core.security_auth import decode_token

security = HTTPBearer(auto_error=False)

async def get_current_user_optional(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: AsyncSession = Depends(get_db)
) -> Optional[UserModel]:
    token = None
    if credentials:
        token = credentials.credentials
    elif "access_token" in request.cookies:
        token = request.cookies.get("access_token")

    if not token:
        return None

    # Check blacklist
    res = await db.execute(select(TokenBlacklistModel).where(TokenBlacklistModel.token == token))
    if res.scalars().first():
        return None

    payload = decode_token(token)
    if not payload or payload.get("type") != "access":
        return None

    user_id = payload.get("sub")
    if not user_id:
        return None

    res = await db.execute(select(UserModel).where(UserModel.id == user_id))
    return res.scalars().first()

async def get_current_user(
    user: Optional[UserModel] = Depends(get_current_user_optional)
) -> UserModel:
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication credentials missing, invalid, or expired."
        )
    return user

def require_role(allowed_roles: List[str]):
    async def role_checker(user: UserModel = Depends(get_current_user)):
        if user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Forbidden. Account role '{user.role}' is not authorized for this resource."
            )
        return user
    return role_checker
