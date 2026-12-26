import assert from 'node:assert/strict'

export function limits(group, members) {
  assert.ok(members.length > 0)
  const scale = Number(group.uniform_scale)
  assert.ok(Number.isFinite(scale) && scale > 0)
  return ['x','z'].map(axis => {
    const physical = Number(group['size_'+axis])
    const footprint = Number(group['footprint_'+axis])
    const widths = members.map(m=>Number(m['footprint_'+axis]))
    assert.ok(Number.isFinite(physical) && physical > 0)
    assert.ok([footprint,...widths].every(v=>Number.isInteger(v) && v>0))
    const span = Math.min(physical,footprint) - Math.max(...widths)
    assert.ok(span>0)
    const radius = span/(2*scale)
    assert.ok(Number.isFinite(radius) && radius>0)
    return radius
  })
}

// Link the ordinary model path to a complete, measured family before building.
// Slot names, direction, surface design and file writing stay in the generator.
export function plan(model, count, slots, facts) {
  assert.ok(Number.isInteger(count) && count>0 && model.endsWith('_lod0.scm'))
  const byId = new Map(facts.map(row=>[row.blueprint,row]))
  assert.equal(byId.size,facts.length)
  const group = byId.get(model.replace(/_lod0\.scm$/,'_prop.bp'))
  assert.ok(group)
  const ordered = slots.filter(s=>s.model===model)
  assert.equal(ordered.length,count)
  const children = ordered.map((slot,i)=>{
    assert.equal(Number(slot.index),i+1)
    const row = byId.get(slot.spawned_blueprint)
    assert.ok(row && row!==group)
    return row
  })
  for (const row of [group,...children]) {
    for (const key of ['size_x','size_z','footprint_x','footprint_z','uniform_scale']) {
      const v = row[key]
      assert.ok((typeof v==='string' || typeof v==='number') && Number.isFinite(+v) && +v>0)
    }
  }
  const extent = limits(group, children)
  return ordered.map((_,i)=>band(i+1, count, extent))
}

export function band(i, count, extents) {
  assert.ok(Number.isInteger(i) && Number.isInteger(count) && i>=1 && i<=count)
  assert.ok(extents.length===2 && extents.every(v=>Number.isFinite(v) && v>0))
  const radius = Math.sqrt((i-.5)/count)
  return extents.map(v=>v*radius)
}
