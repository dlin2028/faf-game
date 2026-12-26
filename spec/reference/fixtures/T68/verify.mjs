import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {cases,limitFor,scenario} from './plan.mjs'

function read(name) {
  const path = new URL(name+'.tsv',import.meta.url)
  const [header,...lines] = readFileSync(path,'utf8').trimEnd().split(/\r?\n/)
  const keys = header.split('\t')
  assert.equal(keys.length,new Set(keys).size)
  return lines.map(line=>{
    const fields = line.split('\t')
    assert.equal(fields.length,keys.length)
    assert.ok(fields.every(s=>/^[\w.-]+$/.test(s) || (name==='../T64/windows' && /^\d+(,\d+)+$/.test(s))))
    return Object.fromEntries(keys.map((key,i)=>[key,fields[i]]))
  })
}

const shapes = new Map(read('../T64/shapes').map(r=>[r.type,[r.footprint,r.skirt,r.offset]]))
const windows = read('../T64/windows')
const original = read('../T64/contacts')
const names = ['trials','actors','contacts','extras','usage','samples','rates','access','warnings','checks','reports']
export function load() {
  return Object.fromEntries(names.map(n=>[n,read(n)]))
}

export function relation(a,b) {
  function interval(row,axis) {
    const min = Math.round(row[axis]-row.footprint/2)+Number(row.offset)
    return [min,min+Number(row.width)]
  }
  function separation(axis) {
    const [p,q] = interval(a,axis)
    const [r,s] = interval(b,axis)
    return Math.max(p,r)-Math.min(q,s)
  }
  const x = separation('x'), z = separation('z')
  const gap = Math.max(x,z)
  const span = Math.max(0,-Math.min(x,z))
  const contained = span===Math.min(a.width,b.width)
  return [b.x-a.x,b.z-a.z,x>z?'x':'z',gap,span,contained,contained && gap<1]
}

function fields(row,keys,want) {
  assert.ok(row,'missing '+keys)
  assert.deepEqual(keys.split(' ').map(k=>row[k]),want.map(String),row.case+' '+keys)
}
const digest = /^[a-f0-9]{64}$/
const number = /^(0|[1-9]\d*)(\.\d+)?$/
const ids = cases.map(c=>c.name)
const sha = bytes=>createHash('sha256').update(bytes).digest('hex')
const manifest = 'd79bc87db85d97dbb585e6e1aa774f94541bfa7af6ee48500d1c8e55bca13d32'
const match = '7d8d320fbc58c62833bce36140a244306402fc7baf1d68dcca9fea96ae625c43'
const registry = 'bf9f898ef792740ecf989204cdb7346c70f7b2e9c96a9a61a07f79ff89b9b4e0'

function playback(c,rows,limit) {
  const {trials:[t],reports,warnings,checks,access:[a]} = rows
  const scheduled = Math.floor(limit/50)+1
  const advances = +t.advances
  fields(t,'mode limit end result registry state_diffs check_diffs native_mismatches',[c.mode,limit,limit,'stop',5334,0,0,0])
  fields(t,'manifest_sha256 match_sha256 script_sha256',[manifest,match,sha(scenario(c.name,limit))])
  assert.match(t.replay_sha256,digest)
  assert.ok(+t.bytes>0 && Number.isSafeInteger(advances) && advances>=limit)
  fields(t,'server_states reader_states server_checks reader_checks',[limit+1,advances+3,scheduled,Math.ceil((advances+3)/50)])
  const extra = /^(solo-|w1-(repeat|gap)$)/.test(c.name)?0:1
  fields(t,'reports extra',[scheduled+extra,extra])
  assert.equal(reports.length,scheduled+extra)
  assert.ok(reports.length<=+t.reader_checks)
  let previous = 0
  for (const [i,r] of reports.entries()) {
    const live = i<scheduled
    fields(r,'beat source in_live reference_match reader_match',[50*i,0,live,live?'true':'-',true])
    const after = +r.after
    assert.ok(Number.isSafeInteger(after) && after>=previous && after>=+r.beat && after<=50*i+127 && after<advances)
    if (!i) assert.equal(after,0)
    previous = after
  }
  fields(a,'maps tools runtime recording registry_digest archive_count',[7,1,8,1,registry,7])
  assert.ok(+a.packages>0 && +a.content>0 && +a.access_count>+a.packages+Number(a.content)+17)
  assert.equal(warnings.length,2)
  assert.equal(checks.length,4)
  for (const [i,role] of ['server','reader'].entries()) {
    const w = warnings[i]
    fields(w,'role total preferences other adjacency other_fault announced markers',[role,5+2*i,1,4+2*i,0,0,0,t.entries])
    assert.match(w.flow_sha256,digest)
    assert.equal(w.flow_sha256,warnings[0].flow_sha256)
    for (const [j,lane] of ['state','digests'].entries()) {
      const r = checks[2*i+j]
      fields(r,'role lane rows',[role,lane,t[role+(j?'_checks':'_states')]])
      assert.match(r.sha256,digest)
      const stride = j?50:1
      const width = j?32:16
      let bytes = 0
      for (let n=0; n<+r.rows; ++n) bytes += String(n*stride).length+1+width+2
      assert.equal(+r.size,bytes)
    }
  }
}

function placement(c,rows) {
  const {actors,contacts,extras,trials:[t]} = rows
  const {birth,complete,removed,done} = t
  const partners = ['B','C'].filter(k=>c[k])
  const expected = ['commander','builder','power','mass','A',...partners]
  assert.deepEqual(actors.map(a=>a.actor),expected)
  const byRole = Object.fromEntries(actors.map(a=>[a.actor,a]))
  for (const [k,unit,x,z,mobile,f,w,o] of [
    ['commander','uel0001',8,8,true,1,1,0],
    ['builder','uel0309',40.5,40.5,true,1,1,0],
    ['power','ueb1301',128.5,40.5,false,5,8,-1.5],
    ['mass','ueb1302',160.5,40.5,false,1,2,-0.5]
  ]) fields(byRole[k],'unit army layer x y z mobile footprint width offset first last samples',
    [unit,1,'Land',x,16,z,mobile,f,w,o,5,5,1])

  for (const role of ['A',...partners]) {
    const [unit,dx,dz] = role==='A'?[c.A,0,0]:c[role]
    const first = role==='A'?+birth:role==='B'?6:7
    const last = role==='A'?+done:+removed
    const samples = last-first+1+Number(role==='A')
    fields(byRole[role],'unit army layer x y z mobile footprint width offset first last samples',
      [unit,1,'Land',48.5+dx,16,40.5+dz,false,...shapes.get(unit),first,last,samples])
  }
  const factory = c.A==='ueb0102' && c.mode==='order'
  assert.equal(extras.length,Number(factory))
  if (factory) {
    const r = extras[0]
    fields(r,'unit mobile x y z first last samples first_fraction',['uel0105',true,48.5,16,40.5,+complete+9,done,+done-r.first+2,0])
    assert.ok(+r.final_y>16 && +r.last_fraction>0 && +r.last_fraction<1)
  }
  const entries = 6*(done-4)+20+4*partners.length+Number(extras[0]?.samples??0)
  assert.equal(+t.entries,entries)

  const pairs = partners.map(label=>['A',label])
  if (partners.length===2) pairs.push(['B','C'])
  assert.equal(contacts.length,pairs.length)
  const window = c.name.match(/^w(\d+)-(order|repeat|instant)$/)?.[1]
  for (const [i,[origin,label]] of pairs.entries()) {
    const r = contacts[i]
    const geometry = relation(byRole[origin],byRole[label])
    fields(r,'origin actor dx dz axis gap span contained accepted',[origin,label,...geometry])
    if (origin!=='A') continue
    if (window) {
      const w = windows.find(s=>s.window===window)
      fields(w,'target army layer finished',[c.A,1,'Land',1])
      const candidate = original.find(s=>s.window===window && s.partner===byRole[label].unit)
      fields(candidate,'stage dx dz axis gap span containment',['standing',...geometry.slice(0,6)])
    }
    if (c.name.endsWith('-gap')) assert.ok(+r.gap>=2 && r.accepted==='false')
    if (c.name.endsWith('-center')) assert.equal(r.accepted,'true')
  }
  return byRole
}

const keys = 'energy_out mass_out energy_in mass_in'
const maxHealth = {ueb1106:800,ueb1202:2000,ueb4201:1000,ueb0102:4000,ueb2104:800,ueb4202:250,ueb1201:2500}

function observedRates(c,rows,actors) {
  const {rates,trials:[t],contacts} = rows
  const complete = +t.complete
  let index = 0
  for (const label of ['A','B','C']) {
    const a = actors[label]
    if (!a) continue
    const adjacent = contacts.some(r=>r.origin==='A' && r.actor===label && r.accepted==='true')
    const changes = []
    const first = +a.first
    switch (a.unit) {
      case 'ueb1201': changes.push([first,500,0,0,0]); break
      case 'ueb1202':
        changes.push([first,0,6,9,0])
        if (adjacent) changes.push([complete,0,6.75,9,0])
        break
      case 'ueb4202':
        changes.push([first,0,0,200,0])
        if (c.A==='ueb1201' && adjacent) changes.push([complete,0,0,175,0])
        break
      default:
        changes.push([first,0,0,0,0])
        if (a.unit==='ueb0102' && rows.extras.length) changes.push([+rows.extras[0].first,0,0,20,4])
    }
    for (const [j,[start,...values]] of changes.entries()) {
      const end = changes[j+1] ? changes[j+1][0]-1 : Number(a.last)
      const duplicate = label==='A' && start<=+t.removed && end>=+t.removed
      fields(rates[index++],'actor first last samples '+keys,[label,start,end,end-start+1+Number(duplicate),...values])
    }
  }
  assert.equal(rates.length,index)
}

function observations(c,rows,actors) {
  const {trials:[t],usage,samples,rates,extras} = rows
  const ordered = c.mode==='order'
  const finish = +t.complete
  fields(t,'can valid issued birth progress',ordered?[true,true,1,19,21]:['-','-',0,10,10])
  const pilot = {ueb1106:97,ueb0102:113,ueb4202:374,ueb1201:697}
  assert.equal(finish,ordered?pilot[c.A]:10)
  fields(t,'removed done samples',[finish+20,finish+30,finish+27])
  const phases = [
    ['request',10],['birth',+t.birth],['progress',+t.progress],['before',finish-1],
    ['complete',finish],['next',finish+1],['retained',finish+20],['removed',finish+20],['final',finish+30]
  ]
  assert.equal(usage.length,phases.length)
  let index = 0
  const duplicates = new Map()
  for (const [i,[phase,tick]] of phases.entries()) {
    const u = usage[i]
    const partners = ['removed','final'].includes(phase)?[]:['B','C'].filter(k=>actors[k])
    const present = tick>=+t.birth
    const extra = Number(extras.length>0 && tick>=+extras[0].first)
    fields(u,'phase tick present partners known extras',[phase,tick,Number(present),partners.length,4,extra])
    for (const v of [u.mass,u.energy]) assert.match(v,number)
    for (const label of present?['A',...partners]:partners) {
      const s = samples[index++]
      const unit = actors[label].unit
      const building = label==='A' && tick<finish
      fields(s,'phase tick actor building',[phase,tick,label,building])
      if (building) {
        assert.match(s.fraction,number)
        assert.match(s.health,number)
        assert.ok(+s.fraction<1 && +s.health>0 && +s.health<=maxHealth[unit])
        assert.equal(+s.fraction===0,phase==='birth')
        if (phase==='before') assert.ok(+s.fraction>0.98)
      } else fields(s,'fraction health',[1,maxHealth[unit]])
      const rate = rates.find(r=>r.actor===label && +r.first<=tick && tick<=+r.last)
      fields(s,keys,keys.split(' ').map(k=>rate[k]))
      const key = label+tick
      if (duplicates.has(key)) fields(s,'fraction health',duplicates.get(key))
      duplicates.set(key,[s.fraction,s.health])
    }
  }
  assert.equal(index,samples.length)
}

export function verify(data) {
  assert.deepEqual(Object.keys(data),names)
  for (const table of Object.values(data)) assert.ok(table.every(r=>ids.includes(r.case)))
  for (const table of [data.trials,data.access]) assert.deepEqual(table.map(r=>r.case),ids)
  assert.equal(new Set(data.trials.map(r=>r.replay_sha256)).size,ids.length)
  const byName = new Map()
  for (const c of cases) {
    const rows = Object.fromEntries(names.map(n=>[n,data[n].filter(r=>r.case===c.name)]))
    const pilot = byName.get('solo-'+c.A)?.trials[0]
    playback(c,rows,limitFor(c,Number(pilot?.complete)))
    const actors = placement(c,rows)
    observedRates(c,rows,actors)
    observations(c,rows,actors)
    byName.set(c.name,rows)
  }
  for (const c of cases.filter(c=>c.name.endsWith('-repeat'))) {
    const left = byName.get(c.name.replace('-repeat','-order'))
    const right = byName.get(c.name)
    const strip = rows=>rows.map(({case:name,...data})=>data)
    for (const key of ['actors','contacts','extras','usage','samples','rates','warnings']) {
      assert.deepEqual(strip(left[key]),strip(right[key]))
    }
    assert.deepEqual(strip(left.checks.slice(0,2)),strip(right.checks.slice(0,2)))
  }
  return {
    cases:data.trials.length,
    ordinary:data.trials.filter(t=>t.mode==='order').length,
    primary:data.trials.filter(t=>/-(order|repeat)$/.test(t.case)).length,
    instant:data.trials.filter(t=>t.mode==='instant').length
  }
}
