import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { checkedFile, freshDirectory } from './files.mjs'
import { runHeadlessMatch, stage } from './headless-match.mjs'
import { matchPlan } from './match.mjs'
import { generatedName } from './neroxis-field.mjs'
import { recheck } from './package.mjs'
import { inputList, mountFile } from './runtime.mjs'

const playerPin = '05d70e4bd8430ba90148f47c5ec7042648ea5278b085c2fe5e13640e7af8ec84'

export function generatedPlan(manifest, variant) {
  assert(['default','norush'].includes(variant), 'Unknown T531 case')
  const players = [{ faction:1, team:2, personality:'rushcheat' }, { faction:3, team:3, personality:'easy' }]
  const options = variant === 'norush' ? {NoRushOption:'1'} : {}
  const [casePlan] = matchPlan([{scenario:generatedName, seed:4165, limit:28000, players, options}], manifest.scenarios)
  const expected = variant === 'norush' ? '2fec2a28085f8253b36c79d7f2f829c7308a905b60db88931920094346775f21'
    : '965f9af0359579267b3310ccc3b3dcde05c64b53d04c6ec9295a913a8dd931b6'
  assert.equal(casePlan.request.matchSha256, expected)
  return casePlan
}

export async function candidate(root, dir, variant, review = false) {
  const manifest = recheck(root,playerPin)
  assert(readFileSync(checkedFile(root,'init.lua')).equals(mountFile()))
  const packages = inputList().filter(row => row.source === 'faf').map(row => row.path)
  const plan = generatedPlan(manifest,variant)
  if (!review) freshDirectory(dir,[root])
  const toolDir = review ? join(dir,'tools') : stage(dir)
  const kit = {root,toolDir,manifest,manifestSha256:playerPin,packages,review}
  const row = {variant}
  row.identity = await runHeadlessMatch(kit,dir,plan,row)
  recheck(root,playerPin)
  return row
}

if (import.meta.main) {
  const [root,dir,variant,mode,...extra] = process.argv.slice(2)
  assert(root && dir && variant && !extra.length && (!mode || mode === '--review'),
    'Use <installation> <trial directory> <default|norush> [--review]')
  const row = await candidate(resolve(root),resolve(dir),variant,mode === '--review')
  if (!mode) writeFileSync(join(dir,'verified.json'),JSON.stringify(row,null,2)+'\n',{flag:'wx'})
  console.log('Verified',row.verified)
}
