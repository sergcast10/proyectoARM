const fs = require('fs');
const path = require('path');
const os = require('os');

console.log('⚡ [Setup] Configurando Accesos Directos de Kioscos...');

// Contenido para Kiosco de Turnos (con aislamiento de perfil para forzar impresión silenciosa sin ventana)
const batTurnosContent = `@echo off
title INICIAR KIOSCO DE TURNOS - IMPRESION SILENCIOSA (LABSYS)
echo ============================================================
echo   INICIANDO MODO KIOSCO CON IMPRESION TERMICA SILENCIOSA
echo ============================================================
echo.
echo Abriendo Google Chrome con perfil de impresion silenciosa forzada...
echo.

set KIOSK_URL=http://localhost:5000/turnos-kiosco
set KIOSK_FLAGS=--user-data-dir="%TEMP%\\kiosk_turnos_profile" --kiosk --kiosk-printing --disable-pinch --overscroll-history-navigation=0

if exist "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" (
    start "" "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" %KIOSK_FLAGS% "%KIOSK_URL%"
    exit
)
if exist "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe" (
    start "" "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe" %KIOSK_FLAGS% "%KIOSK_URL%"
    exit
)
if exist "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe" (
    start "" "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe" %KIOSK_FLAGS% "%KIOSK_URL%"
    exit
)
if exist "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe" (
    start "" "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe" %KIOSK_FLAGS% "%KIOSK_URL%"
    exit
)
start %KIOSK_URL%
`;

// Contenido para Kiosco de Fármacos
const batFarmacosContent = `@echo off
title INICIAR KIOSCO DE FARMACOS Y MEDICAMENTOS (LABSYS)
echo ============================================================
echo   INICIANDO MODO KIOSCO - CATALOGO DIGITAL DE FARMACIA
echo ============================================================
echo.
echo Abriendo Google Chrome en pantalla completa (Modo Kiosco)...
echo.

set FARMACOS_URL=http://localhost:5000/farmacos-kiosco
set KIOSK_FLAGS=--user-data-dir="%TEMP%\\kiosk_farmacos_profile" --kiosk --disable-pinch --overscroll-history-navigation=0

if exist "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" (
    start "" "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" %KIOSK_FLAGS% "%FARMACOS_URL%"
    exit
)
if exist "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe" (
    start "" "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe" %KIOSK_FLAGS% "%FARMACOS_URL%"
    exit
)
if exist "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe" (
    start "" "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe" %KIOSK_FLAGS% "%FARMACOS_URL%"
    exit
)
if exist "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe" (
    start "" "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe" %KIOSK_FLAGS% "%FARMACOS_URL%"
    exit
)
start %FARMACOS_URL%
`;

const rootPath = path.resolve(__dirname, '..');
fs.writeFileSync(path.join(rootPath, 'INICIAR_KIOSCO_IMPRESION_SILENCIOSA.bat'), batTurnosContent, 'utf-8');
fs.writeFileSync(path.join(rootPath, 'INICIAR_FARMACOS_KIOSCO.bat'), batFarmacosContent, 'utf-8');
console.log('✅ Archivos .bat creados en la raíz del proyecto.');

if (process.platform === 'win32') {
  const desktopDir = path.join(os.homedir(), 'Desktop');
  if (fs.existsSync(desktopDir)) {
    try {
      fs.writeFileSync(path.join(desktopDir, 'Kiosco de Turnos Labsys.bat'), batTurnosContent, 'utf-8');
      fs.writeFileSync(path.join(desktopDir, 'Kiosco de Farmacos Labsys.bat'), batFarmacosContent, 'utf-8');
      console.log('🖥️  Accesos directos creados en tu Escritorio.');
    } catch (err) {
      console.log('Aviso:', err.message);
    }
  }
}
