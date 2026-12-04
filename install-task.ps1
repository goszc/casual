$ErrorActionPreference = "Stop"

if (-not ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  throw "Abra o PowerShell como Administrador para registrar a tarefa."
}

$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$taskName = "OpenCode Casual"

# Libera as portas do app (dev server e instancia antiga)
foreach ($port in 8787, 5173) {
  Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue | ForEach-Object {
    Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue
  }
}
Start-Sleep -Seconds 1

$action = New-ScheduledTaskAction -Execute "powershell.exe" `
  -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$here\start.ps1`"" `
  -WorkingDirectory $here

$trigger = New-ScheduledTaskTrigger -AtLogOn -User "$env:USERDOMAIN\$env:USERNAME"

$settings = New-ScheduledTaskSettingsSet `
  -AllowStartIfOnBatteries `
  -DontStopIfGoingOnBatteries `
  -StartWhenAvailable `
  -RestartCount 999 `
  -RestartInterval (New-TimeSpan -Minutes 1) `
  -ExecutionTimeLimit (New-TimeSpan -Seconds 0)

Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Settings $settings `
  -Description "Servidor web do Casual (OpenCode) - sobe no logon e reinicia se cair." -Force | Out-Null

Start-ScheduledTask -TaskName $taskName
Start-Sleep -Seconds 3

try {
  $health = Invoke-RestMethod -Uri "http://localhost:8787/api/health" -TimeoutSec 10
  if ($health.ok) {
    Write-Host "OK - Casual esta em http://localhost:8787" -ForegroundColor Green
  } else {
    Write-Host "A tarefa subiu, mas o health check nao confirmou." -ForegroundColor Yellow
  }
} catch {
  Write-Host "A tarefa foi criada; o servidor ainda esta iniciando. Veja data\server.err.log se demorar." -ForegroundColor Yellow
}

Write-Host "Tarefa: $taskName (Task Scheduler > iniciar no logon)"
