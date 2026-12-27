[CmdletBinding()]
param([Parameter(Mandatory)][string]$Root)
$ErrorActionPreference='Stop'
$play=Join-Path $Root 'Play.ps1'
$features=@('/con','net_LobbyPeerFeatures=0;net_PeerFeatures=0')
function Confirm-AdapterPlan([hashtable]$Options, [string[]]$Expected) {
    $plan=& $play -ShowPlan @Options
    if ($plan.Mode -cne 'Lobby' -or $plan.Bind -cne '127.0.0.1' -or $plan.Arguments.Count -ne $Expected.Count) {
        throw 'Unexpected adapter mode, bind or argument count.'
    }
    for ($i=0; $i -lt $Expected.Count; $i++) {
        if ($plan.Arguments[$i] -cne $Expected[$i]) { throw "Wrong argument at $i for adapter." }
    }
}
foreach ($port in 1,65535) {
    foreach ($seat in 0,1,2) {
        $options=@{AdapterPort=$port}
        $start=@('/gpgnet',"127.0.0.1:$port")
        $suffix=@()
        if ($seat) {
            $options.AutoSeat=$seat
            $side=if ($seat -eq 1) { '/uef' } else { '/cybran' }
            $suffix=@('/players','2','/team',[string]($seat+1),'/startspot',[string]$seat,$side)
        }
        Confirm-AdapterPlan $options ($start+$features+$suffix)
        $options.NativeNegotiation=$true
        Confirm-AdapterPlan $options ($start+$suffix)
        $options.NativeNegotiation=$false
        Confirm-AdapterPlan $options ($start+$features+$suffix)
    }
}
foreach ($values in @(
    @{}, @{Menu=$true}, @{Map='relay_plain'}, @{Check=$true}, @{HostPort=6811},
    @{JoinPort=6812}, @{Replay='no-file.scfareplay'}, @{AdapterPort=0}, @{AdapterPort=-1},
    @{AdapterPort=65536}, @{AdapterPort=65535.1}, @{AdapterPort='1.5'}, @{AdapterPort='5e2'},
    @{AdapterPort=1; AutoSeat=0}, @{AdapterPort=1; AutoSeat=3}, @{AdapterPort=1; AutoSeat=1.5},
    @{AdapterPort=1; Map='relay_plain'}, @{AdapterPort=1; PeerAddress='127.0.0.1'},
    @{AdapterPort=1; JoinPort=6812}, @{AdapterPort=1; LocalAddress='127.0.0.1'},
    @{AdapterPort=1; Replay='missing.scfareplay'}, @{AdapterPort=1; Roster='human:1:2,easy:3:3'},
    @{AdapterPort=1; HostPort=6811}, @{AdapterPort=1; Menu=$true}, @{AdapterPort=1; Faction=3}
)) {
    $refused=$false
    try { $null=& $play -ShowPlan -NativeNegotiation @values } catch { $refused=$true }
    if (!$refused) { throw ('Accepted an incompatible adapter plan ' + ($values | ConvertTo-Json -Compress)) }
}
Write-Output 'Native and historical adapter plans passed.'
