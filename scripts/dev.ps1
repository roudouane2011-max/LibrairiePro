# LibrairiePro - Development mode (hot-reload static files)
# Usage: .\scripts\dev.ps1

$ErrorActionPreference = "Stop"
$ROOT = Split-Path -Parent $PSScriptRoot
Set-Location $ROOT

Write-Host "Starting LibrairiePro in DEV mode..." -ForegroundColor Cyan
Write-Host "Static files served from src/main/resources/static (hot-reload)" -ForegroundColor Gray
Write-Host ""
Write-Host "Open: http://localhost:8080/login.html" -ForegroundColor Green
Write-Host ""

mvn -pl backend spring-boot:run
