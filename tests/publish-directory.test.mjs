import assert from 'node:assert/strict'
import fs from 'node:fs'
import { syncBuiltinESMExports } from 'node:module'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { install } from '../spec/reproduction/desktop.mjs'
import { publish } from '../tools/files.mjs'

function exercise(root, make, codes, compete = false) {
  const dest = join(root,'new')
  const rename = fs.renameSync
  const waits = []
  const pause = Atomics.wait
  let tries = 0
  try {
    fs.renameSync = (from,to) => {
      assert.equal(to,dest)
      const code = codes[tries++]
      if (!code) return rename(from,to)
      if (compete) fs.writeFileSync(to,'occupied',{flag:'wx'})
      throw Object.assign(Error(code),{code})
    }
    Atomics.wait = (_a,_b,_c,ms) => waits.push(ms)
    syncBuiltinESMExports()
    const windows = process.platform === 'win32'
    if (!windows || codes[0]==='EIO' || codes.length>6 || compete) {
      const failure = compete && windows ? /Destination exists|Output appeared/ : {code:codes[0]}
      assert.throws(()=>make(dest,root),failure)
      if (compete) assert.equal(fs.readFileSync(dest,'utf8'),'occupied')
      else assert.ok(!fs.existsSync(dest))
      assert.equal(tries,windows && codes.length>6 ? 7 : 1)
    } else {
      make(dest,root)
      assert.ok(fs.statSync(dest).isDirectory())
      assert.equal(tries,3)
    }
    assert.equal(waits.length,windows && compete ? 1 : tries-1)
    assert.ok(waits.reduce((sum,v)=>sum+v,0)<=2000)
  } finally {
    fs.renameSync = rename
    Atomics.wait = pause
    syncBuiltinESMExports()
  }
}

const providers = {
  package: dest => publish(dest,[],({write})=>write('data',Buffer.from([7]))),
  independent(dest,root) {
    const sources = ['generated','bin','faf'].map(name=>join(root,name))
    for (const source of sources) fs.mkdirSync(source)
    install({files:[]},...sources,dest)
  },
}

for (const [name,make] of Object.entries(providers)) {
  test(name+' retries only short Windows locks on publication and preserves competing outputs', () => {
    for (const codes of [['EPERM','EBUSY'],['EIO'],Array(7).fill('EBUSY'),['EPERM']]) {
      using dir = fs.mkdtempDisposableSync(resolve('publish-test-'))
      exercise(dir.path,make,codes,codes.length===1 && codes[0]==='EPERM')
    }
  })
}
