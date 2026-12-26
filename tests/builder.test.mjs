import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { models } from '../generators/models.mjs'

const reference = process.env.FAF_REFERENCE || fileURLToPath(new URL('../spec/reference/',import.meta.url))

function generatedTool() {
  for (const [path,mesh] of models(reference)) {
    if (path!=='/units/ual0001/ual0001_lod0.scm') continue
    const joints = []
    for (let i=0;i<mesh.readUInt32LE(44);++i) {
      const at = mesh.readUInt32LE(8) + 108*i
      const start = mesh.readUInt32LE(at+92)
      const name = mesh.toString('ascii',start,mesh.indexOf(0,start))
      const parent = joints[mesh.readInt32LE(at+96)]
      const rotation = [76,80,84,88].map(k=>mesh.readFloatLE(at+k))
      const x = (parent?.x ?? 0) + mesh.readFloatLE(at+64)*.018
      const z = (parent?.z ?? 0) + mesh.readFloatLE(at+72)*.018
      joints.push({name,parent,x,z,rotation})
    }
    const tip = joints.find(j=>j.name==='Left_Turret_Muzzle')
    const pivot = joints.find(j=>j.name==='Torso')
    const chain = []
    for (let j=tip;j;j=j.parent) {
      assert.deepEqual(j.rotation,[1,0,0,0])
      chain.push(j.name)
    }
    assert.ok(chain.includes('Left_Turret') && chain.includes('Torso'))
    return {x:pivot.x,z:pivot.z,side:tip.x-pivot.x,reach:tip.z-pivot.z}
  }
  assert.fail('UAL0001 model missing')
}

const rad = Math.PI/180
const wrap = angle=>Math.atan2(Math.sin(angle),Math.cos(angle))

// The T22 forward start supplies the common first possible creation beat.
// The observed timings permit a 36 degree step at a model scale of .018.
// Only the angle tolerance comes directly from CBuilderArmManipulator.
function creation(tool,site) {
  const facing = site.degrees*rad
  const dx = site.accepted_x-site.builder_x
  const dz = site.accepted_z-site.builder_z
  const x = dx*Math.cos(facing)-dz*Math.sin(facing)-tool.x
  const z = dx*Math.sin(facing)+dz*Math.cos(facing)-tool.z
  let heading = 0
  for (let tick=55;tick<=60;tick++) {
    const priorX = tool.side*Math.cos(heading)+tool.reach*Math.sin(heading)
    const priorZ = tool.reach*Math.cos(heading)-tool.side*Math.sin(heading)
    const goal = Math.atan2(x-priorX,z-priorZ)
    const step = Math.max(-36*rad,Math.min(36*rad,wrap(goal-heading)))
    heading = wrap(heading+step)
    if (Math.abs(wrap(goal-heading))<=15*rad) return tick
  }
  assert.fail('Tool did not reach the site')
}

function table(name) {
  const [header,...observations] = readFileSync(join(reference,'fixtures/T22',name),'utf8')
    .trimEnd().split(/\r?\n/).map(row=>row.split('\t'))
  return observations.map(row=>Object.fromEntries(header.map((k,i)=>[k,row[i]])))
}

test('stationary UAL0001 tool predicts T22 creation beats at the accepted sites',()=>{
  const tool = generatedTool()
  const inputs = new Map(table('inputs.tsv').map(row=>[row.id,row]))
  const sites = table('timing.tsv').filter(row=>row.provider==='reference' && row.result==='static')
  assert.equal(sites.length,50)
  for (const site of sites) {
    const {degrees} = inputs.get(site.id)
    assert.equal(creation(tool,{...site,degrees}),+site.created,site.id)
  }
})

test('both ends of each signed T22 first-turn interval produce the measured beat',()=>{
  const tool = generatedTool()
  const edges = table('edge/brackets.tsv')
  const seen = new Set()
  for (const site of edges) {
    seen.add(site.direction+site.range)
    for (const end of ['lower','upper']) {
      const degrees = +site[end+'_degrees']
      assert.equal(Math.sign(degrees),site.direction==='negative' ? -1 : 1)
      const beat = creation(tool,{degrees,accepted_x:0,accepted_z:+site.range,builder_x:0,builder_z:0})
      assert.equal(beat,+site[end+'_beat'],site[end+'_id'])
    }
  }
  assert.deepEqual(seen,new Set([6,8,11].flatMap(r=>['negative'+r,'positive'+r])))
})
