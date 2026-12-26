[CmdletBinding()]
param()
$ErrorActionPreference='Stop'
Add-Type -AssemblyName PresentationFramework
$script:MapRoot=$PSScriptRoot
. (Join-Path $script:MapRoot 'Skirmish.ps1')
. (Join-Path $script:MapRoot 'Recordings.ps1')

. (Join-Path $script:MapRoot 'SkirmishPlan.ps1')

function Read-FieldDirectory {
    $manifest=[IO.File]::ReadAllText((Join-Path $script:MapRoot 'manifest.json')) | ConvertFrom-Json
    $index=Read-GameCatalog $script:MapRoot $manifest 'fields.json'
    if ($index.format -ne 1 -or !$index.fields.Count -or $index.fields.Count -ne $manifest.scenarios.Count) {
        throw 'Invalid map directory.'
    }
    for ($i=0;$i -lt $index.fields.Count;$i++) {
        $field=$index.fields[$i]
        $item=$manifest.scenarios[$i]
        if ($field.id -cnotmatch '^[a-z][a-z0-9_]*\z' -or $item.id -cne $field.id -or
            $field.title -cne $item.title -or $item.slots -ne $field.slots -or
            $field.slots -ne $field.starts.Count -or $field.slots -lt 2 -or $field.slots -gt 8 -or
            $field.side -notin @(256,512,1024,2048,4096) -or $field.wet -isnot [bool] -or
            $item.scenarioFile -cnotmatch ('^/maps/'+$field.id+'\.v(?!0000)[0-9]{4}/'+$field.id+'_scenario\.lua\z')) {
            throw "Invalid map entry at $i."
        }
        $field | Add-Member -NotePropertyName 'terrain' -NotePropertyValue ('content'+($item.scenarioFile -replace '_scenario\.lua$','.scmap'))
        $field
    }
}

function Get-FieldPreview($Field) {
    $path=Join-Path $script:MapRoot $Field.terrain
    $inputFile=[IO.BinaryReader]::new([IO.File]::OpenRead($path))
    try {
        if ($inputFile.ReadUInt32() -ne 0x1a70614d -or $inputFile.ReadUInt32() -ne 2 -or
            $inputFile.ReadUInt32() -ne 3203399405 -or $inputFile.ReadUInt32() -ne 2 -or
            $inputFile.ReadSingle() -ne $Field.side -or $inputFile.ReadSingle() -ne $Field.side) {
            throw "Invalid terrain header on $($Field.title)."
        }
        $text=[Text.Encoding]::Unicode.GetString($inputFile.ReadBytes(2*$Field.title.Length))
        if ($text -cne $Field.title -or $inputFile.ReadUInt16() -ne 0 -or $inputFile.ReadUInt32() -ne 0 -or
            $inputFile.ReadUInt32() -ne 262272) { throw 'Invalid terrain preview.' }
        $header=$inputFile.ReadBytes(128)
        $words=@{0=0x20534444;4=124;12=256;16=256;20=1024;28=1;76=32;80=65;84=0;88=32;92=16711680;96=65280;100=255;104=4278190080}
        foreach ($offset in $words.Keys) {
            if ([BitConverter]::ToUInt32($header,$offset) -ne $words[$offset]) { throw 'Unexpected preview format.' }
        }
        $pixels=$inputFile.ReadBytes(262144)
        if ($pixels.Length -ne 262144) { throw 'Truncated terrain preview.' }
        $image=[Windows.Media.Imaging.BitmapSource]::Create(256,256,96,96,[Windows.Media.PixelFormats]::Bgra32,$null,$pixels,1024)
        $image.Freeze()
        return $image
    } finally {
        $inputFile.Dispose()
    }
}

function Show-Sites($View,$Map,[bool]$IncludeSites) {
    $canvas=$View.Overlay
    $canvas.Children.Clear()
    $scale=$canvas.Width/$map.side
    $markers=@('starts')
    if ($IncludeSites) { $markers=@('mass','hydro','starts') }
    foreach ($group in $markers) {
        $start=$group -eq 'starts'
        $size=if ($start) {22} elseif ($group -eq 'mass') {6} else {9}
        $color=if ($start) {'#F6F4DF'} elseif ($group -eq 'mass') {'#94FF7F'} else {'#FFCE59'}
        foreach ($site in $map.$group) {
            $dot=[Windows.Controls.Border]::new()
            $dot.Background=$color
            $dot.BorderBrush='#0B1D1B'
            $dot.BorderThickness=1
            $dot.Height=$dot.Width=$size
            if ($group -ne 'hydro') { $dot.CornerRadius=$size/2 }
            if ($start) {
                $label=[Windows.Controls.TextBlock]::new()
                $label.Text=[string]$site[0]
                $label.FontWeight='Bold'
                $label.FontSize=13
                $label.Foreground='#071C20'
                $label.HorizontalAlignment='Center'
                $label.VerticalAlignment='Center'
                $dot.Child=$label
            }
            [Windows.Controls.Canvas]::SetLeft($dot,$site[-2]*$scale-$size/2)
            [Windows.Controls.Canvas]::SetTop($dot,$site[-1]*$scale-$size/2)
            $null=$canvas.Children.Add($dot)
        }
    }
}

function Show-Field($View) {
    $mode=$View.Mode.SelectedIndex
    $guest=$mode -eq 2
    $field=$View.Fields.SelectedItem
    $View.Preview.Source=$null
    $View.Start.IsEnabled=$guest
    $View.Custom.IsEnabled=$false
    $View.Overlay.Children.Clear()
    $View.Resources.IsEnabled=!$guest
    foreach ($property in 'Details','Notes','Title','Series','Empty','Mass','Hydro','Scale') {
        $View[$property].Text=''
    }
    if ($guest) {
        $View.Title.Text='Join a private match'
        $View.Details.Text='Direct connection over UDP'
        $View.Notes.Text='The host chooses the map. This connection does not use an online matchmaking account.'
        return
    }
    if (!$field) {
        $View.Title.Text='No maps found'
        $View.Empty.Text='Try another name or clear the filters.'
        return
    }
    try { $View.Preview.Source=Get-FieldPreview $field } catch {
        $View.Empty.Text=$_.Exception.Message
        return
    }
    Show-Sites $View $field $View.Resources.IsChecked
    $View.Title.Text=$field.title
    $View.Series.Text=$field.series.ToUpperInvariant()
    $terrain=if ($field.wet) {'With water'} else {'Dry land'}
    $km=5*$field.side/256
    $View.Scale.Text="$km x $km km   /   $terrain"
    $View.Details.Text="$($field.slots) seats    /    $($field.side) x $($field.side) cells"
    $View.Mass.Text="$($field.mass.Count) mass deposits"
    $View.Hydro.Text="$($field.hydro.Count) hydrocarbon sites"
    $View.Notes.Text=$field.description
    $View.Start.IsEnabled=$true
    $View.Custom.IsEnabled=$mode -eq 0
}

function Set-FieldFilter($View) {
    $term=$View.Search.Text.Trim().ToLowerInvariant()
    $limit=$View.Seats.SelectedIndex
    $water=$View.Water.SelectedIndex
    $prior=$View.Fields.SelectedItem.id
    $results=@($View.Directory | Where-Object {
        ($limit -le 0 -or $_.slots -eq $limit+1) -and
        ($water -le 0 -or $_.wet -eq ($water -eq 1)) -and
        ($_.id.Contains($term) -or $_.title.ToLowerInvariant().Contains($term))
    })
    $View.Fields.ItemsSource=$results
    $View.Total.Text="$($results.Count) of $($View.Directory.Count) maps"
    if ($results.Count) {
        $View.Fields.SelectedIndex=[Math]::Max(0,[Array]::IndexOf([array]$results.id,$prior))
        $View.Fields.ScrollIntoView($View.Fields.SelectedItem)
    }
    Show-Field $View
}

function Set-PlayMode($View) {
    $mode=$View.Mode.SelectedIndex
    $View.Solo.Visibility=if ($mode -eq 0) {'Visible'} else {'Collapsed'}
    $View.Network.Visibility=if ($mode -gt 0) {'Visible'} else {'Collapsed'}
    $View.Remote.Visibility=if ($mode -eq 2) {'Visible'} else {'Collapsed'}
    $View.Browse.Visibility=if ($mode -eq 2) {'Collapsed'} else {'Visible'}
    $View.Link.Visibility=$View.Guide.Visibility=$View.Remote.Visibility
    $View.Resources.Visibility=$View.Browse.Visibility
    if ($View.Player.Text -in @('','North','South')) {
        $View.Player.Text=if ($mode -eq 2) {'South'} else {'North'}
    }
    $View.Status.Foreground='#B3C8C7'
    $View.Status.Text=if ($mode -eq 0) { 'Quick play lets the game choose which seats to fill with AI.' }
        else { 'Both players need the same build. Press Escape in the lobby to close the changelog.' }
    $View.Start.Content=@('Quick play','Host game','Join game')[$mode]
    Show-Field $View
}

function Get-FieldPlan($View) {
    $mode=$View.Mode.SelectedIndex
    $plan=@{}
    if ($mode -ne 2) {
        if (!$View.Fields.SelectedItem -or !$View.Preview.Source) { throw 'Choose a map in the list.' }
        $plan.Map=$View.Fields.SelectedItem.id
    }
    if ($mode -eq 0) {
        $plan.Faction=$View.Faction.SelectedIndex+1
        $seed=$View.Seed.Text.Trim()
        if ($seed) {
            if ($seed -notmatch '^[1-9][0-9]{0,9}\z' -or [long]$seed -gt 2147483647) {
                throw 'The seed must be an integer from 1 to 2147483647.'
            }
            $plan.Seed=[int]$seed
        }
    } else {
        $port=$View.Port.Text.Trim()
        if ($port -notmatch '^[1-9][0-9]{3,4}\z' -or [int]$port -lt 1024 -or [int]$port -gt 65535 -or [int]$port -eq 15000) {
            throw 'Choose a port from 1024 to 65535 other than 15000.'
        }
        $plan.PlayerName=$View.Player.Text.Trim()
        if ($plan.PlayerName -cnotmatch '^[a-zA-Z][a-zA-Z0-9_-]{0,15}\z') {
            throw 'Use up to 16 letters, digits, underscores or dashes, starting with a letter.'
        }
        $plan.LocalAddress=$View.Bind.Text.Trim()
        if ($mode -eq 1) {
            $plan.HostPort=[int]$port
        } else {
            $plan.JoinPort=[int]$port
            $plan.PeerAddress=$View.Peer.Text.Trim()
        }
        if ([Windows.SystemParameters]::WorkArea.Width -ge 1920) {
            $plan.Width=1920
            $plan.Height=1080
        }
    }
    return $plan
}

function New-FieldWindow([string]$Name) {
    $markup=[IO.File]::ReadAllText((Join-Path $script:MapRoot $Name))
    $window=[Windows.Markup.XamlReader]::Parse($markup)
    $view=@{Window=$window}
    foreach ($node in [regex]::Matches($markup,'x:Name="([A-Za-z]+)"')) {
        $name=$node.Groups[1].Value
        $control=$window.FindName($name)
        if ($control) { $view[$name]=$control }
    }
    return $view
}

function Confirm-FieldPlan($Picker,$Choice) {
    $null=& (Join-Path $script:MapRoot 'Play.ps1') @Choice -ShowPlan
    $Picker.Choice=$Choice
}

function New-FieldPicker {
    $view=New-FieldWindow 'Maps.xaml'
    $view.Directory=@(Read-FieldDirectory)
    $script:MapBoard=$view
    $view.Search.Add_TextChanged({Set-FieldFilter $script:MapBoard})
    $view.Seats.Add_SelectionChanged({Set-FieldFilter $script:MapBoard})
    $view.Water.Add_SelectionChanged({Set-FieldFilter $script:MapBoard})
    $view.Fields.Add_SelectionChanged({Show-Field $script:MapBoard})
    $view.Resources.Add_Checked({Show-Field $script:MapBoard})
    $view.Resources.Add_Unchecked({Show-Field $script:MapBoard})
    $view['Clear'].Add_Click({
        $script:MapBoard.Search.Text=''
        $script:MapBoard.Seats.SelectedIndex=0
        $script:MapBoard.Water.SelectedIndex=0
        $null=$script:MapBoard.Search.Focus()
    })
    $view.Mode.Add_SelectionChanged({Set-PlayMode $script:MapBoard})
    $view.Window.Add_PreviewKeyDown({
        if ($_.Key -eq 'Escape') {
            foreach ($key in 'Faction','Seats','Water','Mode') {
                if ($script:MapBoard[$key].IsDropDownOpen) { return }
            }
            $script:MapBoard.Window.Close()
        }
    })
    $view.Recordings.Add_Click({
        try {
            $browser=New-RecordingBrowser $script:MapBoard
            $browser.Window.Owner=$script:MapBoard.Window
            $null=$browser.Window.ShowDialog()
            if ($script:MapBoard.Choice) { $script:MapBoard.Window.Close() }
        } catch {
            $script:MapBoard.Status.Foreground='#FFC492'
            $script:MapBoard.Status.Text=$_.Exception.Message
        }
    })
    $view.Custom.Add_Click({
        try {
            $setup=New-SkirmishSetup $script:MapBoard
            $setup.Window.Owner=$script:MapBoard.Window
            $null=$setup.Window.ShowDialog()
            if ($script:MapBoard.Choice) { $script:MapBoard.Window.Close() }
        } catch {
            $script:MapBoard.Status.Foreground='#FFC492'
            $script:MapBoard.Status.Text=$_.Exception.Message
        }
    })
    $view.Start.Add_Click({
        try {
            Confirm-FieldPlan $script:MapBoard (Get-FieldPlan $script:MapBoard)
            $script:MapBoard.Window.Close()
        } catch {
            $script:MapBoard.Status.Foreground='#FFC492'
            $script:MapBoard.Status.Text=$_.Exception.Message
        }
    })
    Set-FieldFilter $view
    Set-PlayMode $view
    return $view
}

if ($MyInvocation.InvocationName -ne '.') {
    $picker=New-FieldPicker
    $null=$picker.Window.ShowDialog()
    if ($picker.Choice) {
        $arguments=$picker.Choice
        & (Join-Path $script:MapRoot 'Play.ps1') @arguments
        exit $LASTEXITCODE
    }
}
