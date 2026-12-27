const u = 2 ** -20
const e = u/16
const f = Math.fround
const up = [1-e,Math.SQRT2*e,0,0]
const units = v => v.map(value => value*u)

function gunship(set) {
  set(0,-1,'UEA0305',[0,0,5.69052267],up)
  const height = .024*5, center = f(5.69052267)
  set(1,0,'Jet_Back',[0,height,-.261*12-center])
  set(5,0,'Jet_Front',[0,height,.217*12-center])
  for (const [i,sign] of [-1,1].entries())
    set(6+i,1,'Lug'+(6+i),[sign*.181*10,0,0])
  for (const [i,n] of [5,6,7,8,2,1,4,3].entries()) {
    const side = n%4 === 1 || n%4 === 2 ? -1 : 1
    const x = side*.181 + (n%2 ? -.02 : .02)
    set(11+i,i < 4 ? 1 : 5,'Exhaust0'+n,[x*10,0,-.206*12])
  }
  set(2,0,'Turret_Up',[.00183501618,4.58707952,-1.625-4*e],[1,-1.26822631e-22,0,0])
  set(8,2,'Turret_Up_Barrel',[2.85198247e-8,.240052879,-2.11000653e-7])
  const a = -4.37113847e-8
  for (const i of [0,1]) {
    const pair = '0'+(i+1)
    const position = [(2*i-1)*.87,.932954311,-6.13420486]
    const joint = [(-5477+5677*i)*e,.0297799092-8*i*e,1.77779198-2*i*e]
    const point = [(-134009+265231*i)*e,-.0725866556-2.5*i*e,.719656765+4*i*e]
    const axis = i ? [1,-4.37113634e-8,4*e-2**-46,-2.82129974e-7] : [1,-4.37114132e-8,4*e,-1.0421613e-14]
    set(3+i,0,'Turret_Down_'+pair,position)
    set(9+i,3+i,'Turret_Down_Barrel_'+pair,joint)
    set(21+i,9+i,'Turret_Down_Muzzle_'+pair,point,axis)
    const upper = [(1535878.75-3126946.5*i)*e,(-474763.625+.375*i)*e,2.1714046]
    set(19+i,8,'Turret_Up_Muzzle_0'+(2-i),upper,[1,a,4*e,a])
  }
}

export function shuttlePoints(set) {
  const width = 4579131.5
  for (const [i,suffix] of ['Med_01','Lrg_02','Med_03'].entries()) {
    const point = [(1-i)*width,-899277.3125,-15375554]
    set(23+i,1,'Attachpoint_'+suffix,units(point),[1,0,-4*e,0])
  }
  const h = f(Math.SQRT1_2), k = f(2*Math.SQRT2*e)
  const rows = [
    [22,21,1,-899277.5625,-10163113,2,1,2],
    [19,20,0,8208254,-199431.203125,3,2,2],
    [26,27,2,-1231028,16804960,3,2,3],
  ]
  for (const [i,[left,right,parent,y,z,w,m,q]] of rows.entries()) {
    const offset = parent ? 0 : 253
    const suffix = '_Attachpoint_sml_0'+(i+1)
    set(left,parent,'Left'+suffix,units([offset+width,y,z]),[h-e,k,h+e,k])
    set(right,parent,'Right'+suffix,units([offset-width+1-i,y,z]),[h+w*e,m*k,-h+q*e,-m*k])
  }
}

function transport(set) {
  set(0,-1,'UEA0107',[-253*u,0,0],up)
  set(1,0,'Head',units([253,9107528,20305958]))
  set(2,0,'Tail',units([253,9439283,-27391890]),[1,-e*(1-e),0,0])
  for (const [i,leg] of [5,6,8,9].entries()) {
    const side = i === 0 || i === 3 ? -1 : 1
    const rear = i >= 2
    const support = rear ? 2 : 1
    const engine = [3,4,7,10][i]
    const bracket = [11,12,15,18][i]
    const end = (rear ? 'Back_' : 'Front_')+(side < 0 ? 'Right_' : 'Left_')
    set(leg,support,'Lug'+leg,[side*5.75,-4,rear ? -5.5 : 8])
    set(leg+8,leg,'Lug'+(leg+8),[0,-4,rear ? 3.5 : -3.5])
    set(engine,support,end+'Engine',[-side*7.36,.35,rear ? 2 : .5])
    set(bracket,engine,'Lug'+bracket,[0,.5,-1.5])
    set(28+i,bracket,end+'Exhaust',[0,.5,-2])
  }
  shuttlePoints(set)
}

export const gunshipLayout = [gunship,[-1,0,0,0,0,0,1,1,2,3,4,1,1,1,1,5,5,5,5,8,8,9,10]]
export const shuttle = [transport,[
  -1,0,0,1,1,1,1,2,2,2,2,3,4,5,6,7,8,9,10,0,0,1,1,1,1,1,2,2,11,12,15,18,
]]

export function landing({ id,bones },frames) {
  if (id !== 'uea0107' || frames !== 56) throw Error('Unexpected shuttle landing')
  return bones.slice(0,28).map(({ i,name,local,rotation }) => {
    const foot = [13,14,16,17].includes(i)
    const engine = [3,4,7,10].includes(i)
    return {
      name,
      sample(t) {
        const folded = t*t*(3-2*t)
        if (foot) return [local[0],local[1]+5.25*folded,local[2],...rotation]
        if (engine) {
          const tilt = -.21*folded
          return [...local,Math.cos(tilt),Math.sin(tilt),0,0]
        }
        return [...local,...rotation]
      },
    }
  })
}
