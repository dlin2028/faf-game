[CmdletBinding(DefaultParameterSetName='Match')]
param(
    [Parameter(ParameterSetName='Match',Position=0)][Parameter(ParameterSetName='LanHost')][string]$Map = 'relay_plain',
    [Parameter(ParameterSetName='Match')][ValidateRange(1,4)][int]$Faction,
    [Parameter(ParameterSetName='Match')][ValidateNotNullOrEmpty()][string]$Roster,
    [Parameter(ParameterSetName='Match')][ValidateNotNullOrEmpty()][string]$Rules,
    [Parameter(ParameterSetName='Match')][ValidateRange(1,2147483647)][int]$Seed,
    [Parameter(Mandatory,ParameterSetName='Replay')][string]$Replay,
    [Parameter(Mandatory,ParameterSetName='Lobby')][ValidateScript({ $_ -cmatch '^[1-9][0-9]{0,4}\z' -and [int]$_ -le 65535 })][string]$AdapterPort,
    [Parameter(ParameterSetName='Lobby')][ValidateSet('1','2')][string]$AutoSeat,
    [switch]$NativeNegotiation,
    [Parameter(Mandatory,ParameterSetName='LanHost')][ValidateRange(1024,65535)][int]$HostPort,
    [Parameter(Mandatory,ParameterSetName='LanJoin')][ValidateRange(1024,65535)][int]$JoinPort,
    [Parameter(ParameterSetName='LanJoin')][string]$PeerAddress = '127.0.0.1',
    [Parameter(ParameterSetName='LanHost')][Parameter(ParameterSetName='LanJoin')][string]$LocalAddress = '127.0.0.1',
    [Parameter(ParameterSetName='LanHost')][Parameter(ParameterSetName='LanJoin')]
    [ValidatePattern('^[a-zA-Z][a-zA-Z0-9_-]{0,15}\z')][string]$PlayerName,
    [switch]$ShowPlan,
    [Parameter(Mandatory,ParameterSetName='Menu')][switch]$Menu,
    [Parameter(Mandatory,ParameterSetName='Check')][switch]$Check,
    [Parameter(ParameterSetName='Match')][Parameter(ParameterSetName='Replay')][Parameter(ParameterSetName='Lobby')]
    [Parameter(ParameterSetName='LanHost')][Parameter(ParameterSetName='LanJoin')][ValidateRange(1,1000000)][int]$TestTicks,
    [Parameter(ParameterSetName='Match')][Parameter(ParameterSetName='Replay')][switch]$CaptureFrames,
    [ValidateRange(1024,7680)][int]$Width = 1280,
    [ValidateRange(768,4320)][int]$Height = 800
)
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$mode = $PSCmdlet.ParameterSetName
if ($PSBoundParameters.ContainsKey('NativeNegotiation') -and $mode -ne 'Lobby') { throw 'Native negotiation requires an adapter port.' }
if ($Roster) {
    if ($Faction) { throw 'Use the roster to choose the human faction.' }
    $mode = 'Skirmish'
} elseif ($Rules) { throw 'Select a roster before setting custom rules.' }
function Get-PackageFile([string]$Name) {
    if ($Name -notmatch '^[a-zA-Z0-9_. ()/-]+$' -or $Name -match '(^|/)(?:$|/)|[ .](?:/|$)') { throw "Invalid file name $Name" }
    $path = [IO.Path]::GetFullPath((Join-Path $root $Name))
    if (-not $path.StartsWith($root+'\',[StringComparison]::OrdinalIgnoreCase)) { throw 'Invalid path.' }
    return $path
}
function ConvertTo-NativeArgument([string]$Value) {
    if (-not $Value -or $Value -match '[\x00-\x1f"]|\\$') { throw 'Unexpected command-line argument.' }
    return '"' + $Value + '"'
}
function Confirm-PrivateAddress([string]$Value) {
    $ip=$null
    if (-not [Net.IPAddress]::TryParse($Value,[ref]$ip) -or
        $ip.AddressFamily -ne [Net.Sockets.AddressFamily]::InterNetwork -or $ip.ToString() -cne $Value) {
        throw 'Enter a dotted IPv4 address with no port.'
    }
    $b=$ip.GetAddressBytes()
    if ($Value -ne '127.0.0.1' -and $b[0] -ne 10 -and
        -not ($b[0] -eq 172 -and $b[1] -ge 16 -and $b[1] -le 31) -and
        -not ($b[0] -eq 192 -and $b[1] -eq 168)) {
        throw 'Choose 127.0.0.1 or a private LAN address.'
    }
}
function Confirm-LocalInterface([string]$Value,[string]$Peer) {
    if ($Value -eq '127.0.0.1') { return }
    foreach ($card in [Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces()) {
        if ($card.OperationalStatus -ne 'Up') { continue }
        foreach ($address in $card.GetIPProperties().UnicastAddresses) {
            if ($address.Address.ToString() -cne $Value) { continue }
            if ($Peer) {
                $mask=$address.IPv4Mask.GetAddressBytes()
                $ours=$address.Address.GetAddressBytes()
                $theirs=([Net.IPAddress]::Parse($Peer)).GetAddressBytes()
                $network=$true
                $broadcast=$true
                foreach ($i in 0..3) {
                    if (($ours[$i] -band $mask[$i]) -ne ($theirs[$i] -band $mask[$i])) {
                        throw 'Choose a host on this LAN subnet.'
                    }
                    $hostBits=255 -bxor $mask[$i]
                    if (($theirs[$i] -band $hostBits) -ne 0) { $network=$false }
                    if (($theirs[$i] -band $hostBits) -ne $hostBits) { $broadcast=$false }
                }
                if ($broadcast -or $network) { throw 'Choose an individual LAN host.' }
            }
            return
        }
    }
    throw 'The selected local IPv4 address is not active on this PC.'
}
function Test-PackageFiles($Package) {
    $expected = [Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
    $hasher = [Security.Cryptography.SHA256]::Create()
    try {
        foreach ($entry in $Package.files) {
            $path = Get-PackageFile $entry.path
            if (-not $expected.Add($path)) { throw "Repeated file $path" }
            $stream = [IO.File]::OpenRead($path)
            try {
                if ($stream.Length -ne $entry.bytes) { throw "Unexpected file length $path" }
                $digest = [BitConverter]::ToString($hasher.ComputeHash($stream)).Replace('-','')
                if ($digest -ne $entry.sha256) { throw "Changed file $path" }
            } finally {
                $stream.Dispose()
            }
        }
    } finally {
        $hasher.Dispose()
    }
    $null = $expected.Add((Get-PackageFile 'manifest.json'))
    $diagnostics = Get-PackageFile 'bin/scfa_diag.log'
    $folders = [Collections.Generic.Stack[string]]::new()
    $folders.Push($root)
    while ($folders.Count -gt 0) {
        foreach ($entry in [IO.Directory]::EnumerateFileSystemEntries($folders.Pop())) {
            $attr = [IO.File]::GetAttributes($entry)
            if ($attr -band [IO.FileAttributes]::ReparsePoint) { throw "Linked entry $entry" }
            if ($entry -ceq $diagnostics) {
                if ($attr -band [IO.FileAttributes]::Directory) { throw 'Expected a regular diagnostic log.' }
                Write-Host 'The engine has created a local diagnostic log.'
                continue
            }
            if ($attr -band [IO.FileAttributes]::Directory) { $folders.Push($entry) }
            elseif (-not $expected.Remove($entry)) { throw "Unexpected file $entry" }
        }
    }
    if ($expected.Count) { throw 'Files are missing.' }
}
$manifest = [IO.File]::ReadAllText((Get-PackageFile 'manifest.json')) | ConvertFrom-Json
if ($manifest.format -ne 1 -or $manifest.faf -ne 3840 -or $manifest.files.Count -lt 191) { throw 'Unknown installation.' }
Write-Host 'faf-game | Independent development build | FAF 3840'
Write-Host 'Private tests only. Mixed-client desyncs have been observed.'
if ($mode -eq 'Check') {
    Test-PackageFiles $manifest
    Write-Host ('Validated ' + $manifest.files.Count + ' files.')
    $manifest.scenarios | Format-Table id, title, slots
    return
}

$exe = Get-PackageFile 'bin/main_x64.exe'
$init = Get-PackageFile 'init.lua'
$selected = @()
if ($mode -in @('Match','Skirmish','LanHost')) {
    $selected = @($manifest.scenarios | Where-Object { $_.id -ceq $Map })
    if ($selected.Count -ne 1 -or $Map -cnotmatch '^[a-z][a-z0-9_]*$') {
        throw ('Unknown map. Available IDs are ' + ($manifest.scenarios.id -join ', '))
    }
    $scenario = $selected[0].scenarioFile
    if ($scenario -cnotmatch ('^/maps/' + $Map + '\.v[0-9]{4}/' + $Map + '_scenario\.lua$')) { throw 'Invalid scenario file.' }
    $null = Get-Item -LiteralPath (Get-PackageFile ('content' + $scenario)) -ErrorAction Stop
    Write-Host ('Map ' + $selected[0].title)
}
if ($mode -eq 'Replay') {
    if ($Replay -match '^(?:[\\/]{2}|[a-z]+://)' -or $Replay -notmatch '\.(scfareplay|fafreplay)$') { throw 'Choose a local game recording.' }
    $file = Get-Item -LiteralPath $Replay
    if ($file -isnot [IO.FileInfo] -or $file.Length -lt 32 -or $file.FullName -notmatch '^[A-Za-z]:[\\/]' -or
        ($file.Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'Invalid local recording.' }
    $replayPath = $file.FullName
}
if ($CaptureFrames -and -not $TestTicks) { throw 'A capture requires a bounded test with -TestTicks.' }
$launch = @()
$bind = $null
$features = @('/con','net_LobbyPeerFeatures=0;net_PeerFeatures=0')
if ($NativeNegotiation) { $features = @() }
if ($mode -eq 'Match') {
    $launch += @('/map',$scenario)
    if ($Faction) { $launch += @('/faction',"$Faction") }
    if ($Seed) { $launch += @('/seed',"$Seed") }
}
if ($mode -eq 'Skirmish') {
    . (Get-PackageFile 'SkirmishPlan.ps1')
    $data=New-SkirmishData $manifest $selected[0] $Seed $Roster $Rules
    $launch += @('/con',"LUA import('/field/session.lua').Start()",'/fieldsetup',$data)
}
if ($mode -eq 'Replay') { $launch += @('/replay',$replayPath) }
if ($mode -eq 'Lobby') {
    $bind='127.0.0.1'
    $launch += @('/gpgnet',('127.0.0.1:' + $AdapterPort)) + $features
    if ($AutoSeat) {
        $side = if ($AutoSeat -eq 1) { '/uef' } else { '/cybran' }
        $launch += @('/players','2','/team',[string](1+$AutoSeat),'/startspot',"$AutoSeat",$side)
    }
}
if ($mode -in @('LanHost','LanJoin')) {
    Confirm-PrivateAddress $LocalAddress
    $bind=$LocalAddress
    if ($HostPort -eq 15000 -or $JoinPort -eq 15000) { throw 'Port 15000 is for discovery.' }
    if ($mode -eq 'LanHost') {
        Confirm-LocalInterface $LocalAddress
        if (!$PlayerName) { $PlayerName='North' }
        $launch += @('/hostgame','UDP',"$HostPort",$PlayerName,'Skirmish',$scenario.Split('/')[2]) + $features
    } else {
        Confirm-PrivateAddress $PeerAddress
        if (($LocalAddress -eq '127.0.0.1') -ne ($PeerAddress -eq '127.0.0.1')) {
            throw 'Use two LAN addresses or two loopback addresses.'
        }
        Confirm-LocalInterface $LocalAddress $PeerAddress
        if (!$PlayerName) { $PlayerName='South' }
        $launch += @('/joingame','UDP',($PeerAddress+':'+$JoinPort),$PlayerName) + $features
    }
    Write-Host 'Private 3840 LAN lobby. Both players need this build. Press Escape to dismiss the changelog.'
}
if ($ShowPlan) {
    return [pscustomobject]@{Mode=$mode;Bind=$bind;Arguments=$launch}
}
$local = [Environment]::GetFolderPath('LocalApplicationData')
$token = [Guid]::NewGuid().ToString('N')
$run = Join-Path $local ('faf-game\runs\' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + $token.Substring(0,8))
foreach ($dir in @('cache','vault','local')) { $null = [IO.Directory]::CreateDirectory((Join-Path $run $dir)) }
$arguments = @('/init',$init,'/profile','West','/prefs',('faf-game-' + $token + '.prefs'),
    '/windowed',"$Width","$Height",'/d3d12','/nosound','/nomovie','/notelemetry','/nobugreport','/nosteam',
    '/cachedir',(Join-Path $run 'cache'),'/log',(Join-Path $run 'game.log'))
$arguments += $launch
if ($mode -ne 'Replay') {
    $arguments += @('/savereplay',(Join-Path $run 'game.scfareplay'))
    $buildId=(Get-FileHash -LiteralPath (Get-PackageFile 'manifest.json') -Algorithm SHA256).Hash.ToLowerInvariant()
    $receipt=[IO.File]::Open((Join-Path $run 'build.sha256'),[IO.FileMode]::CreateNew,[IO.FileAccess]::Write)
    try { $receipt.Write([Text.Encoding]::ASCII.GetBytes($buildId),0,64) } finally { $receipt.Dispose() }
}
if ($TestTicks) { $arguments += @('/exitattick',"$TestTicks") }
$info = [Diagnostics.ProcessStartInfo]::new()
$info.FileName = $exe
$info.WorkingDirectory = $run
$info.UseShellExecute = $false
$info.Arguments = ($arguments | ForEach-Object { ConvertTo-NativeArgument $_ }) -join ' '
foreach ($key in @($info.EnvironmentVariables.Keys)) {
    if ($key -like 'SCFA_*') { $info.EnvironmentVariables.Remove($key) }
}
$info.EnvironmentVariables['LOCALAPPDATA'] = Join-Path $run 'local'
$info.EnvironmentVariables['SCFA_ONLINE_VAULT'] = Join-Path $run 'vault'
if ($bind) { $info.EnvironmentVariables['SCFA_NET_LOCAL_ADDRESS'] = $bind }
if ($TestTicks) { $info.WindowStyle = [Diagnostics.ProcessWindowStyle]::Hidden }
if ($CaptureFrames) {
    $frames = [IO.Directory]::CreateDirectory((Join-Path $run 'frames'))
    $info.EnvironmentVariables['SCFA_GAL_DUMP_DIR'] = $frames.FullName
    $info.EnvironmentVariables['SCFA_GAL_DUMP_MS'] = '1500'
}
Write-Host ('Session directory ' + $run)
$session = [Diagnostics.Process]::Start($info)
try {
    if ($TestTicks -and -not $session.WaitForExit([int](120000 + 200 * $TestTicks))) {
        $session.Kill()
        throw 'Bounded game test timed out.'
    }
    $session.WaitForExit()
    exit $session.ExitCode
} finally {
    $session.Dispose()
}
