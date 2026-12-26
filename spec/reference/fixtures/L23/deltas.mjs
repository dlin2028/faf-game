import assert from 'node:assert/strict'

// Accept only complete rows and compare at the same numeric index. Keep original files when rejected.
function samples(text,width) {
  const entries=new Map()
  if(text===null||text==='') return entries
  const lines=text.replaceAll('\r\n','\n').split('\n')
  assert(lines.pop()==='','truncated evidence')
  let previous=-1
  for(const line of lines) {
    const match=/^(0|[1-9][0-9]{0,2}) ([0-9a-f]+)$/.exec(line)
    assert(match&&match[2].length===width,'unrecognized sample')
    const index=Number(match[1])
    assert(index>previous&&index<586,'duplicate, reordered or out of range sample')
    entries.set(index,match[2])
    previous=index
  }
  return entries
}

function beats(a,b,width) {
  const left=samples(a,width),right=samples(b,width)
  const delta={baseline:left.size,variant:right.size,matched:0,changed:0,firstChange:null,removed:0,added:0,
    firstRemoved:null,firstAdded:null,files:[a!==null,b!==null]}
  for(let i=0;i<586;i++){
    if(left.has(i)&&right.has(i)){
      if(left.get(i)===right.get(i))delta.matched++
      else {delta.changed++;delta.firstChange??=i}
    } else if(left.has(i)) {delta.removed++;delta.firstRemoved??=i}
    else if(right.has(i)) {delta.added++;delta.firstAdded??=i}
  }
  return delta
}

function listDelta(a,b) {
  if(a===null||b===null)return {files:[a!==null,b!==null]}
  assert(Array.isArray(a)&&Array.isArray(b),'expected row arrays')
  assert(a.every(s=>typeof s==='string'&&s)&&b.every(s=>typeof s==='string'&&s),'empty entry')
  const count=list=>{
    const m=new Map()
    for(const row of list)m.set(row,(m.get(row)??0)+1)
    return m
  }
  const left=count(a),right=count(b)
  const result={files:[true,true],baseline:a.length,variant:b.length,addedRows:0,removedRows:0,
    newKinds:0,vanishedKinds:0,multiplicityChanges:0,firstDifferentRow:null}
  for(const row of new Set([...left.keys(),...right.keys()])) {
    const n=left.get(row)??0,k=right.get(row)??0
    if(!n) result.newKinds++
    if(!k) result.vanishedKinds++
    if(n&&k&&k!==n)result.multiplicityChanges++
    if(n<k)result.addedRows+=k-n
    if(n>k)result.removedRows+=n-k
  }
  for(let i=0;i<Math.max(a.length,b.length);i++) {
    if(a[i]!==b[i]) {result.firstDifferentRow=i; break}
  }
  return result
}

export function delta(a,b) {
  return {
    states:beats(a.states,b.states,16),
    checks:beats(a.checks,b.checks,32),
    registry:listDelta(a.registry,b.registry),
    access:listDelta(a.access,b.access)
  }
}

export function markers(text) {
  const result={initializations:0,prefetchKinds:0,handles:0,getterReads:0,failed:[]}
  for(const line of text.split(/\r?\n/)){
    if(!line.startsWith('L23 '))continue
    if(line==='L23 memory preferences initialized')result.initializations++
    else if(line==='L23 GetPreference lookup completed')result.getterReads++
    else if(line==='L23 default preference state failed')result.failed.push(70)
    else if(line==='L23 persistent preferences refused')result.failed.push(71)
    else if(line==='L23 preference save refused')result.failed.push(72)
    else if(line==='L23 unsupported graphics device request')result.failed.push(73)
    else {
      const hit=/^L23 d3d prefetch resolved handles (0|[1-9][0-9]{0,8})$/.exec(line)
      assert(hit,'unrecognized L23 marker')
      result.prefetchKinds++
      result.handles+=Number(hit[1])
    }
  }
  return result
}
