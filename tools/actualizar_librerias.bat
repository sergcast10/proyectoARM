@echo off
title ACTUALIZADOR AUTOMÁTICO DE LIBRERÍAS (PNPM)
chcp 65001 > nul
echo ====================================================
echo 🔄 ACTUALIZADOR AUTOMÁTICO DE LIBRERÍAS
echo ====================================================
echo.

:: Cambiar al directorio raíz del proyecto
cd /d "%~dp0.."

echo 🔍 1. Buscando actualizaciones disponibles en el proyecto...
echo.
call pnpm outdated -r
echo.

echo ====================================================
echo ⚙️  2. Iniciando actualización automática de librerías...
echo (Se mantendrán dentro de los rangos seguros definidos en package.json)
echo ====================================================
echo.

call pnpm update -r

if %errorlevel% neq 0 (
    echo.
    echo ❌ [ERROR] Hubo un problema al actualizar las librerías.
    pause
    exit /b 1
)

echo.
echo ====================================================
echo ✅ LIBRERÍAS ACTUALIZADAS CON ÉXITO
echo ====================================================
echo.
pause
