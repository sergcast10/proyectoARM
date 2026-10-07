@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
title LabSysPro - Detener Servicios
color 0E

echo [*] Deteniendo contenedores de LabSysPro en Docker...
docker compose down
if %ERRORLEVEL% neq 0 (
    docker-compose down
)

echo [OK] Contenedores detenidos correctamente.
ping 127.0.0.1 -n 3 >nul
