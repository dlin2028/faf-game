const concat = (...pieces) => Buffer.concat(pieces)
const z = value => Buffer.from(value + '\0')
const int = value => {
  const b = Buffer.alloc(4)
  b.writeInt32LE(value)
  return b
}
const float = value => {
  const b = Buffer.alloc(4)
  b.writeFloatLE(value)
  return b
}
function scr(value) {
  if (typeof value === 'number') return concat(Buffer.of(0), float(value))
  if (typeof value === 'string') return concat(Buffer.of(1), z(value))
  if (typeof value === 'boolean') return Buffer.of(3, +value)
  const pairs = value instanceof Map ? [...value] : Object.entries(value)
  return concat(Buffer.of(4), ...pairs.flatMap(([key, v]) => [scr(key), scr(v)]), Buffer.of(5))
}
function blob(table) {
  const body = scr(table)
  return concat(int(body.length), body)
}
function frame(op, ...parts) {
  const body = concat(...parts)
  const prefix = Buffer.of(op, 0, 0)
  prefix.writeUInt16LE(body.length + 3, 1)
  return concat(prefix, body)
}
const callback = (name, args, ids = []) => frame(22, z(name), scr(args), int(ids.length), ...ids.map(int))

export { concat, z, int, float, scr, frame, blob, callback }
