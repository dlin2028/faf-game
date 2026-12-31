import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { sha256 } from '../tools/files.mjs'
import { checkParameters, fieldName, fieldRecipe, verifyField } from '../tools/neroxis.mjs'

const { mapName, parameters, files } = fieldRecipe(fieldName)
const raw = JSON.stringify({ parameters, mapName }).replace('"452609573432825669"', '452609573432825669')

test('T525 preserves all bits of the signed seed in ordinary command output', () => {
  assert.equal(mapName, 'neroxis_map_generator_1.23.0_azd74asom6luk_aqfqeaqjcucqagkz')
  assert.equal(checkParameters(raw).parameters.seed, '452609573432825669')
  assert.notEqual(String(JSON.parse(raw).parameters.seed), parameters.seed)
  for (const bad of [JSON.stringify(JSON.parse(raw)), JSON.stringify({ parameters, mapName }),
    raw.replace('825669', '825668'), raw.replace('825669', '825669.0'),
    raw.replace('"seed"', '"seed":1,"seed"'), raw.replace('POINT4', 'POINT2'),
    raw.replace('SYRTIS', 'OTHER'), raw.replace('704', '1024'), raw + ' trailing']) {
    assert.throws(() => checkParameters(bad))
  }
})

test('T525 admits only the complete generated identity and the seven bound paths', () => {
  for (const bad of [mapName.toUpperCase(), mapName + '.v0001', '../' + mapName,
    mapName.replace('1.23.0', '1.22.2'), mapName.replace('azd', 'bzd'), '', null]) {
    assert.throws(() => fieldRecipe(bad), /Unsupported Neroxis/)
  }
  assert.equal(files.length, 7)
  assert.equal(files.reduce((total, r) => total + r.bytes, 0), 15510067)
  assert.equal(sha256(JSON.stringify(files)), '07ce0cb357b393412b55de033cba0e0a12c71ddee19ff2008bb78f1e79cf14e2')
  assert.deepEqual(files.map(r => r.path), ['env/decals/map_normal.dds', 'env/decals/map_shadows.dds',
    ...['.scmap','_preview.png','_save.lua','_scenario.lua','_script.lua'].map(s => mapName + s)])
  const other = fieldRecipe(mapName)
  other.files.pop()
  assert.equal(fieldRecipe(mapName).files.length, 7)
})

test('T525 rejects missing companions, unexpected files and incorrect contents of the expected length', t => {
  const root = mkdtempSync(join(tmpdir(), 'faf-map-check-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const folder = join(root, fieldName)
  for (const row of files.slice(0, -1)) {
    const path = join(folder, row.path)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, Buffer.alloc(row === files[0] ? row.bytes : 1))
  }
  assert.throws(() => verifyField(folder, fieldName), /inventory/)
  writeFileSync(join(folder, files.at(-1).path), 'x')
  assert.throws(() => verifyField(folder, fieldName), /Unexpected contents/)
  writeFileSync(join(folder, 'extra.lua'), 'x')
  assert.throws(() => verifyField(folder, fieldName), /inventory/)
})
