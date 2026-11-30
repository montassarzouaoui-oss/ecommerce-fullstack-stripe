# Creates the Render web service described in render.yaml, using the Render CLI.
# Secrets are read from backend/.env and sent to Render without being displayed.
# Requires: "render login" done, and the workspace selected.
$ErrorActionPreference = 'Stop'

$name = 'ecommerce-fullstack-stripe-api'
$repository = 'https://github.com/montassarzouaoui-oss/ecommerce-fullstack-stripe'
$frontend = 'https://ecommerce-fullstack-stripe.vercel.app'
$envFile = Join-Path (Split-Path -Parent $PSScriptRoot) 'backend\.env'

$render = (Get-Command render -ErrorAction SilentlyContinue).Source
if (-not $render) { $render = Join-Path $env:LOCALAPPDATA 'Programs\rendercli\render.exe' }

function Get-EnvValue([string]$Prefix) {
    $line = Get-Content -LiteralPath $envFile -Encoding UTF8 | Where-Object { $_.StartsWith($Prefix) } | Select-Object -First 1
    if ($line) { return $line.Substring($Prefix.Length).Trim() }
}

$mongo = Get-EnvValue '# MONGODB_URI_ATLAS='
$stripeKey = Get-EnvValue 'STRIPE_SECRET_KEY='
if ($mongo -notmatch '^mongodb\+srv://[^<>]+$') { throw 'Atlas connection string not found in backend/.env.' }
if ($stripeKey -notmatch '^sk_test_[A-Za-z0-9]+$') { throw 'A Stripe TEST secret key is required in backend/.env.' }

$existing = & $render services -o json | Out-String
if ($existing -match [regex]::Escape($name)) {
    throw "A service named $name already exists. For Vercel only, run scripts/set-vercel-env.ps1."
}

Write-Host "Creating $name (free plan, Frankfurt)..."
$output = & $render services create --confirm -o json `
    --name $name --type web_service --repo $repository --branch main `
    --runtime node --region frankfurt --plan free --auto-deploy=false `
    --build-command 'npm ci --omit=dev --workspace backend --include-workspace-root=false' `
    --start-command 'node backend/src/server.js' `
    --health-check-path /api/health `
    --env-var 'NODE_VERSION=22' `
    --env-var 'NODE_ENV=production' `
    --env-var "CLIENT_URL=$frontend" `
    --env-var "MONGODB_URI=$mongo" `
    --env-var "STRIPE_SECRET_KEY=$stripeKey" `
    --env-var 'STRIPE_WEBHOOK_SECRET=whsec_pending' 2>&1 | Out-String

# The raw answer may repeat the settings: show only safe parts of it.
function Hide-Secrets([string]$Text) {
    $Text.Replace($mongo, '<mongodb-uri>').Replace($stripeKey, '<stripe-key>') -replace 'mongodb\+srv://\S+', '<mongodb-uri>'
}

if ($LASTEXITCODE -ne 0) {
    Write-Host (Hide-Secrets $output) -ForegroundColor Red
    throw 'Render did not create the service.'
}
$id = [regex]::Match($output, 'srv-[a-z0-9]+').Value
$url = [regex]::Match($output, 'https://[a-z0-9-]+\.onrender\.com').Value
Write-Host "Created. Service id: $id" -ForegroundColor Green
Write-Host "Address: $url"

if ($url) {
    & (Join-Path $PSScriptRoot 'set-vercel-env.ps1') -ApiUrl $url
} else {
    Write-Host 'No address in the answer: run scripts/set-vercel-env.ps1 -ApiUrl <service address>.'
}
