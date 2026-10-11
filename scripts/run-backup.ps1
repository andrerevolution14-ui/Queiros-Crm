# Runs the CRM backup. Called by Windows Task Scheduler every 2 days.
# Output is appended to backups\backup.log
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$logDir = Join-Path $root "backups"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$log = Join-Path $logDir "backup.log"

Add-Content -Path $log -Encoding UTF8 -Value "`n===== $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') ====="
$output = & npm.cmd run db:backup 2>&1 | Out-String
$code = $LASTEXITCODE
Add-Content -Path $log -Encoding UTF8 -Value $output
Add-Content -Path $log -Encoding UTF8 -Value "Exit code: $code"
exit $code
