[CmdletBinding()]
param([Parameter(Mandatory)][string]$Root)
$ErrorActionPreference='Stop'
$play=Join-Path $Root 'Play.ps1'
function Confirm-LaunchValue($Actual,$Expected) {
    $a=$Actual -join '|'
    $b=$Expected -join '|'
    if ($a -cne $b) { throw "Expected $b but got $a" }
}
function Confirm-LaunchRejection([hashtable]$Options) {
    $refused=$false
    try { $null=& $play -ShowPlan @Options } catch { $refused=$true }
    if (!$refused) { throw ('Unexpected acceptance ' + ($Options|ConvertTo-Json -Compress)) }
}
$base=& $play -ShowPlan
Confirm-LaunchValue $base.Mode 'Match'
Confirm-LaunchValue $base.Arguments @('/map','/maps/relay_plain.v0001/relay_plain_scenario.lua')
$map=& $play -Map silence_ridge -Faction 3 -Seed 91 -ShowPlan
Confirm-LaunchValue $map.Arguments @('/map','/maps/silence_ridge.v0001/silence_ridge_scenario.lua','/faction','3','/seed','91')
$north=& $play -HostPort 21112 -Map silence_ridge -ShowPlan
$south=& $play -JoinPort 21112 -ShowPlan
Confirm-LaunchValue $north.Mode 'LanHost'
Confirm-LaunchValue $south.Mode 'LanJoin'
Confirm-LaunchValue $north.Bind '127.0.0.1'
Confirm-LaunchValue $south.Bind '127.0.0.1'
$features=@('/con','net_LobbyPeerFeatures=0;net_PeerFeatures=0')
Confirm-LaunchValue $north.Arguments (@('/hostgame','UDP','21112','North','Skirmish','silence_ridge.v0001')+$features)
Confirm-LaunchValue $south.Arguments (@('/joingame','UDP','127.0.0.1:21112','South')+$features)
$custom=& $play -JoinPort 17332 -PlayerName 'Oak_1' -ShowPlan
Confirm-LaunchValue $custom.Arguments[3] 'Oak_1'
$adapter=& $play -AdapterPort 6722 -AutoSeat 2 -ShowPlan
Confirm-LaunchValue $adapter.Arguments (@('/gpgnet','127.0.0.1:6722')+$features+@('/players','2','/team','3','/startspot','2','/cybran'))
foreach($opts in @(@{HostPort=15000},@{JoinPort=15000},@{HostPort=2},@{JoinPort=68556},
    @{HostPort=21112;JoinPort=21112},@{HostPort=21112;AdapterPort=6713},@{JoinPort=21112;Map='relay_plain'},
    @{HostPort=21112;Map='scmp_012'},@{HostPort=21112;Map='../relay_plain'},@{Map='Relay_plain'},
    @{HostPort=21112;PlayerName='-x'},@{JoinPort=21112;PlayerName='name /con'},
    @{JoinPort=21112;PeerAddress='10.1.2.3'},@{LocalAddress='192.168.1.1';JoinPort=21112},
    @{HostPort=21112;PlayerName='North" /testinput "X'},@{HostPort=21112;PlayerName='a;b'})) {
    Confirm-LaunchRejection $opts
}
foreach($ip in @('127.1','0.0.0.0','127.0.0.01','010.0.0.1','127.0.0.2','169.254.0.1','localhost',
        'example.org','192.168.1.1:80','8.8.8.8','192.168.999.1','1.2.3.04','::1','', '255.255.255.255')) {
    Confirm-LaunchRejection @{HostPort=21112;LocalAddress=$ip}
    Confirm-LaunchRejection @{JoinPort=21112;PeerAddress=$ip}
}
Write-Output 'Launch plans and negative controls passed.'
