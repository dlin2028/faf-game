import assert from 'node:assert/strict'
import { fieldName, fieldRecipe } from './neroxis.mjs'

const { files } = fieldRecipe(fieldName)
const scenario = '/maps/' + fieldName + '/' + fieldName + '_scenario.lua'

function once(text, before, after) {
  assert.equal(text.split(before).length, 2, 'Unexpected Player template at ' + before)
  return text.replace(before, () => after)
}

// Embed the measurements in the launcher. The editable manifest alone
// cannot establish that a generated field still has the agreed contents.
const check = [
  "$generatedId='" + fieldName + "'",
  "$generatedScenario='" + scenario + "'",
  'function Confirm-GeneratedMap([string]$Folder) {',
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
  '}'
].join('\n')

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
