@echo off
title FleetPro Waitlist
cd /d "%~dp0"
if not exist .env (copy .env.example .env >nul & echo Created .env - fill in MONGO_URI and ADMIN_KEY, save, then run start.bat again. & notepad .env & pause & exit /b)
if not exist node_modules (echo Installing... & call npm install)
start "" http://localhost:3000
echo Site: http://localhost:3000   Admin: http://localhost:3000/admin
node server.js
pause
