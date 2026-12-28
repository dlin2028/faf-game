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

export const defenses = new Map([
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
    const name = linked?.get(i)?.name ?? source
    if (bone.i !== i || bone.parent !== parents[i] || bone.name !== name)
      throw Error('Invalid defense attachment on ' + id + ' at ' + i)
  }
}
