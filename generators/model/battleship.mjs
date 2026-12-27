import targets from '../../spec/inventory/battleship-constraints.json' with { type: 'json' }

const e = 2 ** -22
const pivots = [
  null,null,null,'Front_Turret01','Front_Turret02','Right_Turret01','Left_Turret01',null,
  'Back_Turret',null,'Left_Turret03','Right_Turret03','Right_Turret02','Left_Turret02',
]

function position(row,i) {
  return [row.x[i]*e,row.y[i]*e,Math.fround(row.z)+row.delta[i]*e]
}

function mainGuns(set) {
  const forward = [1,5*e,-9.31125294e-14,-8.74227908e-8]
  const outside = [1,-2*e,0,0]
  const center = [1,-4.76837556e-7,4.76837499e-7,7.1525551e-7]
  const aft = [1,-1.80951879e-13,e,-7.5896719e-7]
  const trailing = [1,-4.37112355e-8,1.04215707e-14,e]
  const axes = [[[1,5*e,0,0],forward,forward],[],[aft,aft,aft]]
  const tips = [[outside,center,outside],[],[trailing,trailing,trailing]]
  for (const [group,{ yaw,rack,outlet }] of targets.cannon.entries()) {
    for (let j = 0; j < 3; j++) {
      const slot = [14,17,22][group]+j
      const tip = 29+3*group+j
      const n = j+1
      set(slot,yaw,pivots[yaw]+'_Barrel0'+n,position(rack,j),axes[group][j])
      set(tip,slot,pivots[yaw]+'_Muzzle0'+n,position(outlet,j),tips[group][j])
    }
  }
}

function antiair(set) {
  const port = [.999950171,.00998170488,-4.75964779e-9,4.76813398e-7]
  const lead = [.999961913,.008726486,2.38409513e-7,2.08055639e-9]
  for (const [i,{ yaw,rack,axis,outlets,first,second }] of targets.antiair.entries()) {
    const [slot,start] = [[20,44],[26,50],[21,46],[25,48]][i]
    const name = pivots[yaw]
    const rotation = start === 50 ? [1,3*e,12*e*e,-4*e] : first ?? lead
    set(slot,yaw,name+'_Barrel01',rack,axis ?? port)
    set(start,slot,name+'_Muzzle01',outlets[0],rotation)
    set(start+1,slot,name+'_Muzzle02',outlets[1],second)
  }
}

function intercept(set) {
  const { rack,tip,rightAxis,rightDirection } = targets.intercept
  for (const [i,yaw] of [12,13].entries()) {
    set(27+i,yaw,pivots[yaw]+'_Barrel',rack[i],i ? [1,0,7*e,0] : rightAxis)
    set(52+i,27+i,pivots[yaw]+'_Muzzle',tip[i],i ? [1,-15*e,90*e*e,6*e] : rightDirection)
  }
}

export function battleship(set) {
  const { center, seat, supports, rotations } = targets
  set(0,-1,'UES0302',center,[1-e/4,e/4,0,0])
  set(1,0,'Lug1',seat,supports[0])
  set(2,0,'Lug2',seat.with(2,Math.fround(seat[2])-4*e),supports[1])
  for (const [slot,point,key] of targets.pivots)
    set(slot,slot < 7 ? 1 : 2,pivots[slot],point,rotations[key])
  mainGuns(set)
  antiair(set)
  intercept(set)
}
