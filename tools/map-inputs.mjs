import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join,resolve } from 'node:path'
import { checkedFile,distinct,normalized,sha256 } from './files.mjs'
import { recheck } from './package.mjs'
import { engineCommit,gameRevision,inputList,mountFile,project,readTable,reference,validateScenarios } from './runtime.mjs'
import { records } from '../spec/reference/audit.mjs'

const mapDigest='cd22341b8f91ed452cfe79313dd4c35f3433a1aa6bf1b09a30711903ef079c43'
const suffixes={scenario:'_scenario.lua',map:'.scmap',save:'_save.lua',script:'_script.lua'}
const roles=Object.keys(suffixes)
const numbered=(prefix,numbers)=>numbers.map(n=>prefix+String(n).padStart(3,'0'))
const through=n=>Array.from({length:n},(_,i)=>i+1)
const ids=[...numbered('SCMP_',through(40)),...numbered('X1MP_',[...through(12),14,17])]
const pins=inputList()
const archives=pins.filter(row=>row.source==='faf')

export function key(path) {
  const slash=path.replaceAll('\\','/')
  assert(slash.startsWith('/'),'Unrooted virtual path')
  return '/'+normalized(slash.slice(1))
}

export function stockIndex() {
  const text=readFileSync(checkedFile(reference,'maps.json'),'utf8')
  assert.equal(sha256(text.replace(/\r?\n/g,'\r\n')),mapDigest,'Changed stock inventory')
  return JSON.parse(text)
}

function declarations(index,scenarios) {
  assert.equal(index.engine_commit,engineCommit)
  assert.equal(index.candidate_count,54)
  assert.deepEqual(index.maps.map(row=>row.id),ids,'Expected exact ordered stock IDs')
  const stock=index.maps.map(({id,files,scenario_file,scenario,options_file_present})=>{
    assert.equal(options_file_present,false)
    assert.deepEqual(Object.keys(files).sort(),Object.values(suffixes).sort())
    const paths={scenario:scenario_file,map:scenario.map,save:scenario.save,script:scenario.script}
    for (const role of roles) {
      const suffix=suffixes[role]
      assert.equal(paths[role],'/maps/'+id+'/'+id+suffix,'Incorrect stock companion '+id)
      assert(Number.isSafeInteger(files[suffix].bytes) && files[suffix].bytes>0)
      assert.match(files[suffix].sha256,/^[0-9a-f]{64}$/)
    }
    return {id,kind:'stock',paths}
  })
  const independent=validateScenarios(scenarios).map(({id,scenarioFile})=>{
    assert(!/^(?:scmp|x1mp)_\d+$/i.test(id),'Reserved stock ID')
    const stem=scenarioFile.slice(0,-suffixes.scenario.length)
    const paths=Object.fromEntries(roles.map(role=>[role,stem+suffixes[role]]))
    return {id,kind:'independent',paths}
  })
  return [...stock,...independent]
}

function looseFiles(manifest,fields) {
  distinct(manifest.files,'path')
  const expected=new Map(),owners=new Map()
  for (const {id,kind,paths} of fields) {
    const dir=paths.scenario.split('/')[2]
    assert(!owners.has(dir),'Duplicate field directory')
    if (kind==='independent') owners.set(dir,id)
    for (const path of Object.values(paths)) {
      assert(!expected.has(key(path)),'Virtual collision')
      expected.set(key(path),path)
    }
  }
  const files=new Map()
  for (const file of manifest.files) {
    const name=file.path.toLowerCase()
    assert(!/^content\/(?:(?:schook|scfa)\/maps(?:\/|$)|maps$)/.test(name),'Unexpected map redirect or root')
    if (!name.startsWith('content/maps/')) continue
    const path=file.path.slice('content'.length)
    const owner=owners.get(path.split('/')[2])
    assert(file.path.startsWith('content/maps/') && owner && file.source==='maps' && file.reference===owner,
      'Undeclared or mislabeled map input '+file.path)
    if (path.endsWith('.dds')) continue
    assert.equal(expected.get(key(path)),path,'Wrong companion case or undeclared path')
    files.set(key(path),file)
  }
  return files
}

function packages(evidence) {
  const known=new Map()
  for (const {input,bytes,sha256,entries,maps} of evidence) {
    const pin=archives.find(row=>row.reference===input)
    assert(pin && bytes===String(pin.bytes) && sha256===pin.sha256,'Unpinned package evidence')
    assert(!known.has(input),'Duplicate package evidence')
    assert(/^[1-9]\d*$/.test(entries) && Number.isSafeInteger(+entries) &&
      /^(?:0|[1-9]\d*)$/.test(maps) && +maps<=+entries,'Invalid package counts')
    known.set(input,{entries:+entries,maps:+maps})
  }
  return archives.map(({path,reference})=>({provider:path,...known.get(reference)}))
}

function counts(rows) {
  return Object.fromEntries(['present','absent','unknown'].map(status=>[status,rows.filter(r=>r.status===status).length]))
}

export function inspect({manifest,init,index,evidence}) {
  assert.equal(manifest.engine,engineCommit)
  assert.equal(manifest.faf,gameRevision)
  assert(mountFile().equals(init),'Unexpected init or mount order')
  const installed=new Map(manifest.files.map(f=>[f.path,f]))
  for (const pin of pins) assert.deepEqual(installed.get(pin.path),pin,'Runtime input differs '+pin.path)
  const declarationsById=declarations(index,manifest.scenarios)
  const files=looseFiles(manifest,declarationsById)
  const mounts=packages(evidence)
  const unknown=mounts.find(m=>m.maps!==0)
  const fields=declarationsById.map(({id,kind,paths})=>{
    const inputs=roles.map(role=>{
      const path=paths[role]
      const loose=files.has(key(path))
      const status=unknown ? 'unknown' : loose ? 'present' : 'absent'
      return {role,path,status,loose,provider:unknown?.provider ?? 'content'}
    })
    const first=inputs.find(row=>row.status!=='present')
    const replay=inputs.slice(1).find(row=>row.status!=='present')
    const status=inputs.some(row=>row.status==='absent') ? 'absent' : first ? 'unknown' : 'present'
    return {id,kind,status,firstBlocked:first?.role ?? null,replayFirstBlocked:replay?.role ?? null,inputs}
  })
  function totals(kind) {
    const group=fields.filter(f=>f.kind===kind)
    const inputs=group.flatMap(f=>f.inputs)
    return {fields:counts(group),inputs:counts(inputs),loose:inputs.filter(row=>row.loose).length,
      roles:Object.fromEntries(roles.map(role=>[role,counts(inputs.filter(row=>row.role===role))]))}
  }
  return {engine:manifest.engine,faf:manifest.faf,files:manifest.files.length,indexSHA256:mapDigest,
    rootMounts:[...mounts,{provider:'content'}],stock:totals('stock'),independent:totals('independent'),fields}
}

export function checkAtlas(manifest) {
  const atlas=records(readFileSync(checkedFile(project,'spec/atlas/fields.tsv'),'utf8'))
  assert.equal(atlas.length,61)
  assert.deepEqual(manifest.scenarios,atlas.map(row=>({id:row.id,title:row.title,
    scenarioFile:row.scenario,slots:Number(row.slots)})),'Independent field roster changed')
  const files=new Map(manifest.files.map(f=>[f.path,f]))
  for (const row of atlas) for (const role of roles) {
    const path='content'+row.scenario.slice(0,-suffixes.scenario.length)+suffixes[role]
    const file=files.get(path)
    if (file) assert.equal(file.sha256,row[(role==='map'?'terrain':role)+'_sha256'],'Changed companion '+path)
  }
}

export function preflight(edition,root) {
  assert(/^sim-\d+$/.test(edition),'Invalid edition')
  const pin=JSON.parse(readFileSync(checkedFile(join(project,'spec/forms',edition),'edition.json')))
  assert.equal(pin.name,edition)
  const manifest=recheck(root,pin.manifest_sha256)
  checkAtlas(manifest)
  const init=readFileSync(checkedFile(root,'init.lua'))
  const result=inspect({manifest,init,index:stockIndex(),evidence:readTable('fixtures/T353/packages')})
  return {edition,manifestSHA256:pin.manifest_sha256,...result}
}

export function fieldTable(fields) {
  const header=['kind','id','status',...roles,'firstBlocked','provider','replayFirstBlocked','replayProvider']
  const rows=fields.map(({kind,id,status,inputs,firstBlocked,replayFirstBlocked})=>{
    const blocker=role=>[role ?? '-',inputs.find(row=>row.role===role)?.provider ?? '-']
    return [kind,id,status,...inputs.map(row=>row.path),...blocker(firstBlocked),...blocker(replayFirstBlocked)]
  })
  return [header,...rows].map(row=>row.join('\t')).join('\n')+'\n'
}

if (import.meta.main) {
  try {
    const [edition,kit,mode,...other]=process.argv.slice(2)
    assert(edition && kit && !other.length && [undefined,'--summary','--fields'].includes(mode),
      'Usage: node tools/map-inputs.mjs <edition> <installation> [--summary|--fields]')
    const {fields,...summary}=preflight(edition,resolve(kit))
    if (mode==='--fields') process.stdout.write(fieldTable(fields))
    else console.log(JSON.stringify(mode ? summary : {...summary,fields},null,mode ? 2 : 0))
    const {stock,independent}=summary
    if (stock.fields.absent || independent.fields.absent) process.exitCode=2
    else if (stock.fields.unknown || independent.fields.unknown) process.exitCode=3
  } catch (e) { console.error(e.message); process.exitCode=1 }
}
