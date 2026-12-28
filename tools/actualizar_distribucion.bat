@echo off
title ACTUALIZADOR DE DISTRIBUCIÓN DE PRODUCCIÓN (DOCKER)
chcp 65001 > nul
color 0B

echo ===============================================================================
echo        LABSYSPRO - ACTUALIZADOR AUTOMÁTICO DE PRODUCCIÓN Y DOCKER
echo ===============================================================================
echo.

:: 1. Ir a la raíz del proyecto sin importar desde dónde se abra este archivo
cd /d "%~dp0.."

echo [*] Paso 1 de 2: Compilando Frontend optimizado con Vite (HTML, JS, CSS)...
echo -------------------------------------------------------------------------------
call npm run build --prefix frontend

if %errorlevel% neq 0 (
    color 0C
    echo.
    echo ❌ [ERROR] La compilación del frontend falló. Revisa los errores anteriores.
    pause
    exit /b 1
)

echo.
echo [*] Paso 2 de 2: Sincronizando Backend, Videos, Variables .env y Docker...
echo -------------------------------------------------------------------------------
node scripts/sync_distribucion.js --con-docker

if %errorlevel% neq 0 (
    color 0C
    echo.
    echo ❌ [ERROR] Ocurrió un fallo durante la sincronización de archivos.
    pause
    exit /b 1
)

echo.
color 0A
echo ===============================================================================
echo ✅ ¡DISTRIBUCION_PRODUCCION_DOCKER ACTUALIZADA AL 100%% CON ÉXITO!
echo ===============================================================================
echo.
echo Presiona cualquier tecla para cerrar esta ventana...
pause > nul
