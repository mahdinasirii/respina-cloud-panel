$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
Push-Location $Root
try {
    docker info --format '{{.ServerVersion}}'
    if ($LASTEXITCODE -ne 0) { throw 'Start Docker Desktop and use Linux containers.' }
    & (Join-Path $PSScriptRoot 'Initialize-Environment.ps1') -Demo
    docker compose up -d --build --wait --wait-timeout 180
    if ($LASTEXITCODE -ne 0) { throw 'Compose startup failed. Run docker compose ps and docker compose logs --tail 80.' }
    $PortSetting = Get-Content .env | Where-Object { $_ -match '^PANEL_PORT=' } | Select-Object -First 1
    $Port = if ($PortSetting) { ($PortSetting -split '=', 2)[1] } else { '8080' }
    $Url = "http://127.0.0.1:$Port"
    Write-Output "Panel: $Url"
    Write-Output 'Demo usernames: demo-operator and demo-customer'
    Write-Output 'Copy the local demo password: powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Show-DemoAccess.ps1 -Copy'
    Write-Output 'On PowerShell 7: pwsh -File ./scripts/Show-DemoAccess.ps1'
    docker compose ps
    if ($LASTEXITCODE -ne 0) { throw 'Compose status check failed.' }
} finally {
    Pop-Location
}
