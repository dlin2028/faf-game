import assert from 'node:assert/strict'

export const ordinary = ['checksum','missingMesh','selector','aiFault','preferences','discardedObject',
  'locationLookup','otherFault','otherWarning']
export const ai = ['location','main','naval','category','disband','repair','start','transport']
export const detail = [...ai,'adjacent','separated','discarded','preferences','selector','mesh','routine','other']
export const caches = { 'Naval Area':'navalCache', 'Expansion Area':'expansion',
  'Large Expansion Area':'large', 'Rally Point':'rally' }

function warning(row,stack) {
  if (/ACU kill detected/.test(row)) return 'kill'
  if (/GetLocationCoords'/.test(row)) return 'location'
  if (/Invalid location - MAIN\b/.test(row)) return 'main'
  if (/Invalid location - Naval Area\b/.test(row)) return 'naval'
  if (/GetNumCategoryUnits'/.test(row)) return 'category'
  if (/PlatoonDisband'/.test(row)) return 'disband'
  if (/string expected but got nil/.test(row) && /\bEngineerTryRepair\b/.test(stack)) return 'repair'
  if (/No buildLocation or whatToBuild/.test(row)) return 'start'
  if (/ABORTING LOAD/.test(row)) return 'transport'
  if (/Failed to run OnAdjacentTo\b/.test(row)) return 'adjacent'
  if (/Failed to run OnNotAdjacentTo\b/.test(row)) return 'separated'
  if (/Game object has been discarded/.test(row)) return 'discarded'
  if (/GetPreference'/.test(row)) return 'preferences'
  if (/Bone name .*unknown|misses bone|bone .*not found/i.test(row)) return 'selector'
  if (/Could not load mesh|SetMesh gave error/i.test(row)) return 'mesh'
  if (/Preferences file is not found|PROPS NUM/.test(row)) return 'routine'
  return 'other'
}

export function classify(log,role,notices) {
  assert(['server','reader'].includes(role) && typeof log==='string' && log.length)
  const lines=log.split(/\r?\n/)
  const totals=notices(log)
  const events=[]
  const intervals=new Set()
  const counts={ total:0,firstKill:'-',kills:0,defeats:0,locationIntervals:0,earlyLocations:0,
    earlyDisbands:0,separatedAfterStats:role==='server' ? 0 : '-',nonUebAdjacency:0 }
  for(const kind of detail) counts[kind]=0
  for(const key of ordinary) counts['trial_'+key]=0
  for(const key of Object.values(caches)) counts[key]='-'
  let kill='-',defeat='-',stats=false
  for (const [i,row] of lines.entries()) {
    const line=i+1
    let kind,group='-',value='-'
    if (/^warning:/i.test(row)) {
      let end=i+1
      while(end<lines.length && /^[ \t]/.test(lines[end])) end++
      const stack=lines.slice(i+1,end).join('\n')
      kind=warning(row,stack)
      const block=notices(row+'\n'+stack)
      const groups=Object.keys(block)
      assert(groups.length===1 && ordinary.includes(groups[0]) && block[groups[0]]===1)
      group=groups[0]
      counts['trial_'+group]++
      counts.total++
      counts[kind==='kill' ? 'routine' : kind]++
      if(kind==='kill'){
        if(!counts.kills) counts.firstKill=line
        counts.kills++
        kill=line
      }
      if(kind==='location'){
        if(kill==='-') counts.earlyLocations++
        else intervals.add(kill)
      }
      if(kind==='disband' && kill==='-') counts.earlyDisbands++
      if(kind==='adjacent' || kind==='separated'){
        value=/\bEntity ueb\d+\b/i.test(row) ? 'ueb' : 'other'
        if(value==='other') counts.nonUebAdjacency++
        if(kind==='separated' && stats) counts.separatedAfterStats++
      }
    } else {
      const result=/^info: server: Test([1-8]): (victory|defeat|draw)\b/.exec(row)
      const cache=/^debug: Caching (\d+) markers of type (.+)!/.exec(row)
      if(role==='server' && result) {
        kind=result[2]
        value=Number(result[1])
        if(kind==='defeat'){
          defeat=line
          counts.defeats++
        }
      } else if(role==='server' && /^info: server: Army stats:/.test(row)) {
        kind='stats'
        stats=true
      } else if(cache && Object.hasOwn(caches,cache[2])){
        kind=caches[cache[2]]
        value=Number(cache[1])
        counts[kind]=counts[kind]==='-' ? String(value) : counts[kind]+','+value
      } else continue
    }
    const ordered=ai.includes(kind)
    events.push({line,kind,group,value,previousKill:ordered ? kill : '-',previousDefeat:ordered ? defeat : '-'})
  }
  counts.locationIntervals=intervals.size
  for(const key of ordinary) assert.equal(counts['trial_'+key],totals[key]??0)
  assert.equal(counts.total,Object.values(totals).reduce((a,b)=>a+b,0))
  return {counts,events}
}
