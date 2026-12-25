@echo off
setlocal

set "APP=%~1"
set "TMP_DIR=%~2"

if exist "%APP%\jre\bin\java.exe" (
    echo [INFO] Java 21 JRE already present at: %APP%\jre
    exit /b 0
)

echo [INFO] Extracting Java 21 JRE from archive...
powershell -NoProfile -ExecutionPolicy Bypass -Command "Expand-Archive -Path '%TMP_DIR%\jre21.zip' -DestinationPath '%APP%' -Force"

if errorlevel 1 (
    echo [ERROR] Failed to extract jre21.zip
    exit /b 1
)

if not exist "%APP%\jre" mkdir "%APP%\jre"
for /d %%D in ("%APP%\jdk-21*") do (
    xcopy /s /e /y /q "%%D\*" "%APP%\jre\" >nul 2>&1
    rmdir /s /q "%%D" >nul 2>&1
)

if not exist "%APP%\jre\bin\java.exe" (
    echo [ERROR] JRE extraction failed - java.exe not found at %APP%\jre\bin\java.exe
    exit /b 1
)

echo [INFO] JRE successfully initialized at: %APP%\jre
exit /b 0
