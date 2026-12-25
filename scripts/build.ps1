# =======================================================================
#  LibrairiePro — Build production JAR
#  Usage:  .\scripts\build.ps1
# =======================================================================

$ErrorActionPreference = "Stop"
$ROOT = Split-Path -Parent $PSScriptRoot
Set-Location $ROOT

Write-Host "`n═══════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "  BUILDING LIBRAIRIEPRO BACKEND" -ForegroundColor Cyan
Write-Host "═══════════════════════════════════════════" -ForegroundColor Cyan

# 1. Build
Write-Host "`n[1/3] Running Maven..." -ForegroundColor Yellow
$env:MAVEN_OPTS = "-Xmx512m"
mvn clean package -DskipTests -q
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Maven build failed" -ForegroundColor Red
    exit 1
}

# 2. Locate JAR
$targetDir = Join-Path $ROOT "backend\target"
$jar = Get-ChildItem "$targetDir\*.jar" -ErrorAction SilentlyContinue |
       Where-Object { $_.Name -notlike "*.original" } |
       Select-Object -First 1

if (-not $jar) {
    Write-Host "❌ JAR not found in $targetDir" -ForegroundColor Red
    exit 1
}

# 3. Verify + hash
Write-Host "`n[2/3] Verifying JAR..." -ForegroundColor Yellow
$sizeMb = [math]::Round($jar.Length / 1MB, 2)
$hash = (Get-FileHash $jar.FullName -Algorithm SHA256).Hash

# Basic sanity: JAR must be > 40 MB (contains all static assets + dependencies)
if ($jar.Length -lt 40MB) {
    Write-Host "⚠️  JAR is smaller than expected ($sizeMb MB). Missing resources?" -ForegroundColor Yellow
}

Write-Host "`n[3/3] Writing SHA-256..." -ForegroundColor Yellow
$shaFile = "$($jar.FullName).sha256"
"$hash *$($jar.Name)" | Out-File $shaFile -Encoding ASCII

Write-Host ""
Write-Host "═══════════════════════════════════════════" -ForegroundColor Green
Write-Host "  BUILD SUCCESS" -ForegroundColor Green
Write-Host "═══════════════════════════════════════════" -ForegroundColor Green
Write-Host "  JAR:     $($jar.FullName)" -ForegroundColor White
Write-Host "  Size:    $sizeMb MB" -ForegroundColor Gray
Write-Host "  SHA-256: $hash" -ForegroundColor Gray
Write-Host "  Run:     java -jar `"$($jar.FullName)`"" -ForegroundColor Cyan
Write-Host ""
