import { createHash } from "node:crypto"
import {
  closeSync, constants, copyFileSync, lstatSync, mkdirSync, mkdtempSync, openSync,
  readdirSync, readSync, renameSync, writeFileSync
} from "node:fs"
import { basename, dirname, join, parse, relative, resolve, sep } from "node:path"

export function requireFact(test, message) {
  if (!test) throw Error(message)
}

export const sha256 = bytes => createHash("sha256").update(bytes).digest("hex")

export function hashFile(path) {
  const f = openSync(path, "r")
  try {
    const hash = createHash("sha256")
    const chunk = Buffer.allocUnsafe(2 ** 20)
    let bytes = 0
    for (;;) {
      const count = readSync(f, chunk, 0, chunk.length, null)
      if (!count) return { bytes, sha256: hash.digest("hex") }
      bytes += count
      hash.update(chunk.subarray(0, count))
    }
  } finally {
    closeSync(f)
  }
}

export function normalized(name) {
  requireFact(typeof name === "string" && /^[a-zA-Z0-9()_. /-]+$/.test(name), "Invalid file name " + name)
  for (const part of name.split("/")) {
    requireFact(part.length && !/[. ]$/.test(part) && !/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:[ .]|$)/i.test(part),
      "Invalid path component in " + name)
  }
  return name.toLowerCase()
}

export function distinct(rows, field) {
  const found = new Set()
  for (const item of rows) {
    const key = normalized(item[field])
    requireFact(!found.has(key), "Duplicate entry " + key)
    found.add(key)
  }
  return found
}

export function isWithin(parent, child) {
  const rel = relative(resolve(parent),resolve(child))
  return !rel || (rel !== ".." && !rel.startsWith(".." + sep) && !parse(rel).root)
}

function assertDirectory(path, create = false) {
  const full = resolve(path)
  const root = parse(full).root
  let folder = root
  for (const part of full.slice(root.length).split(sep).filter(Boolean)) {
    folder = join(folder,part)
    const stat = lstatSync(folder, {throwIfNoEntry:false})
    if (!stat && create) mkdirSync(folder)
    else requireFact(stat?.isDirectory() && !stat.isSymbolicLink(), "Missing or linked directory " + folder)
  }
  return full
}

export function checkedFile(root, file) {
  normalized(file)
  const path = join(root,file)
  assertDirectory(dirname(path))
  const info = lstatSync(path, {throwIfNoEntry:false})
  requireFact(info?.isFile() && !info.isSymbolicLink(), "Missing or linked file " + file)
  return path
}

export function fileMatches(file, row) {
  const identity = hashFile(file)
  requireFact(identity.bytes === row.bytes && identity.sha256 === row.sha256, "Unexpected contents of " + file)
}

export function treeFiles(root) {
  const files = []
  function visit(folder) {
    for (const entry of readdirSync(join(root,folder), {withFileTypes:true})) {
      const name = folder ? folder + "/" + entry.name : entry.name
      normalized(name)
      requireFact(!entry.isSymbolicLink(), "Linked package entry " + name)
      if (entry.isDirectory()) {
        requireFact(name.toLowerCase() !== "bin/scfa_diag.log","Expected a regular diagnostic log")
        visit(name)
      }
      else {
        requireFact(entry.isFile(), "Unsupported package entry " + name)
        files.push(name)
      }
    }
  }
  assertDirectory(root)
  visit("")
  return files.sort()
}

export function freshDirectory(path, forbidden = []) {
  const full = resolve(path)
  for (const root of forbidden) requireFact(!isWithin(root,full), 'Output overlaps input ' + root)
  assertDirectory(dirname(full),true)
  mkdirSync(full)
  return full
}

export function publish(output, forbidden, build) {
  const target = resolve(output)
  requireFact(!lstatSync(target, {throwIfNoEntry:false}), "Choose a new output directory. Already exists " + target)
  for (const path of forbidden) requireFact(!isWithin(path,target), "Cannot build inside an input tree " + path)
  const parent = assertDirectory(dirname(target),true)
  const draft = mkdtempSync(join(parent,"." + basename(target) + "-"))
  const files = new Set()
  function reserve(name) {
    const key = normalized(name)
    requireFact(!files.has(key), "Duplicate output " + key)
    files.add(key)
    const path = join(draft,name)
    assertDirectory(dirname(path),true)
    return path
  }
  function write(name,bytes) {
    requireFact(Buffer.isBuffer(bytes) && bytes.length, "Expected non-empty bytes for " + name)
    writeFileSync(reserve(name),bytes,{flag:"wx"})
    return {path:name, bytes:bytes.length, sha256:sha256(bytes)}
  }
  function copy(source,name,identity) {
    const file = reserve(name)
    copyFileSync(source,file,constants.COPYFILE_EXCL)
    fileMatches(file,identity)
    return {path:name,bytes:identity.bytes,sha256:identity.sha256}
  }
  const result = build({draft,write,copy})
  const delays = [40,80,160,320,640,640]
  for (let i=0; ; i++) {
    assertDirectory(draft)
    requireFact(!lstatSync(target,{throwIfNoEntry:false}), "Output appeared during build " + target)
    try {
      renameSync(draft,target)
      return result
    } catch (error) {
      if (process.platform !== 'win32' || i === delays.length ||
          !['EPERM','EBUSY'].includes(error.code)) throw error
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,delays[i])
    }
  }
}
