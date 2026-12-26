import assert from 'node:assert/strict'
import test from 'node:test'
import {readReplay} from '../tools/replay.mjs'
import {inspectFile, inspectVanilla} from '../tools/vanilla-inspect.mjs'
import {concat,z,int,float,frame,blob,callback} from './helpers/encode.mjs'

const version='Supreme Commander v1.60.   6'
const stem='/maps/fixture/fixture'
const map=stem+'.scmap'
const source='Synthetic_private_label'
const unit=(1<<20)+5
const selection=(value=String(unit),index=1)=>new Map([[index,value]])
function request({owner=2,units=selection(),external=[],extra={}}={}){
  return callback('ToggleSelfDestruct',{owner,units,...extra},external)
}
const records={
  select:frame(1,Buffer.of(0)),
  advance:frame(0,int(1)),
  check:beat=>frame(3,Buffer.alloc(16,170),int(beat)),
  self:request(),
  end:frame(23)
}
function move({entity=unit,kind=2,target=2,x=5,queue=1,blueprint='',command=1,direction}={}){
  const pose=direction===undefined?int(-1):concat(int(0),float(direction),float(0),float(0),float(0),float(0))
  return frame(12,int(1),int(entity),int(command),int(0),Buffer.of(kind),int(0),
    Buffer.of(target),float(x),float(2),float(3),Buffer.of(0),pose,z(blueprint),
    int(0),int(0),int(0),Buffer.of(2,queue))
}
function header({signature=version,banner='Replay v1.9',separator='\r\n\x1a',mods=blob({}),terrain=map,scenarioFile=stem+'_scenario.lua',
  sources=1,cheats=0,armies=4,first=false,second=true,owner=0,spot=1,other='B',
  controlAi=false,civilian=true,extra='F',ai='Synthetic_AI',directory=1,timeout='-1',
  script=stem+'_script.lua',save=stem+'_save.lua',setting='false'}={}){
  const labels=new Map([[directory,'A'],[2,'B'],[3,'C'],[4,'D']])
  const standard={teams:new Map([[1,{armies:labels}]]),customprops:{ExtraArmies:'E F'}}
  const Options={ScenarioFile:scenarioFile,CheatsEnabled:setting,Timeouts:timeout}
  const scenario={map,script,save,Options,Configurations:{standard}}
  const seat={Human:false,StartSpot:1,PlayerName:'Synthetic_cpu_label',Civilian:false,AIPersonality:''}
  return concat(z(signature),z('\r\n'),z(banner+'\r\n'+terrain),z(separator),mods,blob(scenario),
    Buffer.of(sources),z(source),int(-1),Buffer.of(cheats,armies),
    blob({...seat,Human:first,ArmyName:'A',AIPersonality:ai}),controlAi?Buffer.of(0,255):Buffer.of(255),
    blob({...seat,Human:second,ArmyName:other,PlayerName:source,StartSpot:spot}),Buffer.of(owner,255),
    blob({...seat,Civilian:civilian,ArmyName:'E'}),Buffer.of(255),
    blob({...seat,Civilian:true,ArmyName:extra}),Buffer.of(255),int(-77))
}
const {select,advance,check,self,end}=records
const beginning=header()
const issued=move()
const recording=concat(beginning,select,check(0),advance,issued,advance,self,advance)
function inspect(bytes) {
  const original=Buffer.from(bytes)
  const result=inspectVanilla(bytes)
  assert.deepEqual(bytes,original)
  assert.equal(result.playbackAuthorized,false)
  assert.doesNotMatch(JSON.stringify(result),/Synthetic|fixture|\.scmap|\.lua|aaaaaaaa|owner|noDelay|commandId|-77|1048581|ToggleSelfDestruct/i)
  return result
}
test('inspect an intact file while ordinary admission continues to reject the producer',()=>{
  assert.throws(()=>readReplay(recording),{code:'SIGNATURE',offset:21})
  const data=inspect(recording)
  assert.equal(data.stopped,undefined)
  assert.deepEqual(data.rejection,{code:'SIGNATURE',offset:21})
  assert.equal(data.header.commandOffset,beginning.length)
  assert.equal(data.header.humans,1)
  assert.equal(data.header.computers,1)
  assert.equal(data.header.civilians,2)
  assert.equal(data.header.controlledArmies,1)
  assert.equal(data.header.distinctParticipantStarts,false)
  assert.equal(data.stream.records,7)
  assert.equal(data.stream.advances,3)
  assert.equal(data.stream.beats,3)
  assert.equal(data.stream.ending,'advance-eof')
  assert.deepEqual(data.stream.checks,[{beat:0,priorAdvances:0,offset:beginning.length+select.length}])
  assert.deepEqual(data.stream.commands,[
    {kind:'move',priorAdvances:1,offset:beginning.length+select.length+check(0).length+advance.length},
    {kind:'self-destruct-request',priorAdvances:2,offset:recording.length-self.length-advance.length}
  ])
  assert.equal(data.stream.sameSelection,true)
  assert.deepEqual(data.skirmishCommandRejection,{code:'UNSUPPORTED',offset:recording.length-self.length-advance.length})
  assert.equal(inspect(concat(recording,end)).stream.ending,'end-game')
  assert.throws(()=>readReplay(recording),{code:'SIGNATURE',offset:21})
})

test('classify a case difference in the scenario filename without resolving the path',()=>{
  const inspectPath=scenarioFile=>inspect(concat(header({scenarioFile}),select,advance,end))
  assert.equal(inspectPath().header.scenarioFilename,'exact')
  assert.equal(inspectPath(stem.toUpperCase()+'_scenario.lua').header.scenarioFilename,'ascii-case-only')
  for(const path of [stem+'_script.lua',stem+'/../fixture_scenario.lua',stem+'_ſcenario.lua','']){
    assert.equal(inspectPath(path).stopped.code,'SCENARIO')
  }
})

test('report selected-unit disagreement, check lag and gaps without inventing a result',()=>{
  const result=inspect(concat(beginning,select,check(0),move({entity:unit+9}),frame(0,int(101)),check(100),self,end))
  assert.equal(result.stream.advances,1)
  assert.equal(result.stream.beats,101)
  assert.equal(result.stream.missingInteriorChecks,1)
  assert.equal(result.stream.sameSelection,false)
  assert.equal(result.stream.checks.at(-1).beat,100)
  assert.equal(result.stream.checks.at(-1).priorAdvances,101)
})

test('distinguish a documented older separator and a separate timeout value',()=>{
  const data=inspect(concat(header({separator:'\r\n',timeout:'1'}),select,advance,end))
  assert.equal(data.header.separatorBytes,3)
  assert.equal(data.header.sameTimeout,false)
  assert.equal(inspect(recording).header.sameTimeout,true)
})

test('reject invalid arguments and a non-recording without echoing input',()=>{
  for(const args of [[],['--'+source],[source,source],['https://'+source],[import.meta.filename]]){
    assert.deepEqual(inspectFile(args),{playbackAuthorized:false,stopped:{stage:'input',code:'INPUT'}})
  }
})

test('count the lower comparison bound, older reports and same-beat reports separately',()=>{
  const at=n=>inspect(concat(beginning,select,frame(0,int(n)),check(0),end)).stream.outsideComparisonWindow
  assert.equal(at(128),0)
  assert.equal(at(129),1)
  assert.equal(inspect(recording).stream.outsideComparisonWindow,1)
})

test('track resume, information and oriented moves without exposing text',()=>{
  const info=frame(11,int(unit),z(source),z(source))
  const d=inspect(concat(beginning,select,check(0),frame(5),info,move({direction:1}),advance,self,end))
  assert.equal(d.stream.sameSelection,true)
  assert.equal(d.stream.informationPairs,1)
  assert.equal(d.stream.resumes,1)
  assert.equal(d.stream.outsideComparisonWindow,1)
})

test('stop at the earliest unsupported callback before reading an invalid later frame',()=>{
  const d=inspect(concat(beginning,select,request({owner:1}),frame(250)))
  assert.deepEqual(d.stopped,{stage:'commands',code:'UNSUPPORTED',offset:beginning.length+select.length})
})

for(const [label,change] of [
  ['wrong producer',{signature:'Supreme Commander v1.50.3840'}],
  ['unobserved revision',{signature:'Supreme Commander v1.60.0006'}],
  ['unknown format',{banner:'Replay v2.0'}],
  ['wrong separator',{separator:'\n'}],
  ['different terrain',{terrain:stem+'-other.scmap'}],
  ['different script',{script:'Synthetic_private_label'}],
  ['different save',{save:''}],
  ['incorrect timeout type',{timeout:true}],
  ['out-of-range timeout',{timeout:'2147483648'}],
  ['cheat option conflict',{setting:'true'}],
  ['text start key',{directory:'1'}],
  ['negative length',{mods:int(-1)}],
  ['invalid SCR tag',{mods:concat(int(1),Buffer.of(88))}],
  ['nonempty mods',{mods:blob({unexpected:true})}],
  ['absent source',{sources:0}],
  ['extra source',{sources:2}],
  ['cheats enabled',{cheats:1}],
  ['unexpected army count',{armies:3}],
  ['absent human',{second:false}],
  ['two humans',{first:true}],
  ['foreign owner',{owner:1}],
  ['repeated army',{other:'A'}],
  ['unexpected start',{spot:8}],
  ['unlisted army',{other:'Z'}],
  ['unexpected controller',{controlAi:true}],
  ['missing civilian flag',{civilian:false}],
  ['missing AI',{ai:''}],
  ['wrong civilian label',{extra:'E'}]
])test('stop on '+label,()=>{
  const d=inspect(concat(header(change),select,advance,end))
  assert.ok(d.stopped)
  assert.equal(d.header,undefined)
  assert.equal(d.stream,undefined)
})

for(const [label,bytes,reason] of [
  ['missing active source',self,'SOURCE'],
  ['foreign source',frame(1,Buffer.of(1)),'SOURCE'],
  ['terminated source',concat(select,frame(2),select),'SOURCE'],
  ['terminated then unclaimed source',concat(select,frame(2),frame(1,Buffer.of(255)),select),'SOURCE'],
  ['deselected source',concat(select,frame(1,Buffer.of(255)),self),'SOURCE'],
  ['extra bytes in empty record',concat(select,frame(5,Buffer.of(0))),'TRAILING'],
  ['extra bytes in EndGame',frame(23,Buffer.of(0)),'TRAILING'],
  ['short frame',Buffer.of(0,2,0),'SIZE'],
  ['truncated body',advance.subarray(0,-1),'TRUNCATED'],
  ['unknown opcode',frame(250),'OPCODE'],
  ['negative beat',concat(select,check(-1)),'BEAT'],
  ['future check',concat(select,check(50)),'CHECK_TIMING'],
  ['off-grid check',concat(select,advance,check(1)),'CHECK_GRID'],
  ['duplicate check',concat(select,check(0),check(0)),'DUPLICATE'],
  ['backward check',concat(select,frame(0,int(51)),check(50),check(0)),'CHECK_ORDER'],
  ['zero delta',frame(0,int(0)),'ADVANCE'],
  ['overflow',concat(frame(0,int(2147483647)),advance),'ADVANCE'],
  ['invalid target',concat(select,move({target:3})),'TARGET'],
  ['unknown order type',concat(select,move({kind:99})),'TYPE'],
  ['foreign order origin',concat(select,move({command:1<<24})),'AUTHORITY'],
  ['wrong unit family',concat(select,move({entity:unit+(1<<28)})),'AUTHORITY'],
  ['foreign unit origin',concat(select,move({entity:0})),'AUTHORITY'],
  ['unexpected blueprint',concat(select,move({blueprint:source})),'UNSUPPORTED'],
  ['invalid orientation',concat(select,move({direction:NaN})),'NUMBER'],
  ['extra move',concat(select,issued,issued),'DUPLICATE'],
  ['extra request',concat(select,self,self),'DUPLICATE'],
  ['nonfinite coordinate',concat(select,move({x:Infinity})),'NUMBER'],
  ['invalid queue flag',concat(select,move({queue:2})),'FLAG'],
  ['unrecognized callback',concat(select,callback('Synthetic_private_label',{})),'UNSUPPORTED'],
  ['different callback shape',concat(select,callback('ToggleSelfDestruct',{owner:1,noDelay:false},[0])),'UNSUPPORTED'],
  ['incorrect owner',concat(select,request({owner:1})),'UNSUPPORTED'],
  ['string owner',concat(select,request({owner:'2'})),'UNSUPPORTED'],
  ['nonempty external selection',concat(select,request({external:[unit]})),'UNSUPPORTED'],
  ['noncanonical selection',concat(select,request({units:selection('0'+unit)})),'UNSUPPORTED'],
  ['foreign callback selection',concat(select,request({units:selection('0')})),'AUTHORITY'],
  ['numeric callback selection',concat(select,request({units:selection(unit)})),'UNSUPPORTED'],
  ['string index',concat(select,request({units:selection(String(unit),'1')})),'UNSUPPORTED'],
  ['extra argument',concat(select,request({extra:{other:true}})),'UNSUPPORTED'],
  ['extra selection',concat(select,request({units:new Map([[1,String(unit)],[2,String(unit+1)]])})),'UNSUPPORTED'],
  ['forbidden script',concat(select,frame(21,z(source),Buffer.of(2))),'UNSUPPORTED'],
  ['after EndGame',concat(end,advance),'TRAILING']
])test('stop before crediting commands with '+label,()=>{
  const result=inspect(concat(beginning,bytes,end))
  assert.equal(result.header.commandOffset,beginning.length)
  assert.equal(result.stopped.code,reason)
  assert.equal(result.stopped.stage,'commands')
  assert.equal(result.stream,undefined)
})

test('every header prefix and incomplete command body fails with a bounded offset',()=>{
  for(let n=0;n<beginning.length;n++){
    const d=inspect(beginning.subarray(0,n))
    assert.ok(d.stopped && d.stopped.offset<=n)
  }
  for(let n=1;n<issued.length;n++){
    assert.equal(inspect(concat(beginning,select,issued.subarray(0,n))).stopped.code,'TRUNCATED')
  }
  for(let n=1;n<self.length;n++){
    assert.equal(inspect(concat(beginning,select,issued,self.subarray(0,n))).stopped.code,'TRUNCATED')
  }
  assert.equal(inspect(concat(beginning,select,self)).stopped.code,'INCOMPLETE')
})
