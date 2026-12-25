@echo off
"C:\Program Files\LibrairiePro\server\LibrairieProService.exe" stop
timeout /t 4 /nobreak
copy /Y "D:\App\DevAdminPanel\LibrairiePro\backend\target\librairiepro-backend.jar" "C:\Program Files\LibrairiePro\server\librairiepro-backend.jar"
copy /Y "D:\App\DevAdminPanel\LibrairiePro\backend\target\librairiepro-backend.jar" "D:\App\DevAdminPanel\LibrairiePro\LibrairiePro-Installer\payload\server\librairiepro-backend.jar"
"C:\Program Files\LibrairiePro\server\LibrairieProService.exe" start
