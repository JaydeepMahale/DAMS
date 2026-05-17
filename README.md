# DAMS — Healthcare Appointment Management System

Full-stack healthcare platform with patient/doctor/admin portals, JWT authentication, PostgreSQL, S3 claim documents (MinIO locally), Celery notifications, and IRDAI/OECD/NAIC regulatory integrations.

## Tech stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, Vite, Tailwind CSS, React Router |
| Backend | FastAPI, SQLAlchemy 2 (async) |
| Database | PostgreSQL 16 |
| Auth | JWT access + refresh tokens |
| Storage | S3-compatible (MinIO in Docker) |
| Tasks | Celery + Redis |

## Quick start (Windows — recommended)

**The frontend requires the backend API on port 8000.** If you only run `npm start`, login fails with `ECONNREFUSED`.

### Option A — one command (opens 2 terminals)

```powershell
.\start-all.ps1
```

### Option B — two terminals

**Terminal 1 — Backend (start this first):**
```powershell
.\start-backend.ps1
```

**Terminal 2 — Frontend:**
```powershell
.\start-frontend.ps1
```

| URL | Service |
|-----|---------|
| http://localhost:5173 | Web app |
| http://127.0.0.1:8000/docs | API docs |

---

## Quick start (Docker)

```bash
docker compose up --build
```

| Service | URL |
|---------|-----|
| Web app | http://localhost:5173 |
| API docs | http://localhost:8000/docs |
| MinIO console | http://localhost:9001 (minioadmin / minioadmin) |

### Demo accounts (after seed)

| Role | Email | Password |
|------|-------|----------|
| Patient | patient@dams.health | Patient@123 |
| Doctor | doctor@dams.health | Doctor@123 |
| Admin | admin@dams.health | Admin@123 |

Seed runs automatically via the `seed` compose service. Re-run manually:

```bash
docker compose run --rm seed
```

## Local development (Windows — no Docker required)

Uses **SQLite** by default. Open **two terminals**:

**Terminal 1 — Backend:**
```powershell
.\start-backend.ps1
```
Or manually:
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip install -r requirements-local.txt
.\.venv\Scripts\uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

**Terminal 2 — Frontend:**
```powershell
.\start-frontend.ps1
```
Or manually:
```powershell
cd frontend
npm install --legacy-peer-deps
npm run dev
```

| URL | Service |
|-----|---------|
| http://localhost:5173 | React app (`npm start` or `npm run dev`) |
| http://127.0.0.1:8000/docs | API docs |

Demo data is seeded automatically on first backend start.

## Features

- **Patients**: book appointments, secure chat (`/patient/chat`), insurance claims with S3 uploads
- **Doctors**: schedule management, confirm/complete visits, messaging
- **Admins**: dashboard stats, claim status updates, regulatory data browser
- **Auth**: register/login, refresh token rotation
- **Regulatory**: IRDAI insurer registry, OECD health indicators, NAIC guidelines (with offline fallbacks)

## API overview

- `POST /api/v1/auth/login` — JWT tokens
- `POST /api/v1/auth/refresh` — refresh access token
- `GET /api/v1/doctors` — list doctors
- `GET|POST /api/v1/appointments` — appointments
- `GET|POST /api/v1/chat/threads/{id}/messages` — messaging
- `GET|POST /api/v1/claims` — claims + document upload
- `GET /api/v1/regulatory/*` — IRDAI/OECD/NAIC data

## Production notes

1. Set a strong `SECRET_KEY` and use HTTPS.
2. Replace MinIO with AWS S3 (unset `S3_ENDPOINT_URL`).
3. Configure real email/SMS in Celery tasks.
4. Run migrations with Alembic for schema changes.

## Project structure

```
DAMS/
├── backend/          # FastAPI application
├── frontend/         # React + Tailwind SPA
└── docker-compose.yml
```
