$ErrorActionPreference = "SilentlyContinue"
$taskName = "OpenCode Casual"
Stop-ScheduledTask -TaskName $taskName
Unregister-ScheduledTask -TaskName $taskName -Confirm:$false
Get-NetTCPConnection -LocalPort 8787 | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
Write-Host "Tarefa '$taskName' removida e porta 8787 liberada."
