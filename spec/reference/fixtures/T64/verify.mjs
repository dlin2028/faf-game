import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('\r\n','\n')
const digest=text=>createHash('sha256').update(text).digest('hex')

function table(name) {
  const text=read(name+'.tsv')
  assert.ok(text.endsWith('\n'))
  const [header,...lines]=text.slice(0,-1).split('\n')
  const keys=header.split('\t')
  assert.equal(new Set(keys).size,keys.length)
  return lines.map(line=>{
    const values=line.split('\t')
    assert.equal(values.length,keys.length)
    return Object.fromEntries(keys.map((k,i)=>[k,values[i]]))
  })
}

const pins={
  trial:'T52',edition:'sim-26',case:'A11',
  exe:'4ebbb405e1c32620750c0232ffe64d7100700dd9b857c118b1878508d8980284',
  companion:'316f493f92a8cb535d927a4b7f0cb779bf060d1ca1f7bd8b47898b2db580bcc3',
  manifest:'8dc8f37c536edccc310f03dde8c78f0783ef52ad655dffad216f737c5b509bab',
  match:'8d20b6085f6f340e259b361b443d1a4d70512aa13b7e18799f8af6cc91e20daa',
  recording:'56b35217c2e754ae09093e177544163f954c7df63474faa34c90d5edf4313e30',
  base:'549b838051a43dfc2393c729948e986d1d5144127034d922bd44fa481b851b2b',
  focus:'-1',recording_reads:'1',map_reads:'1',normal:'true',result:'18371',mismatches:'0',
  registry:'bf9f898ef792740ecf989204cdb7346c70f7b2e9c96a9a61a07f79ff89b9b4e0',
  states:'6614592ff3a14958915466da25f9e12d4800b1a75cf6c7a473c3a4accf63cc56',
  checks:'df41cceaa1a66bf2e6c9d69a2e8701e3b97b8f10826541a61b338dd15e0199ea',
  sync:'40ba10c0eab93b21487ae6e1c3402a5daa85c572af5fa737badd9db5eaf27c58',
  lanes:'8e2006f88f87939de6f1ee7570b84b2bacf6cb12df1fc7a8e80f49edad7fe3d0',
  warnings:'7ab7280243b3a13b12bf89bdd83d91a0f32739e46e8e01182e2f0ef884aa051e',
  matched:'true'
}

function checkReaders({readers,comparisons,observer}) {
  assert.equal(digest(observer),'d95577ebd04c7e054c25e1cdc1baba2132ea34baed955fcac38066741bdc6c29')
  assert.deepEqual(readers,[
    {...pins,role:'plain',overlay:'-',base_reads:'1',overlay_reads:'0'},
    {...pins,role:'observer',overlay:'b3b9283a5842e600c0c6343148101bc910b55b7a85ad5a84ebaa983bc87a2d56',base_reads:'0',overlay_reads:'1'}
  ])
  const expected=[]
  for(const role of ['plain','observer']){
    for(const reference of role==='plain'?['server','reader']:['server','reader','plain']){
      function compare(stream,original,observed,changed=0){
        expected.push({role,reference,stream,original:String(original),observed:String(observed),
          changed:String(changed),first:changed?'0':'-',lost:'0',added:String(observed-original)})
      }
      compare('state',reference==='server'?18372:18374,18374)
      compare('digests',368,368)
      compare('warnings',152,152,reference==='server'?65:0)
      if(reference==='server')compare('shared',150,150)
    }
  }
  assert.deepEqual(comparisons,expected,'whole streams and aligned warnings')
}

export function load() {
  return {
    observer:read('observer.lua'),
    readers:table('readers'),
    comparisons:table('comparisons'),
    sampling:table('sampling'),
    shapes:table('shapes'),
    windows:table('windows'),
    contacts:table('contacts')
  }
}

export function facing(a,b,dx,dz) {
  const limit=(a+b)/2
  const x=Math.abs(dx),z=Math.abs(dz)
  const axis=Math.abs(x-limit)<1?'x':Math.abs(z-limit)<1?'z':null
  if(!axis)return null
  const gap=(axis==='x'?x:z)-limit
  const skew=axis==='x'?z:x
  const span=Math.min(a,b,limit-skew)
  if(span<=0)return null
  return {axis,gap,span,containment:skew<=Math.abs(a-b)/2}
}

export function verify(data) {
  checkReaders(data)
  const {sampling,shapes,windows,contacts}=data
  assert.deepEqual(sampling,[{
    ticks:'18368',first:'5',last:'18372',missed:'0',missing:'0',duplicate:'0',highest:'456',
    dead:'1470',visible:'5907107',placed:'793',finished:'729',lost:'465',invalid:'0'
  }])
  const widths=new Map()
  for(const s of shapes){
    assert.equal(+s.footprint%2,1)
    assert.equal(+s.skirt,+s.footprint-2*s.offset)
    widths.set(s.type,+s.skirt)
  }
  assert.equal(digest(JSON.stringify(shapes)),'368c12a946453aa650e149ba5a340656d40a86002db492d5940782cfae327b99','observed dimensions')
  assert.equal(windows.length,17)
  assert.equal(contacts.length,30)
  let previous=0,seen=0,warnings=0,withContainment=0
  for(const [i,w] of windows.entries()){
    assert.equal(w.window,String(i+1))
    assert.ok(+w.left>=5 && +w.left>previous && +w.right===+w.left+1 && +w.right<=18371,'tick bounds')
    previous=+w.left
    assert.ok(+w.pre_ppm>0 && +w.pre_ppm<1000000 && w.finished==='1','completion')
    assert.ok(+w.targets>=1 && w.army==='1' && w.layer==='Land')
    const group=contacts.filter(c=>c.window===w.window)
    assert.ok(group.length>0)
    for(const [j,c] of group.entries()){
      assert.equal(c.option,String(j+1))
      assert.ok(['building','standing'].includes(c.stage))
      const p=facing(widths.get(w.target),widths.get(c.partner),+c.dx,+c.dz)
      assert.ok(p,'measured edge')
      for(const k of ['axis','gap','span','containment'])assert.equal(c[k],String(p[k]),k)
      assert.equal(c.type_fit,c.partner===w.target?'either':'finisher','receiver type')
    }
    const full=group.filter(c=>c.containment==='true')
    const same=full.filter(c=>c.type_fit==='either').length
    assert.equal(+w.contained,full.length)
    assert.equal(+w.shifted,group.length-full.length)
    assert.equal(+w.nonzero_gap,group.filter(c=>+c.gap!==0).length)
    assert.equal(+w.unfinished,group.filter(c=>c.stage==='building').length)
    assert.equal(+w.possible_receivers,Number(full.length>0)+same,'possible receivers')
    assert.equal(+w.possible_partners,full.length+Number(same>0),'possible partners')
    assert.ok(+w.targets>=+w.possible_receivers)
    withContainment+=Number(full.length>0)
    seen+=group.length
    warnings+=w.warnings.split(',').length
  }
  assert.equal(seen,contacts.length)
  assert.equal(digest(JSON.stringify(windows)),'4f9695dbfd8c79911aef24af87c2ad3597b6dacfdd5a674af238b2bd5bb443b3','measured intervals')
  assert.equal(digest(JSON.stringify(contacts)),'84d1a5d2be926382bed6c876f355c63b0bc18eae4875f2b363b042ca9961ad0a','measured placements')
  return {warnings,intervals:windows.length,withContainment,withoutContainment:windows.length-withContainment}
}
