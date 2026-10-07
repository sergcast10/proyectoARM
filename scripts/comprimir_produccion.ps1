Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$rootPath = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$distFolder = Join-Path $rootPath "DISTRIBUCION_PRODUCCION_DOCKER"
$zipPath = Join-Path $rootPath "PAQUETE_PRODUCCION_DOCKER.zip"

Write-Host "=================================================================" -ForegroundColor Cyan
Write-Host " COMPRIMIENDO PAQUETE DE PRODUCCION STANDALONE" -ForegroundColor Cyan
Write-Host "=================================================================" -ForegroundColor Cyan

if (Test-Path $zipPath) {
    Remove-Item -Force $zipPath
    Write-Host "[*] Eliminando archivo ZIP anterior..." -ForegroundColor Yellow
}

Write-Host "[*] Comprimiendo archivos de $distFolder..." -ForegroundColor Yellow
Write-Host "    (Esto puede demorar un par de minutos debido al archivo de imagenes .tar)..." -ForegroundColor Gray

# Comprimir la carpeta completa
[System.IO.Compression.ZipFile]::CreateFromDirectory($distFolder, $zipPath, [System.IO.Compression.CompressionLevel]::Fastest, $false)

$fileSizeMB = (Get-Item $zipPath).Length / 1MB
Write-Host "`n=================================================================" -ForegroundColor Green
Write-Host " ARCHIVO ZIP CREADO EXITOSAMENTE" -ForegroundColor Green
Write-Host " Ubicacion: $zipPath" -ForegroundColor White
Write-Host " Tamaño:    $([math]::Round($fileSizeMB, 2)) MB" -ForegroundColor White
Write-Host "=================================================================" -ForegroundColor Green
