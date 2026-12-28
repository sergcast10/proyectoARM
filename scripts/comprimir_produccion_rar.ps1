$rootPath = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$distFolder = Join-Path $rootPath "DISTRIBUCION_PRODUCCION_DOCKER"
$rarPath = Join-Path $rootPath "PAQUETE_PRODUCCION_DOCKER.rar"
$winrar = "C:\Program Files\WinRAR\Rar.exe"

Write-Host "=================================================================" -ForegroundColor Cyan
Write-Host " COMPRIMIENDO PAQUETE DE PRODUCCION STANDALONE EN FORMATO .RAR" -ForegroundColor Cyan
Write-Host "=================================================================" -ForegroundColor Cyan

if (-not (Test-Path $distFolder)) {
    Write-Host "[ERROR] No se encontro la carpeta $distFolder" -ForegroundColor Red
    exit 1
}

if (-not (Test-Path $winrar)) {
    Write-Host "[ERROR] No se encontro WinRAR en $winrar" -ForegroundColor Red
    exit 1
}

if (Test-Path $rarPath) {
    Remove-Item -Force $rarPath
    Write-Host "[*] Archivo RAR anterior eliminado." -ForegroundColor Yellow
}

Write-Host "[*] Comprimiendo archivos de $distFolder a $rarPath..." -ForegroundColor Yellow
Write-Host "    (Incluyendo dashboard-images.tar para Docker Desktop)..." -ForegroundColor Gray

Push-Location $distFolder
try {
    & $winrar a -m3 -r -y $rarPath *
} finally {
    Pop-Location
}

if (Test-Path $rarPath) {
    $sizeMB = (Get-Item $rarPath).Length / 1MB
    Write-Host "`n=================================================================" -ForegroundColor Green
    Write-Host " PAQUETE RAR GENERADO EXITOSAMENTE" -ForegroundColor Green
    Write-Host " Archivo: $rarPath" -ForegroundColor White
    Write-Host " Tamaño:  $([math]::Round($sizeMB, 2)) MB" -ForegroundColor White
    Write-Host "=================================================================" -ForegroundColor Green
} else {
    Write-Host "[ERROR] No se pudo generar el archivo RAR." -ForegroundColor Red
}
