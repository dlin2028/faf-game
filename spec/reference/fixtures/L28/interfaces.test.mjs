import assert from 'node:assert/strict'
import test from 'node:test'
import { wrapperChoice, checkApplication, checkAdapterPair, callback, review } from './interfaces.mjs'

// Entirely fictional role labels and endpoints. No launch or external services.
const north = '127.0.0.1:34001'
const south = '127.0.0.1:34002'
const observed = 'FAF game version 3840 (game data), sim fixes 0x1F (game version)'
const engine = 'main_x64.exe'
const original = 'ForgedAlliance.exe'

function sample(candidate = 'host', mode = 0) {
  const seat = (role, tcp, udp) => ({
    child: role === candidate ? engine : original, identityVerified: true,
    mod: 'faf', revision: 3840, data: 'verified-original', permitted: true,
    start: 'fresh', controlOptions: ['/gpgnet'], mode, tcp, udp
  })
  const from = (role, name, types, ...args) => [role, 'fromGame', name, types, args]
  const to = (role, name, types, ...args) => [role, 'toGame', name, types, args]
  const ready = mode === 0 ? 'human-ready' : 'auto-ready'
  return {
    synthetic: true, route: 'direct-local', candidate,
    host: seat('host', '127.0.0.1:35001', north),
    guest: seat('guest', '127.0.0.1:35002', south),
    session: {
      diagnostic: observed, forced: false, fixOptionPresent: false,
      peerVerified: true, sameRoster: true, sameSettingsAndSeed: true,
      sameMap: 'scmp_012', sourcesVerified: true, isolationVerified: true
    },
    events: [
      from('host','GameState','T','Idle'),
      to('host','CreateLobby','IITII',mode,34001,'North',101,1),
      from('host','GameState','T','Lobby'),
      to('host','HostGame','T','scmp_012'),
      from('guest','GameState','T','Idle'),
      to('guest','CreateLobby','IITII',mode,34002,'South',202,1),
      from('guest','GameState','T','Lobby'),
      to('guest','JoinGame','TTI',north,'North',101),
      to('host','ConnectToPeer','TTI',south,'South',202),
      from('guest','EstablishedPeer','T','101'),
      from('host','EstablishedPeer','T','202'),
      ['guest','observation',ready], ['host','observation',ready],
      from('guest','GameState','T','Launching'),
      from('host','GameState','T','Launching'),
      ['host','observation','started'], ['guest','observation','started'],
      from('guest','GameResult','IT',1,'defeat -10'),
      from('host','GameResult','IT',2,'victory 10'),
      from('guest','GameResult','IT',2,'victory 10'),
      from('host','GameResult','IT',1,'defeat -10'),
      from('host','GameEnded',''), from('guest','GameEnded','')
    ],
    finish: {
      hostEnd: 225, guestEnd: 225, normalBoth: true, disconnected: false,
      recordingsVerified: true, desync: false, cap: false,
      reports: [[0,true],[50,true],[100,true],[150,true],[200,true]]
    }
  }
}

test('an ordinary init cannot select the alternate engine through the supplied decorator', () => {
  for (const initClass of ['ordinary','absent','unrecognized','develop']) {
    for (const present of [true,false]) {
      for (const legacy of [[], ['faf'], ['fafdevelop']]) {
        const expected = initClass === 'develop' && present && legacy[0] === 'fafdevelop'
        assert.equal(wrapperChoice({initClass, present, legacy}), expected ? engine : original)
      }
    }
  }
  assert.throws(() => wrapperChoice({initClass:'develop', present:'yes', legacy:['fafdevelop']}))
})

test('permitted in-game request, assignment and revision checks remain distinct', () => {
  const host = {
    action:'FafOnline_Host', proposedMod:'faf', mapObserved:true, gameKnown:false,
    lobby:'signed-in', phase:'idle', identityVerified:true, handoff:null,
    resolvedInit:'init_faf.lua', assignment:'faf', verifiedRevision:3840
  }
  const join = {...host, action:'FafOnline_Join', mapObserved:false, gameKnown:true, phase:'failed'}
  const handoff = {officialVerified:true, files:'faf'}
  const cases = [
    [host,'synthetic-app-preconditions'],[join,'synthetic-app-preconditions'],
    [{...host, resolvedInit:'INIT_FAF.LUA',handoff},'synthetic-app-preconditions'],
    [{...host, resolvedInit:'init.lua', handoff},'assignment-init-mismatch'],
    [{...join, resolvedInit:'init.lua'},'request-ineligible'],
    [{...join, handoff:{...handoff, officialVerified:false}},'request-ineligible'],
    [{...join, proposedMod:null},'request-ineligible'],
    [{...join, gameKnown:false},'request-ineligible'],
    [{...host, mapObserved:false},'request-ineligible'],
    [{...host, lobby:'signed-out'},'request-ineligible'],
    [{...join, identityVerified:false},'request-ineligible'],
    [{...host, phase:'running'},'request-ineligible'],
    [{...join, action:'FafOnline_JoinServer'},'request-ineligible'],
    [{...host, action:'FafOnline_HostServerGame'},'request-ineligible'],
    [{...join, resolvedInit:'init_fafdevelop.lua'},'request-ineligible'],
    [{...join, assignment:'fafdevelop'},'assignment-init-mismatch'],
    [{...join, verifiedRevision:'3840'},'unverified-revision'],
    [{...host, verifiedRevision:3841},'unverified-revision']
  ]
  for (const [input,verdict] of cases) assert.equal(checkApplication(input),verdict)
})

test('the adapter offer belongs to the host RPC, never to either game payload', () => {
  const pair = {
    host: [['connectToPeer','South',202,true], ['ConnectToPeer','TTI',['127.0.0.1:36001','South',202]]],
    guest: [['joinGame','North',101], ['JoinGame','TTI',['127.0.0.1:36002','North',101]]]
  }
  assert.equal(checkAdapterPair(pair), 'synthetic-adapter-shapes')
  for (const mutate of [
    a => a.host[0].pop(), a => a.host[0][3] = false, a => a.guest[0].push(true),
    a => a.host[1][2].push(true), a => a.guest[1][2][2] = '101',
    a => a.host[1][2][0] = '192.0.2.1:9', a => a.guest[1][2][0] = a.host[1][2][0],
    a => a.host[0][1] = 'North', a => a.guest[1][1] = 'TTT'
  ]) {
    const altered = structuredClone(pair)
    mutate(altered)
    assert.throws(() => checkAdapterPair(altered))
  }
})

test('the five desktop callback shapes keep protocol, boolean, text UID and credentials separate', () => {
  for (const mode of [0,1]) {
    const { events } = sample('host',mode)
    assert.deepEqual(callback(...events[1].slice(2)),
      ['CreateLobby',mode === 1,'UDP',34001,'North','101','<traversal>',1])
    assert.deepEqual(callback(...events[3].slice(2)), ['HostGame','GPGNetGame','/maps/scmp_012/scmp_012_scenario.lua'])
    assert.deepEqual(callback(...events[7].slice(2)), ['JoinGame',north,false,'North','101'])
    assert.deepEqual(callback(...events[8].slice(2)), ['ConnectToPeer',south,'South','202'])
    assert.deepEqual(callback('DisconnectFromPeer','I',[202]), ['DisconnectFromPeer','202'])
  }
  assert.throws(() => callback('CreateLobby','IITII',[2,34001,'North',101,1]))
  assert.throws(() => callback('HostGame','T',['other']))
  assert.throws(() => callback('JoinGame','TTI',[north,'North','101']))
})

test('both directions and either interleaving pass only the corresponding synthetic class', () => {
  for (const role of ['host','guest']) for (const mode of [0,1]) {
    const s = sample(role,mode)
    const expected = {
      kind: mode ? 'synthetic-auto-control' : 'synthetic-custom-complete',
      candidate: role, checks: 5, lastBeat: 200, genuineClient: false, liveInterop: false
    }
    assert.deepEqual(review(s), expected)
    const e = s.events
    for (const i of [7,9,11,13,15,17,19,21]) [e[i],e[i+1]] = [e[i+1],e[i]]
    assert.deepEqual(review(s),expected)
  }
})

function rejectChanges(make,changes) {
  for (const change of changes) {
    const s = make()
    change(s)
    assert.throws(() => review(s),Error,String(change))
  }
}

test('control intent, actual executable pair, live version and verified original data are independent gates', () => {
  rejectChanges(sample, [
    s=>s.synthetic=false, s=>s.candidate='guest', s=>s.route='java-client',
    s=>s.host.child=original, s=>s.guest.child=engine, s=>s.guest.identityVerified=false,
    s=>s.guest.revision=3841, s=>s.host.revision='3840', s=>s.host.mod='fafdevelop',
    s=>s.host.data='other', s=>s.guest.start='replay', s=>s.guest.permitted='true',
    s=>s.host.mode=1, s=>s.host.controlOptions=[], s=>s.guest.extra=true,
    s=>s.session.forced=true, s=>s.session.fixOptionPresent=true,
    s=>s.session.diagnostic=observed.replace('3840','3835'),
    s=>s.session.diagnostic=observed.replace('game data','replay'),
    s=>s.session.diagnostic=observed.replace('0x1F','0x3F'),
    s=>s.session.diagnostic=observed.replace('game version)','record)'),
    s=>s.session.sameMap='other', s=>s.session.peerVerified=false, s=>s.session.sameRoster=false,
    s=>s.session.sourcesVerified=false, s=>s.session.isolationVerified=false, s=>s.session.sameSettingsAndSeed=false,
    ...['/scfahandoff','/nativenet','/rejoin','/connectserver','/gpgnetfeatures','/rejoinoffer','/other']
      .map(opt => s=>s.host.controlOptions.push(opt))
  ])
})

test('distinct local endpoints, no address coercion, no cross-wired sender', () => {
  rejectChanges(sample, [
    s=>s.guest.udp=north, s=>s.host.tcp=s.guest.tcp, s=>s.events[8][4][0]=north,
    s=>s.events[1][4][1]=35001, s=>s.events[5][4][3]=101,
    ...['localhost:4012','0.0.0.0:123','127.0.0.1:0','127.0.0.1:01234','127.0.0.1:65536',
        '127.0.0.1:123x','127.0.0.1:123\n','127.0.0.2:123','[::1]:123',123].map(a=>s=>s.host.tcp=a)
  ])
})

test('every omitted or duplicated message and every direction flip breaks the demonstration', () => {
  for (const [i,row] of sample().events.entries()) {
    const changes = [s=>s.events.splice(i,1), s=>s.events.splice(i,0,row)]
    if (row[1] !== 'observation') changes.push(s=>s.events[i][1]=row[1]==='toGame'?'fromGame':'toGame')
    rejectChanges(sample,changes)
  }
})

test('deny wrong state or types, invented readiness, lost peer, cross-seat mismatch and apparent single-side win', () => {
  rejectChanges(sample, [
    s=>s.events[0][2]='Connected', s=>s.events[1][4][0]=1, s=>s.events[3][4][0]='other',
    s=>s.events[7][4][1]='South', s=>s.events[7][4][2]=202, s=>s.events[9][4][0]=101,
    s=>s.events[10][3]='I', s=>s.events[10][4][0]='0202', s=>s.events[12][1]='toGame',
    s=>s.events[12][2]='auto-ready', s=>s.events.splice(10,0,s.events.splice(13,1)[0]),
    s=>s.events.splice(16,0,['host','toGame','DisconnectFromPeer','I',[202]]),
    s=>s.events.splice(19,0,['guest','fromGame','Desync','',[]]),
    s=>s.events[17][4][0]=101, s=>s.events[17][4][1]='victory 10',
    s=>s.events[20][4][1]='victory 10', s=>s.events[22][4].push('Ended'),
    s=>s.events=s.events.filter((r,i)=>i<17||r[0]==='guest'),
    s=>s.events.push(['host','fromGame','GameState','T',['Ended']])
  ])
})

test('the same prefix, a cap, missing scheduled evidence and terminal symptoms cannot qualify', () => {
  rejectChanges(sample, [
    s=>s.finish.cap=true, s=>s.finish.disconnected=true, s=>s.finish.desync=true,
    s=>s.finish.normalBoth=false, s=>s.finish.recordingsVerified=false,
    s=>s.finish.guestEnd=224, s=>s.finish.reports.pop(), s=>s.finish.reports.splice(1,1),
    s=>s.finish.reports[1][1]=false, s=>s.finish.reports[1][1]=1,
    s=>s.finish.reports[1][0]='50', s=>s.finish.reports.push([250,true]),
    s=>{s.finish.hostEnd=s.finish.guestEnd=125; s.finish.reports.length=3},
    s=>{s.finish.hostEnd=s.finish.guestEnd=250},
    s=>s.finish.reports[0]=[50,true], s=>delete s.finish.reports[3]
  ])
})
