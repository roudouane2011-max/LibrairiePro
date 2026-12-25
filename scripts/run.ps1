# LibrairiePro - Run backend
# Usage: .\scripts\run.ps1

$ErrorActionPreference = "Stop"
$ROOT = Split-Path -Parent $PSScriptRoot
Set-Location $ROOT

Write-Host "Starting LibrairiePro Backend..." -ForegroundColor Cyan
Write-Host "Working dir: $ROOT" -ForegroundColor Gray
Write-Host ""

mvn -pl backend spring-boot:run
