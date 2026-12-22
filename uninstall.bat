@echo off
chcp 65001 >nul
title QUIZ MASTERS - afinstaller
if not "%~1"=="" goto slet
set "P=%~dp0"
set "P=%P:~0,-1%"
copy /y "%~f0" "%TEMP%\qm-afinstaller.bat" >nul
start "QUIZ MASTERS afinstaller" "%TEMP%\qm-afinstaller.bat" "%P%"
exit /b

:slet
set "APP=%~1"
set "DATA=%APPDATA%\QUIZ MASTERS"
echo.
echo   Afinstallerer QUIZ MASTERS
echo.
echo   Dette sletter programmet OG ALLE data:
echo     - spoergsmaal, sange, indstillinger og gemte spil (%DATA%)
echo     - programmappen (%APP%)
echo.
set /p SVAR=  Skriv JA for at fortsaette:  
if /i not "%SVAR%"=="JA" (echo   Afbrudt. & pause & exit /b)
timeout /t 2 /nobreak >nul
rmdir /s /q "%DATA%" 2>nul
cd /d "%TEMP%"
rmdir /s /q "%APP%" 2>nul
echo.
echo   QUIZ MASTERS er fjernet.
pause
