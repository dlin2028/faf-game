import assert from 'node:assert/strict'
import {hash} from 'node:crypto'
import test from 'node:test'
import {edition} from '../spec/forms/editions.mjs'
import {encodeClip,encodeMesh} from '../spec/forms/reproduction/reproduce.mjs'
import {writeSCA} from '../generators/model/format.mjs'
import {clip,model,join,rotate,inv,interpolate} from '../spec/v2/evaluate.mjs'
import {table} from '../tools/differential/tables.mjs'
import {familyCases,generate} from '../tools/differential/cases.mjs'

const rows=name=>table(new URL('../spec/reference/fixtures/T648/'+name+'.tsv',import.meta.url))
const current=edition('sim-127')
const sha=bytes=>hash('sha256',bytes)
const find=(key,name)=>JSON.parse(current[key].split('\n').find(s=>s.includes('/units/urs0201/urs0201_'+name)))
const mesh=model(encodeMesh(find('meshes','lod0.scm')))
const actions=Object.fromEntries(['asink02','asink03','atransform02','awalk'].map((s,i)=>
  [271+i,clip(encodeClip(find('clips',s+'.sca')))]))
const f=Math.fround
const unpack=words=>words.split(' ').map(s=>Buffer.from(s,'hex').readFloatBE())
const hex=values=>values.map(v=>{const w=Buffer.alloc(4);w.writeFloatBE(v);return w.toString('hex')}).join(' ')
const scale=local=>local.map((x,i)=>i<3?f(x*unpack('3ef851ec')[0]):x)
const readWorld=world=>hex([...world.slice(0,3),...rotate([0,0,1],world.slice(3))])
const inputs=rows('inputs272'),channels=rows('channels272')
const expected=[1,3,7,9,11,12,13,14,15,16,19,21,22,23,24,25]

function expand(data){
  const values=data.length===8?Array(1303).fill(unpack(data)[0]):data.split(',').flatMap(token=>{
    assert.match(token,/^[0-9a-f]{8}(?:\*[1-9]\d*)?$/)
    const [word,n=1]=token.split('*')
    assert(+n<=1303)
    return Array(+n).fill(unpack(word)[0])
  })
  assert.equal(values.length,1303)
  assert(values.every(Number.isFinite))
  return values
}

function isolated(mode){
  const prior=actions[272]
  assert.equal(prior.frames,1303)
  assert.equal(hex([prior.seconds]),'41ad999a')
  assert.equal(prior.tracks.length,10)
  const frame=t=>Math.round(t*1302)
  const tracks=prior.tracks.map((name,i)=>({name,sample:t=>prior.key(i,frame(t))}))
  for(const [i,r] of inputs.entries()){
    if(mode==='omit3' && r.slot==='3')continue
    const data=channels[i]
    const {name,rest,parent}=mesh[+r.slot]
    assert.deepEqual([name,hex(rest),parent],[r.selector,r.restXYZ_WXYZ,+r.parent])
    for(const k of ['id','group','slot','frames','track','refSha256'])assert.equal(data[k],r[k])
    const fields=['X','Y','Z','QW','QX','QY','QZ'].map(k=>expand(data[k]))
    const words=Buffer.alloc(1303*28)
    fields.forEach((field,j)=>field.forEach((v,n)=>words.writeFloatLE(v,n*28+j*4)))
    assert.equal(sha(words),r.refSha256)
    tracks.push({name,sample:t=>fields.map(field=>field[frame(t)])})
  }
  const layer=rows('layers').find(r=>r.mode===mode)
  const data=writeSCA(prior.frames,prior.seconds,tracks)
  assert.deepEqual([data.length,sha(data),tracks.length],[+layer.bytes,layer.actionSHA256,+layer.count])
  return clip(data)
}

const readings=rows('consumers'),stages=rows('stages'),clocks=rows('clocks')
const key=r=>r.pair+'/'+r.stamp
const byStamp=Map.groupBy(stages,key)

test('T648 reconstructs every local and world transform at the observed playback phases',()=>{
  assert.deepEqual(inputs.map(r=>+r.slot),expected)
  assert.equal(channels.length,16)
  const full=isolated('full'),omit=isolated('omit3')
  assert.equal(clocks.length,714)
  assert.equal(stages.length,1536)
  assert.equal(clocks.filter(r=>r.held==='1').length,25)
  for(const [mode,a]of [['full',full],['base',actions[272]],['omit3',omit]]){
    const provider={...actions,272:a}
    let matched=0
    const failures=[]
    for(const c of clocks){
      const active=provider[c.group]
      if(active){
        const seconds=unpack(c.seconds)[0]
        const phase=Math.min(active.frames-1,f(f((active.frames-1)/active.seconds)*seconds))
        assert.equal(hex([phase]),c.frame)
      }
      const action=provider[c.poseGroup]
      const world=new Map([[-1,unpack(c.bodyXYZ_WXYZ)]])
      for(const r of byStamp.get(key(c))??[]){
        assert.deepEqual([r.group,r.frame,r.tick],[c.poseGroup,c.poseFrame,c.tick])
        const {name,rest,parent}=mesh[+r.slot]
        assert.equal(parent,+r.parent)
        let local=scale(rest)
        const track=action?.tracks.indexOf(name)??-1
        if(track>=0){
          const sample=interpolate(action,track,unpack(r.frame)[0])
          const delta=scale(join(sample,inv(rest)))
          if(mode==='full'){
            assert.equal(hex(sample),r.sample)
            assert.equal(hex(delta),r.scaledDelta)
          }
          local=join(delta,local)
        }else if(mode==='full')assert.deepEqual([r.sample,r.scaledDelta],['-','-'])
        const result=join(local,world.get(parent))
        world.set(+r.slot,result)
        if(mode==='full'){
          assert.equal(hex(local),r.local)
          assert.equal(hex(result),r.world)
        }
        const reading=readWorld(result)
        if(mode==='base')assert.equal(reading===r.observedXYZForward?'same':reading,r.sim127Projection)
        assert.equal(hex(result.slice(0,3)),r.observedXYZForward.split(' ').slice(0,3).join(' '))
        if(reading===r.observedXYZForward)matched++
        else failures.push([r.pair,+r.tick,+r.slot,reading])
      }
    }
    const expected=rows('differences').filter(t=>t.arm===mode).map(r=>
      [r.id.slice(0,-2),+r.tick,+r.slot,r.xyz+' '+r.observed])
    assert.deepEqual(failures,expected)
    assert.equal(matched,mode==='full'?1536:1533)
  }
})

test('T648 uses the effective action through the death transition, including the held input',()=>{
  const summaries=rows('summary'),choices=rows('choices')
  assert.deepEqual(summaries.map(r=>[+r.kill,+r.choice,+r.wreck,+r.disappear,+r.random]),
    [[179,271,184,186,5],[219,271,278,280,15],[219,271,307,309,14],
     [179,272,181,183,5],[219,271,321,323,15]])
  assert.equal(choices.length,5)
  for(const s of summaries){
    const choice=choices.find(r=>r.pair===s.pair)
    assert.equal(choice.observedGroup,s.choice)
    assert.equal(choice.observedRate,s.rate)
    assert.equal(s.choice,+choice.pick<=100?'272':'271')
    const held=clocks.filter(t=>t.pair===s.pair&&t.held==='1')
    assert.deepEqual(held.map(t=>t.op),['after','update','PlayAnimationThread','selection','DeathThread'])
    for(const c of held){
      assert.equal(c.tick,s.kill)
      assert.deepEqual([c.poseGroup,c.poseFrame],s.kill==='179'?['273','42880000']:['-','-'])
    }
    assert.equal(held.at(-1).group,s.choice)
    assert.equal(held.at(-1).seconds,'00000000')
    const next=clocks.find(t=>t.pair===s.pair&&+t.tick===+s.kill+1)
    assert.equal(next.poseGroup,s.choice)
    assert.notEqual(next.poseFrame,'00000000')
  }
})

test('T648 and T650 check seabed and effect measurements at the requested slot',()=>{
  assert.equal(readings.length,258)
  let stopped=0,watch=0
  for(const r of readings){
    const chain=byStamp.get(key(r))
    assert.deepEqual(chain.map(t=>t.slot),r.chain.split(','))
    const t=chain.at(-1)
    assert.deepEqual([t.source,t.group,t.slot,t.world],['requested',r.group,r.slot,r.observedXYZ+' '+r.worldWXYZ])
    const y=unpack(r.observedXYZ)[1]
    if(r.consumer==='seabed'){
      watch++
      assert.equal(r.slot,'0')
      assert.equal(hex([f(y-f(0.2))]),r.watchY)
      if(r.branch==='stop')stopped++
      else assert.equal(r.branch,'continue')
    }else{
      assert.equal(r.consumer,'sink-effect')
      const depth=f(unpack(r.surface)[0]-y)
      assert.equal(hex([depth]),r.depth)
      assert.equal(r.branch,depth>1?'deep':depth<0?'above':'shallow')
    }
  }
  assert.deepEqual([watch,stopped],[244,5])
  const held=readings.find(t=>t.pair==='sink-648-early-9828'&&t.slot==='34')
  assert.deepEqual([held.tick,held.chain,held.frame,held.branch],['180','0,3,15,34','40f90b03','deep'])
})

test('T648, T650 and T652 preserve all five launch pairs and the withheld-slot control',()=>{
  const variants=['shoreDeath','shoreSeed','shoreEarlySeed','shoreLate']
  const jobs=variants.flatMap(v=>familyCases(v).map(o=>generate(o).job))
  const reference=rows('reference'),arms=rows('arms'),layers=rows('layers')
  assert.equal(jobs.length,10)
  assert.equal(arms.length,22)
  assert.equal(reference.length,jobs.length)
  const cases=new Set(jobs.map(j=>j.id))
  assert.equal(cases.size,jobs.length)
  for(const label of ['base','full','omit3']){
    const data=arms.filter(r=>r.arm===label)
    if(label==='omit3')assert.deepEqual(data.map(r=>r.id),['sink-648-early-9828-a','sink-648-early-9828-p'])
    else{
      assert.deepEqual(new Set(data.map(r=>r.id)),cases)
      assert.deepEqual(['states','checks','views','entries','markers'].map(k=>data.reduce((n,r)=>n+ +r[k],0)),
        [5210,110,5210,126090,5076])
    }
    for(const r of data){
      const j=jobs.find(t=>t.id===r.id),ref=reference.find(t=>t.id===r.id)
      assert.equal(r.scriptSHA256,j.digest)
      assert.equal(r.scriptSHA256,ref.scriptSHA256)
      assert.equal(r.replaySHA256,ref.replaySHA256)
      assert.equal(r.candidate,'832e30dfcf3e6ce76fde1ba3d60f16dd550addc0ac8aa0364283f5167365cd87')
      assert.equal(r.overlay,layers.find(t=>t.mode===label)?.layerSHA256??'-')
      assert.equal(r.states,ref.state)
      for(const k of ['checks','views','entries','stored','markers'])assert.equal(r[k],ref[k])
      assert.deepEqual([r.live,r.native],['1','0'])
      assert.equal(+r.loads272,Number(r.id.startsWith('sink-648-early-9828-')))
      assert.deepEqual([+r.unequal,r.tick,r.slot,r.field],label!=='full'&&r.id==='sink-648-early-9828-p'
        ?[3,'180','3','fx']:[0,'-','-','-'])
    }
  }
})
