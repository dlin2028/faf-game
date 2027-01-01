[CmdletBinding(DefaultParameterSetName='Build')]
param(
    [ValidateNotNullOrEmpty()][string]$Output,
    [ValidateScript({ $_ -cin 'sim-32','sim-33','sim-34','sim-35','sim-36','sim-37','sim-38','sim-39','sim-40','sim-41','sim-42','sim-43','sim-44','sim-45','sim-46','sim-47','sim-48','sim-49','sim-50','sim-51','sim-52','sim-53','sim-54','sim-55','sim-56','sim-57','sim-58','sim-59','sim-60','sim-61','sim-62','sim-63','sim-64','sim-65','sim-66','sim-67','sim-68','sim-69','sim-70','sim-71','sim-72','sim-73','sim-74','sim-75','sim-76','sim-77','sim-78','sim-79','sim-80','sim-81','sim-82','sim-83','sim-84','sim-85','sim-86','sim-87','sim-88','sim-89','sim-90','sim-91','sim-92','sim-93','sim-94','sim-95','sim-96','sim-97','sim-98','sim-99','sim-100','sim-101','sim-102','sim-103','sim-104','sim-105','sim-106','sim-107','sim-108','sim-109','sim-110','sim-111','sim-112','sim-113','sim-114','sim-115','sim-116','sim-117','sim-118','sim-119','sim-120','sim-121','sim-122','sim-123','sim-124','sim-125','sim-126','sim-127','sim-128','sim-129','sim-130','sim-131','sim-132' })][string]$Edition = 'sim-32',
    [switch]$NativeLauncher,
    [switch]$LocalLauncher,
    [switch]$PlayerLauncher,
    [Parameter(ParameterSetName='Build')][ValidateNotNullOrEmpty()][string]$EngineBin,
    [Parameter(ParameterSetName='Build')][ValidateNotNullOrEmpty()][string]$FafData,
    [Parameter(Mandatory,ParameterSetName='Verify')][switch]$Verify
)
$ErrorActionPreference = 'Stop'
if (!$Output) { $Output = Join-Path $PSScriptRoot 'out\faf-game' }
if (!$EngineBin) { $EngineBin = Join-Path $PSScriptRoot '..\scfa-re\build\clang-x64-release\src' }
if (!$FafData) { $FafData = Join-Path $PSScriptRoot '..\faf\gamedata' }
$selection = @('--edition',$Edition)
if ([int]$LocalLauncher.IsPresent + [int]$NativeLauncher.IsPresent + [int]$PlayerLauncher.IsPresent -gt 1) {
    throw 'Select one launcher profile.'
}
if ($PlayerLauncher) {
    if ($Edition -cne 'sim-108') { throw 'Use -PlayerLauncher with sim-108.' }
    $selection += '--player-launcher'
}
if ($LocalLauncher) { $selection += '--local-launcher' }
if ($NativeLauncher) {
    if ($Edition -cnotin 'sim-34','sim-36','sim-37','sim-38','sim-39','sim-40','sim-41','sim-42','sim-43','sim-44','sim-45','sim-46','sim-47','sim-48','sim-49','sim-50','sim-51','sim-52','sim-53','sim-54','sim-55','sim-56','sim-57','sim-58','sim-59','sim-60','sim-61','sim-62','sim-63','sim-64','sim-65','sim-66','sim-67','sim-68','sim-69','sim-70','sim-71','sim-72','sim-73','sim-74','sim-75','sim-76','sim-77','sim-78','sim-79','sim-80','sim-81','sim-82','sim-83','sim-84','sim-85','sim-86','sim-87','sim-88','sim-89','sim-90','sim-91','sim-92','sim-93','sim-94','sim-95','sim-96','sim-97','sim-98','sim-99','sim-100','sim-101','sim-102','sim-103','sim-104','sim-105','sim-106','sim-107','sim-108','sim-109','sim-110','sim-111','sim-112','sim-113','sim-114','sim-115','sim-116','sim-117','sim-118','sim-119','sim-120','sim-121','sim-122','sim-123','sim-124','sim-125','sim-126','sim-127','sim-128','sim-129','sim-130','sim-131','sim-132') { throw 'The native launcher requires -Edition sim-34, sim-36, sim-37, sim-38, sim-39, sim-40, sim-41, sim-42, sim-43, sim-44, sim-45, sim-46, sim-47, sim-48, sim-49, sim-50, sim-51, sim-52, sim-53, sim-54, sim-55, sim-56, sim-57, sim-58, sim-59, sim-60, sim-61, sim-62, sim-63, sim-64, sim-65, sim-66, sim-67, sim-68, sim-69, sim-70, sim-71, sim-72, sim-73, sim-74, sim-75, sim-76, sim-77, sim-78, sim-79, sim-80, sim-81, sim-82, sim-83, sim-84, sim-85, sim-86, sim-87, sim-88, sim-89, sim-90, sim-91, sim-92, sim-93, sim-94, sim-95, sim-96, sim-97, sim-98, sim-99, sim-100, sim-101, sim-102, sim-103, sim-104, sim-105, sim-106, sim-107, sim-108, sim-109, sim-110, sim-111, sim-112, sim-113, sim-114, sim-115, sim-116, sim-117, sim-118, sim-119, sim-120, sim-121, sim-122, sim-123, sim-124, sim-125, sim-126, sim-127, sim-128, sim-129, sim-130, sim-131 or sim-132.' }
    $selection += '--native-launcher'
}
$node = (Get-Command node.exe -CommandType Application | Select-Object -First 1).Source
$major = & $node -p 'parseInt(process.versions.node,10)'
if ($LASTEXITCODE -ne 0 -or [int]$major -lt 24) { throw 'Use Node.js 24 or newer.' }
& $node (Join-Path $PSScriptRoot 'spec\reference\audit.mjs')
if ($LASTEXITCODE -ne 0) { throw 'Specification check failed.' }
$tool = Join-Path $PSScriptRoot 'tools\package.mjs'
$Output = $Output.Replace('\','/')
if ($Verify) {
    & $node $tool @selection verify $Output
} else {
    $EngineBin = $EngineBin.Replace('\','/')
    $FafData = $FafData.Replace('\','/')
    & $node $tool @selection build $Output $EngineBin $FafData
}
if ($LASTEXITCODE -ne 0) { throw 'Package check failed.' }
