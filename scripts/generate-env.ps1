# ═══════════════════════════════════════════════════════════════════════
#  LibrairiePro — Generate .env file with strong random secrets
#  Usage:  .\scripts\generate-env.ps1
#          .\scripts\generate-env.ps1 -PreserveJwt
# ═══════════════════════════════════════════════════════════════════════

param(
    [switch]$PreserveJwt,
    [switch]$Force
)

$ErrorActionPreference = "Stop"
$ROOT = Split-Path -Parent $PSScriptRoot
$ENV_FILE = Join-Path $ROOT ".env"

Write-Host ""
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host "   LibrairiePro - Environment Setup" -ForegroundColor Cyan
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host ""

$oldJwt = $null

if ((Test-Path $ENV_FILE) -and (-not $Force)) {
    Write-Host "[WARN] .env already exists at: $ENV_FILE" -ForegroundColor Yellow
    $overwrite = Read-Host "Overwrite? This will INVALIDATE all current sessions. (yes/no)"
    if ($overwrite -ne "yes") {
        Write-Host "Cancelled." -ForegroundColor Red
        exit 0
    }
    if ($PreserveJwt) {
        $existing = Get-Content $ENV_FILE | Where-Object { $_ -match "^JWT_SECRET=" }
        if ($existing) {
            $oldJwt = ($existing -split "=", 2)[1]
            Write-Host "  [OK] Preserving existing JWT_SECRET" -ForegroundColor Green
        }
    }
}

function New-RandomSecret {
    param([int]$Bytes = 48)
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $data = New-Object byte[] $Bytes
    $rng.GetBytes($data)
    return [Convert]::ToBase64String($data).Replace("+", "A").Replace("/", "B").Replace("=", "")
}

function New-RandomPassword {
    param([int]$Length = 24)
    $chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $bytes = New-Object byte[] $Length
    $rng.GetBytes($bytes)
    $result = ""
    for ($i = 0; $i -lt $Length; $i++) {
        $result += $chars[$bytes[$i] % $chars.Length]
    }
    return $result
}

$jwtSecret = if ($PreserveJwt -and $oldJwt) { $oldJwt } else { New-RandomSecret 48 }
$dbPassword = New-RandomPassword 24

$envContent = @"
# =======================================================================
#  LibrairiePro - Environment Variables
#  Generated: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')
#  WARNING: DO NOT COMMIT THIS FILE TO GIT
# =======================================================================

# --- Database ---
DB_HOST=localhost
DB_PORT=5432
DB_NAME=librairiepro
DB_USER=librairiepro_app
DB_PASSWORD=$dbPassword

# --- Server ---
BACKEND_PORT=9090
SERVER_ADDRESS=0.0.0.0

# --- JWT ---
JWT_SECRET=$jwtSecret
JWT_EXPIRATION_MS=86400000

# --- CORS ---
CORS_ALLOWED_ORIGINS=http://localhost:9090,http://127.0.0.1:9090

# --- Login throttling ---
LOGIN_MAX_ATTEMPTS=5
LOGIN_LOCKOUT_MINUTES=15

# --- Backup ---
BACKUP_DIR=backups

# --- License ---
DEVCENTER_URL=https://api.elgoleadevl.com
APP_VERSION=1.0.0
HANDSHAKE_INTERVAL=60
OFFLINE_GRACE_DAYS=180
"@

Set-Content -Path $ENV_FILE -Value $envContent -Encoding UTF8

Write-Host ""
Write-Host "[OK] Environment file created:" -ForegroundColor Green
Write-Host "     $ENV_FILE" -ForegroundColor White
Write-Host ""
Write-Host "Summary:" -ForegroundColor Cyan
Write-Host "  JWT_SECRET  = $($jwtSecret.Substring(0,16))... ($($jwtSecret.Length) chars)" -ForegroundColor Gray
Write-Host "  DB_PASSWORD = $($dbPassword.Substring(0,8))... ($($dbPassword.Length) chars)" -ForegroundColor Gray
Write-Host ""
Write-Host "IMPORTANT:" -ForegroundColor Yellow
Write-Host "  1. .env is gitignored - never commit it" -ForegroundColor White
Write-Host "  2. Update PostgreSQL user password:" -ForegroundColor White
Write-Host "     ALTER USER librairiepro_app WITH PASSWORD '$dbPassword';" -ForegroundColor DarkGray
Write-Host "  3. Run backend with: .\scripts\run-with-env.ps1" -ForegroundColor White
Write-Host ""
