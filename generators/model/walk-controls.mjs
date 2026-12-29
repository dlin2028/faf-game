import aeonTargets from '../../spec/v2/actions/ual0001-targets.json' with { type:'json' }
import seraTargets from '../../spec/v2/actions/xsl0001-targets.json' with { type:'json' }
import { hasContactActions, hasMeasuredWalk, hasMobileAim, hasTargetMotion, hasExtendedWalk } from '../../spec/inventory/edition.mjs'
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
import uefTargets from '../../spec/v2/actions/uel0001-targets.json' with { type:'json' }
import cybranTargets from '../../spec/v2/actions/url0001-targets.json' with { type:'json' }
import rocket from '../../spec/v2/actions/drl0204.json' with { type:'json' }
import thorn from '../../spec/v2/actions/ual0303.json' with { type:'json' }
import nova from '../../spec/v2/actions/url0303.json' with { type:'json' }
import peak from '../../spec/v2/actions/xal0305.json' with { type:'json' }
import glow from '../../spec/v2/actions/xel0305.json' with { type:'json' }
import mantis from '../../spec/v2/actions/xrl0403.json' with { type:'json' }
import jade from '../../spec/v2/actions/xsl0202.json' with { type:'json' }
import giant from '../../spec/v2/actions/xsl0401.json' with { type:'json' }
import approach from '../../spec/v2/actions/xsl0304-awalk01.json' with { type:'json' }
import deployment from '../../spec/v2/actions/xsl0304-attack01.json' with { type:'json' }
import mantisTargets from '../../spec/v2/actions/xrl0403-targets.json' with { type:'json' }
import giantTargets from '../../spec/v2/actions/xsl0401-targets.json' with { type:'json' }
import bolters from '../../spec/v2/actions/url0402-a001.json' with { type:'json' }
import plumes from '../../spec/v2/actions/url0402-a005.json' with { type:'json' }
import prism from '../../spec/v2/actions/uab2301.json' with { type:'json' }
import opal from '../../spec/v2/actions/uab2303.json' with { type:'json' }
import halo from '../../spec/v2/actions/uab2304.json' with { type:'json' }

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
const otherTargets = new Map([
  ['ual0001',{action:aeonTargets,target:[4,6,5,1,3,2]}],
  ['xsl0001',{action:seraTargets,target:[8,7,3,2,4]}],
])
const targetPoints = new Map([
  ['uel0001',{action:uefTargets,target:[4,6,5,1,3,2]}],
  ['url0001',{action:cybranTargets,target:[5,2,10,6,9,13,16],inherited:[9]}],
])
const platforms = new Map([
  ['uab2301', [{action:prism,target:[14]}]],
  ['uab2303', [{action:opal,target:[11],anchors:[7]}]],
  ['uab2304', [{action:halo,target:[14,13]}]],
  ['url0402', [{action:bolters,target:[36,37],sharedRoot:true}]],
  ['drl0204', [{action:rocket,target:[22,21,20]}]],
  ['ual0303', [{action:thorn,target:[17],inherited:[17]}]],
  ['url0303', [{action:nova,target:[23,22],inherited:[23,22]}]],
  ['xal0305', [{action:peak,target:[17]}]],
  ['xel0305', [{action:glow,target:[13]}]],
  ['xrl0403', [{action:mantis,target:[22,23,18,19],inherited:[20,21,22,23,16,17,18,19]},
              {action:mantisTargets,target:[10,7,4,1]}]],
  ['xsl0202', [{action:jade,target:[14,13]}]],
  ['xsl0304', [{action:approach,target:[13]}]],
  ['xsl0401', [{action:giant,target:[8,25,26]}, {action:giantTargets,target:[2,4,3]}]],
])
const f = Math.fround
const keyAt = (channels,i) => channels.map(c => f(Array.isArray(c) ? c[i] : c))

function addPath(active,parents,{id,bones},path,frames,duration,scale,branch) {
  const {action,target,inherited=[],start=-1,anchors=[]} = branch
  if (start >= 0 && !active.has(start)) throw Error('Missing shared walk slot on '+id)
  if (branch.sharedRoot && (!active.has(0) || action.controls[0]?.slot !== 0))
    throw Error('Missing shared walk root on '+id)
  const tree = Array.isArray(target)
  const endpoints = tree ? [...target,...anchors] : [target]
  const slots = action.outlets ?? action.additionalTargetSlots ?? action.slot
  const match = tree ? Array.isArray(slots) && target.length === slots.length &&
    target.every((n,i) => n === slots[i]) : target === action.slot
  const separate = action.independentAnchors ?? []
  if (action.unit !== id || !match || path !== action.clip ||
      separate.length !== anchors.length || anchors.some((n,i) => n !== separate[i]) ||
      frames !== action.frames || duration !== f(action.duration) || f(scale) !== f(action.scale))
    throw Error('Unexpected walk parameters on '+id)
  let prior = start
  for (const {slot,parent,name,rest,channels} of action.controls) {
    const bone = bones[slot]
    const linked = tree ? parent === -1 || parents.has(parent) : parent === prior
    const shared = branch.sharedRoot && slot === 0 && prior === -1
    if (!Number.isInteger(slot) || (parents.has(slot) && !shared) || slot <= parent || !linked ||
        bone?.name !== name || bone.parent !== parent ||
        rest.length !== 7 || !rest.every(Number.isFinite) ||
        ![...bone.local,...bone.rotation].every((x,i) => Object.is(f(x),f(rest[i]))))
      throw Error('Invalid walk attachment on '+id+' at '+slot)
    parents.set(slot,parent)
    prior = slot
    if (inherited.includes(slot) !== (channels === null)) throw Error('Wrong walk binding on '+id+' at '+slot)
    if (channels === null) continue
    if (!Array.isArray(channels) || channels.length !== 7 || channels.some(c =>
      Array.isArray(c) ? c.length !== frames || !c.every(Number.isFinite) : !Number.isFinite(c)))
      throw Error('Invalid walk sample count on '+id+' at '+slot)
    if (shared) {
      const earlier = active.get(slot)
      for (let i=0;i<frames;i++) {
        const expected = keyAt(earlier,i)
        if (!keyAt(channels,i).every((v,j) => Object.is(v,expected[j])))
          throw Error('Conflicting walk root on '+id)
      }
    } else active.set(slot,channels)
  }
  const used = new Set()
  for (let slot of endpoints) {
    while (slot !== -1 && !used.has(slot)) {
      if (!parents.has(slot)) throw Error('Incomplete walk path on '+id)
      used.add(slot)
      slot = parents.get(slot)
    }
  }
  if (action.controls.some(c => !used.has(c.slot)) || (!tree && prior !== target))
    throw Error('Unrelated walk control on '+id)
}

export function walkControls(design,path,frames,duration,scale) {
  const {id,edition} = design
  if (!hasMeasuredWalk(edition)) return
  const extended = hasExtendedWalk(edition)
  const fall = extended && id === 'url0402' && path === '/units/url0402/url0402_a005.sca'
  const branches = walks.has(id) && !fall ? [walks.get(id)] : []
  if (hasMobileAim(edition) && weaponWalks.has(id)) branches.push(...weaponWalks.get(id))
  if (hasTargetMotion(edition) && targetPoints.has(id)) branches.push(targetPoints.get(id))
  if (hasContactActions(edition) && otherTargets.has(id)) branches.push(otherTargets.get(id))
  if (extended && platforms.has(id)) {
    let routes = platforms.get(id)
    if (id === 'xsl0304' && path.endsWith('_attack01.sca')) routes = [{action:deployment,target:[13]}]
    if (fall) routes = [{action:plumes,target:[7,9,4,29],inherited:[29]}]
    for (const route of routes) {
      const {action,target} = route
      if (action.model !== design.path || action.slot !== target[0] ||
          action.selector !== design.bones[action.slot]?.name || action.mode !== 'relative' ||
          action.order.join() !== 'X,Y,Z,QW,QX,QY,QZ')
        throw Error('Invalid platform controls on '+id)
      branches.push(route)
    }
  }
  if (!branches.length) return
  return sampleControls(design,path,frames,duration,scale,branches)
}

export function sampleControls(design,path,frames,duration,scale,branches) {
  const {id} = design
  const active = new Map(), parents = new Map()
  for (const branch of branches) addPath(active,parents,design,path,frames,duration,scale,branch)
  const samples = Array.from({length:frames},(_,i) => {
    const pose = new Map()
    for (const [slot,channels] of active) {
      const key = keyAt(channels,i)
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
