import constraints from '../../spec/inventory/active-mounts.json' with { type: 'json' }

const sources = {
  ueb1301: { vacant:[] },
  uas0302: { vacant:[12,13] },
  xas0306: { vacant:[5,6,7,8], other:{9:'Lug9',10:'Lug10'} },
  xsl0303: {
    vacant:[4,6], previous:{5:0,7:2,13:1,14:3},
    other:{8:'Lug8',9:'Lug9',10:'Exhaust_Center',12:'Lug12'},
  },
  xeb2306: { vacant:[3,4,5], previous:{6:2} },
  urb2104: { vacant:[4,6], previous:{5:3}, other:{2:'Floatation'} },
  xel0306: { vacant:[4], previous:{11:0,12:0,13:0} },
}

function layout(id) {
  const { frames, slots, scale } = constraints[id]
  const unit = id === 'xsl0303' ? Math.fround(scale) : scale
  const parents = Array(slots).fill(0)
  for (const [i,parent] of frames) parents[i] = parent
  function configure(set) {
    for (const [i,parent,name,point,orientation] of frames)
      set(i,parent,name,point.map(x => x/unit),orientation)
  }
  return [configure,parents]
}

export const mounts = new Map(Object.keys(sources).map(id => [id,layout(id)]))

export function checkMounts({ id,bones },points,linked = false) {
  const { vacant,previous,other } = sources[id]
  const parents = mounts.get(id)[1]
  if (bones.length !== parents.length) throw Error('Wrong mount count on ' + id)
  for (const [i,bone] of bones.entries()) {
    const empty = !linked && vacant.includes(i)
    const parent = linked ? parents[i] : empty ? 0 : previous?.[i] ?? parents[i]
    const name = empty ? 'Lug'+i : points.get(i)?.name ?? other?.[i] ?? 'Lug'+i
    if (bone.i !== i || bone.parent !== parent || bone.name !== name)
      throw Error('Invalid mount on ' + id + ' at ' + i)
  }
}
