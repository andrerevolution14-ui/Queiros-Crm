# Registers (or updates) the Windows scheduled task that backs up the CRM every 2 days.
# Usage: powershell -ExecutionPolicy Bypass -File scripts\register-backup-task.ps1
$ErrorActionPreference = "Stop"

$taskName = "Queiros-CRM Backup"
$runner = Join-Path $PSScriptRoot "run-backup.ps1"

$action = New-ScheduledTaskAction -Execute "powershell.exe" `
  -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$runner`""

$trigger = New-ScheduledTaskTrigger -Daily -DaysInterval 2 -At "12:00"

# StartWhenAvailable: if the PC was off at 12:00, run as soon as it is turned on
$settings = New-ScheduledTaskSettingsSet `
  -StartWhenAvailable `
  -RunOnlyIfNetworkAvailable `
  -AllowStartIfOnBatteries `
  -DontStopIfGoingOnBatteries `
  -ExecutionTimeLimit (New-TimeSpan -Minutes 30)

Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Settings $settings `
  -Description "Backup automatico do Queiros CRM (a cada 2 dias)" -Force | Out-Null

Write-Host "Scheduled task '$taskName' registered: every 2 days at 12:00."
