# Writes the local Stripe webhook signing secret into backend/.env without displaying it.
# Requires a Stripe CLI that is logged in (stripe login).
$ErrorActionPreference = 'Stop'
$envFile = Join-Path (Split-Path -Parent $PSScriptRoot) 'backend\.env'

if (-not (Test-Path -LiteralPath $envFile)) { throw 'backend/.env not found (copy backend/.env.example).' }
if (-not (Get-Command stripe -ErrorAction SilentlyContinue)) {
    throw 'The "stripe" command was not found. Open a new terminal and try again.'
}

$output = stripe listen --print-secret --events payment_intent.succeeded,payment_intent.payment_failed
$secret = [regex]::Match(($output | Out-String), 'whsec_[A-Za-z0-9]+').Value
if (-not $secret) { throw 'No secret received. Run "stripe login" and try again.' }

$lines = [string[]](Get-Content -LiteralPath $envFile -Encoding UTF8 | ForEach-Object {
        if ($_.StartsWith('STRIPE_WEBHOOK_SECRET=')) { "STRIPE_WEBHOOK_SECRET=$secret" } else { $_ }
    })
# Writes UTF-8 without a byte order mark in every PowerShell version.
[System.IO.File]::WriteAllLines($envFile, $lines)
Write-Host 'STRIPE_WEBHOOK_SECRET saved in backend/.env.' -ForegroundColor Green
