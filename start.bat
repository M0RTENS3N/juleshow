@echo off
chcp 65001 >nul
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js mangler. Hent LTS-versionen fra https://nodejs.org, installer den og dobbeltklik paa start.bat igen.
  pause
  exit /b 1
)

if not exist node_modules call npm install
if errorlevel 1 (echo npm install fejlede. & pause & exit /b 1)
if not exist dist call npm run build
if errorlevel 1 (echo Bygningen fejlede. & pause & exit /b 1)

call npm start
pause
