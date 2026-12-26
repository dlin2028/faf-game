import { posix } from 'node:path'
import { requireFact as check } from './tables.mjs'

function registration(text) {
  const token = /\s+|--\[\[[\s\S]*?\]\]|--(?!\[=*\[)[^\r\n]*|#[^\r\n]*|"([^"\\\r\n]|\\["'\\])*"|'([^'\\\r\n]|\\["'\\])*'|[A-Za-z_]\w*|-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?|./gs
  const tokens = (text.match(token) ?? []).filter(t => !/^(?:\s|--|#)/.test(t))
  let i = 0
  function accept(expected) {
    if (tokens[i] !== expected) return false
    i++
    return true
  }
  function need(expected) {
    check(accept(expected), `expected ${expected} at prop token ${i + 1}`)
  }
  function literal() {
    const value = tokens[i++]
    if (value === 'true' || value === 'false') return value === 'true'
    if (value?.length >= 2 && /^['"]/.test(value)) return value.slice(1, -1).replace(/\\(.)/g, '$1')
    check(Number.isFinite(Number(value)), `unsupported prop literal at token ${i}`)
    return Number(value)
  }
  function table() {
    const data = Object.create(null)
    let next = 1
    need('{')
    while (!accept('}')) {
      let key
      if (accept('[')) {
        key = literal()
        check(typeof key === 'string' ? !/^\d+$/.test(key) : Number.isInteger(key), 'unsupported prop key')
        need(']')
        need('=')
      } else if (tokens[i + 1] === '=' && /^[A-Za-z_]\w*$/.test(tokens[i])) {
        key = tokens[i++]
        need('=')
      } else {
        key = next++
      }
      check(!Object.hasOwn(data, key), 'duplicate prop key')
      data[key] = tokens[i] === '{' ? table() : literal()
      if (!accept(',') && !accept(';')) {
        need('}')
        break
      }
    }
    return data
  }
  accept('return')
  need('PropBlueprint')
  const parens = accept('(')
  const prop = table()
  if (parens) need(')')
  accept(';')
  check(i === tokens.length, 'expected one PropBlueprint call')
  return prop
}

function numberIs(value, expected, field) {
  check(typeof value === 'number' && Math.fround(value) === Math.fround(expected), `expected ${field} = ${expected}`)
}

function optionalNumbers(record, expected) {
  if (record === undefined) return
  check(typeof record === 'object', 'expected a nested prop table')
  for (const [key, value] of Object.entries(expected)) {
    if (Object.hasOwn(record, key)) numberIs(record[key], value, key)
  }
}

export function checkProp(entry, bytes) {
  const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
  check(!text.startsWith('\ufeff') && !text.includes('\0'), 'expected unmarked UTF-8 prop text')
  const p = registration(text)
  check(typeof p.Categories === 'object' && Object.keys(p.Categories).length === entry.authored.length &&
    entry.authored.every((name, i) => p.Categories[i + 1] === name), 'authored Categories')
  check(p.ScriptModule === '/lua/wreckage.lua', 'wreckage ScriptModule')
  check(p.ScriptClass === 'Wreckage', 'wreckage ScriptClass')
  for (const key of ['BlueprintId', 'Source']) {
    if (key in p) check(p[key] === entry.vpath, `wreckage ${key}`)
  }
  numberIs(p.SizeX, 0.3, 'SizeX')
  numberIs(p.SizeY, 0.1, 'SizeY')
  numberIs(p.SizeZ, 0.5, 'SizeZ')
  numberIs(p.Defense?.Health, 50, 'Health')
  numberIs(p.Defense?.MaxHealth, 50, 'MaxHealth')
  numberIs(p.Economy?.ReclaimMassMax, 1, 'ReclaimMassMax')
  optionalNumbers(p.Economy, { ReclaimEnergyMax: 0 })
  optionalNumbers(p.Display, { UniformScale: 1 })
  if (p.Display?.MeshBlueprint !== undefined) {
    const link = p.Display.MeshBlueprint
    check(typeof link === 'string' &&
      posix.resolve(posix.dirname(entry.vpath), link.replaceAll('\\', '/').toLowerCase()) ===
        '/props/defaultwreckage/defaultwreckage_mesh', 'wreckage MeshBlueprint')
  }
  if ('CollisionShape' in p) check(['COLSHAPE_Box', 'Box', '1', 1].includes(p.CollisionShape), 'CollisionShape')
  if ('LifeBarRender' in p) check(p.LifeBarRender === false, 'LifeBarRender must be false')
  optionalNumbers(p, {
    CollisionOffsetX: 0, CollisionOffsetY: 0, CollisionOffsetZ: 0, AverageDensity: 0.49,
    DesiredShooterCap: 3, SelectionSizeX: 1, SelectionSizeY: 1, SelectionSizeZ: 1,
    SelectionCenterOffsetX: 0, SelectionCenterOffsetY: 0, SelectionCenterOffsetZ: 0,
    SelectionYOffset: 0.5, LifeBarOffset: 0, LifeBarSize: 1, LifeBarHeight: 0.1,
  })
  for (const footprint of [p.Footprint, p.AltFootprint]) {
    optionalNumbers(footprint, {
      SizeX: 1, SizeZ: 1, OccupancyCaps: 0, Flags: 0, MaxSlope: 0, MinWaterDepth: 0, MaxWaterDepth: 0,
    })
  }
}
