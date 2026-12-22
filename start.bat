@echo off
chcp 65001 >nul
title QUIZ MASTERS
color 1F
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js mangler. Hent LTS-versionen fra https://nodejs.org, installer den og dobbeltklik paa start.bat igen.
  pause
  exit /b 1
)

echo.
echo   QUIZ MASTERS gor klar...
echo   Forste gang tager det et par minutter.
echo.
call node scripts\update.mjs
if not exist node_modules (
  call npm install >nul 2>nul
  if errorlevel 1 (echo   Installationen fejlede. Prov igen eller kontakt support. & pause & exit /b 1)
)
if not exist dist (
  call npm run build >nul 2>nul
  if errorlevel 1 (echo   Bygningen fejlede. Prov igen. & pause & exit /b 1)
)

cls
call npm start
pause
