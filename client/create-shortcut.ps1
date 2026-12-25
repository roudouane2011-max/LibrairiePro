# =======================================================================
#  LibrairiePro — Create desktop shortcut for the client launcher
#  Works from any location — no hardcoded paths.
# =======================================================================

$ErrorActionPreference = "Stop"

# Resolve the folder this script lives in (works for any location)
$clientDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$vbsPath = Join-Path $clientDir "LibrairiePro.vbs"

if (-not (Test-Path $vbsPath)) {
    Write-Host "[ERROR] LibrairiePro.vbs not found in: $clientDir" -ForegroundColor Red
    Write-Host "        Make sure all client files are in the same folder." -ForegroundColor Yellow
    exit 1
}

$desktop = [Environment]::GetFolderPath("Desktop")
$shortcutPath = Join-Path $desktop "LibrairiePro.lnk"

# Create shortcut
$WshShell = New-Object -ComObject WScript.Shell
$Shortcut = $WshShell.CreateShortcut($shortcutPath)
$Shortcut.TargetPath = $vbsPath
$Shortcut.WorkingDirectory = $clientDir
$icoPath = Join-Path $clientDir "app.ico"
if (Test-Path $icoPath) {
    $Shortcut.IconLocation = $icoPath
} else {
    $Shortcut.IconLocation = "shell32.dll,13"
}
$Shortcut.Description = "LibrairiePro — POS & Library Management System"
$Shortcut.Save()

Write-Host ""
Write-Host "[OK] Desktop shortcut created:" -ForegroundColor Green
Write-Host "     $shortcutPath" -ForegroundColor Gray

# Optional: Add to Windows startup
$response = Read-Host "`nAdd to Windows startup? (y/N)"
if ($response -eq "y" -or $response -eq "Y") {
    $startup = [Environment]::GetFolderPath("Startup")
    Copy-Item $shortcutPath (Join-Path $startup "LibrairiePro.lnk") -Force
    Write-Host "[OK] Added to Windows startup" -ForegroundColor Green
}
