import rules from '../../spec/inventory/firing-constraints.json' with { type: 'json' }
import { lightCarrier } from './light-carrier.mjs'
import { cargoPoints } from './cargo.mjs'

const f = Math.fround
const e = 2 ** -22
const hull = [1-e/4,e/4,0,0]
const neutral = [1,0,0,0]

function passenger(set, engineer) {
  set(0,-1,engineer ? 'UEL0105' : 'UEL0202',undefined,[1-e/4,Math.SQRT2*e/4,0,0])
  set(engineer ? 6 : 5,0,'AttachPoint',engineer ? [0,5.06692743,-1.18783128] : [0,5.43711376,-2.75629306])
}

function airVictim(set) {
  set(0,-1,'UEA0107',[-253 * 2**-20,0,0],[1-e/4,Math.SQRT2*e/4,0,0])
}

function cruiser(set) {
  const { x, level, rise, reach } = rules.uas0304
  const tilt = [.5-e/4,-.5-e/4,-.5-e/4,-.5+3*e/8]
  set(0,-1,'UAS0304',undefined,[1-e/4,8.42936956e-8,0,0])
  for (const [i,slot] of [7,6,2,5,1].entries())
    set(slot,0,'Muzzle_0'+(i+1),[x,f(level)+rise[i]*e,reach[i]],tilt)
}

function amphibious(set) {
  const { cannon, aa, torpedo, defense } = rules.urs0201
  set(0,-1,'URS0201',undefined,hull)
  set(1,0,'Turret_Cannon',cannon.yaw)
  set(13,1,'Barrel_Cannon',cannon.pitch)
  const half = f(cannon.half)
  set(31,13,'CannonBarrel_R',[half,0,cannon.reach])
  set(32,13,'CannonBarrel_L',[10.25*e-half,0,cannon.reach])
  set(5,0,'Turret_AA',aa.yaw)
  set(17,5,'Barrel_AA',aa.pitch)
  for (const [i,side] of ['R','L'].entries()) {
    for (const [j,slot] of (i ? [39,38] : [36,37]).entries())
      set(slot,17,'AA_Barrel_'+side+'0'+(j+1),[aa.x[i],aa.y[j],aa.reach],[1,-e/2,0,0])
  }

  for (const [i,slot] of [11,9].entries()) {
    const [x,z] = torpedo.base[i]
    const base = [x,f(torpedo.level)+i*e,z].map(f)
    const tip = torpedo.tip.map(f)
    tip[0] = i ? f(tip[0]+8.5*e) : -tip[0]
    set(slot,0,i ? 'Lug9' : 'Torp_Launcher_L',base)
    set(30-i,slot,i ? 'Torpedo_R' : 'Torpedo_L',tip.map((v,k)=>v-base[k]),
      [...torpedo.slope,...torpedo.residual[i]])
  }

  const { front, rear, stern } = defense
  set(12,0,'Turret_Mount_Front',front.mount)
  set(22,12,'Lug22',front.pivot,[1,-e/4,0,0])
  set(24,22,'Lug24',front.turret,[1,e,0,0])
  set(43,24,'Muzzle_Front',front.fire,[1,-1.50995803e-7,0,0])
  set(7,0,'Lug7',stern)
  set(19,7,'Lug19',rear.mount,[7.54978871e-8,-e/2,1,-e/2])
  set(23,19,'Lug23',rear.pivot,[1,-2.49332415e-14,e,e])
  set(25,23,'Lug25',rear.turret,[1,0,0,-1.38780449e-22])
  set(44,25,'Muzzle_Back',rear.fire)
}

const port = [.707106709,0,.707106829,-0]
const starboard = a => [.707106769,-a,-.707106769,a]

function battleship(set) {
  const { deck, air, intercept, strategic } = rules.xss0302
  set(0,-1,'xss0302',undefined,hull)
  for (const [i,gun] of ['Front_Turret01','Front_Turret02','Back_Turret01'].entries()) {
    const barrel = gun.slice(0,-2)
    const number = i === 1 ? '02' : '01'
    set(i+1,0,gun,deck.yaw[i],i === 2 ? [1.46999841e-14,7.54979013e-8,-1,1.94707184e-7] : neutral)
    set(i+8,i+1,barrel+'_Barrel'+number,deck.pitch[i])
    set(i+19,i+8,barrel+'_Muzzle'+number,deck.fire[i],i === 2
      ? [1,1.06071601e-37,-9.47312331e-16,-1.11971094e-22] : [1,-e,0,0])
  }
  for (const [i,prefix] of ['Left_Turret','Right_Turret'].entries()) {
    const yaw = 5+2*i
    const index = i ? '01' : '02'
    set(yaw,0,prefix+index,air.yaw[i],i ? starboard(5.76011701e-8) : port)
    set(yaw+7,yaw,prefix+'_Barrel'+index,air.pitch[i])
    const [x,y,z] = air.inner[i].map(f)
    const q = i ? [1,0,0,e] : [1,0,-(2**-97),0]
    set(23+3*i,yaw+7,prefix+'_Muzzle02',[x,y,z],q)
    set(24+3*i,yaw+7,prefix+(i ? '_Muzzle01' : '_Muzzle03'),[x+air.span,y+12*e,z],q)

    const guard = yaw-1
    const suffix = i ? '02' : '01'
    set(guard,0,prefix+suffix,intercept.yaw[i],i ? starboard(-2.5288108e-7) : port)
    set(guard+7,guard,prefix+'_Barrel'+suffix,intercept.pitch[i])
    set(22+3*i,guard+7,prefix+(i ? '_Muzzle03' : '_Muzzle01'),intercept.fire[i],
      i ? [1,1.69169041e-13,e,3*e] : [1,-e,0,0])
    set(17+i,0,'Projectile0'+(i+1),[strategic.x[i],strategic.level,strategic.reach],
      [.707106531,-.707107008,0,0])
  }
}

const racks = [
  [13,21,[104,100,105,102,101,103]],
  [12,20,[94,95,96,97,98,99]],
  [17,22,[111,110,108,107,109,106]],
  [18,23,[112,113,114,115,116,117]],
]
const units = values => values.map(n => n * 2 ** -20)

function transport(set) {
  const w = rules.xea0306
  set(0,-1,'XEA0306',undefined,hull)
  for (const [slot,parent] of [[4,0],[5,0],[6,4],[7,4],[8,4],[9,5],[10,5],[19,10]])
    set(slot,parent,'Lug'+slot)
  cargoPoints(set)
  for (const [i,[yaw,barrel,tips]] of racks.entries()) {
    const suffix = '0'+(i+1)
    const name = 'AA_Turret'+suffix
    const left = i < 2
    const rear = i === 1 || i === 2
    const a = w.lean[i], s = left ? 1 : -1
    set(yaw,[7,6,9,10][i],name,units([w.turretX[left ? 0 : 1],...w.turretYZ[rear ? 1 : 0]]),
      [.707106888,-a,s*.70710665,-s*a])
    set(barrel,yaw,name+'_Barrel'+suffix,units(w.barrel[i]),w.alignment[i])
    for (const [j,slot] of tips.entries()) {
      const [x,y,z] = w.offsets[i][j]
      set(slot,barrel,name+'_Muzzle0'+(j+1),units([x,y,z+w.depth[i]]),w.direction[i])
    }
  }
  const { plasma } = w
  for (const [i,slot] of [14,25].entries()) {
    const name = 'PlasmaGun0'+(i+1)
    set(slot,i ? 19 : 8,name,units([plasma.x[i],...plasma.yz]))
    set(i ? 119 : 91,slot,name+'_Muzzle',units(plasma.tips[i]),[1,plasma.tilt[i],0,0])
  }
}

const transportParents = Array(120).fill(0)
transportParents.splice(0,26,-1,0,0,0,0,0,4,4,4,5,5,0,6,7,8,0,0,9,10,10,12,13,17,18,0,19)
transportParents.splice(90,4,11,14,15,16)
transportParents.fill(20,94,100).fill(21,100,106).fill(22,106,112).fill(23,112,118)
transportParents.splice(118,2,24,25)

export const firingLayouts = new Map([
  ['uel0105',[set => passenger(set,true),[-1,0,0,0,3,0,0,0,0,0,0,0,4]]],
  ['uel0202',[set => passenger(set,false),[-1,0,1,0,0,0,2,2]]],
  ['uea0107',[airVictim,[-1,...Array(27).fill(0),3,4,7,10]]],
  ['ura0104',lightCarrier],
  ['uas0304',[cruiser,[-1,0,0,0,0,0,0,0]]],
  ['urs0201',[amphibious,[-1,0,0,0,0,0,0,0,0,0,0,0,0,1,2,3,4,5,6,7,8,10,12,19,22,23,0,0,7,9,11,13,13,14,15,16,17,17,17,17,18,20,21,24,25]]],
  ['xss0302',[battleship,[-1,0,0,0,0,0,0,0,1,2,3,4,5,6,7,0,0,0,0,8,9,10,11,12,12,13,14,14]]],
  ['xea0306',[transport,transportParents]],
])
