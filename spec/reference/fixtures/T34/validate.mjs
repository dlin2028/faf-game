import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'

const scenes = ['front','idle','turnplus','turnminus','reverse','power','shift','oblique']
const arms = ['reference','f6']
const beats = [53,54,55,70,100]
const entities = {commander:'00000000',beam:'50000000'}
const components = ['x','y','z','qw','qx','qy','qz']
const bits = components.map(k=>k+'_bits')
const streams = ['state','checks','views','entries']
const headers = {
  metadata: 'name sha256',
  passes: 'case arm stop replay scenario script read registry focus army clean ordinary packet state checks views entries bad_checks first_build',
  snapshots: ['case arm beat role entity building present update',...components,...bits].join(' '),
  intervals: 'case stream rows first last count',
  changes: ['case beat role building state entry absent',...components,'position orientation digest_only'].join(' ')
}
const source = file=>readFileSync(new URL(file,import.meta.url),'utf8')
const sha = v=>createHash('sha256').update(v).digest('hex')
const count = values=>values.reduce((s,v)=>s+Number(v),0)
function rows(raw,header) {
  const [names,...lines] = raw.trimEnd().split('\n')
  if (header) assert.equal(names,header.replaceAll(' ','\t'),'columns')
  const keys = names.split('\t')
  return lines.map(s=>{
    const values=s.split('\t')
    assert.equal(keys.length,values.length,'row shape')
    return Object.fromEntries(keys.map((k,i)=>[k,values[i]]))
  })
}
function index(data,...keys) {
  const m = new Map()
  for (const row of data) {
    const key = keys.map(k=>row[k]).join(' ')
    assert(!m.has(key),'duplicate '+key)
    m.set(key,row)
  }
  return (...fields)=>{
    const key=fields.join(' ')
    assert(m.has(key),'missing '+key)
    return m.get(key)
  }
}
function validateSnapshot(r,id,building) {
  assert.equal(r.entity,id,'unexpected entity')
  assert.equal(r.building,building,'script tick')
  assert(['0','1'].includes(r.present),'presence')
  if (r.present==='0') {
    assert(['update',...components,...bits].every(k=>r[k]==='-'),'filled absent transform')
    return
  }
  assert.match(r.update,/^[0-9a-f]{16}$/)
  for (const k of components) {
    assert.match(r[k],/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:e[+-]?\d+)?$/i)
    assert(Number.isFinite(Math.fround(Number(r[k]))))
    const word=Buffer.alloc(4)
    word.writeFloatBE(Number(r[k]))
    assert.equal(word.toString('hex'),r[k+'_bits'],'binary32 '+k)
  }
}
function validateChange(c,a,b,expected) {
  assert.equal(c.building,a.building)
  assert.equal(c.entry,String(+(a.update!==b.update)),'update identity')
  assert.equal(c.state,expected,'state at selected beat')
  assert.equal(c.absent,String(+(a.present==='0'||b.present==='0')))
  for (const [i,k] of components.entries()) {
    const same=a[bits[i]]===b[bits[i]]
    assert.equal(c[k],c.absent==='1'?'-':String(+!same),'component '+k)
  }
  assert.equal(c.position,c.absent==='1'?'-':String(count([c.x,c.y,c.z])),'position count')
  assert.equal(c.orientation,c.absent==='1'?'-':String(count([c.qw,c.qx,c.qy,c.qz])),'orientation count')
  const only=c.absent==='0'&&c.entry==='1'&&c.position==='0'&&c.orientation==='0'
  assert.equal(c.digest_only,String(+only),'digest-only count')
}
function comparePrior(data,folder) {
  const read = name=>rows(readFileSync(join(folder,name+'.tsv'),'utf8').replaceAll('\r\n','\n'))
    .filter(r=>scenes.includes(r.case))
  const receipts=index(read('receipts'),'case')
  const all=index(read('f6-passes'),'case','arm')
  const intervals=index(read('f6-deltas').filter(r=>r.arm==='f6'),'case','stream')
  const actors=index(read('actors').filter(r=>r.id==='0'),'case')
  for (const p of data.passes) {
    const r=receipts(p.case),old=all(p.case,p.arm),actor=actors(p.case)
    assert.equal(r.recording,p.replay,'T30 replay')
    assert.equal(r.scenario,p.scenario,'T30 scenario')
    assert.equal(r.clean,p.script,'T30 script')
    for (const key of ['registry','read','clean',...streams])assert.equal(p[key],old[key],'T30 '+key)
    assert.equal(p.ordinary,old.army,'T30 army pass')
    assert.equal(p.bad_checks,old.check_fail,'T30 checks')
    assert.equal(actor.unit,'url0001')
    assert.equal(actor.first_move,'-')
    assert.equal(actor.first_build,p.first_build)
  }
  for (const r of data.intervals) {
    const old=intervals(r.case,r.stream)
    assert.equal(r.first,old.next_first,'T30 onset')
    assert.equal(r.count,old.next_count,'T30 failures')
  }
}
export function validate(read=source,priorFolder) {
  const pins = JSON.parse(read('pins.json'))
  const data = {}
  for (const [name,header] of Object.entries(headers)) {
    const file=name+'.tsv'
    const raw=read(file).replaceAll('\r\n','\n')
    assert.equal(sha(raw),pins[file],file+' changed')
    data[name]=rows(raw,header)
  }
  assert.equal(pins['metadata.tsv'],'d05439e5498790b1f70556cf1363d4492e34db7d58c8bca38e4c3ae456805da6','tool identities')
  const pass=index(data.passes,'case','arm')
  const interval=index(data.intervals,'case','stream')
  const snapshot=index(data.snapshots,'case','arm','beat','role')
  const change=index(data.changes,'case','beat','role')
  let states=0,checks=0,updates=0,mismatches=0
  for (const id of scenes) {
    const base=pass(id,'reference'),next=pass(id,'f6')
    const stop=Number(base.stop)
    assert(Number.isSafeInteger(stop)&&stop>=100)
    const full=interval(id,'states')
    const scheduled=interval(id,'checks')
    for (const name of ['states','views','beam','other','checks']) {
      const r=interval(id,name)
      const stride=name==='checks'?50:1
      if (name!=='other')assert.equal(r.rows,String(Math.floor(stop/stride)+1),'interval coverage')
      assert.match(r.rows,/^[1-9]\d*$/)
      assert.match(r.count,/^(0|[1-9]\d*)$/)
      assert(+r.count<=+r.rows)
      if (r.count==='0') assert(r.first==='-'&&r.last==='-','empty interval')
      else {
        assert(+r.first===Math.ceil(54/stride)*stride,'first change')
        assert(+r.last<=stop&&(+r.last-+r.first)===stride*(+r.count-1),'interval continuity')
      }
      if (name==='other')assert.equal(r.count,'0','other update changed')
      if (name==='views'||name==='beam')for(const k of ['first','last','count'])assert.equal(r[k],full[k],'beam and state coverage')
    }
    assert.equal(+scheduled.count,full.count==='0'?0:Math.floor(+full.last/50)-1,'scheduled failures')
    for (const p of [base,next]) {
      assert.equal(p.stop,base.stop)
      for (const k of ['scenario','script','replay']){
        assert.equal(p[k],base[k],'input identity')
        assert.match(p[k],/^[a-f0-9]{64}$/)
      }
      assert.equal(p.registry,'5334','registry')
      assert.equal(p.read,p.arm==='reference'?'R-':'G-','source')
      assert.equal(p.focus,'-1','focus')
      assert.equal(p.army,'0','owner')
      assert.equal(p.first_build,id==='idle'?'-':'54','first building tick')
      for(const k of streams)assert.match(p[k],/^[0-9a-f]{64}$/)
      const stamp=sha(streams.map(k=>p[k]).join('\n')+'\n')
      for(const k of ['clean','ordinary','packet'])assert.equal(p[k],stamp,'pass agreement')
      assert.equal(p.bad_checks,p.arm==='reference'?'0':scheduled.count)
    }
    for(const k of streams)assert.equal(base[k]===next[k],(k==='checks'?scheduled:full).count==='0','stream equality')
    for (const beat of beats) for (const [role,entity] of Object.entries(entities)) {
      const building=String(+(id!=='idle'&&beat>=54))
      const pair=arms.map(arm=>{
        const r=snapshot(id,arm,beat,role)
        validateSnapshot(r,entity,building)
        if (role==='commander'&&r.present==='1') {
          const earlier=snapshot(id,'reference',53,role)
          for(const k of bits)assert.equal(r[k],earlier[k],'commander changed')
        }
        return r
      })
      const c=change(id,beat,role)
      const diff=String(+(beat>=+full.first&&beat<=+full.last))
      validateChange(c,...pair,diff)
      assert.equal(c.entry,role==='beam'?diff:'0','entry onset')
      if(c.entry==='1')assert(+c.position>0&&+c.orientation>0,'expected position and orientation changes')
      else assert.equal(+c.position + +c.orientation,0,'transform without digest change')
      updates+=+c.entry
    }
    states+=stop+1
    checks+=+scheduled.rows
    mismatches+=+full.count
  }
  assert.deepEqual([data.passes.length,data.intervals.length,data.snapshots.length,data.changes.length],[16,40,160,80])
  assert.equal(data.snapshots.filter(r=>r.present==='1').length,160,'missing observed snapshot')
  if (priorFolder)comparePrior(data,priorFolder)
  return {scenes:scenes.length,passes:data.passes.length,states,checks,mismatches,observations:data.snapshots.length,changed:updates}
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  console.log('Verified T34',validate(source,process.argv[2]))
}
