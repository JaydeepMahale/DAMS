import uuid

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.dependencies import get_current_user, require_roles
from app.integrations.regulatory import validate_claim_against_regulatory
from app.models.claim import Claim, ClaimDocument, ClaimStatus
from app.models.patient import PatientProfile
from app.models.user import User, UserRole
from app.schemas.claim import ClaimCreate, ClaimDocumentOut, ClaimOut, ClaimStatusUpdate
from app.services.notifications import create_notification
from app.services.s3 import get_presigned_url, upload_claim_document

router = APIRouter(prefix="/claims", tags=["claims"])


def _serialize_claim(claim: Claim) -> ClaimOut:
    docs = [
        ClaimDocumentOut(
            id=d.id,
            claim_id=d.claim_id,
            file_name=d.file_name,
            s3_key=d.s3_key,
            content_type=d.content_type,
            uploaded_at=d.uploaded_at,
        )
        for d in claim.documents
    ]
    return ClaimOut(
        id=claim.id,
        patient_id=claim.patient_id,
        appointment_id=claim.appointment_id,
        claim_number=claim.claim_number,
        amount=claim.amount,
        description=claim.description,
        status=claim.status,
        regulatory_reference=claim.regulatory_reference,
        created_at=claim.created_at,
        updated_at=claim.updated_at,
        documents=docs,
    )


@router.get("", response_model=list[ClaimOut])
async def list_claims(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    q = select(Claim).options(selectinload(Claim.documents)).order_by(Claim.created_at.desc())
    if user.role == UserRole.patient:
        patient = (
            await db.execute(select(PatientProfile).where(PatientProfile.user_id == user.id))
        ).scalar_one_or_none()
        if patient:
            q = q.where(Claim.patient_id == patient.id)
    result = await db.execute(q)
    return [_serialize_claim(c) for c in result.scalars().all()]


@router.post("", response_model=ClaimOut, status_code=status.HTTP_201_CREATED)
async def create_claim(
    payload: ClaimCreate,
    user: User = Depends(require_roles(UserRole.patient)),
    db: AsyncSession = Depends(get_db),
):
    patient = (
        await db.execute(select(PatientProfile).where(PatientProfile.user_id == user.id))
    ).scalar_one_or_none()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found")

    validation = validate_claim_against_regulatory(
        payload.amount, patient.insurance_provider
    )
    claim = Claim(
        patient_id=patient.id,
        appointment_id=payload.appointment_id,
        claim_number=f"CLM-{uuid.uuid4().hex[:10].upper()}",
        amount=payload.amount,
        description=payload.description,
        status=ClaimStatus.draft,
        regulatory_reference="IRDAI/OECD/NAIC" if validation["valid"] else None,
    )
    db.add(claim)
    await db.flush()
    claim.documents = []
    return _serialize_claim(claim)


@router.post("/{claim_id}/documents", response_model=ClaimDocumentOut)
async def upload_document(
    claim_id: int,
    file: UploadFile = File(...),
    user: User = Depends(require_roles(UserRole.patient)),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Claim).options(selectinload(Claim.documents)).where(Claim.id == claim_id)
    )
    claim = result.scalar_one_or_none()
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    patient = (
        await db.execute(select(PatientProfile).where(PatientProfile.user_id == user.id))
    ).scalar_one_or_none()
    if not patient or claim.patient_id != patient.id:
        raise HTTPException(status_code=403, detail="Access denied")

    content_type = file.content_type or "application/octet-stream"
    s3_key = upload_claim_document(file.file, file.filename or "document", content_type, claim_id)
    doc = ClaimDocument(
        claim_id=claim_id,
        file_name=file.filename or "document",
        s3_key=s3_key,
        content_type=content_type,
    )
    db.add(doc)
    await db.flush()
    return ClaimDocumentOut(
        id=doc.id,
        claim_id=doc.claim_id,
        file_name=doc.file_name,
        s3_key=doc.s3_key,
        content_type=doc.content_type,
        uploaded_at=doc.uploaded_at,
    )


@router.get("/{claim_id}/documents/{doc_id}/url")
async def get_document_url(
    claim_id: int,
    doc_id: int,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    doc = (
        await db.execute(
            select(ClaimDocument).where(ClaimDocument.id == doc_id, ClaimDocument.claim_id == claim_id)
        )
    ).scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return {"url": get_presigned_url(doc.s3_key)}


@router.patch("/{claim_id}/status", response_model=ClaimOut)
async def update_claim_status(
    claim_id: int,
    payload: ClaimStatusUpdate,
    user: User = Depends(require_roles(UserRole.admin)),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Claim).options(selectinload(Claim.documents)).where(Claim.id == claim_id)
    )
    claim = result.scalar_one_or_none()
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
    claim.status = payload.status
    await db.flush()

    patient = (
        await db.execute(select(PatientProfile).where(PatientProfile.id == claim.patient_id))
    ).scalar_one_or_none()
    if patient:
        await create_notification(
            db,
            patient.user_id,
            "Claim status updated",
            f"Your claim {claim.claim_number} is now {payload.status.value}",
        )
    return _serialize_claim(claim)


@router.post("/{claim_id}/submit", response_model=ClaimOut)
async def submit_claim(
    claim_id: int,
    user: User = Depends(require_roles(UserRole.patient)),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Claim).options(selectinload(Claim.documents)).where(Claim.id == claim_id)
    )
    claim = result.scalar_one_or_none()
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
    claim.status = ClaimStatus.submitted
    await db.flush()
    return _serialize_claim(claim)
