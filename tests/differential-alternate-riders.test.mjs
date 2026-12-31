import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { decode,table } from './helpers/weapon-models.mjs'
import { familyCases, generate } from '../tools/differential/cases.mjs'

const setups=[
  ['Light','url0106',1,[0,1,4],[[245,15],[246,15],[247,12]]],
  ['Heavy','xal0305',3,[0,1,5,10,14],[[288,91],[289,91],[290,121],[291,66]]],
  ['Walker','xsl0304',3,[0,1,4,9,12,13],[[427,61],[428,61],[429,81],[430,76]]]
]

for(const [kind,unit,size,route,actions] of setups){
  test((kind==='Walker'?'T523':'T519')+' varies only the scout count for '+unit.toUpperCase()+' on URA0104',()=>{
    const names=new Set(),templates=[]
    for(let n=0;n<=8;n++){
      const pair=familyCases('cargo'+kind+n)
      assert.deepEqual(pair.map(p=>p.probe),[false,true])
      for(const input of pair){
        const {job,script}=generate(input),arm=+job.probe
        assert.equal(job.id,'cargo-422-'+unit+'-'+n+'-'+(arm?'p':'a'))
        names.add(job.id)
        assert.deepEqual([job.unit,job.size,job.carrier,job.field,job.prelude,job.at,job.cap],
          [unit,size,'ura0104','flat',n,250,500])
        assert.deepEqual(job.route,route)
        assert.deepEqual(job.clips.map(c=>[c.group,c.frames]),actions)
        assert.equal(new Set(job.clips.map(c=>c.clip)).size,actions.length)
        assert.deepEqual(job.clips.slice(0,2).map(c=>c.secondsBits),Array(2).fill(job.clips[0].secondsBits))
        assert.equal(job.clips.at(-1).role,'fold')
        if(n===1)templates[arm]=script
        if(n>1)assert.equal(script.replace('for n=1,'+n+' do','for n=1,1 do'),templates[arm])
      }
    }
    assert.equal(names.size,18)
    assert.throws(()=>familyCases('cargo'+kind+9))
  })
}

const fixture=name=>table('T519/'+name)
const trials=fixture('trials')
const sum=(rows,key)=>rows.reduce((total,r)=>total+(+r[key]),0)

test('T519 binds each scout count to the observed death and fold on the original pair',()=>{
  const native=fixture('native'),commands=fixture('commands'),pairs=fixture('pairs')
  assert.deepEqual([pairs.length,native.length,commands.length,trials.length],[11,22,22,94])
  const ids=new Set()
  for(const pair of pairs){
    const heavy=pair.family.startsWith('cargoHeavy')
    const n=+pair.family.at(-1),group=heavy?[290,290,289,288][n]:n===6?245:246
    assert.equal(pair.groups,[group,heavy?291:247].join())
    assert.deepEqual([pair.seat,+pair.attached,+pair.detached],
      heavy?['Attachpoint_Lrg_01',41,250]:['Right_Attachpoint05',43,250])
    for(const input of familyCases(pair.family)){
      const {job,script}=generate(input)
      const id=job.id,digest=hash('sha256',script)
      const a=native.find(v=>v.id===id),b=commands.find(v=>v.id===id)
      ids.add(id)
      assert.equal(job.probe,pair.probe===id)
      assert.equal(a.scriptSHA256,digest)
      assert.equal(a.nativeSHA256,job.probe?pair.probeSha256:pair.ordinarySha256)
      assert.deepEqual([+b.seed,+b.commandsThrough500,+b.userOrders,+b.reports,+b.unsupportedOwnerIdIssues,+b.endGame],
        [9821,501,0,11,2,0])
      assert.deepEqual([+a.distinct,+a.lastReport,+a.changedStates,+a.changedChecks,+a.writerFaults,+a.readerFaults],
        [11,500,0,0,1,1])
      const runs=trials.filter(r=>r.id===id)
      assert.equal(runs.length,heavy?6:n===6?5:3)
      for(const r of runs)assert.deepEqual([+r.group,r.scriptSHA256,r.replaySHA256,+r.stored],
        [group,digest,a.nativeSHA256,11])
    }
  }
  assert.equal(ids.size,22)
})

test('T519 distinguishes helper motion, the waterline branch and pose-only differences',()=>{
  const at=(family,run)=>trials.find(t=>t.family===family&&t.run===run&&t.id.endsWith('-p'))
  for(const run of ['109','110']){
    const prior=trials.filter(t=>t.run===run)
    assert.deepEqual(['live','ordered','statesDiff','checksDiff','markerDiff'].map(k=>sum(prior,k)),[14,13,1622,32,8087])
    for(const [i,start]of ['272','272','274','-'].entries()){
      const shot=at('Heavy'+i,run)
      assert.deepEqual([shot.first,shot.firstMarker,shot.stage,shot.slot],[start,'37','control','5'])
    }
    const light=at('Light6',run)
    assert.deepEqual([light.first,light.firstMarker,+light.statesDiff],['272','265',229])
  }
  function branch(r,tick,slot,side,draw,lifetime){
    assert.deepEqual([+r.tick,+r.slot,r.derivedSide,+r.waitDraw,r.lifetime],[tick,slot,side,draw,lifetime])
    const y=decode(r.measuredXYZ)[1],surface=decode(r.surface)[0]
    assert.equal(surface,12)
    assert.equal(y<surface,side==='shallow')
  }
  const [reference,prior]=fixture('light/paired-water').filter(r=>r.tick==='277')
  branch(reference,277,5,'above',31,'-')
  branch(prior,277,5,'shallow',32,'138')
  branch(fixture('light/root-water')[0],265,4,'shallow',14,'119')
  const [ref,root]=fixture('heavy/root-water')
  branch(ref,267,11,'above',18,'-')
  branch(root,267,11,'shallow',19,'101')
  assert.deepEqual(['Heavy0','Heavy1','Heavy2','Light6'].map(k=>at(k,'root').first),['-','-','275','273'])
  const deaths=trials.filter(t=>t.run==='deaths')
  assert.deepEqual([deaths.length,sum(deaths,'live'),sum(deaths,'markerDiff')],[8,8,5971])
})

test('T519 preserves each installed baseline and verifies the combined diagnostic intervention through the cap',()=>{
  const rows=trials.filter(t=>t.run==='both')
  assert.equal(rows.length,22)
  const files=fixture('files').filter(t=>t.layer==='both')
  assert.deepEqual([files.length,sum(files,'bytes')],[5,118768])
  const tails=fixture('tails').filter(t=>t.run==='both')
  assert.equal(tails.length,44)
  for(const r of rows){
    const base=trials.find(b=>b.id===r.id&&b.run==='110')
    assert.equal(base.pin,r.pin)
    assert.equal(base.layer,'-')
    assert.equal(r.layer,files[0].layerSHA256)
    assert.deepEqual([r.live,r.ordered,r.strict,+r.states,+r.views,+r.checks,+r.stored,+r.markerDiff],
      ['1','1','0',501,501,11,11,0])
    const extra=tails.filter(t=>t.id===r.id)
    assert.deepEqual(extra.map(t=>t.stream),['views','entries'])
    assert(extra.every(t=>+t.first>500&&+t.different>0))
  }
  assert.deepEqual(['states','checks','entries','markers','calls'].map(k=>sum(rows,k)),[11022,242,107958,25206,549])
})
