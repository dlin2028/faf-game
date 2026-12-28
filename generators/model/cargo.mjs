const u = 2 ** -20

const small = {
  y: [4,-4,-1,-1.5,1,-2,-4],
  z: [29757232,17214736,4346589.5,-8574891,-21525306,-34092212,-47000660],
}
const heavy = {
  y: [0,-3,1.5,-.5,-4,-2],
  z: [23387352,10683937,-2195610.5,-14895072,-27819760,-40632312],
}
const wide = [-21388474,-12219724,12222063,21390810]
const narrow = [-16804100,16806438]

function facing(slot, column) {
  if (slot >= 78) return [1,3*u/4,-3*u*u/16,u/4]
  if (slot === 44 || slot === 69) return [.707106948,-4.21608748e-9,-.70710659,4.21608748e-9]
  if (column%2) return [.707107246,-5.7179551e-7,.707106292,-5.7179551e-7]
  return [.707107186,-1.72803453e-7,-.707106352,1.72803453e-7]
}

export function cargoPoints(set) {
  function grid(start, size, xs, { y, z }) {
    const total = xs.length*y.length
    for (const [column,x] of xs.entries()) {
      for (const [row,dy] of y.entries()) {
        const offset = column*y.length + row
        const slot = start + offset
        const trim = slot === 39 || slot === 46 ? 1 : slot === 53 || slot === 77 ? 2 : 0
        const name = 'Attachpoint_'+size+String(total-offset).padStart(2,'0')
        set(slot,0,name,[(x-trim)*u,(7324096+dy)*u,z[row]*u],facing(slot,column))
      }
    }
  }
  grid(26,'Small',wide,small)
  grid(54,'Med',wide,heavy)
  grid(78,'Lrg',narrow,heavy)
}

export function cargoClamps(light = false) {
  const clamps = []
  for (const width of light ? [2,3] : [1,2,3]) {
    const rows = (width === 3 ? 4 : 2)/(light ? 2 : 1)
    for (let j=0; j<rows; j++) {
      for (let i=0; i<width; i++)
        clamps.push({ i: 0, p: [(i-(width-1)/2)*.24,-.31,((j+.5)/rows-.5)*.72] })
    }
  }
  return clamps
}
