"""Seed demo data."""
import asyncio
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.database import AsyncSessionLocal, Base, engine
from app.models.appointment import Appointment, AppointmentStatus, AppointmentType
from app.models.chat import ChatMessage, ChatThread
from app.models.doctor import DoctorProfile
from app.models.patient import PatientProfile
from app.models.user import User, UserRole
from app.security import hash_password


async def seed_data(db: AsyncSession) -> None:
    admin = User(
        email="admin@dams.health",
        hashed_password=hash_password("Admin@123"),
        full_name="System Admin",
        role=UserRole.admin,
        phone="+911111111111",
    )
    patient_user = User(
        email="patient@dams.health",
        hashed_password=hash_password("Patient@123"),
        full_name="Sarah Mitchell",
        role=UserRole.patient,
        phone="+919876543210",
    )
    doctor_user = User(
        email="doctor@dams.health",
        hashed_password=hash_password("Doctor@123"),
        full_name="Dr. Rajesh Kumar",
        role=UserRole.doctor,
        phone="+919123456789",
    )
    db.add_all([admin, patient_user, doctor_user])
    await db.flush()

    patient = PatientProfile(
        user_id=patient_user.id,
        blood_group="O+",
        insurance_provider="STAR",
        policy_number="POL-2024-8891",
    )
    doctor = DoctorProfile(
        user_id=doctor_user.id,
        specialty="Cardiology",
        qualification="MD, DM (Cardiology)",
        license_number="MCI-12345",
        hospital="Apollo Multispecialty",
        consultation_fee=1200.0,
        bio="15+ years experience in interventional cardiology.",
    )
    db.add_all([patient, doctor])
    await db.flush()

    appt = Appointment(
        patient_id=patient.id,
        doctor_id=doctor.id,
        scheduled_at=datetime.now(timezone.utc) + timedelta(days=2),
        duration_minutes=30,
        appointment_type=AppointmentType.video,
        status=AppointmentStatus.confirmed,
        reason="Follow-up consultation",
    )
    db.add(appt)
    await db.flush()

    thread = ChatThread(appointment_id=appt.id)
    db.add(thread)
    await db.flush()

    db.add_all([
        ChatMessage(
            thread_id=thread.id,
            sender_id=doctor_user.id,
            content="Hello Sarah, I reviewed your reports. How are you feeling today?",
        ),
        ChatMessage(
            thread_id=thread.id,
            sender_id=patient_user.id,
            content="Much better, thank you doctor. I had a question about my medication dosage.",
        ),
    ])
    await db.commit()
    print("Seed complete: patient@dams.health / Patient@123")


async def main():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    async with AsyncSessionLocal() as db:
        existing = (await db.execute(select(User).where(User.email == "patient@dams.health"))).scalar_one_or_none()
        if existing:
            print("Seed data already exists.")
            return
        await seed_data(db)


if __name__ == "__main__":
    asyncio.run(main())
