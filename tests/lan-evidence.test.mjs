import assert from 'node:assert/strict'
import test from 'node:test'
import { readReplay } from '../tools/replay.mjs'
import { compareLanAfterResult, verifyLanPair } from '../tools/lan-evidence.mjs'
import catalog from '../spec/reference/fixtures/T01/settings.json' with { type: 'json' }

import { concat, z, int, float, scr, frame, blob, callback } from './helpers/encode.mjs'
const toggle = callback('ToggleSelfDestruct', { owner: 2, noDelay: false }, [1048576])
const message = source => callback('ModeratorEvent', { From: source + 1, Message: 'untrusted text' })
const profile = { producer: 'lan', profile: 'advance-eof' }
const folder = 'orchard.v0001'
const base = '/maps/' + folder + '/orchard'
const defaults = Object.fromEntries(catalog.options.map(o => [o.key, o.default]))
const names = ['test-author-a', 'test-author-b']
const options = {
  ...defaults, ScenarioFile: base + '_scenario.lua',
  Ratings: { [names[0]]: 0, [names[1]]: 0 }, ClanTags: { [names[0]]: '', [names[1]]: '' },
}
const selected = [0, 1]
function recording({ guest, owners = ['0', '1'], sources = selected, revision = 3840, seed = 44,
  action = toggle, extra = [], testOptions, bounded = false, alterMove = 0, omitMove = -1,
  lateReport, omitAfter, unequal, different, nextBeat, duplicate, wrongSource,
  omitReport = -1, omitSource = false, typedKey = 1, tail = 0, human = true } = {}) {
  const scenario = {
    map: base + '.scmap', script: base + '_script.lua', save: base + '_save.lua',
    Options: guest ? Object.fromEntries(Object.entries(options).reverse()) : options,
    size: new Map([[typedKey, 256], [2, 256]]),
  }
  if (testOptions) scenario.Options = { ...scenario.Options, ...testOptions }
  const parts = [
    z('Supreme Commander v1.50.' + revision), z('\r\n'), z('Replay v1.9\r\n' + scenario.map),
    z('\r\n\x1a'), int(0), blob(scenario), Buffer.of(2), ...names.flatMap(name => [z(name), int(3)]),
    Buffer.of(0, 2),
  ]
  for (const i of selected) {
    parts.push(blob({
      Human: human, Civilian: false, Ready: true, Faction: 1, Team: 1, StartSpot: i + 1,
      PlayerColor: i + 1, PlayerName: names[i], ArmyName: 'ARMY_' + (i + 1), OwnerID: owners[i],
    }), Buffer.of(sources[i], 255))
  }
  parts.push(int(seed))
  for (let beat = 0; beat < (bounded ? 51 : 60) + tail; beat++) {
    for (const i of selected) {
      if (!omitSource || i !== 1 || beat !== 17) parts.push(frame(1, Buffer.of(i)))
      const reportBeat = bounded && !i && beat >= 50 ? beat - 2 : beat
      if (beat === (lateReport ? 101 : 100) && i !== omitAfter) {
        if (wrongSource) parts.push(frame(1, Buffer.of(1 - i)))
        const report = frame(3, Buffer.alloc(16, 100 + Number(Boolean(different || unequal && i))), int(nextBeat ?? 100))
        parts.push(report)
        if (duplicate) parts.push(report)
      }
      if (reportBeat !== 100 && reportBeat % 50 === 0 && !(reportBeat === 50 && i === omitReport)) {
        parts.push(frame(3, Buffer.alloc(16, reportBeat), int(reportBeat)))
      }
      const id = i << 20
      if (!beat) parts.push(frame(5), frame(11, int(id), z('CustomName'), z(names[i])))
      if (bounded) continue
      if (beat === 10 + i && i !== omitMove) {
        parts.push(frame(12, int(1), int(id), int(i << 24), int(-1), Buffer.of(2), int(-1),
          Buffer.of(2), float(22 + i + alterMove), float(1), float(25), Buffer.of(0),
          int(-1), z(''), int(0), int(1), int(1), Buffer.of(2, 1)))
      }
      if (beat === 13 && i === 1) parts.push(action, ...extra)
      if (beat === 27) parts.push(message(i))
    }
    parts.push(frame(0, int(1)))
  }
  return concat(...parts)
}

test('LAN uses its own ownership and callback rules without changing canonical closure', () => {
  const original = recording()
  const copy = Buffer.from(original)
  for (const producer of ['local', 'peer']) {
    assert.throws(() => readReplay(original, { ...profile, producer }), { code: 'UNSUPPORTED' })
    const positiveIds = recording({ owners: ['4', '5'] })
    assert.throws(() => readReplay(positiveIds, { ...profile, producer }), { code: 'UNSUPPORTED' })
  }
  assert.throws(() => readReplay(original, { producer: 'lan' }), { code: 'INCOMPLETE' })
  const parsed = readReplay(original, profile)
  assert.deepEqual(original, copy)
  assert.equal(parsed.producer, 'lan')
  assert.equal(parsed.playbackAuthorized, false)
  assert.equal(parsed.closure.complete, false)
  assert.equal(parsed.records.find(r => r.callback === 'ToggleSelfDestruct').args.owner, 2)
  assert.deepEqual(parsed.issues, [])
  for (const changes of [
    { owners: ['1', '0'] }, { owners: ['0', '0'] }, { owners: [0, '1'] },
    { owners: ['0', '2'] }, { human: false }, { sources: [1, 0] },
    { revision: 3841 }, { testOptions: { Timeouts: 3 } }, { testOptions: { Timeouts: '1' } },
  ]) assert.throws(() => readReplay(recording(changes), profile))
})

test('LAN requires typed callback envelopes and exactly the observed authority', () => {
  for (const action of [
    callback('Other', { From: 2, Message: 'x' }),
    callback('ModeratorEvent', { From: 1, Message: 'x' }),
    callback('ModeratorEvent', { From: 2, Message: {} }),
    callback('ModeratorEvent', { From: 2, Message: 'x', Extra: true }),
    callback('ModeratorEvent', { From: 2, Message: 'x' }, [1048576]),
    callback('ToggleSelfDestruct', { owner: 2, noDelay: false }, [0]),
    callback('ToggleSelfDestruct', { owner: 2, noDelay: false }, [1048576, 1048577]),
    callback('ToggleSelfDestruct', { owner: 2, noDelay: 0 }, [1048576]),
    callback('ToggleSelfDestruct', { owner: 1, noDelay: false }, [1048576]),
    callback('ToggleSelfDestruct', { owner: 2, noDelay: true }, [1048576]),
    frame(21, z('unused'), Buffer.of(2)),
  ]) {
    const input = recording({ action })
    assert.throws(() => readReplay(input, profile), { code: 'UNSUPPORTED' })
    assert.equal(readReplay(input, { ...profile, diagnostic: true }).issues.length, 1)
  }
})

function side(role, changes) {
  const guest = role === 'guest'
  const { bounded = false, tail = 0 } = changes
  const steps = bounded ? ['wait 200'] : [
    'click view 44 54 right', ...(guest ? ['key @view K ctrl'] : []),
    'log InputComplete', 'log EndLANTrial', 'con UI_Lua ExitApplication()',
  ]
  const stats = names.map(name => ({ name, faction: 1, type: 'Human', general: { lastupdatetick: 51 } }))
  const result = [
    'debug: (30) Sending game result: 2 defeat -10', 'debug: GpgNetSend\tGameResult\t2\tdefeat -10',
    'debug: (44) Sending game result: 1 victory 10', 'debug: GpgNetSend\tGameResult\t1\tvictory 10',
    'debug: GpgNetSend\tJsonStats\t' + JSON.stringify({ stats }), 'debug: GpgNetSend\tGameEnded',
  ]
  const setup = guest ? ['info: LOBBY: assigned uid of 1 by host'] : [
    'info: LOBBY: we are taking the uid 0', 'info: LOBBY: assigned uid 1',
    ...Object.entries({ ...defaults, ScenarioFile: options.ScenarioFile, Slots: 2 })
      .map(([k, v]) => 'debug: GpgNetSend\tGameOption\t' + k + '\t' + v),
  ]
  const log = [
    'info: LOBBY: Game port ' + (guest ? 4445 : 4444) + '[UDP] is open.',
    ...setup, 'debug: GpgNetSend\tGameState\tLaunching',
    'info: Starting background work "Map reader ' + base + '.scmap"',
    'info: FAF game version 3840 (game data), sim fixes 0x1F (game version)',
    'info: Loading save file: \t' + base + '_save.lua',
    'info: Loading script file: \t' + base + '_script.lua',
    'info: CreateArmy group ARMY_1', 'info: CreateArmy group ARMY_2',
  ]
  for (const [i, step] of steps.entries()) {
    log.push('info: TESTINPUT ' + (i + 1) + ': ' + step)
    if (step === 'log InputComplete') log.push('info: TESTINPUT note: InputComplete', ...result)
    if (step === 'log EndLANTrial') log.push('info: TESTINPUT note: EndLANTrial')
  }
  const count = bounded ? 54 + tail : 58
  const out = [
    '[headless] replay /private/lobby-lab/control/' + role + '/game.scfareplay',
    '[headless] blueprint order: 5334 blueprints written to ordinals.txt',
    '[headless] content: 1633 blueprints, 3701 meshes, hash 0123456789abcdef',
    '[headless] loaded in 1.0s: 2 armies, focus -1',
    ...(bounded ? [] : ['[headless] GAME-ENDED beat 55']),
    '[headless] beats=' + count + ' last-beat=' + (count - 1) +
      ' game-over=True desync-reports=0 digests=2 load=1.0s play=0.1s',
    '[headless] VERDICT ended=' + (bounded ? 'False' : 'True') + ' mismatches=0 crash=False',
  ]
  return {
    replay: recording({ ...changes, guest }), steps: steps.join('\n'), log: log.join('\n'),
    out: out.join('\r\n'), digests: '0 ' + '00'.repeat(16) + '\n50 ' + '32'.repeat(16) + '\n',
    states: Array.from({ length: count }, (_, i) => i + ' ' + 'a'.repeat(16)).join('\n'),
  }
}

function pair(host = {}, guest = {}) {
  return {
    run: 'control', map: folder,
    controller: [
      'expected UDP 4444', 'host new starting', 'host UDP 127.0.0.1 4444', 'host UDP 127.0.0.1 15000',
      'guest new starting', 'guest UDP 127.0.0.1 4445', 'host exit 0', 'guest exit 0',
    ].join('\n'),
    host: side('host', host), guest: side('guest', guest),
  }
}

test('compares independent captures and preserves raw identities and unequal tails', () => {
  const input = pair({}, { tail: 2 })
  const copy = Buffer.from(input.host.replay)
  const summary = verifyLanPair(input)
  assert.deepEqual(input.host.replay, copy)
  assert.equal(summary.completed, true)
  assert.equal(summary.end, 55)
  assert.equal(summary.statisticsTick, 51)
  assert.equal(summary.matchingStates, 58)
  assert.equal(summary.firstDifferentState, null)
  assert.equal(summary.checks, 2)
  assert.equal(summary.moves.length, 2)
  assert.equal(summary.toggle, 13)
  assert.notEqual(summary.host.headerSha256, summary.guest.headerSha256)
  assert.equal(summary.guest.advances, summary.host.advances + 2)
  assert.doesNotMatch(JSON.stringify(summary), /test-author|private|untrusted text|127\.0\.0\.1/)
  assert.deepEqual(verifyLanPair(input, { expected: summary }), summary)
  const wrong = { ...summary, host: { ...summary.host, sha256: '2'.repeat(64) } }
  assert.throws(() => verifyLanPair(input, { expected: wrong }), /expected/i)
  input.guest.states = input.guest.states.replace('57 a', '57 b')
  assert.equal(verifyLanPair(input).firstDifferentState, 57)
})

test('a statistics sample cannot truncate the verified interval or move the reader end', () => {
  for (const sample of [41, 50, 52, 61]) {
    const input = pair()
    for (const side of [input.host,input.guest])
      side.log = side.log.replaceAll('"lastupdatetick":51','"lastupdatetick":'+sample)
    assert.throws(() => verifyLanPair(input))
  }
  const input = pair()
  input.guest.states = input.guest.states.replace('53 a', '53 b')
  assert.throws(() => verifyLanPair(input), /states differ at beat 53/)
  const shifted = pair()
  shifted.guest.out = shifted.guest.out.replace('GAME-ENDED beat 55','GAME-ENDED beat 54')
  assert.throws(() => verifyLanPair(shifted))
})

test('two clean exits and game-over at a bounded EOF do not satisfy completion', () => {
  const input = pair({ bounded: true, omitReport: 0 }, { bounded: true, tail: 3 })
  input.guest.states = input.guest.states.replace('52 a', '52 c')
  assert.throws(() => verifyLanPair(input))
  const result = verifyLanPair(input, { bounded: true })
  assert.equal(result.completed, false)
  assert.equal(result.firstDifferentState, 52)
  assert.deepEqual(result.host.missingReports, [{ beat: 50, source: 0 }])
  assert.throws(() => verifyLanPair(pair(), { bounded: true }))
})

test('each missing or conflicting independent observation invalidates completion', () => {
  for (const [key, before, after] of [
    ['controller', 'guest exit 0', 'guest exit 1'],
    ['controller', '127.0.0.1 4444', '0.0.0.0 4444'],
    ['log', 'assigned uid of 1 by host', 'no admission'],
    ['log', 'GpgNetSend\tGameEnded', 'GpgNetSend\tGameEnded\ndebug: GpgNetSend\tGameEnded'],
    ['log', 'victory 10', 'defeat -10'],
    ['log', 'GameResult\t2', 'GameResult\t1'],
    ['log', 'orchard_save', 'another_save'],
    ['log', '"lastupdatetick":51', '"lastupdatetick":50'],
    ['log', 'GameEnded', 'GameEnded\ndebug: GpgNetSend\tDesync\t0'],
    ['log', 'GameEnded', 'GameEnded\nwarning: Desync at beat 20'],
    ['steps', 'key @view K ctrl', 'wait 1'],
    ['out', 'control/guest', 'control/host'],
    ['out', 'mismatches=0', 'mismatches=1'],
    ['out', 'GAME-ENDED beat 55', 'GAME-ENDED beat 54'],
    ['out', 'focus -1', 'focus 0'],
    ['out', 'game-over=True', 'game-over=False'],
    ['out', 'beats=58', 'beats=57'],
    ['digests', '50 3', '50 4'],
    ['digests', '50 3', '51 3'],
    ['states', '55 a', '55 b'],
    ['states', '57 a', '56 a'],
  ]) {
    const input = pair()
    const target = key === 'controller' ? input : input.guest
    assert.ok(target[key].includes(before))
    target[key] = target[key].replace(before, after)
    assert.throws(() => verifyLanPair(input), Error, key + ' ' + before)
  }
  const input = pair()
  input.host.log = input.host.log.replace('GameOption\tSlots\t2', 'GameOption\tSlots\t3')
  assert.throws(() => verifyLanPair(input))
})

test('rejects a skewed header, command, source selection, or missing check even in matching recordings', () => {
  for (const guest of [{ seed: 45 }, { typedKey: '1' }, { alterMove: 1 }]) {
    assert.throws(() => verifyLanPair(pair({}, guest)))
  }
  for (const both of [
    { omitSource: true }, { omitReport: 1 }, { omitMove: 0 },
    { testOptions: { Victory: 'sandbox' } }, { action: message(1) }, { extra: [toggle] },
    { alterMove: 500 },
  ]) assert.throws(() => verifyLanPair(pair(both, both)))
  const input = pair()
  input.host.replay = input.host.replay.subarray(0, -1)
  assert.throws(() => verifyLanPair(input))
})

test('a post-result report from each side has only peer evidence beyond the reader', () => {
  const input = pair({ tail: 41 }, { tail: 41 })
  assert.throws(() => verifyLanPair(input), /at beat 100/)
  const result = compareLanAfterResult(input)
  assert.equal(result.strict, false)
  assert.equal(result.independentlyChecked, false)
  assert.deepEqual(result.additionalReports, selected.map(source => ({
    source, beat: 100, priorAdvances: 100, digest: '64'.repeat(16),
  })))
  for (const role of ['host', 'guest']) {
    assert.equal(result.throughResult[role].reports, 4)
    assert.equal(result.throughResult[role].advances, 101)
  }
  assert.equal(result.throughResult.matchingStates, 58)
  assert.equal(result.throughResult.commonThrough, 55)
  assert.throws(() => verifyLanPair(input), /at beat 100/)
})

test('the later report diagnostic rejects every other closure and disagreements on either side', () => {
  const one = { tail: 41 }
  assert.throws(() => compareLanAfterResult(pair()))
  assert.throws(() => compareLanAfterResult(pair(one, {})))
  assert.throws(() => compareLanAfterResult(pair(one, { tail: 42 })))
  for (const both of [
    { tail: 91 }, { tail: 41, omitReport: 0 }, { tail: 42, lateReport: true },
    { tail: 41, omitAfter: 1 }, { tail: 41, unequal: true }, { tail: 41, nextBeat: 150 },
    { tail: 41, duplicate: true }, { tail: 41, wrongSource: true }, { tail: 41, bounded: true },
  ]) assert.throws(() => compareLanAfterResult(pair(both, both)), JSON.stringify(both))
  assert.throws(() => compareLanAfterResult(pair(one, { tail: 41, different: true })))
  const input = pair(one, one)
  input.host.states = input.host.states.replace('57 a', '57 b')
  assert.throws(() => compareLanAfterResult(input))
  const bad = pair(one, one)
  const check = bad.host.replay.indexOf(frame(3, Buffer.alloc(16, 50), int(50)))
  assert(check > 0)
  bad.host.replay[check + 3] ^= 1
  assert.throws(() => compareLanAfterResult(bad))
})
