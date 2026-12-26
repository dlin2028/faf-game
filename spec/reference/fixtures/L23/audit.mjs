import assert from 'node:assert/strict'
import {readFileSync,lstatSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {auditMounts,auditVariantFrames} from '../L22/observation.mjs'
import {inspect} from '../L22/inspect.mjs'
import {args,preflight} from '../L22/invoke.mjs'
import {screen} from '../L22/reader-check.mjs'
import {markers,delta} from './deltas.mjs'
import diagnostics from './receipts.json' with {type:'json'}
import baseline from '../L22/readback.json' with {type:'json'}

const trees=['platoontemplates','aibuilders','aibasetemplates']
const sizes=[5,12,23]
const mismatches=Array.from({length:11},(_,i)=>50*(i+1))

export function splitSearches(rows,enabled){
  const other=[],found=new Set(),counts=[0,0,0]
  let group=-1
  for(const row of rows){
    if(row.startsWith('list /lua/')){
      assert(enabled&&++group<3,'unexpected AI search')
      assert.equal(row,'list /lua/ai/'+trees[group]+'/ *.lua recursive')
    }else if(row.startsWith('listed /lua/')){
      const match=/^listed \/lua\/ai\/([a-z]+)\/[a-z0-9_-]+\.lua$/.exec(row)
      assert(match&&group>=0&&trees[group]===match[1]&&!found.has(row),'unexpected AI search result')
      found.add(row)
      counts[group]++
    }else other.push(row)
  }
  assert.deepEqual(counts,enabled?sizes:[0,0,0])
  return {other,counts}
}

export function normalizeTrace(rows,dir){
  const normalized=['map @/stock.lua','open @/input.scfareplay','read @/scfa-lua.nx2/manifest.txt']
  const pending=new Set(normalized)
  const trace=rows.map(row=>{
    const item=row.toLowerCase().replaceAll('\\','/').replace(dir.toLowerCase().replaceAll('\\','/'),'@')
    if(!normalized.includes(item))return row
    assert(!row.includes('@')&&pending.delete(item),'duplicate local input')
    return item
  })
  assert.equal(pending.size,0,'absent local input')
  return trace
}

export function checkSummary(stdout,check,exit,ai){
  const count=ai?583:586, errors=ai?[]:mismatches
  assert.equal(exit,ai?0:1)
  for(const key of ['stored','computed'])assert.equal(check[key],12)
  for(const key of ['missing','extra','withoutState'])assert.deepEqual(check[key],[])
  assert.deepEqual(check.different,errors)
  assert.equal(check.equal,12-errors.length)
  assert.equal(check.startup,'equal')
  assert.equal(check.observedStates,count)
  assert.equal(check.lastState,count-1)
  assert.equal(check.absentStates,586-count)
  assert.equal(check.firstAbsentState,ai?583:null)
  const summary='[headless] beats='+count+' last-beat='+(count-1)+' game-over=True desync-reports='+errors.length+' digests=12 '
  assert(stdout.at(-2).startsWith(summary),'unexpected summary')
  assert.equal(stdout.at(-1),'[headless] VERDICT ended=False mismatches='+errors.length+' crash=False')
  assert.equal(stdout.filter(l=>l.includes('VERDICT')).length,1)
  assert.deepEqual(notices(stdout),errors)
}

function notices(rows){
  return rows.filter(l=>l.includes('checksum does not match')).map(l=>{
    const hit=/Beat (\d+) checksum does not match:/.exec(l)
    assert(hit,'unknown checksum notification')
    return Number(hit[1])
  })
}

function read(dir,name){
  const path=join(dir,name)
  const st=lstatSync(path)
  assert(st.isFile()&&st.size>0&&st.size<=4194304&&st.nlink===1,'diagnostic file boundary')
  return readFileSync(path)
}

function files(dir){
  const text=name=>read(dir,name).toString('utf8')
  const rows=name=>text(name).trimEnd().split(/\r?\n/)
  const disk=rows('access.txt')
  return {
    log:rows('reader.log'),out:rows('stdout.txt'),err:text('stderr.txt'),disk,
    sync:read(dir,'sync.bin'),lanes:text('lanes.csv'),
    trace:{states:text('states.txt'),checks:text('checks.txt'),registry:rows('registry.txt'),access:normalizeTrace(disk,dir)}
  }
}

function reviewWarnings(arm,log){
  const rows=log.filter(l=>l.startsWith('warning:')&&!l.includes('checksum does not match'))
  const patterns=arm==='S'?[/GetPreference/,/prefetch set: d3d_textures/,/PROPS NUM/,/ExecutePlan/]:
    [arm==='R'?/GetPreference/:/HasLocalizedVO/,/PROPS NUM/]
  assert.equal(rows.length,patterns.length)
  assert(rows.every((r,i)=>patterns[i].test(r)),'unrecognized startup warning')
  assert.equal(log.filter(l=>l.startsWith('info: Warning:')&&l.includes('mesh defined both inline and by reference')).length,1)
  return log.filter(l=>l.startsWith('warning:')).length
}

async function review(project,stock,dir,arm,data){
  const {log,out,err,disk,trace,lanes,sync}=data
  const binary=diagnostics.receipts.find(r=>r.id===arm).binary
  const pins=await preflight(project,dir,binary)
  assert.deepEqual(readdirSync(join(dir,'scfa')),[])
  assert(!lstatSync(join(dir,'empty.prefs'),{throwIfNoEntry:false}))
  const {status,before,plan}=JSON.parse(read(dir,'status.json'))
  assert.deepEqual(before,pins)
  assert.deepEqual(plan,args(dir))
  assert.equal(status.signal,null)
  assert.equal(status.error,null)
  const ai=arm!=='S', checks=screen(project,dir)
  const stages=markers(err)
  assert.deepEqual(stages,{initializations:1,prefetchKinds:ai?1:0,handles:0,getterReads:arm==='RP'?1:0,failed:[]})
  const original=err.trimEnd().split(/\r?\n/).filter(row=>!row.startsWith('L23 '))
  assert.deepEqual(original,[
    'L22 verified local recording and stock recipe',
    'L22 decoded stock header bytes 2025 armies 4 source 0',
    'L22 producer [Supreme Commander v1.60.   6] profile stock-only'
  ])
  checkSummary(out,checks,status.status,ai)
  assert.deepEqual(notices(log),checks.different)
  assert(out[1].startsWith('[headless] blueprint order: 3778 blueprints written to '))
  assert(out[2].startsWith('[headless] content: 1269 blueprints, 2509 meshes, hash '))
  assert(/^\[headless\] loaded in [0-9.]+s: 4 armies, focus -1$/.test(out[3]))
  assert(log.some(line=>/^info: Active game mods for blueprint loading:\s*\{\s*\}$/.test(line)))
  const {other,counts}=splitSearches(disk,ai)
  const access=auditMounts(log,other,stock,dir)
  if(ai){
    access.operations.list+=trees.length
    access.operations.listed+=counts.reduce((n,v)=>n+v,0)
  }
  assert.equal(Object.values(access.operations).reduce((n,v)=>n+v,0),disk.length)
  assert.equal(trace.registry.length,3778)
  const events=auditVariantFrames(lanes,sync,checks.observedStates)
  assert.deepEqual(events.desyncs,checks.different.map(b=>[b+1,1]))
  assert.deepEqual(events.gameEnded,[])
  assert.deepEqual(events.results,ai?[[378,2,'defeat'],[552,1,'victory']]:[])
  return {arm,binary,exit:status.status,stages,access,aiLists:counts,warnings:reviewWarnings(arm,log),
    gameOver:true,ended:false,crash:false,checks,events}
}

export async function compareRuns(project,stock,dirs){
  const arms=['B','S','R','RP']
  assert.deepEqual(Object.keys(dirs),arms)
  assert.equal(new Set(Object.values(dirs)).size,4)
  assert.deepEqual(await inspect(project,stock,dirs.B),baseline)
  const results=[],comparisons=[]
  let previous=files(dirs.B)
  for(const arm of arms.slice(1)){
    const current=files(dirs[arm])
    const result=await review(project,stock,dirs[arm],arm,current)
    const changes=delta(previous.trace,current.trace)
    assert.deepEqual(current.trace.registry,previous.trace.registry)
    const identicalSync=current.sync.equals(previous.sync),identicalLanes=current.lanes===previous.lanes
    assert.equal(identicalSync,arm!=='R')
    assert.equal(identicalLanes,arm!=='R')
    comparisons.push({from:arms[results.length],to:arm,identicalSync,identicalLanes,...changes})
    results.push(result)
    previous=current
  }
  return {results,comparisons}
}
