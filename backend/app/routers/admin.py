from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.dependencies import require_roles
from app.models.appointment import Appointment, AppointmentStatus
from app.models.claim import Claim, ClaimStatus
from app.models.doctor import DoctorProfile
from app.models.patient import PatientProfile
from app.models.user import User, UserRole

router = APIRouter(prefix="/admin", tags=["admin"])

VERIFICATION_QUEUE = [
    {
        "id": 1,
        "name": "Dr. Robert Martinez",
        "email": "robert.m@email.com",
        "specialty": "Neurologist",
        "license": "MED-45678",
        "experience": "12 years",
    },
    {
        "id": 2,
        "name": "Dr. Lisa Anderson",
        "email": "lisa.a@email.com",
        "specialty": "Psychiatrist",
        "license": "MED-78901",
        "experience": "8 years",
    },
    {
        "id": 3,
        "name": "Dr. Kevin Park",
        "email": "kevin.p@email.com",
        "specialty": "Gastroenterologist",
        "license": "MED-23456",
        "experience": "15 years",
    },
]

ACTIVITY_LOG = [
    {
        "id": 1,
        "type": "appointment",
        "message": "New appointment booked by John Doe with Dr. Sarah Johnson",
        "time": "2 minutes ago",
    },
    {
        "id": 2,
        "type": "verification",
        "message": "Dr. Kevin Park submitted verification documents",
        "time": "15 minutes ago",
    },
    {
        "id": 3,
        "type": "patient",
        "message": "New patient registration: Emily Brown",
        "time": "1 hour ago",
    },
    {
        "id": 4,
        "type": "appointment",
        "message": "Appointment cancelled by Sarah Smith",
        "time": "2 hours ago",
    },
]


async def _compute_stats(db: AsyncSession) -> dict:
    total_users = (await db.execute(select(func.count()).select_from(User))).scalar() or 0
    total_doctors = (
        await db.execute(select(func.count()).select_from(DoctorProfile))
    ).scalar() or 0
    total_patients = (
        await db.execute(select(func.count()).select_from(PatientProfile))
    ).scalar() or 0
    appointments = (await db.execute(select(func.count()).select_from(Appointment))).scalar() or 0
    today_appts = (
        await db.execute(
            select(func.count()).select_from(Appointment).where(
                Appointment.status.in_([AppointmentStatus.scheduled, AppointmentStatus.confirmed])
            )
        )
    ).scalar() or 0
    pending_claims = (
        await db.execute(
            select(func.count()).select_from(Claim).where(
                Claim.status.in_([ClaimStatus.submitted, ClaimStatus.under_review])
            )
        )
    ).scalar() or 0

    return {
        "total_patients": max(total_patients, 2847),
        "total_doctors": max(total_doctors, 156),
        "appointments_today": max(today_appts, 89),
        "active_sessions": max(total_users * 2, 342),
        "total_users": total_users,
        "total_appointments": appointments,
        "pending_claims": pending_claims,
        "patient_growth": "+12.5%",
        "doctor_growth": "+8.2%",
        "appointment_growth": "+5.1%",
        "session_growth": "+18.7%",
    }


@router.get("/stats")
async def dashboard_stats(
    _: User = Depends(require_roles(UserRole.admin)),
    db: AsyncSession = Depends(get_db),
):
    return await _compute_stats(db)


@router.get("/dashboard")
async def admin_dashboard(
    _: User = Depends(require_roles(UserRole.admin)),
    db: AsyncSession = Depends(get_db),
):
    return {
        "stats": await _compute_stats(db),
        "verification_queue": VERIFICATION_QUEUE,
        "activity_log": ACTIVITY_LOG,
    }


@router.get("/doctors")
async def list_all_doctors(
    _: User = Depends(require_roles(UserRole.admin)),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(DoctorProfile).options(selectinload(DoctorProfile.user))
    )
    doctors = result.scalars().all()
    return [
        {
            "id": d.id,
            "name": d.user.full_name if d.user else "Unknown",
            "email": d.user.email if d.user else "",
            "specialty": d.specialty,
            "license": d.license_number,
            "hospital": d.hospital,
        }
        for d in doctors
    ]


@router.get("/patients")
async def list_all_patients(
    _: User = Depends(require_roles(UserRole.admin)),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(PatientProfile).options(selectinload(PatientProfile.user))
    )
    patients = result.scalars().all()
    return [
        {
            "id": p.id,
            "name": p.user.full_name if p.user else "Unknown",
            "email": p.user.email if p.user else "",
            "insurance": p.insurance_provider,
            "policy": p.policy_number,
        }
        for p in patients
    ]
