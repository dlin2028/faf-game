import assert from 'node:assert/strict'
import { lstatSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { arsenicProfile } from './evidence.mjs'
import { checkedFile, fileMatches, freshDirectory, isWithin } from './files.mjs'
import { recheck } from './package.mjs'
import { arsenicTransfer } from './transfer.mjs'
import { runArsenic } from './trial.mjs'

const text=(dir,path)=>readFileSync(checkedFile(dir,path),'utf8')
const save=(dir,name,item)=>writeFileSync(join(dir,name+'.json'),JSON.stringify(item,null,2)+'\n',{flag:'wx'})

export function compareInstallations(p,i,edition='sim-103') {
  const profile=arsenicProfile(edition)
  assert.equal(p.scenarios.length,61)
  const result=compareInventory(p,i)
  assert.deepEqual([result.generated,result.bytes,result.runtime,result.additional.length],[6370,profile.bytes,191,14])
  return result
}

export function compareInventory(p,i) {
  assert.deepEqual(p.scenarios,i.scenarios)
  const left=new Map(p.files.map(r=>[r.path,r]))
  assert.equal(left.size,p.files.length)
  let generated=0,bytes=0
  for(const r of i.files){
    const s=left.get(r.path)
    assert(s && s.bytes===r.bytes && s.sha256===r.sha256,r.path)
    left.delete(r.path)
    if(r.source==='reproduction'){
      generated++
      bytes+=r.bytes
    } else assert.deepEqual(r,s)
  }
  const runtime=i.files.length-generated
  return {generated,bytes,runtime,additional:[...left.keys()]}
}

export function compareLiveRows(first,second,step) {
  const lines=s=>s.trimEnd().split(/\r?\n/)
  const a=lines(first),b=lines(second)
  const count=Math.max(a.length,b.length)
  let differences=0,firstTick=null
  for(let i=0;i<count;i++)if(a[i]!==b[i]){
    differences++
    firstTick??=i*step
  }
  return {production:a.length,independent:b.length,differences,firstTick}
}

function compareWriters(dir,p,i) {
  const compare=(path,step)=>compareLiveRows(text(p.base,path),text(i.base,path),step)
  const states=compare('server/state.txt',1),checks=compare('server/digests.txt',50)
  save(dir,'live',{states,checks})
  assert.equal(states.differences+checks.differences,0,'Live streams differ')
  assert.equal(text(p.base,'match.lua'),text(i.base,'match.lua'))
  assert.equal(p.result.lastBeat,i.result.lastBeat)
  assert.deepEqual(p.result.players,i.result.players)
}

function installation(root,digest) {
  const manifest=recheck(root,digest)
  for(const {path} of [...manifest.files,{path:'manifest.json'}])
    assert.equal(lstatSync(join(root,path)).nlink,1,'Shared file '+path)
  return manifest
}

export async function exchange(p,i,output,edition='sim-103') {
  const {pins}=arsenicProfile(edition)
  const {production,independent}=pins
  assert(!isWithin(p,i) && !isWithin(i,p),'Overlapping installations')
  const dir=freshDirectory(output,[p,i])
  const roles=['P','I','P-on-I','I-on-P']
  let stage='inputs',next=0
  const writers=[]
  function verify(){
    const contents=compareInstallations(installation(p,production),installation(i,independent),edition)
    for(const {base,result} of writers)
      fileMatches(checkedFile(base,'server/game.scfareplay'),result.replay)
    return contents
  }
  async function play(root,pin){
    const name=roles[next++],run=join(dir,name)
    stage=name
    const trial=await runArsenic(root,run,pin)
    assert.equal(trial.passed,true,name+' own replay failed')
    const writer={root,base:join(run,'001'),result:trial.outcomes[0]}
    writers.push(writer)
    verify()
    return writer
  }
  async function reopen(writer,other){
    const name=roles[next++]
    stage=name
    const report=await arsenicTransfer(writer.root,writer.base,other,join(dir,name))
    const {states,checks}=report.includingShutdown
    assert(states && checks,name+' shutdown disagreement')
    verify()
    return report.includingShutdown
  }
  try{
    const inputs=verify()
    save(dir,'inputs',{...pins,...inputs})
    const first=await play(p,production)
    const second=await play(i,independent)
    stage='live'
    compareWriters(dir,first,second)
    const fromP=await reopen(first,i)
    const fromI=await reopen(second,p)
    const report={passed:true,fromP,fromI,lastBeat:first.result.lastBeat,players:first.result.players}
    save(dir,'exchange',report)
    return report
  } catch(error) {
    save(dir,'failure',{stage,unopened:roles.slice(next),reason:error.message})
    throw error
  }
}

export function exchangeArgs(args) {
  const explicit=args[0]==='--edition'
  const edition=explicit?args[1]:'sim-103'
  arsenicProfile(edition)
  const paths=explicit?args.slice(2):args
  assert(paths.length===3 && paths.every(p=>p && !p.startsWith('--')),
    'Expected [--edition sim-103|sim-106|sim-107|sim-108] production independent new-output')
  return [...paths.map(p=>resolve(p)),edition]
}

if(import.meta.main)console.log(await exchange(...exchangeArgs(process.argv.slice(2))))
