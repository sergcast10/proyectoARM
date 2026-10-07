@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
title LabSysPro - Instalador Automatico Docker Desktop
color 0B

echo ===============================================================================
echo        LABSYSPRO - INSTALADOR AUTOMATICO INTEGRAL PARA DOCKER DESKTOP
echo ===============================================================================
echo.

:: 1. Comprobar si Docker CLI esta instalado en el sistema
echo [*] Paso 1 de 6: Verificando presencia de Docker en el equipo...
where docker >nul 2>nul
if %ERRORLEVEL% neq 0 (
    if not exist "C:\Program Files\Docker\Docker\resources\bin\docker.exe" (
        echo [!] Docker Desktop no esta instalado en este equipo.
        echo [*] Descargando Docker Desktop Installer oficial...
        echo     [Esto puede tardar unos momentos dependiendo de tu conexion]...
        
        powershell -Command "Invoke-WebRequest -Uri 'https://desktop.docker.com/win/main/amd64/Docker%%20Desktop%%20Installer.exe' -OutFile 'DockerDesktopInstaller.exe'"
        
        if not exist "DockerDesktopInstaller.exe" (
            color 0C
            echo [ERROR] No se pudo descargar el instalador automaticamente.
            echo Por favor descarga e instala Docker Desktop desde: https://www.docker.com/products/docker-desktop/
            pause
            exit /b 1
        )
        
        echo [*] Instalando Docker Desktop de forma silenciosa y desatendida...
        start /wait "" "DockerDesktopInstaller.exe" install --quiet --accept-license
        del /f /q "DockerDesktopInstaller.exe" >nul 2>nul
        echo [OK] Docker Desktop instalado exitosamente.
    )
)

:: Agregar ruta al PATH en la sesion actual si es necesario
if exist "C:\Program Files\Docker\Docker\resources\bin" (
    set "PATH=%PATH%;C:\Program Files\Docker\Docker\resources\bin"
)

:: 2. Arrancar Docker Desktop y esperar a que el motor este listo
echo [*] Paso 2 de 6: Comprobando estado del motor Docker...
docker info >nul 2>nul
if %ERRORLEVEL% equ 0 goto MOTOR_ACTIVO

echo [!] Docker Desktop no esta activo.
echo [*] Iniciando Docker Desktop automaticamente...

if exist "C:\Program Files\Docker\Docker\Docker Desktop.exe" (
    start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe"
) else (
    echo [!] Inicie la aplicacion Docker Desktop desde el menu de Windows.
)

echo [*] Esperando respuesta del motor Docker...
:WAIT_ENGINE
ping 127.0.0.1 -n 5 >nul
docker info >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo     Aguardando conexion con Docker Desktop...
    goto WAIT_ENGINE
)

:MOTOR_ACTIVO
echo [OK] Motor Docker conectado y listo.

echo.
:: 3. Importar imagenes precargadas desde dashboard-images.tar
echo [*] Paso 3 de 6: Cargando imagenes de contenedores...
if exist "dashboard-images.tar" (
    echo [*] Importando 'dashboard-images.tar' en Docker...
    docker load -i dashboard-images.tar
    if %ERRORLEVEL% neq 0 (
        color 0C
        echo [ERROR] Fallo al cargar 'dashboard-images.tar'.
        pause
        exit /b 1
    )
    echo [OK] Todas las imagenes importadas exitosamente en Docker Desktop.
) else (
    echo [!] No se encontro 'dashboard-images.tar'. Se intentara iniciar con las imagenes locales.
)

echo.
:: 4. Validar archivo .env
echo [*] Paso 4 de 6: Verificando variables de entorno (.env)...
if not exist ".env" (
    if exist ".env.production" (
        copy ".env.production" ".env" >nul
        echo [OK] Archivo .env generado a partir de .env.production.
    ) else if exist ".env.example" (
        copy ".env.example" ".env" >nul
        echo [OK] Archivo .env generado a partir de .env.example.
    ) else (
        echo [!] Advertencia: Archivo .env no encontrado.
    )
) else (
    echo [OK] Archivo .env listo.
)

echo.
:: 5. Desplegar servicios con Docker Compose
echo [*] Paso 5 de 6: Levantando contenedores del sistema...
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

echo [OK] Servicios iniciados en segundo plano.
echo.

:: 6. Finalizacion y apertura del navegador
echo [*] Paso 6 de 6: Abriendo la aplicacion en el navegador...
echo.
echo ===============================================================================
echo                     INSTALACION COMPLETADA CON EXITO
echo ===============================================================================
echo.
echo   - Aplicacion Web (Frontend):       http://localhost:5200
echo   - Servidor API (Backend):          http://localhost:3000/api
echo   - Panel de Base de Datos (Mongo):  http://localhost:8081
echo.
echo   - Credenciales de Administrador por defecto:
echo       Usuario:   admin
echo       Password:  Admin1234!
echo.
echo ===============================================================================
ping 127.0.0.1 -n 3 >nul
start http://localhost:5200

echo.
echo Presione cualquier tecla para cerrar esta ventana (los servicios permaneceran activos).
pause >nul
