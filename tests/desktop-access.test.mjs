import assert from 'node:assert/strict'
import test from 'node:test'
import { catalog } from '../spec/reproduction/desktop.mjs'
import { duelManifest } from '../spec/reproduction/duel.mjs'
import { auditDesktopAccess } from '../tools/access.mjs'

const base = catalog()
const duel = duelManifest(base)
const root = 'C:\\Private installations\\Spec Play'
const replay = 'D:\\Trial\\match.scfareplay'
const scene = '/maps/relay_plain.v0001/relay_plain'
const args = { root, replay, map: scene + '.scmap', manifest: base }
const data = [
  'init.lua', 'bin/scfa-lua.nx2/manifest.txt', 'bin/scfa/lua/siminit.lua',
  'bin/scfa/modules/lua/ui/uiscale.lua', 'content/props/defaultwreckage/defaultwreckage_prop.bp',
  'content/units/uel0001/uel0001_lod0.scm',
  ...['.scmap', '_save.lua', '_script.lua'].map(s => 'content' + scene + s),
  ...['effects','env','loc','lua','meshes','projectiles','units'].map(p => 'packages/' + p + '.nx2/a/b.txt'),
]
const probe = 'bin/scfa-lua.nx2/files/73f1e6bd3283/lua/ui/controls/specialgrid.lua'
const lines = [
  'map ' + replay,
  'list /units/ *.scm recursive',
  'listed /units/uel0001/uel0001_lod0.scm',
  ...data.map(entry => 'read ' + root + '/' + entry),
  'stat ' + root + '/' + probe,
]
const run = (rows, options = args) => auditDesktopAccess(rows.join('\r\n') + '\r\n', options)

test('both pinned desktop editions use the installed Lua and only probe archive entries', () => {
  const a = run(lines)
  const b = run(lines.map(l => l.startsWith('list') ? l : l.replaceAll('/', '\\')), { ...args, manifest: duel })
  assert.deepEqual(a, b)
  assert.equal(a.models, 1)
  assert.equal(a.content, 5)
  assert.equal(a.probes, 1)
  assert.equal(a.scripts, 2)
  assert.equal(a.packages.length, 7)
})

for (const addition of [
  'read C:\\Private installations\\Spec Play 2/init.lua',
  'read C:\\Elsewhere\\other.lua', 'read D:\\Trial\\other.scfareplay',
  'read ' + root + '/' + probe, 'open ' + root + '/' + probe, 'map ' + root + '/' + probe,
  'stat ' + root + '/' + probe.replace('73f1', '3x22'),
  'read ' + root + '/packages/other.nx2/a', 'read ' + root + '/packages/lua.nx2/../unlisted',
  'map ' + root + '/bin/main_x64.exe', 'read ' + root + '/content/new.lua',
  'read ' + root + '/bin/scfa/lua/extra.lua', 'write ' + root + '/init.lua',
  'stat ' + root + '/content/CON.txt', 'listed /units/../user.lua',
]) test('reject unexpected desktop access ' + addition, () => assert.throws(() => run([...lines, addition])))

test('an incomplete control or unverified manifest cannot certify access', () => {
  for (const row of lines.filter(l => !/^(list|stat)|uiscale|siminit/.test(l))) {
    assert.throws(() => run(lines.filter(x => x !== row)), row)
  }
  assert.throws(() => run(lines.filter(l => !l.includes('bin/scfa/'))))
  assert.throws(() => run(lines, { ...args, replay: root + '/match.scfareplay' }))
  for (const original of [base, duel]) {
    const manifest = structuredClone(original)
    manifest.files.find(f => f.path.endsWith('/main_x64.exe')).bytes++
    assert.throws(() => run(lines, { ...args, manifest }))
  }
})
