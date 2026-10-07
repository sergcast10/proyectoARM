@echo off
title INICIAR KIOSCO DE TURNOS - IMPRESION SILENCIOSA (LABSYS)
echo ============================================================
echo   INICIANDO MODO KIOSCO CON IMPRESION TERMICA SILENCIOSA
echo ============================================================
echo.
echo Abriendo Google Chrome con perfil de impresion silenciosa forzada...
echo.

set KIOSK_URL=http://localhost:5000/turnos-kiosco
set KIOSK_FLAGS=--user-data-dir="%TEMP%\kiosk_turnos_profile" --kiosk --kiosk-printing --disable-pinch --overscroll-history-navigation=0

if exist "C:\Program Files\Google\Chrome\Application\chrome.exe" (
    start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" %KIOSK_FLAGS% "%KIOSK_URL%"
    exit
)
if exist "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe" (
    start "" "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe" %KIOSK_FLAGS% "%KIOSK_URL%"
    exit
)
if exist "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" (
    start "" "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" %KIOSK_FLAGS% "%KIOSK_URL%"
    exit
)
if exist "C:\Program Files\Microsoft\Edge\Application\msedge.exe" (
    start "" "C:\Program Files\Microsoft\Edge\Application\msedge.exe" %KIOSK_FLAGS% "%KIOSK_URL%"
    exit
)
start %KIOSK_URL%
