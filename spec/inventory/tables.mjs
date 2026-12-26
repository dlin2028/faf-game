export function requireFact(ok, reason) {
  if (!ok) throw new Error(reason)
}

export function tables(read) {
  return (source, fields, count) => {
    const lines = read(source).replaceAll('\r\n', '\n').replace(/\n$/, '').split('\n')
    const keys = fields.split(' ')
    requireFact(lines.shift() === keys.join('\t'), `${source} header`)
    if (count !== undefined) requireFact(lines.length === count, `${source} expected ${count} rows`)
    return lines.map((line, i) => {
      const cells = line.split('\t')
      const at = `${source}#L${i + 2}`
      requireFact(cells.length === keys.length && !/[\r\0]/.test(line), `${at} malformed row`)
      const row = { at }
      keys.forEach((key, j) => { row[key] = cells[j] })
      return row
    })
  }
}

export function uint(value, at, min = 0, max = 0xffffffff) {
  requireFact(/^(0|[1-9]\d*)$/.test(value) && +value >= min && +value <= max, `${at} invalid integer`)
  return +value
}

export function checkedPath(path, at) {
  const parts = path.split('/')
  const valid = part => /^[a-z0-9_-][a-z0-9_. -]*[a-z0-9_-]$/.test(part) || /^[a-z0-9_-]$/.test(part)
  const reserved = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/
  requireFact(parts.shift() === '' && parts.length >= 2 && parts.every(p => valid(p) && !reserved.test(p)),
    `${at} invalid virtual path`)
  return path
}

export function unique(map, key, value, at) {
  requireFact(!map.has(key), `${at} duplicate ${key}`)
  map.set(key, value)
}

export function sameSet(values, expected, at) {
  const actual = new Set(values)
  requireFact(actual.size === values.length && actual.size === expected.size && [...expected].every(v => actual.has(v)),
    `${at} inconsistent evidence`)
}

export const byPath = (a, b) => a.vpath < b.vpath ? -1 : Number(a.vpath > b.vpath)
export const byIndex = (a, b) => a.index - b.index
