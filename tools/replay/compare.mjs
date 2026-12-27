import { isDeepStrictEqual as equal } from 'node:util'
import { scrKeys } from './binary.mjs'

export function compareHeaders({ hex, offsets, ...a }, { hex: otherHex, offsets: otherOffsets, ...b }, check, context) {
  check(equal(a, b), `Decoded ${context} headers differ`)
  let reorderedTables = 0
  function compareKeys(x, y) {
    if (!x || typeof x !== 'object') return
    if (Object.getPrototypeOf(x) === null) {
      const keys = scrKeys(x)
      const other = scrKeys(y)
      if (!equal(keys, other)) {
        const byText = new Map(other.map(k => [String(k), k]))
        check(keys.every(k => Object.is(k, byText.get(String(k)))), 'SCR key types differ')
        reorderedTables++
      }
    }
    for (const key of Object.keys(x)) compareKeys(x[key], y[key])
  }
  compareKeys(a, b)
  check(equal(offsets, otherOffsets) && (hex === otherHex || reorderedTables > 0),
    'Unexplained header layout difference')
  return reorderedTables
}
