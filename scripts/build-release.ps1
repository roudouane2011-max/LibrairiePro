# ============================================================
# LibrairiePro - Commercial Release Build Script
# Publisher: EL GOLEA DEV (El Meniaa, Algeria)
# Support: 00213542562194
# ============================================================

$ErrorActionPreference = "Stop"
$ROOT = Split-Path -Parent $PSScriptRoot
Set-Location $ROOT

$RELEASE_DIR = Join-Path $ROOT "release"
$INSTALLER_DIR = Join-Path $ROOT "LibrairiePro-Installer"
$ISCC = "C:\Program Files\Inno Setup 7\ISCC.exe"

Write-Host "=========================================================" -ForegroundColor Cyan
Write-Host "   BUILDING LIBRAIRIEPRO COMMERCIAL RELEASE              " -ForegroundColor Cyan
Write-Host "=========================================================" -ForegroundColor Cyan

# 1. Build Spring Boot Backend JAR
Write-Host "`n[1/4] Building Spring Boot Backend..." -ForegroundColor Yellow
$env:MAVEN_OPTS = "-Xmx512m"
& mvn clean package -f (Join-Path $ROOT "pom.xml") -DskipTests -q
if ($LASTEXITCODE -ne 0) { throw "Maven build failed" }

$sourceJar = Join-Path $ROOT "backend\target\librairiepro-backend.jar"
if (-not (Test-Path $sourceJar)) { throw "Backend JAR not found at $sourceJar" }
$jarSize = [math]::Round((Get-Item $sourceJar).Length / 1MB, 2)
Write-Host "      Backend JAR built: $jarSize MB" -ForegroundColor Green

# 2. Build & Publish .NET Desktop App
Write-Host "`n[2/4] Publishing Desktop App (WebView2)..." -ForegroundColor Yellow
$desktopCsproj = Join-Path $ROOT "desktop\LibrairiePro.Desktop\LibrairiePro.Desktop.csproj"
$desktopPub = Join-Path $ROOT "desktop\LibrairiePro.Desktop\bin\Release\net8.0-windows\win-x64\publish"
& dotnet publish $desktopCsproj -c Release -r win-x64 --self-contained false -o $desktopPub
if ($LASTEXITCODE -ne 0) { throw "Dotnet publish failed" }
Write-Host "      Desktop payload successfully published" -ForegroundColor Green

# 3. Prepare Package Payload
Write-Host "`n[3/4] Preparing Installer Payload Package..." -ForegroundColor Yellow
& powershell -ExecutionPolicy Bypass -File (Join-Path $ROOT "scripts\prepare-package.ps1")
if ($LASTEXITCODE -ne 0) { throw "Prepare-package failed" }

# 4. Compile Inno Setup Installer
Write-Host "`n[4/4] Compiling Modern Inno Setup Installer..." -ForegroundColor Yellow
if (-not (Test-Path $ISCC)) { throw "Inno Setup compiler not found at $ISCC" }

$issFile = Join-Path $INSTALLER_DIR "setup.iss"
if (-not (Test-Path $issFile)) { throw "Installer ISS file not found at $issFile" }

& $ISCC $issFile
if ($LASTEXITCODE -ne 0) { throw "ISCC compilation failed" }

# 5. Verify Artifacts & Compute SHA-256
$versionMatch = Select-String -Path $issFile -Pattern '#define\s+MyAppVersion\s+"([^"]+)"'
$version = if ($versionMatch) { $versionMatch.Matches[0].Groups[1].Value } else { "1.0.1" }
$setupExeSource = Join-Path $INSTALLER_DIR "Output\LibrairiePro-Setup-Full-$version.exe"
if (-not (Test-Path $setupExeSource)) { throw "Setup executable not found at $setupExeSource" }

New-Item -ItemType Directory -Path $RELEASE_DIR -Force | Out-Null
$setupExeRelease = Join-Path $RELEASE_DIR "LibrairiePro-Setup-Full-$version.exe"
Copy-Item $setupExeSource $setupExeRelease -Force

$exeItem = Get-Item $setupExeRelease
$exeSizeMb = [math]::Round($exeItem.Length / 1MB, 2)
$hash = (Get-FileHash -Path $setupExeRelease -Algorithm SHA256).Hash

$shaFile1 = Join-Path $RELEASE_DIR "LibrairiePro-Setup-$version.exe.sha256"
$shaFile2 = Join-Path $INSTALLER_DIR "Output\LibrairiePro-Setup-$version.exe.sha256"
Set-Content -Path $shaFile1 -Value "$hash *LibrairiePro-Setup-$version.exe" -Encoding UTF8
Set-Content -Path $shaFile2 -Value "$hash *LibrairiePro-Setup-$version.exe" -Encoding UTF8

Write-Host ""
Write-Host "=========================================================" -ForegroundColor Green
Write-Host "   BUILD SUCCESSFUL                                     " -ForegroundColor Green
Write-Host "=========================================================" -ForegroundColor Green
Write-Host "   Package:  $setupExeRelease" -ForegroundColor White
Write-Host "   Size:     $exeSizeMb MB ($($exeItem.Length) bytes)" -ForegroundColor White
Write-Host "   SHA-256:  $hash" -ForegroundColor White
Write-Host "=========================================================" -ForegroundColor Green

