[CmdletBinding()]
param(
    [string]$Engine = (Join-Path $PSScriptRoot '../scfa-re'),
    [string]$Build = (Join-Path $PSScriptRoot '.tools-build'),
    [ValidateRange(1,64)][int]$Jobs = 4,
    [switch]$ConfigureOnly
)

$ErrorActionPreference = 'Stop'
$Engine = (Resolve-Path -LiteralPath $Engine).Path
$Build = [IO.Path]::GetFullPath($Build)
$pin = '3478e1617c8d20e97d5ec1789c58b70ebf759406'
$revision = git -C $Engine rev-parse HEAD
if ($LASTEXITCODE -ne 0 -or $revision -ne $pin) { throw "Expected scfa-re $pin at $Engine" }

$vswhere = "${env:ProgramFiles(x86)}/Microsoft Visual Studio/Installer/vswhere.exe"
$priorPath = $env:PATH
try {
    if (Test-Path -LiteralPath $vswhere) {
        $vs = & $vswhere -latest -products '*' -requires Microsoft.VisualStudio.Component.VC.CMake.Project -property installationPath
        if ($vs) {
            $bundled = "$vs/Common7/IDE/CommonExtensions/Microsoft/CMake"
            $env:PATH = "$bundled/CMake/bin;$bundled/Ninja;$env:PATH"
        }
    }
    $cmake = (Get-Command cmake.exe).Source
    $empty = New-Item -ItemType Directory -Force -Path "$Build/empty"
    $list = Join-Path $empty 'manifest.txt'
    if (!(Test-Path -LiteralPath $list)) {
        New-Item -ItemType File -Path $list | Out-Null
    }
    if ((Get-Item -LiteralPath $list).Length -or @(Get-ChildItem -LiteralPath $empty -Force).Count -ne 1) {
        throw 'Expected an empty native tool manifest.'
    }
    $argsForBuild = @(
        '-S', $Engine, '-B', $Build, '-G', 'Ninja',
        "-DCMAKE_TOOLCHAIN_FILE=$Engine/cmake/toolchains/clang-cl-x64.cmake",
        '-DCMAKE_BUILD_TYPE=Release', '-DSCFA_FETCH_DEPENDENCIES=OFF',
        "-DSCFA_FA_LUA_DIR=$empty", '-DSCFA_UI_TEXTURES=OFF',
        '-DSCFA_SERVER_MODE=ON', '-DSCFA_THINLTO_WINDOWS=OFF', '-DSCFA_PGO_PROFILE='
    )
    if (Test-Path -LiteralPath "$Engine/tmp/llvm/bin/clang-cl.exe") {
        $argsForBuild += "-DSCFA_LLVM_ROOT=$Engine/tmp/llvm"
    }
    if (Test-Path -LiteralPath "$Engine/dependencies/dxsdk/Include/d3dx9.h") {
        $argsForBuild += "-DSCFA_DXSDK_DIR=$Engine/dependencies/dxsdk"
    }
    & $cmake @argsForBuild
    if ($LASTEXITCODE -ne 0) { throw 'Could not configure the native simulation.' }
    if ($ConfigureOnly) { return }
    & $cmake --build $Build --target server headless scfa_main_fa_lua --parallel $Jobs
    if ($LASTEXITCODE -ne 0) { throw 'Could not build the native simulation.' }
    Get-FileHash -Algorithm SHA256 -LiteralPath "$Build/src/server_x64.exe", "$Build/src/headless_x64.exe", "$Build/src/scfa-lua.nx2"
} finally {
    $env:PATH = $priorPath
}
