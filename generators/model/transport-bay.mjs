import controls from '../../spec/inventory/uea0104-transport.json' with { type:'json' }

function configure(set) {
  for (const [slot,parent,name,point,rotation] of controls.frames)
    set(slot,parent,name,point.map(x => x/controls.scale),rotation)
}

const parents = [-1,...Array(30).fill(0),5,0,0,0,0,10,0,0,27,0,0,30,
  ...Array(23).fill(0),31,31,8,9,36,39,39,28,29,42]
for (const [slot,parent] of controls.frames) parents[slot] = parent

export const heavyCarrier = [configure, parents]

export function prepareBay(bones) {
  if (bones.length !== controls.slots) throw Error('Unexpected heavy carrier size')
  for (const [slot,,name] of controls.frames) {
    const b = bones[slot]
    if (b.name !== name && (b.name !== 'Lug'+slot || b.role || b.external))
      throw Error('Occupied carrier control '+slot)
    b.name = name
  }
}

export function takeoff({ id,bones },frames,duration) {
  const timing = controls.takeoff
  if (id !== 'uea0104' || frames !== timing.frames || duration !== timing.duration)
    throw Error('Invalid carrier takeoff')
  return controls.frames.map(([slot,parent,name]) => {
    const b = bones[slot]
    if (b.name !== name || b.parent !== parent) throw Error('Invalid takeoff binding '+slot)
    const shift = timing.corrections[slot]
    const p = shift ? b.local.map((x,i) => Math.fround(x+shift[i])) : b.local
    const pose = [...p,...b.rotation]
    return { name,sample:() => pose }
  })
}
