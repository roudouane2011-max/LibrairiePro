# ============================================================
# Prepare Package for LibrairiePro Modern Installer
# ============================================================

$ErrorActionPreference = "Stop"
$ROOT = Split-Path -Parent $PSScriptRoot

$INSTALLER_DIR = Join-Path $ROOT "LibrairiePro-Installer"
$PACKAGE_DIR = Join-Path $INSTALLER_DIR "package"
$ASSETS_DIR = Join-Path $INSTALLER_DIR "assets"
$OUTPUT_DIR = Join-Path $INSTALLER_DIR "Output"

Write-Host "Creating directories..." -ForegroundColor Cyan
New-Item -ItemType Directory -Path $PACKAGE_DIR -Force | Out-Null
New-Item -ItemType Directory -Path $ASSETS_DIR -Force | Out-Null
New-Item -ItemType Directory -Path $OUTPUT_DIR -Force | Out-Null

# 1. Copy desktop published files
Write-Host "Copying desktop published files to package root..." -ForegroundColor Cyan
$desktopPub = Join-Path $ROOT "desktop\LibrairiePro.Desktop\bin\Release\net8.0-windows\win-x64\publish"
if (-not (Test-Path $desktopPub)) {
    throw "Desktop publish folder not found at $desktopPub"
}
Copy-Item -Path (Join-Path $desktopPub "*") -Destination $PACKAGE_DIR -Recurse -Force
$desktopDir = Join-Path $PACKAGE_DIR "desktop"
New-Item -ItemType Directory -Path $desktopDir -Force | Out-Null
Copy-Item -Path (Join-Path $desktopPub "*") -Destination $desktopDir -Recurse -Force

# 2. Copy backend JAR
Write-Host "Copying backend JAR..." -ForegroundColor Cyan
$serverDir = Join-Path $PACKAGE_DIR "server"
New-Item -ItemType Directory -Path $serverDir -Force | Out-Null

$backendJar = Join-Path $ROOT "backend\target\librairiepro-backend.jar"
if (-not (Test-Path $backendJar)) {
    throw "Backend JAR not found at $backendJar"
}
Copy-Item -Path $backendJar -Destination $serverDir -Force
Copy-Item -Path $backendJar -Destination $PACKAGE_DIR -Force

# Copy service wrapper if present
$serviceExe = Join-Path $INSTALLER_DIR "payload\server\LibrairieProService.exe"
$serviceXml = Join-Path $INSTALLER_DIR "payload\server\LibrairieProService.xml"
if (Test-Path $serviceExe) { Copy-Item $serviceExe -Destination $serverDir -Force }
if (Test-Path $serviceXml) { Copy-Item $serviceXml -Destination $serverDir -Force }

# 3. Copy extracted JRE to package\jre
Write-Host "Copying JRE runtime..." -ForegroundColor Cyan
$jreSrc = Join-Path $INSTALLER_DIR "payload\jre_temp\jdk-21.0.12.1+1-jre"
$jreDest = Join-Path $PACKAGE_DIR "jre"
if (Test-Path $jreSrc) {
    if (Test-Path $jreDest) { Remove-Item $jreDest -Recurse -Force }
    Copy-Item -Path $jreSrc -Destination $jreDest -Recurse -Force
} else {
    Write-Warning "JRE temp source not found at $jreSrc"
}

# 4. Copy app icon to assets\LibrairiePro.ico
Write-Host "Copying icon..." -ForegroundColor Cyan
$iconSrc = Join-Path $ROOT "desktop\LibrairiePro.Desktop\app.ico"
if (Test-Path $iconSrc) {
    Copy-Item -Path $iconSrc -Destination (Join-Path $ASSETS_DIR "LibrairiePro.ico") -Force
}

# 5. Also sync payload directory inside LibrairiePro-Installer
Write-Host "Syncing LibrairiePro-Installer/payload..." -ForegroundColor Cyan
$payloadServer = Join-Path $INSTALLER_DIR "payload\server"
$payloadDesktop = Join-Path $INSTALLER_DIR "payload\desktop"
New-Item -ItemType Directory -Path $payloadServer -Force | Out-Null
New-Item -ItemType Directory -Path $payloadDesktop -Force | Out-Null
Copy-Item -Path $backendJar -Destination (Join-Path $payloadServer "librairiepro-backend.jar") -Force
Copy-Item -Path (Join-Path $desktopPub "*") -Destination $payloadDesktop -Recurse -Force

Write-Host "Package prepared successfully!" -ForegroundColor Green
Get-ChildItem $PACKAGE_DIR | Select-Object Name, Length
