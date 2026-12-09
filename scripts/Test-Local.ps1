$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
Push-Location $Root
try {
    Get-Content -Raw (Join-Path $PSScriptRoot 'smoke.py') | docker compose exec -T backend python -
    if ($LASTEXITCODE -ne 0) { throw 'HTTP smoke test failed.' }
} finally {
    Pop-Location
}
