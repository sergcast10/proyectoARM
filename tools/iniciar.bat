@echo off
title INSTALADOR DEL PROYECTO DASHBOARD
chcp 65001 > nul
echo ====================================================
echo INICIANDO INSTALACIÓN Y DESPLIEGUE EN ESTA PC
echo ====================================================
echo.

:: Guardar la ruta de tools por si acaso
set "TOOLS_DIR=%~dp0"

:: Cambiar al directorio raíz del proyecto para asegurar que docker compose encuentre el archivo yaml y el .env
cd /d "%~dp0.."

:: 1. Crear archivo .env si no existe a partir de la plantilla de producción
if not exist .env (
    if exist .env.production (
        echo 📝 Creando archivo .env en la raíz a partir de .env.production...
        copy .env.production .env > nul
    ) else if exist .env.development (
        echo 📝 Creando archivo .env en la raíz a partir de .env.development...
        copy .env.development .env > nul
    ) else (
        echo ⚠️ [ADVERTENCIA] No se encontró plantilla de entorno (.env.production).
    )
) else (
    echo ✅ Archivo .env detectado en la raíz.
)

:: 2. Cargar las imágenes de Docker si existe el archivo tar
echo.
echo Cargando imágenes de Docker desde el archivo unificado...
if exist dashboard_completo.tar (
    docker load -i dashboard_completo.tar
) else if exist "%TOOLS_DIR%dashboard_completo.tar" (
    docker load -i "%TOOLS_DIR%dashboard_completo.tar"
) else (
    echo ℹ️  No se encontró el archivo dashboard_completo.tar.
    echo    Si las imágenes ya están construidas localmente o se descargarán de internet, el proceso continuará.
)

echo.
echo Levantando contenedores y configurando redes...
docker compose up -d

if %errorlevel% neq 0 (
    echo.
    echo ❌ [ERROR] Hubo un problema al levantar los contenedores con docker-compose.
    echo Asegúrate de que Docker Desktop esté abierto y funcionando.
    pause
    exit /b 1
)

echo.
echo ====================================================
echo ✅ PROYECTO DESPLEGADO EXITOSAMENTE
echo ====================================================
echo.
echo Acceso al Frontend:      http://localhost:5200
echo Acceso al Backend API:   http://localhost:3000
echo Acceso a Mongo Express:  http://localhost:8081
echo.
echo Credenciales de Acceso:
echo    - App (Admin):   usuario: admin  /  contraseña: Admin1234!
echo    - MongoExpress:  usuario: admin  /  contraseña: pass
echo.
echo ====================================================
echo.
echo Mostrando los logs en tiempo real del backend para verificar el inicio...
echo (Puedes presionar Ctrl + C en cualquier momento para salir de los logs)
echo.
timeout /t 3 > nul
docker compose logs -f backend



