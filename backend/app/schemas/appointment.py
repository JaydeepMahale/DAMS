from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.appointment import AppointmentStatus, AppointmentType


class AppointmentCreate(BaseModel):
    doctor_id: int
    scheduled_at: datetime
    duration_minutes: int = Field(default=30, ge=15, le=120)
    appointment_type: AppointmentType = AppointmentType.in_person
    reason: str | None = None


class AppointmentUpdate(BaseModel):
    scheduled_at: datetime | None = None
    status: AppointmentStatus | None = None
    notes: str | None = None


class DoctorBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    specialty: str
    hospital: str | None
    consultation_fee: float
    full_name: str | None = None


class PatientBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str | None = None


class AppointmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    patient_id: int
    doctor_id: int
    scheduled_at: datetime
    duration_minutes: int
    appointment_type: AppointmentType
    status: AppointmentStatus
    reason: str | None
    notes: str | None
    created_at: datetime
    doctor_name: str | None = None
    patient_name: str | None = None
    specialty: str | None = None
