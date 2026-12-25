# LibrairiePro - Install as Windows Service (via WinSW)
# Usage: Run as Administrator
#   .\scripts\install-service.ps1

#Requires -RunAsAdministrator

$ErrorActionPreference = "Stop"
$ROOT = Split-Path -Parent $PSScriptRoot
$ROOT = (Resolve-Path $ROOT).Path

$SERVICE_NAME = "LibrairieProBackend"
$SERVICE_DISPLAY = "LibrairiePro Backend"
$SERVICE_DESC = "Multi-service library management system"
$JAR = Join-Path $ROOT "backend\target\librairiepro-backend.jar"
$WINSW_URL = "https://github.com/winsw/winsw/releases/download/v3.0.0-alpha.11/WinSW-x64.exe"
$WINSW_DIR = Join-Path $ROOT "deploy\service"
$WINSW_EXE = Join-Path $WINSW_DIR "LibrairieProService.exe"
$WINSW_XML = Join-Path $WINSW_DIR "LibrairieProService.xml"

if (-not (Test-Path $JAR)) {
    Write-Host "JAR not found. Run build.ps1 first." -ForegroundColor Red
    exit 1
}

Write-Host "`n=== Installing LibrairiePro Windows Service ===" -ForegroundColor Cyan

# Ensure folder
New-Item -ItemType Directory -Path $WINSW_DIR -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $ROOT "deploy\logs") -Force | Out-Null

# Download WinSW if not present
if (-not (Test-Path $WINSW_EXE)) {
    Write-Host "Downloading WinSW..." -ForegroundColor Yellow
    Invoke-WebRequest -Uri $WINSW_URL -OutFile $WINSW_EXE -UseBasicParsing
}

# Find java.exe
$javaPath = (Get-Command java).Source
Write-Host "Using Java: $javaPath" -ForegroundColor Gray

# Create XML config
$xml = @"
<service>
  <id>$SERVICE_NAME</id>
  <name>$SERVICE_DISPLAY</name>
  <description>$SERVICE_DESC</description>
  <executable>$javaPath</executable>
  <arguments>-jar "$JAR"</arguments>
  <workingdirectory>$ROOT</workingdirectory>
  <logmode>rotate</logmode>
  <logpath>$ROOT\deploy\logs</logpath>
  <onfailure action="restart" delay="10 sec"/>
  <onfailure action="restart" delay="30 sec"/>
  <startmode>Automatic</startmode>
  <delayedAutoStart>true</delayedAutoStart>
</service>
"@
Set-Content -Path $WINSW_XML -Value $xml -Encoding UTF8

# Stop existing service if any
Write-Host "Stopping existing service (if any)..." -ForegroundColor Gray
& $WINSW_EXE stop 2>$null | Out-Null
& $WINSW_EXE uninstall 2>$null | Out-Null
Start-Sleep -Seconds 2

# Install and start
Write-Host "Installing service..." -ForegroundColor Cyan
& $WINSW_EXE install
Start-Sleep -Seconds 2

Write-Host "Starting service..." -ForegroundColor Cyan
& $WINSW_EXE start
Start-Sleep -Seconds 40

# Verify
$svc = Get-Service -Name $SERVICE_NAME -ErrorAction SilentlyContinue
if ($svc) {
    Write-Host "`nService installed: $($svc.Status)" -ForegroundColor Green
} else {
    Write-Host "`nService installation failed" -ForegroundColor Red
}

# Health check
try {
    $r = Invoke-RestMethod "http://localhost:8080/api/health" -TimeoutSec 5
    Write-Host "Backend health: $($r.status)" -ForegroundColor Green
} catch {
    Write-Host "Backend not responding yet. Check logs: $ROOT\deploy\logs" -ForegroundColor Yellow
}

Write-Host "`nDone! Service will auto-start on system boot." -ForegroundColor Green
Write-Host "To stop:   deploy\service\LibrairieProService.exe stop" -ForegroundColor Gray
Write-Host "To start:  deploy\service\LibrairieProService.exe start" -ForegroundColor Gray
Write-Host "To remove: .\scripts\uninstall-service.ps1" -ForegroundColor Gray
