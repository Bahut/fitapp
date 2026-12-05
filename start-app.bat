@echo off
cd /d "%~dp0..\FitAppApp"
echo Scan QR dengan app Expo Go di HP (satu WiFi dengan laptop).
echo Kalau tidak nyambung, tutup lalu jalankan: npx expo start --tunnel
call npx.cmd expo start
pause
