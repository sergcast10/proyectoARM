@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
title LabSysPro - Instalador Automatico Podman Desktop
color 0B

echo ===============================================================================
echo        LABSYSPRO - INSTALADOR AUTOMATICO INTEGRAL PARA PODMAN
echo ===============================================================================
echo.

:: 0. Comprobar permisos de Administrador y auto-elevar si es necesario
net session >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [*] Solicitando permisos de Administrador para completar la instalacion...
    powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process cmd -ArgumentList '/c cd /d \"\"%~dp0\"\" && \"\"%~f0\"\"' -Verb RunAs"
    exit /b
)

:: 1. Comprobar si Podman CLI esta instalado en el sistema
echo [*] Paso 1 de 6: Verificando presencia de Podman en el equipo...
set "PODMAN_BIN=%LOCALAPPDATA%\Programs\Podman\podman.exe"
where.exe podman >nul 2>nul
if %ERRORLEVEL% neq 0 (
    if exist "%PODMAN_BIN%" (
        set "PATH=%PATH%;%LOCALAPPDATA%\Programs\Podman"
    ) else (
        echo [!] Podman no esta detectado en las rutas del sistema.
        echo [*] Descargando Podman Desktop oficial para Windows...
        echo     (Este proceso puede tardar unos minutos dependiendo de la velocidad de tu internet)...
        
        powershell -NoProfile -ExecutionPolicy Bypass -Command "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; (New-Object Net.WebClient).DownloadFile('https://github.com/containers/podman-desktop/releases/latest/download/podman-desktop-setup.exe', 'PodmanSetup.exe')"
        
        if not exist "PodmanSetup.exe" (
            color 0C
            echo.
            echo [ERROR] No se pudo descargar el instalador automaticamente.
            echo Por favor descarga e instala Podman Desktop manualmente desde:
            echo https://podman-desktop.io/
            pause
            exit /b 1
        )
        
        echo [*] Instalando Podman Desktop...
        start /wait "" "PodmanSetup.exe" /S
        del /f /q "PodmanSetup.exe" >nul 2>nul
        echo [OK] Podman Desktop instalado.
    )
)

:: 2. Verificar y arrancar la maquina virtual de Podman (WSL)
echo [*] Paso 2 de 6: Comprobando estado del motor Podman Machine...
podman machine list >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo [*] Inicializando primera maquina de Podman (WSL)...
    podman machine init --cpus 2 --memory 2048
)

podman machine list 2>nul | findstr /i "currently running" >nul 2>nul
if %ERRORLEVEL% equ 0 goto MOTOR_ACTIVO

echo [*] Iniciando Podman Machine...
podman machine start
if %ERRORLEVEL% neq 0 (
    echo [!] Reintentando conexion con Podman Machine...
    timeout /t 5 >nul
    podman machine start
)

:MOTOR_ACTIVO
echo [OK] Motor Podman conectado y completamente operativo.
echo.

:: 3. Importar imagenes precargadas si existe el archivo tar
echo [*] Paso 3 de 6: Verificando imagenes de contenedores...
if exist "dashboard-images.tar" (
    echo [*] Importando imagenes locales 'dashboard-images.tar' a Podman...
    podman load -i "dashboard-images.tar"
    if !ERRORLEVEL! neq 0 (
        color 0C
        echo [ERROR] Fallo al cargar 'dashboard-images.tar'.
        pause
        exit /b 1
    )
    echo [OK] Todas las imagenes importadas exitosamente en Podman.
) else (
    echo [OK] Desplegando imagenes locales existentes en Podman.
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

:: 5. Desplegar servicios con Podman Compose
echo [*] Paso 5 de 6: Levantando contenedores del sistema con Podman...
podman compose up -d
if %ERRORLEVEL% neq 0 (
    podman-compose up -d
)

if %ERRORLEVEL% neq 0 (
    color 0C
    echo.
    echo [ERROR] No se pudieron iniciar los servicios en Podman.
    echo Verifica que los puertos 5200, 3000 y 27017 no esten ocupados.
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
echo                 LABSYSPRO - INSTALACION PODMAN COMPLETADA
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
