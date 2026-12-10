$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
Push-Location $Root
try {
    docker info --format '{{.ServerVersion}}'
    if ($LASTEXITCODE -ne 0) { throw 'Start Docker Desktop and use Linux containers.' }
    & (Join-Path $PSScriptRoot 'Initialize-Environment.ps1')
    docker compose up -d --build --wait --wait-timeout 180
    if ($LASTEXITCODE -ne 0) {
        docker compose ps
        docker compose logs --tail 40 gateway php
        throw 'Compose startup failed. See gateway and PHP diagnostics above.'
    }
    $PortSetting = Get-Content .env | Where-Object { $_ -match '^PANEL_PORT=' } | Select-Object -First 1
    $Port = if ($PortSetting) { ($PortSetting -split '=', 2)[1] } else { '8080' }
    $Url = "http://127.0.0.1:$Port"
    Write-Output "Panel: $Url"
    Write-Output 'First installation: docker compose exec backend python manage.py provision_account --role operator'
    docker compose ps
    if ($LASTEXITCODE -ne 0) { throw 'Compose status check failed.' }
} finally {
    Pop-Location
}
