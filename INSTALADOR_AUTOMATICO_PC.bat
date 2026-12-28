@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
title LabSysPro - Instalador Automatico Docker Desktop
color 0B

echo ===============================================================================
echo        LABSYSPRO - INSTALADOR AUTOMATICO INTEGRAL PARA DOCKER DESKTOP
echo ===============================================================================
echo.

:: 0. Comprobar permisos de Administrador y auto-elevar si es necesario
net session >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [*] Solicitando permisos de Administrador para completar la instalacion...
    powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process cmd -ArgumentList '/c cd /d \"\"%~dp0\"\" && \"\"%~f0\"\"' -Verb RunAs"
    exit /b
)

:: 1. Comprobar si Kiri, Podman o Docker CLI esta instalado en el sistema
echo [*] Paso 1 de 6: Verificando presencia de motor de contenedores...
for /f "tokens=*" %%c in ('docker context show 2^>nul') do (
    if /i "%%c"=="kiri" (
        echo [*] Kiri detectado como runtime activo. Derivando al instalador de Kiri...
        call "%~dp0INSTALADOR_AUTOMATICO_KIRI.bat"
        exit /b
    )
)

where.exe podman >nul 2>nul
if %ERRORLEVEL% equ 0 (
    echo [*] Podman detectado en el sistema. Derivando al instalador de Podman...
    call "%~dp0INSTALADOR_AUTOMATICO_PODMAN.bat"
    exit /b
)
if exist "%LOCALAPPDATA%\Programs\Podman\podman.exe" (
    echo [*] Podman detectado en el sistema. Derivando al instalador de Podman...
    call "%~dp0INSTALADOR_AUTOMATICO_PODMAN.bat"
    exit /b
)

set "DOCKER_BIN=C:\Program Files\Docker\Docker\resources\bin\docker.exe"
where docker >nul 2>nul
if %ERRORLEVEL% neq 0 (
    if not exist "%DOCKER_BIN%" (
        echo [!] Docker Desktop no esta instalado en este equipo.
        echo [*] Descargando Docker Desktop Installer oficial...
        echo     (Este proceso puede tardar unos minutos dependiendo de la velocidad de tu internet)...
        
        powershell -NoProfile -ExecutionPolicy Bypass -Command "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; (New-Object Net.WebClient).DownloadFile('https://desktop.docker.com/win/main/amd64/Docker%%20Desktop%%20Installer.exe', 'DockerDesktopInstaller.exe')"
        
        if not exist "DockerDesktopInstaller.exe" (
            color 0C
            echo.
            echo [ERROR] No se pudo descargar el instalador automaticamente.
            echo Por favor descarga e instala Docker Desktop manualmente desde:
            echo https://www.docker.com/products/docker-desktop/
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

echo [*] Esperando a que el motor de contenedores este listo...
set /a INTENTOS=0
:WAIT_ENGINE
set /a INTENTOS+=1
ping 127.0.0.1 -n 6 >nul
docker info >nul 2>nul
if %ERRORLEVEL% equ 0 goto MOTOR_ACTIVO

if !INTENTOS! geq 35 (
    echo.
    echo [AVISO] Docker Desktop esta tardando mas de lo habitual en responder.
    echo Asegurate de que la ventana de Docker Desktop este abierta en Windows
    echo y de haber aceptado los terminos de servicio si es la primera vez.
    echo Presiona cualquier tecla para volver a intentar verificar...
    pause >nul
    set /a INTENTOS=0
) else (
    echo     Aguardando conexion con Docker Desktop... [Intento !INTENTOS! de 35]
    goto WAIT_ENGINE
)

:MOTOR_ACTIVO
echo [OK] Motor Docker conectado y completamente operativo.
echo.

:: 3. Importar imagenes precargadas desde dashboard-images.tar
echo [*] Paso 3 de 6: Cargando imagenes de contenedores...
if exist "dashboard-images.tar" (
    echo [*] Importando imagenes locales 'dashboard-images.tar' a Docker Desktop...
    docker load -i "dashboard-images.tar"
    if %ERRORLEVEL% neq 0 (
        color 0C
        echo [ERROR] Fallo al cargar 'dashboard-images.tar'.
        pause
        exit /b 1
    )
    echo [OK] Todas las imagenes importadas exitosamente en Docker Desktop.
) else (
    echo [!] No se encontro 'dashboard-images.tar'. Se desplegaran las imagenes existentes en el entorno.
)
echo.

:: 4. Validar archivo de configuracion .env
echo [*] Paso 4 de 6: Verificando variables de entorno (.env)...
if not exist ".env" (
    if exist ".env.production" (
        copy ".env.production" ".env" >nul
        echo [OK] Archivo .env configurado a partir de .env.production.
    ) else if exist ".env.example" (
        copy ".env.example" ".env" >nul
        echo [OK] Archivo .env configurado a partir de .env.example.
    ) else (
        echo [!] Advertencia: Archivo .env no encontrado en la raiz.
    )
) else (
    echo [OK] Archivo .env verificado y listo.
)

if exist "backend" (
    if not exist "backend\.env" (
        if exist ".env" (
            copy ".env" "backend\.env" >nul
            echo [OK] Variables sincronizadas en carpeta backend\.env.
        )
    )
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
    echo.
    echo [ERROR] No se pudieron iniciar los servicios en Docker.
    echo Verifica que los puertos 5200, 3000 y 27017 no esten ocupados por otro programa.
    pause
    exit /b 1
)
echo [OK] Servicios iniciados en segundo plano correctamente.
echo.

:: 6. Creacion de Accesos Directos en el Escritorio
echo [*] Paso 6 de 6: Creando accesos directos en tu Escritorio...

set "BAT_TURNOS=ABRIR_KIOSCO_TURNOS.bat"
if not exist "!BAT_TURNOS!" (
    if exist "INICIAR_KIOSCO_IMPRESION_SILENCIOSA.bat" set "BAT_TURNOS=INICIAR_KIOSCO_IMPRESION_SILENCIOSA.bat"
)

set "BAT_FARMACOS=ABRIR_KIOSCO_FARMACOS.bat"
if not exist "!BAT_FARMACOS!" (
    if exist "INICIAR_FARMACOS_KIOSCO.bat" set "BAT_FARMACOS=INICIAR_FARMACOS_KIOSCO.bat"
)

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ws = New-Object -ComObject WScript.Shell; " ^
  "$desktop = [Environment]::GetFolderPath('Desktop'); " ^
  "$root = '%~dp0'.TrimEnd('\'); " ^
  "$crear = { param($nombre, $bat) " ^
  "  if (Test-Path (Join-Path $root $bat)) { " ^
  "    $s = $ws.CreateShortcut((Join-Path $desktop $nombre)); " ^
  "    $s.TargetPath = (Join-Path $root $bat); " ^
  "    $s.WorkingDirectory = $root; " ^
  "    $s.Save(); " ^
  "  } " ^
  "}; " ^
  "& $crear 'LabSysPro - Iniciar Sistema.lnk' 'iniciar_sistema.bat'; " ^
  "& $crear 'LabSysPro - Iniciar con Tunel (Kiosco Remoto).lnk' 'INICIAR_CON_TUNEL.bat'; " ^
  "& $crear 'LabSysPro - Kiosco de Turnos.lnk' '!BAT_TURNOS!'; " ^
  "& $crear 'LabSysPro - Kiosco de Farmacia.lnk' '!BAT_FARMACOS!'; " ^
  "& $crear 'LabSysPro - Detener Sistema.lnk' 'detener_sistema.bat'; "

echo [OK] Accesos directos creados en el Escritorio.
echo.

:: Detectar IP Local para conexion de Tablets y dispositivos en red
set "LOCAL_IP=localhost"
for /f "tokens=4" %%a in ('route print ^| findstr 0.0.0.0.*0.0.0.0') do (
    if not defined DETECTED_IP (
        set "DETECTED_IP=%%a"
    )
)
if defined DETECTED_IP set "LOCAL_IP=%DETECTED_IP%"

color 0A
echo ===============================================================================
echo                 LABSYSPRO - INSTALACION COMPLETADA CON EXITO
echo ===============================================================================
echo.
echo   - Aplicacion Web (Esta PC):        http://localhost:5200
echo   - Kiosco Tablets (Misma WiFi):     http://!LOCAL_IP!:5200/turnos-kiosco
echo   - Kiosco Farmacia (Misma WiFi):    http://!LOCAL_IP!:5200/farmacos-kiosco
echo   - Servidor API (Backend):          http://localhost:3000/api
echo   - Panel Base de Datos (Mongo):     http://localhost:8081
echo.
echo   - Credenciales de Administrador por defecto:
echo       Usuario:   admin
echo       Password:  Admin1234!
echo.
echo ===============================================================================
echo [*] Abriendo la aplicacion en el navegador...
ping 127.0.0.1 -n 3 >nul
start http://localhost:5200

echo.
echo Presione cualquier tecla para cerrar esta ventana (los servicios permaneceran activos).
pause >nul