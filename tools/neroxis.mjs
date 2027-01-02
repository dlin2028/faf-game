import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { lstatSync, readFileSync, readdirSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { checkedFile, fileMatches, hashFile, publish, sha256, treeFiles } from './files.mjs'

const recipes = new Map()

function register(id, identity, digest) {
  const url = new URL('../spec/reference/fixtures/' + id + '/map.json', import.meta.url)
  const text = readFileSync(url, 'utf8').replaceAll('\r\n', '\n')
  assert.equal(sha256(text), identity, 'Changed map recipe ' + id)
  const { mapName, files, version } = JSON.parse(text)
  assert.equal(version, '1.23.0')
  assert.equal(sha256(JSON.stringify(files)), digest, 'Changed inventory for ' + id)
  assert(!recipes.has(mapName), 'Duplicate generated field')
  recipes.set(mapName,{text,digest})
  return mapName
}
const runtime = 'ceee3559c86689fb5833c9b33af295a46e340930e1f747d525fab8ba1cbad0d9'
const generator = { bytes: 24280607, sha256: '7dd7861a4b12a806bfedd5b13fe0a57ed1be41a0f3e9d2ed47df033a76df24fc' }
export const fieldName = register('T525', '5c7e11de9c2f80cd5436e832df281aca1fb1418ca001f30a425e7086a8034fc9',
  '07ce0cb357b393412b55de033cba0e0a12c71ddee19ff2008bb78f1e79cf14e2')
export const sixName = register('T538', 'ddb34657f51bd7d1cdf2fc9fa4ba4fb675a74fe16476c3ea30bcd5ba1e449b57',
  '1cff1f1a21576c9ca06bd812c8fea7cce8bb6bc8eb01a3783695e30b868f9281')

export const eightName = register('T547', '2e519297e447382d6667375f2e24c8fd2beca244795d36eb593c37040f636c50',
  '2c184cc9d2aa2ade4fd4a2c2f49b65d6745ec720880b84d9544dd6750025619d')

export const tenName = register('T599/10', 'be4d3a52ad74b8eefabd9a29af400e80a3c0f6b47c903fab9136303a72add424',
  '94443ec75a46d3a29f81ce88d46fb99b9b5968e3867b8ed64054c2c08a77b606')
export const twelveName = register('T599/12', '52c5b9d1cf796a77c9af8ac4ce19c481e7a6dc4c9b4b8083bde218310d87657d',
  '52a0e4837490e0456e8c1c2c046e7f37add3242942e56580da879642a5f105c4')
export const fourteenName = register('T599/14', 'fe7e46b00210f2ddeee03832ff59d5db09545cbb018ad2ffd3d588cff21990ae',
  '8f05266a884e9e20defb1ddc1db18d5e307859606c81477a94a7f7775e4b10b2')
export const sixteenName = register('T599/16', '5d1e725da4c5a675e8b9d499d27fec83b6ff1429ad4183bbc9497349b0d4cf13',
  '0ff300b8a7f32ea96cb2891742b31fe548ebe5b1402edac9e5a5aebd23be9598')

// Open water for navigation diagnostics. Keep the Player's seven-map catalog fixed.
export const openWaterName = register('T805', 'c30112379e69f13af21cdeb95a8c952da4f8c70c4ad09b230e800cb567f8d9ee',
  'b2c63dc3e61b9760ade4a2c8974ccebe2b52e84b11d60380cc9dada510f1c56d')

export function fieldRecipe(name) {
  assert(recipes.has(name), 'Unsupported Neroxis map or generator version')
  return JSON.parse(recipes.get(name).text)
}

export function checkParameters(output, name = fieldName) {
  const {parameters,mapName} = fieldRecipe(name)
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
  const {version,mapName,parameters,files} = fieldRecipe(name)
  const {digest} = recipes.get(name)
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
  const {mapName} = fieldRecipe(name)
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
    checkParameters(run('--parse'),name)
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
