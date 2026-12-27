import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {test} from 'node:test'
import {arms,checkFiles,clip,create,frame,inputs,mesh,project,u,v2} from './fixture.mjs'
import {checkLog,observe,positions} from './study.mjs'
import {differences,pair,qualify} from './lanes.mjs'

const kit = resolve(import.meta.dirname,'synthetic-kit')
const names = ['root','yoke','rail','arm','tip','dock','plain','spur']
const floats = (b,p,n) => Array.from({length:n},(_,i) => b.readFloatLE(p+4*i))

function inspectModel(bytes) {
  assert.equal(bytes.toString('ascii',0,4),'MODL')
  assert.deepEqual(Array.from({length:11},(_,i) => bytes.readUInt32LE(4+4*i)),
    [5,104,1,968,0,48,4232,72,0,0,8])
  const e = 3*2**-20
  const at = i => 104+i*108
  const rest = [0,2,-1,-2-e,-4-2*e,-5-3*e,-5-3*e,-1]
  for (let i=0;i<8;i++) {
    const index = bytes.readUInt32LE(at(i)+92)
    assert.equal(bytes.toString('ascii',index,index+names[i].length+1),names[i]+'\0')
    assert.equal(bytes.readInt32LE(at(i)+96),[-1,0,1,2,3,4,2,1][i])
    const chain = frame.controls(bytes,i)
    const inverse = floats(bytes,at(i),16)
    for (const local of [[0,0,0],[1,0,0],[0,1,0],[0,0,1]]) {
      const point = frame.world([...chain,{local,rotation:[1,0,0,0]}],[0,0,0,1,0,0,0],1).slice(0,3)
      const s = [0,5,6].includes(i) ? 1 : -1
      assert.deepEqual(point,[rest[i]+s*local[0],local[1],(i ? -4 : 0)+s*local[2]])
      for (let axis=0;axis<3;axis++)
        assert.equal(point.reduce((p,n,j) => p+n*inverse[4*j+axis],inverse[12+axis]),local[axis])
    }
  }
  assert.ok(bytes.subarray(at(5),at(5)+64).equals(bytes.subarray(at(6),at(6)+64)))
  for (let i=0;i<48;i++) assert.equal(bytes.readUInt32LE(968+68*i+64),0)
}

function dynamic(bytes,keys,t) {
  const time = t === 9 ? .5 : 1
  return names.map((name,slot) => {
    const chain = frame.controls(bytes,slot)
    if (t > 8 && chain.length >= 3) {
      const spur = name === 'spur'
      const x = chain[2].local[0]
      const start = keys.readFloatLE(spur ? 108 : 80)
      const end = keys.readFloatLE(spur ? 172 : 144)
      const value = Math.fround(start+(end-start)*time)
      const delta = !spur && t > 13 ? 0 : Math.fround(value-x)
      chain[2].local[0] = Math.fround(x+(spur ? 0 : 2)+delta)
    }
    return frame.world(chain,[104,16,80,1,0,0,0],1).slice(0,3)
  })
}

test('new registration, exact inverse binds, isolated clip components and moving T82 chain',async () => {
  const clock = await v2.inputs(project,'clock','U',kit)
  let base
  for (const arm of ['base','spare','load','fine']) {
    const files = await inputs(arm,kit)
    const receipt = JSON.parse(files.get('receipt.json'))
    assert.equal(receipt.clockReceipt,v2.sha256(clock.get('receipt.json')))
    assert.equal(receipt.files.length,13)
    for (const {path,bytes,sha256} of receipt.files) {
      assert.equal(files.get(path).length,bytes)
      assert.equal(v2.sha256(files.get(path)),sha256)
      assert.ok(!path.includes('zbv900'))
      if (!path.startsWith('mount/units/') && path!==v2.script)
        assert.ok(files.get(path).equals(clock.get(path)))
    }
    for (const [id,label] of [['zkt9601','cradle'],['zkt9602','parcel']]) {
      const name = 'mount/units/'+id+'/'+id
      const bp = files.get(name+'_unit.bp').toString()
      assert.equal(bp.split('Transfer '+label).length,3)
      assert.ok(bp.includes('/units/'+id+'/'+id+'_mesh'))
      assert.ok(files.get(name+'_mesh.bp').toString().includes('/units/'+id+'/'+id+'_lod0.scm'))
    }
    const parcel = files.get('mount/units/zkt9602/zkt9602_lod0.scm')
    assert.equal(parcel.readUInt32LE(44),1)
    assert.deepEqual(frame.controls(parcel,0),[{local:[0,0,0],rotation:[1,0,0,0]}])
    const bytes = files.get(mesh), keys = files.get(clip)
    inspectModel(bytes)
    assert.equal(keys.length,200)
    assert.equal(keys.toString('ascii',0,4),'ANIM')
    assert.equal(keys.toString('ascii',32,42),'rail\0spur\0')
    assert.deepEqual([4,8,16,20,24,28].map(p => keys.readUInt32LE(p)),[5,2,2,32,0,44])
    assert.equal(keys.readFloatLE(12),1)
    const ends = {base:[7,7],spare:[7,11],load:[11,7],fine:[7+2**-17,7]}
    for (const [i,x] of [3,3,...ends[arm]].entries())
      assert.deepEqual(floats(keys,[80,108,144,172][i],7),[x,0,0,1,0,0,0])
    for (let t=8;t<=15;t++) {
      const observed = dynamic(bytes,keys,t)
      const prediction = positions(arm,t)
      assert.deepEqual(observed,prediction.points)
      assert.equal(observed[5][0]-observed[6][0],2**-17)
      if (t > 8) assert.deepEqual(prediction.cargo,dynamic(bytes,keys,Math.min(t,12))[5])
    }
    if (!base) base=files
    else {
      assert.deepEqual([...files.keys()].filter(k => !base.get(k).equals(files.get(k))),[clip,'receipt.json'])
      const offsets = [...keys.keys()].filter(i => keys[i]!==base.get(clip)[i])
      assert.deepEqual(offsets,{spare:[174,175],load:[146,147],fine:[144]}[arm])
    }
    global.gc?.()
  }
  await assert.rejects(inputs('unknown',kit),/Unknown/)
  await assert.rejects(inputs('load','relative'),/absolute/)
})

function synthetic(arm) {
  const rows = []
  const print = n => typeof n === 'number' ? Number(n.toPrecision(9)) : n
  const row = (...a) => rows.push('info: D3V1|'+a.map(print).join('|'))
  row(5,'begin',1)
  row(5,'precision',93,93-u,93-2*u,99,99-u)
  for (const [id,entity,x] of [['zkt9601',61,104],['zkt9602',73,120]]) {
    row(5,'spawn',id,x,16,80,1,0,0,0)
    row(5,'born',id,entity,1,x,16,80,-1,0,0,0)
  }
  for (let t=8;t<=15;t++) {
    if (t > 8) row(t,'clock',t===9 ? .5 : 1,t===9 ? .5 : 1,1)
    if (t === 10) row(t,'wake')
    row(t,'owner','zkt9601',61,1,104,16,80,1,0,0,0)
    const {points,cargo} = positions(arm,t)
    for (const [i,p] of points.entries()) row(t,'point',i,names[i],...p,...p)
    row(t,'cargo',73,t>8 && t<=12 ? 'owner' : 'self',...cargo)
    if (t === 8) row(t,'armed',2,1,2,5)
    if (t === 12) row(t,'release',true)
    if (t === 13) row(t,'mask','rail')
  }
  row(15,'end',1)
  return rows.join('\r\n')+'\r\n'
}

test('reject precision loss, wrong motion or identity, lag, stale parent, faults and missing events',() => {
  for (const arm of Object.keys(arms)) assert.equal(checkLog(synthetic(arm),arm).rows,98)
  const good = synthetic('fine')
  for (const [before,after] of [
    ['precision|93|92.9999924','precision|93|93'],
    ['born|zkt9602|73','born|zkt9602|61'],
    ['owner|zkt9601|61','owner|zkt9601|73'],
    ['8|point|6|plain|98.9999924','8|point|6|plain|99'],
    ['9|cargo|73|owner|95','9|cargo|73|owner|99'],
    ['10|cargo|73|owner|92.9999924','10|cargo|73|owner|95'],
    ['10|wake','11|wake'], ['13|mask','12|mask'], ['release|true','release|false'],
    ['13|cargo|73|self','13|cargo|73|owner'],
    ['14|cargo|73|self|92.9999924','14|cargo|73|self|97'],
    ['15|clock|1','15|clock|0.5'],['15|end','15|extra'],
  ]) {
    assert.ok(good.includes(before),before)
    const line = good.split(before)[0].split('\n').length
    assert.throws(() => checkLog(good.replace(before,after),'fine'),new RegExp('line '+line+'[.]'))
  }
  assert.throws(() => checkLog(good,'base'),/10\|point\|2\|rail/)
  assert.throws(() => checkLog(good+'D2V2|junk','fine'),/line 99/)
  assert.throws(() => checkLog(good.slice(0,good.lastIndexOf('info:')),'fine'),/EOF/)
  assert.throws(() => checkLog(good+'warning: callback failed','fine'),/diagnostic/)
  assert.throws(() => checkLog(good,'fine',good),/unrelated/)
})

function streams(arm,changed=null) {
  const ticks = Array.from({length:33},(_,i) => i)
  const initial = 'a'.repeat(16), other = 'b'.repeat(16)
  const digest = t => t === changed ? other : initial
  const states = ticks.map(t => t+' '+digest(t)).join('\n')
  const checks = '0 '+initial.repeat(2)
  const views = ticks.map(t => t+' 0 0 1 0 0 0 '+(initial+' ').repeat(6)+digest(t)).join('\n')
  const entries = ticks.map(t => t+' e 00000049 '+digest(t)).join('\n')
  const role = {arm,...checkLog(synthetic(arm),arm),receipt:'1'.repeat(64),log:'2'.repeat(64),
    clock:{rows:33,setupWait:4,receipt:'3'.repeat(64)},observations:'tagged rows as predicted'}
  return {server:role,reader:{...role},states,checks,replayStates:states+'\n33 '+initial,
    replayChecks:checks,views,entries}
}

test('lane attribution needs full role agreement, stable keys, a silent spare and a one-beat delay',() => {
  const base = pair(streams('base')), load = differences(base,pair(streams('load',8)))
  assert.deepEqual(load.first,[8,8,8])
  assert.deepEqual(load.changes.entry,[{t:8,i:0,key:'e 00000049',parcel:true}])
  for (const key of ['u 00000049','n 00000049','e 0000004a']) {
    const counts = {e:'0 0 1 0 0 0',u:'0 1 0 0 0 0',n:'0 0 0 1 0 0'}
    const wrong = data => pair({...data,views:data.views.replaceAll(counts.e,counts[key[0]]),
      entries:data.entries.replaceAll('e 00000049',key)})
    assert.throws(() => qualify(differences(wrong(streams('base')),wrong(streams('load',8)))),/parcel updates/)
  }
  for (const id of ['4294967296','073','-1',73]) {
    const invalid = streams('load',8)
    invalid.server.parcel = invalid.reader.parcel = id
    assert.throws(() => pair(invalid),/Invalid entity ID/)
  }
  assert.equal(base.tails.states,1)
  qualify(load)
  qualify(differences(base,pair(streams('spare'))))
  const fine = differences(base,pair(streams('fine',9)))
  qualify(fine,load)
  assert.throws(() => qualify(fine),/measured/)
  assert.throws(() => qualify(differences(base,pair(streams('fine',8))),load),/delay/)
  assert.throws(() => qualify(differences(base,pair(streams('spare',8)))),/Spare/)
  assert.throws(() => qualify(differences(base,pair(streams('load',10)))),/publication/)
  for (const field of ['states','views','entries']) {
    const bad = streams('spare'), positive = streams('load',9)
    bad[field] = positive[field]
    if (field === 'states') bad.replayStates = positive.replayStates
    assert.throws(() => qualify(differences(base,pair(bad))),/Spare/)
  }
  const changed = streams('load',9)
  assert.throws(() => differences(base,pair({...changed,entries:changed.entries.replace('49','4a')})),/key at 0/)
  const wrong = arm => {
    const raw = streams(arm,arm==='base' ? null : 9)
    return pair({...raw,entries:raw.entries.replaceAll('00000049','0000003d')})
  }
  assert.throws(() => qualify(differences(wrong('base'),wrong('load'))),/parcel/)
  assert.throws(() => pair({...changed,replayChecks:'0 '+'c'.repeat(32)}),/Check disagreement/)
  assert.throws(() => pair({...changed,replayStates:streams('base').states}),/State disagreement at 9/)
  assert.throws(() => pair({...changed,entries:changed.entries.split('\n').slice(1).join('\n')}),/Entry count/)
  assert.throws(() => pair({...changed,reader:streams('base').reader}),/Role disagreement/)
})

function clockRows() {
  const events = []
  const add = (t,name,id,n) => events.push([t,['D2V2',name,t,id,n].join('|')])
  add(5,'begin','clock',0)
  for (const start of [5,11]) {
    for (const n of start === 5 ? [2,3,4,5] : [2,3,4,5,7]) {
      add(start,'start',start,n)
      add(start+n-1,'finish',start,n)
    }
  }
  for (let i=1;i<=13;i++) add(5+i,'pulse','clock',i)
  add(18,'end','clock',13)
  return events.sort(([a],[b]) => a-b).map(([,row]) => row).join('\n')
}

if (process.env.T96_SCRATCH) test('isolated disk generation, exact inventory, prior clock and synthetic log',async () => {
  const dir = mkdtempSync(join(process.env.T96_SCRATCH,'offline-'))
  const trial = join(dir,'trial'), clock = join(dir,'clock')
  const log = join(dir,'synthetic.log'), timing = join(dir,'clock.log')
  writeFileSync(log,synthetic('base'),{flag:'wx'})
  writeFileSync(timing,clockRows(),{flag:'wx'})
  const files = await inputs('base',kit)
  create(trial,kit,files)
  checkFiles(trial,files)
  assert.throws(() => create(trial,kit,files),{code:'EEXIST'})
  assert.throws(() => checkFiles(trial,new Map(files).set(mesh,Buffer.from('bad'))),/Changed input/)
  assert.throws(() => checkFiles(trial,new Map(files).set('missing',Buffer.alloc(0))),/Missing input/)
  const receipt = JSON.parse(files.get('receipt.json'))
  create(clock,kit,await v2.inputs(project,'clock','U',kit))
  global.gc?.()
  const checked = await observe(receipt,log,clock,timing)
  assert.equal(checked.rows,98)
  assert.equal(checked.clock.rows,33)
  assert.equal(checked.clock.setupWait,4)
  await assert.rejects(observe({...receipt,clockReceipt:'wrong'},log,clock,timing),/same-kit/)
  await assert.rejects(observe(receipt,log,clock,log),/Mixed clock/)
})
