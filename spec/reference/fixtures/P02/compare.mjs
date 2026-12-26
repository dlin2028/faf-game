import {isDeepStrictEqual} from 'node:util'

export function changes(a,b,key=''){
  if(isDeepStrictEqual(a,b))return []
  if(a===null||b===null||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return [key]
  const fields=new Set([...Object.keys(a),...Object.keys(b)])
  return [...fields].sort().flatMap(field=>{
    const path=key?key+'.'+field:field
    if(!Object.hasOwn(a,field)||!Object.hasOwn(b,field))return [path]
    return changes(a[field],b[field],path)
  })
}

export function difference(a,b,step=1,offset=0){
  const common=Math.min(a.length,b.length)
  let different=0,first=null
  for(let i=0;i<common;i++){
    if(a[i]===b[i])continue
    first??=i*step+offset
    different++
  }
  return {common,different,first,onlyBase:a.length-common,onlyOther:b.length-common}
}

export function states(reader){
  return reader.states.join('').match(/.{16}/g)
}

export function compare(a,b){
  const A=a.record, B=b.record, X=a.readers[0], Y=b.readers[0]
  const {sha256:x,bytes:xb,...xh}=A.header
  const {sha256:y,bytes:yb,...yh}=B.header
  const xs=states(X),ys=states(Y)
  const endX=(X.native.endBeat??A.advances)+1,endY=(Y.native.endBeat??B.advances)+1
  return {
    sameRecording:A.bytes===B.bytes&&A.sha256===B.sha256,
    sameRawHeader:x===y&&xb===yb,decodedChanges:changes(xh,yh),
    sameCommands:A.commandsSha256===B.commandsSha256,
    sameReportTiming:isDeepStrictEqual(A.reports.map(r=>r[1]),B.reports.map(r=>r[1])),
    reports:difference(A.reports.map(r=>r[3]),B.reports.map(r=>r[3]),50),
    checks:difference(X.checks,Y.checks,50),
    states:difference(xs.slice(0,endX),ys.slice(0,endY)),
    shutdown:difference(xs.slice(endX),ys.slice(endY),1,endX),
    sameRegistry:X.registry.sha256===Y.registry.sha256,
    samePackets:X.view.packetsSha256===Y.view.packetsSha256,
    sameViewFile:X.view.fileSha256===Y.view.fileSha256,
    sameAccessOrder:X.access.ordered===Y.access.ordered,
    sameAccessCounts:X.access.sorted===Y.access.sorted
  }
}
