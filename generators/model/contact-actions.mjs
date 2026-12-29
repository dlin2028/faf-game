import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { hasContactActions } from '../../spec/inventory/edition.mjs'

function table(name) {
  const file = new URL('../../spec/v2/attachments/'+name+'.tsv',import.meta.url)
  const [header,...rows] = readFileSync(file,'utf8').trimEnd().split(/\r?\n/)
  const columns = header.split('\t')
  return rows.map(row => {
    const values = row.split('\t')
    if (values.length !== columns.length) throw Error('Invalid '+name+' row')
    return Object.fromEntries(columns.map((key,i)=>[key,values[i]]))
  })
}

function value(word) {
  if (!/^[0-9a-f]{8}$/.test(word)) throw Error('Invalid binary32 word')
  const n = Buffer.from(word,'hex').readFloatBE()
  if (!Number.isFinite(n)) throw Error('Invalid contact value')
  return n
}

const details = {
  ual0201:[0,5], ual0101:[0,3], xsa0107:[0,1,15], urs0203:[0,3],
  ual0105:11, uel0105:13, url0105:10, url0208:11, url0309:12, urs0103:16,
  uab1202:11, uab3201:7, urb3101:12,
}

function layouts() {
  const assigned = Object.groupBy(table('assigned'), r=>r.id)
  const controls = Object.groupBy(table('controls'), r=>r.key)
  if (Object.keys(assigned).length !== Object.keys(details).length) throw Error('Unexpected contact model')
  return new Map(Object.entries(details).map(([id,plan])=>{
    const slots = Array.isArray(plan) ? plan : Array.from({length:plan},(_,i)=>i)
    const labels = assigned[id] ?? []
    if (labels.length !== slots.length || new Set(labels.map(r=>r.name)).size !== slots.length)
      throw Error('Incomplete attachment roster on '+id)
    const entries = slots.map((i,k)=>{
      const spec = controls[id]?.[i]
      const {name,slot} = labels[k]
      if (!spec || +spec.slot !== i || +slot !== i || !name ||
          (spec.selector !== '-' && spec.selector !== name) ||
          +spec.parent >= i || +spec.parent < -1 || (i > 0 && !slots.includes(+spec.parent)))
        throw Error('Unexpected attachment on '+id+' at '+i)
      const key = spec.XYZ_WXYZ.split(' ').map(value)
      if (key.length !== 7 || Math.abs(Math.hypot(...key.slice(3))-1)>1e-5)
        throw Error('Wrong frame on '+id)
      return [i,+spec.parent,name,key.slice(0,3),key.slice(3)]
    })
    return [id,entries]
  }))
}

let selected
export function hasContactModel(id,edition) {
  return hasContactActions(edition) && Object.hasOwn(details,id)
}

export function contactLayout(id,edition,prior) {
  if (!hasContactModel(id,edition)) return prior
  selected ??= layouts()
  const entries = selected.get(id)
  const partial = Array.isArray(details[id])
  if (partial && !prior) throw Error('Missing prior control path on '+id)
  const parents = partial ? prior[1].slice() : []
  for (const [slot,parent] of entries) parents[slot]=parent
  return [(set,product)=>{
    const current = new Map()
    if (partial) prior[0]((i,...fields)=>current.set(i,[i,...fields]),product)
    for (const entry of entries) current.set(entry[0],entry)
    for (const i of [...current.keys()].sort((a,b)=>a-b)) set(...current.get(i))
  },parents]
}

function expand(input,frames) {
  if (/^[0-9a-f]{8}$/.test(input)) return Array(frames).fill(value(input))
  const lane = []
  for (const token of input.split(',')) {
    const [word,run] = token.split('*')
    const n = run === undefined ? 1 : Number(run)
    if (!/^[0-9a-f]{8}(?:\*[1-9]\d*)?$/.test(token) || lane.length+n>frames)
      throw Error('Invalid attachment sample run')
    lane.push(...Array(n).fill(value(word)))
  }
  if (lane.length !== frames) throw Error('Incomplete attachment samples')
  return lane
}

function sampled(record) {
  const frames = +record.frames
  if (!Number.isInteger(frames) || frames<2 || frames>65535) throw Error('Invalid attachment duration')
  const lanes = ['X','Y','Z','QW','QX','QY','QZ'].map(k=>expand(record[k],frames))
  const bytes = Buffer.alloc(frames*28)
  const keys = Array.from({length:frames},(_,i)=>{
    const key = lanes.map((lane,j)=>{
      bytes.writeFloatLE(lane[i],i*28+j*4)
      return lane[i]
    })
    if (Math.abs(Math.hypot(...key.slice(3))-1)>1e-5) throw Error('Nonunit contact rotation')
    return key
  })
  if (hash('sha256',bytes) !== record.sha256) throw Error('Contact sample mismatch')
  return keys
}

function motions() {
  const actions = new Map(table('actions').map(a=>[a.clip,a]))
  const channels = new Map(table('channels').map(c=>[c.group+'/'+c.slot,c.refSha256]))
  const keys = new Map(table('values').map(r=>[r.sha256,sampled(r)]))
  const tracks = Map.groupBy(table('layers'), r=>r.clip)
  const result = new Map()
  for (const [path,rows] of tracks) {
    const action = actions.get(path)
    const frames = +action.frames, seconds = value(action.secondsBits)
    if (action.read_in === '-' || !(seconds>0) || new Set(rows.map(r=>r.name)).size !== rows.length)
      throw Error('Invalid action binding on '+path)
    const motion = rows.map(({name,slot,sha256},index)=>{
      const data = keys.get(sha256)
      if (!name || (index && +slot<=+rows[index-1].slot) ||
          channels.get(action.group+'/'+slot)!==sha256 || data?.length!==frames)
        throw Error('Invalid assignment on '+path+' at '+slot)
      return {name,sample(t) {
        const n = t*(frames-1), i = Math.round(n)
        if (!data[i] || Math.abs(n-i)>1e-7) throw Error('Invalid contact phase')
        return data[i].slice()
      }}
    })
    result.set(path,{frames,seconds,motion})
  }
  return result
}

let active
export function contactMotion(path,frames,duration,edition) {
  if (!hasContactActions(edition)) return
  active ??= motions()
  const entry = active.get(path)
  if (!entry) return
  if (entry.frames!==frames || entry.seconds!==duration) throw Error('Unexpected contact clock on '+path)
  return entry.motion
}
