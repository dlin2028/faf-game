[CmdletBinding()]
param([Parameter(Mandatory)][string]$Root)
$ErrorActionPreference='Stop'
$Root=(Resolve-Path -LiteralPath $Root).Path
$game=Join-Path $Root 'Play.ps1'
$ids=@('neroxis_map_generator_1.23.0_azd74asom6luk_aqfqeaqjcucqagkz',
       'neroxis_map_generator_1.23.0_7g4ad7nrtbulw_ayeaeaajcucqagkz')
. (Join-Path $Root 'Maps.ps1')
$items=@(Read-FieldDirectory)
if ($items.Count -ne 63) { throw 'Expected both generated fields and the local catalog' }
foreach ($i in 0,1) {
    $id=$ids[$i]
    $item=$items[61+$i]
    $path="/maps/$id/$($id)_scenario.lua"
    $direct=& $game -Map $id -Faction 1 -Seed 4165 -ShowPlan
    if ($direct.Mode -cne 'Match' -or ($direct.Arguments -join '|') -cne "/map|$path|/faction|1|/seed|4165") {
        throw "Changed quick match $id"
    }
    $roster='human:1:2,adaptive:2:3,rush:3:2,easy:4:3'
    if ($i) { $roster+=',tech:4:2,turtle:1:3' }
    $plan=& $game -Map $id -Roster $roster -Seed 15201 -ShowPlan
    $prefix='s1'+(62+$i)+'00015201'
    if ($plan.Mode -cne 'Skirmish' -or $plan.Arguments[-2] -cne '/fieldsetup' -or
        !$plan.Arguments[-1].StartsWith($prefix) -or $plan.Arguments[-1].Length -ne (78+4*$item.slots)) {
        throw "Changed start setup $id"
    }
    if ($item.id -cne $id -or $item.slots -ne @(4,6)[$i] -or $item.side -ne @(1024,512)[$i] -or
        $item.starts.Count -ne $item.slots -or $item.starts[0][1] -ne @(189.5,278.5)[$i] -or
        $item.mass.Count -ne @(64,72)[$i] -or $item.hydro.Count -ne @(4,6)[$i]) {
        throw "Wrong picker entry $id"
    }
    $picture=Get-FieldPreview $item
    if ($picture.PixelWidth -ne 256 -or $picture.PixelHeight -ne 256 -or !$picture.IsFrozen) {
        throw "Wrong preview $id"
    }
    foreach ($bad in ($id+'.v0001'),$id.ToUpperInvariant(),$id.Replace('1.23.0','1x23x0')) {
        $rejected=$false
        try { $null=& $game -Map $bad -ShowPlan } catch { $rejected=$_.Exception.Message -like 'Unknown map*' }
        if (!$rejected) { throw 'Unregistered generated map accepted' }
    }
}
$local=& $game -Map relay_plain -ShowPlan
if ($local.Arguments[1] -cne '/maps/relay_plain.v0001/relay_plain_scenario.lua') { throw 'Changed local field' }
$adapter=& $game -AdapterPort 61355 -AutoSeat 2 -ShowPlan
if (($adapter.Arguments -join '|') -cne '/gpgnet|127.0.0.1:61355|/players|2|/team|3|/startspot|2|/cybran') {
    throw 'Changed adapter negotiation'
}
Write-Host ('Verified 63 fields, both generated plans and both previews on '+$PSVersionTable.PSVersion)
