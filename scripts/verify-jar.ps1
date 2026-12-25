# =======================================================================
#  LibrairiePro — Verify JAR contents
#  Usage:  .\scripts\verify-jar.ps1
# =======================================================================

$ErrorActionPreference = "Stop"
$ROOT = Split-Path -Parent $PSScriptRoot
$jarPath = Join-Path $ROOT "backend\target\librairiepro-backend.jar"

if (-not (Test-Path $jarPath)) {
    Write-Host "❌ JAR not found: $jarPath" -ForegroundColor Red
    Write-Host "   Run .\scripts\build.ps1 first" -ForegroundColor Yellow
    exit 1
}

Add-Type -AssemblyName System.IO.Compression.FileSystem
$jar = [System.IO.Compression.ZipFile]::OpenRead($jarPath)

$checkFiles = @(
    "BOOT-INF/classes/static/index.html",
    "BOOT-INF/classes/static/login.html",
    "BOOT-INF/classes/static/dashboard.html",
    "BOOT-INF/classes/static/pos.html",
    "BOOT-INF/classes/static/assets/js/api.js",
    "BOOT-INF/classes/static/assets/js/auth.js",
    "BOOT-INF/classes/static/assets/js/layout.js",
    "BOOT-INF/classes/static/assets/js/pos.js",
    "BOOT-INF/classes/static/assets/css/main.css",
    "BOOT-INF/classes/application.yml",
    "BOOT-INF/classes/db/migration/V33__sale_items_unit_cost.sql",
    "BOOT-INF/classes/com/librairiepro/LibrairieApplication.class"
)

$pass = 0
$fail = 0

Write-Host "`n═══════════════════════════════════════" -ForegroundColor Cyan
Write-Host "  JAR CONTENT VERIFICATION" -ForegroundColor Cyan
Write-Host "═══════════════════════════════════════" -ForegroundColor Cyan

foreach ($cf in $checkFiles) {
    $entry = $jar.Entries | Where-Object { $_.FullName -eq $cf }
    if ($entry) {
        Write-Host "  ✅ $cf ($($entry.Length) bytes)" -ForegroundColor Green
        $pass++
    } else {
        Write-Host "  ❌ MISSING: $cf" -ForegroundColor Red
        $fail++
    }
}

$jar.Dispose()

Write-Host ""
Write-Host "Result: $pass passed, $fail missing" -ForegroundColor $(if ($fail -eq 0) { "Green" } else { "Red" })
Write-Host ""
