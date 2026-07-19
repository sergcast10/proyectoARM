@echo off
title INSTALADOR DEL PROYECTO DASHBOARD
chcp 65001 > nul
echo ====================================================
echo INICIANDO INSTALACION Y DESPLIEGUE EN ESTA PC
echo ====================================================
echo.

:: Asegurar que el directorio de trabajo es el directorio raiz del script
cd /d "%~dp0"

:: 1. Crear archivo .env si no existe a partir de la plantilla de produccion
if exist ".env" (
    echo [OK] Archivo .env detectado en la raiz.
    goto end_env
)

if exist ".env.production" (
    echo [INFO] Creando archivo .env a partir de .env.production...
    copy ".env.production" ".env" > nul
    goto end_env
)

if exist ".env.development" (
    echo [INFO] Creando archivo .env a partir de .env.development...
    copy ".env.development" ".env" > nul
    goto end_env
)

echo [ADVERTENCIA] No se encontro plantilla de entorno.

:end_env

:: 2. Cargar las imagenes de Docker si existe el archivo tar
echo.
echo Buscando imagenes de Docker empaquetadas...
set TAR_FILE=

if exist "dashboard_completo.tar" (
    set TAR_FILE=dashboard_completo.tar
    goto load_tar
)
if exist "dashboard-images.tar" (
    set TAR_FILE=dashboard-images.tar
    goto load_tar
)
if exist "tools\dashboard_completo.tar" (
    set TAR_FILE=tools\dashboard_completo.tar
    goto load_tar
)
goto no_tar

:load_tar
echo [INFO] Cargando imagenes de Docker desde %TAR_FILE%...
docker load -i "%TAR_FILE%"
goto end_tar

:no_tar
echo [INFO] No se encontro ningun archivo .tar de imagenes.
echo        Se intentara compilar directamente desde el codigo fuente.

:end_tar

:: 3. Determinar archivo docker-compose a utilizar
set COMPOSE_FILE=docker-compose.yml
set BUILD_FLAG=

if "%TAR_FILE%"=="" goto no_tar_compose

:: Si cargamos imagenes de un tar, preferimos produccion (no requiere compilacion)
if exist "docker-compose.prod.yml" (
    set COMPOSE_FILE=docker-compose.prod.yml
)
goto run_compose

:no_tar_compose
:: Si no hay tar, necesitamos construir las imagenes desde el codigo fuente
if exist "docker-compose.yml" (
    set COMPOSE_FILE=docker-compose.yml
    set BUILD_FLAG=--build
    goto run_compose
)
if exist "docker-compose.prod.yml" (
    set COMPOSE_FILE=docker-compose.prod.yml
)

:run_compose

echo.
echo Levantando contenedores usando %COMPOSE_FILE%...
docker compose -f %COMPOSE_FILE% up -d %BUILD_FLAG%

if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Hubo un problema al levantar los contenedores con docker-compose.
    echo Asegurate de que Docker Desktop este abierto y funcionando.
    pause
    exit /b 1
)

echo.
echo ====================================================
echo [OK] PROYECTO DESPLEGADO EXITOSAMENTE
echo ====================================================
echo.
echo Acceso al Frontend:      http://localhost:5200
echo Acceso al Backend API:   http://localhost:3000
echo Acceso a Mongo Express:  http://localhost:8081
echo.
echo Credenciales de Acceso:
echo    - App (Admin):   usuario: admin  /  contrasena: Admin1234!
echo    - MongoExpress:  usuario: admin  /  contrasena: pass
echo.
echo ====================================================
echo.
echo Mostrando los logs en tiempo real del backend para verificar el inicio...
echo (Puedes presionar Ctrl + C en cualquier momento para salir de los logs)
echo.
timeout /t 3 > nul
docker compose -f %COMPOSE_FILE% logs -f backend
