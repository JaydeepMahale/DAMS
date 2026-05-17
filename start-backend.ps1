$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot\backend

if (-not (Test-Path .venv\Scripts\python.exe)) {
    Write-Host "Creating Python virtual environment..."
    python -m venv .venv
    .\.venv\Scripts\pip install --upgrade pip
    .\.venv\Scripts\pip install -r requirements-local.txt
}

if (-not (Test-Path .env)) {
    Copy-Item .env.example .env -ErrorAction SilentlyContinue
    if (-not (Test-Path .env)) {
        @"
DATABASE_URL=sqlite+aiosqlite:///./dams.db
SECRET_KEY=local-dev-secret-key
DEBUG=true
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174
S3_ENDPOINT_URL=
USE_LOCAL_FILE_STORAGE=true
CELERY_ENABLED=false
"@ | Set-Content .env
    }
}

# Free port 8000 if something stale is listening
$on8000 = Get-NetTCPConnection -LocalPort 8000 -ErrorAction SilentlyContinue
if ($on8000) {
    Write-Host "Port 8000 in use - stopping existing process (PID $($on8000.OwningProcess))..."
    Stop-Process -Id $on8000.OwningProcess -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 2
}

Write-Host "Starting API at http://127.0.0.1:8000 ..."
Write-Host "API docs: http://127.0.0.1:8000/docs"
.\.venv\Scripts\uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
