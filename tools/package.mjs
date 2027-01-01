import { readFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { selection } from "../spec/inventory/edition.mjs"
import { localLauncher as localScript, playerLauncher as playerScript } from "./local-launcher.mjs"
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

function checkLauncher(edition, nativeLauncher, localLauncher, playerLauncher) {
  requireFact(typeof playerLauncher === "boolean" && (!playerLauncher || edition === "sim-108"),
    "Use --player-launcher only with --edition sim-108")
  requireFact(typeof nativeLauncher === "boolean" && (!nativeLauncher || ["sim-34", "sim-36", "sim-37", "sim-38", "sim-39", "sim-40", "sim-41", "sim-42", "sim-43", "sim-44", "sim-45", "sim-46", "sim-47", "sim-48", "sim-49", "sim-50", "sim-51", "sim-52", "sim-53", "sim-54", "sim-55", "sim-56", "sim-57", "sim-58", "sim-59", "sim-60", "sim-61", "sim-62", "sim-63", "sim-64", "sim-65", "sim-66", "sim-67", "sim-68", "sim-69", "sim-70", "sim-71", "sim-72", "sim-73", "sim-74", "sim-75", "sim-76", "sim-77", "sim-78", "sim-79", "sim-80", "sim-81", "sim-82", "sim-83", "sim-84", "sim-85", "sim-86", "sim-87", "sim-88", "sim-89", "sim-90", "sim-91", "sim-92", "sim-93", "sim-94", "sim-95", "sim-96", "sim-97", "sim-98", "sim-99", "sim-100", "sim-101", "sim-102", "sim-103", "sim-104", "sim-105", "sim-106", "sim-107", "sim-108", "sim-109", "sim-110", "sim-111", "sim-112", "sim-113", "sim-114", "sim-115", "sim-116", "sim-117", "sim-118", "sim-119", "sim-120", "sim-121", "sim-122", "sim-123", "sim-124", "sim-125", "sim-126", "sim-127", "sim-128", "sim-129", "sim-130", "sim-131", "sim-132"].includes(edition)),
    "Use --native-launcher only with --edition sim-34, sim-36, sim-37, sim-38, sim-39, sim-40, sim-41, sim-42, sim-43, sim-44, sim-45, sim-46, sim-47, sim-48, sim-49, sim-50, sim-51, sim-52, sim-53, sim-54, sim-55, sim-56, sim-57, sim-58, sim-59, sim-60, sim-61, sim-62, sim-63, sim-64, sim-65, sim-66, sim-67, sim-68, sim-69, sim-70, sim-71, sim-72, sim-73, sim-74, sim-75, sim-76, sim-77, sim-78, sim-79, sim-80, sim-81, sim-82, sim-83, sim-84, sim-85, sim-86, sim-87, sim-88, sim-89, sim-90, sim-91, sim-92, sim-93, sim-94, sim-95, sim-96, sim-97, sim-98, sim-99, sim-100, sim-101, sim-102, sim-103, sim-104, sim-105, sim-106, sim-107, sim-108, sim-109, sim-110, sim-111, sim-112, sim-113, sim-114, sim-115, sim-116, sim-117, sim-118, sim-119, sim-120, sim-121, sim-122, sim-123, sim-124, sim-125, sim-126, sim-127, sim-128, sim-129, sim-130, sim-131 or sim-132")
  requireFact(typeof localLauncher === "boolean" && [localLauncher, nativeLauncher, playerLauncher].filter(Boolean).length <= 1,
    "Select one launcher profile")
}

export function packageSelection(input) {
  const { edition, args } = selection(input)
  const nativeLauncher = args[0] === "--native-launcher"
  const localLauncher = args[0] === "--local-launcher"
  const playerLauncher = args[0] === "--player-launcher"
  if (nativeLauncher || localLauncher || playerLauncher) args.shift()
  requireFact(!args.some(arg => ["--native-launcher", "--local-launcher", "--player-launcher"].includes(arg)),
    "Misplaced or repeated launcher selection")
  checkLauncher(edition, nativeLauncher, localLauncher, playerLauncher)
  return { edition, nativeLauncher, localLauncher, ...(playerLauncher && { playerLauncher }), args }
}

export function playScript(source, nativeLauncher) {
  requireFact(sha256(source) === "9c73bc09a85438df3939619b20a2741e54f09aa1979bbc6268edd45f253d51da",
    "Changed native launcher source")
  if (nativeLauncher) return source
  const lines = source.toString("utf8").split("\n")
  const previous = lines.filter(line => !line.includes("NativeNegotiation")).map(line => {
    if (line.endsWith("]$AdapterPort,"))
      return "    [Parameter(Mandatory,ParameterSetName='Lobby')][ValidateRange(1,65535)][int]$AdapterPort,"
    if (line.endsWith("]$AutoSeat,"))
      return "    [Parameter(ParameterSetName='Lobby')][ValidateRange(1,2)][int]$AutoSeat,"
    return line
  })
  const historical = Buffer.from(previous.join("\n"))
  requireFact(sha256(historical) === "7036014e323b9a102234be18b8c68af82e139b0637b60a0bb142004f588a96d0",
    "Changed historical launcher")
  return historical
}

export async function generators(edition = "sim-32", nativeLauncher = false, localLauncher = false, playerLauncher = false) {
  checkLauncher(edition, nativeLauncher, localLauncher, playerLauncher)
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
  return { edition, nativeLauncher, localLauncher, playerLauncher, textures:dir=>textures(dir,ids,supplement), models:dir=>models(dir,edition),
    maps, fieldDirectory, skirmish, scenarios:validateScenarios(scenarios) }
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
    const bytes = readFileSync(checkedFile(project,file))
    let payload = path === "Play.ps1" ? playScript(bytes,recipe.nativeLauncher || recipe.playerLauncher) : bytes
    if (path === "Play.ps1" || path === "Play.cmd") {
      if (recipe.playerLauncher) payload = playerScript(path,payload)
      else if (recipe.localLauncher) payload = localScript(path,payload)
    }
    rows.push({...write(path,payload),source:"local",reference:file,revision})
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
  const { edition, nativeLauncher, localLauncher, playerLauncher, args } = packageSelection(process.argv.slice(2))
  const [action,output,engine,faf,...extra] = args
  const install = action === "build" && engine && faf
  const recheck = action === "verify" && !engine && !faf
  requireFact((install || recheck) && output && !extra.length,"Use build <output> <engine-bin> <faf-data> or verify <installation>")
  const recipe = await generators(edition,nativeLauncher,localLauncher,playerLauncher)
  const result = install ? assemble({output,engine,faf},recipe) : verify(output,recipe)
  console.log(install ? "Private installation created" : "Verified against the source specification")
  console.log(resolve(output))
  console.log(result)
}
