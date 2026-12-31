import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { lstatSync, readFileSync, readdirSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { checkedFile, fileMatches, hashFile, publish, sha256, treeFiles } from './files.mjs'

const recipe = readFileSync(new URL('../spec/reference/fixtures/T525/map.json', import.meta.url), 'utf8')
  .replaceAll('\r\n', '\n')
assert.equal(sha256(recipe), '5c7e11de9c2f80cd5436e832df281aca1fb1418ca001f30a425e7086a8034fc9')
const { version, mapName, parameters, files } = JSON.parse(recipe)
const runtime = 'ceee3559c86689fb5833c9b33af295a46e340930e1f747d525fab8ba1cbad0d9'
const generator = { bytes: 24280607, sha256: '7dd7861a4b12a806bfedd5b13fe0a57ed1be41a0f3e9d2ed47df033a76df24fc' }
const digest = '07ce0cb357b393412b55de033cba0e0a12c71ddee19ff2008bb78f1e79cf14e2'

export const fieldName = mapName

export function fieldRecipe(name) {
  assert.equal(name, mapName, 'Unsupported Neroxis map or generator version')
  return JSON.parse(recipe)
}

export function checkParameters(output) {
  // JSON.parse would round a 64-bit integer. Check its token before conversion.
  const token = /("seed"\s*:\s*)(-?(?:0|[1-9]\d*))(?=\s*[,}])/g
  const hits = [...output.matchAll(token)]
  assert.equal(hits.length, 1, 'Expected one decimal generator seed')
  assert.equal(hits[0][2], parameters.seed, 'Unexpected generator seed')
  const verified = JSON.parse(output.replace(token, '$1"$2"'))
  assert.deepEqual(verified, { parameters, mapName })
  return verified
}

function dependencies(javaHome, jar) {
  fileMatches(checkedFile(dirname(jar), basename(jar)), generator)
  const rows = treeFiles(javaHome).map(path => ({ path, ...hashFile(join(javaHome, path)) }))
  assert.equal(sha256(JSON.stringify(rows)), runtime, 'Unexpected Java runtime')
  return checkedFile(javaHome, 'bin/java.exe')
}

export function verifyField(folder, name) {
  fieldRecipe(name)
  assert.equal(basename(resolve(folder)), name, 'Unexpected generated folder')
  const paths = treeFiles(folder)
  assert.deepEqual(paths, files.map(row => row.path), 'Unexpected generated inventory')
  const dirs = readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isDirectory())
  assert.equal(dirs.length, 2, 'Unexpected generated directories')
  for (const row of files) {
    const file = checkedFile(folder, row.path)
    assert.equal(lstatSync(file).nlink, 1, 'Shared generated file')
    fileMatches(file, row)
  }
  assert.equal(sha256(JSON.stringify(files)), digest)
  return { version, mapName, seed: parameters.seed, files: files.length,
    bytes: files.reduce((total, row) => total + row.bytes, 0), digest }
}

export function generateField(output, name, javaHome, jarPath) {
  fieldRecipe(name)
  const home = resolve(javaHome)
  const jar = resolve(jarPath)
  const java = dependencies(home, jar)
  return publish(output, [home, dirname(jar)], ({ draft }) => {
    const args = ['-Duser.home=' + draft, '-Djava.io.tmpdir=' + draft, '-XX:ActiveProcessorCount=4',
      '-Xmx2g', '-XX:-UsePerfData', '-jar', jar, '--map-name', name]
    const env = { USERPROFILE: draft, HOME: draft, TEMP: draft, TMP: draft }
    for (const key of ['SystemRoot', 'WINDIR', 'SystemDrive', 'PROCESSOR_ARCHITECTURE', 'NUMBER_OF_PROCESSORS']) {
      if (process.env[key]) env[key] = process.env[key]
    }
    const run = (...extra) => execFileSync(java, [...args, ...extra], {
      cwd: draft, env, windowsHide: true, timeout: 180000, encoding: 'utf8', maxBuffer: 2 ** 20
    })
    checkParameters(run('--parse'))
    run('--out-path', draft)
    assert.deepEqual(readdirSync(draft), [mapName], 'Unexpected generation output')
    const result = verifyField(join(draft, mapName), name)
    dependencies(home, jar)
    return result
  })
}

if (import.meta.main) {
  const [command, root, name, javaHome, jar, ...rest] = process.argv.slice(2)
  assert(root && name && !rest.length &&
    ((command === 'generate' && javaHome && jar) || (command === 'verify' && !javaHome && !jar)),
  'Use generate <new-root> <name> <java-home> <generator-jar> or verify <root> <name>')
  fieldRecipe(name)
  const result = command === 'generate' ? generateField(root, name, javaHome, jar)
    : verifyField(join(root, name), name)
  console.log(JSON.stringify(result))
}
