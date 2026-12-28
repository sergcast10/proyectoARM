@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
title LabSysPro - Instalador Automatico Kiri Container Runtime
color 0B

echo ===============================================================================
echo        LABSYSPRO - INSTALADOR AUTOMATICO INTEGRAL PARA KIRI
echo ===============================================================================
echo.

:: 0. Comprobar permisos de Administrador y auto-elevar si es necesario
net session >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [*] Solicitando permisos de Administrador para completar la instalacion...
    powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process cmd -ArgumentList '/c cd /d \"\"%~dp0\"\" && \"\"%~f0\"\"' -Verb RunAs"
    exit /b
)

:: 1. Comprobar si Kiri CLI o contexto Docker Kiri esta disponible
echo [*] Paso 1 de 6: Verificando presencia de Kiri en el equipo...
set "KIRI_DETECTADO=0"

for /f "tokens=*" %%c in ('docker context show 2^>nul') do (
    if /i "%%c"=="kiri" set "KIRI_DETECTADO=1"
)

if "!KIRI_DETECTADO!"=="0" (
    docker context ls 2>nul | findstr /i "kiri" >nul 2>nul
    if !ERRORLEVEL! equ 0 (
        docker context use kiri >nul 2>nul
        set "KIRI_DETECTADO=1"
    )
)

if "!KIRI_DETECTADO!"=="0" (
    if exist "%LOCALAPPDATA%\Kiri\bin\kiri.exe" (
        set "PATH=%PATH%;%LOCALAPPDATA%\Kiri\bin"
        set "KIRI_DETECTADO=1"
    )
)

if "!KIRI_DETECTADO!"=="0" (
    color 0C
    echo [!] No se detecto Kiri instalado en el sistema.
    echo Por favor descarga e instala Kiri Desktop desde:
    echo https://runkiri.com
    pause
    exit /b 1
)

echo [OK] Runtime Kiri detectado y seleccionado como contexto activo de Docker.
echo.

:: 2. Verificar conexion con el motor Kiri (WSL2)
echo [*] Paso 2 de 6: Comprobando estado del motor Kiri...
docker info >nul 2>nul
if %ERRORLEVEL% neq 0 (
    color 0C
    echo [ERROR] No se pudo conectar al daemon de Kiri.
    echo Asegurate de que la aplicacion Kiri este abierta y ejecutandose.
    pause
    exit /b 1
)
echo [OK] Motor Kiri conectado y completamente operativo.
echo.

:: 3. Importar imagenes precargadas si existe el archivo tar
echo [*] Paso 3 de 6: Verificando imagenes de contenedores...
if exist "dashboard-images.tar" (
    echo [*] Importando imagenes locales 'dashboard-images.tar' a Kiri...
    docker load -i "dashboard-images.tar"
    if !ERRORLEVEL! neq 0 (
        color 0C
        echo [ERROR] Fallo al cargar 'dashboard-images.tar'.
        pause
        exit /b 1
    )
    echo [OK] Todas las imagenes importadas exitosamente en Kiri.
) else (
    echo [OK] Desplegando imagenes con Docker Compose sobre Kiri.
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

:: 5. Desplegar servicios con Docker Compose en Kiri
echo [*] Paso 5 de 6: Levantando contenedores del sistema con Kiri...
docker compose up -d
if %ERRORLEVEL% neq 0 (
    color 0C
    echo.
    echo [ERROR] No se pudieron iniciar los servicios en Kiri.
    echo Verifica que los puertos 5200, 3000 y 27017 no esten ocupados.
    pause
    exit /b 1
)
echo [OK] Servicios iniciados en segundo plano correctamente sobre Kiri.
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
echo                 LABSYSPRO - INSTALACION KIRI COMPLETADA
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
start "" "http://localhost:5200"

echo.
echo Presione cualquier tecla para cerrar esta ventana (los servicios permaneceran activos).
pause >nul
