[CmdletBinding()]
param([Parameter(Mandatory)][string]$Root, [string]$Replay)
$ErrorActionPreference='Stop'
$Root=(Resolve-Path -LiteralPath $Root).Path
$game=Join-Path $Root 'Play.ps1'
. (Join-Path $Root 'Maps.ps1')
$items=@(Read-FieldDirectory)
$ids=@('neroxis_map_generator_1.23.0_azd74asom6luk_aqfqeaqjcucqagkz',
       'neroxis_map_generator_1.23.0_7g4ad7nrtbulw_ayeaeaajcucqagkz',
       'neroxis_map_generator_1.23.0_avkd35zjyaaaq_baeaeaajcucqagkz')
if ($items.Count -ne 64) { throw 'Expected 61 local fields and three generated fields' }
$prefixes=Get-RecordingPrefixes $items
foreach ($i in 0,1,2) {
    $id=$ids[$i]
    $slots=@(4,6,8)[$i]
    $item=$items[61+$i]
    $terrain="/maps/$id/$id.scmap"
    $keys=@($prefixes.Keys | Where-Object { $_.Contains($terrain) })
    if ($keys.Count -ne 1 -or $keys[0].Length -ge 256 -or $prefixes[$keys[0]].id -cne $id -or
        $prefixes[$keys[0]].slots -ne $slots) { throw "Wrong replay binding $id" }
    if ($item.id -cne $id -or $item.slots -ne $slots -or $item.side -ne @(1024,512,512)[$i] -or
        $item.starts.Count -ne $slots -or $item.starts[0][1] -ne @(189.5,278.5,441.5)[$i] -or
        $item.mass.Count -ne @(64,72,96)[$i] -or $item.hydro.Count -ne $slots) {
        throw "Wrong picker entry $id"
    }
    $picture=Get-FieldPreview $item
    if ($picture.PixelWidth -ne 256 -or $picture.PixelHeight -ne 256 -or !$picture.IsFrozen) {
        throw "Wrong preview $id"
    }
    $direct=& $game -Map $id -Seed 4165 -ShowPlan
    $path="/maps/$id/$($id)_scenario.lua"
    if ($direct.Mode -cne 'Match' -or ($direct.Arguments -join '|') -cne "/map|$path|/seed|4165") {
        throw "Changed quick match $id"
    }
    $opponents=@('adaptive:1:2','rush:2:3','easy:3:2','tech:4:3','turtle:1:2','rush:2:3','adaptive:3:2')
    $roster=($opponents[0..($slots-2)]+'human:4:3') -join ','
    $plan=& $game -Map $id -Roster $roster -Seed 15201 -ShowPlan
    $data=$plan.Arguments[-1]
    if ($plan.Mode -cne 'Skirmish' -or $plan.Arguments[-2] -cne '/fieldsetup' -or
        !$data.StartsWith('s1'+(62+$i)+'00015201') -or $data.Length -ne (78+4*$slots) -or
        $data.Substring(12+4*($slots-1),4) -cne '0143') { throw "Wrong final seat $id" }
    $rejected=$false
    try { $null=& $game -Map $id -Roster ($roster+',easy:1:2') -ShowPlan }
    catch { $rejected=$_.Exception.Message -like "The roster must list all $slots seats.*" }
    if (!$rejected) { throw "Accepted an extra seat on $id" }
    $rejected=$false
    try { $null=& $game -Map ($id+'.v0001') -ShowPlan }
    catch { $rejected=$_.Exception.Message -like 'Unknown map*' }
    if (!$rejected) { throw "Accepted an unregistered map revision on $id" }
}
$catalog=[IO.File]::ReadAllText((Join-Path $Root 'manifest.json')) | ConvertFrom-Json
Confirm-GeneratedScenarios $catalog
foreach ($key in 'id','slots','scenarioFile') {
    $saved=$catalog.scenarios[63].$key
    $catalog.scenarios[63].$key=$catalog.scenarios[62].$key
    $rejected=$false
    try { Confirm-GeneratedScenarios $catalog }
    catch { $rejected=$_.Exception.Message -eq 'Invalid Neroxis scenario' }
    if (!$rejected) { throw "Accepted crossed field $key" }
    $catalog.scenarios[63].$key=$saved
}
if ($Replay) {
    $plan=& $game -Replay $Replay -ShowPlan
    if ($plan.Mode -cne 'Replay' -or $plan.Arguments[0] -cne '/replay' -or
        $plan.Arguments[1] -cne (Resolve-Path -LiteralPath $Replay).Path) { throw 'Changed replay plan' }
}
Write-Host ('Verified three generated maps and 4, 6 and 8 seats on '+$PSVersionTable.PSVersion)
