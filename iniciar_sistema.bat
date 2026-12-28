@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
title LabSysPro - Iniciar Servicios (Kiri / Podman / Docker)
color 0B

echo ===============================================================================
echo            LABSYSPRO - INICIAR SERVICIOS (KIRI / PODMAN / DOCKER)
echo ===============================================================================
echo.

set "MOTOR="

:: 1. Comprobar si Kiri esta activo como contexto Docker
for /f "tokens=*" %%c in ('docker context show 2^>nul') do (
    if /i "%%c"=="kiri" (
        set "MOTOR=kiri"
        goto INICIAR_KIRI
    )
)

:: 2. Comprobar si Podman CLI esta disponible y la maquina corriendo
where.exe podman >nul 2>nul
if %ERRORLEVEL% equ 0 (
    podman machine list 2>nul | findstr /i "currently running" >nul 2>nul
    if !ERRORLEVEL! equ 0 (
        set "MOTOR=podman"
        goto INICIAR_PODMAN
    )
)

:: 3. Si docker responde y no es Kiri, es Docker Desktop o daemon generico
docker info >nul 2>nul
if %ERRORLEVEL% equ 0 (
    set "MOTOR=docker"
    goto INICIAR_DOCKER
)

:: 4. Fallback de comprobacion de instalacion
where.exe podman >nul 2>nul
if %ERRORLEVEL% equ 0 (
    set "MOTOR=podman"
    goto INICIAR_PODMAN
)
if exist "%LOCALAPPDATA%\Programs\Podman\podman.exe" (
    set "PATH=%PATH%;%LOCALAPPDATA%\Programs\Podman"
    set "MOTOR=podman"
    goto INICIAR_PODMAN
)

where.exe docker >nul 2>nul
if %ERRORLEVEL% equ 0 (
    set "MOTOR=docker"
    goto INICIAR_DOCKER
)

color 0C
echo [ERROR] No se encontro Kiri, Podman ni Docker Desktop activo en el sistema.
echo Por favor abre Kiri (https://runkiri.com) o tu motor de contenedores preferido.
pause
exit /b 1

:INICIAR_KIRI
echo [*] Motor detectado: KIRI (WSL2 Engine)
echo [*] Verificando daemon de Kiri...
docker info >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo [!] No se pudo comunicar con el daemon de Kiri. Asegurate de tener abierta la app Kiri.
    pause
    exit /b 1
)
echo [*] Levantando contenedores con Docker Compose en Kiri...
docker compose up -d
if %ERRORLEVEL% neq 0 goto ERROR_INICIO
goto EXITO_INICIO

:INICIAR_PODMAN
echo [*] Motor detectado: PODMAN
echo [*] Verificando estado de la maquina virtual de Podman...
podman machine list 2>nul | findstr /i "currently running" >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo [*] Iniciando Podman Machine...
    podman machine start
)
echo [*] Levantando contenedores con Podman Compose...
podman compose up -d
if %ERRORLEVEL% neq 0 (
    podman-compose up -d
)
if %ERRORLEVEL% neq 0 goto ERROR_INICIO
goto EXITO_INICIO

:INICIAR_DOCKER
echo [*] Motor detectado: DOCKER DESKTOP
echo [*] Verificando motor de Docker...
docker info >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo [*] Iniciando Docker Desktop...
    if exist "C:\Program Files\Docker\Docker\Docker Desktop.exe" (
        start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe"
        timeout /t 10 >nul
    )
)
echo [*] Levantando contenedores con Docker Compose...
docker compose up -d
if %ERRORLEVEL% neq 0 (
    docker-compose up -d
)
if %ERRORLEVEL% neq 0 goto ERROR_INICIO
goto EXITO_INICIO

:ERROR_INICIO
color 0C
echo.
echo [ERROR] No se pudieron iniciar los servicios en !MOTOR!.
echo Revisa que los puertos 5200, 3000 y 27017 no esten ocupados.
pause
exit /b 1

:EXITO_INICIO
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
start "" "http://localhost:5200"
exit /b 0
