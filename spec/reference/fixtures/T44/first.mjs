import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join,win32} from 'node:path'
import {ai,caches,classify,detail,ordinary} from './classify.mjs'

const manifest = {
  'sim-11':'4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7',
  'sim-17':'0b3e0d2c8e8619d591990767ef274ca4d8bea9eb62240117e60fc3d98b4d7e82',
  'sim-18':'7394e12fd570c184a841aff6bd95bf012b990b9acd319ccfcd8d066ec7415d5f',
}
const odd=Array.from({length:24},(_,i)=>2*i+1)
const even=Array.from({length:16},(_,i)=>2*i+2)
const batches=[
  ['sim-11','atlas-trials/long11-0',odd],
  ['sim-11','atlas-trials/long11-1',even],
  ['sim-17','sim17-bindings',[2,6,9,10]],
  ['sim-18','sim18-shoals',[11,14]],
]
const profile=batches.flatMap(([provider,folder,cases])=>cases.flatMap((n,i)=>
  i===14 ? [] : [{provider,folder,label:String(i+1).padStart(3,'0'),case:'A'+String(n).padStart(2,'0')}]))
const roles=['server','reader']

function launch(profile,role,base,actual) {
  const server=role==='server'
  const path=(...parts)=>win32.join(base,...parts)
  const local=name=>path(role,name)
  const init=win32.join(win32.dirname(base),profile.provider==='sim-11'?'../..':'..',
    'provider-lab',profile.provider,'init.lua')
  const options=server
    ? ['--match',path('match.lua'),'--out',path('server'),'--speed','10','--stop-beat','28000']
    : ['--replay',path('server','game.scfareplay'),'--focus','-1','--disk-trace',local('access.txt'),
       '--blueprint-order',local('registry.txt')]
  const args=[...options,'/init',init,'/prefs',local('empty.prefs'),'/log',local('game.log'),
    '/nosound','/notelemetry','/nobugreport','/nosteam','--digests',local('digests.txt'),'--state-digests',local('state.txt')]
  const exe=path('..','tools',server?'server_x64.exe':'headless_x64.exe')
  assert.deepEqual(actual,{exe,args,local:local('local'),vault:local('vault')})
}

export function checkSource({producer,counts,header,stream,records}) {
  assert.equal(producer,'local')
  assert.deepEqual(header.sources,[{id:0,name:'server',timeoutBudget:-1}])
  assert.deepEqual(stream.selected,[0])
  assert.equal(counts.SetCommandSource,1)
  assert.equal(records[0].name,'SetCommandSource')
  assert(records.every(r=>r.source===0 && ['SetCommandSource','Advance','VerifyChecksum'].includes(r.name)))
}

export async function collect(root,project=new URL('../../../../',import.meta.url)) {
  const load=path=>import(new URL(path,project))
  const {notices}=await load('tools/trial.mjs')
  const {matchPlan}=await load('tools/match.mjs')
  const {readReplay}=await load('tools/replay.mjs')
  const {diagnosePlayback,validateTrial}=await load('tools/evidence.mjs')
  const {scenarios}=await load('generators/maps.mjs')
  const {atlas}=await load('generators/map/atlas.mjs')
  const pairs=[],warnings=[],events=[]
  for(const entry of profile) {
    const {provider,folder,label}=entry
    const dir=join(root,folder,label)
    const text=name=>readFileSync(join(dir,name),'utf8')
    const json=name=>JSON.parse(text(name+'.json'))
    const field=atlas.find(x=>x.case===entry.case)
    const [{request,match}]=matchPlan([{scenario:field.id}],scenarios)
    const identity=json('request')
    const input={...request,manifestSha256:manifest[provider]}
    assert.deepEqual(json('input'),input)
    assert.deepEqual(identity,{...input,replaySha256:identity.replaySha256})
    assert(readFileSync(join(dir,'match.lua')).equals(match))
    const base=win32.dirname(json('server/launch').args[1])
    assert(base.endsWith(win32.join('',folder,label)) && win32.isAbsolute(base))
    const key={case:entry.case,provider}
    function processEvidence(role) {
      launch(entry,role,base,json(role+'/launch'))
      const info=json(role+'/process')
      assert(info.status===0 && !info.signal && !info.error)
      const log=text(role+'/game.log')
      const view=classify(log,role,notices)
      warnings.push({...key,role,...view.counts})
      for(const event of view.events) events.push({...key,role,...event})
      return {...info,request:identity,stdout:text(role+'/stdout.txt'),stderr:text(role+'/stderr.txt'),
        states:text(role+'/state.txt'),digests:text(role+'/digests.txt'),log,events:view.events}
    }
    const live=processEvidence('server'),reader=processEvidence('reader')
    live.result=json('server/result')
    const {lastBeat,players}=live.result
    const outcomes=live.events.filter(e=>['victory','defeat'].includes(e.kind)).sort((a,b)=>a.value-b.value)
    assert.deepEqual(outcomes.map(e=>[e.value,e.kind]),players.map(p=>[p.army,p.result.split(' ')[0]]))
    assert(live.stdout.includes('build 3478e16 x64 Release'))
    assert(live.stdout.includes(`Hosting game "${field.title}" on ${request.map}, ${field.slots} players, speed +10`))
    assert(live.stdout.includes('Game ended:'))
    assert(reader.stdout.includes('[headless] replay '+win32.join(base,'server','game.scfareplay')))
    const recording=readReplay(readFileSync(join(dir,'server/game.scfareplay')),
      {profile:'advance-eof',expected:{sha256:identity.replaySha256}})
    checkSource(recording)
    const diagnostic=diagnosePlayback(live,reader,recording)
    const logs={server:notices(live.log),reader:notices(reader.log)}
    assert.deepEqual(json('diagnostic'),{manifestSha256:manifest[provider],replaySha256:identity.replaySha256,...diagnostic,logs})
    assert.equal(diagnostic.states.differences+diagnostic.checks.differences,0)
    const strict=json('verdict')
    assert.equal(strict.label,label)
    assert.equal(strict.scenario,request.map)
    if(strict.passed===true){
      const result=validateTrial(identity,live,reader,recording)
      assert.equal(result.lastBeat,strict.lastBeat)
      assert.equal(strict.replaySha256,identity.replaySha256)
    }else{
      assert.equal(strict.passed,false)
      assert.match(strict.error,/^(Extra live digest or VerifyChecksum|Missing or differing VerifyChecksum at beat \d+)$/)
      assert.throws(()=>validateTrial(identity,live,reader,recording),{message:strict.error})
    }
    const {missing,extra}=diagnostic.reports
    assert.equal(missing.length+extra.length,strict.passed?0:1)
    pairs.push({...key,field:field.id,players:field.slots,manifest:manifest[provider],
      replay:identity.replaySha256,end:lastBeat,missing:missing[0]??'-',extra:extra[0]??'-'})
  }
  return {pairs,warnings,events}
}


const files={pairs:'first.tsv',warnings:'warnings.tsv',events:'events.tsv'}
export function readTables(sources=files) {
  const tables={}
  for (const [name,file] of Object.entries(sources)){
    const raw=readFileSync(new URL(file,import.meta.url),'utf8').replaceAll('\r\n','\n')
    assert(raw.endsWith('\n'))
    const [header,...rows]=raw.slice(0,-1).split('\n')
    const keys=header.split('\t')
    assert.equal(new Set(keys).size,keys.length)
    tables[name]=rows.map(row=>{
      const cells=row.split('\t')
      assert.equal(cells.length,keys.length)
      return Object.fromEntries(cells.map((cell,i)=>{
        const numeric=/^(0|[1-9]\d*)$/.test(cell) && !Object.values(caches).includes(keys[i])
        return [keys[i],numeric ? Number(cell) : cell]
      }))
    })
  }
  return tables
}

// Recount the saved events separately from the streaming log classifier.
export function recount(pair,role,rows,{stopped=false,defeated=[]}={}) {
  const server=role==='server'
  const tagged=kind=>rows.filter(row=>row.kind===kind)
  const kills=tagged('kill'),defeats=tagged('defeat'),stats=tagged('stats')
  const outcomes=[...defeats,...tagged('victory')].map(e=>e.value).sort((a,b)=>a-b)
  if(stopped) {
    assert.deepEqual(outcomes,server ? defeated : [])
    assert.equal(tagged('victory').length,0)
  } else assert.deepEqual(outcomes,server ? Array.from({length:pair.players},(_,i)=>i+1) : [])
  assert.equal(stats.length,Number(server && !stopped))
  const previous=(markers,line)=>markers.findLast(e=>e.line<line)?.line??'-'
  const lines=rows.filter(row=>row.group!=='-')
  const sources=Object.values(caches)
  for(const [i,event] of rows.entries()){
    const {line,kind,group,value,previousKill,previousDefeat}=event
    assert(Number.isSafeInteger(line) && line>(rows[i-1]?.line??0))
    const ordered=ai.includes(kind)
    assert.equal(previousKill,ordered ? previous(kills,line) : '-')
    assert.equal(previousDefeat,ordered ? previous(defeats,line) : '-')
    if(group!=='-'){
      assert(ordinary.includes(group) && (detail.includes(kind)||kind==='kill'))
      if(kind==='adjacent'||kind==='separated') assert(['ueb','other'].includes(value))
      else assert.equal(value,'-')
    }else if(sources.includes(kind)) assert(Number.isSafeInteger(value) && value>=0)
    else if(kind==='stats') assert.equal(value,'-')
    else assert(kind==='victory'||kind==='defeat')
  }
  const first=kills[0]?.line??Infinity
  const locations=tagged('location')
  const early=kind=>tagged(kind).filter(e=>e.line<first).length
  const intervals=new Set(locations.filter(e=>e.line>first).map(e=>e.previousKill))
  const expected={case:pair.case,provider:pair.provider,role,total:lines.length,
    firstKill:kills[0]?.line??'-',kills:kills.length,defeats:defeats.length,
    locationIntervals:intervals.size,earlyLocations:early('location'),earlyDisbands:early('disband'),
    separatedAfterStats:server ? tagged('separated').filter(e=>e.line>(stats[0]?.line??Infinity)).length : '-',
    nonUebAdjacency:lines.filter(e=>e.value==='other').length}
  for(const kind of detail) expected[kind]=tagged(kind).length
  expected.routine+=kills.length
  for(const group of ordinary) expected['trial_'+group]=lines.filter(e=>e.group===group).length
  for(const field of sources) expected[field]=tagged(field).map(e=>e.value).join(',')||'-'
  return expected
}

function fingerprint(rows){
  const keys=Object.keys(rows[0])
  const lines=rows.map(row=>{
    assert.deepEqual(Object.keys(row),keys)
    return keys.map(key=>row[key]).join('\t')
  })
  return createHash('sha256').update([keys.join('\t'),...lines,''].join('\n')).digest('hex')
}

export function validate({pairs,warnings,events}){
  assert.equal(pairs.length,profile.length)
  assert.equal(warnings.length,2*profile.length)
  assert.equal(events.length,4992)
  let index=0,count=0
  for(const [i,pair] of pairs.entries()){
    assert.equal(pair.case,profile[i].case)
    assert.equal(pair.provider,profile[i].provider)
    assert.equal(pair.manifest,manifest[pair.provider])
    assert(Number.isInteger(pair.players) && pair.players>=2 && pair.players<=8)
    for(const role of roles){
      const start=index
      while(events[index]?.case===pair.case && events[index].provider===pair.provider &&
        events[index].role===role) index++
      assert(index>start)
      assert.deepEqual(warnings[count++],recount(pair,role,events.slice(start,index)))
    }
  }
  assert.equal(index,events.length)
  // Freeze the original observations, including changes that preserve aggregate counts.
  assert.equal(fingerprint(pairs),'5f85a2211f7fdfa241e3873909344d00cad681e65151c6ca15d64c7a3506d24e')
  assert.equal(fingerprint(events),'bdf691ea9d93bb1970d77a515e2c4e790e4f3efddf2062935e23525c427d9c17')
}

export async function verify(root,project) {
  const tables=readTables()
  validate(tables)
  if(root){
    const observed=await collect(root,project)
    for(const name of Object.keys(files)){
      assert.equal(observed[name].length,tables[name].length)
      for(const [i,row] of observed[name].entries()) assert.deepEqual(row,tables[name][i])
    }
  }
  return {pairs:tables.pairs.length,roles:tables.warnings.length,events:tables.events.length}
}

if(import.meta.main){
  assert(process.argv.length<=3,'Expected at most one private trial directory')
  const root=process.argv[2]
  const result=await verify(root)
  console.log('T44 first sample',result,root?'verified against private trials':'verified from portable tables')
}
