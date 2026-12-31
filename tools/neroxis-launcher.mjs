import assert from 'node:assert/strict'
import { fieldName, fieldRecipe } from './neroxis.mjs'
import { sevenFields, threeFields } from './neroxis-field.mjs'

const { files } = fieldRecipe(fieldName)
const scenario = '/maps/' + fieldName + '/' + fieldName + '_scenario.lua'

function once(text, before, after) {
  assert.equal(text.split(before).length, 2, 'Unexpected Player template at ' + before)
  return text.replace(before, () => after)
}

// Embed the measurements in the launcher. The editable manifest alone
// cannot establish that a generated field still has the agreed contents.
function checkEntries(files) {
  return [
  '    $expected=[Collections.Generic.Dictionary[string,string]]::new([StringComparer]::Ordinal)',
  ...files.map(r => "    $expected.Add('" + r.path + "','" + r.bytes + '/' + r.sha256 + "')"),
  '    $mapRoot=Join-Path $Folder ("content/maps/"+$generatedId)',
  '    foreach ($dir in (Join-Path $Folder "content"),(Join-Path $Folder "content/maps"),$mapRoot) {',
  '        if ([IO.File]::GetAttributes($dir) -band [IO.FileAttributes]::ReparsePoint) { throw "Linked map directory $dir" }',
  '    }',
  "    foreach ($part in '', 'env/', 'env/decals/') {",
  '        foreach ($file in Get-ChildItem -Force -LiteralPath ($mapRoot+"/"+$part)) {',
  '            if ($file.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw "Linked map input" }',
  '            $key=$part+$file.Name',
  '            if ($file.PSIsContainer -and $key -cin @("env","env/decals")) { continue }',
  '            if ($file.PSIsContainer -or !$expected.ContainsKey($key)) { throw "Unexpected map entry $key" }',
  '            $hash=(Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash',
  '            if (("$($file.Length)/"+$hash) -ne $expected[$key]) { throw "Changed Neroxis input $key" }',
  '            $null=$expected.Remove($key)',
  '        }',
  '    }',
  '    if ($expected.Count) { throw "Incomplete Neroxis map" }',
  ]
}

const check = [
  "$generatedId='" + fieldName + "'",
  "$generatedScenario='" + scenario + "'",
  'function Confirm-GeneratedMap([string]$Folder) {',
  ...checkEntries(files),
  '}'
].join('\n')

// The first seven filter choices are the older capacities from two to eight.
// Higher capacities correspond only to the four additional generated fields.
const extended = sevenFields.slice(threeFields.length)

export function pickerCapacity(bytes) {
  const anchor = '<ComboBoxItem>8 seats</ComboBoxItem>'
  const extra = extended.map(f => '<ComboBoxItem>' + f.slots + ' seats</ComboBoxItem>').join('')
  return Buffer.from(once(bytes.toString('utf8'),anchor,anchor+'\n                                '+extra))
}

export function customCapacity(bytes) {
  const guard = [
    'function Test-FieldCapacity($Field) {',
    ...sevenFields.flatMap(f => [
      "    if ($Field.id -ceq '" + f.id + "') {",
      "        return ($Field.slots -eq " + f.slots + " -and $Field.scenarioFile -ceq '" + f.scenarioFile + "')",
      '    }',
    ]),
    '    return ($Field.slots -le 8)',
    '}',
  ].join('\n')
  let text = once(bytes.toString('utf8'),'$Field.slots -gt 8','!(Test-FieldCapacity $Field)')
  const anchor = 'function New-SkirmishData('
  text = once(text,anchor,guard+'\n\n'+anchor)
  return Buffer.from(text)
}

function extendedPicker(text) {
  // Confirm-GeneratedScenarios has already checked these exact IDs, paths and slot counts.
  const capacities = [0,2,3,4,5,6,7,8,...extended.map(f => f.slots)]
  text = once(text,'$field.slots -gt 8','($field.slots -gt 8 -and $field.id -cnotin $generatedNames)')
  text = once(text,'$limit=$View.Seats.SelectedIndex',
    '$limit=@(' + capacities.join(',') + ')[[Math]::Max(0,$View.Seats.SelectedIndex)]')
  return once(text,'$_.slots -eq $limit+1','$_.slots -eq $limit')
}

// Keep the measured one-map launchers byte-for-byte reproducible.
export function libraryLauncher(bytes, role, fields) {
  assert(['Play.ps1','Maps.ps1'].includes(role))
  assert([2,3,7].includes(fields.length))
  assert.deepEqual(fields,sevenFields.slice(0,fields.length),'Unexpected generated field order or bindings')
  const lines = [
    "$generatedNames=@(" + fields.map(f => "'" + f.id + "'").join(',') + ')',
    'function Confirm-GeneratedMap([string]$Folder) {',
    ...fields.flatMap(({id}) => [
      "    $generatedId='" + id + "'",
      ...checkEntries(fieldRecipe(id).files),
    ]),
    '}',
    'function Confirm-GeneratedScenarios($Package) {',
    '    if ($Package.scenarios.Count -ne ' + (61 + fields.length) + ') { throw "Unexpected scenario count" }',
    ...fields.flatMap(({id,scenarioFile,title,slots}, i) => [
      '    $entry=$Package.scenarios[' + (61 + i) + ']',
      "    if ($entry.id -cne '" + id + "' -or $entry.slots -ne " + slots + " -or",
      "        $entry.title -cne '" + title + "' -or $entry.scenarioFile -cne '" + scenarioFile + "') {",
      '        throw "Invalid Neroxis scenario"',
      '    }',
    ]),
    '}',
  ]
  let text = once(bytes.toString('utf8'),check,lines.join('\n'))
  if (role === 'Play.ps1') {
    const anchor = "if ($manifest.format -ne 1"
    text = once(text,anchor,'Confirm-GeneratedScenarios $manifest\n'+anchor)
    text = once(text,'$Map -cne $generatedId','$Map -cnotin $generatedNames')
    text = once(text,
      "if ($Map -ceq $generatedId) {\n        if ($scenario -cne $generatedScenario) { throw 'Invalid Neroxis path.' }\n    } elseif ($scenario -cnotmatch",
      'if ($Map -cnotin $generatedNames -and $scenario -cnotmatch')
  } else {
    if (fields.length === sevenFields.length) text = extendedPicker(text)
    const anchor = '    $index=Read-GameCatalog'
    text = once(text,anchor,'    Confirm-GeneratedScenarios $manifest\n'+anchor)
    text = once(text,'($field.id -ceq $generatedId -and $item.scenarioFile -cne $generatedScenario) -or\n            ','')
    text = text.replaceAll('$field.id -cne $generatedId','$field.id -cnotin $generatedNames')
    text = once(text,'$Field.id -ceq $generatedId','$Field.id -cin $generatedNames')
    text = once(text,'+$generatedId+"/"+$generatedId+','+$Field.id+"/"+$Field.id+')
  }
  assert(!text.includes('$generatedScenario'))
  return Buffer.from(text)
}

export function playWithField(bytes) {
  const start = '$manifest = [IO.File]::ReadAllText'
  let text = once(bytes.toString('utf8'), start, check + '\nConfirm-GeneratedMap $root\n' + start)
  text = once(text, "$Map -cnotmatch '^[a-z][a-z0-9_]*$'",
    "($Map -cne $generatedId -and $Map -cnotmatch '^[a-z][a-z0-9_]*$')")
  text = once(text, '    if ($scenario -cnotmatch',
    "    if ($Map -ceq $generatedId) {\n        if ($scenario -cne $generatedScenario) { throw 'Invalid Neroxis path.' }\n    } elseif ($scenario -cnotmatch")
  return Buffer.from(text)
}

export function pickerWithField(bytes) {
  const start = 'function Read-FieldDirectory {'
  let text = once(bytes.toString('utf8'), start, check + '\n' + start + '\n    Confirm-GeneratedMap $script:MapRoot')
  text = once(text, "$field.id -cnotmatch '^[a-z][a-z0-9_]*\\z'",
    "($field.id -cne $generatedId -and $field.id -cnotmatch '^[a-z][a-z0-9_]*\\z')")
  const atlas = "$item.scenarioFile -cnotmatch ('^/maps/'+$field.id+'\\.v(?!0000)[0-9]{4}/'+$field.id+'_scenario\\.lua\\z')"
  text = once(text, atlas, '($field.id -ceq $generatedId -and $item.scenarioFile -cne $generatedScenario) -or\n' +
    '            ($field.id -cne $generatedId -and ' + atlas + ')')
  const preview = 'function Get-FieldPreview($Field) {'
  text = once(text, preview, [preview,
    '    if ($Field.id -ceq $generatedId) {',
    '        $file=Join-Path $script:MapRoot ("content/maps/"+$generatedId+"/"+$generatedId+"_preview.png")',
    '        $stream=[IO.File]::OpenRead($file)',
    '        try {',
    '            $decoder=[Windows.Media.Imaging.PngBitmapDecoder]::new($stream,',
    '                [Windows.Media.Imaging.BitmapCreateOptions]::PreservePixelFormat,',
    '                [Windows.Media.Imaging.BitmapCacheOption]::OnLoad)',
    '            $image=$decoder.Frames[0]',
    '            if ($image.PixelWidth -ne 256 -or $image.PixelHeight -ne 256) { throw "Invalid map preview" }',
    '            $image.Freeze()',
    '            return $image',
    '        } finally { $stream.Dispose() }',
    '    }'
  ].join('\n'))
  return Buffer.from(text)
}
