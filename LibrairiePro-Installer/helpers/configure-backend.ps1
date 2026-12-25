<#
.SYNOPSIS
    Post-install configuration for LibrairiePro.
.DESCRIPTION
    Generates unique JWT and DB passwords per installation, updates the
    database user, and writes .env + WinSW XML files.
    Called by setup.iss during [Run] phase (after PostgreSQL + setup-db.bat).
#>
param(
    [Parameter(Mandatory=$true)][string]$InstallDir,
    [Parameter(Mandatory=$true)][string]$PostgresPassword,
    [string]$PsqlPath = "C:\Program Files\PostgreSQL\18\bin\psql.exe"
)

$ErrorActionPreference = "Stop"
$serverDir = Join-Path $InstallDir "server"

Write-Host "[configure-backend] InstallDir: $InstallDir"

# ─── 1. Generate JWT secret (48 bytes → 64 chars, base64 URL-safe) ───
$jwtBytes = New-Object byte[] 48
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($jwtBytes)
$jwtSecret = [Convert]::ToBase64String($jwtBytes).Replace("+","A").Replace("/","B").Replace("=","")

# ─── 2. Generate app DB password (24 chars, no ambiguous chars) ───
$chars = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$bytes = New-Object byte[] 24
$rng.GetBytes($bytes)
$appDbPass = ""
for ($i = 0; $i -lt 24; $i++) {
    $appDbPass += $chars[$bytes[$i] % $chars.Length]
}

# ─── 3. Update DB user password ───
Write-Host "[configure-backend] Setting librairiepro_app password in PostgreSQL..."
$env:PGPASSWORD = $PostgresPassword
try {
    & $PsqlPath -h localhost -U postgres -c "ALTER USER librairiepro_app WITH PASSWORD '$appDbPass';" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "ALTER USER failed (exit code $LASTEXITCODE)" }
    Write-Host "[configure-backend]   [OK] DB password updated"
} finally {
    $env:PGPASSWORD = $null
}

# ─── 4. Write .env ───
$envFile = Join-Path $serverDir ".env"
$envContent = @"
# =======================================================================
#  LibrairiePro - Server Environment
#  Generated: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')
#  DO NOT SHARE THIS FILE - it contains secrets.
# =======================================================================

DB_HOST=localhost
DB_PORT=5432
DB_NAME=librairiepro
DB_USER=librairiepro_app
DB_PASSWORD=$appDbPass

JWT_SECRET=$jwtSecret
JWT_EXPIRATION_MS=86400000

CORS_ALLOWED_ORIGINS=*

LOGIN_MAX_ATTEMPTS=5
LOGIN_LOCKOUT_MINUTES=15

BACKEND_PORT=9090
SERVER_ADDRESS=0.0.0.0

BACKUP_DIR=$(Join-Path $InstallDir "backups")
PG_DUMP_PATH=C:\Program Files\PostgreSQL\18\bin\pg_dump.exe
PSQL_PATH=C:\Program Files\PostgreSQL\18\bin\psql.exe

LOG_FILE=$(Join-Path $InstallDir "logs\librairiepro.log")

DEVCENTER_URL=https://api.elgoleadevl.com
APP_VERSION=1.0.1
HANDSHAKE_INTERVAL=60
OFFLINE_GRACE_DAYS=180
"@
Set-Content -Path $envFile -Value $envContent -Encoding UTF8
Write-Host "[configure-backend]   [OK] .env written"

# ─── 5. Generate WinSW XML from template ───
$templatePath = Join-Path $serverDir "LibrairieProService.xml.template"
$xmlPath = Join-Path $serverDir "LibrairieProService.xml"

if (-not (Test-Path $templatePath)) {
    throw "Template not found: $templatePath"
}

$template = Get-Content $templatePath -Raw
$template = $template.Replace("{{DB_PASSWORD}}", $appDbPass)
$template = $template.Replace("{{JWT_SECRET}}", $jwtSecret)
Set-Content -Path $xmlPath -Value $template -Encoding UTF8
Write-Host "[configure-backend]   [OK] WinSW XML generated"

# ─── 6. Hide .env from casual view (best effort) ───
try {
    (Get-Item $envFile).Attributes = 'Hidden'
} catch { }

Write-Host "[configure-backend] DONE"
exit 0
