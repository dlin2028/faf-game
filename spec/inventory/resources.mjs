import { hasLandRoots, hasFlightControls, base, desktop as original, measurements, hasNavalTargets, hasActiveMounts, hasLineMounts, hasLightWalkers, hasPassengerFolds, hasMovingPassengers, hasBatteries, hasStrategicLaunches, hasStructureUpgrades, hasFiringPaths, hasAirSeaFire, hasBeamOrigins, hasSorties, hasFixedFire, hasContactActions, hasCrossingControls, hasNavalControls, hasProductionControls, hasEventControls } from './edition.mjs'
import { checkedPath, requireFact, sameSet, uint, unique } from './tables.mjs'

const wreck = '/props/defaultwreckage/defaultwreckage_prop.bp'
const cursor = '/textures/ui/common/game/cursors/'
const counts = 'vpath provider stat map read open'
const aggregate = 'vpath provider operations seen_on data_on'

function traceAccess(table, desktop, edition) {
  const evidence = new Map()
  function record(row, tag, data, seat = '') {
    const { vpath, provider, at } = row
    checkedPath(vpath, at)
    requireFact(provider === vpath.split('/')[1] + '.scd' || provider === vpath.split('/')[1] + '.nx2',
      `${at} provider mismatch`)
    if (!evidence.has(vpath)) {
      evidence.set(vpath, { vpath, provider, family: vpath.split('.').at(-1), events: new Map() })
    }
    const item = evidence.get(vpath)
    requireFact(item.provider === provider, `${at} conflicting provider`)
    const key = seat ? tag + '/' + seat : tag
    unique(item.events, key, { tag, data, seat, cases: row.data_on, request: row.request }, at)
  }

  function trace(row, tag, seat = '') {
    if (!/\.(dds|scm|sca|bp)$/i.test(row.vpath)) return
    if (row.operations !== undefined) {
      const ops = row.operations.split(',')
      const data = ops.some(op => ['read', 'map', 'open'].includes(op))
      requireFact(ops.every(op => ['stat', 'read', 'map', 'open'].includes(op)) &&
        row.data_on && data === (row.data_on !== '-'), `${row.at} invalid access`)
      record(row, tag, data)
    } else {
      const [stat, map, read, open] = ['stat', 'map', 'read', 'open'].map(k => uint(row[k], row.at))
      requireFact(stat + map + read + open > 0, `${row.at} no positive access`)
      record(row, tag, map + read + open > 0, seat)
    }
  }

  for (const tag of [...base, 'T07']) {
    const source = tag === 'T06-actions' ? 'T06/actions-access' : tag + '/access'
    const fields = tag === 'T01' ? 'vpath provider pass stat map read open'
      : ['T02', 'T04', 'T06', 'T06-actions'].includes(tag) ? aggregate : counts
    for (const row of table(`fixtures/${source}.tsv`, fields)) trace(row, tag)
  }

  for (const [tag, seats] of desktop) {
    if (tag === 'D10' || tag === 'D11') {
      const fields = tag === 'D10'
        ? 'seat mode capture side operations paths data_paths delta_paths recording_sha256'
        : 'seat mode side recording_sha256 operations paths data_paths delta_paths trace_rows trace_positive warnings trace_sha256 log_sha256'
      const captures = table(`fixtures/${tag}/captures.tsv`, fields, seats)
      const deltas = table(`fixtures/${tag}/measurements.tsv`, 'seat ' + counts)
      for (const row of deltas) {
        uint(row.seat, row.at, 1, seats)
        trace(row, tag, row.seat)
      }
      for (const [i, row] of captures.entries()) {
        requireFact(+row.seat === i + 1 && uint(row.delta_paths, row.at) === deltas.filter(d => d.seat === row.seat).length,
          `${row.at} inconsistent ${tag} capture`)
      }
    } else {
      for (let seat = 1; seat <= seats; seat++) {
        for (const row of table(`fixtures/${tag}/seat${seat}.tsv`, counts)) trace(row, tag, String(seat))
      }
    }
  }

  const shield = table('fixtures/T23/shield.tsv', 'case provider recording_sha256 states checks success model first_state_vs_plain first_check_vs_plain first_state_vs_other first_check_vs_other', 2)
  const positive = shield.find(r => r.provider === 'ref')
  const negative = shield.find(r => r.provider === 'new')
  requireFact(positive?.success === 'true' && negative?.success === 'false' && negative.model === '-' &&
    positive.recording_sha256 === negative.recording_sha256 &&
    shield.every(r => r.case === 'shield1' && r.states === '61' && r.checks === '2'), 'T23 shield controls')
  for (const row of table('fixtures/T23/access.tsv', 'vpath provider test reads sim5_data')) {
    requireFact(uint(row.reads, row.at, 1) && row.sim5_data === '0', `${row.at} missing additional read`)
    if (row.test === 'shield1') {
      requireFact(row.vpath === positive.model, `${row.at} unresolved shield`)
      row.request = '/effects/entities/shieldsection01/shieldsection01_mesh'
    }
    record(row, 'T23', true, row.test)
  }
  requireFact(evidence.get(positive.model)?.events.has('T23/shield1'), 'T23 missing shield data')
  for (const [tag,provider,seats] of [['T40','sim-11',['']], ['T47','sim-20',['_29','_30']]]) {
    const previous = new Set(evidence.keys())
    for (const request of projectileReads(table, positive.recording_sha256, tag, provider, seats, previous)) {
      record(request, tag, true, request.case)
    }
  }
  if (hasNavalTargets(edition)) {
    const fields = 'trial vpath provider recording_sha256 loaded'
    const rows = table('fixtures/T136/access.tsv', fields, 3)
    const clip = '/units/xss0304/xss0304_aopen.sca'
    requireFact(!evidence.has(clip), 'Duplicate submarine deployment')
    for (const [i,row] of rows.entries()) {
      requireFact(row.trial === ['shoal','surge','flak'][i] && row.vpath === clip &&
        row.provider === 'units.scd' && /^[0-9a-f]{64}$/.test(row.recording_sha256) &&
        row.loaded === (i ? 'yes' : 'no'), row.at + ' wrong deployment control')
      if (row.loaded === 'yes') record(row, 'T136', true, row.trial)
    }
  }
  if (hasActiveMounts(edition)) {
    const fields = 'trial vpath provider recording_sha256 loaded'
    const rows = table('fixtures/T137/access.tsv', fields, 2)
    for (const [i,row] of rows.entries()) {
      const action = i ? 'aopen' : 'aload'
      const path = '/units/xel0306/xel0306_' + action + '.sca'
      requireFact(row.trial === 'dart' && row.vpath === path && !evidence.has(path) &&
        row.provider === 'units.scd' && row.loaded === 'yes' &&
        /^[0-9a-f]{64}$/.test(row.recording_sha256) && row.recording_sha256 === rows[0].recording_sha256,
        row.at + ' wrong launcher action')
      record(row, 'T137', true, row.trial)
    }
  }
  if (hasLineMounts(edition)) {
    const action = '/units/xsl0304/xsl0304_attack01.sca'
    const rows = table('fixtures/T162/access.tsv','trial vpath provider recording_sha256 loaded',2)
    requireFact(!evidence.has(action), 'Duplicate artillery deployment')
    for (const [i,row] of rows.entries()) {
      requireFact(row.trial === (i ? 'forgewalk' : 'forge') && row.vpath === action &&
        row.provider === 'units.scd' && row.loaded === 'yes' && /^[0-9a-f]{64}$/.test(row.recording_sha256),
        row.at + ' wrong artillery action')
      record(row, 'T162', true, row.trial)
    }
  }
  function firingContacts(contacts, newActions) {
    const fields = 'trial vpath provider recording_sha256 loaded'
    for (const [tag,count] of contacts) {
      for (const row of table('fixtures/'+tag+'/access.tsv',fields,count)) {
        const previous = evidence.get(row.vpath)
        const added = row.vpath.endsWith('.sca') && newActions.includes(tag)
        requireFact(row.loaded === 'yes' && /^[0-9a-f]{64}$/.test(row.recording_sha256) &&
          (added ? !previous : previous?.provider === row.provider),
          row.at+' invalid beam or projectile input')
        record(row,tag,true,row.trial)
      }
    }
  }
  if (hasBeamOrigins(edition))
    firingContacts([['T232',6],['T233',2],['T234',5],['T235',4]],['T232','T233'])
  if (hasSorties(edition))
    firingContacts([['T237',13],['T238',2],['T239',7],['T240',9]],['T237'])
  if (hasAirSeaFire(edition)) {
    const fields = 'trial vpath provider recording_sha256 loaded'
    for (const [tag,count] of [['T228',4],['T229',11],['T231',1]]) {
      for (const row of table('fixtures/'+tag+'/access.tsv',fields,count)) {
        const previous = evidence.get(row.vpath)
        requireFact(row.loaded === 'yes' && /^[0-9a-f]{64}$/.test(row.recording_sha256) &&
          previous?.provider === row.provider && row.vpath.endsWith('.scm'),row.at+' invalid firing model')
        record(row,tag,true,row.trial)
      }
    }
  }
  if (hasFiringPaths(edition)) {
    const fields = 'trial vpath provider recording_sha256 loaded'
    for (const tag of ['T224','T225']) {
      for (const row of table('fixtures/'+tag+'/access.tsv',fields,6)) {
        const clip = row.vpath.endsWith('.sca')
        const previous = evidence.get(row.vpath)
        const extra = clip && row.trial !== 'ueb2108'
        requireFact(row.loaded === 'yes' && /^[0-9a-f]{64}$/.test(row.recording_sha256) &&
          (extra ? !previous : previous?.provider === row.provider),row.at+' invalid firing input')
        record(row,tag,true,row.trial)
      }
    }
  }
  if (hasStructureUpgrades(edition)) {
    const trials = ['urb4202','urb4202late','urb4204','urb4205','urb4206','xeb0104']
    const fields = 'trial vpath provider recording_sha256 loaded'
    const rows = table('fixtures/T221/access.tsv',fields,trials.length)
    const files = new Set()
    for (const [i,trial] of trials.entries()) {
      const row = rows[i]
      const id = trial === 'urb4202late' ? 'urb4202' : trial
      const action = id === 'xeb0104' ? 'aupgrade' : 'aopen'
      const path = '/units/'+id+'/'+id+'_'+action+'.sca'
      requireFact(row.trial === trial && row.vpath === path && row.provider === 'units.scd' &&
        row.loaded === 'yes' && /^[0-9a-f]{64}$/.test(row.recording_sha256) &&
        (files.has(path) || !evidence.has(path)),row.at+' invalid upgrade')
      files.add(path)
      record(row,'T221',true,trial)
    }
  }
  if (hasStrategicLaunches(edition)) {
    const activations = [['url0402','aactivate'],['xrl0403','awake'],['ual0401','aactivate']]
    const launches = [
      ['uab2305','alaunchsequence','aifquantumwarhead01'],
      ['ueb2305','aopen','tifmissilenuke01'],
      ['urb2305','aactivate','cifempfluxwarhead01'],
      ['xsb2305','aopen','sifexperimentalstrategicmissile01'],
    ]
    const fields = 'trial vpath provider recording_sha256 loaded'
    const seen = table('fixtures/T218/access.tsv',fields,activations.length)
    for (const [i,[id,action]] of activations.entries()) {
      const row = seen[i]
      requireFact(row.trial === id && row.vpath === '/units/'+id+'/'+id+'_'+action+'.sca' &&
        row.provider === 'units.scd' && row.loaded === 'yes' && !evidence.has(row.vpath) &&
        /^[0-9a-f]{64}$/.test(row.recording_sha256),row.at+' invalid activation')
      record(row,'T218',true,id)
    }
    const rows = table('fixtures/T217/access.tsv',fields,launches.length*2)
    for (const [i,[id,action,projectile]] of launches.entries()) {
      const model = '/projectiles/'+projectile+'/'+projectile+'_lod0.scm'
      const clip = '/units/'+id+'/'+id+'_'+action+'.sca'
      const events = evidence.get(model)?.events
      requireFact(events && ![...events.values()].some(e => e.data) && !evidence.has(clip),
        'Unexpected prior launch data on '+id)
      for (const [j,path] of [model,clip].entries()) {
        const row = rows[i*2+j]
        requireFact(row.trial === id && row.vpath === path && row.loaded === 'yes' &&
          row.provider === (j ? 'units.scd' : 'projectiles.scd') &&
          /^[0-9a-f]{64}$/.test(row.recording_sha256) && row.recording_sha256 === rows[i*2].recording_sha256,
          row.at+' invalid strategic launch')
        record(row,'T217',true,id)
      }
    }
  }
  if (hasLandRoots(edition)) {
    const paths=[
      ['T470',[
        ['uac1902_lod0.scm',['uac1902','xsc1902']],
        ['uxb0000_lod0.scm',['opc5007','opc5008','ope2001','ope2002']]
      ]],
      ['T474',[
        ['url0101_aagro.sca',['urb3103']],
        ['xrc1101_afloat.sca',['xrc1101']]
      ]]
    ]
    for(const [stage,models]of paths) {
      const expected=models.flatMap(([file,ids])=>{
        const path='/units/'+file.split('_')[0]+'/'+file
        requireFact(!evidence.has(path),'unexpected prior land record '+path)
        return ids.map(id=>[path,id])
      })
      const fields='trial vpath provider recording_sha256 loaded'
      for(const [i,row]of table('fixtures/'+stage+'/access.tsv',fields,expected.length).entries()) {
        const [path,id]=expected[i]
        requireFact(row.vpath===path && row.trial===id && row.provider==='units.scd' &&
          row.loaded==='yes' && /^[a-f0-9]{64}$/.test(row.recording_sha256),row.at+' invalid land read')
        record(row,stage,true,id)
      }
    }
  }
  if (hasFlightControls(edition)) {
    const path='/meshes/game/ferry_lod0.scm'
    const ids=['uaa0104','uaa0107','uea0104','uea0107','uea0203','ura0104','ura0107','xea0306','xsa0104','xsa0107']
    requireFact(!evidence.has(path),'unexpected prior ferry data')
    const fields='trial vpath provider recording_sha256 loaded'
    for (const [i,row] of table('fixtures/T445/access.tsv',fields,ids.length).entries()) {
      requireFact(row.trial===ids[i] && row.vpath===path && row.provider==='meshes.scd' &&
        row.loaded==='yes' && /^[a-f0-9]{64}$/.test(row.recording_sha256),row.at+' invalid ferry marker')
      record(row,'T445',true,row.trial)
    }
  }
  if (hasBatteries(edition)) {
    const paths = [
      ['crown','/units/ueb2401/ueb2401_aopen.sca','units.scd'],
      ['shoal','/projectiles/cankriltorpedo01/cankriltorpedo01_lod0.scm','projectiles.scd'],
    ]
    const fields = 'trial vpath provider recording_sha256 loaded'
    for (const [i,row] of table('fixtures/T188/access.tsv',fields,paths.length).entries()) {
      const [trial,model,source] = paths[i]
      requireFact(!evidence.has(model) && row.vpath === model && row.trial === trial &&
        row.provider === source && row.loaded === 'yes' && /^[0-9a-f]{64}$/.test(row.recording_sha256),
        row.at + ' wrong weapon resource')
      record(row, 'T188', true, trial)
    }
  }
  if (hasLightWalkers(edition)) {
    const action = '/units/xrl0302/xrl0302_afold01.sca'
    const [row] = table('fixtures/T166/access.tsv','trial vpath provider recording_sha256 loaded',1)
    requireFact(!evidence.has(action) && row.vpath === action && row.trial === 'foldride' &&
      row.provider === 'units.scd' && row.loaded === 'yes' && /^[0-9a-f]{64}$/.test(row.recording_sha256),
      row.at + ' wrong transport action')
    record(row, 'T166', true, row.trial)
  }
  if (hasPassengerFolds(edition)) {
    const pickups = [['T167',2],['T168',6]]
    if (hasMovingPassengers(edition)) pickups.push(['T169',9],['T170',8])
    for (const [stage,count] of pickups) {
      const rows = table('fixtures/'+stage+'/access.tsv','trial vpath provider recording_sha256 loaded',count)
      for (const row of rows) {
        const unit = row.trial.slice(4)
        const moving = stage === 'T169' || stage === 'T170'
        const suffix = moving && row.vpath.endsWith('_aunfold.sca') ? 'aunfold'
          : moving || unit === 'xsl0202' ? 'afold' : 'afold01'
        requireFact(/^ride[dux][a-z]l\d{4}$/.test(row.trial) && !evidence.has(row.vpath) &&
          row.vpath === '/units/'+unit+'/'+unit+'_'+suffix+'.sca' && row.provider === 'units.scd' &&
          row.loaded === 'yes' && /^[0-9a-f]{64}$/.test(row.recording_sha256),
          row.at + ' wrong passenger action')
        record(row,stage,true,row.trial)
      }
    }
  }
  if (hasContactActions(edition)) {
    for (const [tag,count] of [['T259',1],['T260',7]]) {
      const rows = table('fixtures/'+tag+'/access.tsv','trial vpath provider recording_sha256 loaded',count)
      for (const row of rows) {
        requireFact(/^A(0[1-9]|[1-4][0-9]|5[0-4])$/.test(row.trial) && !evidence.has(row.vpath) &&
          row.vpath.endsWith('.sca') && row.provider === 'units.scd' &&
          row.loaded === 'yes' && /^[0-9a-f]{64}$/.test(row.recording_sha256),
          row.at+' invalid contact action')
        record(row,tag,true,row.trial)
      }
    }
  }
  if (hasCrossingControls(edition)) {
    const pins = table('fixtures/T348/pins.tsv',
      'job markers shared states checks views entries scriptSHA256 nativeSHA256 manifestSHA256',2)
    const events = table('fixtures/T355/loads.tsv',
      'test id group path refProvider refReads candidateReads refFile candidateFile nativeSHA256 manifestSHA256',4)
    const vpath = '/units/xel0209/xel0209_afold.sca'
    requireFact(!evidence.has(vpath),'duplicate XEL0209 water action')
    const loaded = events.filter(r=>r.path===vpath)
    requireFact(loaded.length===2,'incomplete water action evidence')
    for (const [i,row] of loaded.entries()) {
      const pin = pins[i]
      requireFact(row.test==='crossings-beach-'+(i===0?'a':'p') && row.test===pin.job &&
        row.id==='xel0209' && row.group==='306' && row.refProvider==='units.scd' &&
        row.refReads==='1' && row.candidateReads==='0' && row.candidateFile==='-' &&
        /^[0-9a-f]{64}$/.test(row.refFile) && row.refFile===loaded[0].refFile &&
        row.nativeSHA256===pin.nativeSHA256 && row.manifestSHA256===pin.manifestSHA256,
        row.at+' invalid water action receipt')
      record({vpath,provider:row.refProvider,at:row.at},'T355',true,row.test)
    }
  }
  if (hasNavalControls(edition)) {
    const rows=table('fixtures/T375/loads.tsv',
      'stage job group vpath provider reads recordingSHA256 accessSHA256',10)
    const paths=new Map()
    for(const row of rows) {
      const {vpath,at,provider,stage,job}=row
      const key=stage+'-'+job
      requireFact(/^(T360|T361|T369)-S\d\d$/.test(key) &&
        /^[1-9]\d*$/.test(row.reads) && /^[1-9]\d*$/.test(row.group) &&
        /^[0-9a-f]{64}$/.test(row.recordingSHA256) && /^[0-9a-f]{64}$/.test(row.accessSHA256),
        at+' invalid action load')
      if(!paths.has(vpath)){
        requireFact(!evidence.has(vpath),at+' repeated naval path')
        paths.set(vpath,new Set())
      }
      requireFact(!paths.get(vpath).has(key),at+' repeated naval test')
      paths.get(vpath).add(key)
      record({vpath,provider,at},'T375',true,key)
    }
    requireFact(paths.size===6,'incomplete naval actions')
  }
  if (hasProductionControls(edition)) {
    const rows=table('fixtures/T388/reads.tsv',
      'stage job group clip provider reads priorReads recordingSHA256 manifestSHA256',110)
    const required=new Map([['65','industry-beach-1-a'],['232','industry-beach-2-a']])
    for (const row of rows) {
      if (row.priorReads!=='0' || row.job.endsWith('-p')) continue
      const {at,stage,group,clip:vpath,job,provider}=row
      requireFact(stage==='385' && required.get(group)===job && row.reads==='2' &&
        !evidence.has(vpath) && /^[0-9a-f]{64}$/.test(row.recordingSHA256) &&
        /^[0-9a-f]{64}$/.test(row.manifestSHA256),at+' invalid upgrade load')
      record({vpath,provider,at},'T388',true,'T385-'+job)
      required.delete(group)
    }
    requireFact(!required.size,'incomplete upgrade actions')
  }
  if (hasEventControls(edition)) {
    const receipts=table('fixtures/T403/S50-21965-loads.tsv',
      'trial case arm faf group clip provider stats reads providerBytes version frames secondsBits tracks providerSHA256 accessSHA256 recordingSHA256',7)
    const reads=receipts.filter(r=>r.group==='298')
    const arms=new Map(reads.map(r=>[r.arm,r]))
    const path='/units/xea0002/xea0002_aopen02.sca'
    requireFact(reads.length===4 && arms.size===4 && !evidence.has(path),'satellite action evidence')
    for (const [arm,count] of [['ordinary','1'],['through21873','0'],['through21965','1'],['root344','0']]) {
      const r=arms.get(arm)
      requireFact(r?.trial==='T387' && r.case==='S50' && r.faf==='3840' && r.clip===path &&
        r.provider===(arm==='root344'?'missing':'units.scd') && r.stats===count && r.reads===count &&
        /^[0-9a-f]{64}$/.test(r.accessSHA256) && /^[0-9a-f]{64}$/.test(r.recordingSHA256),
        'unexpected satellite action receipt '+arm)
      if (count==='1') requireFact(r.version==='5' && r.frames==='61' && r.secondsBits==='40000000' &&
        r.providerSHA256===arms.get('ordinary').providerSHA256 && /^[0-9a-f]{64}$/.test(r.providerSHA256),
        r.at+' invalid satellite action clock')
    }
    const {at,provider}=arms.get('ordinary')
    record({vpath:path,provider,at},'T403',true,'T387-S50')
  }
  if (hasFixedFire(edition))
    firingContacts([['T241',11],['T242',3],['T243',17],['T244',8],['T245',2]],['T245'])
  return evidence
}

function projectileReads(table, recording, tag, provider, suffixes, previous) {
  const counts = suffixes.flatMap(suffix => ['server'+suffix,'reader'+suffix])
  const prefix = 'fixtures/'+tag+'/'
  const requests = table(prefix+'requests.tsv', 'case request '+counts.join(' '))
  const readings = table(prefix+'readings.tsv', 'case provider recording_sha256 status mismatches states checks success vpath operations first_state_vs_plain first_check_vs_plain first_state_vs_other first_check_vs_other', requests.length * 2)
  const cases = new Map()
  for (const row of requests) {
    checkedPath(row.request, row.at)
    const totals = counts.map(field => uint(row[field], row.at))
    requireFact(/^p\d+$/.test(row.case) && row.request.endsWith('_mesh') &&
      suffixes.some((_,i) => totals[2*i] && totals[2*i+1]), `${row.at} missing request`)
    const pair = readings.filter(r => r.case === row.case)
    const pos = pair.find(r => r.provider === 'reference')
    const current = pair.find(r => r.provider === provider)
    const known = previous.has(pos?.vpath)
    requireFact(pair.length === 2 && pos?.success === 'true' && pos.operations === '1' &&
      pos.vpath.startsWith('/projectiles/') && pos.vpath.endsWith('.scm') &&
      current?.success === String(known) && current.operations === (known ? '1' : '0') &&
      current.vpath === (known ? pos.vpath : '-') &&
      pos.recording_sha256 === current.recording_sha256 && pos.recording_sha256 === recording &&
      /^[0-9a-f]{64}$/.test(pos.recording_sha256) &&
      pair.every(r => r.states === '61' && r.checks === '2' && r.status === '1' && r.mismatches === '1'),
      `${row.at} unmatched projectile controls`)
    unique(cases, row.case, { ...pos, provider: 'projectiles.scd', request: row.request }, row.at)
  }
  return cases.values()
}

function textures(table, evidence, desktop) {
  const files = new Map()
  for (const [tag, , added, promoted] of [['base', 0, 3046, 0], ...desktop]) {
    const source = tag === 'base' ? 'texture-dimensions.tsv' : `fixtures/${tag}/textures-extra.tsv`
    const fresh = new Map()
    const changes = new Map()
    for (const { vpath, family, events, provider } of evidence.values()) {
      if (family !== 'dds' || provider.endsWith('.nx2')) continue
      const seen = [...events.values()].filter(e => tag === 'base' ? base.includes(e.tag) : e.tag === tag)
      if (!seen.length) continue
      const loads = seen.filter(e => e.data)
      if (!files.has(vpath)) fresh.set(vpath, loads.length ? 'load' : 'stat')
      else if (files.get(vpath).role === 'stat' && loads.length) changes.set(vpath, new Set(loads.map(e => e.seat)))
    }
    requireFact(fresh.size === added && changes.size === promoted, `${source} unexpected trace delta`)
    for (const row of table(source, 'vpath role width height mip_count format', added)) {
      const { vpath, role, at, format } = row
      checkedPath(vpath, at)
      requireFact(fresh.get(vpath) === role, `${at} unsupported texture or role`)
      const width = uint(row.width, at, 1)
      const height = uint(row.height, at, 1)
      const mip_count = uint(row.mip_count || '0', at, 0, 1 + Math.floor(Math.log2(Math.max(width, height)))) || 1
      requireFact(['DXT1', 'DXT3', 'DXT5', 'B8G8R8A8', 'B8G8R8', 'A8'].includes(format), `${at} DDS format`)
      if (vpath.startsWith(cursor)) {
        requireFact(width === 32 && height === 32 && mip_count === 1 && format === 'B8G8R8A8', `${at} cursor layout`)
      }
      unique(files, vpath, { source, role, width, height, mip_count, format }, at)
    }
    if (tag === 'base') continue
    const promotions = `fixtures/${tag}/textures-promotions.tsv`
    for (const row of table(promotions, 'vpath previous_role role seats', promoted)) {
      const file = files.get(row.vpath)
      requireFact(file?.role === 'stat' && row.previous_role === 'stat' && row.role === 'load' && changes.has(row.vpath),
        `${row.at} invalid promotion`)
      sameSet(row.seats.split(','), changes.get(row.vpath), row.at)
      file.role = 'load'
      file.promotion = promotions
    }
  }
  return files
}

function exactDuration(decimal, at) {
  const n = Number(decimal)
  requireFact(/^(0|[1-9]\d*)(\.\d{1,149})?$/.test(decimal) && n > 0 && Number.isFinite(n) && Math.fround(n) === n,
    `${at} invalid binary32 duration`)
  const places = decimal.split('.')[1]?.length ?? 0
  const numerator = BigInt(decimal.replace('.', ''))
  requireFact((numerator << 149n) === BigInt(n * 2 ** 149) * 10n ** BigInt(places), `${at} inexact decimal duration`)
  return decimal
}

function models(table, files, evidence, edition) {
  const sources = measurements.slice()
  if (hasLandRoots(edition)) sources.push(['fixtures/T470/models-extra.tsv','T470',2],
    ['fixtures/T474/animation-timing.tsv','T474',2])
  if (hasFlightControls(edition)) sources.push(['fixtures/T445/models-extra.tsv','T445',1])
  if (hasNavalTargets(edition)) sources.push(['fixtures/T136/animation-timing.tsv','T136',1])
  if (hasActiveMounts(edition)) sources.push(['fixtures/T137/animation-timing.tsv','T137',2])
  if (hasLineMounts(edition)) sources.push(['fixtures/T162/animation-timing.tsv','T162',1])
  if (hasLightWalkers(edition)) sources.push(['fixtures/T166/animation-timing.tsv','T166',1])
  if (hasPassengerFolds(edition)) sources.push(
    ['fixtures/T167/animation-timing.tsv','T167',2],
    ['fixtures/T168/animation-timing.tsv','T168',6],
  )
  if (hasMovingPassengers(edition)) sources.push(
    ['fixtures/T169/animation-timing.tsv','T169',9],
    ['fixtures/T170/animation-timing.tsv','T170',8],
  )
  if (hasBatteries(edition)) sources.push(
    ['fixtures/T188/animation-timing.tsv','T188',1],
    ['fixtures/T188/models-extra.tsv','T188',1],
  )
  if (hasStrategicLaunches(edition)) sources.push(
    ['fixtures/T217/animation-timing.tsv','T217',4],
    ['fixtures/T218/animation-timing.tsv','T218',3],
  )
  if (hasStructureUpgrades(edition)) sources.push(['fixtures/T221/animation-timing.tsv','T221',5])
  if (hasFiringPaths(edition)) sources.push(['fixtures/T224/animation-timing.tsv','T224',2])
  if (hasBeamOrigins(edition)) sources.push(
    ['fixtures/T232/animation-timing.tsv','T232',1],
    ['fixtures/T233/animation-timing.tsv','T233',1],
  )
  if (hasSorties(edition)) sources.push(['fixtures/T237/animation-timing.tsv','T237',3])
  if (hasFixedFire(edition)) sources.push(['fixtures/T245/animation-timing.tsv','T245',1])
  if (hasContactActions(edition)) sources.push(
    ['fixtures/T259/animation-timing.tsv','T259',1],
    ['fixtures/T260/animation-timing.tsv','T260',7],
  )
  if (hasCrossingControls(edition)) sources.push(['fixtures/T355/animation-timing.tsv','T355',1])
  if (hasNavalControls(edition)) sources.push(['fixtures/T375/animation-timing.tsv','T375',6])
  if (hasProductionControls(edition)) sources.push(['fixtures/T388/animation-timing.tsv','T388',2])
  if (hasEventControls(edition)) sources.push(['fixtures/T403/animation-timing.tsv','T403',1])
  for (const [source, stage, count] of sources) {
    const presence = source.includes('-presence.')
    const clip = source.includes('animation-')
    const list = presence ? 'stat_in' : 'read_in'
    const fields = clip ? 'frame_count duration_seconds' : 'bone_count'
    for (const row of table(source, `vpath provider ${list} version ${fields}`, count)) {
      const { vpath, provider, at } = row
      checkedPath(vpath, at)
      const item = evidence.get(vpath)
      requireFact(item?.provider === provider && provider.endsWith('.scd') && item.family === (clip ? 'sca' : 'scm'),
        `${at} unmatched measurement`)
      const events = [...item.events.values()]
      const cases = events.filter(e => stage === 'base' ? base.includes(e.tag) : e.tag === stage)
      const loads = events.filter(e => e.data)
      requireFact(cases.length && presence === !cases.some(e => e.data), `${at} wrong access class`)
      const tests = cases.filter(e => presence || e.data).map(e => ['T23', 'T40', 'T47', 'T136', 'T137', 'T162', 'T166', 'T167', 'T168', 'T169', 'T170', 'T188', 'T217', 'T218', 'T221', 'T224', 'T232', 'T233', 'T237', 'T245', 'T259', 'T260', 'T355', 'T375', 'T388', 'T403', 'T445', 'T470', 'T474'].includes(stage) ? e.seat : e.tag)
      sameSet(row[list].split(','), new Set(tests), at)
      if (stage !== 'base') requireFact(events[0].tag === stage, `${at} duplicate prior path`)
      if (stage === 'D04' || stage === 'D07') {
        for (const check of stage === 'D04' ? ['D04', 'D07'] : ['D07']) {
          requireFact(loads.filter(e => e.tag === check).length === 4, `${at} missing ${check} seat read`)
        }
      }
      const version = uint(row.version, at, 5, 5)
      const shape = clip
        ? { frame_count: uint(row.frame_count, at, 2, 65535), duration_seconds: exactDuration(row.duration_seconds, at) }
        : { bone_count: uint(row.bone_count, at, 1, 65535) }
      const file = { source, role: loads.length ? 'load' : 'stat', version, ...shape }
      if (presence && loads.length) file.promotion = loads[0].tag
      unique(files, vpath, file, at)
    }
  }
}

export function resources(table, desktop = original, edition) {
  const evidence = traceAccess(table, desktop, edition)
  const files = textures(table, evidence, desktop)
  models(table, files, evidence, edition)
  const source = 'fixtures/T02/registry.tsv'
  const registry = table(source, 'ordinal class identifier', 5334)
  const props = new Set()
  const meshes = new Set()
  for (const [index, row] of registry.entries()) {
    requireFact(uint(row.ordinal, row.at) === index, `${row.at} incorrect ordinal`)
    if (row.class === 'prop') props.add(row.identifier)
    if (row.class === 'mesh') meshes.add(row.identifier)
  }
  requireFact(registry[4940].identifier === wreck && registry[4940].class === 'prop' &&
    registry.filter(r => r.identifier === wreck).length === 1 && ['T01', 'T02', 'T03'].every(tag =>
      evidence.get(wreck)?.events.get(tag)?.data), 'missing wreckage registration or read')
  unique(files, wreck, { source, role: 'load', ordinal: 4940, authored: ['RECLAIMABLE'],
    registered: ['RECLAIMABLE', 'OBSTRUCTSBUILDING'] }, source)

  const catalog = new Map()
  for (const { vpath, family, provider, events } of evidence.values()) {
    const access = [...events.values()]
    const role = access.some(e => e.data) ? 'load' : 'stat'
    const file = files.get(vpath)
    if (provider.endsWith('.nx2')) requireFact(!file, `retained provider shadowed at ${vpath}`)
    else requireFact(file && file.role === role, `missing or inconsistent source at ${vpath}`)
    const entry = { vpath, family, provider, role, ...file }
    entry.observed = [...new Set(access.map(e => e.tag))]
    entry.loads = [...events].filter(([, e]) => e.data).map(([key]) => key).sort()
    for (const key of entry.loads) {
      const { request } = events.get(key)
      if (!request) continue
      requireFact(meshes.has(request), `${key} unknown mesh ID`)
      entry.requests ??= []
      entry.requests.push({ test: key, mesh: request })
    }
    catalog.set(vpath, entry)
  }
  return { catalog, evidence, props }
}
