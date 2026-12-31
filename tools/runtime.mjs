import { readFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { meshTables, clipTables, profile } from "../spec/inventory/edition.mjs"
import { records } from "../spec/reference/audit.mjs"
import { checkedFile, distinct, fileMatches, requireFact } from "./files.mjs"
import { threeFields as generatedFields } from './neroxis-field.mjs'

export const project = resolve(import.meta.dirname,"..")
export const reference = join(project,"spec/reference")
export const engineCommit = "3478e1617c8d20e97d5ec1789c58b70ebf759406"
export const gameRevision = 3840
export const selectedTextures = edition => profile(edition).desktop.map(([tag])=>tag)
export const textureSets = selectedTextures()
const order = ["effects","env","etc","loc","lua","meshes","projectiles","textures","units"]

export const readTable = file => records(readFileSync(checkedFile(reference,file + ".tsv"),"utf8"),file)

export function inputList() {
  const inputs = readTable("runtime-inputs").map(({source,relative,bytes,sha256}) => {
    const dir = {engine:"bin",faf:"packages"}[source]
    requireFact(typeof dir === "string", "Unknown external input " + source)
    requireFact(/^[1-9]\d*$/.test(bytes) && /^[a-f0-9]{64}$/.test(sha256), "Invalid pin for " + relative)
    return {path:dir + "/" + relative, bytes:Number(bytes), sha256, source, reference:relative,
      revision:source === "engine" ? engineCommit : String(gameRevision)}
  })
  distinct(inputs, "path")
  requireFact(inputs.length === 191 && inputs.reduce((s,r) => s+r.bytes,0) === 799790333, "Incomplete runtime pin set")
  const archives = inputs.filter(x => x.source === "faf").map(x => x.reference)
  requireFact(archives.join("/") === order.map(n => n + ".nx2").join("/"), "Incorrect archive order")
  return inputs
}

export function prepareInputs(directories) {
  return inputList().map(row => {
    const source = checkedFile(directories[row.source],row.reference)
    fileMatches(source,row)
    return {source,row}
  })
}

export function mountFile() {
  const all = [...order.map(n => "packages/" + n + ".nx2"), "content"]
  return Buffer.from([
    "path = {",
    ...all.map(rel => '    { dir = InitFileDir .. "/' + rel + '", mountpoint = "/" },'),
    "}",
    'hook = { "/schook" }',
    "protocols = {}",
    ""
  ].join("\n"))
}

export function validateScenarios(scenarios) {
  const duel = JSON.parse(readFileSync(checkedFile(reference,"scenario-duel.json"),"utf8"))
  requireFact(Array.isArray(scenarios) && scenarios.length, "Missing scenarios")
  distinct(scenarios,"id")
  distinct(scenarios.map(x=>({name:x.scenarioFile.slice(1)})),"name")
  const first = scenarios[0]
  requireFact(first.id === duel.id && first.title === duel.title && first.scenarioFile === duel.expected.scenarioFile &&
    first.slots === duel.starts.length, "First scenario must match the duel")
  return scenarios.map(({id,title,scenarioFile,slots}) => {
    const generated = generatedFields.find(field => field.id === id)
    if (generated) {
      requireFact(scenarioFile === generated.scenarioFile && slots === generated.slots && title === generated.title,
        'Invalid Neroxis scenario')
      return {id,title,scenarioFile,slots}
    }
    requireFact(/^[a-z][a-z0-9_]*$/.test(id) && !/^scmp_\d+$/.test(id), "Invalid local map ID " + id)
    requireFact(/^[A-Za-z0-9()' -]{1,64}$/.test(title) && Number.isInteger(slots) && slots >= 2 && slots <= 8,
      "Check map title or player count for " + id)
    const pattern = new RegExp("^/maps/" + id + "\\.v(?!0000)\\d{4}/" + id + "_scenario\\.lua$")
    requireFact(pattern.test(scenarioFile), "Unexpected map path " + scenarioFile)
    return {id,title,scenarioFile,slots}
  })
}

export const prop = "props/defaultwreckage/defaultwreckage_prop.bp"

export function requiredContent(scenarios, edition) {
  const sets = selectedTextures(edition)
  const entries = [{path:"content/"+prop,source:"prop",reference:"content/"+prop}]
  for (const [key,tables] of [
    ["textures",["texture-dimensions",...sets.map(id=>"fixtures/"+id+"/textures-extra")]],
    ["models",[...meshTables(edition),...clipTables(edition)]]
  ]) {
    for (const file of tables) for (const row of readTable(file)) {
      requireFact(row.vpath.startsWith("/"), "Unrooted provider path in " + file)
      entries.push({path:"content"+row.vpath,source:key,reference:"spec/reference/"+file+".tsv"})
    }
  }
  for (const map of scenarios) {
    const base = "content" + map.scenarioFile.slice(0,-"_scenario.lua".length)
    for (const suffix of [".scmap","_scenario.lua","_save.lua","_script.lua"]) {
      entries.push({path:base+suffix,source:"maps",reference:map.id})
    }
  }
  distinct(entries,"path")
  return new Map(entries.map(item=>[item.path,item]))
}

export function mapAsset(path,scenarios) {
  const map = scenarios.find(m => path.startsWith("content" + m.scenarioFile.slice(0,m.scenarioFile.lastIndexOf("/")+1)))
  requireFact(map && path.endsWith(".dds"), "Undeclared provider file " + path)
  return {path,source:"maps",reference:map.id}
}
