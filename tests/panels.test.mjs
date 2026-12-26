import {test} from 'node:test'
import assert from 'node:assert/strict'
import {edition,changesBetween} from '../spec/forms/editions.mjs'

const markers = {
  uaa0304: { 4: 'Left_Contrail' },
  uea0302: { 2: 'Contrail_Left' },
  uea0304: { 7: 'Projectile02' },
  ura0203: { 4: 'Exhaust_Right' },
  ura0204: { 5: 'Contrail_GunL' },
  url0309: { 4: 'Buildpoint_Left' },
  xsa0104: { 36: 'Exhaust', 38: 'Left_Turret_Barrel_Muzzle02', 40: 'Right_Turret_Barrel_Muzzle02' },
  xsa0202: { 1: 'Bomb_Muzzle' },
  xsa0203: { 8: 'Left_Muzzle02', 10: 'Right_Muzzle02' },
  xsa0204: { 2: 'Contrail_R' },
  xsa0303: { 3: 'Contrail_Left' },
  xsa0304: { 1: 'Left_Exhaust' },
  xsl0309: { 6: 'Turret_Muzzle' }
}

const toRows = data => data.trimEnd().split('\n').map(line=>JSON.parse(line))

test('each converted marker leaves other pivots in place and releases only its own static parts',()=>{
  const base = edition('sim-22')
  const candidate = edition('sim-24')
  const changed = toRows(changesBetween(base,candidate))
  const previous = new Map(toRows(base.meshes).map(r=>[r.path,r]))
  const expected = Object.keys(markers).map(id=>'/units/'+id+'/'+id+'_lod0.scm')
  assert.deepEqual(changed.map(r=>r.path),expected)
  const owners = {beam:6,block:4,round:5,plate:5}
  const moved = {}
  for (const record of changed) {
    const {path,joints} = record
    const id = path.split('/')[2]
    const original = previous.get(path)
    for (const [i,name] of Object.entries(markers[id])) {
      assert.equal(original.joints[i][0],'Lug'+i)
      assert.equal(joints[i][0],name)
      original.joints[i]=joints[i]
    }
    for (const part of original.parts) {
      const at = owners[part[0]]
      assert.ok(at,path)
      const slot=part[at]
      if (markers[id][slot]) {
        const tag = id+'/'+slot
        moved[tag]=(moved[tag]??0)+1
        part[at]=0
      }
    }
    assert.deepEqual(record,original,path)
  }
  assert.deepEqual(moved,{
    'uea0302/2':4,'ura0203/4':4,'xsa0202/1':10,'xsa0203/8':5,
    'xsa0204/2':5,'xsa0303/3':5,'xsa0304/1':5,'xsl0309/6':6
  })
})
