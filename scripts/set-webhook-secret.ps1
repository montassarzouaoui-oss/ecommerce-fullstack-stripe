# Writes the local Stripe webhook signing secret into backend/.env without displaying it.
# Requires PowerShell 7 and a Stripe CLI that is logged in (stripe login).
$ErrorActionPreference = 'Stop'
$envFile = Join-Path $PSScriptRoot '..' 'backend' '.env'

if (-not (Test-Path -LiteralPath $envFile)) { throw 'backend/.env not found (copy backend/.env.example).' }

$secret = (stripe listen --print-secret --events payment_intent.succeeded,payment_intent.payment_failed | Out-String).Trim()
if ($secret -notmatch '^whsec_[A-Za-z0-9]+$') { throw 'No secret received. Run "stripe login" and try again.' }

$lines = Get-Content -LiteralPath $envFile | ForEach-Object {
    if ($_.StartsWith('STRIPE_WEBHOOK_SECRET=')) { "STRIPE_WEBHOOK_SECRET=$secret" } else { $_ }
}
Set-Content -LiteralPath $envFile -Value $lines -Encoding utf8NoBOM
Write-Host 'STRIPE_WEBHOOK_SECRET saved in backend/.env.' -ForegroundColor Green
