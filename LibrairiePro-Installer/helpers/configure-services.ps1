<#
.SYNOPSIS
    Configure Windows services (PostgreSQL + LibrairiePro) for reliable auto-start.
.DESCRIPTION
    Runs after installation:
      - Sets both services to Automatic startup
      - Enables auto-recovery (restart on failure) with exponential backoff
      - Creates a Scheduled Task that ensures services are running on every user logon
    Requires Administrator privileges (the installer already runs elevated).
#>
param(
    [string]$PostgresServiceName = "postgresql-x64-18",
    [string]$BackendServiceName = "LibrairieProBackend",
    [string]$TaskName = "LibrairiePro Startup"
)

$ErrorActionPreference = "Continue"

Write-Host "[configure-services] Starting..."

# ─── Step 1: Verify services exist ───
$pgSvc = Get-Service -Name $PostgresServiceName -ErrorAction SilentlyContinue
$beSvc = Get-Service -Name $BackendServiceName -ErrorAction SilentlyContinue

if (-not $pgSvc) {
    Write-Host "[configure-services] WARNING: PostgreSQL service '$PostgresServiceName' not found"
}
if (-not $beSvc) {
    Write-Host "[configure-services] WARNING: Backend service '$BackendServiceName' not found"
}

# ─── Step 2: Set services to Automatic startup ───
Write-Host "[configure-services] Setting services to Automatic startup..."

if ($pgSvc) {
    try {
        Set-Service -Name $PostgresServiceName -StartupType Automatic -ErrorAction Stop
        Write-Host "[configure-services]   [OK] $PostgresServiceName -> Automatic"
    } catch {
        Write-Host "[configure-services]   [FAIL] $PostgresServiceName : $($_.Exception.Message)"
    }
}

if ($beSvc) {
    try {
        Set-Service -Name $BackendServiceName -StartupType Automatic -ErrorAction Stop
        if ($pgSvc) {
            & sc.exe config $BackendServiceName depend= $PostgresServiceName | Out-Null
            Write-Host "[configure-services]   [OK] $BackendServiceName depends on $PostgresServiceName"
        }
        Write-Host "[configure-services]   [OK] $BackendServiceName -> Automatic"
    } catch {
        Write-Host "[configure-services]   [FAIL] $BackendServiceName : $($_.Exception.Message)"
    }
}

# ─── Step 3: Configure failure recovery ───
Write-Host "[configure-services] Configuring failure recovery..."
$failureAction = "restart/5000/restart/10000/restart/30000"

if ($pgSvc) {
    & sc.exe failure $PostgresServiceName reset= 86400 actions= $failureAction | Out-Null
    Write-Host "[configure-services]   [OK] $PostgresServiceName recovery set (5s/10s/30s)"
}
if ($beSvc) {
    & sc.exe failure $BackendServiceName reset= 86400 actions= $failureAction | Out-Null
    Write-Host "[configure-services]   [OK] $BackendServiceName recovery set (5s/10s/30s)"
}

# ─── Step 4: Create Scheduled Task for auto-start on logon ───
Write-Host "[configure-services] Creating Scheduled Task for auto-start on logon..."

try {
    # Remove existing task (if upgrading)
    Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false -ErrorAction SilentlyContinue

    $psExe = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"
    $script = "Start-Service '$PostgresServiceName' -ErrorAction SilentlyContinue; " +
              "Start-Sleep -Seconds 3; " +
              "Start-Service '$BackendServiceName' -ErrorAction SilentlyContinue"

    $action = New-ScheduledTaskAction `
        -Execute $psExe `
        -Argument "-WindowStyle Hidden -NonInteractive -ExecutionPolicy Bypass -Command `"$script`""

    $trigger = New-ScheduledTaskTrigger -AtLogOn

    $principal = New-ScheduledTaskPrincipal `
        -UserId "SYSTEM" `
        -LogonType ServiceAccount `
        -RunLevel Highest

    $settings = New-ScheduledTaskSettingsSet `
        -AllowStartIfOnBatteries `
        -DontStopIfGoingOnBatteries `
        -StartWhenAvailable `
        -ExecutionTimeLimit (New-TimeSpan -Minutes 5) `
        -RestartCount 3 `
        -RestartInterval (New-TimeSpan -Minutes 1)

    Register-ScheduledTask `
        -TaskName $TaskName `
        -Action $action `
        -Trigger $trigger `
        -Principal $principal `
        -Settings $settings `
        -Description "Starts LibrairiePro and PostgreSQL services on user logon" `
        -Force | Out-Null

    Write-Host "[configure-services]   [OK] Scheduled Task '$TaskName' created"
} catch {
    Write-Host "[configure-services]   [FAIL] Could not create Scheduled Task: $($_.Exception.Message)"
}

# ─── Step 5: Verification ───
Write-Host "[configure-services] Verifying..."
Get-Service $PostgresServiceName, $BackendServiceName -ErrorAction SilentlyContinue |
    Format-Table Name, Status, StartType -AutoSize | Out-String | Write-Host

Write-Host "[configure-services] DONE"
exit 0
