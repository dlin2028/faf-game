import assert from 'node:assert/strict'
import {lstatSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {dirname,isAbsolute,join,relative,resolve,sep} from 'node:path'
import {pathToFileURL} from 'node:url'
import {base,inputs,project,v2} from './fixture.mjs'
import {checkLog} from './observe.mjs'

const {verify:verifyV2} = await import(pathToFileURL(resolve(base,'verify.mjs')))

export function create(root,kit,files) {
  for (const dir of [kit,project,base,import.meta.dirname]) {
    const rel = relative(resolve(dir),resolve(root))
    assert.ok(isAbsolute(rel) || rel.startsWith('..' + sep), 'Use a separate private directory')
  }
  mkdirSync(root)
  for (const [name,bytes] of files) {
    const path = join(root,name)
    mkdirSync(dirname(path),{recursive:true})
    writeFileSync(path,bytes,{flag:'wx'})
  }
}

export function checkFiles(root,files) {
  const remaining = new Set(files.keys())
  function visit(dir,prefix) {
    assert.ok(lstatSync(dir).isDirectory(), 'Need a real input directory')
    for (const item of readdirSync(dir,{withFileTypes:true})) {
      const name = prefix + item.name, path = join(dir,item.name)
      if (item.isDirectory()) {
        assert.ok([...remaining].some(k => k.startsWith(name + '/')), 'Extra directory ' + name)
        visit(path,name + '/')
      } else {
        assert.ok(item.isFile() && remaining.delete(name), 'Unexpected input ' + name)
        assert.ok(files.get(name).equals(readFileSync(path)), 'Changed input ' + name)
      }
    }
  }
  visit(root,'')
  assert.equal(remaining.size,0,'Missing input ' + [...remaining].join(', '))
}

export async function observe(phase,receipt,log,clockDir,clockLog,control = null) {
  const prior = readFileSync(clockLog,'utf8')
  assert.ok(!/D1V\d+\|/.test(prior),'Mixed D1 and clock observations')
  const result = await verifyV2(project,clockDir,clockLog,{control})
  assert.ok(result.phase === 'clock' && result.variant === 'U' && result.setupWait === 4 &&
    result.receipt === receipt.clockReceipt, 'Need same-kit V2 clock U')
  const raw = readFileSync(log)
  const rows = checkLog(raw.toString('utf8'),phase,control ? readFileSync(control,'utf8') : null)
  return {...rows,log:v2.sha256(raw),clock:result}
}

if (import.meta.main) {
  const [action,phase,root,kit,...args] = process.argv.slice(2)
  assert.ok(root && kit && (action === 'generate' && !args.length ||
    action === 'verify' && [0,3,4].includes(args.length)),
    'node study.mjs generate|verify PHASE DIRECTORY KIT [LOG CLOCK_DIR CLOCK_LOG [CONTROL]]')
  const files = await inputs(phase,kit)
  if (action === 'generate') create(root,kit,files)
  checkFiles(root,files)
  const bytes = files.get('receipt.json')
  const result = {phase, files:files.size, receipt:v2.sha256(bytes),
    observations:'untested', scope:'input bytes and tagged rows only'}
  if (args.length) Object.assign(result,await observe(phase,JSON.parse(bytes),...args))
  console.log(JSON.stringify(result))
}
