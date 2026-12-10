param(
    [ValidateSet('Operator', 'Customer')][string]$Role = 'Operator',
    [switch]$Copy
)
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$EnvPath = Join-Path $Root '.env'
if (-not (Test-Path -LiteralPath $EnvPath)) {
    throw 'Run Start-Local.ps1 first to initialize the local review environment.'
}

$Values = @{}
foreach ($Line in Get-Content -LiteralPath $EnvPath) {
    if ($Line -match '^(DEMO_(?:(?:OPERATOR|CUSTOMER)_)?PASSWORD|SEED_DEMO|PANEL_PORT)=(.*)$') {
        $Values[$Matches[1]] = $Matches[2]
    }
}
$UserName = "demo-$($Role.ToLowerInvariant())"
$RoleKey = "DEMO_$($Role.ToUpperInvariant())_PASSWORD"
$Password = if ($Values[$RoleKey]) { $Values[$RoleKey] } else { $Values['DEMO_PASSWORD'] }
if ($Values['SEED_DEMO'] -ne '1' -or -not $Password) {
    throw 'Run the demo setup before requesting local demo credentials.'
}

$Port = if ($Values['PANEL_PORT']) { $Values['PANEL_PORT'] } else { '8080' }
Write-Output "Panel: http://127.0.0.1:$Port"
Write-Output "Username: $UserName"
if ($Copy) {
    Set-Clipboard -Value $Password
    Write-Output 'Local demo password copied to the clipboard.'
} else {
    Write-Output "Local demo password: $Password"
}
