function New-SkirmishList([string]$Label,[string[]]$Items,[int]$Selected,[int]$Width) {
    $list=[Windows.Controls.ComboBox]::new()
    [Windows.Automation.AutomationProperties]::SetName($list,$Label)
    $list.Width=$Width
    $list.ItemsSource=$Items
    $list.SelectedIndex=$Selected
    return $list
}

function New-SkirmishRow($Setup,[int]$Index) {
    $number=$Setup.Field.starts[$Index][0]
    $role=if (!$Index) { 0 } elseif ($Index -eq 1) { $Setup.Roles.IndexOf('adaptive') } else { 1 }
    $faction=if (!$Index) { $Setup.Picker.Faction.SelectedIndex } else { 0 }
    $team=if (!$Index) { 1 } else { 2 }
    $row=@{
        Number=$number
        Role=New-SkirmishList "Start $number player or AI" $Setup.RoleNames $role 215
        Faction=New-SkirmishList "Start $number faction" @('UEF','Aeon','Cybran','Seraphim') $faction 143
        Team=New-SkirmishList "Start $number team" $Setup.TeamNames $team 133
        Badge=[Windows.Controls.Border]::new()
    }
    $row.Badge.Height=$row.Badge.Width=26
    $row.Badge.CornerRadius=13
    $row.Badge.Margin='16,0,17,0'
    $label=[Windows.Controls.TextBlock]::new()
    $label.Text=[string]$number
    $label.Foreground='#071C20'
    $label.FontWeight='Bold'
    $label.HorizontalAlignment='Center'
    $row.Badge.Child=$label
    $line=[Windows.Controls.StackPanel]::new()
    $line.Orientation='Horizontal'
    $line.Height=46
    foreach ($element in $row.Badge,$row.Role,$row.Faction,$row.Team) { $null=$line.Children.Add($element) }
    $null=$Setup.Players.Children.Add($line)
    $row.Role.Tag=$row.Team.Tag=$Setup
    $row.Role.Add_SelectionChanged({
        $setup=$this.Tag
        if ($this.SelectedItem -eq 'You') {
            $new=$setup.Rows | Where-Object Role -eq $this
            $old=$setup.Rows | Where-Object { $_.Role -ne $this -and $_.Role.SelectedItem -eq 'You' }
            if ($old) {
                $old.Role.SelectedIndex=$this.Items.IndexOf($_.RemovedItems[0])
                foreach ($key in 'Faction','Team') {
                    $old[$key].SelectedIndex,$new[$key].SelectedIndex=$new[$key].SelectedIndex,$old[$key].SelectedIndex
                }
            }
        }
        Update-Skirmish $setup
    })
    $row.Team.Add_SelectionChanged({ Update-Skirmish $this.Tag })
    return $row
}

function Add-SkirmishRules($Setup,$Catalog) {
    $pages=[ordered]@{
        Match=[ordered]@{
            Victory='Victory condition'
            GameSpeed='Game speed'
            UnitCap='Unit cap'
            FogOfWar='Fog of war'
            NoRushOption='No rush'
            PrebuiltUnits='Prebuilt units'
            Score='Show score'
            CivilianAlliance='Civilian alliance'
            RevealCivilians='Reveal civilians'
        }
        Teams=[ordered]@{
            TeamLock='Team lock'
            Share='Share on defeat'
            ShareUnitCap='Share unit cap'
            TeamShareOverflow='Share overflow with teammates'
            ManualUnitShare='Manual unit sharing'
            FafInstantAssist='Instant assist'
        }
        Computers=[ordered]@{
            CheatMult='Economy multiplier'
            BuildMult='Build multiplier'
            OmniCheat='AI omniscience'
            TMLRandom='Tactical missile randomness'
            LandExpansionsAllowed='Land expansion limit'
            NavalExpansionsAllowed='Naval expansion limit'
        }
    }
    $Setup.Rules=@{}
    foreach ($page in $pages.Keys) {
        foreach ($key in $pages[$page].Keys) {
            $option=$Catalog.options | Where-Object key -ceq $key
            if ($key -cnotin $Catalog.editable -or !$option -or $option.values[$option.index-1] -cne $option.default) {
                throw "Invalid skirmish rule $key."
            }
            $label=[Windows.Controls.TextBlock]::new()
            $label.Text=$pages[$page][$key]
            $items=foreach ($value in $option.values) {
                $text=$value -creplace '(?<=[a-z])([A-Z])',' $1' -replace '_',' '
                $text.Substring(0,1).ToUpperInvariant()+$text.Substring(1)
            }
            $list=New-SkirmishList $label.Text $items ($option.index-1) 252
            $list.Tag=$Setup
            $list.Add_SelectionChanged({ Update-Skirmish $this.Tag })
            $line=[Windows.Controls.DockPanel]::new()
            $line.Height=46
            [Windows.Controls.DockPanel]::SetDock($list,'Right')
            $null=$line.Children.Add($list)
            $null=$line.Children.Add($label)
            $null=$Setup[$page].Children.Add($line)
            $Setup.Rules[$key]=$list
        }
    }
}

function Get-SkirmishOverrides($Setup) {
    foreach ($option in $Setup.Options) {
        $index=$Setup.Rules[$option.key].SelectedIndex
        if ($index -ne $option.index-1) { "$($option.key)=$($option.values[$index])" }
    }
}

function Update-Skirmish($Setup) {
    $human=$Setup.Rows | Where-Object { $_.Role.SelectedItem -eq 'You' }
    $opponents=0
    for ($i=0;$i -lt $Setup.Rows.Count;$i++) {
        $row=$Setup.Rows[$i]
        $row.Team.IsEnabled=$row.Faction.IsEnabled=$row.Role.SelectedItem -ne 'Closed'
        $color=if (!$row.Team.IsEnabled) { '#B3C0C1' }
            elseif ($row -eq $human) { '#9DE9B6' }
            elseif ($human -and $row.Team.SelectedIndex -gt 0 -and $row.Team.SelectedIndex -eq $human.Team.SelectedIndex) { '#8AD2FB' }
            else { $opponents++; '#FFCC8F' }
        $Setup.Overlay.Children[$i].Background=$row.Badge.Background=$color
    }
    $seed=$Setup.Seed.Text.Trim()
    $problem=if (!$human) { 'Choose You in one player list to select your start.' }
        elseif (!$opponents) { 'Add an AI opponent on a different team or choose Free for all.' }
        elseif ($seed -and ($seed -cnotmatch '^[1-9][0-9]{0,7}\z' -or [int]$seed -gt 16777215)) {
            'Enter a seed from 1 to 16777215 or leave it blank.'
        }
    $Setup.Start.IsEnabled=!$problem
    if ($problem) {
        $Setup.Status.Foreground='#FFC492'
        $Setup.Status.Text=$problem
        return
    }
    $count=@(Get-SkirmishOverrides $Setup).Count
    $rules=if (!$count) { 'Default rules' } elseif ($count -eq 1) { '1 rule changed' } else { "$count rules changed" }
    $versus=if ($opponents -eq 1) { '1 opponent' } else { "$opponents opponents" }
    $Setup.Status.Foreground='#CBE4DF'
    $Setup.Status.Text="Start $($human.Number)    /    $versus    /    $rules"
}

function Get-SkirmishPlan($Setup) {
    if (!$Setup.Start.IsEnabled) { throw $Setup.Status.Text }
    if ($Setup.Picker.Mode.SelectedIndex -ne 0 -or $Setup.Picker.Fields.SelectedItem -ne $Setup.Field) {
        throw 'Return to the atlas and choose a map.'
    }
    $roster=foreach ($row in $Setup.Rows) {
        $role=$Setup.Roles[$row.Role.SelectedIndex]
        if ($role -eq '-') { '-' }
        else { '{0}:{1}:{2}' -f $role,($row.Faction.SelectedIndex+1),($row.Team.SelectedIndex+1) }
    }
    $choice=@{Map=$Setup.Field.id;Roster=$roster -join ','}
    $rules=@(Get-SkirmishOverrides $Setup)
    if ($rules.Count) { $choice.Rules=$rules -join ',' }
    if ($Setup.Seed.Text.Trim()) { $choice.Seed=[int]$Setup.Seed.Text.Trim() }
    return $choice
}

function New-SkirmishSetup($Picker) {
    if (!$Picker.Custom.IsEnabled) { throw 'Choose a local map in the list.' }
    $manifest=[IO.File]::ReadAllText((Join-Path $script:MapRoot 'manifest.json')) | ConvertFrom-Json
    $catalog=Read-SkirmishCatalog $script:MapRoot $manifest
    $setup=New-FieldWindow 'Skirmish.xaml'
    $setup.Picker=$Picker
    $setup.Field=$Picker.Fields.SelectedItem
    $setup.Title.Text=$setup.Field.title
    $setup.Capacity.Text="$($setup.Field.slots) starts"
    $setup.Preview.Source=$Picker.Preview.Source
    $setup.Seed.Text=$Picker.Seed.Text
    Show-Sites $setup $setup.Field $false
    $setup.Options=@($catalog.options | Where-Object { $_.key -cin $catalog.editable })
    $setup.Roles=@('human','-')+$catalog.ai
    $setup.RoleNames=@('You','Closed')
    foreach ($key in $catalog.ai) {
        $name=$key.Substring(0,1).ToUpperInvariant()+$key.Substring(1).Replace('cheat','')
        if ($key.EndsWith('cheat')) { $setup.RoleNames+="$name AI (boosted)" }
        else { $setup.RoleNames+="$name AI" }
    }
    $setup.TeamNames=@('Free for all')+@(2..9 | ForEach-Object { "Team $_" })
    $setup.Rows=@(for ($i=0;$i -lt $setup.Field.slots;$i++) { New-SkirmishRow $setup $i })
    Add-SkirmishRules $setup $catalog
    $setup.Seed.Tag=$setup.Start.Tag=$setup.Back.Tag=$setup
    $setup.Scroll.Tag=$setup
    $setup.Scroll.Add_SizeChanged({
        $setup=$this.Tag
        $compact=$this.ActualWidth -lt 1034
        if ($compact -eq ($setup.MapCard.Width -eq 620)) { return }
        $setup.MapCard.Width=if ($compact) { 620 } else { 372 }
        $setup.MapCard.Height=if ($compact) { 224 } else { 516 }
        $setup.MapGrid.ColumnDefinitions[0].Width=if ($compact) { '234' } else { '0' }
        [Windows.Controls.Grid]::SetColumn($setup.MapImage,[int](!$compact))
        [Windows.Controls.Grid]::SetRow($setup.MapImage,[int](!$compact))
        [Windows.Controls.Grid]::SetRowSpan($setup.MapImage,$(if ($compact) { 5 } else { 1 }))
        $side=if ($compact) { 208 } else { 336 }
        $setup.Preview.Width=$setup.Preview.Height=$setup.Overlay.Width=$setup.Overlay.Height=$side
        Show-Sites $setup $setup.Field $false
        Update-Skirmish $setup
    })
    $setup.Seed.Add_TextChanged({ Update-Skirmish $this.Tag })
    $setup.Back.Add_Click({ $this.Tag.Window.Close() })
    $close=[Windows.Input.CommandBinding]::new([Windows.Input.ApplicationCommands]::Close)
    $close.Add_Executed({ $this.Close() })
    $null=$setup.Window.CommandBindings.Add($close)
    $setup.Start.Add_Click({
        $setup=$this.Tag
        try {
            Confirm-FieldPlan $setup.Picker (Get-SkirmishPlan $setup)
            $setup.Window.Close()
        } catch {
            $setup.Status.Foreground='#FFC492'
            $setup.Status.Text=$_.Exception.Message
        }
    })
    $setup.Window.Width=[Math]::Min($setup.Window.Width,[Windows.SystemParameters]::WorkArea.Width)
    $setup.Window.Height=[Math]::Min($setup.Window.Height,[Windows.SystemParameters]::WorkArea.Height)
    Update-Skirmish $setup
    return $setup
}
