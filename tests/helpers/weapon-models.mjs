import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { designs } from '../../generators/models.mjs'
import { writeSCM, writeSCA } from '../../generators/model/format.mjs'
import { surface } from '../../generators/model/surface.mjs'
import { encodeClip, encodeMesh } from '../../spec/forms/reproduction/reproduce.mjs'
import { chain, clip, compose, interpolate, inv, join, model, rotate } from '../../spec/v2/evaluate.mjs'
import { clipRecord } from '../../tools/forms.mjs'

export const ref = fileURLToPath(new URL('../../spec/reference/',import.meta.url))
const f = Math.fround
export const decode = text => text.split(' ').map(w=>Buffer.from(w,'hex').readFloatBE())
export function table(name) {
  const [head,...lines] = readFileSync(ref+'fixtures/'+name+'.tsv','utf8').trimEnd().split(/\r?\n/)
  const fields = head.split('\t')
  return lines.map(line=>Object.fromEntries(line.split('\t').map((v,i)=>[fields[i],v])))
}

export function weaponModels(edition, cases, allowed = {}) {
  const generated = new Map(), meshes = new Map(), clips = new Map()
  for (const record of designs(ref,edition)) {
    const {path,lod,design,count,motion,duration,frames} = record
    const unit = path.split('/')[2]
    if (!cases.includes(unit)) continue
    if (motion && /_a(?:open(?:01)?|land|reload|activate)\.sca$/.test(path)) {
      const buffer = writeSCA(frames,duration,motion)
      assert.deepEqual(buffer,encodeClip(clipRecord(path,frames,duration,motion)))
      clips.set(unit,clip(buffer))
    } else if (lod===0 && !motion) {
      const parts = []
      const geometry = surface(design,lod,count,p=>parts.push(p))
      const joints = design.bones.map(b=>[b.name,b.parent,b.rest,b.restRotation,b.local,b.rotation])
      const buffer = writeSCM(design,geometry,count)
      assert.deepEqual(buffer,encodeMesh({path,detail:lod,scale:design.dims,joints,parts}))
      if (allowed[unit]) {
        const weights = new Set(geometry.vertices.filter((_,i)=>i%17===16))
        assert.deepEqual(weights,new Set(allowed[unit]))
      }
      generated.set(path,buffer)
      meshes.set(unit,model(buffer))
    }
  }

  function position(unit,slot,scale,body,controllers) {
    const bones = meshes.get(unit)
    const scaled = a => a.map((x,i)=>i<3 ? f(f(scale)*x) : x)
    let world = body
    for (const i of chain(bones,slot)) {
      const {name,rest} = bones[i]
      let local = scaled(rest)
      const {time,recoil} = controllers
      if (time!==undefined) {
        const clip = clips.get(unit)
        const k = clip.tracks.indexOf(name)
        assert.ok(k>=0,name)
        const phase = f(f((clip.frames-1)/clip.seconds)*time)
        const relative = join(interpolate(clip,k,phase),inv(rest))
        local = join(scaled(relative),local)
      }
      const spin = q => { local = [...local.slice(0,3),...compose(q,local.slice(3))] }
      for (const {yaw,elevation,heading,pitch} of controllers.axes ?? [controllers]) {
        if (i===yaw) spin([f(Math.cos(heading/2)),0,f(Math.sin(heading/2)),0])
        if (i===elevation) spin([f(Math.cos(-pitch/2)),f(Math.sin(-pitch/2)),0,0])
      }
      if (controllers.slave && i===slot) spin(controllers.slave)
      if (controllers.slider===i && recoil) {
        const delta = rotate([0,0,recoil],local.slice(3))
        for (let j=0;j<3;j++) local[j] = f(local[j]+delta[j])
      }
      world = join(local,world)
    }
    return {xyz:world.slice(0,3),forward:rotate([0,0,1],world.slice(3)),rotation:world.slice(3)}
  }
  return { generated, meshes, clips, position }
}
