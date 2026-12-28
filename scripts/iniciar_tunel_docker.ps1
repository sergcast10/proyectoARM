# ===============================================================================
# INICIAR TUNEL CLOUDFLARE EN DOCKER (PARA KIOSCO Y TABLETS)
# ===============================================================================
Set-Location $PSScriptRoot\..

Write-Host ""
Write-Host "===============================================================================" -ForegroundColor Cyan
Write-Host "           INICIANDO TUNEL CLOUDFLARE EN DOCKER DESKTOP" -ForegroundColor Cyan
Write-Host "===============================================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "[*] Levantando contenedor de Tunel en Docker..." -ForegroundColor Yellow

docker compose --profile tunnel up -d tunnel | Out-Null

Write-Host "[*] Aguardando enlace seguro con los servidores de Cloudflare..." -ForegroundColor Gray

$tunnelUrl = $null
$maxRetries = 30

for ($i = 0; $i -lt $maxRetries; $i++) {
    Start-Sleep -Seconds 1
    $logs = docker compose logs tunnel 2>&1 | Out-String
    if ($logs -match 'https:\/\/[a-zA-Z0-9-]+\.trycloudflare\.com') {
        $tunnelUrl = $matches[0]
        break
    }
}

if ($tunnelUrl) {
    # Guardar URL en scratch/tunnel_url.txt para que el backend genere los QR con esta URL
    $scratchDir = Join-Path (Get-Location) "scratch"
    if (-not (Test-Path $scratchDir)) {
        New-Item -ItemType Directory -Path $scratchDir -Force | Out-Null
    }
    Set-Content -Path (Join-Path $scratchDir "tunnel_url.txt") -Value $tunnelUrl -Encoding UTF8

    Write-Host ""
    Write-Host "╔═══════════════════════════════════════════════════════════════════════════════════╗" -ForegroundColor Green
    Write-Host "║                  TUNEL PUBLICO CLOUDFLARE ACTIVO (DOCKER)                        ║" -ForegroundColor Green
    Write-Host "╠═══════════════════════════════════════════════════════════════════════════════════╣" -ForegroundColor Green
    Write-Host "║                                                                                   ║" -ForegroundColor Green
    Write-Host "║  👉 ENLACE PUBLICO HTTPS:                                                         ║" -ForegroundColor White
    Write-Host ("║     {0,-74}║" -f $tunnelUrl) -ForegroundColor Yellow
    Write-Host "║                                                                                   ║" -ForegroundColor Green
    Write-Host "║  📱 PANTALLA KIOSCO (TABLET / IPAD / EXTERNO):                                    ║" -ForegroundColor White
    Write-Host ("║     {0,-74}║" -f "$tunnelUrl/turnos-kiosco") -ForegroundColor Cyan
    Write-Host "║                                                                                   ║" -ForegroundColor Green
    Write-Host "║  📲 CELULARES DE PACIENTES (WIFI / 4G / 5G):                                      ║" -ForegroundColor White
    Write-Host "║     Al escanear el QR del Kiosco, abriran su Ticket Digital en vivo.              ║" -ForegroundColor Gray
    Write-Host "║                                                                                   ║" -ForegroundColor Green
    Write-Host "║  🔒 Certificado SSL HTTPS y WebSockets en tiempo real habilitados                 ║" -ForegroundColor Green
    Write-Host "╚═══════════════════════════════════════════════════════════════════════════════════╝" -ForegroundColor Green
    Write-Host ""
    Write-Host "El tunel permanecera activo en Docker Desktop." -ForegroundColor White
    Write-Host "Para detener el tunel, ejecuta: docker compose --profile tunnel stop tunnel" -ForegroundColor Gray
} else {
    Write-Host "[!] No se pudo obtener la URL del tunel despues de 30 segundos." -ForegroundColor Red
    Write-Host "    Verifica que la PC tenga conexion a internet o revisa los logs con:" -ForegroundColor Yellow
    Write-Host "    docker compose logs tunnel" -ForegroundColor White
}
