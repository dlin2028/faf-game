import {readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {records} from '../spec/reference/audit.mjs'
import {checkedFile,distinct,fileMatches,publish,requireFact,sha256,treeFiles} from './files.mjs'
import {engineCommit,gameRevision,inputList,prepareInputs,project,validateScenarios} from './runtime.mjs'

const revision='reproduction-sim-24'
const ledger='spec/reproduction/sim-24.tsv'
const pin='3348566ec5a6547598a1c8c9f3d0daaef1e79b22760414df63c8907af9b8fdf5'
const text=name=>readFileSync(checkedFile(project,name),'utf8').replaceAll('\r\n','\n')
const order=(a,b)=>a.path<b.path?-1:a.path>b.path?1:0

function designs() {
  const data=text(ledger)
  requireFact(sha256(data)===pin && data.startsWith('path\tbytes\tsha256\n'),'Unexpected reconstruction ledger')
  const rows=records(data,ledger).map(({path,bytes,sha256})=>{
    requireFact(/^[1-9]\d*$/.test(bytes)&&Number.isSafeInteger(+bytes)&&/^[0-9a-f]{64}$/.test(sha256),'Invalid file identity')
    return {path,bytes:+bytes,sha256,source:'reproduction',reference:ledger,revision}
  })
  requireFact(rows.every((row,i)=>!i||row.path>rows[i-1].path),'Unexpected ledger order')
  requireFact(rows.length===6276 && rows.reduce((n,r)=>n+r.bytes,0)===2664072457,'Incomplete reconstruction')
  const types=new Map([['maps',1037],['dds',3535],['sca',266],['scm',1436],['bp',1],['init.lua',1]])
  for (const {path} of rows) {
    const family=path.startsWith('content/maps/')?'maps':path.startsWith('content/')?path.split('.').at(-1):path
    requireFact(types.has(family),'Unexpected provider input '+path)
    types.set(family,types.get(family)-1)
  }
  requireFact([...types.values()].every(n=>!n),'Incorrect file counts')
  return rows
}

export function loadReconstruction() {
  const file='spec/atlas/fields.tsv'
  const scenarios=validateScenarios(records(text(file),file).map(r=>({
    id:r.id,title:r.title,scenarioFile:r.scenario,slots:Number(r.slots)
  })))
  const generated=designs()
  const names=distinct(generated,'path')
  requireFact(scenarios.length===61&&scenarios.every(s=>names.has('content'+s.scenarioFile)),'Missing scenario')
  const files=[...generated,...inputList()].sort(order)
  distinct(files,'path')
  const manifest={format:1,revision,engine:engineCommit,faf:gameRevision,scenarios,files}
  const bytes=Buffer.from(JSON.stringify(manifest,null,2)+'\n')
  const identity=sha256(bytes)
  requireFact(identity==='064e36627c4e302c0c28b98a4c6db70bad08dca16dcfc03f1c3244dcefd13806','Unrecognized reconstruction manifest')
  return {manifest,bytes,identity}
}

export function compareFileSet(root,rows) {
  distinct(rows,'path')
  const expected=rows.map(r=>r.path).sort()
  const actual=treeFiles(root)
  const changed=actual.findIndex((p,i)=>p!==expected[i])
  requireFact(changed===-1&&actual.length===expected.length,
    'Unexpected or missing file '+(actual[changed]??expected[actual.length]))
  for (const row of rows) fileMatches(join(root,row.path),row)
}

export function verifyReconstruction(root) {
  const expected=loadReconstruction()
  requireFact(readFileSync(checkedFile(root,'manifest.json')).equals(expected.bytes),'Reproduction manifest differs')
  compareFileSet(root,[...expected.manifest.files,{path:'manifest.json',bytes:expected.bytes.length,sha256:expected.identity}])
  return expected
}

export function installReconstruction({data,engine,faf,output}) {
  const {manifest,bytes,identity}=loadReconstruction()
  const generated=manifest.files.filter(r=>r.source==='reproduction')
  compareFileSet(data,generated)
  const inputs=prepareInputs({engine,faf})
  return publish(output,[data,engine,faf,join(project,'spec')],({draft,write,copy})=>{
    for(const row of generated)copy(checkedFile(data,row.path),row.path,row)
    for(const {source,row} of inputs)copy(source,row.path,row)
    write('manifest.json',bytes)
    requireFact(verifyReconstruction(draft).identity===identity,'Reproduction changed during assembly')
    return identity
  })
}

if (import.meta.main) {
  const args=process.argv.slice(2)
  if(args.length===2 && args[0]==='check') console.log(verifyReconstruction(resolve(args[1])).identity)
  else {
    requireFact(args.length===5 && args[0]==='install',
      'Use install <provider> <engine-bin> <faf-data> <new-tree> or check <tree>')
    const [data,engine,faf,output]=args.slice(1).map(name=>resolve(name))
    console.log(installReconstruction({data,engine,faf,output}))
  }
}
