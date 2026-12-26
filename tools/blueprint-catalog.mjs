import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { strict as assert } from 'node:assert'

const [engine, output, mode] = process.argv.slice(2)
assert(engine && output && ['--write', '--check'].includes(mode),
  'Usage: node blueprint-catalog.mjs <scfa-re> <catalog-directory> --check|--write')

const base = 'resource/blueprints/'
const descriptors = [
  base + 'RBlueprint.cpp',
  'entity/REntityBlueprintTypeInfo.cpp',
  'sim/SFootprintTypeInfo.cpp',
  'path/SNamedFootprintTypeInfo.cpp',
  'sim/SRuleFootprintsBlueprintTypeInfo.cpp',
  ...[
    'RUnitBlueprint', 'RUnitBlueprintNested', 'RUnitBlueprintDefenseShield',
    'RPropBlueprint', 'RPropBlueprintDefense', 'RPropBlueprintDisplay', 'RPropBlueprintEconomy',
    'RProjectileBlueprint', 'RProjectileBlueprintNested',
    'RMeshBlueprint', 'RMeshBlueprintLOD', 'REffectBlueprint', 'RBeamBlueprint',
    'REmitterBlueprint', 'REmitterCurve', 'RTrailBlueprint'
  ].map(name => base + name + 'TypeInfo.cpp')
]
const fields = []
const options = []
const read = file => readFileSync(join(engine, 'src', 'moho', file), 'utf8').replaceAll('\r\n', '\n')
const line = (source, match) => source.slice(0, match.index).split('\n').length
const helpers = {
  MovementType: 'moho::ERuleBPUnitMovementType',
  VectorFloat: 'fa::vector<float>',
  SMinMaxUInt: 'moho::SMinMax<std::uint32_t>'
}

for (const file of descriptors) {
  const source = read(file).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, m => m.replace(/[^\n]/g, ' '))
  const calls = [...source.matchAll(/\bAddField(?:<([^()]+?)>\(\s*|(MovementType|VectorFloat|SMinMaxUInt)\(typeInfo,\s*)"(\w+)",\s*offsetof\((?:moho::)?(\w+),\s*(\w+)\)/g)]
  assert(calls.length, file)
  assert.equal(calls.length, [...source.matchAll(/\boffsetof\(/g)].length, file + ' offsets')
  assert.equal(calls.length, [...source.matchAll(/\bAddField(?:<|(?:MovementType|VectorFloat|SMinMaxUInt)\(typeInfo,)/g)].length, file + ' registrations')
  for (const [i, call] of calls.entries()) {
    const [, direct, helper, field, owner, member] = call
    const tail = source.slice(call.index, calls[i + 1]?.index)
    const rename = tail.match(/(?:->mName = |SetLastFieldName\(typeInfo, )"(\w+)"/)
    const type = direct === 'CurveKeyVector' ? 'fa::vector<moho::REmitterCurveKey>' : direct ?? helpers[helper]
    assert(type && !type.includes('\n'))
    fields.push([owner, rename?.[1] ?? field, type, member, file, line(source, call),
      rename ? line(source, call) + line(tail, rename) - 1 : ''])
  }
}

for (const [file, owner, pattern] of [
  ['sim/SMinMaxTypeInfo.cpp', 'SMinMax<std::uint32_t>', /AddField<(unsigned int)>\("(\w+)", \d+\)/g],
  ['math/MathReflection.cpp', 'Vector4f', /AddField<(float)>\("(\w+)", offsetof\(Vector4f, \w\)\)/g]
]) {
  const source = read(file)
  const calls = [...source.matchAll(pattern)]
  assert.equal(calls.length, owner === 'Vector4f' ? 4 : 2, file)
  for (const call of calls) fields.push([owner, call[2], call[1], call[2].toLowerCase(), file, line(source, call), ''])
}

const enumsFile = base + 'RUnitBlueprintEnumTypeInfo.cpp'
const enums = read(enumsFile)
for (const match of enums.matchAll(/AddEnumEntry\(typeInfo, "(\w+)", (\w+)\);/g)) {
  const group = [...enums.slice(0, match.index).matchAll(/void (\w+)TypeInfo::AddEnums\(/g)].at(-1)
  options.push([group[1], match[1], Number(match[2]), enumsFile, line(enums, match), '', ''])
}
for (const [owner, file, header] of [
  ['ECollisionShape', 'collision/CColPrimitiveBaseTypeInfo.cpp', 'collision/ECollisionShape.h'],
  ['ELayer', 'entity/ELayerTypeInfo.cpp', 'entity/EntityAttributes.h']
]) {
  const source = read(file)
  const values = read(header)
  for (const match of source.matchAll(/AddEnum\(StripPrefix\("(\w+)"\), (?:static_cast<int>\()?(\w+)\)?\);/g)) {
    const assigned = values.match(new RegExp('\\b' + match[2] + '\\s*=\\s*(\\w+),'))
    if (!assigned) assert.equal(match[2], '127')
    options.push([owner, match[1], Number(assigned?.[1] ?? match[2]), file, line(source, match),
      assigned ? header : '', assigned ? line(values, assigned) : ''])
  }
}

function checkRows(rows) {
  const seen = new Map()
  for (const row of rows) {
    const id = row.slice(0, 2).join('.')
    if (seen.has(id)) {
      assert.equal(id, 'RUnitBlueprintWeapon.IgnoreIfDisabled')
      assert.deepEqual(row.slice(0, 4), seen.get(id).slice(0, 4))
    }
    seen.set(id, row)
  }
  assert.equal(rows.length - seen.size, rows === fields ? 1 : 0)
  for (const row of rows) assert(!/[\t\n]/.test(row.join('')))
}
checkRows(fields)
checkRows(options)
for (const row of options) assert(Number.isInteger(row[2]))
for (const [owner, key, type] of [
  ['RUnitBlueprint', 'Weapon', 'fa::vector<moho::RUnitBlueprintWeapon>'],
  ['RUnitBlueprintEconomy', 'BuildableCategory', 'fa::vector<fa::string>'],
  ['RUnitBlueprintPhysics', 'MotionType', 'moho::ERuleBPUnitMovementType'],
  ['REmitterBlueprint', 'Texture', 'fa::string']
]) {
  assert.equal(fields.find(row => row[0] === owner && row[1] === key)?.[2], type, key)
}
for (const row of fields) {
  const type = row[2].replace(/^fa::(?:vector|list)<(.*)>$/, '$1').replace(/^moho::/, '')
  if (!['fa::string', 'float', 'bool', 'int', 'unsigned int', 'std::int32_t', 'std::uint32_t', 'unsigned char', 'RResId'].includes(type)) {
    assert(fields.some(f => f[0] === type) || options.some(o => o[0] === type), type)
  }
}
function emit(name, columns, rows) {
  const path = join(output, name)
  const tsv = [columns, ...rows].map(row => row.join('\t') + '\n').join('')
  if (mode === '--write') {
    mkdirSync(output, { recursive: true })
    writeFileSync(path, tsv)
  } else {
    const existing = readFileSync(path, 'utf8').replaceAll('\r\n', '\n').split('\n')
    const expected = tsv.split('\n')
    for (let i = 0; i < Math.max(existing.length, expected.length); i++) {
      assert.equal(existing[i], expected[i], name + ' row ' + (i + 1))
    }
  }
  console.log(name, rows.length, 'rows in', new Set(rows.map(row => row[0])).size, 'types')
}
emit('blueprint-fields.tsv', ['owner', 'key', 'reflected_type', 'member', 'source', 'line', 'rename_line'], fields)
emit('blueprint-options.tsv', ['owner', 'token', 'value', 'source', 'line', 'value_source', 'value_line'], options)
