import assert from 'node:assert/strict'
import {lstatSync,readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {auditFrames,auditMounts} from './observation.mjs'
import {screen} from './reader-check.mjs'
import {args,preflight} from './invoke.mjs'
import receipt from './reader-build.json' with {type:'json'}

export async function inspect(project,stock,dir){
  const pins=await preflight(project,dir,receipt.binary)
  assert.deepEqual(readdirSync(join(dir,'scfa')),[])
  const read=(name,limit=4096)=>{
    const file=join(dir,name)
    const st=lstatSync(file)
    assert(st.isFile()&&st.nlink===1&&st.size>0&&st.size<=limit,'invalid diagnostic size')
    return readFileSync(file)
  }
  const lines=(file,limit)=>read(file,limit).toString('utf8').trimEnd().split(/\r?\n/)
  const {status,before,plan}=JSON.parse(read('status.json',16384))
  assert.deepEqual(before,pins)
  assert.deepEqual(plan,args(dir))
  assert.equal(status.error,null)
  assert.equal(status.signal,null)
  assert.equal(status.status,1)
  const log=lines('reader.log',65536),out=lines('stdout.txt',16384)
  const exact=(rows,line)=>assert.equal(rows.filter(r=>r===line).length,1,'expected a unique reader marker')
  assert.deepEqual(lines('stderr.txt'),[
    'L22 verified local recording and stock recipe',
    'L22 decoded stock header bytes 2025 armies 4 source 0',
    'L22 producer [Supreme Commander v1.60.   6] profile stock-only'
  ])
  assert(out[1].startsWith('[headless] blueprint order: 3778 blueprints written to '))
  assert(out[2].startsWith('[headless] content: 1269 blueprints, 2509 meshes, hash '))
  assert(/^\[headless\] loaded in [0-9.]+s: 4 armies, focus -1$/.test(out[3]))
  assert(out.at(-2).startsWith('[headless] beats=586 last-beat=585 game-over=True desync-reports=11 digests=12 '))
  exact(out,'[headless] VERDICT ended=False mismatches=11 crash=False')
  assert(log.some(line=>/^info: Active game mods for blueprint loading:\s*\{\s*\}$/.test(line)))
  const access=auditMounts(log,lines('access.txt',4*1024*1024),stock,dir)
  const registry=lines('registry.txt',512*1024)
  assert.equal(registry.length,3778)
  const registrations=registry.map((line,i)=>{
    assert(line.startsWith(i+' '),'registry ordinal')
    const name=line.slice(String(i).length+1)
    assert(name.startsWith('/')||/^[a-z0-9_-]+$/i.test(name),'unknown registration')
    return name
  })
  assert.equal(new Set(registrations).size,3778)
  assert.equal(registrations.filter(name=>!name.startsWith('/')).length,568)
  const events=auditFrames(read('lanes.csv',128*1024).toString('ascii'),read('sync.bin',1024*1024))
  const checks=screen(project,dir)
  const native=rows=>rows.filter(l=>l.includes('checksum does not match')).map(l=>{
    const beat=/Beat (\d+) checksum does not match:/.exec(l)
    assert(beat,'unrecognized checksum message')
    return Number(beat[1])
  })
  const disagreements=Array.from({length:11},(_,i)=>50*i+50)
  assert.deepEqual(native(out),disagreements)
  assert.deepEqual(native(log),disagreements)
  assert.deepEqual(checks.different,disagreements)
  assert(checks.exactCheckCoverage&&checks.expectedStateSpan&&checks.observedStates===586)
  assert.equal(checks.startup,'equal')
  assert.deepEqual(events.desyncs,disagreements.map(b=>[b+1,1]))
  const warnings=log.filter(l=>l.startsWith('warning:'))
  assert.equal(warnings.length,18)
  const patterns=[/AppData directory/,/Can't read lua file/,/empty initial prefs/,/GetPreference/,/prefetch set: d3d_textures/,/PROPS NUM/,/ExecutePlan/]
  const other=warnings.filter(l=>!l.includes('checksum does not match'))
  assert(other.length===patterns.length&&other.every((l,i)=>patterns[i].test(l)),'different warning profile')
  return {binary:pins.reader,exit:status.status,registrations:registry.length,access,checks,events,
    warnings:warnings.length,gameOver:true,ended:false,crash:false}
}
