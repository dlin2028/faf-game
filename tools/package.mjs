import { readFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { selection } from "../spec/inventory/edition.mjs"
import {
  checkedFile, distinct, fileMatches, normalized, publish, requireFact, sha256, treeFiles
} from "./files.mjs"
import {
  engineCommit, gameRevision, inputList, mapAsset, mountFile, prepareInputs,
  project, prop, reference, requiredContent, selectedTextures, validateScenarios
} from "./runtime.mjs"

const revision = "2.0.0"
const files = new Map([["Play.ps1","runtime/Play.ps1"],["Play.cmd","runtime/Play.cmd"],
  ["Maps.ps1","runtime/Maps.ps1"],["Maps.cmd","runtime/Maps.cmd"],["Maps.xaml","runtime/Maps.xaml"],
  ["Recordings.ps1","runtime/Recordings.ps1"],["Recordings.xaml","runtime/Recordings.xaml"],
  ["SkirmishPlan.ps1","runtime/SkirmishPlan.ps1"],["Skirmish.ps1","runtime/Skirmish.ps1"],
  ["Skirmish.xaml","runtime/Skirmish.xaml"],["NOTICE.md","NOTICE.md"]])
const order = (a,b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0
const describe = (path,buffer) => ({path,bytes:buffer.length,sha256:sha256(buffer)})
const serialized = manifest => Buffer.from(JSON.stringify(manifest,null,2)+"\n")

export async function generators(edition = "sim-32") {
  const ids = selectedTextures(edition)
  let supplement
  if (ids.includes("D11")) {
    const { check, draw } = await import("./desktop-textures.mjs")
    supplement = { check:rows=>check(rows,edition), draw }
  }
  const { textures } = await import("../generators/textures.mjs")
  const { models } = await import("../generators/models.mjs")
  const { maps, scenarios, fieldDirectory } = await import("../generators/maps.mjs")
  const { skirmish } = await import("../generators/skirmish.mjs")
  return { edition, textures:dir=>textures(dir,ids,supplement), models:dir=>models(dir,edition), maps, fieldDirectory, skirmish, scenarios:validateScenarios(scenarios) }
}

function provider(recipe, write) {
  const rows = []
  const pending = requiredContent(recipe.scenarios, recipe.edition)
  function accept(source, virtual, buffer) {
    requireFact(typeof virtual === "string" && virtual.startsWith("/"), "Unrooted generated path " + virtual)
    const name = "content"+virtual
    requireFact(normalized(name) === name, "Use the normalized spelling for " + name)
    const row = pending.get(name) ?? mapAsset(name,recipe.scenarios)
    requireFact(row.source === source, "Wrong provider for " + virtual)
    requireFact(Buffer.isBuffer(buffer) && buffer.length > 0, "No data for " + virtual)
    rows.push({...row,revision,...write(name,buffer)})
    pending.delete(name)
  }
  accept("prop","/"+prop,readFileSync(checkedFile(project,"content/"+prop)))
  const fields = []
  for (const [virtual,buffer] of recipe.maps(reference,recipe.scenarios,row=>fields.push(row))) accept("maps",virtual,buffer)
  rows.push({...write("fields.json",recipe.fieldDirectory(recipe.scenarios,fields)),source:"local",reference:"generators/maps.mjs",revision})
  const setup = recipe.skirmish(recipe.scenarios,fields)
  for (const [path,buffer] of [["skirmish.json",setup.catalog],["content/field/session.lua",setup.module]]) {
    rows.push({...write(path,buffer),source:"local",reference:"generators/skirmish.mjs",revision})
  }
  for (const source of ["models","textures"]) {
    for (const [virtual,buffer] of recipe[source](reference)) accept(source,virtual,buffer)
  }
  requireFact(pending.size === 0,"Missing provider file " + pending.keys().next().value)
  for (const [path,file] of files) {
    rows.push({...write(path,readFileSync(checkedFile(project,file))),source:"local",reference:file,revision})
  }
  rows.push({...write("init.lua",mountFile()),source:"local",reference:"tools/runtime.mjs",revision})
  return rows
}

function expected(recipe,write) {
  const paths = [...inputList(),...provider(recipe,write)]
  distinct(paths,"path")
  return {
    format:1, revision, engine:engineCommit, faf:gameRevision, scenarios:recipe.scenarios, files:paths.sort(order)
  }
}

function check(root, manifest, used) {
  const bytes = serialized(manifest)
  requireFact(readFileSync(checkedFile(root,"manifest.json")).equals(bytes),"Manifest differs from the specified build")
  const paths = treeFiles(root)
  const names = used ? paths.filter(n => n !== "bin/scfa_diag.log") : paths
  const wanted = [...manifest.files.map(r=>r.path),"manifest.json"].sort()
  const mismatch = names.findIndex((v,i)=>v!==wanted[i])
  requireFact(mismatch === -1 && names.length === wanted.length,
    "Unexpected or missing file " + (names[mismatch] ?? wanted[names.length]))
  for (const row of manifest.files) fileMatches(join(root,row.path),row)
  return {files:manifest.files.length,bytes:manifest.files.reduce((s,r)=>s+r.bytes,0),manifest:sha256(bytes),
    diagnosticLog:paths.length !== names.length}
}

export function recheck(root, identity) {
  const bytes = readFileSync(checkedFile(root,'manifest.json'))
  requireFact(sha256(bytes) === identity, 'Installation manifest changed')
  const manifest = JSON.parse(bytes)
  check(root,manifest,true)
  return manifest
}

export function verify(root, recipe) {
  return check(resolve(root),expected(recipe,describe),true)
}

export function assemble({output,engine,faf},recipe) {
  const inputs = prepareInputs({engine,faf})
  const forbidden = [engine,faf,...["spec","content","generators","tools","tests","runtime"].map(f=>join(project,f))]
  return publish(output,forbidden,({draft,write,copy})=>{
    const manifest = expected(recipe,write)
    for (const {source,row} of inputs) copy(source,row.path,row)
    write("manifest.json",serialized(manifest))
    return check(draft,manifest,false)
  })
}

if (import.meta.main) {
  const { edition, args: [action,output,engine,faf,...extra] } = selection(process.argv.slice(2))
  const install = action === "build" && engine && faf
  const recheck = action === "verify" && !engine && !faf
  requireFact((install || recheck) && output && !extra.length,"Use build <output> <engine-bin> <faf-data> or verify <installation>")
  const recipe = await generators(edition)
  const result = install ? assemble({output,engine,faf},recipe) : verify(output,recipe)
  console.log(install ? "Private installation created" : "Verified against the source specification")
  console.log(resolve(output))
  console.log(result)
}
