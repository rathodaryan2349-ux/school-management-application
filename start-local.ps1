$ErrorActionPreference = "Stop"
$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path

$DevTools = "C:\Users\Win-10\AppData\Local\Programs\dev-tools"
$NodeDir  = "C:\Users\Win-10\AppData\Local\Programs\nodejs"

if (Test-Path "$DevTools\jdk21\bin") { $env:JAVA_HOME = "$DevTools\jdk21" }
$env:PATH = "$DevTools\jdk21\bin;$DevTools\maven\bin;$DevTools\pgsql\bin;$NodeDir;" + $env:PATH

Write-Host "1. Ensuring PostgreSQL 16 is running on port 5432..." -ForegroundColor Cyan
$pgListening = Get-NetTCPConnection -LocalPort 5432 -State Listen -ErrorAction SilentlyContinue
if (-not $pgListening -and (Test-Path "$DevTools\pgsql\bin\pg_ctl.exe")) {
    & "$DevTools\pgsql\bin\pg_ctl.exe" -D "$DevTools\pgdata" -l "$DevTools\pg.log" start
}

Write-Host "2. Ensuring Spring Boot Backend is running on port 8080..." -ForegroundColor Cyan
$apiListening = Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue
if (-not $apiListening) {
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$env:JAVA_HOME='$DevTools\jdk21'; `$env:PATH='$DevTools\jdk21\bin;$DevTools\maven\bin;' + `$env:PATH; Set-Location '$RootDir\backend'; mvn spring-boot:run"
}

Write-Host "3. Ensuring React Vite Frontend is running on port 5173..." -ForegroundColor Cyan
if (-not (Test-Path "$RootDir\frontend\node_modules")) {
    Set-Location "$RootDir\frontend"
    npm.cmd install
}
$webListening = Get-NetTCPConnection -LocalPort 5173 -State Listen -ErrorAction SilentlyContinue
if (-not $webListening) {
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$env:PATH='$NodeDir;' + `$env:PATH; Set-Location '$RootDir\frontend'; npm.cmd run dev"
}

Write-Host ""
Write-Host "Aurelia International Academy School Ecosystem is ready!" -ForegroundColor Green
Write-Host "  Website & ERP: http://localhost:5173"
Write-Host "  API & Swagger: http://localhost:8080/swagger-ui.html"
