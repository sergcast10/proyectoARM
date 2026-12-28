@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
title LabSysPro - Kiri Build y Despliegue
color 0B

echo ===============================================================================
echo        LABSYSPRO - BUILD DE IMAGENES Y DESPLIEGUE EN KIRI
echo ===============================================================================
echo.

:: 1. Verificar y activar el contexto Kiri
echo [*] Paso 1 de 4: Verificando contexto Kiri...
docker context use kiri >nul 2>nul
if %ERRORLEVEL% neq 0 (
    if exist "%LOCALAPPDATA%\Kiri\bin\kiri.exe" (
        set "PATH=%PATH%;%LOCALAPPDATA%\Kiri\bin"
    )
    docker context use kiri >nul 2>nul
)

docker info >nul 2>nul
if %ERRORLEVEL% neq 0 (
    color 0C
    echo [ERROR] No se pudo conectar al motor de Kiri ^(WSL2^).
    echo Asegurate de que Kiri este abierto y ejecutandose.
    pause
    exit /b 1
)
echo [OK] Motor Kiri conectado y activo.
echo.

:: 2. Verificar que exista el build estatico del frontend (dist)
echo [*] Paso 2 de 4: Verificando build de Vite ^(frontend\dist^)...
if not exist "frontend\dist\index.html" (
    echo [*] No se encontro frontend\dist\index.html. Compilando frontend con Vite...
    pushd frontend
    call npm install
    if !ERRORLEVEL! neq 0 (
        popd
        color 0C
        echo [ERROR] Fallo npm install en frontend.
        pause
        exit /b 1
    )
    call npm run build
    if !ERRORLEVEL! neq 0 (
        popd
        color 0C
        echo [ERROR] Fallo npm run build en frontend.
        pause
        exit /b 1
    )
    popd
    echo [OK] Build de Vite generado correctamente.
) else (
    echo [OK] Carpeta frontend\dist lista.
)
echo.

:: 3. Reconstruir imagenes sin cache sobre Kiri
echo [*] Paso 3 de 4: Construyendo imagenes en Kiri ^(sin cache^)...
docker compose build --no-cache
if %ERRORLEVEL% neq 0 (
    color 0C
    echo [ERROR] Fallo la construccion de imagenes en Kiri.
    pause
    exit /b 1
)
echo [OK] Imagenes construidas correctamente en Kiri.
echo.

:: 4. Levantar contenedores y mostrar estado
echo [*] Paso 4 de 4: Levantando contenedores en Kiri...
docker compose up -d
if %ERRORLEVEL% neq 0 (
    color 0C
    echo [ERROR] Fallo al iniciar los contenedores en Kiri.
    pause
    exit /b 1
)

echo.
echo [OK] Sistema compilado y corriendo en Kiri:
docker compose ps
echo.
echo ===============================================================================
echo   Frontend: http://localhost:5200
echo   Backend:  http://localhost:3000
echo   Mongo:    localhost:27017
echo ===============================================================================
pause
