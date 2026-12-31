import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { hash } from 'node:crypto'
import { mkdirSync, mkdtempDisposableSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { packageSelection, generators, playScript } from '../tools/package.mjs'
import { localLauncher, playerLauncher } from '../tools/local-launcher.mjs'
import { edition } from '../tools/replay/selection.mjs'

const flags = ['--edition', 'sim-108']
const player = '--player-launcher'
const source = name => readFileSync(new URL('../runtime/'+name, import.meta.url))
const native = playScript(source('Play.ps1'), true)
const local = localLauncher('Play.ps1', playScript(native, false))
const script = playerLauncher('Play.ps1', native)

test('T512 requires an explicit, exclusive Player selection for build and verification', async () => {
  for (const args of [['build','out','bin','faf'], ['verify','out']]) {
    const input = Object.freeze([...flags,player,...args])
    assert.deepEqual(packageSelection(input), {
      edition:'sim-108', nativeLauncher:false, localLauncher:false, playerLauncher:true, args,
    })
    for (const bad of [
      [player,...args], ['--edition','sim-107',player,...args],
      [player,...flags,...args], [...flags,...args,player],
      ...[player,'--native-launcher','--local-launcher'].flatMap(other=>[
        [...flags,player,other,...args], [...flags,other,player,...args],
      ]),
    ]) assert.throws(()=>packageSelection(bad))
  }
  assert.equal((await generators('sim-108',false,false,true)).playerLauncher,true)
  for (const args of [['sim-107',false,false,true],['sim-108',false,false,1],
    ['sim-108',true,false,true],['sim-108',false,true,true]]) {
    await assert.rejects(generators(...args))
  }
})

test('T512 changes only adapter validation and negotiation in the isolated launchers', () => {
  const cmd = source('Play.cmd')
  assert.deepEqual(playerLauncher('Play.cmd',cmd),localLauncher('Play.cmd',cmd))
  const lines = local.toString().split('\n')
  const actual = script.toString().split('\n')
  assert.equal(lines.length,actual.length)
  const changes = actual.filter((line,i)=>line!==lines[i])
  assert.equal(changes.length,3)
  for (const [i,key] of ['AdapterPort','AutoSeat'].entries()) {
    assert.equal(changes[i],native.toString().split('\n').find(line=>line.endsWith(']$'+key+',')))
  }
  assert.equal(changes[2],"    $launch += @('/gpgnet',('127.0.0.1:' + $AdapterPort))")
  assert.equal(hash('sha256',script),'d6782d91b7309dab97623fec4ea9281807c4d2410dd8a09901d01a3ecab35e78')
  assert.deepEqual(edition('5f7357e5407501a2ffa253bdb0f5be4adc63d9a4f5c036eec0d2c69fd1f26854'),{build:'sim-108',launcher:'Player'})
  for (const bad of [local,script,native.subarray(1)]) assert.throws(()=>playerLauncher('Play.ps1',bad))
  assert.throws(()=>playerLauncher('Maps.cmd',cmd))
})

for (const shell of ['powershell.exe','pwsh.exe']) {
  test('T512 checks Player, Local and Native plans in '+shell,{skip:process.platform!=='win32'},()=>{
    const temp = mkdtempDisposableSync(join(tmpdir(),'player plans '))
    try {
      const root = temp.path
      const launcher = join(root,'Play.ps1')
      const old = join(root,'Local.ps1'), control = join(root,'Native.ps1')
      const scenarioFile = '/maps/relay_plain.v0001/relay_plain_scenario.lua'
      const game = {format:1,faf:3840,files:Array(191).fill(null),scenarios:[{id:'relay_plain',scenarioFile}]}
      mkdirSync(join(root,'content/maps/relay_plain.v0001'),{recursive:true})
      for (const [file,data] of [[launcher,script],[old,local],[control,native],
        [join(root,'manifest.json'),JSON.stringify(game)],[join(root,'content',scenarioFile),'']]) {
        writeFileSync(file,data,{flag:'wx'})
      }
      const before = readdirSync(root,{recursive:true})
      const result = spawnSync(shell,['-NoProfile','-NonInteractive','-File',
        join(import.meta.dirname,'player-launcher.ps1'),'-Root',root,'-Local',old,'-Native',control],
        {encoding:'utf8',windowsHide:true})
      assert.equal(result.status,0,result.stderr)
      assert.match(result.stdout,/Player plans passed\./)
      assert.deepEqual(readdirSync(root,{recursive:true}),before)
    } finally {
      temp.remove()
    }
  })
}
