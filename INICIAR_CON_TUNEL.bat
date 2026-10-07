@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
title HIS PRO - Iniciar Sistema con Tunel Kiosco (Docker Desktop)
color 0B

echo ===============================================================================
echo          HIS PRO - INICIAR EN DOCKER DESKTOP CON TUNEL PARA KIOSCO
echo ===============================================================================
echo.
echo [*] Levantando contenedores en Docker Desktop...
echo.

docker compose up -d
if %ERRORLEVEL% neq 0 (
    docker-compose up -d
)

if %ERRORLEVEL% neq 0 (
    color 0C
    echo [ERROR] No se pudieron iniciar los servicios en Docker.
    echo Asegurate de que Docker Desktop este abierto y ejecutandose.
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
    echo [*] Iniciando contenedor de Tunel en Docker...
    docker compose --profile tunnel up -d tunnel
    echo [*] Tunel levantado en Docker. Obteniendo URL de Cloudflare...
    timeout /t 6 >nul
    docker compose logs tunnel
)

echo [*] Abriendo navegador local...
ping 127.0.0.1 -n 3 >nul
start http://localhost:5200

echo.
echo [*] Listo. Puedes revisar la ventana de Tunel Cloudflare para ver el enlace
echo     HTTPS que debes abrir en tu Tablet / iPad de Kiosco o compartir a usuarios externos.
echo.
pause
