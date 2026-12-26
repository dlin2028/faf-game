import assert from 'node:assert/strict'
import { atlas } from '../generators/map/atlas.mjs'
import { scenarios } from '../generators/maps.mjs'
import settings from '../spec/reference/fixtures/T01/settings.json' with {type:'json'}
import { matchPlan, soloSandbox } from './match.mjs'

export const matrixSize = 265
const court = atlas.find(p=>p.case==='A12')
const reach = atlas.find(p=>p.case==='A01')
const seed = 9821

function opponents(personality,faction) {
  return [{faction,team:2,personality},{faction:faction%4+1,team:3,personality:'adaptive'}]
}

function cases() {
  const baseline = opponents('easy',1)
  const rows = []
  function add(label,players,limit,options={},profile=court) {
    rows.push({label,profile,input:{scenario:profile.id,seed,players,limit,options}})
  }
  add('matrix-base',baseline,75)
  for (const [i,p] of settings.ai.entries()) add('matrix-ai-'+p,opponents(p,i%4+1),575)
  for (let count=1;count<=8;count++) {
    const players = Array.from({length:count},(_,i)=>({faction:i%4+1,team:i%2+2,personality:'medium'}))
    add('matrix-n'+count,players,75,count===1?{Victory:'sandbox'}:{},reach)
  }
  for (const [i,option] of settings.options.entries()) {
    for (const [j,value] of option.values.entries()) {
      if (value!==option.default) add('matrix-s'+i+'-'+j,baseline,75,{[option.key]:value})
    }
  }
  for (const [i,p] of settings.ai.entries()) {
    for (let f=1;f<=4;f++) {
      if (f!==i%4+1) add('matrix-cross-'+p+'-'+f,opponents(p,f),575)
    }
  }
  return rows
}

export function matrixPlan(labels=[]) {
  assert(Array.isArray(labels) && new Set(labels).size===labels.length,'Expected unique matrix labels')
  const rows = cases()
  const index = new Map(rows.map(row=>[row.label,row]))
  assert.equal(rows.length,matrixSize)
  assert.equal(index.size,matrixSize)
  const selected = labels.length ? Array.from(labels,label=>{
    assert(index.has(label),'Unknown matrix case '+String(label))
    return index.get(label)
  }) : rows
  const inputs = selected.filter(r=>r.label!=='matrix-n1').map(r=>r.input)
  const matches = inputs.length ? matchPlan(inputs,scenarios).values() : null
  return selected.map(({label,profile,input})=>{
    const item = label==='matrix-n1' ? soloSandbox({...input,player:input.players[0]},scenarios) : matches.next().value
    return {mode:'matrix',label,profile,...item}
  })
}
