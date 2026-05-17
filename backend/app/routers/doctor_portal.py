from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.dependencies import get_current_user, require_roles
from app.models.doctor import DoctorProfile
from app.models.user import User, UserRole

router = APIRouter(prefix="/doctor", tags=["doctor-portal"])


@router.get("/me")
async def get_doctor_profile(
    user: User = Depends(require_roles(UserRole.doctor)),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(DoctorProfile).options(selectinload(DoctorProfile.user)).where(DoctorProfile.user_id == user.id)
    )
    profile = result.scalar_one_or_none()
    if not profile:
        return {"full_name": user.full_name, "specialty": "General", "hospital": "Medical Center"}
    return {
        "id": profile.id,
        "full_name": user.full_name,
        "email": user.email,
        "specialty": profile.specialty,
        "hospital": profile.hospital or "Medical Center A",
        "qualification": profile.qualification,
        "consultation_fee": profile.consultation_fee,
    }
