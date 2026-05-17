# Start DAMS backend + frontend (two windows)
$root = $PSScriptRoot

Write-Host "Launching DAMS Healthcare App..."
Write-Host ""

# Backend in new window
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-ExecutionPolicy", "Bypass",
    "-File", "$root\start-backend.ps1"
)

Start-Sleep -Seconds 4

# Frontend in this window
& "$root\start-frontend.ps1"
