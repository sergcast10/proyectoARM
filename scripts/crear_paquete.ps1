Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$rootPath = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$zipPath = Join-Path $rootPath "PAQUETE_DOCKER_LABSYSPRO.zip"

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host " CREANDO PAQUETE COMPRIMIDO PARA DOCKER DESKTOP" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan

if (Test-Path $zipPath) {
    Remove-Item -Force $zipPath
    Write-Host "[*] Archivo ZIP previo eliminado." -ForegroundColor Yellow
}

$zip = [System.IO.Compression.ZipFile]::Open($zipPath, [System.IO.Compression.ZipArchiveMode]::Create)

$excludeFolders = @('node_modules', '.git', 'tmp', 'scratch', '.wwebjs_auth', 'dashboard proyecto', 'dist', '.vscode', '.idea')
$excludeExtensions = @('.zip', '.tar', '.gz', '.rar', '.log')
$excludeRootFiles = @('dashboard-images.tar', 'stack.log', 'nodemon_debug.log')

# 1. Agregar archivos clave en la raíz
Write-Host "`n[*] Agregando archivos de raiz..." -ForegroundColor Yellow
Get-ChildItem -Path $rootPath -File -Force | ForEach-Object {
    if ($excludeExtensions -notcontains $_.Extension -and $excludeRootFiles -notcontains $_.Name) {
        $entryName = $_.Name
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $entryName, [System.IO.Compression.CompressionLevel]::Optimal)
        Write-Host "  + $entryName" -ForegroundColor Gray
    }
}

# 2. Agregar carpetas seleccionadas necesarias para el build y ejecución
$targetFolders = @('backend', 'frontend', 'tools', 'scripts', 'infra')

Write-Host "`n[*] Procesando modulos y carpetas..." -ForegroundColor Yellow
foreach ($folderName in $targetFolders) {
    $folderPath = Join-Path $rootPath $folderName
    if (Test-Path $folderPath) {
        Get-ChildItem -Path $folderPath -Recurse -File -Force | ForEach-Object {
            $relPath = $_.FullName.Substring($rootPath.Length + 1).Replace('\', '/')
            
            $skip = $false
            foreach ($ex in $excludeFolders) {
                if ($relPath -like "*$ex/*" -or $relPath -like "*$ex" -or $relPath -like "$ex/*") {
                    $skip = $true
                    break
                }
            }
            if ($excludeExtensions -contains $_.Extension) {
                $skip = $true
            }

            if (-not $skip) {
                [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $relPath, [System.IO.Compression.CompressionLevel]::Optimal)
            }
        }
        Write-Host "  + Carpeta: $folderName [OK]" -ForegroundColor Green
    }
}

$zip.Dispose()

$fileSize = (Get-Item $zipPath).Length / 1MB
Write-Host "`n==================================================" -ForegroundColor Green
Write-Host " PAQUETE ZIP GENERADO CON EXITO" -ForegroundColor Green
Write-Host " Archivo: $zipPath" -ForegroundColor White
Write-Host " Tamaño:  $([math]::Round($fileSize, 2)) MB" -ForegroundColor White
Write-Host "==================================================" -ForegroundColor Green

# 3. Generar versión .RAR automáticamente si WinRAR está instalado
$rarPath = Join-Path $rootPath "PAQUETE_DOCKER_LABSYSPRO.rar"
$winrar = "C:\Program Files\WinRAR\Rar.exe"
if (-not (Test-Path $winrar)) {
    if (Test-Path "C:\Program Files (x86)\WinRAR\Rar.exe") {
        $winrar = "C:\Program Files (x86)\WinRAR\Rar.exe"
    }
}

if (Test-Path $winrar) {
    Write-Host "`n[*] Creando automaticamente la version .RAR con WinRAR..." -ForegroundColor Cyan
    if (Test-Path $rarPath) {
        Remove-Item -Force $rarPath
    }
    $tempDir = Join-Path $rootPath "temp_rar_pack"
    if (Test-Path $tempDir) {
        Remove-Item -Recurse -Force $tempDir
    }
    Expand-Archive -Path $zipPath -DestinationPath $tempDir -Force
    Push-Location $tempDir
    try {
        & $winrar a -m3 -r -y $rarPath * | Out-Null
    } finally {
        Pop-Location
        if (Test-Path $tempDir) {
            Remove-Item -Recurse -Force $tempDir
        }
    }
    
    if (Test-Path $rarPath) {
        $rarSize = (Get-Item $rarPath).Length / 1MB
        Write-Host "==================================================" -ForegroundColor Green
        Write-Host " PAQUETE RAR GENERADO CON EXITO" -ForegroundColor Green
        Write-Host " Archivo: $rarPath" -ForegroundColor White
        Write-Host " Tamaño:  $([math]::Round($rarSize, 2)) MB" -ForegroundColor White
        Write-Host "==================================================" -ForegroundColor Green
    }
} else {
    Write-Host "[!] WinRAR no encontrado en C:\Program Files\WinRAR\Rar.exe. Se conservo solo el .ZIP" -ForegroundColor Yellow
}

