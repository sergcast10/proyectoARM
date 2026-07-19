# Script de empaquetado para el proyecto Dashboard
# Ejecutar en PowerShell desde la raiz del proyecto

$ErrorActionPreference = "Stop"

Write-Host "====================================================" -ForegroundColor Cyan
Write-Host "INICIANDO CREACION DEL PAQUETE ENTREGABLE" -ForegroundColor Cyan
Write-Host "====================================================" -ForegroundColor Cyan
Write-Host ""

# 1. Comprobar si ya existe el .tar de las imagenes, si no lo genera
$tarFile = "dashboard_completo.tar"
if (Test-Path $tarFile) {
    Write-Host "Limpiando $tarFile anterior para forzar actualizacion..." -ForegroundColor Yellow
    Remove-Item -Force $tarFile
}

Write-Host "Asegurando imagen base mongo:6.0..." -ForegroundColor Yellow
docker pull mongo:6.0

Write-Host "Asegurando imagen de mongo-express..." -ForegroundColor Yellow
docker pull mongo-express:latest

Write-Host "Generando nuevo $tarFile unificado..." -ForegroundColor Yellow
docker save dashboard-frontend dashboard-backend dashboard-mongo mongo-express:latest mongo:6.0 -o $tarFile
Write-Host "Archivo $tarFile generado con exito." -ForegroundColor Green

# 2. Crear carpeta temporal
$distFolder = "dist_proyecto"
if (Test-Path $distFolder) {
    Remove-Item -Recurse -Force $distFolder
}
$null = New-Item -ItemType Directory -Path $distFolder

# 3. Crear directorios internos requeridos por docker-compose para variables de entorno
$null = New-Item -ItemType Directory -Path "$distFolder/backend"
$null = New-Item -ItemType Directory -Path "$distFolder/frontend"

# 4. Copiar archivos necesarios
Write-Host "Copiando archivos de configuracion y scripts..." -ForegroundColor Gray
Copy-Item "dashboard_completo.tar" -Destination "$distFolder/"
Copy-Item "docker-compose.yml" -Destination "$distFolder/"
Copy-Item "iniciar.bat" -Destination "$distFolder/"

if (Test-Path ".env") {
    Copy-Item ".env" -Destination "$distFolder/"
}

if (Test-Path "backend/.env.production") {
    Copy-Item "backend/.env.production" -Destination "$distFolder/backend/"
}

if (Test-Path "frontend/.env.production") {
    Copy-Item "frontend/.env.production" -Destination "$distFolder/frontend/"
}

# 5. Comprimir a ZIP
$zipName = "proyecto_dashboard_entregable.zip"
if (Test-Path $zipName) {
    Remove-Item -Force $zipName
}

Write-Host "Comprimiendo archivos en $zipName (esto puede tardar unos minutos)..." -ForegroundColor Yellow
Compress-Archive -Path "$distFolder/*" -DestinationPath $zipName -Force

# 6. Limpiar carpeta temporal
Write-Host "Limpiando archivos temporales..." -ForegroundColor Gray
Remove-Item -Recurse -Force $distFolder

Write-Host ""
Write-Host "====================================================" -ForegroundColor Green
Write-Host "PROYECTO EMPAQUETADO EXITOSAMENTE" -ForegroundColor Green
Write-Host "El archivo $zipName esta listo para transferir." -ForegroundColor Green
Write-Host "====================================================" -ForegroundColor Green

