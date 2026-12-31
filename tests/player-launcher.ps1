[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$Root,
    [string]$Local,
    [string]$Native
)
$ErrorActionPreference='Stop'
$play=Join-Path $Root 'Play.ps1'
function Get-LaunchPlan([string]$Script, [hashtable]$Options) {
    $plan=& $Script -ShowPlan @Options
    return (@($plan.Mode,$plan.Bind) + $plan.Arguments) -join '|'
}
foreach ($port in 1,65535) {
    foreach ($seat in 0,1,2) {
        $options=@{AdapterPort=$port}
        $expected="Lobby|127.0.0.1|/gpgnet|127.0.0.1:$port"
        if ($seat) {
            $options.AutoSeat=$seat
            $side=if ($seat -eq 1) { '/uef' } else { '/cybran' }
            $expected+="|/players|2|/team|$($seat+1)|/startspot|$seat|$side"
        }
        if ((Get-LaunchPlan $play $options) -cne $expected) { throw "Bad plan for port $port seat $seat" }
        if ($Native) {
            $options.NativeNegotiation=$true
            if ((Get-LaunchPlan $Native $options) -cne $expected) { throw 'Native negotiation changed' }
        }
    }
}
foreach ($invalid in @(
    @{AdapterPort=0}, @{AdapterPort=-1}, @{AdapterPort=65536}, @{AdapterPort='65535.1'},
    @{AdapterPort=1234.4}, @{AdapterPort='001'}, @{AdapterPort='5e2'}, @{AdapterPort="1`n"},
    @{AdapterPort=1; AutoSeat=0}, @{AdapterPort=1; AutoSeat=3}, @{AdapterPort=1; AutoSeat=1.5},
    @{AdapterPort=1; AutoSeat='01'}, @{AdapterPort=1; Map='relay_plain'},
    @{AdapterPort=1; HostPort=6811}, @{AdapterPort=1; JoinPort=6812},
    @{AdapterPort=1; Replay='missing.scfareplay'}, @{AdapterPort=1; Roster='human:1:2,easy:3:3'},
    @{AdapterPort=1; NativeNegotiation=$false}, @{AdapterPort=1; Faction=3}
)) {
    $refused=$false
    try { $null=Get-LaunchPlan $play $invalid } catch { $refused=$true }
    if (!$refused) { throw ('Accepted invalid adapter input ' + ($invalid | ConvertTo-Json -Compress)) }
}
if ($Local) {
    foreach ($options in @(@{HostPort=6811}, @{JoinPort=6812}, @{Map='relay_plain'; Seed=23; Faction=2})) {
        $plan=Get-LaunchPlan $play $options
        if ($plan -cne (Get-LaunchPlan $Local $options)) { throw 'Changed a non-adapter plan' }
    }
    $old=Get-LaunchPlan $Local @{AdapterPort=6811}
    if ($old -cne 'Lobby|127.0.0.1|/gpgnet|127.0.0.1:6811|/con|net_LobbyPeerFeatures=0;net_PeerFeatures=0') {
        throw 'Lost the historical control'
    }
}
Write-Output 'Player plans passed.'
