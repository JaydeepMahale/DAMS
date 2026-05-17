from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import Base, engine
from sqlalchemy import select

from app.models.user import User
from app.routers import (
    admin,
    appointments,
    auth,
    chat,
    claims,
    doctor_portal,
    doctors,
    files,
    notifications,
    patient_portal,
    regulatory,
    video_ws,
)
from app.services.s3 import ensure_bucket_exists


async def _seed_if_empty():
    from app.database import AsyncSessionLocal
    from seed import seed_data

    async with AsyncSessionLocal() as db:
        existing = await db.execute(select(User).limit(1))
        if not existing.scalar_one_or_none():
            await seed_data(db)


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    try:
        ensure_bucket_exists()
    except Exception:
        pass
    try:
        await _seed_if_empty()
    except Exception as e:
        import traceback
        print(f"Seed skipped: {e}")
        traceback.print_exc()
    yield
    await engine.dispose()


app = FastAPI(title=settings.APP_NAME, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api = settings.API_V1_PREFIX
app.include_router(auth.router, prefix=api)
app.include_router(doctors.router, prefix=api)
app.include_router(appointments.router, prefix=api)
app.include_router(chat.router, prefix=api)
app.include_router(claims.router, prefix=api)
app.include_router(notifications.router, prefix=api)
app.include_router(regulatory.router, prefix=api)
app.include_router(admin.router, prefix=api)
app.include_router(doctor_portal.router, prefix=api)
app.include_router(files.router, prefix=api)
app.include_router(patient_portal.router, prefix=api)
app.include_router(video_ws.router)


@app.get("/health")
async def health():
    return {"status": "ok", "app": settings.APP_NAME}
