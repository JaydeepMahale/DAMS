from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.dependencies import get_current_user, require_roles
from app.models.appointment import Appointment, AppointmentStatus
from app.models.chat import ChatThread
from app.models.doctor import DoctorProfile
from app.models.patient import PatientProfile
from app.models.user import User, UserRole
from app.schemas.appointment import AppointmentCreate, AppointmentOut, AppointmentUpdate
from app.services.notifications import create_notification
from app.config import settings

router = APIRouter(prefix="/appointments", tags=["appointments"])


async def _get_patient_profile(db: AsyncSession, user: User) -> PatientProfile:
    result = await db.execute(select(PatientProfile).where(PatientProfile.user_id == user.id))
    profile = result.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=404, detail="Patient profile not found")
    return profile


async def _get_doctor_profile(db: AsyncSession, user: User) -> DoctorProfile:
    result = await db.execute(select(DoctorProfile).where(DoctorProfile.user_id == user.id))
    profile = result.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=404, detail="Doctor profile not found")
    return profile


def _serialize_appointment(appt: Appointment) -> AppointmentOut:
    doctor_name = appt.doctor.user.full_name if appt.doctor and appt.doctor.user else None
    patient_name = appt.patient.user.full_name if appt.patient and appt.patient.user else None
    specialty = appt.doctor.specialty if appt.doctor else None
    return AppointmentOut(
        id=appt.id,
        patient_id=appt.patient_id,
        doctor_id=appt.doctor_id,
        scheduled_at=appt.scheduled_at,
        duration_minutes=appt.duration_minutes,
        appointment_type=appt.appointment_type,
        status=appt.status,
        reason=appt.reason,
        notes=appt.notes,
        created_at=appt.created_at,
        doctor_name=doctor_name,
        patient_name=patient_name,
        specialty=specialty,
    )


@router.get("", response_model=list[AppointmentOut])
async def list_appointments(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    q = (
        select(Appointment)
        .options(
            selectinload(Appointment.doctor).selectinload(DoctorProfile.user),
            selectinload(Appointment.patient).selectinload(PatientProfile.user),
        )
        .order_by(Appointment.scheduled_at.desc())
    )
    if user.role == UserRole.patient:
        patient = await _get_patient_profile(db, user)
        q = q.where(Appointment.patient_id == patient.id)
    elif user.role == UserRole.doctor:
        doctor = await _get_doctor_profile(db, user)
        q = q.where(Appointment.doctor_id == doctor.id)

    result = await db.execute(q)
    return [_serialize_appointment(a) for a in result.scalars().all()]


@router.post("", response_model=AppointmentOut, status_code=status.HTTP_201_CREATED)
async def create_appointment(
    payload: AppointmentCreate,
    user: User = Depends(require_roles(UserRole.patient)),
    db: AsyncSession = Depends(get_db),
):
    patient = await _get_patient_profile(db, user)
    doctor_result = await db.execute(
        select(DoctorProfile)
        .options(selectinload(DoctorProfile.user))
        .where(DoctorProfile.id == payload.doctor_id)
    )
    doctor = doctor_result.scalar_one_or_none()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")

    scheduled = payload.scheduled_at
    if scheduled.tzinfo is None:
        scheduled = scheduled.replace(tzinfo=timezone.utc)
    if scheduled < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Cannot schedule in the past")

    appt = Appointment(
        patient_id=patient.id,
        doctor_id=doctor.id,
        scheduled_at=scheduled,
        duration_minutes=payload.duration_minutes,
        appointment_type=payload.appointment_type,
        reason=payload.reason,
        status=AppointmentStatus.scheduled,
    )
    db.add(appt)
    await db.flush()

    thread = ChatThread(appointment_id=appt.id)
    db.add(thread)

    await create_notification(
        db,
        doctor.user_id,
        "New appointment request",
        f"{user.full_name} booked an appointment for {payload.scheduled_at.isoformat()}",
    )
    if settings.CELERY_ENABLED:
        try:
            from app.tasks.celery_app import appointment_reminder_task

            appointment_reminder_task.delay(appt.id, user.id)
        except Exception:
            pass
    await db.refresh(appt)
    appt.doctor = doctor
    appt.patient = patient
    patient.user = user
    return _serialize_appointment(appt)


@router.patch("/{appointment_id}", response_model=AppointmentOut)
async def update_appointment(
    appointment_id: int,
    payload: AppointmentUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Appointment)
        .options(
            selectinload(Appointment.doctor).selectinload(DoctorProfile.user),
            selectinload(Appointment.patient).selectinload(PatientProfile.user),
        )
        .where(Appointment.id == appointment_id)
    )
    appt = result.scalar_one_or_none()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")

    if user.role == UserRole.patient:
        patient = await _get_patient_profile(db, user)
        if appt.patient_id != patient.id:
            raise HTTPException(status_code=403, detail="Not your appointment")
    elif user.role == UserRole.doctor:
        doctor = await _get_doctor_profile(db, user)
        if appt.doctor_id != doctor.id:
            raise HTTPException(status_code=403, detail="Not your appointment")

    if payload.scheduled_at is not None:
        appt.scheduled_at = payload.scheduled_at
    if payload.status is not None:
        appt.status = payload.status
    if payload.notes is not None:
        appt.notes = payload.notes

    await db.flush()
    return _serialize_appointment(appt)
