@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
title LabSysPro - Iniciar Servicios Docker
color 0B

echo ===============================================================================
echo            LABSYSPRO - INICIAR SERVICIOS EN DOCKER DESKTOP
echo ===============================================================================
echo.

docker compose up -d
if %ERRORLEVEL% neq 0 (
    docker-compose up -d
)

if %ERRORLEVEL% neq 0 (
    color 0C
    echo [ERROR] No se pudieron iniciar los servicios en Docker.
    pause
    exit /b 1
)

echo.
echo ===============================================================================
echo   - Aplicacion Web:       http://localhost:5200
echo   - API Servidor:         http://localhost:3000/api
echo   - Base de Datos:        http://localhost:8081
echo.
echo   - Credenciales Admin:   admin / Admin1234!
echo ===============================================================================
echo.
echo [*] Abriendo navegador...
ping 127.0.0.1 -n 3 >nul
start http://localhost:5200
