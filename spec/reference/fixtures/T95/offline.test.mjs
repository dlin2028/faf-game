import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {test} from 'node:test'
import {expected,frame,headings,inputs,meshPath,origin,project,v2} from './fixture.mjs'
import {checkLog} from './observe.mjs'
import {checkFiles,create,observe} from './study.mjs'

const kit = resolve(import.meta.dirname,'synthetic-kit')
const I = [1,0,0,0]
const coord = [0,0,0]
const exact = (file,at,n) => Array.from({length:n},(_,i) => file.readFloatLE(at+4*i))

function inspect(mesh,clock) {
  assert.equal(mesh.toString('ascii',0,4),'MODL')
  assert.deepEqual(Array.from({length:11},(_,i) => mesh.readUInt32LE(4+4*i)),
    [5,116,1,1088,0,24,2720,36,0,0,9])
  assert.equal(mesh.length,2792)
  assert.ok(mesh.subarray(1088).equals(clock.subarray(clock.readUInt32LE(16))))
  const parents = [-1,0,0,0,3,0,5,0,7]
  const point = slot => 116+108*slot
  let label = 64
  for (const {slot,name} of expected('level')) {
    const at = point(slot)
    assert.equal(mesh.readUInt32LE(at+92),label)
    assert.equal(mesh.toString('ascii',label,label+name.length+1),name+'\0')
    label += name.length+1
    assert.equal(mesh.readInt32LE(at+96),parents[slot])
    const chain = frame.controls(mesh,slot)
    const inverse = exact(mesh,at,16)
    assert.ok(inverse.every(Number.isFinite))
    for (const local of [coord,[1,0,0],[0,1,0],[0,0,1]]) {
      const world = frame.world([...chain,{local,rotation:I}],[...coord,...I],1)
      for (let i=0;i<3;i++) {
        const restored = world.slice(0,3).reduce((sum,v,j) => sum+v*inverse[4*j+i],inverse[12+i])
        assert.ok(Math.abs(restored-local[i]) <= 0.00004,'Inverse bind ' + name)
      }
    }
  }
  for (const slot of [4,6]) {
    assert.ok(mesh.subarray(point(2),point(2)+64).equals(mesh.subarray(point(slot),point(slot)+64)))
  }
  assert.deepEqual(exact(mesh,point(7)+76,4),[Math.SQRT1_2,Math.SQRT1_2,0,0].map(Math.fround))
}

function challenge(mesh,phase) {
  const owner = [...origin,...headings[phase]]
  const results = expected(phase).map(({slot,xyz}) => {
    const found = frame.world(frame.controls(mesh,slot),owner,1).slice(0,3)
    assert.deepEqual(found,xyz)
    return found
  })
  const u = 2**-17, v = 2**-19
  const delta = {level:[u,v,u],oblique:[0,v,u],reserve:[0,v,0]}
  assert.deepEqual(results[4],results[2])
  assert.deepEqual(results[2].map((x,i) => x-results[6][i]),delta[phase])
  const chain = frame.controls(mesh,8)
  const link = chain.pop()
  const normalized = frame.world([link],frame.world(chain,owner,1),1)
  const other = {level:1.1249990463256836,oblique:1.125,reserve:1.1249980926513672}
  assert.equal(normalized[1],other[phase])
  if (phase !== 'oblique') assert.notEqual(results[8][1],normalized[1])
  if (phase === 'oblique') {
    const [w,,y] = headings.oblique, s = Math.fround(Math.SQRT1_2)
    const reversed = [w*s,w*s,y*s,y*s].map(Math.fround)
    const swapped = frame.world([link],[...results[7],...reversed],1)
    assert.deepEqual(swapped.slice(0,3),[80.23999786376953,21.825000762939453,88.7699966430664])
    assert.notDeepEqual(swapped.slice(0,3),results[8])
  }
}

test('V2 clock sources isolate the new script and mesh. T82 separates the frozen alternatives', async () => {
  const clock = await v2.inputs(project,'clock','U',kit)
  const prior = JSON.parse(clock.get('receipt.json'))
  assert.equal(prior.format,'D2V2')
  let previous
  for (const phase of ['level','oblique','reserve']) {
    const files = await inputs(phase,kit)
    assert.deepEqual([...files.keys()],[...clock.keys()])
    assert.deepEqual([...files.keys()].filter(k => !files.get(k).equals(clock.get(k))),
      [v2.script,meshPath,'receipt.json'])
    const receipt = JSON.parse(files.get('receipt.json'))
    assert.equal(receipt.clockReceipt,v2.sha256(clock.get('receipt.json')))
    assert.equal(receipt.phase,phase)
    assert.equal(receipt.format,'D1V1')
    for (const {path,bytes,sha256} of receipt.files) {
      assert.equal(files.get(path).length,bytes)
      assert.equal(v2.sha256(files.get(path)),sha256)
    }
    const mesh = files.get(meshPath)
    inspect(mesh,clock.get(meshPath))
    challenge(mesh,phase)
    const body = files.get(v2.script).toString()
    assert.doesNotMatch(body, /@[A-Z]+@|Animator|Attach|Slider|Warp|Issue/)
    const heading = headings[phase].join(', ')
    const invariant = body.replace("local phase = '" + phase + "'",'').replace('local w, i, j, k = ' + heading,'')
    if (previous) {
      assert.ok(previous.mesh.equals(mesh))
      assert.equal(invariant,previous.invariant)
    }
    previous = {mesh,invariant}
    global.gc?.()
  }
  await assert.rejects(inputs('unknown',kit),/Unknown heading/)
  await assert.rejects(inputs('level','relative'),/absolute/)
})

function synthetic(phase,reverse = false) {
  const rows = []
  const print = n => typeof n === 'number' ? Number(n.toPrecision(9)) : n
  const row = (tick,...fields) => rows.push('sample D1V1|' + [tick,phase,...fields].map(print).join('|'))
  const q = headings[phase]
  const actor = ['zbv9000',73,1,64,16,96,...q.map(x => reverse ? -x : x)]
  row(5,'begin',1)
  row(5,'precision',67,67+2**-17,19,19+2**-19,92,92+2**-17)
  row(5,'spawn','zbv9000',64,16,96,...q)
  row(5,'born',...actor)
  for (let t=8;t<=12;t++) {
    row(t,'owner',...actor)
    for (const {slot,name,xyz} of expected(phase)) row(t,'point',slot,name,...xyz,...xyz)
  }
  row(12,'end',1)
  return rows.join('\r\n') + '\r\n'
}

test('reject the first missed tick, lost precision, wrong actor, selector or single changed component', () => {
  for (const p of Object.keys(headings)) {
    assert.equal(checkLog(synthetic(p),p).rows,55)
    assert.equal(checkLog(synthetic(p,true),p).rows,55)
  }
  const good = synthetic('level')
  for (const [before,after,line] of [
    ['precision|67|67.0000076','precision|67|67',2],
    ['born|zbv9000|73|1|64','born|zbv9000|73|1|65',4],
    ['8|level|owner','7|level|owner',5],
    ['owner|zbv9000|73','owner|zbv9000|71',5],
    ['axis|64|16|101','root|64|16|101',7],
    ['direct|67.0000076','direct|67.0000075',8],
    ['padded|67.0000076','padded|67',10],
    ['split|67|19|92|67','split|67|19|92|67.0000076',12],
    ['split|67|19|92','split|67.0000076|19.0000019|92.0000076',12],
    ['split|67|19|92','split|67|NaN|92',12],
    ['tip|77|1.12500095','tip|77|1.12499905',14],
    ['12|level|end','12|level|begin',55],
  ]) {
    assert.ok(good.includes(before))
    assert.throws(() => checkLog(good.replace(before,after),'level'),new RegExp('line ' + line + '\\.'))
  }
  const turn = synthetic('oblique')
  assert.throws(() => checkLog(turn.replace('tip|61.8799973','tip|80.2399979'),'oblique'),/line 14\./)
  assert.throws(() => checkLog(turn.replace('0.600000024','-0.600000024'),'oblique'),/line 3\./)
  assert.throws(() => checkLog(good+'D2V2|junk','level'),/line 56\./)
  assert.throws(() => checkLog(good+good,'level'),/line 56\./)
  assert.throws(() => checkLog(good.split('sample D1V1|12|level|end')[0],'level'),/EOF/)
  assert.throws(() => checkLog(good+'warning'+': callback failed','level'),/diagnostic/)
  assert.throws(() => checkLog(good,'level',turn),/unrelated control/)
  assert.throws(() => checkLog(turn,'level'),/line 1\./)
})

function fakeClock() {
  const ticks = []
  function add(event,tick,label,n) { ticks.push({tick,text:['D2V2',event,tick,label,n].join('|')}) }
  add('begin',5,'clock',0)
  for (const start of [5,11]) {
    for (const n of start === 5 ? [2,3,4,5] : [2,3,4,5,7]) {
      add('start',start,start,n)
      add('finish',start+n-1,start,n)
    }
  }
  for (let n=1;n<=13;n++) add('pulse',5+n,'clock',n)
  add('end',18,'clock',13)
  return ticks.sort((a,b) => a.tick-b.tick).map(row => row.text).join('\n')
}

if (process.env.D1_SCRATCH) test('check a synthetic file round trip and reject wrong clock provenance', async () => {
  const dir = mkdtempSync(join(process.env.D1_SCRATCH,'synthetic-'))
  const trial = join(dir,'trial'), clock = join(dir,'clock')
  const log = join(dir,'rows.txt'), timing = join(dir,'pulses.txt')
  writeFileSync(log,synthetic('level'),{flag:'wx'})
  writeFileSync(timing,fakeClock(),{flag:'wx'})
  const files = await inputs('level',kit)
  create(trial,kit,files)
  checkFiles(trial,files)
  assert.throws(() => create(trial,kit,files),{code:'EEXIST'})
  assert.throws(() => checkFiles(trial,new Map(files).set(meshPath,Buffer.from('bad'))),/Changed input/)
  assert.throws(() => checkFiles(trial,new Map(files).set('absent',Buffer.alloc(0))),/Missing input/)
  const receipt = JSON.parse(files.get('receipt.json'))
  create(clock,kit,await v2.inputs(project,'clock','U',kit))
  global.gc?.()
  const checked = await observe('level',receipt,log,clock,timing)
  assert.equal(checked.rows,55)
  assert.equal(checked.clock.rows,33)
  assert.equal(checked.clock.setupWait,4)
  await assert.rejects(observe('level',{...receipt,clockReceipt:'wrong'},log,clock,timing),/same-kit/)
  await assert.rejects(observe('level',receipt,log,clock,log),/Mixed D1/)
  const wrong = join(dir,'wrong.txt')
  writeFileSync(wrong,fakeClock().replace('finish|8|5|4','finish|9|5|4'),{flag:'wx'})
  await assert.rejects(observe('level',receipt,log,clock,wrong),/clock discrepancy/)
})
