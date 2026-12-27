import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { models } from '../generators/models.mjs'
import { heldOrigin, lightCarrierAction, unfold } from '../generators/model/openings.mjs'
import { edition } from '../spec/forms/editions.mjs'
import { encodeClip, encodeMesh } from '../spec/forms/reproduction/reproduce.mjs'
import { compile } from '../spec/inventory/catalog.mjs'
import { checkSca, checkScm } from '../spec/inventory/generated-models.mjs'
import { designGaps, unitLookup } from '../spec/inventory/unit.mjs'

const reference = fileURLToPath(new URL('../spec/reference/', import.meta.url))
const rows = file => readFileSync(new URL('../spec/'+file, import.meta.url), 'utf8')
  .trimEnd().split(/\r?\n/).slice(1).map(l => l.split('\t'))
const delta = new Map(rows('reproduction/sim-39-changes.tsv')
  .map(([name,length,digest]) => [name.slice(7),[Number(length),digest]]))
const forms = edition('sim-39')
const records = new Map()
for (const group of [forms.meshes,forms.clips]) {
  for (const line of group.trimEnd().split('\n')) {
    const item = JSON.parse(line)
    if (delta.has(item.path)) records.set(item.path,item)
  }
}
const asset = (id, end) => records.get('/units/'+id+'/'+id+'_'+end)
const mesh = id => asset(id,'lod0.scm').joints
const action = (id, name) => new Map(asset(id,name+'.sca').tracks)
const names = (model,slots) => slots.map(slot => model[slot][0])
const parents = (model,slots) => slots.map(slot => model[slot][1])

test('sim-39 changes exactly eleven main meshes and seven actions in both encoders', () => {
  const previous = models(reference,'sim-38')
  const entries = new Map(compile(reference,'sim-39').files.map(e => [e.vpath,e]))
  const changed = new Set()
  let total = 0
  for (const [path,bytes] of models(reference,'sim-39')) {
    const [old,original] = previous.next().value
    total++
    assert.equal(path,old)
    if (bytes.equals(original)) continue
    assert.deepEqual([bytes.length,hash('sha256',bytes)],delta.get(path),path)
    const form = records.get(path)
    const entry = entries.get(path)
    if (form.joints) {
      assert.equal(form.detail,0)
      assert(bytes.equals(encodeMesh(form)),path)
      checkScm(entry,bytes,'sim-39')
      if (/\/(ura0104|urs0201)\//.test(path)) {
        assert.throws(() => checkScm(entry,bytes,'sim-38'),/creation parent/)
        assert.throws(() => checkScm(entry,original,'sim-39'),/creation parent/)
      }
    } else {
      assert(bytes.equals(encodeClip(form)),path)
      checkSca(entry,bytes)
    }
    changed.add(path)
  }
  assert.equal(total,1702)
  assert(previous.next().done)
  assert.deepEqual(changed,new Set(delta.keys()))
  assert.equal(changed.size,18)
  assert.equal([...changed].filter(p => p.endsWith('_lod0.scm')).length,11)
})

test('28 new weapon selectors respect case and physical order, preserving all 20 absences', () => {
  const before = designGaps(unitLookup('sim-38')), after = designGaps(unitLookup('sim-39'))
  const key = r => r.model+' '+r.selector
  const missing = new Set(after.map(key))
  const absent = list => list.filter(r => r.referenceSlot === null)
  assert.deepEqual([before.length,after.length,absent(after).length],[176,148,20])
  assert.deepEqual(absent(after),absent(before))
  const fixed = before.filter(r => !missing.has(key(r)))
  assert.equal(fixed.length,28)
  for (const {model,selector,referenceSlot} of fixed)
    assert.equal(records.get(model).joints[referenceSlot][0],selector)
  for (const [path,selector,,slot] of rows('inventory/attachment-reference.tsv')) {
    if (!records.has(path)) continue
    const joints = records.get(path).joints
    assert.equal(joints.findIndex(([name]) => name === selector),slot === '-' ? -1 : +slot,selector)
  }
})

test('both emitters follow pitch and recoil, and separate missile racks stay independent', () => {
  const amphibian = mesh('urs0201')
  assert.deepEqual(parents(amphibian,[31,32,36,37,39,38]),[13,13,17,17,17,17])
  assert.deepEqual(parents(amphibian,[30,29,43,44,25,23,19,28]),[11,9,24,25,23,19,7,7])
  assert.deepEqual(parents(amphibian,[33,34,35,40,41,42]),[14,15,16,18,20,21])
  const gun = mesh('xss0302')
  assert.deepEqual(parents(gun,[23,24,27,26,22,25,17,18]),[12,12,14,14,11,13,0,0])
  for (const [a,b] of [[23,24],[26,27]]) {
    const [x,y,z] = gun[a][4]
    assert.deepEqual(gun[b][4],[x+6.742649078369141,y+12*2**-22,z].map(Math.fround))
  }
  const launch = mesh('uas0304')
  const slots = [7,6,2,5,1]
  assert.deepEqual(names(launch,slots),['Muzzle_01','Muzzle_02','Muzzle_03','Muzzle_04','Muzzle_05'])
  assert.deepEqual(parents(launch,slots),[0,0,0,0,0])
  assert(slots.every((n,i) => !i || launch[n][4][2] < launch[slots[i-1]][4][2]))
})

function held(model, tracks, index) {
  const [name,,,,local,rotation] = model[index]
  const keys = tracks.get(name)
  assert(keys,name)
  assert.deepEqual(keys[0].map(Math.fround),[...local,...rotation])
  assert(keys.slice(1).every(k => k === null),name)
}

test('the landing root and all cargo sockets remain active during relative playback', () => {
  const aircraft = mesh('uea0107')
  assert.equal(aircraft[0][4][0],-253*2**-20)
  held(aircraft,action('uea0107','atakeoff01'),0)
  held(mesh('uel0105'),action('uel0105','aopen'),0)
  const carrier = mesh('xea0306')
  const opening = action('xea0306','aunfold')
  for (const [i,slot] of [13,12,17,18].entries()) {
    const name = 'AA_Turret0'+(i+1)
    const barrel = [21,20,22,23][i]
    assert.equal(carrier[barrel][1],slot)
    const tips = carrier.filter(([label]) => label.startsWith(name+'_Muzzle'))
    assert.equal(tips.length,6)
    assert(tips.every(([,parent]) => parent === barrel))
  }
  assert.equal(carrier.filter(([s]) => s.includes('Attachpoint')).length,64)
  for (let i=26; i<90; i++) {
    assert.equal(carrier[i][1],0)
    held(carrier,opening,i)
  }
  held(carrier,opening,0)
  assert.throws(() => unfold(40),/length/)
  assert.throws(() => heldOrigin('uea0107',51),/length/)
  assert.throws(() => lightCarrierAction('aopen',146),/action/)
})

function nearest(model,slots,coarse,count) {
  const distance = i => Math.hypot(...model[i][2].map((x,j) => x-model[coarse][2][j]))
  return slots.toSorted((a,b) => distance(a)-distance(b)).slice(0,count).sort((a,b) => a-b)
}

test('the physical cargo order gives the two different reservation patterns', () => {
  const carrier = mesh('xea0306')
  const small = Array.from({length:28},(_,i) => i+26)
  for (let i=0; i<24; i++) {
    const start = 26+7*Math.floor(i/6)+i%6
    assert.deepEqual(nearest(carrier,small,54+i,2),[start,start+1])
  }
  for (let i=0; i<12; i++) {
    const start = 26+14*Math.floor(i/6)+i%6
    assert.deepEqual(nearest(carrier,small,78+i,4),[start,start+1,start+7,start+8])
  }
  assert.deepEqual(names(carrier,[30,54,56]),['Attachpoint_Small24','Attachpoint_Med24','Attachpoint_Med22'])
  const light = mesh('ura0104')
  const candidates = Array.from({length:10},(_,i) => 47+i)
  assert.deepEqual(names(light,[47,43,41]),['Right_Attachpoint05','Attachpoint_Med_04','Attachpoint_Med_01'])
  assert.deepEqual([41,43,44,45].map(i=>nearest(light,candidates,i,2)),[[49,51],[50,52],[53,55],[54,56]])
  assert.deepEqual([42,46].map(i=>nearest(light,candidates,i,4)),[[49,50,51,52],[53,54,55,56]])
  assert.deepEqual(parents(light,[17,25,57,24,32,58,26,29,31]),[5,17,25,6,24,32,18,21,23])
  for (const model of [light,carrier]) assert(!model.some(([name]) => name.includes('_Clamp')))
})

test('each split pine uses the inverse quarter turn at its own origin', () => {
  const h = Math.fround(Math.SQRT1_2)
  for (const number of [1,2,3]) {
    const name = 'tund_pine01_s'+number
    const {joints} = records.get('/env/tundra/props/trees/'+name+'_lod0.scm')
    assert.deepEqual(joints,[[name.toUpperCase(),-1,[0,0,0],-Math.PI/2,[0,0,0],[h,-h,0,0]]])
  }
})
