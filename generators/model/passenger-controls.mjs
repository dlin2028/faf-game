import { hasExtendedWalk } from '../../spec/inventory/edition.mjs'
import ual0001 from '../../spec/v2/actions/ual0001-afold.json' with { type:'json' }
import ual0301 from '../../spec/v2/actions/ual0301-afold.json' with { type:'json' }
import uel0001 from '../../spec/v2/actions/uel0001-afold.json' with { type:'json' }
import uel0106 from '../../spec/v2/actions/uel0106-afold.json' with { type:'json' }
import uel0303 from '../../spec/v2/actions/uel0303-afold.json' with { type:'json' }
import drl0204 from '../../spec/v2/actions/drl0204-afold.json' with { type:'json' }
import drl0204Release from '../../spec/v2/actions/drl0204-aunfold.json' with { type:'json' }
import url0001 from '../../spec/v2/actions/url0001-afold.json' with { type:'json' }
import url0001Release from '../../spec/v2/actions/url0001-aunfold.json' with { type:'json' }
import xsl0001 from '../../spec/v2/actions/xsl0001-afold.json' with { type:'json' }
import xsl0001Release from '../../spec/v2/actions/xsl0001-aunfold.json' with { type:'json' }
import xsl0202 from '../../spec/v2/actions/xsl0202-afold.json' with { type:'json' }
import xsl0301 from '../../spec/v2/actions/xsl0301-afold.json' with { type:'json' }
import xsl0301Release from '../../spec/v2/actions/xsl0301-aunfold.json' with { type:'json' }
import xsl0304 from '../../spec/v2/actions/xsl0304-afold.json' with { type:'json' }

const folds = new Map([
  ['ual0001',ual0001], ['ual0301',ual0301], ['uel0001',uel0001], ['uel0106',uel0106],
  ['uel0303',uel0303], ['drl0204',drl0204], ['url0001',url0001], ['xsl0001',xsl0001],
  ['xsl0202',xsl0202], ['xsl0301',xsl0301], ['xsl0304',xsl0304],
])
const releases = new Map([
  ['drl0204',drl0204Release], ['url0001',url0001Release],
  ['xsl0001',xsl0001Release], ['xsl0301',xsl0301Release],
])
const f = Math.fround

function contribution({name,channels},frames) {
  if (!Array.isArray(channels) || channels.length !== 7 ||
      channels.some(c => Array.isArray(c) ? c.length !== frames || !c.every(Number.isFinite) : !Number.isFinite(c)))
    throw Error('Invalid passenger channels on '+name)
  const keys = Array.from({length:frames},(_,i) => {
    const key = channels.map(c => f(Array.isArray(c) ? c[i] : c))
    if (!key.every(Number.isFinite) || Math.abs(Math.hypot(...key.slice(3))-1) > .00001)
      throw Error('Invalid passenger transform on '+name)
    return key
  })
  return {name,sample(t) {
    const i = Math.round(t*(frames-1))
    if (!keys[i] || t !== i/(frames-1)) throw Error('Expected an integral passenger phase')
    return keys[i].slice()
  }}
}

export function passengerControls(design,path,frames,duration,setting,tracks) {
  const {id,edition,bones} = design
  if (!hasExtendedWalk(edition)) return tracks
  const action = (path.endsWith('_aunfold.sca') ? releases : folds).get(id)
  if (!action) return tracks
  if (action.unit !== id || action.model !== design.path || action.clip !== path ||
      action.frames !== frames || f(action.duration) !== duration || f(action.scale) !== f(setting.scale) ||
      action.selector !== 'AttachPoint' || action.slot !== setting.attachment ||
      action.mode !== 'relative' || action.order.join() !== 'X,Y,Z,QW,QX,QY,QZ')
    throw Error('Invalid passenger input on '+path)
  const required = new Set()
  for (let slot of id === 'url0001' ? [action.slot,7] : [action.slot]) {
    while (slot !== -1 && !required.has(slot)) {
      required.add(slot)
      slot = bones[slot].parent
    }
  }
  const motion = new Map(tracks.map(track => [track.name,track]))
  const seen = new Set([-1])
  for (const control of action.controls) {
    const {slot,parent,name,rest,channels} = control
    const bone = bones[slot]
    if (!required.delete(slot) || !seen.has(parent) || bone.parent !== parent || bone.name !== name ||
        rest.length !== 7 || !rest.every(Number.isFinite) ||
        ![...bone.local,...bone.rotation].every((v,i) => Object.is(f(v),f(rest[i]))))
      throw Error('Invalid passenger branch on '+id+' at '+slot)
    seen.add(slot)
    const active = motion.has(name) || (id === 'url0001' && (slot === 2 || slot === 7))
    if (active !== (channels !== null)) throw Error('Wrong passenger binding on '+id+' at '+slot)
    if (active) motion.set(name,contribution(control,frames))
  }
  if (required.size) throw Error('Incomplete passenger branch on '+id)
  return [...motion.values()]
}
