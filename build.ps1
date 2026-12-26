[CmdletBinding(DefaultParameterSetName='Build')]
param(
    [string]$Output = (Join-Path $PSScriptRoot 'out\faf-game'),
    [Parameter(ParameterSetName='Build')][string]$EngineBin = (Join-Path $PSScriptRoot '..\scfa-re\build\clang-x64-release\src'),
    [Parameter(ParameterSetName='Build')][string]$FafData = (Join-Path $PSScriptRoot '..\faf\gamedata'),
    [Parameter(Mandatory,ParameterSetName='Verify')][switch]$Verify
)
$ErrorActionPreference = 'Stop'
$node = (Get-Command node.exe -CommandType Application | Select-Object -First 1).Source
$major = & $node -p 'process.versions.node.split(".")[0]'
if ($LASTEXITCODE -ne 0 -or [int]$major -lt 24) { throw 'Use Node.js 24 or newer.' }
& $node (Join-Path $PSScriptRoot 'spec\reference\audit.mjs')
if ($LASTEXITCODE -ne 0) { throw 'Specification check failed.' }
$tool = Join-Path $PSScriptRoot 'tools\package.mjs'
if ($Verify) {
    & $node $tool verify $Output
} else {
    & $node $tool build $Output $EngineBin $FafData
}
if ($LASTEXITCODE -ne 0) { throw 'Package check failed.' }
