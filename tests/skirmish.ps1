[CmdletBinding()]
param([Parameter(Mandatory)][string]$Root)
$ErrorActionPreference='Stop'
$play=Join-Path $Root 'Play.ps1'
$catalog=[IO.File]::ReadAllText((Join-Path $Root 'skirmish.json')) | ConvertFrom-Json
$maps=([IO.File]::ReadAllText((Join-Path $Root 'manifest.json')) | ConvertFrom-Json).scenarios
$duel='human:1:2,easy:3:3'
$defaults=($catalog.options | ForEach-Object {'{0:D2}' -f [int]$_.index}) -join ''

function Confirm-Plan([hashtable]$Values,[string]$Data) {
    $result=& $play -ShowPlan @Values
    $expected=@('/con',"LUA import('/field/session.lua').Start()",'/fieldsetup',$Data)
    if ($result.Mode -cne 'Skirmish' -or $null -ne $result.Bind -or $result.Arguments.Count -ne 4 -or
        ($result.Arguments -join '|') -cne ($expected -join '|')) {
        throw ('Unexpected skirmish plan ' + ($result | ConvertTo-Json -Compress))
    }
}

function Confirm-InvalidPlan([hashtable]$Values) {
    try { $null=& $play -ShowPlan @Values } catch { return }
    throw ('Invalid plan was accepted ' + ($Values | ConvertTo-Json -Compress))
}

Confirm-Plan @{Roster=$duel} ('s1010000000001120233'+$defaults)
Confirm-Plan @{Map='relay_ember_terraces';Roster='human:1:2,-,adaptive:3:3,rush:4:3';Seed=34177;Rules='UnitCap=250,Score=yes'} 's103000341770112000004330543020101010202020101020301010101010101010101010101010101111101060501'
Confirm-Plan @{Map='evening_locks';Roster='easy:4:3,-,-,-,human:3:2,-,-,-';Seed=10393} ('s1580001039302430000000000000132000000000000'+$defaults)
Confirm-Plan @{Roster='easy:3:1,human:4:1';Seed=16777215} ('s1011677721502310141'+$defaults)
Confirm-Plan @{Roster='human:4:9,randomcheat:1:1';Seed=1} ('s1010000000101491311'+$defaults)

foreach ($value in @('','-','-,-','human:1:2','human:1:2,-','human:1:2,human:3:3','human:1:2,easy:3:2',
    'medium:1:2,rush:3:3','human:1:2,mystery:2:3','human:1:2,Rush:2:3','human:1:2, easy:3:3',
    'human:0:2,easy:3:3','human:5:1,easy:3:3','human:2:0,easy:3:3','human:2:10,easy:3:3',
    'human:01:2,easy:3:3','human:1:+2,easy:3:3',($duel+',-'),($duel+" "),($duel+[char]10),
    ($duel+' /con test'),($duel+';quit'))) {
    Confirm-InvalidPlan @{Roster=$value}
}
foreach ($value in @('','AllowObservers=false','CheatsEnabled=false','CheatsEnabled=true','TeamSpawn=fixed',
    'UnitCap=0250','UnitCap=250,','UnitCap=125,UnitCap=125','Unitcap=250','Score=YES','Score=no, Score=yes',
    'Score=no=','BuildMult=1','Score=no/seed','Score=no;quit',('Score=no'+[char]10))) {
    Confirm-InvalidPlan @{Roster=$duel;Rules=$value}
}
foreach ($other in @(@{Seed=0},@{Seed=16777216},@{Faction=1},@{Map='SCMP_001'},@{Map='relay_ember_terraces'},
    @{HostPort=21212},@{JoinPort=21212},@{AdapterPort=21212},@{Menu=$true},@{Check=$true},@{Replay='x.scfareplay'})) {
    Confirm-InvalidPlan (@{Roster=$duel}+$other)
}
Confirm-InvalidPlan @{Rules='UnitCap=250'}
foreach ($i in 0..($maps.Count-1)) {
    $closed=',-' * ([int]$maps[$i].slots-2)
    Confirm-Plan @{Roster=$duel+$closed;Map=$maps[$i].id} (('s1{0:D2}0000000001120233' -f ($i+1))+('0000'*($maps[$i].slots-2))+$defaults)
}
for ($i=0; $i -lt $catalog.ai.Count; $i++) {
    $person=$catalog.ai[$i]
    $team=1+($i%9)
    Confirm-Plan @{Roster="human:1:1,$($person):3:$team"} (('s101000000000111{0:D2}3{1}' -f ($i+2),$team)+$defaults)
}
$tested=0
for ($i=0; $i -lt $catalog.options.Count; $i++) {
    $o=$catalog.options[$i]
    if ($o.key -cnotin $catalog.editable) { continue }
    for ($k=0; $k -lt $o.values.Count; $k++) {
        $value=$o.values[$k]
        $data=$defaults.Remove(2*$i,2).Insert(2*$i,('{0:D2}' -f ($k+1)))
        Confirm-Plan @{Roster=$duel;Rules="$($o.key)=$value"} ('s1010000000001120233'+$data)
        $tested++
    }
}
Write-Output "Skirmish plans passed for $($maps.Count) maps, $($catalog.ai.Count) opponents and $tested setting values."
