import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { maps, scenarios, describeField, fieldDirectory } from '../generators/maps.mjs'

const reference = resolve(import.meta.dirname,'../spec/reference')
const subset = ['relay_plain','relay_selenic_reaches','silence_ridge','zephyr_shelf'].map(id=>scenarios.find(m=>m.id===id))

test('the field directory comes from the exact inputs used to emit each scenario', () => {
  const fields=[]
  const images=new Map(maps(reference,subset,row=>fields.push(row)))
  const bytes=fieldDirectory(subset,fields)
  const directory=JSON.parse(bytes)
  assert.equal(directory.format,1)
  assert.deepEqual(directory.fields,fields)
  assert.equal(fields.length,4)
  assert.equal(fields[0].series,'Relay')
  assert.deepEqual(fields[0].starts,[[1,48,128],[2,208,128]])
  assert.deepEqual(fields[0].mass[0],[38.5,122.5])
  assert.equal(fields[1].wet,true)
  assert.equal(fields[2].mass.length,16)
  assert.equal(fields[2].series,'Atlas')
  assert.equal(fields[3].wet,false)
  assert.ok(!/SCMP_|X1MP_|[\\\/]/i.test(bytes.toString()))
  assert.equal(bytes.at(-1),10)
  for (const [i,field] of fields.entries()) {
    const {scenarioFile,slots,id,title}=subset[i]
    const path=scenarioFile.replace('_scenario.lua','.scmap')
    const data=images.get(path)
    assert.equal(data.readFloatLE(16),field.side)
    assert.equal(field.slots,slots)
    assert.equal(field.id,id)
    assert.equal(field.title,title)
    for(const [,x,z] of field.starts) assert.ok(x>0&&x<field.side&&z>0&&z<field.side)
    const prefix=24+2*(title.length+1)
    assert.equal(data.readUInt32LE(prefix),0)
    assert.equal(data.readUInt32LE(prefix+4),262272)
    assert.equal(data.toString('ascii',prefix+8,prefix+12),'DDS ')
    assert.equal(data.readUInt32LE(prefix+8+12),256)
    assert.equal(data.readUInt32LE(prefix+8+16),256)
  }
  assert.throws(()=>fieldDirectory(subset,fields.slice(1)),/count/)
  for (const patch of [{id:'wrong'},{title:'Other'},{slots:5}]) {
    assert.throws(()=>fieldDirectory(subset,[{...fields[0],...patch},...fields.slice(1)]),/differ/)
  }
})

test('keep army labels in scenario order and reject missing, duplicated or off-field positions', () => {
  const base={id:'road',title:'Road',description:'A test.',cells:[256,256],starts:[['ARMY_2',10,15,30],['ARMY_1',210,15,10]],
    mass:[],hydrocarbon:[],water:false}
  assert.deepEqual(describeField(base).starts,[[2,10,30],[1,210,10]])
  for(const patch of [{cells:[256,512]},{starts:[...base.starts,base.starts[0]]},
    {mass:[['Mass',-5,0,10]]},{starts:[['ARMY_0',5,0,0],base.starts[0]]},
    {hydrocarbon:[['Hydrocarbon',0,0,Infinity]]},{mass:[['Mass']]}]) {
    assert.throws(()=>describeField({...base,...patch}),/Invalid/)
  }
})
