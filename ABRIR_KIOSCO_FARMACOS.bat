@echo off
title INICIAR KIOSCO DE FARMACOS Y MEDICAMENTOS (LABSYSPRO)
echo ============================================================
echo   INICIANDO MODO KIOSCO - CATALOGO DIGITAL DE FARMACIA
echo ============================================================
echo.
echo Abriendo navegador en modo Kiosco a pantalla completa...
echo.

set FARMACOS_URL=http://localhost:5200/farmacos-kiosco
set KIOSK_FLAGS=--user-data-dir="%TEMP%\kiosk_farmacos_profile" --kiosk --disable-pinch --overscroll-history-navigation=0

if exist "C:\Program Files\Google\Chrome\Application\chrome.exe" (
    start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" %KIOSK_FLAGS% "%FARMACOS_URL%"
    exit
)
if exist "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe" (
    start "" "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe" %KIOSK_FLAGS% "%FARMACOS_URL%"
    exit
)
if exist "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" (
    start "" "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" %KIOSK_FLAGS% "%FARMACOS_URL%"
    exit
)
if exist "C:\Program Files\Microsoft\Edge\Application\msedge.exe" (
    start "" "C:\Program Files\Microsoft\Edge\Application\msedge.exe" %KIOSK_FLAGS% "%FARMACOS_URL%"
    exit
)
start %FARMACOS_URL%
