@echo off
chcp 65001 >nul
echo ======================================================
echo   KHOI DONG HE THONG TIEN GIOI CAC (WEB + APP + ADMIN)
echo ======================================================
start "Backend Server (Port 4000)" cmd /k "npm run dev:server"
start "Web & App Nguoi Dung (Port 5173)" cmd /k "npm run dev:client"
start "Web Admin Doc Lap (Port 5174)" cmd /k "npm run dev:admin"
echo.
echo Dang mo trinh duyet...
timeout /t 3 >nul
start http://localhost:5173
start http://localhost:5174
