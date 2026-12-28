@echo off
title EMPAQUETADOR DE IMAGENES DOCKER
chcp 65001 > nul
echo ====================================================
echo 📦 INICIANDO EXPORTACIÓN DE IMÁGENES DOCKER
echo ====================================================
echo.

:: 1. Eliminar archivo tar anterior si existe para evitar bloqueos de archivo en Windows
if exist dashboard_completo.tar (
    echo Limpiando archivo dashboard_completo.tar anterior...
    del /f /q dashboard_completo.tar
)

:: 2. Asegurar la descarga de la imagen base de MongoDB e interactores
echo Asegurando imagen base de mongo:6.0...
docker pull mongo:6.0
echo Asegurando imagen de mongo-express...
docker pull mongo-express:latest

:: 3. Exportar las 5 imágenes del proyecto
echo.
echo Exportando imágenes a dashboard_completo.tar...
echo (Esto puede tardar unos minutos debido al tamaño de las imágenes)
echo.
docker save -o dashboard_completo.tar dashboard-frontend:latest dashboard-backend:latest dashboard-mongo:latest mongo-express:latest mongo:6.0

if %errorlevel% neq 0 (
    echo.
    echo ❌ [ERROR] Hubo un problema al exportar las imágenes.
    echo Asegúrate de tener suficiente espacio en disco y Docker Desktop abierto.
    pause
    exit /b 1
)

echo.
echo ====================================================
echo ✅ PROYECTO EXPORTADO CON ÉXITO A dashboard_completo.tar
echo ====================================================
pause
