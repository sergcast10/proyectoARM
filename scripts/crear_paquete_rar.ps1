$rootPath = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$tempDir = Join-Path $rootPath "temp_rar_pack"
$zipPath = Join-Path $rootPath "PAQUETE_DOCKER_LABSYSPRO.zip"
$rarPath = Join-Path $rootPath "PAQUETE_DOCKER_LABSYSPRO.rar"
$winrar = "C:\Program Files\WinRAR\Rar.exe"

Write-Host "Generando paquete RAR desde ZIP limpio..." -ForegroundColor Cyan

if (Test-Path $tempDir) {
    Remove-Item -Recurse -Force $tempDir
}

Expand-Archive -Path $zipPath -DestinationPath $tempDir -Force

if (Test-Path $rarPath) {
    Remove-Item -Force $rarPath
}

Push-Location $tempDir
try {
    & $winrar a -r -y $rarPath *
} finally {
    Pop-Location
}

if (Test-Path $tempDir) {
    Remove-Item -Recurse -Force $tempDir
}

$sizeMB = (Get-Item $rarPath).Length / 1MB
Write-Host "PAQUETE RAR CREADO EXITOSAMENTE: $([math]::Round($sizeMB, 2)) MB" -ForegroundColor Green
