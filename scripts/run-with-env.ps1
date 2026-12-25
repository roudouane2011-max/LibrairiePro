# =======================================================================
#  LibrairiePro — Run backend with .env variables loaded
#  Usage:  .\scripts\run-with-env.ps1
# =======================================================================

# Ensure console displays UTF-8 correctly
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch {}
try { [Console]::InputEncoding  = [Text.Encoding]::UTF8 } catch {}
chcp 65001 | Out-Null

$ErrorActionPreference = "Stop"
$ROOT = Split-Path -Parent $PSScriptRoot
$ENV_FILE = Join-Path $ROOT ".env"

if (-not (Test-Path $ENV_FILE)) {
    Write-Host "[ERROR] .env not found. Run first:" -ForegroundColor Red
    Write-Host "   .\scripts\generate-env.ps1" -ForegroundColor Yellow
    exit 1
}

Write-Host "Loading environment from: $ENV_FILE" -ForegroundColor Cyan

$loaded = 0
Get-Content $ENV_FILE | Where-Object {
    $_ -and (-not $_.TrimStart().StartsWith("#")) -and ($_ -match "=")
} | ForEach-Object {
    $parts = $_ -split "=", 2
    $key = $parts[0].Trim()
    $value = $parts[1].Trim()
    [Environment]::SetEnvironmentVariable($key, $value, "Process")
    $loaded++
}

Write-Host "[OK] Loaded $loaded environment variable(s)" -ForegroundColor Green
Write-Host ""

Set-Location $ROOT
mvn -pl backend spring-boot:run "-Dspring-boot.run.jvmArguments=-Dfile.encoding=UTF-8 -Dconsole.encoding=UTF-8"
