# LibrairiePro - Restore Database from backup
# Usage: .\scripts\restore-db.ps1 -BackupFile "backups\librairiepro_20261013_120000.sql"

param(
    [Parameter(Mandatory=$true)]
    [string]$BackupFile
)

$ErrorActionPreference = "Stop"
$ROOT = Split-Path -Parent $PSScriptRoot
$ROOT = (Resolve-Path $ROOT).Path

$psql = "C:\Program Files\PostgreSQL\18\bin\psql.exe"

if (-not (Test-Path $psql)) {
    Write-Host "psql not found at $psql" -ForegroundColor Red
    exit 1
}

if (-not (Test-Path $BackupFile)) {
    $BackupFile = Join-Path $ROOT $BackupFile
}

if (-not (Test-Path $BackupFile)) {
    Write-Host "Backup file not found: $BackupFile" -ForegroundColor Red
    exit 1
}

Write-Host "`n========================================" -ForegroundColor Yellow
Write-Host " WARNING: This will REPLACE the current database!" -ForegroundColor Yellow
Write-Host "========================================`n" -ForegroundColor Yellow

Write-Host "Backup file: $BackupFile" -ForegroundColor Cyan
Write-Host ""
$confirm = Read-Host "Type 'YES' to continue"

if ($confirm -ne "YES") {
    Write-Host "Cancelled." -ForegroundColor Red
    exit 0
}

Write-Host "`nMake sure the backend is STOPPED before continuing." -ForegroundColor Yellow
$stop = Read-Host "Is the backend stopped? (yes/no)"

if ($stop -ne "yes") {
    Write-Host "Please stop the backend first (Stop-Process java)." -ForegroundColor Red
    exit 1
}

$env:PGPASSWORD = "CHANGE_ME"

Write-Host "`n[1/2] Dropping and recreating database..." -ForegroundColor Cyan
& $psql -U postgres -d postgres -c "DROP DATABASE IF EXISTS librairiepro;"
& $psql -U postgres -d postgres -c "CREATE DATABASE librairiepro;"

Write-Host "`n[2/2] Restoring from backup..." -ForegroundColor Cyan
& $psql -U postgres -d librairiepro -f $BackupFile

$env:PGPASSWORD = $null

Write-Host "`nRestore complete. Start the backend again." -ForegroundColor Green
