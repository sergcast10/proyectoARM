@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
title LabSysPro - Detener Servicios
color 0E

echo [*] Buscando motor de contenedores activo...

:: 1. Comprobar si Kiri esta activo
for /f "tokens=*" %%c in ('docker context show 2^>nul') do (
    if /i "%%c"=="kiri" (
        echo [*] Deteniendo contenedores en Kiri...
        docker compose down
        goto FINALIZADO
    )
)

:: 2. Comprobar Podman
where.exe podman >nul 2>nul
if %ERRORLEVEL% equ 0 (
    echo [*] Deteniendo contenedores con Podman Compose...
    podman compose down
    if !ERRORLEVEL! neq 0 podman-compose down
    goto FINALIZADO
)
if exist "%LOCALAPPDATA%\Programs\Podman\podman.exe" (
    set "PATH=%PATH%;%LOCALAPPDATA%\Programs\Podman"
    echo [*] Deteniendo contenedores con Podman Compose...
    podman compose down
    if !ERRORLEVEL! neq 0 podman-compose down
    goto FINALIZADO
)

:: 3. Comprobar Docker estandar
where.exe docker >nul 2>nul
if %ERRORLEVEL% equ 0 (
    echo [*] Deteniendo contenedores con Docker Compose...
    docker compose down
    if !ERRORLEVEL! neq 0 docker-compose down
    goto FINALIZADO
)

:FINALIZADO
echo.
echo [OK] Servicios detenidos correctamente.
ping 127.0.0.1 -n 3 >nul
