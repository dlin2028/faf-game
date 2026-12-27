// Synthetic observation predicates only. They neither launch nor contact anything.
import assert from 'node:assert/strict'

const seats = ['host','guest']
const identity = {host:['North',101], guest:['South',202]}
const original = 'ForgedAlliance.exe'
const candidate = 'main_x64.exe'
const map = 'scmp_012'
const diagnostic = 'FAF game version 3840 (game data), sim fixes 0x1F (game version)'

function fields(value, keys) {
  assert.equal(Object.getPrototypeOf(value),Object.prototype)
  assert.deepEqual(Object.keys(value).sort(),keys.sort())
}

function port(value) {
  assert(Number.isInteger(value) && value > 0 && value <= 65535, 'local port')
  return value
}

function endpoint(value) {
  assert.equal(typeof value,'string')
  const n = port(Number(value.slice('127.0.0.1:'.length)))
  assert.equal(value,'127.0.0.1:'+n)
  return n
}

// Classifications are inputs. No init, PE resource, file or command-line access.
export function wrapperChoice(input) {
  fields(input,['initClass','present','legacy'])
  const {initClass,present,legacy} = input
  assert(['ordinary','absent','unrecognized','develop'].includes(initClass))
  assert.equal(typeof present,'boolean')
  assert(Array.isArray(legacy) && legacy.every(x=>typeof x === 'string'))
  return initClass === 'develop' && present && legacy.includes('fafdevelop') ? candidate : original
}

// A report about the in-game application route. Values are synthetic labels,
// never launch arguments, credentials, service messages or PE contents.
export function checkApplication(a) {
  fields(a,['action','proposedMod','mapObserved','gameKnown','lobby','phase',
    'identityVerified','handoff','resolvedInit','assignment','verifiedRevision'])
  const host = a.action==='FafOnline_Host' && a.mapObserved===true
  const join = a.action==='FafOnline_Join' && a.gameKnown===true
  if ((!host && !join) || a.lobby!=='signed-in' || a.identityVerified!==true ||
      !['idle','failed'].includes(a.phase) || a.proposedMod!=='faf') return 'request-ineligible'
  if (a.handoff!==null) {
    fields(a.handoff,['officialVerified','files'])
    if (a.handoff.officialVerified!==true || a.handoff.files!=='faf') return 'request-ineligible'
  }
  const basename = a.resolvedInit.toLowerCase()
  const named = basename==='init_faf.lua'
  const inferred = basename==='init.lua' && a.handoff!==null
  if (!named && !inferred) return 'request-ineligible'
  if (!named || a.assignment!=='faf') return 'assignment-init-mismatch'
  if (a.verifiedRevision!==3840) return 'unverified-revision'
  return 'synthetic-app-preconditions'
}

// Independent model of two RPC observations and two corresponding game frames.
// A local direct trial has no such RPC observations.
export function checkAdapterPair(pair) {
  fields(pair,['host','guest'])
  const toGuest = pair.host[1][2][0]
  const toHost = pair.guest[1][2][0]
  assert.notEqual(endpoint(toGuest),endpoint(toHost))
  assert.deepEqual(pair,{
    host: [['connectToPeer',...identity.guest,true],['ConnectToPeer','TTI',[toGuest,...identity.guest]]],
    guest: [['joinGame',...identity.host],['JoinGame','TTI',[toHost,...identity.host]]]
  })
  return 'synthetic-adapter-shapes'
}

export function callback(name,types,args) {
  assert(Array.isArray(args))
  const [a,b,c,d,e] = args
  switch (name) {
    case 'CreateLobby':
      assert(a===0 || a===1)
      assert.deepEqual([types,args],['IITII',[a,port(b),...(d===101 ? identity.host : identity.guest),1]])
      return [name,a!==0,'UDP',b,c,String(d),'<traversal>',e]
    case 'HostGame':
      assert.deepEqual([types,args],['T',[map]])
      return [name,'GPGNetGame','/maps/'+map+'/'+map+'_scenario.lua']
    case 'JoinGame':
    case 'ConnectToPeer':
      endpoint(a)
      assert.deepEqual([types,args],['TTI',[a,...(name==='JoinGame' ? identity.host : identity.guest)]])
      return name==='JoinGame' ? [name,a,false,b,String(c)] : [name,a,b,String(c)]
    case 'DisconnectFromPeer':
      assert(a===101 || a===202)
      assert.deepEqual([types,args],['I',[a]])
      return [name,String(a)]
    default: throw Error('outside desktop projection')
  }
}

function validatePair(s) {
  fields(s,['synthetic','route','candidate','host','guest','session','events','finish'])
  assert.equal(s.synthetic,true)
  assert.equal(s.route,'direct-local')
  assert(seats.includes(s.candidate))
  const mode = s.host.mode
  assert(mode===0 || mode===1)
  for (const role of seats) {
    const {tcp,udp} = s[role]
    endpoint(tcp)
    endpoint(udp)
    assert.deepEqual(s[role],{
      child: role===s.candidate ? candidate : original, identityVerified:true,
      mod:'faf', revision:3840, data:'verified-original', permitted:true, start:'fresh',
      controlOptions:['/gpgnet'], mode, tcp, udp
    })
  }
  assert.notEqual(s.host.tcp,s.guest.tcp)
  assert.notEqual(s.host.udp,s.guest.udp)
  assert.deepEqual(s.session,{
    diagnostic, forced:false, fixOptionPresent:false, peerVerified:true,
    sameRoster:true, sameSettingsAndSeed:true, sameMap:map, sourcesVerified:true,
    isolationVerified:true
  })
  return mode
}

function checkEvents(s,mode) {
  assert(Array.isArray(s.events))
  const phase = { host:'initial',guest:'initial' }
  const results = { host:new Map(),guest:new Map() }
  const both = (...allowed) => seats.every(role=>allowed.includes(phase[role]))
  for (const row of s.events) {
    assert(Array.isArray(row))
    const [role,direction,command,types,args] = row
    assert(seats.includes(role))
    const peer = role==='host' ? 'guest' : 'host'
    const [label,id] = identity[role]
    const match = (...expected) => assert.deepEqual(row,[role,...expected])
    if (direction==='toGame') callback(command,types,args)
    if (command==='DisconnectFromPeer') throw Error('peer lost')
    switch (phase[role]) {
      case 'initial':
        match('fromGame','GameState','T',['Idle'])
        phase[role]='idle'
        break
      case 'idle':
        match('toGame','CreateLobby','IITII',[mode,endpoint(s[role].udp),label,id,1])
        phase[role]='creating'
        break
      case 'creating':
        match('fromGame','GameState','T',['Lobby'])
        phase[role]=role==='host' ? 'lobby' : 'waiting'
        break
      case 'lobby':
        match('toGame','HostGame','T',[map])
        phase[role]='waiting'
        break
      case 'waiting':
        assert(both('waiting','connecting'),'lobbies not ready')
        match('toGame',role==='guest' ? 'JoinGame' : 'ConnectToPeer','TTI',[s[peer].udp,...identity[peer]])
        phase[role]='connecting'
        break
      case 'connecting':
        assert(both('connecting','linked'),'incomplete directives')
        match('fromGame','EstablishedPeer','T',[String(identity[peer][1])])
        phase[role]='linked'
        break
      case 'linked':
        assert(both('linked','ready'),'unconfirmed peer')
        match('observation',mode===0 ? 'human-ready' : 'auto-ready')
        phase[role]='ready'
        break
      case 'ready':
        assert(both('ready','launching'),'missing independent readiness')
        match('fromGame','GameState','T',['Launching'])
        phase[role]='launching'
        break
      case 'launching':
        assert(both('launching','running'),'missing launch')
        match('observation','started')
        phase[role]='running'
        break
      case 'running': {
        assert(both('running','ended'),'missing live session')
        const seen = results[role]
        if (seen.size===2) {
          match('fromGame','GameEnded','',[])
          phase[role]='ended'
          break
        }
        const [army,result] = args
        match('fromGame','GameResult','IT',[army,result])
        assert((army===1 || army===2) && !seen.has(army),'army ordinal')
        assert(['victory 10','defeat -10'].includes(result),'unsupported result')
        seen.set(army,result)
        break
      }
      default: throw Error('event after end')
    }
  }
  assert(both('ended'),'incomplete projection')
  assert.deepEqual(results.host,results.guest)
  assert.notEqual(results.host.get(1),results.host.get(2))
}

function checkFinish(f) {
  const {hostEnd,reports} = f
  assert(Number.isSafeInteger(hostEnd) && hostEnd>=150,'insufficient duration')
  assert.deepEqual(f,{
    hostEnd,guestEnd:hostEnd,normalBoth:true,disconnected:false,
    recordingsVerified:true,desync:false,cap:false,reports
  })
  assert(Array.isArray(reports))
  assert.equal(reports.length,1+Math.floor(hostEnd/50))
  for (let i=0; i<reports.length; i++) assert.deepEqual(reports[i],[i*50,true])
  return {checks:reports.length,lastBeat:(reports.length-1)*50}
}

export function review(s) {
  const mode = validatePair(s)
  checkEvents(s,mode)
  return {
    kind:mode===0 ? 'synthetic-custom-complete' : 'synthetic-auto-control',
    candidate:s.candidate, ...checkFinish(s.finish), genuineClient:false, liveInterop:false
  }
}
