import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {checkedPath,tables,uint,unique} from '../../../inventory/tables.mjs'
import cases from '../L27/cases.json' with {type:'json'}

const inputs = ['captures','measurements','textures-extra','textures-promotions']
const header = 'seat mode side recording_sha256 operations paths data_paths delta_paths trace_rows trace_positive warnings trace_sha256 log_sha256'
const dimensions = 'vpath role width height mip_count format'
const counters = ['operations','paths','data_paths','delta_paths','trace_rows','trace_positive','warnings']
const summaries = [
  ['replay','host',cases[1].paired.host.sha256,3984,2657,945,9,31095,11923,13],
  ['replay','guest',cases[0].paired.guest.sha256,3802,2672,765,8,30787,11598,13],
  ...Array.from({length:3},()=>['menu','north','-',38,13,13,10,664,203,9]),
]
export const read = path => readFileSync(new URL('../../'+path,import.meta.url),'utf8')
export const digest = '8fab97aedcb9ed5c300badb769100916b785eb443f767e753cfd922e388bccb8'

function predecessor(table) {
  const paths = new Map()
  function add(source) {
    for (const row of table(source,dimensions))
      unique(paths,row.vpath,row.role,row.at)
  }
  add('texture-dimensions.tsv')
  for (const tag of ['D04','D05','D06','D07','D08','D09','D10']) {
    const prefix = 'fixtures/'+tag+'/textures-'
    for (const row of table(prefix+'promotions.tsv','vpath previous_role role seats')) {
      assert.deepEqual([paths.get(row.vpath),row.previous_role,row.role],['stat','stat','load'])
      paths.set(row.vpath,'load')
    }
    add(prefix+'extra.tsv')
  }
  assert.equal(paths.size,3535)
  assert.equal([...paths.values()].filter(role=>role==='load').length,1680)
  return paths
}

function predictions(table) {
  const old = table('fixtures/L30/textures.tsv',
    'kind lookup load live_host live_guest preflight_host preflight_guest cross_host cross_guest',17)
  const replay = old.filter(r=>r.kind==='fallback').map(r=>r.lookup)
  const common = old.filter(r=>r.kind==='ui' && r.live_guest==='1')
    .map(r=>r.lookup.replace('/ui/uef/','/ui/common/'))
  const scorch = old.find(r=>r.kind==='load').lookup
  const background = common.find(v=>v.includes('background-paint04'))
  assert.equal(replay.length,5)
  assert.equal(common.length,10)
  assert(background)
  const materials = [...replay,'/textures/ui/common/faction_icon-lg/cybran_ico.dds',
    ...['albedo','normalsts'].map(s=>'/units/urb5101/urb5101_'+s+'.dds')].sort()
  return [[...materials,scorch].sort(),materials,...['05','02','04'].map(id=>
    common.map(v=>v===background?v.replace('paint04','paint'+id):v).sort())]
}

export function verify(reader=read) {
  const pairs = inputs.map(name=>[name,reader('fixtures/D11/'+name+'.tsv').replaceAll('\r\n','\n')])
  const frozen = new Map(pairs.map(([key,value])=>['fixtures/D11/'+key+'.tsv',value]))
  const table = tables(file=>frozen.get(file)??reader(file))
  const before = predecessor(table)
  const expected = predictions(table)
  const captures = table('fixtures/D11/captures.tsv',header,5)
  const probes = table('fixtures/D11/measurements.tsv','seat vpath provider stat map read open',47)
  const hashes = new Set()
  const added = new Set(), promoted = new Map()
  for (const [i,row] of captures.entries()) {
    assert.equal(row.seat,String(i+1))
    assert.deepEqual([row.mode,row.side,row.recording_sha256,...counters.map(k=>uint(row[k],row.at))],
      summaries[i],'run identity or counts')
    for (const id of [row.trace_sha256,row.log_sha256]) {
      assert.match(id,/^[0-9a-f]{64}$/)
      assert(!hashes.has(id),'duplicate observation')
      hashes.add(id)
    }
    const hits = probes.filter(p=>p.seat===row.seat)
    assert.deepEqual(hits.map(p=>p.vpath),expected[i],'unexpected winners')
    for (const hit of hits) {
      const path = checkedPath(hit.vpath,hit.at)
      assert.equal(hit.provider,path.split('/')[1]+'.scd','wrong provider')
      const counts = ['stat','map','read','open'].map(k=>uint(hit[k],hit.at))
      const icon = path.endsWith('/cybran_ico.dds')
      assert.deepEqual(counts,icon?[2,0,1,0]:[i<2?1:2,1,0,0],'wrong operation')
      if (!before.has(path)) added.add(path)
      else {
        assert.equal(before.get(path),'stat')
        const prior = promoted.get(path)??[]
        promoted.set(path,[...prior,row.seat])
      }
    }
  }
  const changes = table('fixtures/D11/textures-promotions.tsv','vpath previous_role role seats',2)
  assert.deepEqual(changes.map(r=>[r.vpath,r.previous_role,r.role,r.seats]),
    [...promoted.keys()].sort().map(p=>[p,'stat','load',promoted.get(p).join(',')]),'promotion seats')
  const rows = table('fixtures/D11/textures-extra.tsv',dimensions,19)
  assert.deepEqual(rows.map(r=>r.vpath),[...added].sort(),'added paths')
  let bytes = 0
  for (const row of rows) {
    assert.equal(row.role,'load')
    assert(['DXT1','DXT3','DXT5'].includes(row.format))
    let w=uint(row.width,row.at,1,1024), h=uint(row.height,row.at,1,768)
    const mips=uint(row.mip_count,row.at,1,1+Math.floor(Math.log2(Math.max(w,h))))
    bytes+=128
    for(let i=0;i<mips;i++) {
      bytes+=Math.ceil(w/4)*Math.ceil(h/4)*(row.format==='DXT1'?8:16)
      w=Math.max(1,w>>1)
      h=Math.max(1,h>>1)
    }
  }
  assert.equal(bytes,3160248,'layout size')
  assert.equal(createHash('sha256').update(JSON.stringify(pairs)).digest('hex'),digest,'evidence pin')
  return {seats:captures.length,observations:probes.length,additions:added.size,promotions:promoted.size,bytes}
}

if (import.meta.main) console.log(verify())
