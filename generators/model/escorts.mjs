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

export const escorts = new Map([
  ['uea0305',gunshipLayout],
  ['uas0201',[single,[-1,0,1,2,0,0,0,0,0,0,0,0,0,0,0,3]]],
  ['uas0202',[twin,[-1,0,0,0,0,2,3,4,0,0,0,5,5,6,7]]],
  ['ues0302',[battleship,[-1,0,0,1,1,1,1,1,2,2,2,2,2,2,3,3,3,4,4,4,5,6,8,8,8,10,11,12,13,14,15,16,17,18,19,22,23,24,1,1,2,0,0,0,20,20,21,21,25,25,26,26,27,28]]],
  ['ues0202',[cruiser,[-1,0,0,0,0,0,0,0,6,7,0,8,0,0,0,0,0,0,0,0,0,0,0,0,5,5,5,5,9]]],
  ['xss0203',[submersible,[-1,0,1,0,0,0,0,0,2,2]]],
])
