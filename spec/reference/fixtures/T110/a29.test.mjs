import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { records } from '../../audit.mjs'

const read = file => readFileSync(new URL(file,import.meta.url),'utf8')
const table = name => records(read(name+'.tsv'),name)
const a29 = name => table('a29-'+name)
const digest = rows => hash('sha256',rows.map(row=>row.join('\t')+'\n').join(''))
const values = (row,names) => names.split(' ').map(name=>row[name])
const numbers = (row,names) => values(row,names).map(Number)
const roles = ['sim-33','sim-34'].flatMap(edition=>['ordinary','observer'].map(role=>[edition,role]))
const older = name => table('../T100/'+name)
const t86 = name => table('../T86/'+name).filter(r=>r.case==='A29')
const targets = older('requests')
const slots = table('../T104/results')
const expected = older('readers').find(r=>r.role==='reader')

test('A29 uses the fixed match, recording, tool pair, sidecar and two installations',()=>{
  const items = new Map(a29('inputs').map(r=>[r.item,r]))
  const [game] = t86('fresh')
  assert.equal(items.size,26)
  assert.equal(items.get('recording').sha256,game.replay_sha256)
  assert.equal(items.get('match').sha256,game.match_sha256)
  assert.deepEqual(['recording','commands','match'].map(k=>+items.get(k).bytes),[372418,368831,3248])
  const readers = table('../T85/lookup-tools')
  for(const [name,role] of [['ordinary','ordinary'],['observer','observed']]){
    assert.equal(items.get(name).sha256,readers.find(r=>r.role===role).binary_sha256)
  }
  const sidecar = JSON.parse(read('../../../reproduction/pins.json')).tools.find(r=>r.name==='scfa-lua.nx2')
  assert.equal(items.get('sidecar').sha256,sidecar.sha256)
  assert.equal(items.get('sim-33').sha256,JSON.parse(read('../../../paint/d11/edition.json')).manifest_sha256)
  assert.equal(items.get('sim-34').sha256,'b21f2fe8c12d53546b6a5a8f216618597ef0c1bba0d741a352b502eae5cbb78a')
  for(const r of items.values())assert.match(r.sha256,/^[a-f\d]{64}$/)
})

function checkReaders(runs,streams){
  for(const rows of [runs,streams])assert.deepEqual(rows.map(r=>[r.edition,r.role]),roles)
  for(const r of runs){
    assert.deepEqual(numbers(r,'exit end last_state states checks registrations stored matching different later desyncs mismatches'),
      r.edition==='sim-33' ? [0,49427,49429,49430,989,5334,989,989,0,0,0,0] : [1,36031,36033,36034,721,5334,989,431,290,268,290,290])
    assert.equal(r.crash,'False')
    assert(+r.elapsed_ms>0)
  }
  for(const row of streams){
    const parent = row.edition==='sim-33'
    const current = {
      live_sha256:'5131a76023f65c162d8ccd7f1b8b2796d5c4e5d1d3739e07d7f9d58241f7734b',
      tail_sha256:'23e156a69894ec7645cbd5f5f2f83ba9b72850861dc9bff38cbc8b00d17184ba',
      states_sha256:'b00fa311d5c4bb4ec3c3fe9f55d38d236a138fbea8a73ba70332d806fba30e0c',
      checks_sha256:'b63553ee1bb40bad29e9ceb8ee90c329310c66bd02e76b82b71080b7ed933bfc',
      registry_sha256:expected.registry_sha256
    }
    for(const key of Object.keys(current))assert.equal(row[key],(parent?expected:current)[key],key)
    assert.deepEqual(numbers(row,'state_bytes checks_bytes registry_bytes'),parent?[1175210,39337,233415]:[853706,28617,233415])
    assert.equal(row.delivered_sha256,'1c13686e9896d3d46a267c7094c2e3b4d2f3adc2f97235371275e999bc754582')
    assert.equal(row.comparisons_sha256,parent?'70123f29cfee4e67084105f1ae9f17f2002b2839f7ce6e6497dd674487843af4':
      '58b95f135c38745bb66cdd4a1d95620a060b6abf6a51802f6c69ff5675fa6f34')
  }
}

test('all four runs retain both tail rows and compare every scheduled and delivered check',()=>{
  const runs = a29('runs'), streams = a29('streams')
  checkReaders(runs,streams)
  assert.throws(()=>checkReaders(runs.slice(0,-1),streams))
  streams[2].states_sha256=streams[2].live_sha256
  assert.throws(()=>checkReaders(runs,streams),/states_sha256/)
})

test('the first state, check, reported mismatch and unpaired suffix stay distinct',()=>{
  const differences = a29('differences')
  const find = key=>differences.find(r=>r.stream===key)
  const stats = 'common different first last parent_only candidate_only first_only'
  assert.deepEqual(numbers(find('live'),stats),[36032,14514,21518,36031,13396,0,36032])
  assert.deepEqual(numbers(find('all'),stats),[36034,14516,21518,36033,13396,0,36034])
  assert.deepEqual(numbers(find('checks'),stats),[721,290,21550,36000,268,0,36050])
  assert.deepEqual(values(find('live'),'parent_value candidate_value'),['bb7e4e1717f8011b','17e633b071459736'])
  assert.deepEqual(values(find('checks'),'parent_value candidate_value'),
    ['091f93539a393df9c0ec82f66fda80f9','d55747fbf76ab20ce1295fb7854b8420'])
  const reports = older('reports')
  const changed = reports.filter(r=>+r.beat>=21550 && +r.beat<=36000)
  assert.equal(changed.length,290)
  const flags = changed.map(r=>[+r.prior_advances+1,1])
  const [,candidate] = a29('outcomes')
  assert.deepEqual(numbers(candidate,'desyncs first_flag last_flag'),[290,21552,36006])
  assert.equal(digest(flags),candidate.flags_sha256)
  const native = a29('reports')
  assert.deepEqual(native.map(r=>[r.edition,r.role]),roles)
  for(const r of native){
    const summary = numbers(r,'stored eligible last_compared native_warnings native_stdout')
    assert.deepEqual(summary,r.edition==='sim-33'?[989,989,49400,0,0]:[989,721,36000,290,290])
  }
})

test('the strict Sync check fails on the candidate, with all eight results separately decoded',()=>{
  const [receipt] = t86('outcome')
  const rows = a29('outcomes')
  const [parent,candidate] = rows
  assert.deepEqual(rows.map(r=>[r.edition,r.strict]),[['sim-33','true'],['sim-34','false']])
  assert.deepEqual(numbers(parent,'frames end armies'),[49430,49427,8])
  assert.deepEqual(numbers(candidate,'frames end armies'),[36034,36031,8])
  assert.equal(parent.payload_bytes,receipt.sync_bytes)
  assert.equal(parent.sync_sha256,receipt.dump_sha256)
  assert.equal(parent.lanes_sha256,receipt.lanes_sha256)
  const armies = t86('armies')
  for(const row of rows){
    const current = a29('armies').filter(r=>r.edition===row.edition)
    assert.equal(current.length,8)
    assert.equal(row.results_sha256,digest(current.map(r=>[r.army,r.result,r.beat])))
    for(const [i,r] of current.entries()){
      const old=armies[i]
      assert.deepEqual([r.army,r.team],[old.army,old.team])
      if(row===parent)assert.deepEqual([r.result,r.beat],[old.result,old.beat])
      else {
        assert.equal(r.result,r.team==='2'?'victory 10':'defeat -10')
        assert.equal(+r.beat,[36001,25777,36001,35949,36001,29345,36001,27349][i])
      }
    }
  }
})

test('startup is separate from the complete category order',()=>{
  const rows = a29('warnings')
  const base = older('notices').find(r=>r.role==='reader')
  assert.deepEqual(rows.map(r=>[r.edition,r.role]),roles)
  for(const r of rows){
    const categories = numbers(r,'preferences missingMesh selector checksum aiFault locationLookup discardedObject otherFault otherWarning')
    assert.equal(+r.total,+r.startup+Number(r.normalized))
    assert.equal(categories.reduce((a,b)=>a+b,0),+r.normalized)
    if(r.edition==='sim-33'){
      assert.deepEqual(numbers(r,'total startup normalized selector checksum'),[313,1,312,9,0])
      assert.equal(r.nonselector_sha256,'74555e635e0df0818b9e9df3fb30873fd0c7caa0b2c39f33d4dcd788ca68cb54')
      assert.equal(r.order_sha256,base.category_order_sha256)
      assert.equal(r.selector_positions_sha256,digest([65,66,174,175,221,253,254,257,258].map(i=>[i])))
    }else {
      assert.deepEqual(numbers(r,'total startup normalized selector checksum'),[730,1,729,4,290])
      assert.equal(r.order_sha256,'af09f6715e260c1577067526cd42b97b4626034f6f8c54b998d8851f639ef551')
      assert.equal(r.selector_positions_sha256,digest([140,307,397,398].map(i=>[i])))
    }
  }
})

function checkEvents(rows,groupsByFamily=a29('calls')){
  const expectedOrder = older('error-order').map(r=>r.group)
  for(const edition of ['sim-33','sim-34']){
    const events = rows.filter(r=>r.edition===edition)
    const groups = events.map(r=>r.group)
    if(edition==='sim-33')assert.deepEqual(groups,expectedOrder,'occurrence order')
    else assert.deepEqual(groups,[...Array(128).fill('1'),...Array(68).fill('2')],'occurrence order')
    for(const [i,e] of events.entries()){
      const q = targets[+e.group-1]
      const slot = slots.find(s=>s.unit===q.unit && s.selector===q.selector)
      assert.equal(+e.ordinal,i+1)
      const key = 'unit api arg rule kind selector'
      const group=groupsByFamily.find(r=>r.edition===edition && r.family==='target' && r.group===e.group)
      assert.deepEqual([group.model,...values(group,key)],[q.model.split('/').at(-1),...values(q,key)],'caller key')
      assert(+e.query>+(events[i-1]?.query??0))
      if(edition==='sim-33'){
        assert.deepEqual([e.index,e.status,e.query],['-','error',older('positions')[i].query])
      }else assert.deepEqual([e.index,e.status],[slot.reference_index,'hit'],'slot')
    }
  }
}

test('the earlier errors map to the correct caller, occurrence and T104 slot',()=>{
  const events = a29('targets')
  checkEvents(events)
  assert.throws(()=>checkEvents(events.slice(1)),/occurrence order/)
  for(const [key,value] of [['unit','ura0104'],['api','cfunc_CreateLightParticleL'],['arg','1'],['index','45'],['selector','CannonBarrel_l']]){
    const copy = structuredClone(events), groups=a29('calls')
    const changed=key==='index'?copy:groups
    changed.find(e=>e.edition==='sim-34')[key]=value
    assert.throws(()=>checkEvents(copy,groups),key==='index'?/slot/:/caller key/)
  }
})

test('reads alone do not fill in missing controls or count other methods',()=>{
  const access = a29('access')
  assert.deepEqual(access.map(r=>[r.edition,r.role]),roles)
  for(const r of access){
    assert.equal(numbers(r,'read map open stat list listed').reduce((a,b)=>a+b,0),+r.operations)
    const rows = a29('reads').filter(t=>t.edition===r.edition && t.role===r.role)
    assert.equal(rows.length,6)
    assert(rows.every(t=>+t.reads>0))
    for(const target of targets)assert(rows.some(t=>t.unit===target.unit))
  }
  for(const edition of ['sim-33','sim-34']){
    const groups = a29('calls').filter(r=>r.edition===edition)
    assert.equal(groups.length,12)
    const other = a29('other').filter(r=>r.edition===edition)
    for(const row of groups){
      const alt = other.filter(q=>q.family===row.family && q.group===row.group && q.difference==='method')
      assert.equal(alt.reduce((a,b)=>a+Number(b.calls),0),+row.other_methods)
      if(row.family==='control'){
        const control = older('checks')[+row.group-1]
        const key='unit selector expected'
        assert.deepEqual(values(row,key),values(control,key))
        const prior=table('../T79/requests')[+row.group-1]
        assert.deepEqual(values(row,'api arg rule kind'),values(prior,'api arg rule kind'))
        assert.equal(row.model,prior.model.split('/').at(-1))
        if(edition==='sim-33')assert.deepEqual(values(row,'calls hits errors'),values(control,'calls hits errors'))
        assert.deepEqual([row.hits,row.errors],[row.calls,'0'])
        if(edition==='sim-34')assert.equal(+row.calls,[351,68,0,0,5][+row.group-1])
      }else{
        const events = a29('targets').filter(e=>e.edition===edition && e.group===row.group)
        assert.equal(row.positions_sha256,digest(events.map(e=>[e.query])))
        const g=targets[+row.group-1]
        const slot=slots.find(s=>s.unit===g.unit && s.selector===g.selector)
        assert.deepEqual([row.unit,row.selector,row.expected],[g.unit,g.selector,slot.reference_index])
        if(edition==='sim-34'){
          assert.equal(+row.other_methods,[64,34,0,0,0,0,0][+row.group-1])
          for(const e of alt)assert.deepEqual([e.api,e.index,e.status],['cfunc_UnitWeaponCreateProjectileL',row.expected,'hit'])
        }
        assert.deepEqual(numbers(row,'calls hits errors'),[events.length,events.filter(e=>e.status==='hit').length,events.filter(e=>e.status==='error').length])
      }
    }
  }
})

function checkStatuses(rows){
  assert.deepEqual(rows.map(r=>numbers(r,'rows miss error selected models no_model methods')),[
    [8826354,3051,9,4655,262,171830,34],[9612247,3206,4,1369,268,158649,34]
  ],'status coverage')
  const models=a29('model-changes')
  assert.equal(models.filter(r=>r.sim_33==='0').length,7)
  assert.equal(models.filter(r=>r.sim_34==='0').length,1)
  assert(!models.some(r=>r.model==='-' || r.sim_33===r.sim_34))
  assert.equal(models.reduce((n,r)=>n+Number(r.sim_34)-Number(r.sim_33),0),
    (+rows[1].rows-rows[1].no_model)-(+rows[0].rows-rows[0].no_model))
  for(const row of rows){
    const order = ['hit','special','count','miss','callback','present','absent','error']
    assert.equal(digest(order.map(k=>[k,row[k]])),row.status_order_sha256)
    assert.equal(order.reduce((n,k)=>n+Number(row[k]),0),+row.rows)
    assert.equal(+row.invalid,0)
    assert.equal(a29('methods').reduce((n,r)=>n+Number(r[row.edition.replace('-','_')]),0),+row.rows)
  }
}

test('selector status totals agree with method counts and preserve ordinary misses',()=>{
  const rows = a29('observed')
  assert.deepEqual(rows.map(r=>r.edition),['sim-33','sim-34'])
  checkStatuses(rows)
  assert.equal(rows[0].sha256,'417e2fc72f97f4a3ec68fd7db16e010a40949dbcfba1d04d9ce6ebf890b39d52')
  assert.equal(rows[1].sha256,'ccadd3068c5daf30fc24f6eda4270110f0e47d1f8afe6f07ce8610f55be0004a')
  delete rows[1].miss
  assert.throws(()=>checkStatuses(rows),/status coverage/)
  assert.equal(rows[0].status_order_sha256,older('observed')[0].statuses_sha256)
  assert.equal(rows[0].error_order_sha256,older('observed')[0].errors_sha256)
})

test('each error has an actor, a unique registered unit and a positive read',()=>{
  const registry=table('../T02/registry')
  const actors=table('../T06/actors')
  const errors=a29('errors')
  for(const r of a29('observed')){
    const selected = errors.filter(e=>e.edition===r.edition)
    assert.equal(selected.length,+r.error)
    const expanded = selected.map((e,i)=>{
      assert.equal(+e.ordinal,i+1)
      assert(+e.query>+(selected[i-1]?.query??0) && +e.query<=+r.rows)
      const model=e.unit+'_lod0.scm'
      assert.deepEqual([registry[e.registration].class,registry[e.registration].identifier],['unit',e.unit])
      const actor=actors.filter(a=>a.model==='/units/'+e.unit+'/'+model)
      assert.deepEqual(actor.map(a=>[a.test,a.seq]),[[e.field,e.seq]])
      assert.deepEqual([e.arg,e.rule,e.kind,e.index,e.status],['2','extended','string','-','error'])
      assert.equal(e.caller,e.api==='cfunc_CreateLightParticleL'?'CreateFlash':'PlayFxMuzzleSequence')
      assert(+e.reads>0)
      return [model,...values(e,'unit api arg rule kind selector index status')]
    })
    assert.equal(digest(expanded),r.error_order_sha256)
  }
  assert.deepEqual(errors.filter(r=>r.edition==='sim-34').map(r=>[r.unit,r.selector]),[
    ['uas0304','Muzzle_02'],['ura0104','Front_Left_Leg01_B02'],
    ['xss0302','Left_Turret_Muzzle02'],['xss0302','Right_Turret_Muzzle02']
  ])
})

test('each reversal follows its model donor through the held states and next check',()=>{
  const arms=a29('reversal')
  assert.deepEqual(arms.map(r=>values(r,'arm background donor prefix_matches')),[
    ['forward','sim-33','sim-34','sim-34'],['reverse','sim-34','sim-33','sim-33']
  ])
  assert.deepEqual(arms.map(r=>values(r,'mesh_bytes mesh_sha256 manifest_sha256')),[
    ['322832','3b148463abfbf30137db77478c22c140ce287b6101c504289ae0df3a2c871652',
      '497368c089d8b64d6827f7415be717ed3a6737276ca92ee67f39b628210c18dd'],
    ['322812','bd8437bebb6ab72140d685efd5b0243dc5eaf613df93bda0cc44feaecc743393',
      '34990e1c412f9c82122e5e683f9da4477f8abe752af6d3a7acaf2317980d0304']
  ])
  const prefix = new Map(a29('reversal-prefix').map(r=>[r.trial,r]))
  const sample = 'state_21518 state_21568 state_21600 check_21550 check_21600'
  for(const r of arms){
    assert.deepEqual(numbers(r,'classified held exit stored'),[21518,21568,1,989])
    assert.deepEqual(values(r,'game_over crash'),['True','False'])
    assert.equal(r.registry_sha256,expected.registry_sha256)
    assert.equal(r.delivered_sha256,a29('streams')[0].delivered_sha256)
    assert.deepEqual(values(prefix.get(r.arm),sample),values(prefix.get(r.donor),sample))
    assert.notEqual(prefix.get(r.arm).state_21518,prefix.get(r.background).state_21518)
  }
  assert.deepEqual(values(prefix.get('reverse'),'state_31632 check_31650'),
    ['a32732fb8f97b943','7fc01af11a2276afc2c37f49bcb8a19f'])
  const [forward,reverse]=arms
  const current=a29('streams').find(r=>r.edition==='sim-34' && r.role==='ordinary')
  const streams='states_sha256 checks_sha256 comparisons_sha256'
  assert.deepEqual(values(forward,streams),values(current,streams))
  assert.deepEqual(numbers(forward,'end last_state states checks matching different later mismatches'),[36031,36033,36034,721,431,290,268,290])
  assert.deepEqual(numbers(reverse,'last_state states checks matching different later mismatches'),[49442,49443,989,633,356,0,356])
  assert.equal(reverse.end,'-')
  assert.equal(reverse.states_sha256,'9a86927e41beee53790c067237b840c654b36d0cdcfbb6d4f40e2a18a94fdabc')
  assert.equal(reverse.checks_sha256,'1d2e9f285d497618c8c0e9d0c5b9361c7b408c032f7c87db72cf1a68c872664f')
})

test('the forward transfer reproduces all sim-34 states while the reverse transfer splits later',()=>{
  const rows=a29('reversal-differences')
  assert.equal(rows.length,24)
  const row=(arm,edition,stream)=>rows.find(r=>r.arm===arm && r.reference===edition && r.stream===stream)
  const stats='common different first last intervals reference_only arm_only'
  for(const stream of ['bounded','all','checks','warnings','withoutSelectors','withoutChecks']){
    const orig=a29('differences').find(r=>r.stream===(stream==='bounded'?'live':stream))
    const f=row('forward','sim-33',stream)
    const fields='common different first last'
    assert.deepEqual(values(f,fields),values(orig,fields))
    assert.deepEqual(values(f,'reference_value arm_value reference_only arm_only'),
      values(orig,'parent_value candidate_value parent_only candidate_only'))
    assert.deepEqual(numbers(row('forward','sim-34',stream),'different intervals reference_only arm_only'),[0,0,0,0])
  }
  const reverse=(e,k)=>numbers(row('reverse',e,k),stats)
  assert.deepEqual(reverse('sim-33','bounded'),[49428,17796,31632,49427,1,0,13])
  assert.deepEqual(reverse('sim-33','all'),[49430,17798,31632,49429,1,0,13])
  assert.deepEqual(reverse('sim-33','checks'),[989,356,31650,49400,1,0,0])
  assert.deepEqual(reverse('sim-34','bounded'),[36032,14514,21518,36031,1,0,13409])
  assert.deepEqual(reverse('sim-34','all'),[36034,14516,21518,36033,1,0,13409])
  assert.deepEqual(reverse('sim-34','checks'),[721,290,21550,36000,1,0,268])
  const prefix=a29('reversal-prefix')
  for(const diff of rows.filter(r=>r.intervals==='1' && ['bounded','all','checks'].includes(r.stream))){
    const key=(diff.stream==='checks'?'check_':'state_')+diff.first
    assert.equal(diff.reference_value,prefix.find(r=>r.trial===diff.reference)[key])
    assert.equal(diff.arm_value,prefix.find(r=>r.trial===diff.arm)[key])
  }
})

test('incomplete reverse results cannot establish a winner',()=>{
  const [forward,reverse]=a29('reversal-outcomes')
  const fields='strict frames end sync_sha256 lanes_sha256 results_sha256 desyncs flags_sha256'
  assert.deepEqual(values(forward,fields),values(a29('outcomes')[1],fields))
  assert.deepEqual(values(reverse,'strict end'),['false','-'])
  assert.deepEqual(numbers(reverse,'frames events desyncs first_flag last_flag'),[49443,5,356,31652,49411])
  const flags=older('reports').filter(r=>+r.beat>=31650).map(r=>[+r.prior_advances+1,1])
  assert.equal(reverse.flags_sha256,digest(flags))
  const seats=a29('reversal-armies')
  const current=seats.filter(r=>r.arm==='reverse')
  assert.deepEqual(current.map(r=>r.beat),['26097','24533','-','-','-','31521','34829','28305'])
  assert.deepEqual(current.map(r=>r.result),current.map(r=>r.beat==='-'?'-':'defeat -10'))
  for(const r of [forward,reverse]){
    const results=seats.filter(x=>x.arm===r.arm && x.beat!=='-')
    assert.equal(r.results_sha256,digest(results.map(p=>[p.army,p.result,p.beat])))
  }
})

test('reversal warning and file operations stay separate from simulation changes',()=>{
  const warnings=a29('reversal-warnings')
  assert.deepEqual(warnings.map(r=>numbers(r,'total startup selector checksum')),[[730,1,4,290],[775,1,9,356]])
  const log=a29('reversal-errors')
  for(const row of warnings){
    const calls=log.filter(r=>r.arm===row.arm)
    assert.equal(calls.length,+row.selector)
    assert.equal(row.selector_positions_sha256,digest(calls.map(r=>[r.warning])))
  }
  assert.deepEqual(values(log.at(-1),'selector log_actor log_method'),['Reclaim_Point','-','-'])
  const access=a29('reversal-access')
  assert.deepEqual(access.map(r=>numbers(r,'changed_keys reference_only arm_only count_changes')),
    [[293,77,50,166],[1,0,0,1],[109,13,20,76],[290,49,83,158]])
  assert.equal(access[1].changed_stat,'1')
  const names='read map open stat list listed'
  for(const r of access){
    assert.equal(+r.operations,numbers(r,names).reduce((a,b)=>a+b))
    assert.equal(+r.changed_keys,numbers(r,names.split(' ').map(s=>'changed_'+s).join(' ')).reduce((a,b)=>a+b))
    assert(numbers(r,'urs0201 ura0104 xea0306').every(n=>n>0))
  }
})
