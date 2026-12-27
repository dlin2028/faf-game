[CmdletBinding()]
param([Parameter(Mandatory)][string]$Root,[Parameter(Mandatory)][string]$Scratch,[string]$Capture)
$ErrorActionPreference='Stop'
$folder=(Resolve-Path -LiteralPath $Root).Path
. (Join-Path $folder 'Maps.ps1')
function Confirm-Browser($Condition,[string]$Label) {
    if (!$Condition) { throw "Recording browser failed $Label." }
}

function Save-Browser($Window,[string]$Name) {
    $element=$Window.Content
    $size=[Windows.Size]::new(920,572)
    $element.Measure($size)
    $element.Arrange([Windows.Rect]::new($size))
    $element.UpdateLayout()
    if (!$Capture) { return }
    $image=[Windows.Media.Imaging.RenderTargetBitmap]::new(920,572,96,96,[Windows.Media.PixelFormats]::Pbgra32)
    $image.Render($element)
    $encoder=[Windows.Media.Imaging.PngBitmapEncoder]::new()
    $encoder.Frames.Add([Windows.Media.Imaging.BitmapFrame]::Create($image))
    $stream=[IO.File]::Open((Join-Path $Capture ($Name+'.png')),[IO.FileMode]::CreateNew)
    try { $encoder.Save($stream) } finally { $stream.Dispose() }
}

function Invoke-BrowserButton($Button) {
    $Button.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Button]::ClickEvent))
}

$local=[IO.Path]::GetFullPath($Scratch)
if (Test-Path -LiteralPath $local) { throw 'Select a new synthetic test folder.' }
$runs=Join-Path $local 'faf-game\runs'
$pin=(Get-FileHash -LiteralPath (Join-Path $folder 'manifest.json') -Algorithm SHA256).Hash.ToLowerInvariant()
$moment=[DateTime]::new(2026,12,25,18,41,16,[DateTimeKind]::Local)
function New-TestRecording($Id,$Map,[int]$Age,$Mark,[string]$Version='3840',[string]$Revision='0001') {
    $dir=Join-Path $runs $Id
    $null=[IO.Directory]::CreateDirectory($dir)
    $file=Join-Path $dir 'game.scfareplay'
    $n=[char]0
    $crlf=[string][char]13+[char]10
    $header="Supreme Commander v1.50.$Version$n$crlf$n"+"Replay v1.9$crlf/maps/$Map.v$Revision/$Map.scmap$n$crlf"+[char]26+$n
    $bytes=[Text.Encoding]::ASCII.GetBytes($header)
    if ($Age -ge 0) {
        $content=[byte[]]::new($bytes.Length+8192+1024*($Age%128))
        [Buffer]::BlockCopy($bytes,0,$content,0,$bytes.Length)
        $bytes=$content
    }
    [IO.File]::WriteAllBytes($file,$bytes)
    [IO.File]::SetLastWriteTime($file,$moment.AddMinutes(-$Age))
    if ($Mark) { [IO.File]::WriteAllText((Join-Path $dir 'build.sha256'),$Mark,[Text.Encoding]::ASCII) }
    return $file
}
$picker=New-FieldPicker
try {
    Confirm-Browser ($null -ne $picker.Recordings) 'launcher entry'
    $browser=New-RecordingBrowser $picker $local
    Save-Browser $browser.Window 'empty'
    Confirm-Browser (!(Test-Path -LiteralPath $local) -and !$browser.Play.IsEnabled -and !$browser.Trust.IsEnabled) 'empty directory'
    $first=New-TestRecording '20261225-183912-abcde123' 'evening_locks' 0 $pin
    $second=New-TestRecording '20261225-173610-123456ab' 'relay_ember_terraces' 54 ('2'*64)
    $null=New-TestRecording '1-22-333-4444' 'relay_plain' 113 ''
    $null=New-TestRecording '20261225-122222-aabbccdd' 'silence_ridge' 341 ($pin+'a')
    $null=New-TestRecording '20261225-121212-abc123ef' 'silence_ridge' 350 ($pin.ToUpperInvariant())
    $null=New-TestRecording 'old' 'relay_plain' 1 $pin
    $null=New-TestRecording '20261225-180020-1234abcd' 'not_installed' 2 $pin
    $null=New-TestRecording '2-3-4-5' 'relay_plain' 3 $pin '3841'
    $null=New-TestRecording '2-3-4-6' 'relay_plain' 4 $pin '3840' '0002'
    $headerOnly=New-TestRecording '2-3-4-7' 'relay_plain' -1 $pin
    Confirm-Browser ((Get-Item -LiteralPath $headerOnly).Length -eq 91) 'header without commands'
    $null=New-TestRecording '2-3-4-8' '../relay_plain' 1 $pin
    $short=New-TestRecording '2-3-4-9' 'relay_plain' 1 $pin
    [IO.File]::WriteAllBytes($short,[byte[]]::new(12))
    $busy=[IO.File]::Open($short,[IO.FileMode]::Open,[IO.FileAccess]::ReadWrite,[IO.FileShare]::None)
    try {
        Invoke-BrowserButton $browser.Refresh
        Save-Browser $browser.Window 'list'
        Confirm-Browser ($browser.Clips.Items.Count -eq 5) 'recognized recording count'
    } finally { $busy.Dispose() }
    Confirm-Browser ($browser.Clips.SelectedItem.Path -ceq $first) 'sort order'
    Confirm-Browser ($browser.Clips.SelectedItem.Build -ceq 'Same build') 'session with matching marker'
    Confirm-Browser ($browser.Clips.Items[1].Build -ceq 'Different build') 'different manifest'
    foreach($i in 2..4) { Confirm-Browser ($browser.Clips.Items[$i].Build -ceq 'Unknown build') 'unmarked or malformed' }
    Confirm-Browser (!$picker.Choice -and !$browser.Play.IsEnabled -and $browser.Preview.Source) 'no automatic playback'
    $browser.Trust.IsChecked=$true
    Confirm-Browser $browser.Play.IsEnabled 'trust binds to a selection'
    $browser.Clips.SelectedIndex=1
    Confirm-Browser (!$browser.Trust.IsChecked -and !$browser.Play.IsEnabled) 'changed selection'
    Save-Browser $browser.Window 'previous'
    $browser.Trust.IsChecked=$true
    [IO.File]::AppendAllText($second,'more')
    [IO.File]::SetLastWriteTime($second,$moment.AddMinutes(1))
    Invoke-BrowserButton $browser.Play
    Confirm-Browser (!$picker.Choice -and !$browser.Play.IsEnabled -and !$browser.Trust.IsChecked) 'stale recording'
    $browser.Clips.SelectedIndex=0
    $browser.Trust.IsChecked=$true
    $mark=Join-Path ([IO.Path]::GetDirectoryName($first)) 'build.sha256'
    [IO.File]::WriteAllText($mark,'f'*64)
    Invoke-BrowserButton $browser.Play
    Confirm-Browser (!$picker.Choice -and !$browser.Play.IsEnabled) 'changed marker'
    [IO.File]::WriteAllText($mark,$pin)
    $browser.Trust.IsChecked=$true
    Invoke-BrowserButton $browser.Refresh
    Confirm-Browser (!$browser.Trust.IsChecked -and !$browser.Play.IsEnabled) 'refresh resets trust'
    Confirm-Browser ($browser.Clips.SelectedItem.Path -ceq $second) 'refresh reflects last write'
    $browser.Clips.SelectedIndex=1
    $browser.Trust.IsChecked=$true
    Invoke-BrowserButton $browser.Play
    Confirm-Browser ($picker.Choice.Count -eq 1 -and $picker.Choice.Replay -ceq $first) 'replay-only launch plan'
    $plan=& (Join-Path $folder 'Play.ps1') -ShowPlan -Replay $first
    Confirm-Browser ($plan.Mode -eq 'Replay' -and $plan.Arguments[0] -eq '/replay' -and $plan.Arguments[1] -ceq $first) 'typed plan'
    foreach ($i in 100..201) { $null=New-TestRecording "1-2-3-$i" 'relay_plain' 1400 '' }
    $results=@(Get-LocalRecordings $picker.Directory $local $pin)
    Confirm-Browser ($results.Count -eq 100 -and $results[5].Session -ceq '1-2-3-201') 'record limit and descending name order'
    Write-Host 'Local recording checks passed with synthetic sessions, a stale file and an explicit playback plan.'
} finally {
    if ($browser -and $browser.Window.IsVisible) { $browser.Window.Close() }
    $picker.Window.Close()
}
