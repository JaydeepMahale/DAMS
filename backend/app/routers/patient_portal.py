import secrets
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.dependencies import require_roles
from app.models.appointment import Appointment, AppointmentStatus, AppointmentType
from app.models.doctor import DoctorProfile
from app.models.daily_routine import DailyRoutineItem
from app.models.patient import PatientProfile
from app.models.user import User, UserRole

router = APIRouter(prefix="/patient", tags=["patient-portal"])

DEFAULT_ROUTINE = [
    ("07:00", "Morning medication", "medication", 0),
    ("08:00", "Breakfast & vitals check", "meal", 1),
    ("09:00", "Light exercise / walk", "exercise", 2),
    ("12:30", "Lunch", "meal", 3),
    ("14:00", "Afternoon medication", "medication", 4),
    ("18:00", "Dinner", "meal", 5),
    ("21:00", "Evening wind-down & sleep prep", "wellness", 6),
]


class RoutineCreate(BaseModel):
    time: str = Field(min_length=4, max_length=10)
    title: str = Field(min_length=1, max_length=255)
    category: str = "general"


class RoutineUpdate(BaseModel):
    time: str | None = None
    title: str | None = None
    category: str | None = None
    completed: bool | None = None


class RoutineOut(BaseModel):
    id: int
    time: str
    title: str
    category: str
    completed: bool
    sort_order: int

    model_config = {"from_attributes": True}


async def _get_patient(db: AsyncSession, user: User) -> PatientProfile:
    result = await db.execute(select(PatientProfile).where(PatientProfile.user_id == user.id))
    patient = result.scalar_one_or_none()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found")
    return patient


async def _ensure_default_routine(db: AsyncSession, patient_id: int) -> None:
    count = (
        await db.execute(
            select(DailyRoutineItem).where(DailyRoutineItem.patient_id == patient_id).limit(1)
        )
    ).scalar_one_or_none()
    if count:
        return
    for time, title, category, order in DEFAULT_ROUTINE:
        db.add(
            DailyRoutineItem(
                patient_id=patient_id,
                time=time,
                title=title,
                category=category,
                sort_order=order,
            )
        )
    await db.flush()


@router.get("/routine", response_model=list[RoutineOut])
async def list_routine(
    user: User = Depends(require_roles(UserRole.patient)),
    db: AsyncSession = Depends(get_db),
):
    patient = await _get_patient(db, user)
    await _ensure_default_routine(db, patient.id)
    result = await db.execute(
        select(DailyRoutineItem)
        .where(DailyRoutineItem.patient_id == patient.id)
        .order_by(DailyRoutineItem.sort_order, DailyRoutineItem.time)
    )
    return result.scalars().all()


@router.post("/routine", response_model=RoutineOut, status_code=status.HTTP_201_CREATED)
async def create_routine(
    payload: RoutineCreate,
    user: User = Depends(require_roles(UserRole.patient)),
    db: AsyncSession = Depends(get_db),
):
    patient = await _get_patient(db, user)
    max_order = (
        await db.execute(
            select(DailyRoutineItem.sort_order)
            .where(DailyRoutineItem.patient_id == patient.id)
            .order_by(DailyRoutineItem.sort_order.desc())
            .limit(1)
        )
    ).scalar_one_or_none()
    item = DailyRoutineItem(
        patient_id=patient.id,
        time=payload.time,
        title=payload.title,
        category=payload.category,
        sort_order=(max_order or 0) + 1,
    )
    db.add(item)
    await db.flush()
    await db.refresh(item)
    return item


@router.patch("/routine/{item_id}", response_model=RoutineOut)
async def update_routine(
    item_id: int,
    payload: RoutineUpdate,
    user: User = Depends(require_roles(UserRole.patient)),
    db: AsyncSession = Depends(get_db),
):
    patient = await _get_patient(db, user)
    result = await db.execute(
        select(DailyRoutineItem).where(
            DailyRoutineItem.id == item_id,
            DailyRoutineItem.patient_id == patient.id,
        )
    )
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Routine item not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(item, key, value)
    await db.flush()
    return item


@router.delete("/routine/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_routine(
    item_id: int,
    user: User = Depends(require_roles(UserRole.patient)),
    db: AsyncSession = Depends(get_db),
):
    patient = await _get_patient(db, user)
    result = await db.execute(
        select(DailyRoutineItem).where(
            DailyRoutineItem.id == item_id,
            DailyRoutineItem.patient_id == patient.id,
        )
    )
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Routine item not found")
    await db.delete(item)


@router.get("/video-sessions")
async def list_video_sessions(
    user: User = Depends(require_roles(UserRole.patient)),
    db: AsyncSession = Depends(get_db),
):
    patient = await _get_patient(db, user)
    result = await db.execute(
        select(Appointment)
        .options(selectinload(Appointment.doctor).selectinload(DoctorProfile.user))
        .where(
            Appointment.patient_id == patient.id,
            Appointment.appointment_type == AppointmentType.video,
            Appointment.status.in_([AppointmentStatus.scheduled, AppointmentStatus.confirmed]),
        )
        .order_by(Appointment.scheduled_at)
    )
    appts = result.scalars().all()
    out = []
    for a in appts:
        room_code = f"ROOM-{a.id}-{secrets.token_hex(4).upper()}"
        doctor_name = a.doctor.user.full_name if a.doctor and a.doctor.user else "Doctor"
        out.append(
            {
                "appointment_id": a.id,
                "room_code": f"ROOM-{a.id}",
                "scheduled_at": a.scheduled_at.isoformat(),
                "doctor_name": doctor_name,
                "specialty": a.doctor.specialty if a.doctor else "",
                "status": a.status.value,
                "can_join": True,
                "join_url": f"/patient/video/{a.id}",
            }
        )
    return out


@router.get("/video-sessions/{appointment_id}")
async def get_video_session(
    appointment_id: int,
    user: User = Depends(require_roles(UserRole.patient)),
    db: AsyncSession = Depends(get_db),
):
    patient = await _get_patient(db, user)
    result = await db.execute(
        select(Appointment)
        .options(selectinload(Appointment.doctor).selectinload(DoctorProfile.user))
        .where(
            Appointment.id == appointment_id,
            Appointment.patient_id == patient.id,
            Appointment.appointment_type == AppointmentType.video,
        )
    )
    a = result.scalar_one_or_none()
    if not a:
        raise HTTPException(status_code=404, detail="Video appointment not found")
    return {
        "appointment_id": a.id,
        "room_code": f"ROOM-{a.id}",
        "scheduled_at": a.scheduled_at.isoformat(),
        "doctor_name": a.doctor.user.full_name if a.doctor and a.doctor.user else "Doctor",
        "specialty": a.doctor.specialty if a.doctor else "",
        "status": a.status.value,
    }
