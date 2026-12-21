# Isolate the phone and server so this check never sends commands to a device.
$ErrorActionPreference = 'Stop'
function Get-NetTCPConnection { return $true }
function Invoke-RestMethod { return @{ready=$true} }
function Read-Host { return $answers.Dequeue() }
foreach ($mode in 'USB','W','R') {
    $answers = [Collections.Generic.Queue[string]]::new()
    $calls = [Collections.Generic.List[string]]::new()
    if ($mode -ne 'USB') {
        $answers.Enqueue($mode)
        if ($mode -eq 'W') { $answers.Enqueue('192.168.1.10:37001') }
        $answers.Enqueue('192.168.1.10:37002')
    }
    $LASTEXITCODE = 0
    & "$PSScriptRoot/../connect-phone.ps1" -Interactive -Adb "$PSScriptRoot/phone-adb-fixture.ps1"
    if ($LASTEXITCODE -ne 0) { throw 'Helper failed' }
    $id = if ($mode -eq 'USB') { 'TEST' } else { '192.168.1.10:37002' }
    if ($calls -notcontains "-s $id reverse tcp:3100 tcp:3100") { throw 'Missing forwarding' }
    if (($mode -eq 'W') -ne ($calls -contains 'pair 192.168.1.10:37001')) { throw 'Unexpected pairing state' }
    if ($answers.Count) { throw 'Unused responses' }
    Write-Output "Passed $mode"
}
