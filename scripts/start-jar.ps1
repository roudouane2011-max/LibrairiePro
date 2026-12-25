# LibrairiePro - Start JAR (production mode)
# Usage: .\scripts\start-jar.ps1

$ErrorActionPreference = "Stop"
$ROOT = Split-Path -Parent $PSScriptRoot
$targetDir = Join-Path $ROOT "backend\target"

$jar = Get-ChildItem "$targetDir\*.jar" -ErrorAction SilentlyContinue |
       Where-Object { $_.Name -notlike "*.original" } |
       Select-Object -First 1

if (-not $jar) {
    Write-Host "JAR not found. Building..." -ForegroundColor Yellow
    & "$PSScriptRoot\build.ps1"
    $jar = Get-ChildItem "$targetDir\*.jar" -ErrorAction SilentlyContinue |
           Where-Object { $_.Name -notlike "*.original" } |
           Select-Object -First 1
}

Write-Host "Starting LibrairiePro from JAR: $($jar.Name)" -ForegroundColor Cyan
java -jar $jar.FullName
