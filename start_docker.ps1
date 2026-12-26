$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot backend)
if (!$env:COMPLICHECK_JWT_SECRET -or $env:COMPLICHECK_JWT_SECRET.Length -lt 32) { throw 'Set COMPLICHECK_JWT_SECRET to a random secret of at least 32 characters.' }
if (!$env:POSTGRES_PASSWORD) { throw 'Set POSTGRES_PASSWORD to a strong URL-safe password.' }
docker compose up --build
if ($LASTEXITCODE) { throw 'Docker startup failed' }
