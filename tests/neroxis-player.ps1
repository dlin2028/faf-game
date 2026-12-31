[CmdletBinding()]
param([Parameter(Mandatory)][string]$Root)
$ErrorActionPreference='Stop'
$Root=(Resolve-Path -LiteralPath $Root).Path
$game=Join-Path $Root 'Play.ps1'
$map='neroxis_map_generator_1.23.0_azd74asom6luk_aqfqeaqjcucqagkz'
$path="/maps/$map/$($map)_scenario.lua"
$quick=& $game -Map $map -Faction 3 -Seed 15201 -ShowPlan
if ($quick.Mode -cne 'Match' -or ($quick.Arguments -join '|') -cne "/map|$path|/faction|3|/seed|15201") {
    throw 'Unexpected generated scenario'
}
$custom=& $game -Map $map -Roster 'human:1:2,adaptive:2:3,rush:3:2,easy:4:3' -Seed 15201 -ShowPlan
if ($custom.Mode -cne 'Skirmish' -or $custom.Arguments[-2] -cne '/fieldsetup' -or
    $custom.Arguments[-1] -cnotmatch '^s16200015201[0-9]{82}\z') { throw 'Unexpected custom setup' }
$atlas=& $game -Map relay_plain -ShowPlan
if ($atlas.Arguments[1] -cne '/maps/relay_plain.v0001/relay_plain_scenario.lua') { throw 'Changed Atlas field' }
$adapter=& $game -AdapterPort 61355 -AutoSeat 2 -ShowPlan
if (($adapter.Arguments -join '|') -cne '/gpgnet|127.0.0.1:61355|/players|2|/team|3|/startspot|2|/cybran') {
    throw 'Changed Player negotiation'
}
foreach ($bad in ($map+'.v0001'),$map.ToUpperInvariant(),$map.Replace('1.23.0','1x23x0')) {
    $rejected=$false
    try { $null=& $game -Map $bad -ShowPlan } catch { $rejected=$_.Exception.Message -like 'Unknown map*' }
    if (!$rejected) { throw 'Expected rejection of unregistered generated name' }
}
. (Join-Path $Root 'Maps.ps1')
$items=@(Read-FieldDirectory)
if ($items.Count -ne 62 -or $items[-1].id -cne $map -or $items[-1].side -ne 1024 -or
    $items[-1].mass.Count -ne 64 -or $items[-1].hydro.Count -ne 4 -or
    $items[-1].starts.Count -ne 4 -or $items[-1].starts[0][1] -ne 189.5) { throw 'Unexpected picker list' }
foreach ($item in $items[0],$items[-1]) {
    $preview=Get-FieldPreview $item
    if ($preview.PixelWidth -ne 256 -or $preview.PixelHeight -ne 256 -or !$preview.IsFrozen) {
        throw 'Changed picker preview'
    }
}
Write-Host ('Verified generated map, setup, negotiation and picker on '+$PSVersionTable.PSVersion)
