import uuid
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, Response, Request, Body
from pydantic import BaseModel, EmailStr
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.api.dependencies import get_db, get_current_user
from app.db.models import UserModel, TokenBlacklistModel
from app.core.security_auth import (
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_token
)

router = APIRouter(prefix="/auth", tags=["Authentication & RBAC"])

class LoginRequest(BaseModel):
    email: str
    password: str

class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict

# In-memory rate limiting tracker (max 5 failed attempts per 15 minutes per key)
LOGIN_ATTEMPTS = {} # key: email/ip -> {"count": int, "reset_time": timestamp}

def check_rate_limit(key: str):
    now = datetime.utcnow().timestamp()
    tracker = LOGIN_ATTEMPTS.get(key)
    if tracker:
        if now > tracker["reset_time"]:
            LOGIN_ATTEMPTS[key] = {"count": 0, "reset_time": now + 900}
        elif tracker["count"] >= 5:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many failed login attempts. Please try again in 15 minutes."
            )

def record_failed_attempt(key: str):
    now = datetime.utcnow().timestamp()
    tracker = LOGIN_ATTEMPTS.get(key)
    if not tracker or now > tracker["reset_time"]:
        LOGIN_ATTEMPTS[key] = {"count": 1, "reset_time": now + 900}
    else:
        tracker["count"] += 1

def reset_failed_attempts(key: str):
    if key in LOGIN_ATTEMPTS:
        del LOGIN_ATTEMPTS[key]

async def _login_flow(req: LoginRequest, expected_role: str, response: Response, client_ip: str, db: AsyncSession):
    rate_key = f"{client_ip}:{req.email.lower().strip()}"
    check_rate_limit(rate_key)

    result = await db.execute(select(UserModel).where(UserModel.email == req.email.lower().strip()))
    user = result.scalars().first()

    if not user or not verify_password(req.password, user.password_hash):
        record_failed_attempt(rate_key)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password."
        )

    # Check role mismatch
    if user.role != expected_role:
        record_failed_attempt(rate_key)
        target_portal = "/login/user" if user.role == "user" else "/login/admin"
        role_label = "User" if user.role == "user" else "Admin"
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"This account is a {role_label} account. Please use the {role_label} Login portal at {target_portal}."
        )

    reset_failed_attempts(rate_key)

    access_token = create_access_token({"sub": user.id, "email": user.email, "role": user.role})
    refresh_token = create_refresh_token({"sub": user.id, "email": user.email, "role": user.role})

    # Set httpOnly cookie for refresh token
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        samesite="lax",
        max_age=7 * 86400
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "role": user.role
        }
    }

@router.post("/admin/login", response_model=LoginResponse)
async def admin_login(
    req: LoginRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db)
):
    """Admin Login Portal Endpoint - Validates credentials and admin role."""
    client_ip = request.client.host if request.client else "127.0.0.1"
    return await _login_flow(req, "admin", response, client_ip, db)

@router.post("/user/login", response_model=LoginResponse)
async def user_login(
    req: LoginRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db)
):
    """User Login Portal Endpoint - Validates credentials and standard user role."""
    client_ip = request.client.host if request.client else "127.0.0.1"
    return await _login_flow(req, "user", response, client_ip, db)

@router.post("/refresh")
async def refresh_access_token(
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    """Refresh access token using httpOnly refresh cookie."""
    refresh_token = request.cookies.get("refresh_token")
    if not refresh_token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token missing.")

    payload = decode_token(refresh_token)
    if not payload or payload.get("type") != "refresh":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token.")

    user_id = payload.get("sub")
    res = await db.execute(select(UserModel).where(UserModel.id == user_id))
    user = res.scalars().first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User no longer exists.")

    new_access_token = create_access_token({"sub": user.id, "email": user.email, "role": user.role})
    return {
        "access_token": new_access_token,
        "token_type": "bearer",
        "user": {"id": user.id, "email": user.email, "role": user.role}
    }

@router.post("/logout")
async def logout(
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db)
):
    """Logout endpoint - Blacklists active access token & clears refresh cookie."""
    auth_header = request.headers.get("Authorization")
    if auth_header and auth_header.startswith("Bearer "):
        token = auth_header.split(" ", 1)[1]
        blacklist_item = TokenBlacklistModel(
            id=f"blk_{uuid.uuid4().hex[:8]}",
            token=token
        )
        db.add(blacklist_item)
        await db.commit()

    response.delete_cookie("refresh_token")
    return {"message": "Logged out successfully."}

@router.get("/me")
async def get_me(user: UserModel = Depends(get_current_user)):
    """Fetch profile details for currently authenticated session."""
    return {"id": user.id, "email": user.email, "role": user.role}
