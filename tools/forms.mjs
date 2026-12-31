import {mkdirSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {edition} from '../spec/forms/editions.mjs'
import {designs} from '../generators/models.mjs'
import {surface} from '../generators/model/surface.mjs'
import {requireFact,sha256} from './files.mjs'

const reference = fileURLToPath(new URL('../spec/reference/',import.meta.url))

export function assetText(entry) {
  return JSON.stringify(entry,(_key,value)=>{
    if (typeof value === 'number') {
      requireFact(Number.isFinite(value),'Expected a finite coordinate')
      if (Object.is(value,-0)) return JSON.rawJSON('-0')
    }
    requireFact(value!==undefined,'Missing design component')
    return value
  })+'\n'
}

function compact(value) {
  const f = Math.fround(value)
  return f===0 ? f : Number(f.toPrecision(9))
}

export function clipRecord(path,frames,duration,motion) {
  const tracks = motion.map(({name,sample})=>{
    let prior
    const keys = Array.from({length:frames},(_,i)=>{
      const key = sample(i/(frames-1)).map(compact)
      requireFact(key.length===7,'Invalid joint key')
      if (prior && key.every((v,k)=>Object.is(v,prior[k]))) return null
      prior=key
      return key
    })
    return [name,keys]
  })
  return {path,duration,frames,tracks}
}

function meshRecord(path,design,detail,count) {
  const joints = design.bones.slice(0,count).map(({name,parent,rest,pitch,restRotation,local,rotation})=>
    [name,parent,rest,restRotation??pitch??0,local,rotation??[1,0,0,0]])
  const parts = []
  surface(design,detail,count,part=>parts.push(part))
  return {path,scale:design.dims,detail,joints,parts,...(design.propBasis ? {propBasis:design.propBasis} : {})}
}

export function recordsOfArt() {
  const meshes = new Map(), clips = new Map()
  for (const {path,design,lod,count,frames,duration,motion} of designs(reference)) {
    requireFact(!meshes.has(path) && !clips.has(path),'Duplicate authored path '+path)
    if (motion) clips.set(path,assetText(clipRecord(path,frames,duration,motion)))
    else meshes.set(path,assetText(meshRecord(path,design,lod,count)))
  }
  requireFact(meshes.size===1436 && clips.size===266,'Unexpected design edition')
  const ordered = records=>[...records.keys()].sort().map(key=>records.get(key)).join('')
  return {meshes:ordered(meshes),clips:ordered(clips)}
}

function run(args) {
  const publish = args.length===2 && args[0]==='--export' && args[1]
  requireFact(publish || !args.length,'Use node tools/forms.mjs [--export NEW_DIRECTORY]')
  const data = recordsOfArt()
  const dir = publish ? resolve(args[1]) : undefined
  if (publish) mkdirSync(dir)
  const approved=publish ? undefined : edition()
  for (const [family,source] of Object.entries(data)) {
    const bytes = Buffer.from(source)
    if (publish) writeFileSync(join(dir,family+'.jsonl'),bytes,{flag:'wx'})
    else requireFact(source===approved[family],'Altered authored record '+family)
    console.log(family,bytes.length,sha256(bytes))
  }
}

if(import.meta.main) run(process.argv.slice(2))
