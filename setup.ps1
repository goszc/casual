$ErrorActionPreference = "Stop"

$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$npm = (Get-Command npm.cmd -ErrorAction SilentlyContinue).Source
if (-not $npm) {
  $npm = (Get-Command npm -ErrorAction SilentlyContinue).Source
}
if (-not $npm) {
  throw "Node.js/npm nao encontrado. Instale o Node 20+ e rode de novo."
}

Push-Location (Join-Path $here "app")
try {
  Write-Host "Instalando dependencias da UI..."
  & $npm install --no-audit --no-fund
  Write-Host "Gerando build em public/..."
  & $npm run build
} finally {
  Pop-Location
}

Write-Host ""
Write-Host "Build ok." -ForegroundColor Green
Write-Host "Rode: node server.mjs"
Write-Host "Ou, como admin: powershell -ExecutionPolicy Bypass -File install-task.ps1"
