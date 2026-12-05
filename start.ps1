$ErrorActionPreference = "Stop"

$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$node = (Get-Command node.exe -ErrorAction SilentlyContinue).Source
if (-not $node) { $node = Join-Path $env:ProgramFiles "nodejs\node.exe" }
if (-not (Test-Path $node)) { throw "Node.js nao encontrado. Instale o Node ou ajuste este script." }

$server = Join-Path $here "server.mjs"
$out = Join-Path $here "data\server.log"
$err = Join-Path $here "data\server.err.log"
New-Item -ItemType Directory -Force -Path (Join-Path $here "data") | Out-Null

# 8788 neste PC: a porta 8787 esta reservada para o app Palco.
$env:CASUAL_PORT = "8788"
$existing = Get-NetTCPConnection -LocalPort 8788 -State Listen -ErrorAction SilentlyContinue
if ($existing) {
  Add-Content -Path $err -Value "$(Get-Date -Format o) porta 8788 ja em uso; saindo para nao duplicar."
  exit 0
}

$process = Start-Process -FilePath $node -ArgumentList @("`"$server`"") -WorkingDirectory $here -WindowStyle Hidden -PassThru -RedirectStandardOutput $out -RedirectStandardError $err
$process.WaitForExit()
exit $process.ExitCode
