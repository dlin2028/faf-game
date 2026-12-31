import { isUtf8 } from 'node:buffer'
import { createHash } from 'node:crypto'
import { constants, inflateSync, zstdDecompressSync } from 'node:zlib'

const MiB = 1024 * 1024
const maxLine = MiB
const maxBytes = 512 * MiB
export const maxFile = maxLine + 1 + maxBytes
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')
const keys = Symbol('SCR keys in wire order')
export const scrKeys = table => table[keys].slice()

export class ReplayError extends Error {
  constructor(code, offset, message, space = 'raw') {
    super(`${space} byte ${offset} (${code}) ${message}`)
    this.name = 'ReplayError'
    this.code = code
    this.offset = offset
    this.space = space
  }
}

export function fail(code, offset, message) {
  throw new ReplayError(code, offset, message)
}

function outer(code, offset, message) {
  throw new ReplayError(code, offset, message, 'container')
}

function readMetadata(line) {
  if (!isUtf8(line)) outer('UTF8', 0, 'invalid JSON encoding')
  const text = line.toString()
  let metadata
  try {
    metadata = JSON.parse(text)
  } catch (err) {
    const index = Number(/position (\d+)/.exec(err.message)?.[1] ?? 0)
    outer('JSON', Buffer.byteLength(text.slice(0, index)), 'invalid JSON header')
  }

  // JSON.parse silently overwrites earlier keys. Check the validated tokens in wire order.
  const stack = []
  const tokens = /[{}[\]]|"(?:[^"\\]|\\.)*"(?:\s*:)?|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g
  for (const { 0: token, index } of text.matchAll(tokens)) {
    if (token === '{' || token === '[') {
      if (stack.length === 256) outer('DEPTH', Buffer.byteLength(text.slice(0, index)), 'JSON nesting exceeds 256')
      stack.push(new Set())
    } else if (token === '}' || token === ']') {
      stack.pop()
    } else if (token.endsWith(':')) {
      const key = JSON.parse(token.slice(0, -1))
      const keys = stack.at(-1)
      if (keys.has(key)) outer('DUPLICATE', Buffer.byteLength(text.slice(0, index)), 'duplicate JSON key')
      keys.add(key)
    } else if (token[0] !== '"' && !Number.isFinite(Number(token))) {
      outer('NUMBER', Buffer.byteLength(text.slice(0, index)), 'nonfinite JSON number')
    }
  }
  return metadata
}

const alphabet = Buffer.from('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/')
const values = new Int16Array(256).fill(-1)
alphabet.forEach((c, i) => { values[c] = i })

function legacyBody(body, offset) {
  // Node's base64 decoder accepts garbage and alternative alphabets. This format permits CR/LF only.
  const bytes = Buffer.allocUnsafe(Math.floor(body.length * 3 / 4))
  let used = 0
  let bits = 0
  let value = 0
  let padding = 0
  for (let i = 0; i < body.length; i++) {
    const c = body[i]
    if (c === 13 || c === 10) continue
    if (c === 61 && ++padding <= 2) continue
    if (padding || values[c] === -1) outer('BASE64', offset + i, 'invalid base64 byte')
    value = (value << 6) | values[c]
    bits += 6
    if (bits >= 8) {
      bits -= 8
      bytes[used++] = value >>> bits
    }
  }
  if (bits === 6 || (padding && padding * 2 !== bits) || (value & ((1 << bits) - 1))) {
    outer('BASE64', offset + body.length - 1, 'invalid base64 padding or unused bits')
  }
  if (used < 5) outer('LENGTH', offset, 'missing legacy length or stream')
  const expected = bytes.readUInt32BE()
  if (expected === 0 || expected > maxBytes) outer('LENGTH', offset, 'invalid declared length')
  return { compressed: bytes.subarray(4, used), expected }
}

export function unwrap(bytes) {
  if (bytes[0] !== 0x7b) {
    if (bytes.length > maxBytes) fail('LIMIT', maxBytes, 'raw stream exceeds 512 MiB')
    return { raw: bytes, container: { encoding: 'raw', metadata: null, bodyOffset: 0 } }
  }
  const lf = bytes.subarray(0, maxLine + 1).indexOf(10)
  if (lf < 0) outer('LINE', Math.min(bytes.length, maxLine), 'missing LF within the JSON limit')
  const bodyOffset = lf + 1
  const body = bytes.subarray(bodyOffset)
  if (!body.length || body.length > maxBytes) outer('LENGTH', bodyOffset, 'empty or oversized body')
  const metadata = readMetadata(bytes.subarray(0, lf))
  const declared = metadata.compression === null ? 'zlib' : metadata.compression
  if (![undefined, 'zstd', 'zlib'].includes(declared)) outer('ENCODING', 0, 'unsupported compression')
  const zstd = body.length >= 4 && body.readUInt32LE() === 0xfd2fb528
  if (declared !== undefined && zstd !== (declared === 'zstd')) outer('ENCODING', bodyOffset, 'compression conflicts with header')
  const { compressed, expected } = zstd ? { compressed: body } : legacyBody(body, bodyOffset)
  let result
  try {
    result = zstd
      ? zstdDecompressSync(compressed, {
          info: true, maxOutputLength: maxBytes, params: { [constants.ZSTD_d_windowLogMax]: 29 },
        })
      : inflateSync(compressed, { info: true, maxOutputLength: expected })
  } catch {
    outer('DECOMPRESS', bodyOffset, 'invalid, incomplete or oversized compressed stream')
  }
  const { buffer: raw, engine } = result
  if (engine.bytesWritten !== compressed.length) {
    outer('TRAILING', zstd ? bodyOffset + engine.bytesWritten : bodyOffset, 'unconsumed compressed bytes')
  }
  if (expected !== undefined && raw.length !== expected) outer('LENGTH', bodyOffset, 'legacy length mismatch')
  return { raw, container: { encoding: zstd ? 'zstd' : 'zlib', metadata, bodyOffset } }
}

export class Reader {
  constructor(bytes, start = 0, end = bytes.length, budget = { items: 1_000_000, text: 32 * MiB }) {
    this.bytes = bytes
    this.pos = start
    this.end = end
    this.budget = budget
  }

  take(n) {
    const pos = this.pos
    if (n > this.end - pos) fail('TRUNCATED', this.end, `field at ${pos} needs ${n} bytes`)
    this.pos += n
    return pos
  }

  view(n) {
    const start = this.take(n)
    return new Reader(this.bytes, start, this.pos, this.budget)
  }

  finish() {
    if (this.pos !== this.end) fail('TRAILING', this.pos, 'unexpected payload bytes')
  }

  literal(text) {
    for (const byte of Buffer.from(text)) {
      if (this.u8() !== byte) fail('SIGNATURE', this.pos - 1, 'unexpected signature byte')
    }
  }

  u8() { return this.bytes[this.take(1)] }
  i16() { return this.bytes.readInt16LE(this.take(2)) }
  u16() { return this.bytes.readUInt16LE(this.take(2)) }
  i32() { return this.bytes.readInt32LE(this.take(4)) }
  u32() { return this.bytes.readUInt32LE(this.take(4)) }

  flag() {
    const value = this.u8()
    if (value > 1) fail('FLAG', this.pos - 1, 'expected 0 or 1')
    return value
  }

  float() {
    const value = this.bytes.readFloatLE(this.take(4))
    if (!Number.isFinite(value)) fail('NUMBER', this.pos - 4, 'nonfinite float')
    return value
  }

  z() {
    const src = this.bytes.subarray(this.pos, Math.min(this.end, this.pos + 65536))
    const size = src.indexOf(0)
    if (size < 0) fail('STRING', this.pos, 'missing terminator or oversized string')
    this.budget.text -= size
    if (this.budget.text < 0) fail('LIMIT', this.pos, 'decoded text exceeds 32 MiB')
    if (!isUtf8(src.subarray(0, size))) fail('UTF8', this.pos, 'unsupported string encoding')
    this.pos += size + 1
    return src.toString('utf8', 0, size)
  }

  reserve(items) {
    this.budget.items -= items
    if (this.budget.items < 0) fail('LIMIT', this.pos, 'decoded item limit exceeded')
  }

  scr(depth = 0) {
    this.reserve(1)
    const tag = this.u8()
    switch (tag) {
      case 0: return this.float()
      case 1: return this.z()
      case 2: return null
      case 3: return Boolean(this.flag())
      case 4: {
        if (depth === 256) fail('DEPTH', this.pos - 1, 'SCR nesting exceeds 256')
        const table = Object.create(null)
        Object.defineProperty(table, keys, { value: [] })
        while (this.pos < this.end && this.bytes[this.pos] !== 5) {
          const at = this.pos
          const key = this.scr(depth + 1)
          if (typeof key !== 'string' && !Number.isSafeInteger(key)) fail('KEY', at, 'invalid SCR key')
          if (Object.hasOwn(table, key)) fail('DUPLICATE', at, 'duplicate or ambiguous SCR key')
          const value = this.scr(depth + 1)
          if (value === null) fail('NIL', this.pos - 1, 'nil in SCR table')
          table[keys].push(key)
          table[key] = value
        }
        this.take(1)
        return table
      }
      default: fail('TAG', this.pos - 1, `unknown SCR tag ${tag}`)
    }
  }

  blob(allowEmpty = false) {
    const length = this.i32()
    if (length < 0 || length > 16 * MiB) fail('LENGTH', this.pos - 4, 'invalid SCR blob length')
    if (allowEmpty && !length) return null
    const src = this.view(length)
    const value = src.scr()
    src.finish()
    return value
  }
}
