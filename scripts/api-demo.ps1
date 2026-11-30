# Calls every API route in order and prints the results.
# Requires PowerShell 7, a running API (npm run dev) and a seeded database (npm run seed).
param([string]$Api = 'http://localhost:5000/api')

$ErrorActionPreference = 'Stop'

function Invoke-Api([string]$Method, [string]$Path, $Body) {
    $request = @{ Method = $Method; Uri = "$Api$Path"; SkipHttpErrorCheck = $true; StatusCodeVariable = 'status' }
    if ($Body) { $request.Body = ($Body | ConvertTo-Json); $request.ContentType = 'application/json' }
    $response = Invoke-RestMethod @request

    Write-Host "$Method $Path -> $status" -ForegroundColor Cyan
    return $response
}

(Invoke-Api GET '/health') | ConvertTo-Json -Compress

$list = Invoke-Api GET '/products?category=monitors&limit=2'
$list.data | Format-Table name, price, stock | Out-String
$list.pagination | ConvertTo-Json -Compress

$found = Invoke-Api GET '/products?search=clavier'
"search 'clavier': $($found.pagination.total) result(s)"

$product = $list.data[0]
(Invoke-Api GET "/products/$($product.id)").name

$cart = Invoke-Api POST '/cart'
$path = "/cart/$($cart.cartId)"
(Invoke-Api POST "$path/items" @{ productId = $product.id; quantity = 2 }).total
(Invoke-Api PATCH "$path/items/$($product.id)" @{ quantity = 3 }).total
(Invoke-Api GET $path) | Select-Object itemCount, total, currency | ConvertTo-Json -Compress

# Expected errors
(Invoke-Api PATCH "$path/items/$($product.id)" @{ quantity = 999 }).error | ConvertTo-Json -Compress
(Invoke-Api PATCH "$path/items/$($product.id)" @{ quantity = 0 }).error | ConvertTo-Json -Compress -Depth 4
(Invoke-Api GET '/products/123').error.code

(Invoke-Api DELETE "$path/items/$($product.id)").itemCount
(Invoke-Api DELETE $path).itemCount
