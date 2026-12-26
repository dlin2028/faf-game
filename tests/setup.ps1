[CmdletBinding()]
param([Parameter(Mandatory)][string]$Root,[string]$Capture)
$ErrorActionPreference='Stop'
$folder=(Resolve-Path -LiteralPath $Root).Path
. (Join-Path $folder 'Maps.ps1')

function Confirm-Setup($Condition,[string]$Label) {
    if (!$Condition) { throw "Custom skirmish failed $Label." }
}

function Save-Setup($View,[string]$Label,[int]$Width=1060,[int]$Height=674) {
    $element=$View.Window.Content
    $size=[Windows.Size]::new($Width,$Height)
    $element.Measure($size)
    $element.Arrange([Windows.Rect]::new($size))
    $element.UpdateLayout()
    if (!$Capture) { return }
    $image=[Windows.Media.Imaging.RenderTargetBitmap]::new($Width,$Height,96,96,[Windows.Media.PixelFormats]::Pbgra32)
    $image.Render($element)
    $encoder=[Windows.Media.Imaging.PngBitmapEncoder]::new()
    $encoder.Frames.Add([Windows.Media.Imaging.BitmapFrame]::Create($image))
    $stream=[IO.File]::Open((Join-Path $Capture ($Label+'.png')),[IO.FileMode]::CreateNew)
    try { $encoder.Save($stream) } finally { $stream.Dispose() }
}

function Invoke-SetupClick($Button) {
    $Button.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Button]::ClickEvent))
}

$picker=New-FieldPicker
try {
    Confirm-Setup ($picker.Custom.IsEnabled -and $picker.Start.IsEnabled) 'local actions'
    Save-Setup $picker 'picker' 1072 684
    $picker.Search.Text='no such field'
    Confirm-Setup (!$picker.Custom.IsEnabled) 'empty selection'
    $picker.Search.Text='evening_locks'
    foreach ($mode in 1,2) {
        $picker.Mode.SelectedIndex=$mode
        Confirm-Setup (!$picker.Custom.IsEnabled) 'separate network route'
    }
    $picker.Mode.SelectedIndex=0
    $picker.Faction.SelectedIndex=2
    $picker.Seed.Text='10393'
    $setup=New-SkirmishSetup $picker
    Save-Setup $setup 'starts'
    Confirm-Setup ($setup.Title.Text -ceq 'Evening Locks' -and $setup.Preview.Source -and $setup.Rows.Count -eq 8) 'selected field'
    Confirm-Setup (($setup.Rows.Number -join ',') -ceq '8,7,6,5,4,3,2,1') 'army labels'
    Confirm-Setup (($setup.Overlay.Children.Child.Text -join ',') -ceq '8,7,6,5,4,3,2,1') 'preview labels'
    $choice=Get-SkirmishPlan $setup
    Confirm-Setup ($choice.Roster -ceq 'human:3:2,adaptive:1:3,-,-,-,-,-,-' -and $choice.Seed -eq 10393) 'initial roster'
    Confirm-Setup (!$choice.ContainsKey('Rules') -and !$choice.ContainsKey('Faction')) 'no extra overrides'
    $setup.Seed.Text=''
    Confirm-Setup (!(Get-SkirmishPlan $setup).ContainsKey('Seed')) 'engine seed'
    foreach ($seed in '1','16777215') {
        $setup.Seed.Text=$seed
        Confirm-Setup ((Get-SkirmishPlan $setup).Seed -eq [int]$seed) 'seed bounds'
    }
    foreach ($seed in '0','01','-2','3.4','16777216','2147483647','not a seed') {
        $setup.Seed.Text=$seed
        Confirm-Setup (!$setup.Start.IsEnabled -and $setup.Status.Text -match 'seed') "invalid seed $seed"
    }
    $setup.Seed.Text='1'
    $setup.Rows[1].Team.SelectedIndex=1
    Confirm-Setup (!$setup.Start.IsEnabled -and $setup.Status.Text -match 'opponent') 'all allies'
    Save-Setup $setup 'allies'
    $setup.Rows[1].Team.SelectedIndex=0
    $setup.Rows[0].Team.SelectedIndex=0
    Confirm-Setup ($setup.Start.IsEnabled -and (Get-SkirmishPlan $setup).Roster -ceq 'human:3:1,adaptive:1:1,-,-,-,-,-,-') 'free for all'
    $setup.Rows[1].Role.SelectedItem='Closed'
    Confirm-Setup (!$setup.Start.IsEnabled -and !$setup.Rows[1].Faction.IsEnabled -and !$setup.Rows[1].Team.IsEnabled) 'no opponents'
    $setup.Rows[0].Role.SelectedItem='Closed'
    Confirm-Setup (!$setup.Start.IsEnabled -and $setup.Status.Text -match 'You') 'no human'
    $setup.Rows[0].Role.SelectedItem='You'
    $setup.Rows[1].Role.SelectedIndex++
    Confirm-Setup ((Get-SkirmishPlan $setup).Roster -ceq 'human:3:1,easy:1:1,-,-,-,-,-,-') 'first AI after closed'
    $roles='easy medium adaptive rush turtle tech random adaptivecheat rushcheat turtlecheat techcheat randomcheat'.Split(' ')
    for ($i=0;$i -lt $roles.Count;$i++) {
        $setup.Rows[1].Role.SelectedIndex=$i+2
        Confirm-Setup ((Get-SkirmishPlan $setup).Roster -ceq "human:3:1,$($roles[$i]):1:1,-,-,-,-,-,-") "AI $($roles[$i])"
        if ($i -ge 7) { Confirm-Setup ($setup.Rows[1].Role.Text -match 'boost') 'boost label' }
    }
    foreach ($row in $setup.Rows[1..7]) {
        $row.Role.SelectedIndex=13
        $row.Team.SelectedIndex=8
        $row.Faction.SelectedIndex=3
    }
    Confirm-Setup ((Get-SkirmishPlan $setup).Roster -ceq ('human:3:1'+',randomcheat:4:9'*7)) 'maximum roster'
    Save-Setup $setup 'full'
    $catalog=Get-Content -LiteralPath (Join-Path $folder 'skirmish.json') -Raw | ConvertFrom-Json
    Confirm-Setup ($setup.Rules.Count -eq 21) 'editable rules'
    foreach ($option in $catalog.options) {
        if ($option.key -cnotin $catalog.editable) { continue }
        $control=$setup.Rules[$option.key]
        foreach ($index in 0,($option.values.Count-1)) {
            $control.SelectedIndex=$index
            $actual=(Get-SkirmishPlan $setup).Rules
            if ($index -eq $option.index-1) { Confirm-Setup (!$actual) "default $($option.key)" }
            else { Confirm-Setup ($actual -ceq "$($option.key)=$($option.values[$index])") "override $($option.key)" }
        }
        $control.SelectedIndex=$option.index-1
    }
    foreach ($index in 1,2,3) {
        $setup.Pages.SelectedIndex=$index
        Save-Setup $setup "rules-$index"
    }
    Save-Setup $setup 'compact' 760 460
    Confirm-Setup ($setup.Scroll.ScrollableHeight -gt 0) 'scrolling on small displays'
    $setup.Scroll.ScrollToEnd()
    Save-Setup $setup 'compact-end' 760 460
    $setup.Pages.SelectedIndex=0
    Save-Setup $setup 'wide' 1060 674
    $setup.Window.Add_Closed({$this.Tag='closed'})
    $escape=$setup.Window.InputBindings | Where-Object Key -eq 'Escape'
    Confirm-Setup ($escape -and $escape.Command.CanExecute($null,$setup.Window)) 'Escape command'
    $escape.Command.Execute($null,$setup.Window)
    Confirm-Setup ($setup.Window.Tag -eq 'closed' -and !$picker.Choice -and (Get-FieldPlan $picker).Seed -eq 10393 -and $picker.Faction.SelectedIndex -eq 2) 'cancel without changes'
    $picker.Search.Text='relay_plain'
    $setup=New-SkirmishSetup $picker
    Confirm-Setup ($setup.Rows.Count -eq 2 -and (Get-SkirmishPlan $setup).Roster -ceq 'human:3:2,adaptive:1:3') 'two players'
    Save-Setup $setup 'duel'
    $setup.Rows[1].Role.SelectedItem='You'
    Confirm-Setup ((Get-SkirmishPlan $setup).Roster -ceq 'adaptive:1:3,human:3:2') 'swap with opponent'
    $picker.Search.Text='evening_locks'
    Invoke-SetupClick $setup.Start
    Confirm-Setup (!$picker.Choice -and $setup.Status.Text -match 'choose a map') 'stale map'
    Invoke-SetupClick $setup.Back
    Confirm-Setup (!$picker.Choice) 'back to maps'
    $setup=New-SkirmishSetup $picker
    $setup.Rows[4].Role.SelectedItem='You'
    Confirm-Setup ((Get-SkirmishPlan $setup).Roster -ceq '-,adaptive:1:3,-,-,human:3:2,-,-,-') 'move player and keep faction and team'
    $setup.Rows[0].Role.SelectedItem='Easy AI'
    $setup.Rows[0].Faction.SelectedIndex=3
    $setup.Rows[0].Team.SelectedIndex=2
    $setup.Rows[1].Role.SelectedItem='Closed'
    $setup.Rules.FogOfWar.SelectedIndex=1
    $setup.Rules.Score.SelectedIndex=0
    Save-Setup $setup 'locks'
    Invoke-SetupClick $setup.Start
    $choice=$picker.Choice
    Confirm-Setup ($choice.Map -ceq 'evening_locks' -and $choice.Roster -ceq 'easy:4:3,-,-,-,human:3:2,-,-,-' -and $choice.Seed -eq 10393 -and $choice.Rules -ceq 'FogOfWar=none,Score=yes') "confirmed choices $($setup.Status.Text)"
    $plan=& (Join-Path $folder 'Play.ps1') @choice -ShowPlan
    $expected='s15800010393'+'02430000000000000132000000000000'+'020101010208020201020301010101010101010101010101010101111101060501'
    Confirm-Setup ($plan.Mode -ceq 'Skirmish' -and $plan.Arguments[3] -ceq $expected) 'matching CLI plan for Evening Locks'
    Write-Output 'Custom skirmish controls, cancellation and Evening Locks plan passed.'
} finally {
    if (!$picker.Choice) { $picker.Window.Close() }
}
