from fastapi import APIRouter, Depends, HTTPException, status
from jose import JWTError
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.database import get_db
from app.dependencies import get_current_user
from app.models.doctor import DoctorProfile
from app.models.patient import PatientProfile
from app.models.user import User, UserRole
from app.schemas.auth import LoginRequest, RefreshRequest, RegisterRequest, TokenResponse
from app.schemas.user import UserOut
from app.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
    verify_token_type,
)

router = APIRouter(prefix="/auth", tags=["auth"])

DEMO_ACCOUNT_EMAIL = {
    UserRole.patient: "patient@dams.health",
    UserRole.doctor: "doctor@dams.health",
    UserRole.admin: "admin@dams.health",
}

DEMO_DEFAULTS = {
    UserRole.patient: ("Sarah Mitchell", "Patient@123"),
    UserRole.doctor: ("Dr. Rajesh Kumar", "Doctor@123"),
    UserRole.admin: ("System Admin", "Admin@123"),
}


class DemoLoginRequest(BaseModel):
    role: UserRole
    password: str = "demo"


def _parse_role(role: UserRole | str | None) -> UserRole | None:
    if role is None:
        return None
    if isinstance(role, UserRole):
        return role
    try:
        return UserRole(str(role).lower())
    except ValueError:
        return None


async def _get_or_create_demo_user(db: AsyncSession, role: UserRole) -> User:
    email = DEMO_ACCOUNT_EMAIL[role]
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()
    if user:
        return user

    full_name, default_pass = DEMO_DEFAULTS[role]
    user = User(
        email=email,
        hashed_password=hash_password(default_pass),
        full_name=full_name,
        role=role,
        is_active=True,
    )
    db.add(user)
    await db.flush()

    if role == UserRole.patient:
        db.add(PatientProfile(user_id=user.id))
    elif role == UserRole.doctor:
        db.add(DoctorProfile(user_id=user.id, specialty="General Medicine", hospital="Medical Center A"))
    await db.flush()
    await db.refresh(user)
    return user


def _tokens_for(user: User) -> TokenResponse:
    return TokenResponse(
        access_token=create_access_token(str(user.id), user.role.value),
        refresh_token=create_refresh_token(str(user.id), user.role.value),
    )


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
async def register(payload: RegisterRequest, db: AsyncSession = Depends(get_db)):
    existing = await db.execute(select(User).where(User.email == payload.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")

    user = User(
        email=payload.email,
        hashed_password=hash_password(payload.password),
        full_name=payload.full_name,
        role=payload.role,
        phone=payload.phone,
    )
    db.add(user)
    await db.flush()

    if payload.role == UserRole.patient:
        db.add(PatientProfile(user_id=user.id))
    elif payload.role == UserRole.doctor:
        if not payload.specialty:
            raise HTTPException(status_code=400, detail="Specialty required for doctors")
        db.add(DoctorProfile(user_id=user.id, specialty=payload.specialty))

    await db.refresh(user)
    return user


@router.post("/demo-login", response_model=TokenResponse)
async def demo_login(payload: DemoLoginRequest, db: AsyncSession = Depends(get_db)):
    """Any password accepted — logs in as the demo user for the selected role."""
    role = _parse_role(payload.role)
    if not role:
        raise HTTPException(status_code=400, detail="Invalid role")
    user = await _get_or_create_demo_user(db, role)
    return _tokens_for(user)


@router.post("/login", response_model=TokenResponse)
async def login(payload: LoginRequest, db: AsyncSession = Depends(get_db)):
    role = _parse_role(payload.role)

    # Demo mode: any email + any non-empty password → selected role
    if settings.DEMO_LOGIN and role and (payload.password or "").strip():
        user = await _get_or_create_demo_user(db, role)
        return _tokens_for(user)

    result = await db.execute(select(User).where(User.email == payload.email))
    user = result.scalar_one_or_none()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account disabled")

    return _tokens_for(user)


@router.post("/refresh", response_model=TokenResponse)
async def refresh(payload: RefreshRequest, db: AsyncSession = Depends(get_db)):
    try:
        token_payload = decode_token(payload.refresh_token)
        if not verify_token_type(token_payload, "refresh"):
            raise HTTPException(status_code=401, detail="Invalid refresh token")
        user_id = int(token_payload["sub"])
        role = token_payload.get("role", "patient")
    except (JWTError, KeyError, ValueError) as exc:
        raise HTTPException(status_code=401, detail="Invalid refresh token") from exc

    result = await db.execute(select(User).where(User.id == user_id, User.is_active.is_(True)))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")

    return TokenResponse(
        access_token=create_access_token(str(user.id), role),
        refresh_token=create_refresh_token(str(user.id), role),
    )


@router.get("/me", response_model=UserOut)
async def me(user: User = Depends(get_current_user)):
    return user
