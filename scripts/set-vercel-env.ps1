# Sets the two public build variables of the Vercel project.
# The publishable key is read from frontend/.env. Requires "vercel login".
param(
    [Parameter(Mandatory)][ValidatePattern('^https://[a-z0-9-]+\.onrender\.com$')][string]$ApiUrl
)
$ErrorActionPreference = 'Stop'
$envFile = Join-Path (Split-Path -Parent $PSScriptRoot) 'frontend\.env'

# Identifiers of the project, not credentials.
$env:VERCEL_ORG_ID = 'team_CGVtbTOd0GdtO4uPgfKG8y0i'
$env:VERCEL_PROJECT_ID = 'prj_VQnjuSTIUSpotIlEvMxjfz92m85h'

$line = Get-Content -LiteralPath $envFile -Encoding UTF8 | Where-Object { $_.StartsWith('VITE_STRIPE_PUBLISHABLE_KEY=') } | Select-Object -First 1
$key = if ($line) { $line.Split('=', 2)[1].Trim() }
if ($key -notmatch '^pk_test_[A-Za-z0-9]+$') { throw 'A Stripe TEST publishable key is required in frontend/.env.' }

$variables = [ordered]@{
    VITE_API_URL                = "$ApiUrl/api"
    VITE_STRIPE_PUBLISHABLE_KEY = $key
}
foreach ($name in $variables.Keys) {
    # --no-sensitive: the CI build must be able to read these values, which are public anyway.
    vercel env add $name production --force --no-sensitive --yes --value $variables[$name] | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "Vercel did not save $name. Check 'vercel login' and try again." }
    Write-Host "Vercel: $name saved." -ForegroundColor Green
}
