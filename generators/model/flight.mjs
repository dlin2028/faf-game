import station from '../../spec/inventory/flight-constraints.json' with { type: 'json' }

const d = 2 ** -24
const flight = [1-d,d,0,0]
const downward = [.707106888,.707106650,0,0]
const local = point => point.map(v => v / Math.fround(.04))
const level = trim => [1,...trim.map(v => v / 1e6)]

function submarine(set) {
  set(0,-1,'UES0203',[-.000248184428,1.99100006,0],[1-d,8.42936956e-8,0,0])
}

function bomber(set) {
  set(0,-1,'URA0204',[0,0,0],flight)
  const release = [.707106709,.707106829,1.06770180e-7,-1.23634493e-7]
  set(3,0,'TorpedoL',[-3.97401547,.422476888,.362172335],release)
  set(2,0,'TorpedoR',[3.97388577,.422477126,.362172216],release)
}

function bomberWithOffset(set) {
  set(0,-1,'XSA0204',[.000133141875,0,-.543954849],flight)
  set(5,0,'Torpedo',[-.762869477,.873105049,6.09616470],downward)
}

function drone(set) {
  set(0,-1,'XAA0306',[0,0,0],flight)
  set(1,0,'Torpedo_Muzzle',[0,.485630035,-12.7767525],downward)
  set(4,0,'Exhaust',[0,4.93617916,-19.6264648],[2.38418551e-7,1.94707241e-7,1,1.94707241e-7])
}

const batteries = [
  ['Left_Turret01',-135,4,29],
  ['Left_Turret03',-45,6,33],
  ['Right_Turret01',135,1,24],
  ['Right_Turret03',45,3,28],
  ['Left_Turret02',-90,5,30,31,32],
  ['Right_Turret02',90,2,26,27,25],
]

function carrier(set,product) {
  set(0,-1,'UAA0310',[0,0,0],[1-d,8.42936956e-8,0,0])
  const adjust = (base,[w,...xyz]) => product(base,[1+w/1e6,...xyz.map(v => v/1e6)])
  for (const [i,[name,degrees,yaw,tip,first,second]] of batteries.entries()) {
    const azimuth = station.azimuth[i], elevation = station.elevation[i]
    const a = degrees * Math.PI / 360
    const pitch = yaw + 6
    set(yaw,0,name,local(azimuth.origin),adjust([Math.cos(a),0,Math.sin(a),0],azimuth.trim))
    set(pitch,yaw,pitch === 9 ? 'Lug9' : name+'_Barrel',local(elevation.origin),level(elevation.trim))
    if (first === undefined) {
      const { outlet,trim } = station.fixed[i]
      set(tip,pitch,name+'_Muzzle',local(outlet),level(trim))
    } else {
      const row = station.tracking[i-station.fixed.length]
      const rotation = level(row.trim)
      set(tip,pitch,name+'_WepFocus',local(row.aim),rotation)
      set(first,pitch,name+'_Muzzle01',local(row.first),rotation)
      set(second,pitch,name+'_Muzzle02',local(row.second),rotation)
    }
  }
  const h = Math.SQRT1_2
  for (const [i,{ outlet,trim }] of station.depth.entries()) {
    const basis = i ? [h,h,0,0] : [0,0,h,-h]
    set(16+i,0,'Harmonic_Muzzle0'+(i+1),local(outlet),adjust(basis,trim))
  }
}

export const flightWeapons = new Map([
  ['ues0203',[submarine,[-1,0,0,2,3,3,0,0,0,0,0,0,3]]],
  ['uaa0310',[carrier,[-1,0,0,0,0,0,0,1,2,3,4,5,6,0,0,0,0,0,0,0,0,0,0,0,7,8,8,8,9,10,11,11,11,12]]],
  ['ura0204',[bomber,[-1,0,0,0,0,0,0,0,0,0,0]]],
  ['xsa0204',[bomberWithOffset,[-1,0,0,0,0,0]]],
  ['xaa0306',[drone,[-1,0,0,0,0]]],
])

const outer = [
  [[9.228087,.20521416,7.8096695e-6],[.7071067,0,.7071068,0]],
  [[-9.228087,.20521809,7.8096695e-6],[.7071071,3.3717478e-7,-.7071065,-3.3717478e-7]],
  [[-6.5252435,.20521523,6.525251],[.9238795,-1.6514079e-7,-.3826835,-4.3335888e-7]],
  [[6.5252435,.20521706,-6.525235],[.4617484,-1.013905e-7,.88701093,1.013905e-7]],
  [[6.5252423,.20521523,6.5252515],[.92387956,-1.2903122e-7,.38268334,-1.2903122e-7]],
  [[-6.5252435,.20521706,-6.5252356],[.3826832,4.13817e-7,-.9238796,1.0230815e-7]],
]

function carrierTargets(set,product) {
  carrier(set,product)
  for (const [i,[point,q]] of outer.entries())
    set(18+i,0,'Attachpoint0'+(i+3),point.map(x => x/.04),q)
}

export const targetedCarrier = [carrierTargets,flightWeapons.get('uaa0310')[1]]
