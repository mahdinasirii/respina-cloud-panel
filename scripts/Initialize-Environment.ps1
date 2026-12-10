param(
    [switch]$Demo,
    [ValidateRange(1024, 65535)][int]$Port = 8080
)
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$EnvFile = Join-Path $Root '.env'
if (Test-Path -LiteralPath $EnvFile) {
    Write-Output '.env already exists. Its values were preserved.'
    return
}

function New-Secret {
    $Bytes = New-Object byte[] 24
    $Generator = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try { $Generator.GetBytes($Bytes) } finally { $Generator.Dispose() }
    return [System.BitConverter]::ToString($Bytes).Replace('-', '').ToLowerInvariant()
}

$Seed = if ($Demo) { 1 } else { 0 }
$Lines = @(
    "POSTGRES_ADMIN_PASSWORD=$(New-Secret)"
    "POSTGRES_PASSWORD=$(New-Secret)"
    "HEALTH_DB_PASSWORD=$(New-Secret)"
    "DJANGO_SECRET_KEY=$(New-Secret)$(New-Secret)"
    "DEMO_OPERATOR_PASSWORD=$(New-Secret)"
    "DEMO_CUSTOMER_PASSWORD=$(New-Secret)"
    "SEED_DEMO=$Seed"
    "PANEL_PORT=$Port"
    "DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1"
    "HTTPS_ONLY=0"
)
[System.IO.File]::WriteAllLines($EnvFile, $Lines, (New-Object System.Text.UTF8Encoding($false)))
Write-Output '.env created.'
