function Read-GameCatalog([string]$Folder,$Manifest,[string]$Name) {
    $file=Join-Path $Folder $Name
    $entries=@(foreach ($entry in $Manifest.files) {
        if ($entry.path -ceq $Name) { $entry }
    })
    if ($entries.Count -ne 1 -or (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $entries[0].sha256) {
        throw "$Name differs from the installation."
    }
    [IO.File]::ReadAllText($file) | ConvertFrom-Json
}

function Read-SkirmishCatalog([string]$Folder,$Manifest) {
    $catalog=Read-GameCatalog $Folder $Manifest 'skirmish.json'
    if ($catalog.format -ne 1 -or $catalog.revision -ne 3840 -or $catalog.options.Count -ne 33 -or
        $catalog.ai.Count -ne 12 -or $catalog.editable.Count -ne 21) {
        throw 'Unexpected skirmish catalog.'
    }
    return $catalog
}

function ConvertTo-SkirmishSeats($Catalog,[int]$Slots,[string]$List) {
    $seats=$List.Split(',')
    if ($seats.Length -ne $Slots) { throw "The roster must list all $Slots seats. Use - for a closed seat." }
    $player=0
    $teams=@()
    $codes=foreach ($seat in $seats) {
        if ($seat -ceq '-') {
            '0000'
            continue
        }
        if ($seat -cnotmatch '^([a-z]+):([1-4]):([1-9])\z') { throw 'Use role:faction:team or - in each seat.' }
        $role,$faction,$team=$Matches[1],$Matches[2],[int]$Matches[3]
        if ($role -ceq 'human') {
            if ($player) { throw 'Only one local player is allowed.' }
            $player=$team
            $index=1
        } else {
            $index=[Array]::IndexOf([array]$Catalog.ai,$role)+2
            if ($index -lt 2) { throw "Unknown AI $role." }
            $teams+=$team
        }
        '{0:D2}{1}{2}' -f $index,$faction,$team
    }
    if (!$player) { throw 'Choose a human player.' }
    if (!$teams.Count -or ($player -ne 1 -and !($teams -ne $player))) { throw 'Choose an opposing computer player.' }
    return $codes -join ''
}

function ConvertTo-SkirmishRules($Catalog,[string]$List) {
    $choices=@{}
    if ($List) {
        foreach ($pair in $List.Split(',')) {
            if ($pair -cnotmatch '^([A-Za-z0-9]+)=([A-Za-z0-9_.-]+)\z') { throw 'Use a comma-separated list of key=value choices.' }
            $key,$value=$Matches[1],$Matches[2]
            if ($key -cnotin $Catalog.editable) { throw "Unavailable rule $key." }
            if ($choices.ContainsKey($key)) { throw "Repeated rule $key." }
            $choices[$key]=$value
        }
    }
    $codes=foreach ($option in $Catalog.options) {
        $index=[int]$option.index
        if ($choices.ContainsKey($option.key)) {
            $index=[Array]::IndexOf([array]$option.values,$choices[$option.key])+1
            if (!$index) { throw "Invalid choice for $($option.key)." }
        }
        '{0:D2}' -f $index
    }
    return $codes -join ''
}

function New-SkirmishData($Manifest,$Field,[int]$Seed,[string]$Roster,[string]$Rules) {
    if ($Seed -gt 16777215) { throw 'The largest explicit skirmish seed is 16777215.' }
    $catalog=Read-SkirmishCatalog $PSScriptRoot $Manifest
    $fieldIndex=[Array]::IndexOf([array]$Manifest.scenarios.id,$Field.id)+1
    if ($fieldIndex -lt 1 -or $fieldIndex -gt 99 -or $Field.slots -lt 2 -or $Field.slots -gt 8) {
        throw 'Invalid custom game map.'
    }
    $seats=ConvertTo-SkirmishSeats $catalog $Field.slots $Roster
    $settings=ConvertTo-SkirmishRules $catalog $Rules
    $data='s1{0:D2}{1:D8}{2}{3}' -f $fieldIndex,$Seed,$seats,$settings
    if ($data -cnotmatch '^s1[0-9]+\z' -or $data.Length -ne (78+4*$Field.slots)) { throw 'Invalid skirmish data.' }
    return $data
}
