import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { hash } from 'node:crypto'
import {
  existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync,
  rmSync, symlinkSync, writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { edition } from '../tools/replay/selection.mjs'

const installer = readFileSync(new URL('../Install-Play.ps1', import.meta.url), 'utf8')
const [, build, manifest] = installer.match(/Edition = '(sim-\d+)'\s+Manifest = '([a-f0-9]{64})'/)

test('the play profile pins a recognized player replay identity', () => {
  assert.deepEqual(edition(manifest), { build, launcher: 'Player' })
})

test('the player guide opens the newly verified profile from the same quoted directory', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8').replaceAll('\r\n', '\n')
  const section = readme.split('## Build from source\n')[1]
  const example = section.split('```powershell\n')[1].split('\n```')[0]
  const match = example.match(/^  \.\\Install-Play\.ps1 -Output '(\.\\out\\[^'\n]+)'$/m)
  assert(match, 'The play instructions must select the verified profile')
  assert(match[1].includes(' '))
  assert.deepEqual(example.split('\n'), [
    '& {',
    "  $ErrorActionPreference = 'Stop'",
    match[0],
    "  & '" + match[1] + "\\Maps.cmd'",
    '}',
  ])
})

// Only the disposable copy accepts this fixture. Exercise the real installer
// entry point and filesystem checks without building the multi-GB package.
const builder = `
param([string]$Output, [string]$Edition, [switch]$PlayerLauncher,
      [string]$EngineBin, [string]$FafData, [switch]$Verify)
$row = @{ output=$Output; edition=$Edition; player=[bool]$PlayerLauncher; verify=[bool]$Verify
          engine=$EngineBin; faf=$FafData } | ConvertTo-Json -Compress
Add-Content -LiteralPath $env:TEST_CALLS -Value $row -Encoding UTF8
if (!$Verify) {
    if ($env:TEST_FAULT -eq 'build') { throw 'Build failed' }
    $null = [IO.Directory]::CreateDirectory($Output)
    [IO.File]::WriteAllText((Join-Path $Output 'manifest.json'), 'fixture')
    [IO.File]::WriteAllText((Join-Path $Output 'Maps.cmd'), 'exit 99')
} elseif ($env:TEST_FAULT -eq 'verify') {
    throw 'Verification failed'
} elseif ($env:TEST_FAULT -eq 'manifest') {
    [IO.File]::WriteAllText((Join-Path $Output 'manifest.json'), 'changed')
} elseif ($env:TEST_FAULT -eq 'race') {
    $null = [IO.Directory]::CreateDirectory($env:TEST_TARGET)
    [IO.File]::WriteAllText((Join-Path $env:TEST_TARGET 'mine'), 'keep')
}
`

for (const shell of ['powershell.exe', 'pwsh.exe']) {
  test('install the play profile with ' + shell, {skip: process.platform !== 'win32'}, t => {
    const root = mkdtempSync(join(tmpdir(), 'faf play '))
    t.after(() => rmSync(root, {recursive: true, force: true}))
    const source = join(root, 'source tree')
    const script = join(source, 'Install-Play.ps1')
    const calls = join(root, 'calls.jsonl')
    const target = join(root, 'Local Play')
    mkdirSync(source)
    writeFileSync(script, installer.replace(manifest, hash('sha256', 'fixture')))
    writeFileSync(join(source, 'build.ps1'), builder)
    const run = (fault, ...args) => {
      writeFileSync(calls, '')
      const result = spawnSync(shell, ['-NoLogo', '-NoProfile', '-NonInteractive',
        '-ExecutionPolicy', 'Bypass', '-File', script, ...args], {
        cwd: root, windowsHide: true, encoding: 'utf8', timeout: 20000,
        env: {...process.env, TEST_CALLS: calls, TEST_FAULT: fault, TEST_TARGET: target},
      })
      assert.ifError(result.error)
      const rows = readFileSync(calls, 'utf8').trim().split(/\r?\n/).filter(Boolean).map(JSON.parse)
      if (fault) assert.notEqual(result.status, 0, args.join(' '))
      else assert.equal(result.status, 0, result.stderr)
      return rows
    }
    mkdirSync(join(root, 'empty'))
    mkdirSync(join(root, 'user folder'))
    writeFileSync(join(root, 'user folder', 'mine'), 'keep')
    symlinkSync(join(root, 'user folder'), join(root, 'link'), 'junction')
    for (const args of [[], ['   '], ['C:relative'], ['//server/share'], ['bad:name'],
      ['NUL'], ['trailing.'], ['empty'], ['user folder'], ['user folder/mine'],
      ['link/sub'], ['game/new'], ['faf/new'], ['scfa-re/new'], ['Local Play', '-Edition', build]]) {
      assert.deepEqual(run('invalid', ...args), [])
    }
    assert.equal(readFileSync(join(root, 'user folder', 'mine'), 'utf8'), 'keep')
    assert.deepEqual(readdirSync(join(root, 'empty')), [])
    for (const fault of ['build', 'verify', 'manifest', 'race']) {
      const rows = run(fault, '-Output', target)
      assert.equal(rows.length, fault === 'build' ? 1 : 2)
      if (fault !== 'race') assert.ok(!existsSync(target))
      for (const row of rows) assert.ok(!row.faf && !row.engine)
    }
    assert.equal(readFileSync(join(target, 'mine'), 'utf8'), 'keep')
    assert.deepEqual(readdirSync(target), ['mine'])
    const rows = run('', '-Output', 'New Play', '-EngineBin', 'Engine Bin', '-FafData', 'FAF Data')
    const output = rows[0].output
    assert.equal(dirname(output), root)
    assert.deepEqual(rows, [
      {output, edition: build, player: true, verify: false, engine: join(root, 'Engine Bin'), faf: join(root, 'FAF Data')},
      {output, edition: build, player: true, verify: true, engine: '', faf: ''},
    ])
    assert.ok(!existsSync(output))
    renameSync(join(root, 'New Play'), join(root, 'Moved Play'))
    assert.deepEqual(readdirSync(join(root, 'Moved Play')).sort(), ['Maps.cmd', 'manifest.json'])
    assert.equal(readFileSync(join(root, 'Moved Play', 'manifest.json'), 'utf8'), 'fixture')
  })
}
