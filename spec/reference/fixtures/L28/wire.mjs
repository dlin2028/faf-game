// Read-only checker for the bounded, projected synthetic examples in contract.md.
// No handler or encoder. "Test" exists solely for primitive framing examples.
const commands = new Set([
  'GameState','CreateLobby','HostGame','JoinGame','ConnectToPeer','EstablishedPeer',
  'DisconnectFromPeer','GameResult','GameEnded','Test'
])
const MiB = 1024 * 1024
const utf8 = new TextDecoder('utf-8', {fatal:true, ignoreBOM:true})

export function readProjection(chunks) {
  const iterator = chunks[Symbol.iterator]()
  let chunk = Buffer.alloc(0)
  let position = 0
  let consumed = 0
  function available() {
    while (position === chunk.length) {
      const next = iterator.next()
      if (next.done) return false
      chunk = next.value
      if (!Buffer.isBuffer(chunk)) throw Error('expected synthetic buffer')
      if (consumed + chunk.length > 32 * MiB) throw Error('pending budget')
      position = 0
    }
    return true
  }
  function take(length) {
    if (consumed + length > 8 * MiB) throw Error('frame budget')
    const bytes = Buffer.alloc(length)
    let n = 0
    while (n < length) {
      if (!available()) throw Error('truncated frame')
      const size = Math.min(length-n,chunk.length-position)
      chunk.copy(bytes,n,position,position+size)
      n += size
      position += size
      consumed += size
    }
    return bytes
  }
  function count(max) {
    const n = take(4).readUInt32LE()
    if (n > max) throw Error('field budget')
    return n
  }
  function text(bytes) {
    const result = utf8.decode(bytes)
    if (result.includes('\0')) throw Error('embedded zero')
    return result
  }
  const rows = []
  while (available()) {
    const command = text(take(count(64)))
    if (!commands.has(command)) throw Error('outside projection')
    const argc = count(16)
    const args = []
    let types = ''
    for (let i=0; i<argc; i++) {
      const tag = take(1)[0]
      if (tag > 2) throw Error('unsupported tag')
      types += 'ITD'[tag]
      if (tag === 0) args.push(take(4).readInt32LE())
      else {
        const field = take(count(4 * MiB))
        args.push(tag === 1 ? text(field) : field)
      }
    }
    rows.push([command,types,args])
    consumed = 0
  }
  return rows
}
