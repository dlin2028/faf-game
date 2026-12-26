import {fail, scrKeys} from '../replay/binary.mjs'

function check(condition,code,offset) {
  if(!condition)fail(code,offset,'unsupported command observation')
}

function localUnit(id,army,offset) {
  // Packed unit family and origin. This says nothing about current ownership.
  check(Number.isSafeInteger(id) && id>=0 && id<0x10000000 && id>>>20===army,'AUTHORITY',offset)
  return id
}

function readMove(body,army) {
  check(body.u32()===1,'COUNT',body.pos-4)
  const unit=localUnit(body.i32(),army,body.pos-4)
  check((body.i32()>>>24)===0,'AUTHORITY',body.pos-4)
  body.i32()
  check(body.u8()===2,'TYPE',body.pos-1)
  body.i32()
  check(body.u8()===2,'TARGET',body.pos-1)
  for(let n=0;n<3;n++)body.float()
  check(body.u8()===0,'TARGET',body.pos-1)
  if(body.i32()!==-1){
    for(let n=0;n<5;n++)body.float()
  }
  const blueprint=body.pos
  check(!body.z(),'UNSUPPORTED',blueprint)
  check(body.i32()===0,'COUNT',body.pos-4)
  body.i32()
  body.i32()
  check(body.scr()===null,'UNSUPPORTED',body.pos-1)
  body.flag()
  return unit
}

function readRequest(body,army,offset) {
  check(body.z()==='ToggleSelfDestruct','UNSUPPORTED',offset)
  const args=body.scr()
  check(args?.owner===army+1 && Object.keys(args).length===2,'UNSUPPORTED',offset)
  const units=args.units
  check(units && typeof units==='object','UNSUPPORTED',offset)
  const keys=scrKeys(units)
  check(keys.length===1 && keys[0]===1 && typeof units[1]==='string' &&
    /^(0|[1-9][0-9]{0,8})$/.test(units[1]),'UNSUPPORTED',offset)
  check(body.u32()===0,'UNSUPPORTED',offset)
  return localUnit(Number(units[1]),army,offset)
}

function readCheck(body,checks,priorAdvances,offset) {
  body.take(16)
  const beat=body.i32()
  const previous=checks.at(-1)
  check(beat>=0,'BEAT',body.pos-4)
  check(beat<=priorAdvances,'CHECK_TIMING',offset)
  check(beat%50===0,'CHECK_GRID',offset)
  check(beat!==previous?.beat,'DUPLICATE',offset)
  check(!previous || beat>previous.beat,'CHECK_ORDER',offset)
  checks.push({beat,priorAdvances,offset})
}

export function readStream(r,army) {
  const checks=[],commands=[]
  let source='none',beats=0,records=0,advances=0,informationPairs=0,resumes=0
  let lastOffset,ending,move,request
  while(r.pos<r.end){
    r.reserve(1)
    const offset=r.pos
    const opcode=r.u8()
    const size=r.u16()
    check(size>=3,'SIZE',offset+1)
    const body=r.view(size-3)
    if(opcode>=2 && opcode<=22)check(source==='active','SOURCE',offset)
    switch(opcode){
      case 0: {
        const delta=body.i32()
        check(delta>0 && delta+beats<=2147483647,'ADVANCE',offset+3)
        beats+=delta
        advances++
        break
      }
      case 1: {
        const selected=body.u8()
        check(selected===255 || selected===0 && source!=='terminated','SOURCE',offset+3)
        if(source!=='terminated')source=selected===0?'active':'none'
        break
      }
      case 2: source='terminated'; break
      case 3: readCheck(body,checks,beats,offset); break
      case 5: resumes++; break
      case 11:
        body.i32()
        body.z()
        body.z()
        informationPairs++
        break
      case 12:
        check(move===undefined,'DUPLICATE',offset)
        move=readMove(body,army)
        commands.push({kind:'move',priorAdvances:beats,offset})
        break
      case 22:
        check(request===undefined,'DUPLICATE',offset)
        request=readRequest(body,army,offset)
        commands.push({kind:'self-destruct-request',priorAdvances:beats,offset})
        break
      case 23: break
      default: fail(opcode<=23?'UNSUPPORTED':'OPCODE',offset,'unknown or unsupported record')
    }
    body.finish()
    if(opcode===23)r.finish()
    records++
    lastOffset=offset
    ending=opcode===23?'end-game':opcode===0?'advance-eof':null
  }
  check(ending,'INCOMPLETE',r.end)
  const sameSelection=commands.length===2?move===request:null
  const missingInteriorChecks=checks.length?(checks.at(-1).beat-checks[0].beat)/50+1-checks.length:0
  const outsideComparisonWindow=checks.filter(({beat,priorAdvances:n})=>beat<n-128||beat>=n).length
  return {records,advances,beats,ending,lastOffset,informationPairs,resumes,
    checks,missingInteriorChecks,outsideComparisonWindow,commands,sameSelection}
}
