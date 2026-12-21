# Forward the loopback-only pilot server to one USB-connected Android phone.
[CmdletBinding()]
param([switch]$Install)
$ErrorActionPreference = 'Stop'
$adb = Join-Path $env:LOCALAPPDATA 'Android\Sdk\platform-tools\adb.exe'
if (!(Test-Path -LiteralPath $adb)) { $adb = (Get-Command adb.exe).Source }
$phones = @(& $adb devices | Where-Object { $_ -match '\sdevice$' })
if ($phones.Count -ne 1) { throw 'Connect one Android device and approve USB debugging on the phone.' }
$serial = ($phones[0] -split '\s')[0]
$backend = Join-Path $PSScriptRoot '..\paktransparent-backend'
$url = 'http://127.0.0.1:3100/health'
if (!(Get-NetTCPConnection -LocalPort 3100 -State Listen -ErrorAction SilentlyContinue)) {
    Start-Process node.exe -WorkingDirectory $backend -ArgumentList 'pilot.mjs' -WindowStyle Hidden
    Start-Sleep -Seconds 3
}
if ((Invoke-RestMethod $url -TimeoutSec 5).ready -ne $true) { throw 'Local pilot is unavailable.' }
& $adb -s $serial reverse tcp:3100 tcp:3100
if ($LASTEXITCODE) { throw 'USB forwarding failed.' }
if ($Install) {
    $apk = Join-Path $PSScriptRoot 'build\app\outputs\flutter-apk\app-debug.apk'
    & $adb -s $serial install -r $apk
    if ($LASTEXITCODE) { throw 'Android installation failed.' }
}
Write-Output 'Connected. Keep the USB cable attached for online features.'
