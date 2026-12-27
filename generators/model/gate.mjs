const c = Math.SQRT1_2
const d = 2 ** -24
const r = Math.fround(-Math.sin(Math.fround(Math.PI)))
const rows = [
  [-20.57956,-.016737],
  [-.26706,.069421],
  [20.29631,.060701],
]

function assemble(set) {
  set(0,-1,'URB0304',[0,.65,0],[c,-c,0,0])
  for (const [row,[y,v]] of rows.entries()) {
    const gate = row + 2
    set(gate,0,'Lug'+gate,[.486488,y,12.61859],[1,-r,-2*r*r,2*r*r*r])
    for (const [side,name] of ['Right','Left'].entries()) {
      const pivot = 6 + 4*row + side
      const middleRight = pivot === 10
      const joint = middleRight ? [18.299021,.04641,14.68138]
        : [side ? -18.10526 : 18.114195,.04641,10.67496]
      set(pivot,gate,'Lug'+pivot,joint,pivot === 7 ? undefined : [1,-r,0,0])
      const point = 25 + 2*row + side
      const x = middleRight ? -3.604491 : side ? 3.366746 : -3.419666
      const k = side ? (row ? 2 : -1) : 3
      const sign = side ? 1 : -1
      set(point,pivot,'Gate0'+(row+1)+'_'+name+'_FX',
        [x,v-side*.000535,middleRight ? -3.855059 : .151355],
        [.5+k*d,.5,sign*(.5-k*d),sign*.5])
    }
  }
}

export const gateLaunch = [
  assemble, [-1,0,0,0,0,0,2,2,0,0,3,3,0,0,4,4,0,0,0,0,0,0,0,0,0,6,7,10,11,14,15],
]
