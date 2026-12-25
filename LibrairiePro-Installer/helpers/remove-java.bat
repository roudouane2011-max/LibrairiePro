@echo off
set APP=%~1
if exist "%APP%\jre" rd /s /q "%APP%\jre"
exit /b 0
