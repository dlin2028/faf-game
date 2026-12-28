import movement from '../../spec/inventory/commander-movement.json' with { type: 'json' }

export function commanderTransfer(a) {
  const lean = a-Math.PI/4
  const load = 2*a+Math.PI/4
  return [Math.sin(lean),Math.cos(lean),Math.sin(load),Math.cos(load)]
}

const e = 2 ** -24
const c = Math.cos(Math.PI/36)
const s = Math.sin(Math.PI/36)

function commander(scale, controls, parents) {
  const assemble = set => {
    for (const [slot,name,point,rotation] of controls)
      set(slot, parents[slot], name, point.map(x => x/scale), rotation)
  }
  return [assemble,parents]
}

export const commanders = new Map([
  ['uel0001', commander(.105, [
    [0,'UEL0001',[.0012378569,1.1673814,-.0045090495],[1-e,e,0,0]],
    [1,'Torso',[.0003132912,.14287046,.01317038],[1,8*e,0,0]],
    [2,'Right_Leg_B01',[-.22972522616,.0032083511353,.078653168678]],
    [3,'Left_Leg_B01',[.22973999619,.0032083511353,.078653168678]],
    [4,'Head',[0,.58577812672,.12657444656]],
    [5,'Left_Arm_B01',[.30326000333,.51494706631,.018656908572]],
    [6,'Right_Arm_B01',[-.30264006,.51494707,.018656899],[1-e,1.4305115e-6,-.0002229214,-3.188916e-10]],
    [7,'Back_Upgrade_B01',[.001174126,.4202352,-.2444373],[2.211221e-12,1.2675908e-6,-1,1.744428e-6]],
    [11,'Right_Arm_B02',[-.2086384,-.17433413,-.014214287],[1,-1.9947715e-6,-4.0531013e-6,-8.743086e-8]],
    [16,'Right_Arm_Barrel',[-.15165097,-.37271577,-.010695691]],
    [22,'Back_Upgrade_Muzzle',[.0014874083,-.016680222,.074758487],[3.0908566e-8,1.3767874e-7,-.7071067,-.7071068]],
    [26,'Right_Arm_Muzzle',[.00059966326,-.00032774448,.9123094],[1-e,-2.384186e-7,.0002269745,-5.4114945e-11]],
  ], [-1,0,0,0,1,1,1,1,2,3,0,6,7,8,9,5,11,1,1,0,0,0,7,13,14,15,16,0,0])],
  ['ual0001', commander(1, [
    [0,'UAL0001',[0,60.48706,0],[1-e,e,0,0]],
    [1,'Torso',[-4.3711314e-8,5+128*e,-1+133*e],[1,12*e,0,0]],
    [6,'Right_Arm_B01',[-14.5+16*e,24.5-128*e,-3+64*e]],
    [11,'Right_Arm_B02',[-4.5+16*e,-2.5+128*e,-24*e],[c,0,0,-s]],
    [15,'Right_Turret',[-192*e,-16+640*e,1-12*e],[c,-6.205878e-8,5.429439e-9,s-e/4]],
    [17,'Right_Turret_Barrel',[64*e,-2432*e,25+128*e],[1,0,-1.776384e-15,0]],
    [23,'Right_Turret_Muzzle',[6112*e,512*e,22-416*e],[1,-13*e+16*e*e,-1.7763499e-15,1.376423e-21]],
  ], [-1,0,0,0,1,1,1,1,2,3,0,6,8,9,5,11,5,15,6,0,12,13,14,17])],
  ['url0001', commander(.16, [
    [0,'URL0001',[0,1.32288,0],[1,-5*e/2,0,0]],
    [2,'Torso',[-3.93320879e-7,.0320626831,-.0586262941],[1,4*e,0,0]],
    [7,'Center_Turret',[-.00329402775,.389110718,.0861457729]],
    [10,'Right_Arm_B01',[-.31659477,.53589996,-.1427993]],
    [15,'Right_Turret',[-.20001883,-.4380452,-.018277569],[1,-3.2584137e-7,0,0]],
    [22,'Turret_Muzzle_02',[-.0012712097,.08651947,1.1308162]],
  ], [-1,0,0,0,1,2,2,2,0,2,2,0,3,4,6,10,12,2,0,0,13,14,15,16])],
  ['xsl0001', commander(.05, [
    [0,'XSL0001',[-7.806535e-10,0,0],[1-e,e,0,0]],
    [1,'Body',[1.561307e-9,1.438,-6.2856975e-8]],
    [3,'Torso',[0,.04383011,-8.940697e-9]],
    [8,'Right_Arm_B01',[-.46209993,.4187007,-.032876757]],
    [12,'Right_Arm_B02',[-.0021038055,-.28536835,.026566362]],
    [19,'Back_Missle',[-.015454102,.51910963,-.27854888],[.7071067,-.7071068,0,0]],
    [21,'Right_Turret_Muzzle',[-.039761448,-.09114666,1.0265891],[1,4*e,0,0]],
  ], [-1,0,0,1,0,2,3,3,3,4,0,7,8,0,0,7,8,0,0,3,11,12,5,0,9])],
])

function mobileLayout(id, { scale, slots, frames, legs, arms, torso }) {
  const [configure, base] = commanders.get(id)
  const parents = base.slice()
  const controls = new Map()
  configure((i, parent, name, p, q) => controls.set(i, [i,parent,name,p,q]))
  let last = -1
  for (const [i,parent,name,xyz,q] of frames) {
    if (i <= last || i >= slots || parent < 0 || parent >= i ||
        controls.has(i) && controls.get(i)[2] !== name)
      throw Error('Invalid commander control at '+id+' '+i)
    last = i
    parents[i] = parent
    controls.set(i,[i,parent,name,xyz.map(v => v/scale),q])
  }
  const rows = Array.from(controls.values()).sort(([a],[b]) => a-b)
  if (slots !== base.length || new Set(rows.map(r => r[2])).size !== rows.length)
    throw Error('Invalid commander layout on '+id)
  for (const path of [...arms,...legs]) {
    if (path.some((i,k) => !controls.has(i) || k && parents[i] !== path[k-1]))
      throw Error('Incomplete commander limb on '+id)
  }
  if (arms.some(([i]) => parents[i] !== torso))
    throw Error('Detached commander arm on '+id)
  return [set => rows.forEach(row => set(...row)), parents]
}

export const mobileCommanders = new Map(
  Object.entries(movement).map(([id,data]) => [id,mobileLayout(id,data)])
)
