import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { sha256 } from '../../../../tools/files.mjs'
import { matrixPlan } from '../../../../tools/matrix.mjs'
import { records } from '../../audit.mjs'
import edition from '../../../forms/sim-29/edition.json' with {type:'json'}
import pins from '../../../reproduction/pins.json' with {type:'json'}
import settings from '../T01/settings.json' with {type:'json'}

const names = ['attempts','runs','reports','markers','access']
const pin = value=>assert.match(value,/^[0-9a-f]{64}$/)
const total = (rows,key)=>rows.reduce((n,r)=>n+Number(r[key]),0)
const natural = value=>assert.match(value,/^(0|[1-9]\d*)$/)
const unique = rows=>[...new Set(rows)]

export function load(dir=import.meta.dirname) {
  const read = file=>readFileSync(join(dir,file),'utf8').replaceAll('\r\n','\n')
  const meta = JSON.parse(read('summary.json'))
  assert.deepEqual(Object.keys(meta.digests),names)
  const tables = {meta}
  for (const name of names) {
    const raw = read(name+'.tsv')
    assert.equal(sha256(raw),meta.digests[name],name+' changed')
    tables[name] = records(raw,name)
  }
  return tables
}

function checkDiagnostics(row,request) {
  const flag = request.options.CheatsEnabled==='true'
  const instant = request.options.FafInstantAssist==='On'
  const messages = []
  if (instant) messages.push('FafInstantAssist','simulation fixes conflict with producer or version')
  if (flag) messages.push('cheats enabled')
  assert.equal(row.header_issues,messages.join('|') || '-')
  const diagnostic = messages.length?'raw byte '+(instant?99:1504)+' (UNSUPPORTED) '+messages[0]:'-'
  assert.equal(row.header_diagnostic,diagnostic)
}

function checkAttempts(meta,attempts,trials) {
  const pilot = ['matrix-base','matrix-ai-techcheat','matrix-n1','matrix-n8','matrix-s12-1','matrix-s22-2']
  const failures = ['matrix-s12-1',null,'matrix-s21-1']
  assert.equal(meta.attempts.length,3)
  assert.equal(attempts.length,277)
  for (const [i,summary] of meta.attempts.entries()) {
    const order = i===2 ? trials.map(t=>t.label) : pilot
    const rows = attempts.slice(6*i,6*i+order.length)
    assert.deepEqual(rows.map(r=>r.test),order)
    assert.equal(summary.scope,i===2?'full':'subset')
    assert.equal(summary.status,Number(i!==1))
    assert.equal(summary.passed,i===1)
    assert.deepEqual(summary.failures,failures[i]?[failures[i]]:[])
    assert.deepEqual(summary.requested,i===2?{cases:265,slots:550}:{cases:6,slots:17})
    assert.deepEqual(summary.matched,[
      {cases:5,slots:15,states:880,checks:20},{cases:6,slots:17,states:956,checks:22},
      {cases:264,slots:548,states:44064,checks:1008}
    ][i])
    for (const row of rows) {
      const trial = trials.find(t=>t.label===row.test)
      assert.equal(row.attempt,String(i+1))
      assert.equal(row.match_sha256,trial.request.matchSha256)
      assert.equal(row.server_status,'0')
      checkDiagnostics(row,trial.request)
      pin(row.recording_sha256)
      assert(+row.bytes>0)
      const failed = row.test===failures[i]
      assert.equal(row.passed,String(!failed))
      if (failed) {
        assert.equal(row.recording_sha256,i===0?'d5256e744fdad84b7e5d21a9f66371e6303a5c09d923205d755c6a6cb0f657cd':
          'eb208e650785c7b37fe09f1c2db0f7313c626e3d80cec988dc4d1c640046758f')
        assert.equal(row.bytes,i===0?'2663':'2691')
        assert.deepEqual([row.reader_status,row.reader_warnings,row.states,row.checks],['-','-','-','-'])
      } else {
        assert.equal(row.reader_status,'0')
        assert.equal(+row.states,trial.request.limit+1)
        assert.equal(+row.checks,Math.ceil(+row.states/50))
      }
    }
    for (const role of ['server','reader']) {
      const warnings = total(rows.filter(r=>r[role+'_status']==='0'),role+'_warnings')
      assert.equal(warnings,Object.values(summary.warnings[role]).reduce((a,b)=>a+b,0))
    }
  }
}

function checkRun(trial,row,access,reports) {
  const {profile,label,request} = trial
  assert.equal(row.test,label)
  assert.equal(row.field,profile.case)
  assert.equal(row.match_sha256,request.matchSha256)
  assert.equal(row.passed,'true')
  assert.deepEqual([row.server_status,row.reader_status],['0','0'])
  assert.deepEqual([+row.seed,+row.limit,+row.slots],[9821,request.limit,request.players.length])
  assert.equal(row.order,profile.order.slice(0,+row.slots).join(','))
  for (const [column,key] of [['factions','faction'],['teams','team'],['opponents','personality']]) {
    assert.equal(row[column],request.players.map(p=>p[key]).join(','))
  }
  const roles = row.archetypes.split(',')
  assert.equal(roles.length,+row.slots)
  for (const role of roles) assert.match(role,/^[A-Za-z0-9_]+$/)
  const changed = settings.options.filter(o=>o.default!==request.options[o.key])
  assert(changed.length<=1)
  assert.equal(row.override,changed[0]?.key??'-')
  assert.equal(row.wire_value_json,changed.length?JSON.stringify(request.options[row.override]):'-')
  const enabled = request.options.CheatsEnabled==='true'
  assert.equal(row.flag,enabled?'1':'0')
  checkDiagnostics(row,request)
  assert(+row.bytes>0)
  pin(row.recording_sha256)
  pin(row.states_sha256)
  const states = request.limit+1
  const checks = Math.ceil(states/50)
  assert.deepEqual([+row.states,+row.checks,reports.length],[states,checks,checks])
  natural(row.advances)
  assert(+row.advances>=states && +row.advances<=states+98)
  assert.equal(+row.extra_states,+row.advances+3-states)
  assert.equal(+row.extra_checks,Math.ceil((+row.advances+3)/50)-checks)
  let previous = 0
  for (const [i,r] of reports.entries()) {
    assert.equal(r.test,label)
    assert.equal(r.beat,String(i*50))
    natural(r.prior_advances)
    const lag = +r.prior_advances-i*50
    assert(lag>=0 && lag<=127 && (i>0 || lag===0))
    assert(+r.prior_advances>=previous && +r.prior_advances<+row.advances)
    assert.match(r.digest,/^[0-9a-f]{32}$/)
    previous = +r.prior_advances
  }
  const models = ['uel0001','ual0001','url0001','xsl0001']
  assert.equal(access.test,label)
  assert.equal(access.commanders,unique(request.players.map(p=>models[p.faction-1])).join(','))
  assert.equal(access.registry,'5334')
  assert.equal(access.generation,'606cdcc464c9d167')
  assert(+access.models>=access.commanders.split(',').length && +access.content>=+access.models)
  for (const k of ['read','map','open','stat','list','listed']) assert.match(access[k],/^[1-9]\d*$/)
}

function checkMarkers(marker,run,role,totals) {
  assert.equal(marker.test,run.test)
  assert.equal(marker.process,role)
  assert.equal(marker.archetypes,run.archetypes)
  function state(...values) {
    if (values.includes('-')) return 'unknown'
    return values.some(s=>s.split(',').some(n=>+n>0))?'present':'empty'
  }
  for (const name of ['expansion','large_expansion','rally']) assert.match(marker[name],/^(?:-|\d+(?:,\d+)*)$/)
  assert.equal(marker.expansion_cache,state(marker.expansion,marker.large_expansion))
  assert.equal(marker.rally_cache,state(marker.rally))
  assert.equal(marker.preferences,marker.preference_faults)
  assert(+marker.rally_warnings>=0 && +marker.rally_warnings<=+marker.warnings)
  let count = 0
  for (const k of ['checksum','missingMesh','selector','aiFault','preferences','discardedObject','locationLookup','otherFault','otherWarning']) {
    natural(marker[k])
    count += +marker[k]
    if (+marker[k]) totals[k] = (totals[k]??0)+Number(marker[k])
  }
  assert.equal(count,+marker.warnings)
}

export function validate({meta,runs,reports,access,markers,attempts}) {
  const trials = matrixPlan()
  assert.equal(meta.edition,edition.name)
  assert.equal(meta.manifestSha256,edition.manifest_sha256)
  assert.match(meta.node,/^v24\.\d+\.\d+$/)
  assert.deepEqual(meta.tools,pins.tools)
  checkAttempts(meta,attempts,trials)
  assert.deepEqual([trials.length,runs.length,access.length,markers.length,reports.length],[265,265,265,530,1010])
  const counts = {cases:runs.length,slots:total(runs,'slots'),states:total(runs,'states'),checks:total(runs,'checks')}
  assert.deepEqual(counts,{cases:265,slots:550,states:44140,checks:1010})
  const warnings = {server:{},reader:{}}
  let start = 0
  for (const [i,trial] of trials.entries()) {
    const run = runs[i]
    const end = start + Number(run.checks)
    checkRun(trial,run,access[i],reports.slice(start,end))
    checkMarkers(markers[2*i],run,'server',warnings.server)
    checkMarkers(markers[2*i+1],run,'reader',warnings.reader)
    start = end
  }
  assert.equal(start,reports.length)
  assert.deepEqual(meta.summary,{scope:'full',passed:true,requested:{cases:265,slots:550},matched:counts,
    warnings,failures:[],status:0})
  return counts
}

if (import.meta.main) console.log(validate(load(process.argv[2])))
