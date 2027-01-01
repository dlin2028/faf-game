import assert from 'node:assert/strict'
import { table } from './tables.mjs'

const targets={uab0101:[18,19,20,21,31],uab1104:[8],ueb2401:[6,7,8,9],xrb3301:[4,5]}
const approaches={east:{dx:9,heading:0,order:23},west:{dx:-9,heading:135,order:43}}
const prefix='fire-ground-'
const cases=Object.keys(targets).flatMap(enemy=>Object.entries(approaches).flatMap(([name,{dx,heading}])=>
  [false,true].map(probe=>({
    id:prefix+enemy+'-'+name+'-'+(probe?'p':'a'),kind:'fire',field:'flat',probe,
    actors:[{id:'uel0202',x:112,z:96,dx,dz:12,heading}]
  }))))

export const groundFamilies={
  groundPilot:structuredClone(cases.filter(r=>r.id.includes('-east-'))),
  groundReverse:structuredClone(cases.filter(r=>r.id.includes('-west-')))
}

const read=name=>table(new URL('../../spec/v2/attachments/'+name+'.tsv',import.meta.url))
let controls,roster

export function groundTarget(options) {
  if(!options.id?.startsWith(prefix)) {
    assert.equal(options.ground,undefined)
    return
  }
  const {id}=options
  const expected=cases.find(r=>r.id===id)
  assert(expected,'unknown ground target test')
  if(!options.ground)assert.deepEqual(options,expected)
  else {
    const {actors:[actor],probe,kind,field}=options
    const {id:key,x,z,dx,dz,heading}=actor
    assert.deepEqual({id,probe,kind,field,actors:[{id:key,x,z,dx,dz,heading}]},expected)
    assert.equal(options.actors.length,1)
  }
  const [,,enemy,approach]=id.split('-')
  return targetRoute(enemy,approaches[approach].order)
}

export function targetRoute(enemy,order){
  controls??=Map.groupBy(read('controls'),r=>r.key)
  roster??=read('roster')
  const {model,scaleBits,count}=roster.find(r=>r.id===enemy)
  const rows=controls.get(enemy)
  assert.equal(rows.length,+count)
  const slots=rows.filter(r=>r.roles.split(',').includes('target')).map(r=>+r.slot)
  const expected={...targets,ueb1301:[1,2,3,4],uab0103:[6,13,33,54],uea0107:[]}
  assert.deepEqual(slots,expected[enemy])
  const path=new Set(enemy==='uea0107'?[0]:[])
  for(const slot of slots) {
    for(let n=slot;n>=0;n=+rows[n].parent) {
      assert.equal(+rows[n].slot,n)
      const p=+rows[n].parent
      assert(Number.isInteger(p)&&(n===0?p===-1:p>=0&&p<n))
      path.add(n)
    }
  }
  const route=[...path].sort((a,b)=>a-b)
  return {enemy,model,scaleBits,slots,route,order}
}

// Observe the weapon separately from the target. A position sample by itself
// cannot identify which target point (if any) the engine selected.
export function targetObservation(ground) {
  return `
        local ok,x,y,z=pcall(function()
            local p=self:GetCurrentTargetPos()
            return p[1],p[2],p[3]
        end)
        if ok and x and y and z then mark('aim-pos',n,x,y,z)
        else mark('aim-pos',n,'-','-','-') end
        if target and not target:BeenDestroyed() and target:GetEntityId()==row.target then
            local count=target:GetBoneCount()
            mark('victim',n,row.target,count)
            pose({actor=target,id=row.target,count=count,route={${ground.route.join(',')}}},'target',n)
        else mark('victim',n,-1,0) end`
}
