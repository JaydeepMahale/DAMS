from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.dependencies import get_current_user
from app.models.appointment import Appointment
from app.models.chat import ChatMessage, ChatThread
from app.models.doctor import DoctorProfile
from app.models.patient import PatientProfile
from app.models.user import User, UserRole
from app.schemas.chat import ChatMessageCreate, ChatMessageOut, ChatThreadOut
from app.services.notifications import create_notification

router = APIRouter(prefix="/chat", tags=["chat"])


async def _authorize_thread_access(db: AsyncSession, user: User, thread: ChatThread) -> None:
    appt = thread.appointment
    if user.role == UserRole.admin:
        return
    if user.role == UserRole.patient:
        result = await db.execute(select(PatientProfile).where(PatientProfile.user_id == user.id))
        patient = result.scalar_one_or_none()
        if not patient or appt.patient_id != patient.id:
            raise HTTPException(status_code=403, detail="Access denied")
    elif user.role == UserRole.doctor:
        result = await db.execute(select(DoctorProfile).where(DoctorProfile.user_id == user.id))
        doctor = result.scalar_one_or_none()
        if not doctor or appt.doctor_id != doctor.id:
            raise HTTPException(status_code=403, detail="Access denied")


@router.get("/threads", response_model=list[ChatThreadOut])
async def list_threads(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    q = (
        select(ChatThread)
        .join(Appointment)
        .options(
            selectinload(ChatThread.messages),
            selectinload(ChatThread.appointment),
        )
    )
    if user.role == UserRole.patient:
        patient = (
            await db.execute(select(PatientProfile).where(PatientProfile.user_id == user.id))
        ).scalar_one_or_none()
        if patient:
            q = q.where(Appointment.patient_id == patient.id)
    elif user.role == UserRole.doctor:
        doctor = (
            await db.execute(select(DoctorProfile).where(DoctorProfile.user_id == user.id))
        ).scalar_one_or_none()
        if doctor:
            q = q.where(Appointment.doctor_id == doctor.id)

    threads = (await db.execute(q)).scalars().unique().all()
    out = []
    for t in threads:
        msgs = [
            ChatMessageOut(
                id=m.id,
                thread_id=m.thread_id,
                sender_id=m.sender_id,
                content=m.content,
                created_at=m.created_at,
                sender_name=None,
            )
            for m in t.messages
        ]
        out.append(ChatThreadOut(id=t.id, appointment_id=t.appointment_id, created_at=t.created_at, messages=msgs))
    return out


@router.get("/threads/{thread_id}", response_model=ChatThreadOut)
async def get_thread(
    thread_id: int,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ChatThread)
        .options(selectinload(ChatThread.messages), selectinload(ChatThread.appointment))
        .where(ChatThread.id == thread_id)
    )
    thread = result.scalar_one_or_none()
    if not thread:
        raise HTTPException(status_code=404, detail="Thread not found")
    await _authorize_thread_access(db, user, thread)

    user_ids = {m.sender_id for m in thread.messages}
    names: dict[int, str] = {}
    if user_ids:
        users = (await db.execute(select(User).where(User.id.in_(user_ids)))).scalars().all()
        names = {u.id: u.full_name for u in users}

    msgs = [
        ChatMessageOut(
            id=m.id,
            thread_id=m.thread_id,
            sender_id=m.sender_id,
            content=m.content,
            created_at=m.created_at,
            sender_name=names.get(m.sender_id),
        )
        for m in thread.messages
    ]
    return ChatThreadOut(id=thread.id, appointment_id=thread.appointment_id, created_at=thread.created_at, messages=msgs)


@router.post("/threads/{thread_id}/messages", response_model=ChatMessageOut, status_code=status.HTTP_201_CREATED)
async def send_message(
    thread_id: int,
    payload: ChatMessageCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ChatThread)
        .options(selectinload(ChatThread.appointment))
        .where(ChatThread.id == thread_id)
    )
    thread = result.scalar_one_or_none()
    if not thread:
        raise HTTPException(status_code=404, detail="Thread not found")
    await _authorize_thread_access(db, user, thread)

    msg = ChatMessage(thread_id=thread_id, sender_id=user.id, content=payload.content)
    db.add(msg)
    await db.flush()

    appt = thread.appointment
    recipient_id = None
    if user.role == UserRole.patient:
        doc = (
            await db.execute(select(DoctorProfile).where(DoctorProfile.id == appt.doctor_id))
        ).scalar_one_or_none()
        if doc:
            recipient_id = doc.user_id
    elif user.role == UserRole.doctor:
        pat = (
            await db.execute(select(PatientProfile).where(PatientProfile.id == appt.patient_id))
        ).scalar_one_or_none()
        if pat:
            recipient_id = pat.user_id

    if recipient_id:
        await create_notification(db, recipient_id, "New chat message", payload.content[:120])

    return ChatMessageOut(
        id=msg.id,
        thread_id=msg.thread_id,
        sender_id=msg.sender_id,
        content=msg.content,
        created_at=msg.created_at,
        sender_name=user.full_name,
    )
