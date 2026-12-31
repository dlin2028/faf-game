import assert from 'node:assert/strict'
import { sha256 } from '../files.mjs'

// The hashes bind the generated script, private replay, screened outputs,
// input digests and the writer and reader diagnostics for these two runs.
const arms = new Map([
  ['cargo-422-xrl0302-0-a', ['acc5bdadc295cc4506d30cf97af938983cd75ed0d4e292885abcf91af4922497',9,'250|detach','458|gone']],
  ['cargo-422-xrl0302-0-p', ['b80c3adea3600dcb544ba57e32cf6f4fc962ea3314821961f449f3f079fb1edf',3023,'255|control','256|rider']],
])

export function checkFaultPair(jobs) {
  assert.deepEqual(jobs.map(({ job }) => job.id), [...arms.keys()], 'T540 pair only')
}

export function checkFaultSource(id, identity, run) {
  assert(arms.has(id), 'unexpected fault source')
  assert.equal(identity.sha256, arms.get(id)[0], 'T540 source changed')
  assert.deepEqual([run.faults,run.startupWarnings],[3,1])
}

export function checkFaultLog(id, log, faults) {
  assert(arms.has(id), 'unexpected fault recording')
  const [,ordinal,before,after] = arms.get(id)
  assert.equal(faults.length,2,'unexpected script fault count')
  assert(faults[0].includes('SessionInit.lua') && faults[0].includes('GetPreference'))
  const extra = faults[1]
  assert(extra.includes('Fault running lua script:') && extra.includes('Game object has been discarded'))
  const index = log.indexOf(extra)
  assert(index > log.indexOf(faults[0]))
  const trace = log.slice(index,index+4).map(s => s.trim().replaceAll('\\','/').replace(/^.*?units\.nx2\//,'units.nx2/')
    .replace(/<[^<>]*?units\.nx2\//g,'<units.nx2/'))
  const fingerprint = sha256(trace.join('\n'))
  assert.equal(fingerprint,'6d083087fabb1feb62517706bc976da2f79c0e8b5338c8a4f8471443a3018e43','changed activation fault')
  const marker = s => s.startsWith('info: DIFF|')
  const earlier = log.slice(0,index).filter(marker)
  assert.equal(earlier.length,ordinal)
  const key = s => s.slice(11).split('|',2).join('|')
  assert.equal(key(earlier.at(-1)),before)
  assert.equal(key(log.slice(index+4).find(marker) || ''),after)
  return { fingerprint, ordinal, before, after }
}
