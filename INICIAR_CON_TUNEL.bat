@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
title HIS PRO - Iniciar Sistema con Tunel Kiosco (Kiri / Podman / Docker)
color 0B

echo ===============================================================================
echo       HIS PRO - INICIAR CON TUNEL PARA KIOSCO (KIRI / PODMAN / DOCKER)
echo ===============================================================================
echo.

set "MOTOR="

:: 1. Comprobar si Kiri esta activo
for /f "tokens=*" %%c in ('docker context show 2^>nul') do (
    if /i "%%c"=="kiri" set "MOTOR=kiri"
)

if not defined MOTOR (
    where.exe podman >nul 2>nul
    if !ERRORLEVEL! equ 0 set "MOTOR=podman"
    if not defined MOTOR (
        if exist "%LOCALAPPDATA%\Programs\Podman\podman.exe" (
            set "PATH=%PATH%;%LOCALAPPDATA%\Programs\Podman"
            set "MOTOR=podman"
        )
    )
)

if not defined MOTOR (
    where.exe docker >nul 2>nul
    if !ERRORLEVEL! equ 0 set "MOTOR=docker"
)

if not defined MOTOR (
    color 0C
    echo [ERROR] No se encontro Kiri, Podman ni Docker en el sistema.
    pause
    exit /b 1
)

echo [*] Motor detectado: !MOTOR!
echo [*] Levantando contenedores...
echo.

if "!MOTOR!"=="podman" (
    podman machine list 2>nul | findstr /i "currently running" >nul 2>nul
    if !ERRORLEVEL! neq 0 podman machine start
    podman compose up -d
    if !ERRORLEVEL! neq 0 podman-compose up -d
) else (
    docker compose up -d
    if !ERRORLEVEL! neq 0 docker-compose up -d
)

if %ERRORLEVEL% neq 0 (
    color 0C
    echo [ERROR] No se pudieron iniciar los servicios en !MOTOR!.
    pause
    exit /b 1
)

echo.
echo ===============================================================================
echo   - Aplicacion Web Local: http://localhost:5200
echo   - Dominio de Red Local: http://clinica.local:5200
echo   - API Servidor:         http://localhost:3000/api
echo   - Credenciales Admin:   admin / Admin1234!
echo ===============================================================================
echo.
echo [*] Iniciando Tunel Cloudflare (trycloudflare.com) para Kiosco y Celulares 4G/5G...
echo.

where node >nul 2>nul
if %ERRORLEVEL% equ 0 (
    start "HIS PRO - Tunel Cloudflare Kiosco" cmd /k "node scripts/iniciar_tunel.js"
) else (
    echo [*] Iniciando contenedor de Tunel...
    if "!MOTOR!"=="podman" (
        podman compose --profile tunnel up -d tunnel
        timeout /t 6 >nul
        podman compose logs tunnel
    ) else (
        docker compose --profile tunnel up -d tunnel
        timeout /t 6 >nul
        docker compose logs tunnel
    )
)

echo [*] Abriendo navegador local...
ping 127.0.0.1 -n 3 >nul
start "" "http://localhost:5200"

echo.
echo [*] Listo. Puedes revisar la ventana de Tunel Cloudflare para ver el enlace
echo     HTTPS que debes abrir en tu Tablet / iPad de Kiosco o compartir a usuarios externos.
echo.
pause
