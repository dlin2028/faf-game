import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { sha256 } from '../files.mjs'
import { compareCase, compareStreams } from './compare.mjs'
import { lines, table } from './cases.mjs'

const read = p => JSON.parse(readFileSync(p,'utf8'))
const streams = ['state','checks','views','entries']
const observations = /^(body|watch|bounds|pose|point|launch|birth|no-shot|eco|contact|radar|work)\|/

export function readBatch(root, work) {
  const { cases, pin, overlay } = read(join(root,'verified.json'))
  assert(cases.length && new Set(cases).size===cases.length, 'empty or duplicate trial')
  return cases.map(id => {
    assert.match(id,/^[a-z][a-z0-9-]{0,79}$/)
    const dir = join(root,id), ref = join(work,'screened',id)
    const record = read(join(dir,'record.json'))
    assert.equal(record.job.id,id)
    assert.equal(record.candidate,pin)
    assert.equal(record.overlay ?? null,overlay ?? null)
    return { dir, ref, record }
  })
}

function activation(row) {
  const { job, events } = row
  const items = []
  // Each observation is scoped to this particular use. A watch read cannot
  // promote contact decisions, target selection or arbitrary movements.
  function add(id,mechanic,stage,scope,counts=events.byStage[stage]) {
    const state = !counts ? 'unobserved' : counts.different ? 'different' : 'matched'
    items.push({id,mechanic,stage,scope,state,case:job.id, ...counts})
  }
  if (job.kind==='walk') {
    for (const u of job.actors) {
      if (u.orders.length) add(u.id,'movement','move','order')
      if (!job.probe) continue
      add(u.id,'movement','body','observed cohort poses')
      add(u.id,'collision','bounds','cohort bounds')
      add(u.id,'contact','contact','collision decision')
      for (const s of u.slots) add(u.id,'watch','watch',s.name,events.points[u.id+'/'+s.slot])
    }
  } else if (job.kind==='ride') {
    add(job.carrier,'transport','attach','rider attached')
    add(job.carrier,'release','detach','rider detached')
    add(job.rider,'rider','detach','seat and timing')
    add(job.rider,'stimulus','target','target introduced')
    if (job.probe) {
      add(job.rider,'weapons','birth','creation and velocity')
      for (const slot of job.route) add(job.rider,'attachment','point','slot '+slot,events.points[job.rider+'/'+slot])
    }
  } else if (job.kind==='works') {
    add('url0105','construction','progress','product fractions in cohort')
    add('urb0101','factory','census','completed products in cohort')
    add('urb3101','upgrade','progress','upgrade fractions in cohort')
    if (job.clear) add('urb3101','interruption','census','post-clear station')
    if (job.cancel) add('urb3101','stop','stop','issued during upgrade')
    if (job.probe) {
      add('urb3101','intel','contact','near and far during upgrade')
      add('urb1201','economy','eco','cohort income, storage and usage')
      for (const [key,counts] of Object.entries(events.points)) {
        const [id,slot] = key.split('/')
        add(id,'attachment','point','slot '+slot,counts)
      }
    }
  }
  return items
}

function probeImpact(a,b,cap) {
  const load = path => Object.fromEntries(streams.map(k=>[k,lines(join(path,k+'.txt'))]))
  const base = path => table(join(path,'events.tsv')).filter(r => !observations.test(r.marker))
  const diffs = compareStreams(load(a),load(b),cap)
  const rows = Object.fromEntries(streams.map(k=>[k,diffs[k].live.rows]))
  const events = JSON.stringify(base(a))===JSON.stringify(base(b))
  return { matched:events && !Object.values(rows).some(Boolean),events,rows }
}

function family(job) {
  const { id, probe, digest, ...inputs } = job
  return sha256(JSON.stringify(inputs))
}

export function report(batch) {
  assert(batch.length)
  const records = new Map(), trials = []
  for (const input of batch) {
    const r = compareCase(input)
    assert(!records.has(r.job.id),'duplicate case '+r.job.id)
    assert.equal(r.candidate,batch[0].record.candidate)
    assert.equal(r.overlay,batch[0].record.overlay ?? null)
    records.set(r.job.id,input)
    r.exercises = activation(r)
    trials.push(r)
  }
  const pairs = []
  for (const [key, group] of Map.groupBy(trials,r=>family(r.job))) {
    const clean = group.find(r=>!r.job.probe)
    const probe = group.find(r=>r.job.probe)
    assert.equal(group.length,Number(!!clean)+Number(!!probe),'repeated trial conditions')
    const pair = {key,ordinary:clean?.job.id ?? null,probe:probe?.job.id ?? null}
    if (clean && probe) {
      const a = records.get(pair.ordinary), b = records.get(pair.probe)
      for (const side of ['ref','dir']) pair[side==='ref'?'reference':'candidate'] =
        probeImpact(a[side],b[side],clean.job.cap)
      pair.sameLiveBehavior = pair.reference.matched && pair.candidate.matched
      pair.confirmedDivergence = pair.sameLiveBehavior && !clean.live && !probe.live
      pair.poseOnly = pair.sameLiveBehavior && clean.live && probe.live && probe.events.different>0 &&
        !clean.events.different && Object.entries(probe.events.byStage)
          .every(([stage,v])=>!v.different || ['pose','point','watch'].includes(stage))
    }
    pairs.push(pair)
  }
  const count = test => trials.filter(test).length
  const sum = select => trials.reduce((n,t)=>n+select(t),0)
  const metrics = Object.fromEntries(streams.map(k=>[k,{
    live:sum(t=>t.streams[k].live.reference), differentRows:sum(t=>t.streams[k].live.rows),
    differentTicks:sum(t=>t.streams[k].live.different), tailDifferences:sum(t=>t.streams[k].tail.rows)
  }]))
  const stages = {}
  for (const t of trials) for (const [name,data] of Object.entries(t.events.byStage)) {
    const x = stages[name] ??= {rows:0,different:0}
    x.rows += data.rows
    x.different += data.different
  }
  const summary = {
    trials:trials.length, paired:pairs.filter(p=>p.sameLiveBehavior).length,
    matchedLive:count(t=>t.live), matchedEvents:count(t=>!t.events.different),
    strict:count(t=>t.strict), exactTails:count(t=>t.tails),
    confirmed:pairs.filter(p=>p.confirmedDivergence).map(p=>p.ordinary),
    poseOnly:pairs.filter(p=>p.poseOnly).map(p=>p.probe),
    nativeMismatches:sum(t=>t.native), missingReports:sum(t=>t.scheduled.missing.length), metrics, stages
  }
  return { summary,pairs,trials }
}
