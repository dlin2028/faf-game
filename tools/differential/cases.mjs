import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { sha256 } from '../files.mjs'
import { walk } from './walk.mjs'
import { crossings, crossingCases, beachCases } from './crossings.mjs'
import { travel } from './travel.mjs'
import { water, waterFamilies } from './water.mjs'
import { sonar, sonarCases, sensorCases, sensors } from './sonar.mjs'
import { enhancement, enhancementCases } from './enhancement.mjs'
import { ride, rideCases } from './ride.mjs'
import { works, worksCases } from './works.mjs'
import { industry, industryFamilies } from './industry.mjs'
import { barrier, barrierFamilies } from './barrier.mjs'
import { arms, armsCases } from './arms.mjs'
import { fire, fireCases } from './fire.mjs'
import { sink, sinkCases } from './sink.mjs'
import { injury, injuryCases } from './injury.mjs'
import { service, serviceCases } from './service.mjs'
import { shield, shieldCases, powerCases } from './shield.mjs'

export const first = ['flat', 'slope', 'still'].flatMap(name =>
  [false, true].map(probe => ({
    id: `walk-${name}-${probe ? 'p' : 'a'}`,
    kind: 'walk', field: name === 'slope' ? name : 'flat', still: name === 'still', probe
  })))

export const standard = [...first, ...rideCases, ...worksCases]
const generators = { walk, crossings, ride, works, industry, barrier, arms, sink, shield, service, injury, fire, enhancement, sonar }
const families = { crossings:crossingCases, beach:beachCases, arms:armsCases, sink:sinkCases, shield:shieldCases, power:powerCases, service:serviceCases, injury:injuryCases, fire:fireCases, enhancement:enhancementCases, sonar:sonarCases, sensors:sensorCases, ...waterFamilies, ...industryFamilies, ...barrierFamilies }

export function familyCases(name) {
  assert(Object.hasOwn(families,name),'choose --family from '+Object.keys(families).join(', '))
  return families[name]
}

export function generate(options) {
  const { id, kind } = options
  assert.match(id, /^[a-z][a-z0-9-]{0,79}$/)
  assert(Object.hasOwn(generators,kind), 'unknown case kind')
  const build=kind==='sonar' && options.sensors===true ? sensors :
    kind==='sink' && options.water===true ? water :
    kind==='crossings' && options.subject==='travel' ? travel : generators[kind]
  const { plan, script } = build(options)
  return { job: { id, ...plan, digest: sha256(script) }, script }
}

export function writeCases(out, cases) {
  const jobs = cases.map(generate)
  assert(jobs.length && new Set(jobs.map(({job}) => job.id)).size === jobs.length)
  mkdirSync(out)
  for (const { job, script } of jobs) {
    writeFileSync(join(out, job.id + '.lua'), script, { flag: 'wx' })
    writeFileSync(join(out, job.id + '.json'), JSON.stringify(job, null, 2) + '\n', { flag: 'wx' })
  }
  writeFileSync(join(out, 'cases.json'), JSON.stringify(cases, null, 2) + '\n', { flag: 'wx' })
}

export const lines = path => readFileSync(path, 'utf8').trimEnd().split(/\r?\n/)

export function table(path) {
  const [header, ...rows] = lines(path)
  const keys = header.split('\t')
  assert.equal(new Set(keys).size, keys.length)
  return rows.map(row => {
    const fields = row.split('\t')
    assert.equal(fields.length, keys.length, path)
    return Object.fromEntries(keys.map((k, i) => [k, fields[i]]))
  })
}
