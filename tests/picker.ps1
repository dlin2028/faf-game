[CmdletBinding()]
param([Parameter(Mandatory)][string]$Root,[string]$Capture)
$ErrorActionPreference='Stop'
$folder=(Resolve-Path -LiteralPath $Root).Path
. (Join-Path $folder 'Maps.ps1')
function Confirm-Display($Condition,[string]$Label) {
    if (!$Condition) { throw "Map picker failed $Label" }
}
function Save-Display([string]$Label) {
    if (!$Capture) { return }
    $element=$picker.Window.Content
    $size=[Windows.Size]::new(1072,684)
    $element.Measure($size)
    $element.Arrange([Windows.Rect]::new($size))
    $element.UpdateLayout()
    $image=[Windows.Media.Imaging.RenderTargetBitmap]::new(1072,684,96,96,[Windows.Media.PixelFormats]::Pbgra32)
    $image.Render($element)
    $encoder=[Windows.Media.Imaging.PngBitmapEncoder]::new()
    $encoder.Frames.Add([Windows.Media.Imaging.BitmapFrame]::Create($image))
    $stream=[IO.File]::Open((Join-Path $Capture ($Label+'.png')),[IO.FileMode]::CreateNew)
    try { $encoder.Save($stream) } finally { $stream.Dispose() }
}
$picker=New-FieldPicker
try {
    Confirm-Display ($picker.Fields.Items.Count -eq 61) 'directory'
    $found=0
    foreach ($f in $picker.Directory) {
        $picture=Get-FieldPreview $f
        Confirm-Display ($picture.PixelWidth -eq 256 -and $picture.PixelHeight -eq 256 -and $picture.IsFrozen) $f.id
        if ($f.wet) { $found++ }
    }
    Confirm-Display ($found -eq 39) 'wet fields'
    Confirm-Display ($picker.Fields.SelectedItem.id -eq 'relay_plain') 'initial selection'
    Confirm-Display ((Get-FieldPlan $picker).Map -eq 'relay_plain') 'default plan'
    $picker.Search.Text='silence'
    Confirm-Display ($picker.Fields.SelectedItem.id -eq 'silence_ridge') 'search'
    $picker.Resources.IsChecked=$false
    Confirm-Display ($picker.Overlay.Children.Count -eq 2) 'starts only'
    $picker.Resources.IsChecked=$true
    Confirm-Display ($picker.Overlay.Children.Count -eq 20) 'site markers'
    $picker.Faction.SelectedIndex=2
    $picker.Seed.Text='173'
    $plan=Get-FieldPlan $picker
    Confirm-Display ($plan.Map -eq 'silence_ridge' -and $plan.Seed -eq 173 -and $plan.Faction -eq 3) 'selected match'
    $picker.Search.Text='Nothing like this'
    Confirm-Display (!$picker.Start.IsEnabled -and $null -eq $picker.Preview.Source -and $picker.Fields.SelectedIndex -eq -1) 'empty filter'
    Save-Display 'empty'
    $picker.Search.Text=''
    $picker.Seats.SelectedIndex=3
    $picker.Water.SelectedIndex=1
    Confirm-Display ($picker.Fields.Items.Count -gt 1) 'water for four players'
    foreach ($f in $picker.Fields.Items) { Confirm-Display ($f.wet -and $f.slots -eq 4) $f.id }
    $picker.Fields.SelectedIndex=1
    Save-Display 'coast'
    $picker.Mode.SelectedIndex=1
    $hostPlan=Get-FieldPlan $picker
    Confirm-Display ($hostPlan.HostPort -eq 21112 -and $hostPlan.Map -eq $picker.Fields.SelectedItem.id) 'host plan'
    Save-Display 'host'
    $picker.Mode.SelectedIndex=2
    $guest=Get-FieldPlan $picker
    Confirm-Display ($guest.JoinPort -eq 21112 -and $guest.PeerAddress -eq '127.0.0.1' -and !$guest.ContainsKey('Map')) 'guest plan'
    Save-Display 'join'
    $picker.Mode.SelectedIndex=0
    $picker.Seats.SelectedIndex=0
    $picker.Water.SelectedIndex=0
    $picker.Fields.SelectedIndex=7
    Save-Display 'field'
    $picker.Seed.Text='2147483648'
    $rejected=$false
    try { $null=Get-FieldPlan $picker } catch { $rejected=$true }
    Confirm-Display $rejected 'seed overflow'
    $picker.Seed.Text='173'
    $expected=$picker.Fields.SelectedItem.id
    $picker.Start.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Button]::ClickEvent))
    Confirm-Display ($picker.Choice -and $picker.Choice.Map -eq $expected -and $picker.Choice.Seed -eq 173 -and $picker.Choice.Faction -eq 3) 'confirmed skirmish'
    Write-Output 'Map previews, filters, markers and launch choices passed.'
} finally {
    if (!$picker.Choice) { $picker.Window.Close() }
}
