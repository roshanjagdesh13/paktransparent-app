# Windows-only launcher. Keep the key out of source control, output and history.
param([switch]$VerifyEvidence)
$ErrorActionPreference = 'Stop'
if (-not $IsWindows) { throw 'Use PowerShell 7 on Windows.' }
$directory = Join-Path $env:LOCALAPPDATA 'PakistanTransparent'
$keyFile = Join-Path $directory 'quarantine.dpapi'
$prior = $env:PT_EVIDENCE_KEY
Push-Location $PSScriptRoot
try {
    if (-not $prior) {
        if (-not (Test-Path -LiteralPath $keyFile)) {
            if ($VerifyEvidence) { throw 'No saved key. Supply PT_EVIDENCE_KEY.' }
            [IO.Directory]::CreateDirectory($directory) | Out-Null
            $bytes = [Security.Cryptography.RandomNumberGenerator]::GetBytes(32)
            $secret = ConvertTo-SecureString ([Convert]::ToHexString($bytes)) -AsPlainText -Force
            $protected = ConvertFrom-SecureString $secret
            $stream = [IO.File]::Open($keyFile, [IO.FileMode]::CreateNew)
            try {
                $encoded = [Text.Encoding]::UTF8.GetBytes($protected)
                $stream.Write($encoded, 0, $encoded.Length)
            } finally { $stream.Dispose() }
        }
        $secret = ConvertTo-SecureString ([IO.File]::ReadAllText($keyFile))
        $env:PT_EVIDENCE_KEY = ConvertFrom-SecureString $secret -AsPlainText
    }
    if ($env:PT_EVIDENCE_KEY -notmatch '^[0-9A-Fa-f]{64}$') { throw 'Invalid evidence key.' }
    if ($VerifyEvidence) { node pilot.mjs check-evidence }
    else { node pilot.mjs }
    if ($LASTEXITCODE -ne 0) { throw 'Pilot command failed.' }
} finally {
    $env:PT_EVIDENCE_KEY = $prior
    Pop-Location
}
