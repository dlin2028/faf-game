import batteries from '../../spec/inventory/air-defense.json' with { type: 'json' }
import artillery from '../../spec/inventory/ground-batteries.json' with { type:'json' }
import { hasGroundGuns, hasBatteries } from '../../spec/inventory/edition.mjs'

export const cradleTravel = new Map([
  [8, { begin:.25, rise:.554711, travel:-.554691, pitch:35 }],
  [9, { begin:.125, rise:.36588, travel:-.398286, pitch:-35 }],
])

const groundGuns = new Map()
for (const [id,{slots,frames}] of Object.entries({...batteries,...artillery})) {
  const parents = Array(slots).fill(0)
  for (const [index,parent] of frames) parents[index] = parent
  const configure = set => {
    for (const frame of frames) set(...frame)
  }
  groundGuns.set(id,[configure,parents])
}

export function gunLayout(id,edition) {
  if (hasBatteries(edition) || hasGroundGuns(edition) && Object.hasOwn(batteries,id))
    return groundGuns.get(id)
}

const h = 2 ** -24
const level = [1-h,h,0,0]

function skiff(set,point) {
  const q = Math.SQRT1_2
  set(0,-1,'XES0102',point(.000049087927,0,0),level)
  set(1,0,'Anti_Torpedo_Right',point(-.16442998,.056278762,.002261058),[q,0,-q,0])
  set(2,0,'Projectile01',point(-.0019847688,-.07881389,1.03917866))
  set(5,0,'Anti_Torpedo_Left',point(.16444141,.056293286,.002250139),[q-h,0,q+h,0])
}

function twinInterceptor(set,point) {
  const front = [.99904823,.04361938,0,0]
  set(0,-1,'XAS0204',undefined,[.99904823,-.043619305,0,0])
  for (const [i,x] of [.19669213,-.20213461].entries())
    set(2+i,0,'Projectile_Front_'+(i ? 'Left' : 'Right'),point(x,-.11856627,1.27986),front)
  set(5,0,'Projectile_Right_Center01',point(.26647892,-.015413218,.20336605),
    [.7064337,.030843476,.70643383,.030843476])
  set(6,0,'Projectile_Left_Center01',point(-.2669642,-.015413179,.20336605),
    [.7064338,.030843727,-.7064337,-.030843727])
}

function flareSub(set,point) {
  const end = .9850685
  set(0,-1,'XRS0204',undefined,level)
  set(6,0,'Torpedo_Muzzle01',point(0,-.025798874,end))
  set(7,0,'Torpedo_Muzzle02',point(.17635962,-.106512375,end))
  set(1,0,'Torpedo_Muzzle03',point(-.17636,-.106512375,end))
  set(2,0,'Flare_Muzzle01',point(0,.082,.007999854),[.5+2*h,-.5+h,.5-2*h,-.5+h])
  set(3,0,'Flare_Muzzle02',point(0,.082,-.08800015),[.5+h,-.5,-.5+h,.5])
}

function strategic(set,point) {
  set(0,-1,'UEB4302')
  set(4,0,'Turret_Muzzle01',point(2.034406066e-8,.1763013452,4.676934395e-10),
    [.7071065903,-.7071067095,3.090863032e-8,-3.09086019e-8])
}

function direct(configure,scale,count,existing) {
  const point = (x,y,z) => [x/scale,y/scale,z/scale]
  const parents = Array(count).fill(0)
  parents[0] = -1
  return [set => configure(set,point), parents, existing]
}

function site(id,scale,count,existing,slot,name,position,rotation) {
  const parents = Array(count).fill(0)
  parents[0] = -1
  if (id === 'xsb4302') parents[8] = 7
  const f = Math.fround
  const local = p => p.map(x => f(x)/f(scale))
  function configure(set) {
    set(0,-1,id.toUpperCase())
    if (parents[slot] === 7) set(7,0,'B01',local([-.1252530366,.5595015883,.168815285]))
    set(slot,parents[slot],name,local(position),rotation)
  }
  return [configure,parents,existing]
}

const up = [.7071066499,-.7071066499,0,0]
export const sites = new Map([
  ['uab4302',site('uab4302',.1,12,{9:'Floatation'},1,'Turret',
    [1.430511531e-7,1.031273127,1.738596183e-7],up)],
  ['urb4302',site('urb4302',.1,6,{4:'Floatation'},5,'Missile_Attachpoint',
    [0,.5013344884,8.451865341e-8],up)],
  ['xsb4302',site('xsb4302',.05,9,{},8,'Missile_Attachpoint',
    [-.004916906357,.5287821889,.003692254424],
    [.6532814503,-.6532813311,-.2705980241,-.2705979347])],
])

export const defenses = new Map([
  ...sites,
  ['xes0102',direct(skiff,.07,6,{1:'Anti_Torpedo_Right',5:'Anti_Torpedo_Left'})],
  ['xas0204',direct(twinInterceptor,.055,9,{7:'Exhaust_Right',8:'Exhaust_Left'})],
  ['xrs0204',direct(flareSub,.04,8,{2:'Flare_Muzzle01',5:'Flare_Muzzle04',7:'Torpedo_Muzzle02'})],
  ['ueb4302',direct(strategic,1.4,5,{3:'Floatation'})],
])

export function checkDefense({ id,bones },linked) {
  const [,parents,existing] = defenses.get(id)
  if (bones.length !== parents.length) throw Error('Invalid defense slot count on ' + id)
  for (const [i,bone] of bones.entries()) {
    const source = i === 0 ? id.toUpperCase() : existing[i] ?? 'Lug'+i
    const door = linked && id === 'uab4302' && i === 2
    const name = door ? 'Lug1' : linked?.get(i)?.name ?? source
    const parent = !linked && i > 0 ? 0 : parents[i]
    if (bone.i !== i || bone.parent !== parent || bone.name !== name)
      throw Error('Invalid defense attachment on ' + id + ' at ' + i)
  }
}

export function prepareDefense(design) {
  checkDefense(design)
  if (design.id !== 'uab4302') return design
  const { bones,panels } = design
  const [,door,destination] = bones
  if (door.role !== 'panel' || destination.role !== 'panel' || panels[0] !== 1 || panels[1] !== 2)
    throw Error('Occupied defense door')
  return {
    ...design,
    panels: panels.slice(1),
    bones: bones.with(1,{...door,role:'mount'}).with(2,{...door,i:2}),
  }
}
