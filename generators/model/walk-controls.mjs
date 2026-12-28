import { hasMeasuredWalk, hasMobileAim } from '../../spec/inventory/edition.mjs'
import head from '../../spec/v2/actions/ual0401.json' with { type:'json' }
import pod from '../../spec/v2/actions/uel0301.json' with { type:'json' }
import turret from '../../spec/v2/actions/url0001.json' with { type:'json' }
import muzzle from '../../spec/v2/actions/url0402.json' with { type:'json' }
import pulse from '../../spec/v2/actions/url0106.json' with { type:'json' }
import right from '../../spec/v2/actions/uel0106-right.json' with { type:'json' }
import left from '../../spec/v2/actions/uel0106-left.json' with { type:'json' }
import sonic from '../../spec/v2/actions/ual0106.json' with { type:'json' }
import laserA from '../../spec/v2/actions/url0107-12.json' with { type:'json' }
import laserB from '../../spec/v2/actions/url0107-13.json' with { type:'json' }
import autogun from '../../spec/v2/actions/xsl0101.json' with { type:'json' }
import disruptor from '../../spec/v2/actions/ual0001.json' with { type:'json' }
import zephyr from '../../spec/v2/actions/uel0001.json' with { type:'json' }
import ripper from '../../spec/v2/actions/url0001-gun.json' with { type:'json' }
import chronotron from '../../spec/v2/actions/xsl0001.json' with { type:'json' }
import reacton from '../../spec/v2/actions/ual0301.json' with { type:'json' }
import plasma from '../../spec/v2/actions/uel0301-gun.json' with { type:'json' }
import disintegrator from '../../spec/v2/actions/url0301.json' with { type:'json' }
import cannon from '../../spec/v2/actions/xsl0301.json' with { type:'json' }

const walks = new Map([
  ['ual0401',{action:head, target:5}],
  ['uel0301',{action:pod, target:19, inherited:[19]}],
  ['url0001',{action:turret, target:7}],
  ['url0402',{action:muzzle, target:35}],
])
const weaponWalks = new Map([
  ['url0106',[{action:pulse,target:9}]],
  ['uel0106',[{action:right,target:17,inherited:[17]}, {action:left,target:18,start:1,inherited:[18]}]],
  ['ual0106',[{action:sonic,target:2}]],
  ['url0107',[{action:laserA,target:12}, {action:laserB,target:13,start:10}]],
  ['xsl0101',[{action:autogun,target:8}]],
  ['ual0001',[{action:disruptor,target:23,inherited:[17,23]}]],
  ['uel0001',[{action:zephyr,target:26}]],
  ['url0001',[{action:ripper,target:22,start:2}]],
  ['xsl0001',[{action:chronotron,target:21}]],
  ['ual0301',[{action:reacton,target:19,inherited:[19]}]],
  ['uel0301',[{action:plasma,target:24,start:3,inherited:[24]}]],
  ['url0301',[{action:disintegrator,target:41}]],
  ['xsl0301',[{action:cannon,target:14}]],
])
const f = Math.fround

function addPath(active,{id,bones},path,frames,duration,scale,branch) {
  const {action,target,inherited=[],start=-1} = branch
  if (start >= 0 && !active.has(start)) throw Error('Missing shared walk slot on '+id)
  if (action.unit !== id || action.slot !== target || path !== action.clip ||
      frames !== action.frames || duration !== f(action.duration) || f(scale) !== f(action.scale))
    throw Error('Unexpected walk parameters on '+id)
  let prior = start
  for (const {slot,parent,name,rest,channels} of action.controls) {
    const bone = bones[slot]
    if (!Number.isInteger(slot) || active.has(slot) || slot <= prior || parent !== prior || bone?.name !== name || bone.parent !== parent ||
        rest.length !== 7 || !rest.every(Number.isFinite) ||
        ![...bone.local,...bone.rotation].every((x,i) => Object.is(f(x),f(rest[i]))))
      throw Error('Invalid walk attachment on '+id+' at '+slot)
    prior = slot
    if (inherited.includes(slot) !== (channels === null)) throw Error('Wrong walk binding on '+id+' at '+slot)
    if (channels === null) continue
    if (!Array.isArray(channels) || channels.length !== 7 || channels.some(c =>
      Array.isArray(c) ? c.length !== frames || !c.every(Number.isFinite) : !Number.isFinite(c)))
      throw Error('Invalid walk sample count on '+id+' at '+slot)
    active.set(slot,channels)
  }
  if (prior !== action.slot) throw Error('Incomplete walk path on '+id)
}

export function walkControls(design,path,frames,duration,scale) {
  const {id,edition} = design
  if (!hasMeasuredWalk(edition)) return
  const branches = walks.has(id) ? [walks.get(id)] : []
  if (hasMobileAim(edition) && weaponWalks.has(id)) branches.push(...weaponWalks.get(id))
  if (!branches.length) return
  const active = new Map()
  for (const branch of branches) addPath(active,design,path,frames,duration,scale,branch)
  const samples = Array.from({length:frames},(_,i) => {
    const pose = new Map()
    for (const [slot,channels] of active) {
      const key = channels.map(c => f(Array.isArray(c) ? c[i] : c))
      if (!key.every(Number.isFinite) || Math.abs(Math.hypot(...key.slice(3))-1) > .00001)
        throw Error('Invalid walk transform on '+id+' at '+slot)
      pose.set(slot,key)
    }
    return pose
  })
  return t => {
    const index = Math.round(t*(frames-1))
    if (!samples[index] || t !== index/(frames-1)) throw Error('Expected an integral writer phase')
    return samples[index]
  }
}
