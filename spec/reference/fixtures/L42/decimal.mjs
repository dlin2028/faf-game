import assert from 'node:assert/strict'

const power = exponent => 10n ** BigInt(exponent)

export function decimal(numerator, denominator, precision) {
  assert(numerator > 0n && denominator > 0n)
  assert(Number.isSafeInteger(precision) && precision > 0)
  let exponent = String(numerator).length - String(denominator).length
  const smaller = exponent >= 0
    ? numerator < denominator * power(exponent)
    : numerator * power(-exponent) < denominator
  if (smaller) exponent--

  const scale = precision - exponent - 1
  const n = numerator * power(Math.max(0, scale))
  const d = denominator * power(Math.max(0, -scale))
  let rounded = n / d
  const remainder = (n % d) * 2n
  if (remainder > d || (remainder === d && rounded % 2n)) rounded++
  if (rounded === power(precision)) {
    rounded /= 10n
    exponent++
  }
  if (exponent < -4 || exponent >= precision) return null
  const digits = String(rounded)
  const point = exponent + 1
  const number = point <= 0
    ? '0.' + '0'.repeat(-point) + digits
    : digits.slice(0, point) + '.' + digits.slice(point)
  return number.replace(/0+$/, '').replace(/\.$/, '')
}

export function predict(value) {
  assert(Number.isFinite(value) && Object.is(value, Math.fround(value)))
  if (Number.isInteger(value)) return { kind: 'integer' }
  if (value < 0) return { kind: 'negative' }

  const buffer = Buffer.alloc(4)
  buffer.writeFloatBE(value)
  const bits = buffer.readUInt32BE()
  const high = bits >>> 23
  const mantissa = BigInt((bits & 0x7fffff) + (high ? 0x800000 : 0))
  const exponent = (high || 1) - 150
  const n = mantissa << BigInt(Math.max(0, exponent))
  const d = 1n << BigInt(Math.max(0, -exponent))
  const plain = decimal(n, d, 14)
  const fraction = decimal((n / d) * d * 10n + n % d, d * 10n, 15)
  if (plain === null || fraction === null) return { kind: 'exponential' }
  assert(plain.includes('.'))
  return { kind: 'fraction', plain, text: plain.replace('.', '.0'), fraction }
}
