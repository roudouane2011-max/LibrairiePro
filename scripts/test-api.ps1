# LibrairiePro - Full API Test
# Run: .\scripts\test-api.ps1

$ErrorActionPreference = "Stop"
$BASE = "http://localhost:8080"
$PASS = 0
$FAIL = 0

function Test-Endpoint {
    param([string]$Name, [scriptblock]$Action)
    try {
        & $Action | Out-Null
        Write-Host "  [PASS] $Name" -ForegroundColor Green
        $script:PASS++
    } catch {
        Write-Host "  [FAIL] $Name - $($_.Exception.Message)" -ForegroundColor Red
        $script:FAIL++
    }
}

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host " LibrairiePro - Full API Test" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

# 1. Health
Write-Host "1. Health Check" -ForegroundColor Yellow
Test-Endpoint "GET /api/health" {
    Invoke-RestMethod "$BASE/api/health"
}

# 2. Auth
Write-Host "`n2. Authentication" -ForegroundColor Yellow
$loginBody = @{ username = "admin"; password = "admin" } | ConvertTo-Json
$login = Invoke-RestMethod "$BASE/api/auth/login" -Method Post -Body $loginBody -ContentType "application/json"
$H = @{ Authorization = "Bearer $($login.token)" }
Test-Endpoint "POST /api/auth/login" { $login }
Test-Endpoint "GET /api/auth/me" { Invoke-RestMethod "$BASE/api/auth/me" -Headers $H }

# 3. Categories
Write-Host "`n3. Categories" -ForegroundColor Yellow
Test-Endpoint "GET /api/categories" { Invoke-RestMethod "$BASE/api/categories" -Headers $H }
Test-Endpoint "GET /api/categories/tree" { Invoke-RestMethod "$BASE/api/categories/tree" -Headers $H }

# 4. Units
Write-Host "`n4. Units" -ForegroundColor Yellow
Test-Endpoint "GET /api/units" { Invoke-RestMethod "$BASE/api/units" -Headers $H }

# 5. Brands
Write-Host "`n5. Brands" -ForegroundColor Yellow
Test-Endpoint "GET /api/brands" { Invoke-RestMethod "$BASE/api/brands" -Headers $H }

# 6. Products
Write-Host "`n6. Products" -ForegroundColor Yellow
Test-Endpoint "GET /api/products" { Invoke-RestMethod "$BASE/api/products" -Headers $H }

# 7. Customers
Write-Host "`n7. Customers" -ForegroundColor Yellow
Test-Endpoint "GET /api/customers" { Invoke-RestMethod "$BASE/api/customers" -Headers $H }

# 8. Suppliers
Write-Host "`n8. Suppliers" -ForegroundColor Yellow
Test-Endpoint "GET /api/suppliers" { Invoke-RestMethod "$BASE/api/suppliers" -Headers $H }

# 9. Inventory
Write-Host "`n9. Inventory" -ForegroundColor Yellow
Test-Endpoint "GET /api/inventory/movements" { Invoke-RestMethod "$BASE/api/inventory/movements" -Headers $H }

# 10. Sales
Write-Host "`n10. Sales" -ForegroundColor Yellow
Test-Endpoint "GET /api/sales" { Invoke-RestMethod "$BASE/api/sales" -Headers $H }

# 11. Reports
Write-Host "`n11. Reports" -ForegroundColor Yellow
Test-Endpoint "GET /api/reports/dashboard" { Invoke-RestMethod "$BASE/api/reports/dashboard" -Headers $H }
Test-Endpoint "GET /api/reports/daily-sales" { Invoke-RestMethod "$BASE/api/reports/daily-sales?days=7" -Headers $H }
Test-Endpoint "GET /api/reports/top-products" { Invoke-RestMethod "$BASE/api/reports/top-products" -Headers $H }
Test-Endpoint "GET /api/reports/low-stock" { Invoke-RestMethod "$BASE/api/reports/low-stock" -Headers $H }
Test-Endpoint "GET /api/reports/stock-valuation" { Invoke-RestMethod "$BASE/api/reports/stock-valuation" -Headers $H }

# 12. Licensing
Write-Host "`n12. Licensing" -ForegroundColor Yellow
Test-Endpoint "GET /api/licenses" { Invoke-RestMethod "$BASE/api/licenses" -Headers $H }

# Summary
Write-Host "`n========================================" -ForegroundColor Cyan
if ($FAIL -eq 0) {
    Write-Host " ALL TESTS PASSED ($PASS/$($PASS + $FAIL))" -ForegroundColor Green
} else {
    Write-Host " RESULTS: $PASS passed, $FAIL failed" -ForegroundColor Red
}
Write-Host "========================================`n" -ForegroundColor Cyan
