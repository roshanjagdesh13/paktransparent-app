# Forward the loopback-only pilot to one authorized Android phone.
[CmdletBinding()]
param([switch]$Install, [switch]$Interactive,
      [string]$Adb = (Join-Path $env:LOCALAPPDATA 'Android\Sdk\platform-tools\adb.exe'))
$ErrorActionPreference = 'Stop'
trap {
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}
if (!(Test-Path -LiteralPath $adb)) { $adb = (Get-Command adb.exe).Source }
function Get-PilotPhones {
    & $adb devices | Where-Object { $_ -match '\sdevice$' } | ForEach-Object { ($_ -split '\s')[0] }
}
function Read-PhoneEndpoint([string]$Prompt) {
    $address = (Read-Host $Prompt).Trim()
    if ($address -notmatch '^(10\.\d+|192\.168|172\.(1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}:\d{1,5}$') {
        throw 'Use the private Wi-Fi IP address and port shown on your phone, for example 192.168.1.5:37425.'
    }
    $parts = $address.Split(':')
    $ip = $null
    if (![ipaddress]::TryParse($parts[0], [ref]$ip) -or [int]$parts[1] -lt 1 -or [int]$parts[1] -gt 65535) { throw 'Invalid phone address or port.' }
    return $address
}
$phones = @(Get-PilotPhones)
if (!$phones.Count -and $Interactive) {
    Write-Host 'USB: Connect your phone by data cable. Enable Developer options > USB debugging and approve this PC.'
    Write-Host 'Wi-Fi (Android 11+): Use the same trusted network. Enable Developer options > Wireless debugging.'
    Write-Host 'Only authorize your own PC. Debugging gives this PC access to the phone.'
    $choice = Read-Host 'Press Enter to retry USB, W to pair over Wi-Fi, or R to reconnect a paired phone'
    if ($choice -in 'W','R') {
        if ($choice -eq 'W') {
            Write-Host 'Open Pair device with pairing code. Type the code only into the local adb prompt.'
            $pair = Read-PhoneEndpoint 'Pairing IP address and port'
            & $adb pair $pair
            if ($LASTEXITCODE) { throw 'Pairing failed. Request a new pairing code and retry.' }
        }
        Write-Host 'Return to Wireless debugging. Use IP address & port on the main screen. The pairing port is different.'
        $endpoint = Read-PhoneEndpoint 'Connection IP address and port'
        & $adb connect $endpoint
        if ((& $adb -s $endpoint get-state) -ne 'device') { throw 'Could not reach this phone. Check the connection port and Wi-Fi network.' }
        $phones = @($endpoint)
    } else {
        $phones = @(Get-PilotPhones)
    }
}
if ($phones.Count -ne 1) { throw 'Connect exactly one phone, approve debugging and run again. Close any running Android emulator.' }
$serial = $phones[0]
$backend = Join-Path $PSScriptRoot '..\paktransparent-backend'
$url = 'http://127.0.0.1:3100/health'
if (!(Get-NetTCPConnection -LocalPort 3100 -State Listen -ErrorAction SilentlyContinue)) {
    Start-Process node.exe -WorkingDirectory $backend -ArgumentList 'pilot.mjs' -WindowStyle Hidden
    for ($i=0; $i -lt 20; $i++) {
        Start-Sleep -Milliseconds 500
        try { if ((Invoke-RestMethod $url -TimeoutSec 2).ready) { break } } catch { continue }
    }
}
if ((Invoke-RestMethod $url -TimeoutSec 5).ready -ne $true) { throw 'Local pilot is unavailable.' }
& $adb -s $serial reverse tcp:3100 tcp:3100
if ($LASTEXITCODE) { throw 'Phone forwarding failed.' }
if (!((& $adb -s $serial reverse --list) -match 'tcp:3100\s+tcp:3100')) {
    throw 'Could not confirm the server connection on the phone.'
}
if ($Install) {
    $apk = Join-Path $PSScriptRoot 'build\app\outputs\flutter-apk\app-debug.apk'
    & $adb -s $serial install -r $apk
    if ($LASTEXITCODE) { throw 'Android installation failed.' }
}
Write-Output 'Ready. Reopen PakTransparent on your phone and sign in. First-time citizens can create an account.'
Write-Output 'Keep this PC awake and the debugging connection active. Run again after disconnecting.'
Write-Output 'Turn off debugging when finished.'
