$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
Push-Location backend
try {
    if (!(Test-Path .venv/Scripts/python.exe)) { python -m venv .venv; if ($LASTEXITCODE) { throw 'venv creation failed' } }
    if (!(Test-Path .env)) { Copy-Item .env.example .env }
    .\.venv\Scripts\python.exe -m pip install -r requirements.txt
    if ($LASTEXITCODE) { throw 'Backend installation failed' }
} finally { Pop-Location }
Push-Location frontend
try {
    if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
    npm ci
    if ($LASTEXITCODE) { throw 'Frontend installation failed' }
} finally { Pop-Location }
Start-Process powershell -WorkingDirectory (Join-Path $PSScriptRoot backend) -ArgumentList '-NoExit','-Command','.\.venv\Scripts\python.exe run.py'
Start-Process powershell -WorkingDirectory (Join-Path $PSScriptRoot frontend) -ArgumentList '-NoExit','-Command','npm run dev -- --port 5173 --strictPort'
