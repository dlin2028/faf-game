const u = 2 ** -20
const units = values => values.map(n => n*u)
const suffixes = [4,0,1,2,3]
const wide = ['Med_01','Lrg_01','Med_04','Med_02','Med_05','Lrg_02']
const sides = ['Right','Left']

export function lightCarrierHooks(set) {
  const xs = [10454798,17648.19921875,-10482698,10454662,-10609444,80667.953125]
  const dy = [0,0,4,4.75,.75,.75]
  const dz = [0,680,52,144,0,0]
  for (const [i,key] of wide.entries()) {
    const z = i < 3 ? -36009304 : -56641324
    set(i+41,6,'Attachpoint_'+key,units([xs[i],-1687457+dy[i],z+dz[i]]))
  }
  const half = Math.SQRT2*u/4
  const right = [.707106709,0,.707106829,-0]
  const left = [.707106829,half,-.707106709,-half]
  const points = [
    [5942430,-3004147,-48884.328125],
    [5944446,-3004131.5,15754.6708984375],
    [5943944,-3004141.75,-38510.078125],
    [5943440,-3004132.75,12570.6708984375],
    [5942934,-3004157.75,-12650.3291015625],
  ]
  for (const [i,[x,y,z]] of points.entries()) {
    const offset = i === 2 || i === 3 ? 572 : 574
    const opposite = [-x-offset, i ? y : y-6.75, i ? z : z+104860]
    for (const [j,side] of sides.entries()) {
      const k = 2*i+j
      set(47+k,7+k,side+'_Attachpoint0'+(suffixes[i]+1),units(j ? opposite : points[i]),j ? left : right)
    }
  }
}

function chassis(set) {
  set(0,-1,'URA0104',units([0,20918036,0]),[1-u/16,Math.SQRT2*u/16,0,0])
  const pairs = [[2244256.25,-41413296],[3053125,21048868],[2822059.5,-9090068]]
  for (const [i,n] of [4,2,3].entries())
    set(3+i,0,'Char0'+n,units([287.04541015625,...pairs[i]]),[1,u/2,0,0])
  set(6,0,'Char01',units([40088.546875,-3122296.25,42670800]),[1,u/4,0,0])

  const supports = [
    [3,-4409011,12170807], [4,-5217922.5,-9008289],
    [5,-4986846.5,10864053], [5,-4986851,391678.3125], [5,-4986830.5,-9678764],
  ]
  for (const [i,[parent,y,z]] of supports.entries()) {
    const slot = 7+2*i
    const x = 6952752-523784*suffixes[i]
    set(slot,parent,'Lug'+slot,units([x,y,z]))
    set(slot+1,parent,'Lug'+(slot+1),units([-x,y,z]))
  }
  for (const [i,side,n] of [[18,1,3],[21,-1,3],[23,-1,1]]) {
    set(i,6,'Lug'+i,[side*7,-2,n===1 ? 3 : -3])
    const leg = side === 1 ? 'Right' : 'Left'
    set(i+8,i,'Front_'+leg+'_Leg0'+n+'_B02',[side*1.5,-4,0])
  }
  lightCarrierHooks(set)
  set(17,5,'Back_Up_Turret',units([0,3109973.5,829709]))
  set(25,17,'Lug25',units([-.100830078125,2698232.25,3457781.75]))
  set(57,25,'Back_Up_Turret_Muzzle',units([-286.945953369141,71.8932952880859,4666260]))
  set(24,6,'Front_Down_Turret',units([-40088.546875,-10902897,6940746]),[1,-u/16,0,0])
  set(32,24,'Lug32',units([0,20.3249549865723,5669978.5]))
  set(58,32,'Front_Down_Turret_Muzzle',units([.0009765625,6.37389993667603,10970391]),
    [.999993384,.00363325281,0,0])
}

export const lightCarrier = [chassis,[
  -1,0,0,0,0,0,0,3,3,4,4,5,5,5,5,5,5,5,6,0,0,6,0,6,6,17,18,0,0,21,0,23,24,
  0,0,0,0,0,0,0,0,6,6,6,6,6,6,7,8,9,10,11,12,13,14,15,16,25,32,
]]
