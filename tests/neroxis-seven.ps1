[CmdletBinding()]
param([Parameter(Mandatory)][string]$Root, [string]$Replay)
$ErrorActionPreference='Stop'
$Root=(Resolve-Path -LiteralPath $Root).Path
$game=Join-Path $Root 'Play.ps1'
. (Join-Path $Root 'Maps.ps1')
$catalog=[IO.File]::ReadAllText((Join-Path $Root 'manifest.json')) | ConvertFrom-Json
Confirm-GeneratedScenarios $catalog
$items=@(Read-FieldDirectory)
if ($items.Count -ne 68) { throw 'Expected 61 local fields and seven generated fields.' }
$prefixes=Get-RecordingPrefixes $items
$fields=Import-Csv -LiteralPath (Join-Path $PSScriptRoot '../spec/reference/fixtures/T599/fields.tsv') -Delimiter ([char]9)
$view=New-FieldWindow 'Maps.xaml'
try {
    $view.Directory=$items
    $view.Mode.SelectedIndex=0
    $view.Faction.SelectedIndex=0
    $view.Water.SelectedIndex=0
    $view.Seed.Text='4165'
    $view.Search.Text='Syrtis'
    if ($view.Seats.Items.Count -ne 12) { throw 'Unexpected capacity selector.' }
    foreach ($i in 0..6) {
        $slots=4+2*$i
        $view.Seats.SelectedIndex=if ($slots -le 8) { $slots-1 } else { $i+5 }
        if ($view.Seats.SelectedItem.Content -cne "$slots seats") { throw "Wrong filter label for $slots" }
        Set-FieldFilter $view
        $item=$items[61+$i]
        $id=$item.id
        if ($view.Fields.Items.Count -ne 1 -or $view.Fields.SelectedItem.id -cne $id) {
            throw "Capacity filter failed on $id"
        }
        $keys=@($prefixes.Keys | Where-Object { $_.Contains("/maps/$id/$id.scmap") })
        if ($keys.Count -ne 1 -or $keys[0].Length -ge 256 -or $prefixes[$keys[0]].id -cne $id -or
            $prefixes[$keys[0]].slots -ne $slots) { throw "Wrong recording prefix on $id" }
        if ($item.slots -ne $slots -or $item.starts.Count -ne $slots -or
            $item.mass.Count -ne @(64,72,96,120,120,140,160)[$i] -or
            $item.hydro.Count -ne @(4,6,8,10,10,10,12)[$i]) { throw "Wrong marker counts on $id" }
        $image=$view.Preview.Source
        if ($image.PixelWidth -ne 256 -or $image.PixelHeight -ne 256 -or !$image.IsFrozen) {
            throw "Invalid preview on $id"
        }
        if ($slots -le 8) { continue }
        $fixture=@($fields | Where-Object { [int]$_.starts -eq $slots })
        if ($fixture.Count -ne 1 -or $fixture[0].mapName -cne $id) { throw "Field order differs on $id" }
        $path=$fixture[0].scenarioFile
        $quick=& $game -Map $id -Seed 4165 -ShowPlan
        if ($quick.Mode -cne 'Match' -or ($quick.Arguments -join '|') -cne "/map|$path|/seed|4165") {
            throw "Wrong quick match on $id"
        }
        $setup=New-SkirmishSetup $view
        try {
            if ($setup.Rows.Count -ne $slots -or $setup.Rows[-1].Number -ne $slots) {
                throw "Missing final row on $id"
            }
            $setup.Rows[-1].Role.SelectedIndex=0
            $setup.Rows[-1].Faction.SelectedIndex=3
            $setup.Rows[-1].Team.SelectedIndex=2
            $setup.Rows[0].Role.SelectedIndex=$setup.Roles.IndexOf('adaptive')
            $setup.Rows[0].Team.SelectedIndex=1
            $setup.Rows[1].Role.SelectedIndex=1
            $choice=Get-SkirmishPlan $setup
            $plan=& $game @choice -ShowPlan
            $data=$plan.Arguments[-1]
            if ($plan.Mode -cne 'Skirmish' -or $plan.Arguments[-2] -cne '/fieldsetup' -or
                !$data.StartsWith('s1'+(62+$i)+'00004165') -or $data.Length -ne (78+4*$slots) -or
                $data.Substring(16,4*($slots-2)) -cne ('0000'*($slots-2)) -or
                $data.Substring(12+4*($slots-1),4) -cne '0143') { throw "Invalid last seat on $id" }
        } finally { $setup.Window.Close() }

        $entry=$catalog.scenarios[61+$i]
        $seats=@('adaptive:1:2')+(@('easy:2:3')*($slots-2))+@('human:4:3')
        $all=New-SkirmishData $catalog $entry 4165 ($seats -join ',') ''
        if ($all.Length -ne (78+4*$slots)) { throw "Incorrect occupied length on $id" }
        foreach ($bad in @(($seats[1..($slots-1)] -join ','),(($seats+'easy:1:2') -join ','),
                ((@('-')*($slots-1)+'human:4:3') -join ','))) {
            $rejected=$false
            try { $null=New-SkirmishData $catalog $entry 4165 $bad '' }
            catch { $rejected=$true }
            if (!$rejected) { throw "Accepted invalid roster on $id" }
        }
        foreach ($key in 'id','slots','scenarioFile') {
            $saved=$entry.$key
            $entry.$key=$catalog.scenarios[63].$key
            try {
                $rejected=$false
                try { Confirm-GeneratedScenarios $catalog }
                catch { $rejected=$_.Exception.Message -eq 'Invalid Neroxis scenario' }
                if (!$rejected) { throw "Accepted crossed field $key" }
                if (Test-FieldCapacity $entry) { throw "Accepted stale seat binding $key" }
            } finally { $entry.$key=$saved }
        }
    }
} finally { $view.Window.Close() }
if ($Replay) {
    $plan=& $game -Replay $Replay -ShowPlan
    if ($plan.Mode -cne 'Replay' -or $plan.Arguments[0] -cne '/replay' -or
        $plan.Arguments[1] -cne (Resolve-Path -LiteralPath $Replay).Path) { throw 'Changed replay plan' }
}
Write-Host ("Verified seven generated maps, all capacity filters and four extended rosters on "+$PSVersionTable.PSVersion)
