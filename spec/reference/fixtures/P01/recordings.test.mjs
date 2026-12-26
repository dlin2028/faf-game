import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {records} from '../../audit.mjs'

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('\r\n','\n')
const scenarios=records(read('../../../atlas/fields.tsv'),'fields')
const {options,ai}=JSON.parse(read('../T01/settings.json'))
const inputs=[
  ['a','relay_ember_terraces',34177,258,'human:1:2,-,adaptive:3:3,rush:4:3','UnitCap=250,Score=yes'],
  ['b','evening_locks',16777215,187,'easy:1:2,medium:2:3,tech:3:4,turtle:4:5,human:3:6,rush:1:7,random:2:8,adaptive:4:9',
   'UnitCap=125,FogOfWar=none,NoRushOption=1,Score=yes,TeamLock=unlocked'],
  ['c','relay_plain',null,null,'human:3:2,rush:1:3','FogOfWar=none,Score=yes']
]
const load=folder=>Object.fromEntries(['runs','seats','commands'].map(k=>[k,records(read(folder+'/'+k+'.tsv'),k)]))

function validate({runs,seats,commands},manifest){
  assert.equal(runs.length,inputs.length)
  assert.equal(new Set(runs.map(x=>x.recording)).size,runs.length)
  let total=0
  for(const [index,[id,name,seed,stop,roster,settings]] of inputs.entries()){
    const run=runs[index],field=scenarios.find(f=>f.id===name)
    assert.equal(run.manifest,manifest)
    assert.match(run.recording,/^[0-9a-f]{64}$/)
    assert.equal(run.case,id)
    assert.equal(run.field,name)
    assert.ok(+run.seed>=1 && +run.seed<=16777215 && Number.isInteger(+run.seed))
    if(seed)assert.equal(+run.seed,seed)
    assert.equal(+run.registry,5334)
    assert.equal(run.settings,settings)
    for(const patch of settings.split(',')){
      const [key,value]=patch.split('=')
      const option=options.find(o=>o.key===key)
      assert.ok(option.values.includes(value) && option.default!==value)
    }
    if(stop){
      assert.equal(+run.stop,stop)
      assert.equal(run.end,'-')
      assert.ok(+run.advances>=stop)
    } else {
      assert.equal(run.stop,'-')
      assert.equal(run.end,'327')
      assert.equal(+run.states,+run.end+3)
    }
    assert.equal(+run.checks,Math.ceil(+run.states/50))
    assert.equal(run.reports,run.checks)
    for(const key of ['textures','different','wrong','issues','mismatches'])assert.equal(run[key],'0')
    const bySlot=roster.split(',').map((s,i)=>[i+1,...s.split(':')]).filter(x=>x[1]!=='-')
    const expected=bySlot.filter(x=>x[1]==='human').concat(bySlot.filter(x=>x[1]!=='human'))
    const players=seats.filter(x=>x.case===id)
    total+=players.length
    assert.equal(players.length,expected.length)
    assert.equal(+run.armies,players.length)
    assert.equal(+run.ai,players.length-1)
    for(const [i,[seat,role,faction,team]] of expected.entries()){
      const p=players[i]
      assert.equal(+p.id,i)
      assert.equal(p.source,'0')
      assert.equal(p.color,p.spot)
      assert.equal(+p.spot,seat)
      assert.equal(p.army,'ARMY_'+field.order.split(',')[seat-1])
      assert.equal(p.faction,faction)
      assert.equal(p.team,team)
      assert.equal(p.role,role)
      assert.ok(i===0?role==='human':ai.includes(role))
    }
    assert.equal(+run.commands,commands.filter(c=>c.case===id).length)
  }
  assert.equal(total,seats.length)
  assert.deepEqual(commands.map(c=>[c.case,c.type,c.advances]),[['c','Move','101']])
}

const manifest='cceeeb1903fc0cebb5657464167bb20a2dc82f6f57ef2773436a4455afeac73d'
test('three desktop sessions preserve the explicit roster and check stream',()=>{
  const data=load('sim-10')
  validate(data,manifest)
  const digests={
    runs:'12a8551aa002451a0ae509836156f37715080a2f83625ba160cd2eef8181443d',
    seats:'69985320f6b3f4f0bf10e01396c10f950acb75c187b6c3179b2fa5ac81a3df37',
    commands:'63878ed2328b15087c7e4a1091948161b1c7ce1a9aab0b6e08dff24580a8eb97'
  }
  for(const [name,pin] of Object.entries(digests))
    assert.equal(createHash('sha256').update(read('sim-10/'+name+'.tsv')).digest('hex'),pin)
})

test('rejects wrong assignments, report gaps and spurious outcomes',()=>{
  for(const [file,i,k,v] of [
    ['runs',0,'end','258'],['runs',2,'end','321'],['runs',2,'mismatches','1'],
    ['runs',2,'reports','6'],['runs',1,'ai','6'],['runs',1,'settings','Score=yes'],
    ['seats',3,'army','ARMY_5'],['seats',1,'spot','2'],['seats',4,'source','1'],
    ['seats',7,'role','human'],['commands',0,'type','Victory'],['commands',0,'advances','102']
  ]){
    const data=load('sim-10')
    data[file][i][k]=v
    assert.throws(()=>validate(data,manifest),assert.AssertionError)
  }
})
