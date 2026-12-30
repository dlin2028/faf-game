#requires -Version 5.1
[CmdletBinding()]
param(
    [Parameter(Position=0)][string]$Output,
    [string]$EngineBin,
    [string]$FafData
)
$ErrorActionPreference = 'Stop'

# Advance both values together after verifying the local launcher build.
$playProfile = @{
    Edition = 'sim-100'
    Manifest = '305ab14b540f425bd291553395c1ae81d6ae7c6444d5e39865b034693fb8f6e2'
}

function Get-LocalPlayPath([string]$Path) {
    $parts = ($Path -replace '^[a-z]:[\\/]', '') -split '[\\/]'
    if ([string]::IsNullOrWhiteSpace($Path) -or $Path -match '^[\\/]' -or
        $parts -match '[\x00-\x1f<>:"|?*]' -or $parts -match '^(con|prn|aux|nul|com[1-9]|lpt[1-9])([ .]|$)' -or
        $parts -match '^(?!\.{1,2}$).*[ .]$') {
        throw "Use a local folder path. Example: .\Install-Play.ps1 -Output '.\Local Play'"
    }
    $full = [IO.Path]::GetFullPath([IO.Path]::Combine($PWD.ProviderPath, $Path))
    if ($full -notmatch '^[a-z]:\\' -or [IO.DriveInfo]::new($full).DriveType -notin 'Fixed','Removable','Ram') {
        throw 'Use a local drive.'
    }
    $current = [IO.Path]::GetPathRoot($full)
    foreach ($part in $full.Substring($current.Length).Split('\')) {
        $current = [IO.Path]::Combine($current, $part)
        if (!(Test-Path -LiteralPath $current)) { break }
        if ([IO.File]::GetAttributes($current) -band [IO.FileAttributes]::ReparsePoint) {
            throw "Choose a path without links. Found $current"
        }
    }
    if ($full.Length -eq 3) { return $full }
    return $full.TrimEnd('\')
}

$destination = Get-LocalPlayPath $Output
if (Test-Path -LiteralPath $destination) {
    throw "Choose a new folder. Already exists: $destination"
}
foreach ($name in 'game','faf','scfa-re') {
    $protected = [IO.Path]::Combine((Split-Path -Parent $PSScriptRoot), $name)
    if ($destination -eq $protected -or $destination.StartsWith($protected + '\', [StringComparison]::OrdinalIgnoreCase)) {
        throw "Choose a folder outside $protected"
    }
}
$inputs = @{}
foreach ($name in 'EngineBin','FafData') {
    if ($PSBoundParameters.ContainsKey($name)) {
        $inputs[$name] = Get-LocalPlayPath $PSBoundParameters[$name]
    }
}

# Verify a fresh sibling before publishing. Directory.Move refuses an occupied target.
$draft = Join-Path (Split-Path -Parent $destination) ('.play-' + [guid]::NewGuid().ToString('N'))
$builder = Join-Path $PSScriptRoot 'build.ps1'
$selection = @{ Output = $draft; Edition = $playProfile.Edition; LocalLauncher = $true }
& $builder @selection @inputs
& $builder @selection -Verify
$hasher = [Security.Cryptography.SHA256]::Create()
try {
    $bytes = [IO.File]::ReadAllBytes((Join-Path $draft 'manifest.json'))
    $actual = [BitConverter]::ToString($hasher.ComputeHash($bytes)).Replace('-', '')
} finally {
    $hasher.Dispose()
}
if ($actual -ne $playProfile.Manifest) {
    throw "Unexpected local manifest for $($playProfile.Edition) in $draft. Got $actual"
}
[IO.Directory]::Move($draft, $destination)
Write-Host "Installed $($playProfile.Edition). Open $(Join-Path $destination 'Maps.cmd') to play."
