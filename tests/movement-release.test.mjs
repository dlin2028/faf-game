import test from 'node:test'
import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { checkSca } from '../spec/inventory/generated-models.mjs'
import { audit } from '../spec/v2/attachments.mjs'
import { clip, compose, interpolate, inv, join, model, rotate } from '../spec/v2/evaluate.mjs'
import { controls, inventory, scaled, simulationFrames } from './helpers/attachment-frames.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const current = simulationFrames('sim-90')
const prior = simulationFrames('sim-89')
const { action, bytes, rig } = current
const labels = inventory('movement-names')
const transfers = inventory('movement-tracks')
const anchors = [...inventory('movement-anchors'),...inventory('structure-anchors')]
const channels = inventory('movement-motion')
const word = s => decode(s)[0]
function channelName(id,slot,clip) {
  const label = rig(id)[slot].name
  if (id!=='del0204' || label!=='-') return label
  const observed = table('T313/loads').find(r=>r.clip===clip && +r.slot===+slot)
  assert.ok(observed && observed.restSame==='1')
  return observed.selector
}
const parents = new Set(anchors.map(r=>r.id+'/'+r.slot))

test('T291 resolves the measured model, including aliases, without moving an unrelated point', () => {
  const paths = new Set(labels.map(x=>x.model))
  assert.equal(paths.size,40)
  assert.equal(labels.length,150)
  let changed = 0
  for (const path of paths) {
    const id = path.split('/')[2]
    const old = model(prior.bytes(path)), points = model(bytes(path))
    assert.equal(points.length,old.length)
    assert.equal(new Set(points.map(p=>p.name)).size,points.length)
    for (const [i,point] of points.entries()) {
      const row = labels.find(r=>r.model===path && +r.slot===i)
      const key = id+'/'+i
      if (row) {
        assert.equal(old[i].name,row.before,key)
        assert.equal(point.name,row.name,key)
        assert.ok(!old.some(b=>b.name===row.name),key)
        if (row.control!=='retained') assert.equal(controls[row.control][i].selector,row.name,key)
        changed++
      } else assert.equal(point.name,old[i].name,key)
      if (parents.has(key)) {
        const ref = controls[id][i]
        assert.equal(point.parent,+ref.parent,key)
        assert.deepEqual(point.rest,decode(ref.XYZ_WXYZ),key)
      } else {
        assert.equal(point.parent,old[i].parent,key)
        assert.deepEqual(point.rest,old[i].rest,key)
      }
    }
  }
  assert.equal(changed,150)
  assert.equal(parents.size,anchors.length)
})

test('generated keys keep their existing track indices through each name transfer', () => {
  assert.equal(transfers.length,44)
  assert.equal(new Set(transfers.map(r=>r.clip)).size,8)
  for (const r of transfers) {
    const a = clip(prior.bytes(r.clip)), b = clip(bytes(r.clip))
    assert.equal(a.tracks[r.track],r.before)
    assert.equal(b.tracks[r.track],r.name)
    assert.equal(a.frames,b.frames)
    assert.equal(a.seconds,b.seconds)
    assert.ok(!b.tracks.includes(r.before))
    if (channels.some(c=>c.clip===r.clip && c.name===r.name)) continue
    for (let i=0;i<a.frames;i++) assert.deepEqual(b.key(+r.track,i),a.key(+r.track,i))
  }
})

test('signed controls stay on the measured slots in deterministic track order', () => {
  assert.equal(channels.length,430)
  const groups = Map.groupBy(channels,r=>r.clip)
  assert.equal(groups.size,66)
  for (const [path,rows] of groups) {
    const old = clip(prior.bytes(path)), c = clip(bytes(path))
    const id = path.split('/')[2]
    const moved = transfers.filter(r=>r.clip===path)
    const ordered = old.tracks.map((name,i)=>moved.find(t=>+t.track===i)?.name ?? name)
    for (const r of rows) {
      if (!ordered.includes(r.name)) ordered.push(r.name)
      if (!['ura0107','ues0103'].includes(id)) assert.equal(channelName(id,r.slot,r.clip),r.name)
      const track = c.tracks.indexOf(r.name)
      assert.ok(track>=0,r.clip+' '+r.name)
      const data = Buffer.alloc(c.frames*28)
      for (let i=0;i<c.frames;i++) c.key(track,i).forEach((x,j)=>data.writeFloatLE(x,28*i+4*j))
      assert.equal(hash('sha256',data),r.sha256)
    }
    assert.equal(c.frames,old.frames)
    assert.equal(c.seconds,old.seconds)
    assert.deepEqual(c.tracks,ordered)
    for (const [i,label] of old.tracks.entries()) {
      if (rows.some(r=>r.name===ordered[i])) continue
      for (let j=0;j<c.frames;j++) assert.deepEqual(c.key(i,j),old.key(i,j),path+' '+label)
    }
  }
})
test('only measured movement tracks can retain a signed crossing', () => {
  let found = 0
  for (const vpath of new Set(inventory('movement-motion').map(r=>r.clip))) {
    const b = bytes(vpath), c = clip(b)
    const item = {vpath,version:5,frame_count:c.frames,duration_seconds:c.seconds}
    checkSca(item,b,'sim-90')
    const stride = 8+c.tracks.length*28
    for (const [track] of c.tracks.entries()) {
      for (let i=1;i<c.frames;i++) {
        const q = c.key(track,i).slice(3)
        const old = c.key(track,i-1).slice(3)
        if (q.reduce((v,x,j)=>v+x*old[j],0)>=0) continue
        assert.throws(()=>checkSca(item,b,'sim-89'),/rotation sign/)
        const key = b.readUInt32LE(28)+36+28*track
        const modified = Buffer.from(b)
        modified[key+stride*i] ^= 1
        assert.throws(()=>checkSca(item,modified,'sim-90'),/signed rotation channel mismatch/)
        found++
        break
      }
    }
  }
  assert.equal(found,13)
})

test('static changes outside the label transfers follow their exact parent paths', () => {
  for (const {id,slot,key} of anchors) {
    const p = rig(id)[slot], row = controls[key][slot]
    assert.equal(p.parent,+row.parent,id+' '+slot)
    assert.deepEqual(p.rest,decode(row.XYZ_WXYZ),id+' '+slot)
  }
  const targets = rig('urb1301')
  assert.equal(targets.length,41)
  assert.equal(new Set(targets.slice(37).map(p=>p.rest.slice(0,3).join(' '))).size,4)
  assert.deepEqual(targets.slice(37).map(p=>p.name),['Target01','Target02','Target03','Target04'])
  assert.deepEqual(targets.slice(1,37),prior.rig('urb1301').slice(1,37))
})

const f = Math.fround

test('T307 walk watches follow the active clock on both fields and during stop and restart', () => {
  const watches = table('T307/watch'), stops = table('T307/stop')
  let held = 0
  for (const row of [...watches,...stops]) {
    const {unit,slot,phase,bodyXYZ_WXYZ} = row
    const layers = phase==='-' ? [] : [[action(unit,'awalk01'),word(phase)]]
    const {observed} = current.evaluate(unit,+slot,decode(bodyXYZ_WXYZ),layers)
    const target = row.refXYZ_forward ?? row.observedXYZ_forward
    assert.deepEqual(observed,decode(target),unit+' '+row.tick+' '+slot)
    if (row.moving==='false' && layers.length) held++
  }
  assert.equal(watches.length,168)
  assert.equal(stops.length,152)
  assert.equal(held,40)
  const clocks = table('T307/clocks')
  let active = 0
  for (const row of clocks) {
    if (row.phase==='-') {
      assert.equal(row.seconds_rate_duration,'-')
    } else {
      assert.equal(f(word(row.seconds_rate_duration)*word(row.samplesPerSecond)),word(row.phase))
      active++
    }
  }
  assert.equal(clocks.length,2352)
  assert.equal(active,2264)
})

test('T307 verifies fractional samples and every contributing parent independently', () => {
  const rows = table('T307/contributions')
  for (const r of rows) {
    const point = rig(r.unit)[+r.slot]
    const rest = scaled(r.unit,point.rest)
    assert.deepEqual(rest,decode(r.scaledRest))
    let local = rest
    if (r.sample!=='-') {
      const c = action(r.unit,'awalk01'), n = c.tracks.indexOf(point.name)
      assert.ok(n>=0)
      const v = interpolate(c,n,word(r.phase))
      assert.deepEqual(v,decode(r.sample))
      const change = scaled(r.unit,join(v,inv(point.rest)))
      assert.deepEqual(change,decode(r.scaledRelative))
      local = join(change,rest)
    }
    assert.deepEqual(local,decode(r.local))
    assert.deepEqual(join(local,decode(r.parent)),decode(r.world))
  }
  assert.equal(rows.length,651)
})

test('T308 preserves two binary32 roundings before the radar upgrade and keeps the dish rotator separate', () => {
  const rows = table('T308/phases')
  const c = action('urb3101','aupgrade')
  let singles = 0
  for (const row of rows) {
    const t = f(word(row.priorProgress)*c.seconds), phase = f(t*60)
    assert.equal(t,word(row.seconds))
    assert.equal(phase,word(row.frame))
    if (phase!==f(word(row.priorProgress)*400)) singles++
    const body = [64,16,72,1,0,0,0]
    const {local,world,observed} = current.evaluate('urb3101',+row.slot,body,[[c,phase]])
    assert.deepEqual(local,decode(row.upgradeLocalXYZ_WXYZ))
    assert.deepEqual(world,decode(row.upgradeWorldXYZ_WXYZ))
    const n = row.slot==='8'?3:6
    assert.deepEqual(observed.slice(0,n),decode(row.observedWorldXYZ_Direction).slice(0,n))
  }
  assert.equal(rows.length,48)
  assert.ok(singles>0)
})

for (const [testId,unit,readSlot,step] of [[311,'url0107',2,9],[313,'del0204',18,1]]) {
  test('T'+testId+' waterline selection uses the stored sample before the later snapshot', () => {
    const clock = table('T'+testId+'/clocks').find(r=>r.arm==='reference')
    const c = action(unit,'adeath02')
    let reads = 0
    for (const row of table('T'+testId+'/stages').filter(r=>r.arm==='reference')) {
      const [,phase] = decode(row.seconds_phase)
      const p = rig(unit)[+row.slot]
      const base = scaled(unit,p.rest)
      assert.deepEqual(base,decode(row.scaledRestXYZ_WXYZ))
      let local = base
      if (row.track!=='-') {
        const track = c.tracks.indexOf(channelName(unit,row.slot,'/units/'+unit+'/'+unit+'_adeath02.sca'))
        assert.ok(track>=0)
        const delta = scaled(unit,join(interpolate(c,track,phase),inv(p.rest)))
        assert.deepEqual(delta,decode(row.deltaXYZ_WXYZ))
        local = join(delta,base)
      }
      assert.deepEqual(local,decode(row.calculatedLocalXYZ_WXYZ))
      const world = join(local,decode(row.parentXYZ_WXYZ))
      assert.deepEqual(world,decode(row.calculatedWorldXYZ_WXYZ))
      if (+row.slot!==readSlot || +row.advances!==step) continue
      const [surface,y] = decode(clock.surface_y_depth)
      assert.equal(world[1],y)
      assert.equal(row.matchesStoredSample,'1')
      assert.ok(y>surface)
      assert.equal(clock.lifetimeDraw,'0')
      assert.ok(phase<decode(clock.rate_seconds_phase)[2])
      reads++
    }
    assert.equal(reads,1)
  })
}

function boundsPivot(buffer,slot) {
  const bone = buffer.readUInt32LE(8)+108*slot
  const m = Array.from({length:16},(_,i)=>buffer.readFloatLE(bone+4*i))
  const trace = f(f(m[0]+m[5])+m[10])
  assert.ok(trace>0)
  const root = f(Math.sqrt(f(trace+1))), half = f(0.5/root)
  const q = [f(0.5*root),...[[6,9],[8,2],[1,4]].map(([i,j])=>f(f(m[i]-m[j])*half))]
  const low = [0,0,0], high = [0,0,0]
  let assigned = 0
  for (let i=0;i<buffer.readUInt32LE(24);i++) {
    const at = buffer.readUInt32LE(16)+i*68
    if (buffer[at+64]!==slot) continue
    assigned++
    const p = [0,4,8].map(offset=>buffer.readFloatLE(at+offset))
    rotate(p,q).forEach((x,j)=>{
      const v = f(x+m[12+j])
      if (v<low[j]) low[j] = v
      if (v>high[j]) high[j] = v
    })
  }
  assert.ok(assigned>=4)
  return low.map((x,i)=>f(0.5*f(x+high[i])))
}

test('T314 first debris pivot moves the second launch before projectile integration', () => {
  const id = 'ueb1104', path = '/units/ueb1104/ueb1104_lod0.scm'
  const actual = bytes(path)
  const rows = table('T314/pivots').filter(r=>r.variant==='reference')
  assert.deepEqual(rows.map(r=>r.slot),['1','3'])
  let parent
  for (const row of rows) {
    const slot = +row.slot, p = rig(id)[slot]
    assert.equal(p.parent,+row.parent)
    assert.deepEqual(scaled(id,p.rest),decode(row.scaledXYZ_WXYZ))
    const pivot = boundsPivot(actual,slot)
    assert.deepEqual(pivot,decode(row.pivotXYZ))
    const birth = decode(row.launchXYZ_WXYZ)
    if (parent) assert.deepEqual(join(scaled(id,p.rest),parent),birth)
    const q = birth.slice(3), center = rotate(decode(row.targetLocalXYZ),q)
    const pos = rotate(pivot,q).map((x,i)=>f(f(birth[i]+center[i])-x))
    parent = [...pos,...q]
    assert.deepEqual(parent,decode(row.savedAttachedXYZ_WXYZ))
  }
})
