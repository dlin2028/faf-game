function Test-RecordingFolder([string]$Path) {
    if (![IO.Directory]::Exists($Path)) { return $false }
    return !([IO.File]::GetAttributes($Path) -band [IO.FileAttributes]::ReparsePoint)
}

function Get-RecordingRoot([string]$Local) {
    if ($Local -notmatch '^[A-Za-z]:[\\/]') { return }
    $path=[IO.Path]::GetFullPath($Local)
    if (!(Test-RecordingFolder $path)) { return }
    foreach ($name in 'faf-game','runs') {
        $path=Join-Path $path $name
        if (!(Test-RecordingFolder $path)) { return }
    }
    return $path
}

function Get-RecordingPrefixes($Fields) {
    $prefixes=[Collections.Generic.Dictionary[string,object]]::new([StringComparer]::Ordinal)
    $n=[char]0
    $lines=[string][char]13+[char]10
    $header="Supreme Commander v1.50.3840$n$lines$n"+"Replay v1.9$lines"
    foreach ($map in $Fields) {
        $prefixes.Add($header+$map.terrain.Substring(7)+$n+$lines+[char]26+$n,$map)
    }
    return $prefixes
}

function Read-RecordingBuild([string]$Folder) {
    $mark=[IO.FileInfo]::new((Join-Path $Folder 'build.sha256'))
    if (!$mark.Exists -or ($mark.Attributes -band [IO.FileAttributes]::ReparsePoint) -or $mark.Length -ne 64) { return '' }
    $stream=$mark.OpenRead()
    try {
        $bytes=[byte[]]::new(65)
        if ($stream.Read($bytes,0,65) -ne 64) { return '' }
        $value=[Text.Encoding]::ASCII.GetString($bytes,0,64)
        if ($value -cmatch '^[a-f0-9]{64}\z') { return $value }
        return ''
    } finally { $stream.Dispose() }
}

function Read-RecordingEntry([string]$Root,[string]$Session,$Prefixes,[string]$Pin) {
    if (!$Root -or $Session -cnotmatch '^(?:[0-9]{8}-[0-9]{6}-[a-f0-9]{8}|[0-9]{1,5}(?:-[0-9]{1,5}){3})\z') { return }
    $dir=Join-Path $Root $Session
    if (!(Test-RecordingFolder $dir)) { return }
    $file=[IO.FileInfo]::new((Join-Path $dir 'game.scfareplay'))
    if (!$file.Exists -or ($file.Attributes -band [IO.FileAttributes]::ReparsePoint) -or $file.Length -lt 64) { return }
    $stream=$file.OpenRead()
    try {
        $bytes=[byte[]]::new(256)
        $size=$stream.Read($bytes,0,$bytes.Length)
        $text=[Text.Encoding]::ASCII.GetString($bytes,0,$size)
        $end=$text.IndexOf([char]26)
        if ($end -lt 0 -or $end+2 -ge $size) { return }
        $key=$text.Substring(0,$end+2)
        if (!$Prefixes.ContainsKey($key)) { return }
        $field=$Prefixes[$key]
        $mark=Read-RecordingBuild $dir
        $build='Unknown build'
        $tone='#BCCCD0'
        if ($mark) {
            $build='Different build'
            $tone='#FFCB85'
            if ($mark -ceq $Pin) {
                $build='Same build'
                $tone='#9FEBBC'
            }
        }
        $length=$stream.Length
        $display=if ($length -lt 1048576) { '{0:N1} KiB' -f ($length/1KB) } else { '{0:N2} MiB' -f ($length/1MB) }
        return [pscustomobject]@{
            Session=$Session; Path=$file.FullName; Stamp=$file.LastWriteTimeUtc.Ticks
            Length=$length; Size=$display; Field=$field; Title=$field.title
            When=$file.LastWriteTime.ToString('yyyy-MM-dd    HH:mm:ss')
            Build=$build; Tone=$tone; Marker=$mark
        }
    } finally { $stream.Dispose() }
}

function Get-LocalRecordings($Fields,[string]$Local,[string]$Pin) {
    $root=Get-RecordingRoot $Local
    if (!$root) { return }
    $prefixes=Get-RecordingPrefixes $Fields
    $records=foreach ($dir in [IO.Directory]::EnumerateDirectories($root)) {
        try { Read-RecordingEntry $root ([IO.Path]::GetFileName($dir)) $prefixes $Pin }
        catch [IO.IOException] { continue }
        catch [UnauthorizedAccessException] { continue }
    }
    $records | Sort-Object -Property Stamp,Session -Descending | Select-Object -First 100
}

function Show-RecordingChoice($View) {
    $View.Trust.IsChecked=$false
    $View.Play.IsEnabled=$false
    $View.Trust.IsEnabled=$false
    $View.Preview.Source=$null
    $View.Title.Text='Map preview'
    $View.Session.Text=$View.Details.Text=''
    $View.Notice.Foreground='#B7CCCC'
    $View.Notice.Text='Only raw 3840 recordings on installed fields appear here.'
    $View.Glyph.Visibility='Visible'
    $entry=$View.Clips.SelectedItem
    if (!$entry) { return }
    try {
        $View.Title.Text=$entry.Title
        $View.Preview.Source=Get-FieldPreview $entry.Field
        $View.Glyph.Visibility='Collapsed'
        $View.Session.Text=$entry.Session
        $View.Details.Text=$entry.Size+'    /    '+$entry.Field.slots+' map slots    /    3840'
        if ($entry.Build -eq 'Same build') {
            $View.Notice.Text='The session recorded this build ID. Playback may still be incomplete or diverge.'
        } else {
            $View.Notice.Foreground='#FFCB85'
            $View.Notice.Text='A different or unknown build may play back with a different outcome or fail to load.'
        }
        $View.Trust.IsEnabled=$true
    } catch {
        $View.Notice.Foreground='#FFC492'
        $View.Notice.Text='Could not read this map preview. Check the installation.'
    }
}

function Update-RecordingList($View) {
    $View.Clips.ItemsSource=$null
    try {
        $View.Pin=(Get-FileHash -LiteralPath (Join-Path $script:MapRoot 'manifest.json') -Algorithm SHA256).Hash.ToLowerInvariant()
        $items=@(Get-LocalRecordings $View.Picker.Directory $View.Local $View.Pin)
        $View.Clips.ItemsSource=$items
        $View.Total.Text=if ($items.Count -eq 100) { '100 most recent sessions' } elseif ($items.Count -eq 1) { '1 local session' } else { "$($items.Count) local sessions" }
        $View.Blank.Visibility=if ($items.Count) {'Collapsed'} else {'Visible'}
        if ($items.Count) {
            $View.Clips.SelectedIndex=0
            $View.Clips.ScrollIntoView($items[0])
        }
        Show-RecordingChoice $View
    } catch {
        Show-RecordingChoice $View
        $View.Total.Text='Session folder unavailable'
        $View.Blank.Visibility='Visible'
        $View.Notice.Text='Could not list local recordings. Check the folder and try Refresh.'
    }
}

function Start-RecordingPlan($View) {
    if (!$View.Trust.IsEnabled -or !$View.Trust.IsChecked -or !$View.Clips.SelectedItem) { return }
    try {
        $old=$View.Clips.SelectedItem
        $root=Get-RecordingRoot $View.Local
        $prefixes=Get-RecordingPrefixes $View.Picker.Directory
        $new=Read-RecordingEntry $root $old.Session $prefixes $View.Pin
        if (!$new -or $old.Path -cne $new.Path -or $old.Length -ne $new.Length -or $old.Stamp -ne $new.Stamp -or
            $old.Field.id -cne $new.Field.id -or $old.Marker -cne $new.Marker) { throw 'Changed recording.' }
        Confirm-FieldPlan $View.Picker @{Replay=$new.Path}
        $View.Window.Close()
    } catch {
        $View.Trust.IsChecked=$false
        $View.Trust.IsEnabled=$false
        $View.Play.IsEnabled=$false
        $View.Notice.Foreground='#FFC492'
        $View.Notice.Text='The selected recording changed or could not be read. Refresh before playing.'
    }
}

function New-RecordingBrowser($Picker,[string]$Local=[Environment]::GetFolderPath('LocalApplicationData')) {
    $view=New-FieldWindow 'Recordings.xaml'
    $view.Window.Resources.MergedDictionaries.Add($Picker.Window.Resources)
    $view.Picker=$Picker
    $view.Local=$Local
    $script:RecordingBoard=$view
    $view.Clips.Add_SelectionChanged({ Show-RecordingChoice $script:RecordingBoard })
    $view.Trust.Add_Checked({ $script:RecordingBoard.Play.IsEnabled=$script:RecordingBoard.Trust.IsEnabled })
    $view.Trust.Add_Unchecked({ $script:RecordingBoard.Play.IsEnabled=$false })
    $view.Play.Add_Click({ Start-RecordingPlan $script:RecordingBoard })
    $view.Refresh.Add_Click({ Update-RecordingList $script:RecordingBoard })
    Update-RecordingList $view
    return $view
}
