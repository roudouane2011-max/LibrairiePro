# LibrairiePro - Uninstall Windows Service
# Run as Administrator
#   .\scripts\uninstall-service.ps1

#Requires -RunAsAdministrator

$ErrorActionPreference = "SilentlyContinue"
$ROOT = Split-Path -Parent $PSScriptRoot
$WINSW_EXE = Join-Path $ROOT "deploy\service\LibrairieProService.exe"

if (-not (Test-Path $WINSW_EXE)) {
    Write-Host "Service not installed" -ForegroundColor Yellow
    exit 0
}

Write-Host "Stopping service..." -ForegroundColor Cyan
& $WINSW_EXE stop

Write-Host "Uninstalling service..." -ForegroundColor Cyan
& $WINSW_EXE uninstall

Write-Host "Done!" -ForegroundColor Green
