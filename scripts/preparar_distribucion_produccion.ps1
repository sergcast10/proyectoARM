$rootPath = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$distFolder = Join-Path $rootPath "DISTRIBUCION_PRODUCCION_DOCKER"

Write-Host "=================================================================" -ForegroundColor Cyan
Write-Host " CREANDO PAQUETE DE PRODUCCION STANDALONE (CON IMAGENES .TAR)" -ForegroundColor Cyan
Write-Host "=================================================================" -ForegroundColor Cyan

# 1. Crear carpeta de salida si no existe
if (-not (Test-Path $distFolder)) {
    New-Item -ItemType Directory -Path $distFolder -Force | Out-Null
}

# 2. Copiar dashboard-images.tar
$tarSource = Join-Path $rootPath "dashboard-images.tar"
if (Test-Path $tarSource) {
    Write-Host "[*] Copiando 'dashboard-images.tar' a la carpeta de produccion..." -ForegroundColor Yellow
    Copy-Item $tarSource (Join-Path $distFolder "dashboard-images.tar") -Force
    Write-Host "[OK] 'dashboard-images.tar' copiado con exito." -ForegroundColor Green
}

# 3. Copiar docker-compose.prod.yml como docker-compose.yml
Write-Host "[*] Copiando configuracion docker-compose de produccion..." -ForegroundColor Yellow
Copy-Item (Join-Path $rootPath "docker-compose.prod.yml") (Join-Path $distFolder "docker-compose.yml") -Force

# 4. Copiar .env de produccion
Write-Host "[*] Configurando variables de entorno (.env de produccion)..." -ForegroundColor Yellow
if (Test-Path (Join-Path $rootPath ".env.production")) {
    Copy-Item (Join-Path $rootPath ".env.production") (Join-Path $distFolder ".env") -Force
} elseif (Test-Path (Join-Path $rootPath ".env")) {
    Copy-Item (Join-Path $rootPath ".env") (Join-Path $distFolder ".env") -Force
}
Copy-Item (Join-Path $rootPath ".env.example") (Join-Path $distFolder ".env.example") -Force

# 5. Copiar scripts ejecutables existentes
$filesToCopy = @('INSTALADOR_RAPIDO.bat', 'iniciar_sistema.bat', 'detener_sistema.bat', 'LEEME_INSTALACION.txt')
foreach ($f in $filesToCopy) {
    $src = Join-Path $rootPath $f
    if (Test-Path $src) {
        Copy-Item $src (Join-Path $distFolder $f) -Force
        Write-Host "  + Copiado: $f" -ForegroundColor Green
    }
}

Write-Host "`n=================================================================" -ForegroundColor Green
Write-Host " PAQUETE LISTO EN LA CARPETA:" -ForegroundColor Green
Write-Host " $distFolder" -ForegroundColor White
Write-Host "=================================================================" -ForegroundColor Green
