import assert from 'node:assert/strict'
import { lstatSync,readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pinned,recording } from './invoke.mjs'

const offsets=[2029,2429,2802,3175,3548,3921,4434,4807,5180,5553,5926,6299]
const reports=offsets.map((offset,i)=>({beat:50*i,priorAdvances:50*i,offset}))

export function profile(receipt) {
  assert.deepEqual(receipt,{
    playbackAuthorized:false,version:'v1.60.   6',rejection:{code:'SIGNATURE',offset:21},
    header:{format:'1.9',separatorBytes:4,scenarioFilename:'ascii-case-only',commandOffset:2025,
      humans:1,computers:1,civilians:2,sources:1,controlledArmies:1,distinctParticipantStarts:false,sameTimeout:false},
    skirmishCommandRejection:{code:'UNSUPPORTED',offset:4329},
    stream:{records:600,advances:583,beats:583,ending:'advance-eof',lastOffset:6546,informationPairs:1,
      resumes:1,checks:reports,missingInteriorChecks:0,outsideComparisonWindow:12,commands:[
        {kind:'move',priorAdvances:255,offset:3979},
        {kind:'self-destruct-request',priorAdvances:294,offset:4329}
      ],sameSelection:true},
    bytes:6553,sha256:recording
  },'unexpected observation')
}

export function inWindow(beat,counter) {
  return beat>=counter-128&&beat<counter
}

export function timing() {
  const outside=lead=>reports.filter(({beat,priorAdvances})=>!inWindow(beat,priorAdvances+lead)).length
  return {reports:reports.length,outsideAtAdvance:outside(0),outsideAtNext:outside(1),
    beforeFirstAdvance:reports.filter(r=>!r.priorAdvances).length}
}

function parse(text,width) {
  assert.equal(typeof text,'string')
  if(text==='') return new Map()
  const lines=text.replaceAll('\r\n','\n').split('\n')
  assert(lines.pop()==='','truncated output')
  const result=new Map()
  let previous=-1
  for(const line of lines) {
    const parts=/^(0|[1-9][0-9]{0,2}) ([0-9a-f]+)$/.exec(line)
    assert(parts&&parts[2].length===width,'invalid sample')
    const beat=Number(parts[1])
    assert(beat>previous&&beat<586,'duplicate, reordered or out of range sample')
    if(width===32) assert(!/^0+$/.test(parts[2]),'zero sample')
    result.set(beat,parts[2])
    previous=beat
  }
  return result
}

export function compare(stored,checkText,stateText) {
  assert(stored.length===reports.length,'report count')
  for(const [i,r] of stored.entries()){
    assert(r.beat===reports[i].beat&&r.offset===reports[i].offset,'unexpected stored report')
    assert(typeof r.digest==='string'&&/^[0-9a-f]{32}$/.test(r.digest),'stored report length')
  }
  const checks=parse(checkText,32),states=parse(stateText,16)
  const equal=[],different=[],missing=[]
  for(const {beat,digest} of stored) {
    if(!checks.has(beat)) missing.push(beat)
    else if(checks.get(beat)!==digest) different.push(beat)
    else equal.push(beat)
  }
  const extra=[...checks.keys()].filter(beat=>!stored.some(r=>r.beat===beat))
  const absentStates=Array.from({length:586},(_,i)=>i).filter(i=>!states.has(i))
  const withoutState=[...checks.keys()].filter(beat=>!states.has(beat))
  return {
    stored:stored.length,computed:checks.size,equal:equal.length,
    different,missing,extra,withoutState,firstDifference:different[0]??null,
    startup:missing.includes(0)?'missing':different.includes(0)?'different':'equal',
    observedStates:states.size,lastState:[...states.keys()].at(-1)??null,
    absentStates:absentStates.length,firstAbsentState:absentStates[0]??null,
    exactCheckCoverage:!missing.length&&!extra.length,
    allChecksEqual:equal.length===stored.length&&!extra.length,
    expectedStateSpan:!absentStates.length
  }
}

function output(dir,name) {
  const path=join(dir,name)
  const stat=lstatSync(path,{throwIfNoEntry:false})
  if(!stat)return null
  assert(stat.isFile()&&stat.nlink===1&&stat.size<=65536,'unexpected output')
  return readFileSync(path,'utf8')
}

// Only for the operator, after independently validating mounted data and the launch receipt.
export function screen(project,dir) {
  const receipt=JSON.parse(readFileSync(join(project,'spec/reference/fixtures/L08/observation.json'),'utf8'))
  profile(receipt)
  const bytes=pinned(join(dir,'input.scfareplay'),recording,6553)
  const stored=reports.map(({offset,beat})=>{
    assert(bytes[offset]===3&&bytes.readUInt16LE(offset+1)===23,'report header')
    assert(bytes.readInt32LE(offset+19)===beat,'report beat')
    return {beat,offset,digest:bytes.subarray(offset+3,offset+19).toString('hex')}
  })
  const checks=output(dir,'checks.txt'),states=output(dir,'states.txt')
  return {checkFile:checks!==null,stateFile:states!==null,...compare(stored,checks??'',states??'')}
}
