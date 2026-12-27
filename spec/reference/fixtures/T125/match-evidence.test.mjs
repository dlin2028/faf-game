import { strict as assert } from 'node:assert'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const fixtures = new URL('../', import.meta.url)
const text = url => readFileSync(url, 'utf8').replaceAll('\r\n','\n')
const sha = data => hash('sha256', data)
const eq = assert.deepEqual
const list = s => s === '-' ? [] : s.split(',')
const csv = a => a.join(',') || '-'
const bit = b => b ? '1' : '0'
const pick = (row, names) => names.split(' ').map(k => row[k])
const controls = {BB:'B', JB:'C', BJ:'H', JJ:'S'}
const variants = ['PB','NB','BP','BN','PJ','NJ','JP','JN']
const runs = [...Object.keys(controls), ...variants]
const donor = run => run.replace('P','B').replace('N','J')
function table(name) {
  const file = name.includes('/') ? new URL(name+'.tsv', fixtures) : new URL('match-'+name+'.tsv', import.meta.url)
  const [keys,...rows] = text(file).trimEnd().split('\n').map(s => s.split('\t'))
  eq(keys.length, new Set(keys).size)
  return rows.map(values => {
    eq(values.length, keys.length)
    assert(values.every(Boolean))
    return Object.fromEntries(keys.map((key,i) => [key,values[i]]))
  })
}
function index(name) {
  const rows = table(name)
  eq(rows.map(r => r.run), runs)
  return Object.fromEntries(rows.map(r => [r.run,r]))
}
const trials = index('trials'), inputs = index('inputs'), streams = index('streams')
const events = Object.groupBy(table('events'), e => e.run)
const warnings = table('warnings')
const delays = table('delays'), history = table('T117/delays')
const pairs = table('pairs'), windows = table('windows')
const compared = pairs.filter(p => p.status !== 'unobserved')
const id = p => p.left+'/'+p.right
const ages = (k,i) => controls[k] ? history[i][controls[k]] : delays[i]?.[k] ?? '-'
const seats = ['1','2','3','4','5','6','7','8']

test('Each installation has a unique ship, manifest and seal and matches its six actor runs', () => {
  const receipts = table('receipts')
  eq(receipts.map(r=>r.label),['method','match','program','prediction','inputs','audit','agreement','independent','review'])
  assert(receipts.every(r => /^[0-9a-f]{64}$/.test(r.sha256)))
  eq(receipts.find(r => r.label === 'method').sha256,sha(text(new URL('T125/method.md', fixtures))))
  const short = table('T125/actor-runs'), old = table('T122/actor-runs')
  for (const name of ['shipSha','manifestSha','sealSha']) eq(new Set(runs.map(k => inputs[k][name])).size,runs.length)
  for (const k of runs) {
    const a=inputs[k], s=streams[k]
    const growth = 12*'NJ'.includes(k[0])+8*'NJ'.includes(k[1])
    eq([+a.files,+a.shipBytes,+a.jointStart,+a.totalBytes],[6500,322812+growth,480+growth,3467217834+growth])
    eq(a.control,controls[k] ? '-' : donor(k))
    if (!controls[k]) eq(a.method,'125')
    eq(a.methodSha,sha(text(new URL('T'+a.method+'/method.md',fixtures))))
    const actors=(controls[k]?old:short).filter(r => r.code === (controls[k] ?? k))
    eq(actors.length,6)
    assert(actors.every(r => r.manifest === a.manifestSha && r.totalBytes === a.totalBytes))
    for (const [name,value] of Object.entries({...a,...s})) if (name.endsWith('Sha')) assert.match(value,/^[a-f0-9]{64}$/)
    eq(a.headerSha,inputs.BB.headerSha)
    eq(s.registrySha,streams.BB.registrySha)
    eq(s.registrations,'5334')
    assert(+s.urs0201 && +s.ura0104 && +s.xea0306)
  }
})

test('The four reused controls keep the T117 streams, results, warnings and positions', () => {
  for (const [name,rows] of Object.entries({inputs,streams,trials})) {
    const reference=table('T117/'+name).filter(r=>Object.values(controls).includes(r.run))
    eq(reference.map(r=>r.run).sort(),Object.values(controls).sort())
    for (const r of reference) {
      const key = Object.keys(controls).find(k => controls[k] === r.run)
      const current = rows[key]
      for (const col of Object.keys(r)) if (col !== 'run' && col in current) eq(current[col],r[col],key+' '+col)
      if (name==='trials') {
        eq(csv(events[key].map(e => e.army)),r.order)
        eq(csv(seats.map(n => events[key].find(e => e.army===n).beat)),r.beats)
      }
    }
  }
  const selectors=table('T117/selector-order'), old=table('T117/warnings')
  for (const w of warnings.filter(w => controls[w.run])) {
    const k=controls[w.run]
    const ref=old.find(r => r.run===k && r.role===w.role)
    for (const col in ref) if (col!=='run' && col!=='selectorSha') eq(w[col],ref[col])
    eq(w.selectors,selectors.find(r=>r.run===k).selectors)
    eq(sha(list(w.selectors).join('\n')),ref.selectorSha)
  }
  eq(runs.filter(k=>trials[k].summaryWinners!==trials[k].winners),['BB','JJ'])
})

test('Event order preserves ties, exact results, army times, production counts and the winning team', () => {
  eq(Object.keys(events),runs)
  for (const run of runs) {
    const t=trials[run], log=events[run]
    eq(log.map(e=>e.army).sort(),seats)
    eq(log.map(e=>+e.position),[1,2,3,4,5,6,7,8])
    for (const [i,e] of log.entries()) {
      assert(['victory 10','defeat -10'].includes(e.result))
      assert(+e.beat>=+(log[i-1]?.beat ?? 0) && +e.beat<=+t.end)
    }
    const won=log.filter(e=>e.result==='victory 10')
    eq(csv(won.map(e=>e.army).sort()),t.winners)
    assert(won.length && won.every(e=> +e.beat===t.end-30 && +t.team===2+(e.army-1)%2))
    eq(t.end,t.last)
    eq(t.absent,'-')
    eq(list(t.built).length,8)
    assert(list(t.built).every(n=>/^\d+$/.test(n)))
  }
  eq(pick(trials.NB,'end team winners'),['44167','2','3,5'])
  eq(pick(trials.NJ,'end team winners'),['33583','3','4,6'])
  eq(events.BN.map(e=>[e.beat,e.army,e.result]),events.BJ.map(e=>[e.beat,e.army,e.result]))
})

test('Both warning logs retain all categories and failed selector names in observed order', () => {
  eq(warnings.map(w=>[w.run,w.role]),runs.flatMap(k=>[[k,'server'],[k,'reader']]))
  for (const w of warnings) {
    const total=names=>pick(w,names).reduce((n,x)=>n+Number(x),0)
    eq(+w.total,total('preferences discarded selector aiFault location otherFault otherWarning'))
    eq(+w.otherWarning,total('appData installed blueprints remaining'))
    const names=list(w.selectors)
    eq(names.length,+w.selector)
    eq(names.filter(s=>s==='CannonBarrel_L').length,+w.slot32)
    eq(names.filter(s=>s==='AA_Barrel_L02').length,+w.slot38)
    eq([+w.slot32,+w.slot38],[...w.run].map(choice=>'BP'.includes(choice)?2:0))
    assert.match(w.orderSha,/^[0-9a-f]{64}$/)
    eq(w.selectors,warnings.find(r=>r.run===w.run).selectors)
  }
})

function commandHash(n) {
  const bytes=Buffer.alloc(4+7*n)
  bytes.set([1,4,0,0])
  bytes.fill(Buffer.from([0,7,0,1,0,0,0]),4)
  return sha(bytes)
}
test('Strict coverage distinguishes recorded Advances, scheduled reports and reader shutdown', () => {
  eq(Object.keys(delays[0]),['beat',...variants])
  eq(delays.length,Math.max(...variants.map(k=>+trials[k].checks)))
  assert(delays.every((r,i)=>+r.beat===i*50))
  for (const k of runs) {
    const t=trials[k], s=streams[k]
    eq(+t.states,+t.last+1)
    eq(+t.checks,Math.ceil(t.states/50))
    eq(+t.suffix,t.advances-t.last)
    assert(+t.suffix>=1 && +t.suffix<=99)
    eq(s.checkSha,s.readerCheckSha)
    eq(+t.frames,+t.states+2)
    eq(pick(t,'unequalStates unequalChecks laterStates laterChecks'),['0','0','2','0'])
    eq(pick(t,'coverage strict outcome combined recordedStrict recordedOutcome'),Array(6).fill('1'))
    eq(pick(t,'missing extra duplicates outOfOrder wrong timing reasons discrepancies'),Array(8).fill('-'))
    eq(list(s.later).length,2)
    eq(s.laterChecks,'-')
    assert.match(s.lastCheck,/^[a-f0-9]{32}$/)
    for (const digest of [s.lastState,...list(s.later)]) assert.match(digest,/^[a-f0-9]{16}$/)
    eq(inputs[k].commandsSha,commandHash(+t.advances))
    eq(+s.recordingBytes,3591+7*t.advances+23*t.reports)
    const lags=[]
    for (let i=0;i<(controls[k]?history:delays).length;i++) {
      const value=ages(k,i)
      if (i>=t.checks) { eq(value,'-'); continue }
      const lag=Number(value)
      assert(Number.isInteger(lag) && lag>=0 && lag<=127 && i*50+lag<t.advances)
      if (i) assert(lag>=lags.at(-1)-50)
      lags.push(lag)
    }
    eq(lags[0],0)
    eq(lags.length,+t.checks)
    eq(+t.reports,lags.length)
    eq(pick(t,'min max onBeat').map(Number),[0,Math.max(...lags),lags.filter(x=>x===0).length])
    eq(+t.lastReport,50*(lags.length-1))
    for (const [beat,field] of [[21600,'prior21600'],[27000,'prior27000'],[+t.lastReport,'lastPrior']]) eq(+t[field],beat+lags[beat/50])
    for (const [field,n,stride,width] of [['state',t.states,1,19],['readerState',t.frames,1,19],['check',t.checks,50,35]]) {
      let bytes=0
      for (let i=0;i<n;i++) bytes+=width+String(i*stride).length
      eq(+s[field+'Bytes'],bytes)
    }
    eq(s.readerCheckBytes,s.checkBytes)
  }
})

function expand(ranges, step, through) {
  const values=[]
  for (const item of list(ranges)) {
    assert.match(item,/^\d+(?:-\d+)?$/)
    const [lo,hi=lo]=item.split('-').map(Number)
    assert(lo>=0 && hi>=lo && hi<=through && !(lo%step) && !(hi%step))
    if (values.length) assert(lo>values.at(-1)+step)
    for (let n=lo;n<=hi;n+=step) values.push(n)
  }
  return values
}
const live = p => windows.find(w=>id(w)===id(p) && w.window==='live')
const oldSlot = c => 'BP'.includes(c)

test('All six pairs on each edge retain their scheduled split, exact intervals and separate failed predictions', () => {
  const design=[]
  for (const [slot,fixed,first] of [[32,'B',21518],[32,'J',21518],[38,'B',25500],[38,'J',26972]]) {
    const code = c => slot===32 ? c+fixed : fixed+c
    for (const [x,y] of ['BP','BN','BJ','PN','PJ','NJ']) {
      const split=oldSlot(x)!==oldSlot(y)
      design.push([slot,fixed,code(x),code(y),split?first:'-',split?50*Math.ceil(first/50):'-'].map(String))
    }
  }
  eq(pairs.map(p=>pick(p,'slot fixed left right expectedState expectedCheck')),design)
  eq(pairs.filter(p=>p.status==='unobserved').map(id),pairs.filter(p=>!trials[p.left]||!trials[p.right]).map(id))
  eq(windows.map(w=>[id(w),w.window]),compared.flatMap(p=>['21600','27000','live'].map(h=>[id(p),h])))
  const outcomes=table('outcomes')
  eq(outcomes.map(id),compared.map(id))
  for (const [i,p] of compared.entries()) {
    const a=trials[p.left], b=trials[p.right], x=streams[p.left], y=streams[p.right]
    const through=Math.min(a.last,b.last), w=live(p), o=outcomes[i], failed=[]
    eq(+p.through,through)
    eq(pick(p,'sameSetup sameCommands unknown unobserved'),['1','1','-','-'])
    eq(p.commandPrefixSha,commandHash(through))
    for (const u of windows.filter(u=>id(u)===id(p))) {
      const stop=u.window==='live'?through:Math.min(through,+u.window)
      eq(+u.through,stop)
      eq(u.reached,'1')
      for (const [name,step,recovered] of [['state',1,'recovered'],['check',50,'recoveredChecks']]) {
        const cap=name==='state'?'State':'Check', label=u.window+'-'+name, target=p['expected'+cap]
        const actual=expand(u[name+'Ranges'],step,stop), restored=expand(u[name+'Returns'],step,stop)
        eq(actual.length,+u[name+'s'])
        eq(restored.length,+u[recovered])
        eq(actual,expand(w[name+'Ranges'],step,through).filter(n=>n<=stop))
        const joined=[...actual,...restored].sort((a,b)=>a-b)
        eq(joined.length,actual.length?Math.floor((stop-actual[0])/step)+1:0)
        assert(joined.every((n,j)=>n===actual[0]+step*j))
        const start=Number(target)<=stop?+target:undefined
        if (actual[0]!==start) failed.push(label+'-first')
        if (actual[0]!==start || restored.length) failed.push(label+'-intervals')
        const shared=Math.floor(stop/step)+1
        if (u.window==='live') {
          const left=a[name+'s']-shared, right=b[name+'s']-shared
          eq([+p['left'+cap+'s'],+p['right'+cap+'s']],[left,right])
          eq(x[name+'Sha']===y[name+'Sha'],!actual.length && !left && !right)
        }
        if (u.window==='21600') {
          const key='prefix'+cap+'Sha'
          eq(inputs[p.left][key]===inputs[p.right][key],!actual.length)
        }
      }
    }
    const equalLive=a.end===b.end && !+w.states && !+w.checks
    eq(p.sameHistory,bit(equalLive))
    const l=events[p.left], r=events[p.right]
    const change=field=>seats.filter(k=>l.find(e=>e.army===k)[field]!==r.find(e=>e.army===k)[field])
    const builds=seats.filter(k=>list(a.built)[k-1]!==list(b.built)[k-1])
    eq(pick(o,'paired leftOnly rightOnly neither'),['8','-','-','-'])
    eq(pick(o,'changedResults changedTimes changedBuilds'),[change('result'),change('beat'),builds].map(csv))
    const flags = {
      end:a.end===b.end, results:o.changedResults==='-',
      order:l.every((e,j)=>e.army===r[j].army && e.result===r[j].result),
      times:o.changedTimes==='-' && l.every((e,j)=>e.beat===r[j].beat),
      builds:!builds.length, team:a.team===b.team, winners:a.winners===b.winners
    }
    eq(pick(o,'sameEnd sameOrder sameTimes sameTeam sameWinners'),[flags.end,flags.order,flags.times,flags.team,flags.winners].map(bit))
    eq(p.sameTerminal,bit(Object.values(flags).every(Boolean)))
    eq(o.sameStats,p.sameTerminal)
    for (const f of ['Sync','Lanes','ContentOrder','PhysicalOrder']) {
      const column=f[0].toLowerCase()+f.slice(1)+'Sha'
      eq(o['same'+f],bit(x[column]===y[column]))
    }
    eq(+o.laterStateDifferences,list(x.later).filter((v,j)=>v!==list(y.later)[j]).length)
    eq(o.laterCheckDifferences,'0')
    if (donor(p.left)===donor(p.right)) {
      if (!equalLive) failed.push('entire-live-history')
      for (const [field,ok] of Object.entries(flags)) if (!ok) failed.push('terminal-'+field)
    }
    eq(p.failures,csv(failed),id(p))
    eq(p.status,failed.length?'failed':'matched')
  }
  eq(pairs.filter(p=>p.status==='failed').map(id),['NB/JB','NJ/JJ','BN/BJ','JN/JJ'])
  eq(pick(live({left:'BN',right:'BJ'}),'stateRanges checkRanges stateReturns checkReturns'),['25500-25511','25500','25512-47027','25550-47000'])
})

test('Delivery movements, changed payloads and Advance suffixes are independent comparisons', () => {
  const reports=table('reports')
  eq(reports.map(id),compared.map(id))
  for (const [i,d] of reports.entries()) {
    const p=compared[i], a=trials[p.left], b=trials[p.right]
    const changed=expand(live(p).checkRanges,50,+p.through), moved=[]
    const count=Math.floor(p.through/50)+1
    for (let j=0;j<count;j++) if (ages(p.left,j)!==ages(p.right,j)) moved.push(j*50)
    eq(pick(d,'leftOnly rightOnly neither'),['-','-','-'])
    eq([+d.common,+d.laterLeft,+d.laterRight],[count,a.reports-count,b.reports-count])
    const altered=new Set(changed)
    for (const [name,beats] of [['Moved',moved],['Changed',changed],['Both',moved.filter(n=>altered.has(n))]]) {
      eq([d[name.toLowerCase()],d['first'+name],d['last'+name]],[beats.length,beats[0]??'-',beats.at(-1)??'-'].map(String))
    }
    eq([+d.leftSuffix,+d.rightSuffix],[a.advances-p.through,b.advances-p.through])
    eq([+d.leftExtra,+d.rightExtra],[Math.max(0,a.advances-b.advances),Math.max(0,b.advances-a.advances)])
    eq(d.sameRecording,bit(streams[p.left].recordingSha===streams[p.right].recordingSha))
    if (moved.length || changed.length || a.advances!==b.advances) eq(d.sameRecording,'0')
    if (donor(p.left)===donor(p.right)) assert(moved.length>0)
  }
  eq(ages('BJ',510),'3')
  eq(ages('BN',510),'5')
})

test('All twelve complete games retain the strict verdicts, report movements and measured totals', () => {
  const total=(rows,key)=>rows.reduce((sum,row)=>sum+Number(row[key]),0)
  eq([runs.length,compared.length,windows.length],[12,24,72])
  const counts=['states','checks','advances','reports','frames','laterStates']
  eq(counts.map(field=>total(Object.values(trials),field)),[529608,10598,529700,10598,529632,24])
  assert(runs.every(k=>+trials[k].end<112000))
  eq(new Set(runs.map(k=>streams[k].recordingSha)).size,12)
  for (const [role,n] of [['server',4748],['reader',4770]]) {
    const rows=warnings.filter(w=>w.role===role)
    eq([total(rows,'total'),total(rows,'selector')],[n,68])
  }
  const reports = table('reports')
  const matches = reports.filter(r=>donor(r.left)===donor(r.right))
  eq(matches.map(r=>[id(r),+r.moved,+r.changed]),[
    ['BB/PB',713,0],['NB/JB',819,453],['BJ/PJ',634,0],['NJ/JJ',585,241],
    ['BB/BP',726,0],['BN/BJ',772,1],['JB/JP',791,0],['JN/JJ',438,3]
  ])
})

test('Slot 32 diverges through the earlier end and both slot 38 trials regain equality', () => {
  const outcomes=table('outcomes')
  const window=(key,h)=>windows.find(w=>id(w)===key && w.window===h)
  for (const key of ['NB/JB','NJ/JJ']) {
    eq(pick(window(key,'21600'),'states checks'),['83','2'])
    eq(pick(window(key,'27000'),'states checks'),['5483','110'])
    const w=window(key,'live')
    eq(w.stateRanges,'21518-'+w.through)
    eq(w.checkRanges,'21550-'+50*Math.floor(w.through/50))
    const o=outcomes.find(r=>id(r)===key)
    eq([o.changedTimes,o.changedBuilds],[csv(seats),csv(seats)])
  }
  for (const key of ['BN/BJ','JN/JJ']) {
    const [x,y]=key.split('/')
    eq(pick(window(key,'21600'),'states checks'),['0','0'])
    eq(pick(window(key,'27000'),'states checks'),key==='BN/BJ'?['12','1']:['29','1'])
    eq(pick(pairs.find(p=>id(p)===key),'sameHistory sameTerminal'),['0','1'])
    const fields='lastState lastCheck later syncSha lanesSha'
    eq(pick(streams[x],fields),pick(streams[y],fields))
    assert.notEqual(streams[x].readerStateSha,streams[y].readerStateSha)
    assert.notEqual(streams[x].readerCheckSha,streams[y].readerCheckSha)
  }
  eq(pick(window('JN/JJ','live'),'stateRanges checkRanges stateReturns checkReturns'),
    ['26972-27028,28793-28868','27000,28800-28850','27029-28792,28869-36031','27050-28750,28900-36000'])
})
