@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

title LibrairiePro Client

echo.
echo ========================================
echo   LibrairiePro - Client Launcher
echo ========================================
echo.

REM ???? ??? ???????
set SCRIPT_DIR=%~dp0
set CONFIG_FILE=%SCRIPT_DIR%client-config.json

REM ?????? ?? ???? ??? ?????????
if not exist "%CONFIG_FILE%" (
    echo [ERROR] client-config.json not found in:
    echo         %SCRIPT_DIR%
    echo.
    pause
    exit /b 1
)

:read_config
for /f "usebackq tokens=*" %%a in (`powershell -NoProfile -Command "(Get-Content '%CONFIG_FILE%' -Raw | ConvertFrom-Json).serverUrl"`) do set SERVER_URL=%%a

if "%SERVER_URL%"=="" goto prompt_ip
if "%SERVER_URL%"=="http://SERVER_IP_HERE:9090" goto prompt_ip
goto test_conn

:prompt_ip
echo.
echo [?] يرجى إدخال عنوان IP الخاص بحاسوب المدير (الخادم):
echo     (مثال: 192.168.100.44 أو كما يظهر في صفحة الأجهزة والشبكة على جهاز المدير)
echo.
set /p USER_IP=">> IP: "
if "!USER_IP!"=="" goto prompt_ip

REM Remove http:// and trailing port if typed
set USER_IP=!USER_IP:http://=!
set USER_IP=!USER_IP::9090=!
set USER_IP=!USER_IP:/=!

set SERVER_URL=http://!USER_IP!:9090
powershell -NoProfile -Command "$cfg = Get-Content '%CONFIG_FILE%' -Raw | ConvertFrom-Json; $cfg.serverUrl = '!SERVER_URL!'; $cfg | ConvertTo-Json | Set-Content '%CONFIG_FILE%'"
echo.
echo [OK] تم حفظ العنوان: !SERVER_URL!
echo.

:test_conn
echo Server URL: !SERVER_URL!
echo جاري فحص الاتصال بحاسوب المدير...
powershell -NoProfile -Command "try { $r = Invoke-WebRequest '!SERVER_URL!/api/health' -UseBasicParsing -TimeoutSec 4; exit 0 } catch { exit 1 }"

if errorlevel 1 (
    echo.
    echo =========================================================
    echo [خطأ] تعذر الاتصال بحاسوب المدير على العنوان:
    echo        !SERVER_URL!
    echo.
    echo يرجى التأكد من الآتي:
    echo  1. حاسوب المدير يعمل وبرنامج LibrairiePro قيد التشغيل.
    echo  2. حاسوب البيع وحاسوب المدير متصلان بنفس الشبكة المحلية (راوتر واحد).
    echo  3. التأكد من كتابة عنوان الـ IP الصحيح لحاسوب المدير.
    echo =========================================================
    echo.
    set /p RETRY="هل ترغب في تغيير عنوان الـ IP؟ (y/N): "
    if /i "!RETRY!"=="y" goto prompt_ip
    pause
    exit /b 1
)

echo [OK] تم الاتصال بالسيرفر بنجاح!
echo.

REM ????? ?? ?????????
set CHROME=
set EDGE=

if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe
if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe
if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" set CHROME=%LocalAppData%\Google\Chrome\Application\chrome.exe

if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe
if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set EDGE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe

REM ??? ??????? ?? ??? Application
echo Launching LibrairiePro...

if not "%CHROME%"=="" (
    echo Using Chrome
    start "" "%CHROME%" --app="%SERVER_URL%/login.html" --start-maximized --disable-features=TranslateUI --no-first-run --no-default-browser-check
    exit /b 0
)

if not "%EDGE%"=="" (
    echo Using Edge
    start "" "%EDGE%" --app="%SERVER_URL%/login.html" --start-maximized --no-first-run --no-default-browser-check
    exit /b 0
)

REM ?? ???? Chrome ??? Edge - ???? ??????? ?????????
echo Chrome/Edge not found, using default browser
start "" "%SERVER_URL%/login.html"
