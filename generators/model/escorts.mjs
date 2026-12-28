import { gunshipLayout } from './shuttle.mjs'
import { battleship } from './battleship.mjs'
import limits from '../../spec/inventory/escort-constraints.json' with { type: 'json' }

const e = 2 ** -22
const f = Math.fround
const a = .707106829, b = .707106709
const hull = [1-e/4,e/4,0,0]
const raised = [1-e/4,8.42936956e-8,0,0]

function twin(set) {
  const { main, flank, intercept } = limits.uas0202
  set(0,-1,'UAS0202',undefined,raised)
  set(2,0,'Turret_Front',main.yaw)
  set(5,2,'Turret_Front_Barrel',main.pitch)
  const c = .999993265, h = f(flank.pitch)
  for (const [i,side] of ['Right','Left'].entries()) {
    set(11+i,5,'Muzzle_Front0'+(i+1),[main.x[i],...main.yz])
    const tilt = flank.lean[i]
    const q = i ? [b,tilt,a,tilt] : [a,tilt,-b,-tilt]
    const name = 'Turret_'+side
    set(3+i,0,name,[flank.x[i],...flank.yz],q)
    const residual = i ? flank.residual : [0,0]
    set(6+i,3+i,name+'_Barrel',flank.rack[i],[c,h,...residual])
    set(13+i,6+i,'Muzzle_'+side,flank.outlet[i],[c,-h-e,...flank.correction[i]])
  }
  set(10,0,'Projectile',intercept,[.5-3*e/8,-.5,.5,.5+e/4])
}

function single(set) {
  const { center, yaw, pitch, recoil, outlet, underwater, advance } = limits.uas0201
  set(0,-1,'UAS0201',center,raised)
  set(1,0,'Turret_Front',yaw)
  set(2,1,'Turret_Front_Barrel01',pitch)
  set(3,2,'Turret_Front_Barrel02',recoil)
  set(15,3,'Turret_Front_Muzzle',outlet)
  const h = f(Math.SQRT1_2)
  for (const [i,point] of underwater.entries()) {
    const [x,y,z] = point.map(f)
    const defense = i ? [x,y+4*e,z+advance-4*e] : [x+2*e,y,z+advance]
    const q = i ? [h,0,-h,0] : [b,0,a,-0]
    const slot = 6+2*i
    set(slot,0,'Projectile0'+(slot-5),point,q)
    set(slot+1,0,'Projectile0'+(slot-4),defense,q)
  }
}

function cruiser(set) {
  const { stern, bow, cruise, intercept, target } = limits.ues0202
  set(0,-1,'UES0202',undefined,hull)
  set(5,0,'Back_Turret02',stern.pivot,stern.facing)
  for (const [i,slot] of [26,25,24,27].entries())
    set(slot,5,'Back_Turret02_Projectile0'+(i+1),stern.outlets[i],i ? stern.follow : stern.lead)

  set(6,0,'Front_Turret01',bow.yaw,[1,e,0,0])
  set(8,6,'Front_Turret01_Barrel01',bow.rack,[1,7*e,0,0])
  set(11,8,'Front_Turret01_Muzzle',bow.tip)
  set(7,0,'Center_Turret',intercept.yaw,intercept.facing)
  set(9,7,'Center_Turret_Barrel',intercept.rack,intercept.axis)
  set(28,9,'Center_Turret_Muzzle',intercept.tip,intercept.direction)
  set(21,0,'Back_Wake',target.rear)
  for (const [i,side] of ['Left','Right'].entries())
    set(22+i,0,'Front_'+side+'_Wake',[target.x[i],...target.yz])

  const banks = [[20,13,14,15],[16,17,18,19]]
  const level = f(cruise.level)
  for (const [i,side] of ['Right','Left'].entries()) {
    for (const [j,slot] of banks[i].entries()) {
      const x = f(cruise.x[i]) - (slot === 18 ? 9*e : 0)
      const y = level + [4,0,0,-4][j]*e
      set(slot,0,side+'_Projectile0'+(j+1),[x,y,cruise.z[j]],[b,-a,0,0])
    }
  }
}

function submersible(set) {
  const { gun, underwater } = limits.xss0203
  set(0,-1,'XSS0203',[-166912*e,0,-354304*e],hull)
  set(1,0,'Turret',gun.yaw)
  set(2,1,'Turret_Barrel',gun.pitch,[1,-e/4,0,0])
  set(8,2,'Turret_Muzzle',gun.tip)
  set(9,2,'Turret_Aim_Bone',gun.aim,[1,e,0,0])
  for (const [i,x] of underwater.x.entries())
    set(5+i,0,'Projectile0'+(i+1),[x,...underwater.yz])
  set(7,0,'AntiTorpedo',underwater.intercept,[b,a,-0,0])
}

function ballisticSub(set) {
  const point = (x,y,z) => [x/.05,y/.05,z/.05]
  const forward = [1,-e/4,-6.145698e-16,3.6631214e-23]
  const vertical = [b,-a,-3.6454084e-9,3.6454075e-9]
  set(0,-1,'URS0304',point(0,-.15,0),raised)
  for (const [i,side] of ['Left','Right'].entries()) {
    const sign = i ? 1 : -1
    set(1+i,0,'Projectile_Front_'+side,point(sign*.575,.1000001,i ? 2.25 : 2.2500002),forward)
    set(3+i,0,'Projectile_'+side,point(sign*.4375,.35,.03749999),vertical)
  }
  set(5,0,'Projectile_Center',point(4.371139e-9,.409913,-.28505726),vertical)
}

function attackSub(set) {
  const point = (x,y,z) => [x/.04,y/.04,z/.04]
  const h = f(Math.SQRT1_2)
  const tilt = 5.760117e-8
  set(0,-1,'XSS0304',point(0,.16791138,0),hull)
  set(1,0,'Right_Turret_Barrel',point(-.46965916,-.1734189,-.17581415),[h,-tilt,-h,tilt])
  set(2,0,'Left_Turret_Barrel',point(.46674717,-.17341885,-.34151703),[b,0,a,0])
  set(3,0,'Front_Turret',point(-.15092939,-.06681017,-.050892196))
  set(4,3,'Front_Turret_Barrel01',point(.036405983,.08167156,-.0015910721))
  set(6,0,'Projectile01',point(-.11640439,-.28049423,.9843319))
  set(7,0,'Projectile02',point(-.29119698,-.15423752,.9752192))
  set(8,0,'Projectile03',point(.035535946,-.15423752,.9768937))
  set(11,1,'Right_Turret_Muzzle',point(.00055877686,.0010960579,.11706448))
  set(12,2,'Left_Turret_Muzzle',point(.00016807556,.00045188904,.12466106),[1,0,0,-4.776713e-16])
  set(13,4,'Front_Turret_Muzzle01',point(.014624023,.00123363495,.15769747))
  set(14,4,'Front_Turret_Muzzle02',point(-.20092579,.001233654,.15769747))
}

export const submarines = new Map([
  ['urs0304',[ballisticSub,[-1,0,0,0,0,0,0,0]]],
  ['xss0304',[attackSub,[-1,0,0,0,3,0,0,0,0,0,0,1,2,4,4]]],
])

export function checkSubmarine({ id,bones },frames,linked = false) {
  const parents = submarines.get(id)[1]
  if (bones.length !== parents.length) throw Error('Invalid submarine slot count')
  const vacant = id === 'urs0304' ? [3,4] : [6,7,8,14]
  const effects = id === 'urs0304' ? {6:'Exhaust_Right',7:'Exhaust_Left'} : {5:'Lug5',9:'Exhaust01',10:'Exhaust02'}
  for (const [i,bone] of bones.entries()) {
    const free = !linked && vacant.includes(i)
    const expected = free ? 'Lug'+i : frames.get(i)?.name ?? effects[i]
    if (bone.i !== i || bone.parent !== (free ? 0 : parents[i]) || bone.name !== expected)
      throw Error('Invalid submarine attachment on ' + id + ' at ' + i)
  }
}

export const escorts = new Map([
  ['uea0305',gunshipLayout],
  ['uas0201',[single,[-1,0,1,2,0,0,0,0,0,0,0,0,0,0,0,3]]],
  ['uas0202',[twin,[-1,0,0,0,0,2,3,4,0,0,0,5,5,6,7]]],
  ['ues0302',[battleship,[-1,0,0,1,1,1,1,1,2,2,2,2,2,2,3,3,3,4,4,4,5,6,8,8,8,10,11,12,13,14,15,16,17,18,19,22,23,24,1,1,2,0,0,0,20,20,21,21,25,25,26,26,27,28]]],
  ['ues0202',[cruiser,[-1,0,0,0,0,0,0,0,6,7,0,8,0,0,0,0,0,0,0,0,0,0,0,0,5,5,5,5,9]]],
  ['xss0203',[submersible,[-1,0,1,0,0,0,0,0,2,2]]],
])
