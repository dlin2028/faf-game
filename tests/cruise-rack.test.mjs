import test from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { designs } from '../generators/models.mjs'
import { attachments, checkFrames } from '../generators/model/frames.mjs'
import { writeSCM } from '../generators/model/format.mjs'
import { surface } from '../generators/model/surface.mjs'
import { controls, world } from '../spec/reference/fixtures/T82/frame.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'

const reference = fileURLToPath(new URL('../spec/reference/',import.meta.url))
const path = '/units/urs0304/urs0304_lod0.scm'
const model = version => designs(reference,version).find(row => row.path === path).design
const form = version => JSON.parse(edition(version).meshes.split('\n').find(row => row.includes('"'+path+'"')))
const current = form('sim-43')
const names = ['URS0304','Projectile_Front_Left','Projectile_Front_Right',
  'Projectile_Left','Projectile_Right','Projectile_Center','Exhaust_Right','Exhaust_Left']

test('both bow tubes and all three cruise launchers reach the measured ports', () => {
  const bytes = encodeMesh(current)
  const {joints} = current
  assert.deepEqual(joints.map(j => j[0]),names)
  assert.deepEqual(joints.map(j => j[1]),[-1,0,0,0,0,0,0,0])
  for (const [i,[x,y,water,z]] of [
    [111.425003,7.94999981,11.95,174.25],
    [112.574997,7.94999981,11.95,174.25],
    [111.5625,8.19999981,12.2000008,172.037506],
    [112.4375,8.19999981,12.2000008,172.037506],
    [112,8.25991344,12.2599134,171.714935],
  ].entries()) {
    const frame = controls(bytes,i+1)
    for (const [depth,height] of [[8,y],[12,water]]) {
      const point = world(frame,[112,depth,172,1,0,0,0],.05)
      assert.deepEqual(point.slice(0,3),[x,height,z].map(Math.fround))
      const [w,a,b,c] = point.slice(3)
      const up = 2*(b*c-w*a)
      const forward = 1-2*(a*a+b*b)
      assert.ok(i < 2 ? forward > .99999 : up > .99999)
    }
  }
})

test('only unoccupied controls become launchers and the independent drawing remains intact', () => {
  const old = form('sim-42')
  assert.deepEqual(old.joints.slice(3,5).map(j => j[0]),['Lug3','Lug4'])
  assert.deepEqual(current.parts,old.parts)
  const rig = model('sim-43')
  assert.deepEqual(writeSCM(rig,surface(rig,0,8),8),encodeMesh(current))
  for (const slot of [6,7]) {
    for (const [i,v] of current.joints[slot][2].entries())
      assert.ok(Math.abs(v-old.joints[slot][2][i]) < 1e-5)
  }
})

test('cruise controls reject occupied slots, broken parents and names of the wrong case', () => {
  const before = model('sim-42')
  const replace = (i,change) => ({...before,bones:before.bones.with(i,{...before.bones[i],...change})})
  assert.throws(() => attachments({...before,bones:before.bones.slice(0,7)},'sim-43'),/slot count/)
  for (const [i,change] of [[3,{name:'other'}],[4,{parent:2}],[5,{name:'Lug5'}],
    [2,{name:'projectile_front_right'}],[7,{parent:3}],[1,{i:4}]])
    assert.throws(() => attachments(replace(i,change),'sim-43'),/submarine attachment/)
  const rig = model('sim-43')
  rig.bones[3].rotation = [1,0,0,0]
  assert.throws(() => checkFrames(rig,8),/Invalid attachment/)
  for (const [i,k,v] of [[3,0,'projectile_left'],[4,1,1],[5,0,'Lug5']]) {
    const bad = structuredClone(current)
    bad.joints[i][k] = v
    assert.throws(() => encodeMesh(bad),/Invalid linked/)
  }
})
