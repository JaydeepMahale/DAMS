from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.models.doctor import DoctorProfile
from app.schemas.doctor import DoctorOut

router = APIRouter(prefix="/doctors", tags=["doctors"])


@router.get("", response_model=list[DoctorOut])
async def list_doctors(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(DoctorProfile).options(selectinload(DoctorProfile.user)).order_by(DoctorProfile.specialty)
    )
    doctors = result.scalars().all()
    return [
        DoctorOut(
            id=d.id,
            user_id=d.user_id,
            specialty=d.specialty,
            qualification=d.qualification,
            license_number=d.license_number,
            bio=d.bio,
            consultation_fee=d.consultation_fee,
            hospital=d.hospital,
            avatar_url=d.avatar_url,
            full_name=d.user.full_name if d.user else None,
            email=d.user.email if d.user else None,
        )
        for d in doctors
    ]


@router.get("/{doctor_id}", response_model=DoctorOut)
async def get_doctor(doctor_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(DoctorProfile).options(selectinload(DoctorProfile.user)).where(DoctorProfile.id == doctor_id)
    )
    d = result.scalar_one_or_none()
    if not d:
        from fastapi import HTTPException

        raise HTTPException(status_code=404, detail="Doctor not found")
    return DoctorOut(
        id=d.id,
        user_id=d.user_id,
        specialty=d.specialty,
        qualification=d.qualification,
        license_number=d.license_number,
        bio=d.bio,
        consultation_fee=d.consultation_fee,
        hospital=d.hospital,
        avatar_url=d.avatar_url,
        full_name=d.user.full_name if d.user else None,
        email=d.user.email if d.user else None,
    )
