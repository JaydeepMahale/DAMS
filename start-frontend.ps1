$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot\frontend

if (-not (Test-Path node_modules)) {
    Write-Host "Installing npm packages..."
    npm install --legacy-peer-deps
}

# Wait for backend (max 30s)
Write-Host "Waiting for backend on http://127.0.0.1:8000 ..."
$ready = $false
for ($i = 0; $i -lt 30; $i++) {
    try {
        $r = Invoke-WebRequest -Uri "http://127.0.0.1:8000/health" -UseBasicParsing -TimeoutSec 2
        if ($r.StatusCode -eq 200) {
            $ready = $true
            break
        }
    } catch {
        Start-Sleep -Seconds 1
    }
}

if (-not $ready) {
    Write-Host ""
    Write-Host "WARNING: Backend is not running!" -ForegroundColor Red
    Write-Host "Open another terminal and run:  .\start-backend.ps1" -ForegroundColor Yellow
    Write-Host "Login will fail with ECONNREFUSED until the API is up." -ForegroundColor Yellow
    Write-Host ""
} else {
    Write-Host "Backend is ready." -ForegroundColor Green
}

Write-Host "Starting frontend at http://localhost:5173 ..."
npm run dev
