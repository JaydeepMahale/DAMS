from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.claim import ClaimStatus


class ClaimCreate(BaseModel):
    appointment_id: int | None = None
    amount: float = Field(gt=0)
    description: str | None = None


class ClaimOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    patient_id: int
    appointment_id: int | None
    claim_number: str
    amount: float
    description: str | None
    status: ClaimStatus
    regulatory_reference: str | None
    created_at: datetime
    updated_at: datetime
    documents: list["ClaimDocumentOut"] = []


class ClaimDocumentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    claim_id: int
    file_name: str
    s3_key: str
    content_type: str
    uploaded_at: datetime


class ClaimStatusUpdate(BaseModel):
    status: ClaimStatus
