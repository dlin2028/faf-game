import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { hash } from 'node:crypto'
import { once } from 'node:events'
import {
  closeSync, copyFileSync, existsSync, linkSync, mkdirSync, mkdtempDisposableSync, openSync, readFileSync, readdirSync,
  symlinkSync, writeFileSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { pathToFileURL } from 'node:url'
import { catalog } from './desktop.mjs'
import { lanRoute, launchPlan } from './lan.mjs'

const manifest = catalog()
const loopback = '127.0.0.1'
const port = '16002'
const field = 'silence_ridge'
const features = 'net_LobbyPeerFeatures=0;net_PeerFeatures=0'
const sample = (address, netmask = '255.255.255.0') => ({
  synthetic: [{ family: 'IPv4', internal: false, address, netmask }],
})
const host = (local, interfaces, number = port) => lanRoute(manifest, interfaces, 'host', field, local, number)
const joiner = (local, peer, interfaces, number = port) => lanRoute(manifest, interfaces, 'join', local, peer, number)
const scratch = () => mkdtempDisposableSync(resolve('private lan test-'))

test('all fields yield exact versioned folders while a guest takes no map', () => {
  const ids = readFileSync(new URL('../atlas/fields.tsv', import.meta.url), 'utf8').trim().split(/\r?\n/)
    .slice(1).map(row => row.split('\t')[2])
  assert.equal(ids.length, 61)
  for (const id of ids) {
    const route = lanRoute(manifest, {}, 'host', id, loopback, port)
    assert.equal(route.local, loopback)
    assert.deepEqual(route.args, ['/hostgame', 'UDP', port, 'North', 'Trial', id + '.v0001', '/con', features])
    assert.throws(() => lanRoute(manifest, {}, 'join', loopback, loopback, port, id), /arguments/)
  }
  const guest = joiner(loopback, loopback, {})
  assert.equal(guest.local, loopback)
  assert.deepEqual(guest.args, ['/joingame', 'UDP', loopback + ':' + port, 'South', '/con', features])
})

test('only canonical port numbers in range, exact field IDs and closed argument lists pass', () => {
  for (const n of ['1024', '14999', '15001', '65535']) {
    assert.equal(host(loopback, {}, n).args[2], n)
    assert.equal(joiner(loopback, loopback, {}, n).args[2], loopback + ':' + n)
  }
  for (const n of ['0', '999', '1023', '15000', '65536', '999999', '01234', '+1024', '-1024', '2e4',
    '1024.0', '1234 ', '1234\n', '1234/hostgame', '１２３４', 1234, '']) {
    assert.throws(() => host(loopback, {}, n), /port|arguments/)
    assert.throws(() => joiner(loopback, loopback, {}, n), /port|arguments/)
    assert.throws(() => lanRoute(manifest, {}, 'control', 'host', n), /port|arguments/)
  }
  for (const bad of ['SILENCE_RIDGE', 'silence_ridge.v0001', '/maps/silence_ridge.v0001', '../relay_plain',
    'silence_ridge /con text', 'silence_ridge\n', '']) {
    assert.throws(() => lanRoute(manifest, {}, 'host', bad, loopback, port), /field/)
  }
  for (const args of [
    ['control', 'join', port], ['control', 'Host', port], ['control', 'host', port, 'extra'],
    ['control', 'guest', port, loopback], ['control', '../host.steps', port], ['control', port],
    ['host', field, loopback], ['join', loopback, port], ['guest', loopback, loopback, port],
    ['host', field, loopback, port, '/testinput'], ['join', loopback, loopback, port, '255.255.255.0'],
    ['host', field, loopback, port, '/con', 'extra'], ['play', field], ['inspect', 'recording'],
  ]) assert.throws(() => lanRoute(manifest, {}, ...args), assert.AssertionError)
})

test('accept only canonical loopback pairs or IPv4 addresses in the three private ranges', () => {
  for (const prefix of ['10.0.0', '10.255.255', '172.16.0', '172.31.255', '192.168.0', '192.168.255']) {
    const local = prefix + '.1'
    const peer = prefix + '.254'
    const interfaces = sample(local)
    assert.equal(host(local, interfaces).local, local)
    assert.equal(joiner(local, peer, interfaces).args[2], peer + ':' + port)
    assert.throws(() => joiner(loopback, peer, interfaces))
    assert.throws(() => joiner(local, loopback, interfaces))
  }
  for (const bad of [
    '127.0.0.2', '127.0.0.0', '127.1', '0177.0.0.1', 'localhost', '::1', '::ffff:127.0.0.1',
    '172.15.1.1', '172.32.1.1', '192.167.1.1', '192.169.1.1', '169.254.1.1', '0.0.0.0', '255.255.255.255',
    '224.0.0.1', '192.0.2.1', '10.0.1', '10.0.0.256', '10.1.0.-1', '10.0.01.2', '10.0.1.1.',
    '10.0.0.2:1111', '10.0.0.2/24', '10.0.0.2 ', '10.0.0.2\n', ' 10.0.0.2', '10.0.0.٢', '10.0.0.2\0',
    '10.0.0.2 /con', '10.0.0.2;extra', '', '10.0.0.0x02',
  ]) {
    assert.throws(() => host(bad, sample(bad)), assert.AssertionError, bad)
    assert.throws(() => joiner('10.0.0.1', bad, sample('10.0.0.1')), assert.AssertionError, bad)
  }
})

test('use only an unambiguous valid mask for the actual local IPv4 address', () => {
  const local = '192.168.9.17'
  const good = sample(local).synthetic[0]
  for (const interfaces of [
    {}, sample('192.168.9.16'), { x: [{ ...good, internal: true }] },
    { x: [{ ...good, family: 'IPv6' }] }, { x: [{ ...good, internal: undefined }] },
    { x: [good], y: [{ ...good, netmask: '255.255.255.128' }] },
  ]) assert.throws(() => host(local, interfaces), /netmask/)
  for (const mask of ['0.0.0.0', '255.255.255.254', '255.255.255.255', '255.0.255.0', '255.255.255.192 ',
    '255.255.255.1', '255.255.255.250', '255.255.255.024', '255.254.128.0', '/24', '', null]) {
    assert.throws(() => host(local, sample(local, mask)), assert.AssertionError, String(mask))
  }
  assert.equal(host(local, { x: [good], y: [good] }).local, local)
  assert.equal(host(local, { x: [good], y: [{ ...good, family: 'IPv6', netmask: '' }] }).local, local)
})

test('reject equal or unreachable peers and network or broadcast endpoints across partial octets', () => {
  for (const [local, peer, mask, network, broadcast, other] of [
    ['10.4.5.129', '10.4.5.130', '255.255.255.252', '10.4.5.128', '10.4.5.131', '10.4.5.133'],
    ['172.16.0.255', '172.16.1.0', '255.255.254.0', '172.16.0.0', '172.16.1.255', '172.16.2.1'],
    ['192.168.7.2', '192.168.7.253', '255.255.255.0', '192.168.7.0', '192.168.7.255', '192.168.8.1'],
    ['172.24.1.2', '172.31.8.253', '255.248.0.0', '172.24.0.0', '172.31.255.255', '172.23.1.2'],
  ]) {
    const interfaces = sample(local, mask)
    assert.equal(joiner(local, peer, interfaces).local, local)
    for (const bad of [network, broadcast, other, local]) {
      assert.throws(() => joiner(local, bad, interfaces), /peer/)
    }
    for (const bad of [network, broadcast]) assert.throws(() => host(bad, sample(bad, mask)), /host/)
  }
})

function workspace(root) {
  const tree = join(root, 'synthetic tree')
  mkdirSync(tree)
  const path = name => join(root, name)
  return { tree, path }
}

function common(plan, hidden, inspect = false) {
  const { args, options, tree, session } = plan
  assert.equal(plan.exe, join(tree, 'bin/main_x64.exe'))
  assert.equal(options.cwd, session)
  assert.equal(options.shell, false)
  assert.equal(options.windowsHide, hidden)
  assert.equal(options.timeout, hidden ? 600000 : 0)
  const prefs = args[args.indexOf('/prefs') + 1]
  assert.match(prefs, /^Field-[a-f0-9-]+\.prefs$/)
  assert.equal(options.env.USERPROFILE, join(session, 'profile'))
  assert.equal(options.env.LOCALAPPDATA, join(session, 'profile/AppData/Local'))
  assert.equal(options.env.APPDATA, join(session, 'profile/AppData/Roaming'))
  assert.equal(options.env.TEMP, join(session, 'temp'))
  assert.equal(options.env.TMP, join(session, 'temp'))
  assert.equal(options.env.SCFA_ONLINE_VAULT, join(session, 'vault'))
  assert.equal(options.env.SCFA_SHADER_CACHE_DIR, join(session, 'shaders'))
  const overrides = Object.keys(options.env).filter(k => /^SCFA_/i.test(k)).sort()
  assert.deepEqual(overrides, [
    ...(inspect ? [] : ['SCFA_NET_LOCAL_ADDRESS']), 'SCFA_ONLINE_VAULT', 'SCFA_SHADER_CACHE_DIR',
  ])
  assert(plan.directories.includes('profile/Documents'))
  return ['/init', join(tree, 'init.lua'), '/prefs', prefs, '/cachedir', join(session, 'cache'),
    '/log', join(session, 'game.log'), '/nosound', '/notelemetry', '/nobugreport', '/nosteam']
}

function checkLive(plan, host, local, peer, folder, hidden) {
  assert.equal(plan.options.env.SCFA_NET_LOCAL_ADDRESS, local)
  assert.equal(plan.input, undefined)
  const route = host ? ['/hostgame', 'UDP', port, 'North', 'Trial', folder] :
    ['/joingame', 'UDP', peer + ':' + port, 'South']
  const extra = hidden ? ['/testinput', join(plan.session, 'control.steps'), '/exitattick', '440'] : []
  assert.deepEqual(plan.args, [
    ...common(plan, hidden), '/profile', 'West', '/windowed', '1920', '1080', '/d3d12', '/nomovie',
    ...route, '/con', features, '/savereplay', join(plan.session, 'game.scfareplay'), ...extra,
  ])
}

test('visible desktop commands isolate both sessions and include no control or direct-map arguments', () => {
  using temp = scratch()
  const { tree, path } = workspace(temp.path)
  const inherited = process.env.SCFA_NET_LOCAL_ADDRESS
  const north = '192.168.8.10', south = '192.168.8.11'
  const server = launchPlan(manifest, sample(north), 'host', tree, path('north & team'), 'relay_plain', north, port)
  const client = launchPlan(manifest, sample(south), 'join', tree, path('south & team'), south, north, port)
  checkLive(server, true, north, undefined, 'relay_plain.v0001', false)
  checkLive(client, false, south, north, undefined, false)
  assert.equal(server.steps, undefined)
  assert.equal(client.steps, undefined)
  assert.notEqual(server.args[3], client.args[3])
  assert.equal(process.env.SCFA_NET_LOCAL_ADDRESS, inherited)
  assert.deepEqual(readdirSync(temp.path), ['synthetic tree'])
  assert.throws(() => launchPlan(manifest, {}, 'control', tree, join(tree, 'inner'), 'host', port), /Overlapping/)
  assert.throws(() => launchPlan(manifest, {}, 'control', tree, tree, 'host', port), /Destination exists/)
})

test('hidden controls force loopback, fixed host field, exact input bytes, distinct timing and final CRLF', () => {
  using temp = scratch()
  const { tree, path } = workspace(temp.path)
  for (const [role, wait, length, digest] of [
    ['host', 24100, 550, '5c88b42dee5638b2376bedea3a0dfb19a97989021f58c6d43a6cbe4ec833b73f'],
    ['guest', 28150, 497, '1b3fc2cb64bdaf7468c5b6505609118804ae7aea51721cb17f5d794022831fd4'],
  ]) {
    const plan = launchPlan(manifest, {}, 'control', tree, path(role), role, port)
    checkLive(plan, role === 'host', loopback, loopback, 'silence_ridge.v0001', true)
    assert.equal(Buffer.byteLength(plan.steps), length)
    assert.equal(hash('sha256', plan.steps), digest)
    assert(plan.steps.endsWith('wait ' + wait + '\r\nlog EndLANTrial\r\ncon UI_Lua ExitApplication()\r\n'))
    assert(!/[\n\r]/.test(plan.steps.replaceAll('\r\n', '')))
  }
  assert.deepEqual(readdirSync(temp.path), ['synthetic tree'])
})

test('inspect preserves a closed local input, uses unfocused reader evidence and takes no LAN arguments', () => {
  using temp = scratch()
  const { tree, path } = workspace(temp.path)
  const recording = path('opaque & closed.scfareplay')
  writeFileSync(recording, 'synthetic')
  const session = path('replay outputs')
  const inspect = (...args) => launchPlan(manifest, {}, 'inspect', tree, session, ...args)
  const plan = inspect(recording)
  assert.equal(plan.steps, undefined)
  assert.deepEqual(plan.input, { path: recording, bytes: 9, sha256: hash('sha256', 'synthetic') })
  assert.deepEqual(plan.args, [
    '/replaykeyframes', '--replay', recording, '--focus', '-1',
    '--disk-trace', join(session, 'access.txt'), '--blueprint-order', join(session, 'ordinals.txt'),
    '--digests', join(session, 'digests.txt'), '--state-digests', join(session, 'state.txt'),
    ...common(plan, true, true),
  ])
  assert.throws(() => inspect(recording, loopback), /arguments/)
  assert.throws(() => inspect(recording, '/testinput'), /arguments/)
  assert.throws(() => inspect(), /arguments/)
  assert.equal(readFileSync(recording, 'utf8'), 'synthetic')
  assert.deepEqual(readdirSync(temp.path).sort(), ['opaque & closed.scfareplay', 'synthetic tree'])
  writeFileSync(path('empty.scfareplay'), '')
  assert.throws(() => inspect(path('empty.scfareplay')), /Empty/)
  linkSync(recording, path('alias.scfareplay'))
  assert.throws(() => inspect(recording), /plain file/)
  symlinkSync(tree, path('junction'), 'junction')
  assert.throws(() => inspect(path('junction/game.scfareplay')), /plain directory/)
})

test('altered or exchanged step files do not qualify for a control', async () => {
  using temp = scratch()
  const { tree, path } = workspace(temp.path)
  const brief = file => path('brief/' + file)
  mkdirSync(brief('reproduction'), { recursive: true })
  mkdirSync(brief('reference/fixtures/L06'), { recursive: true })
  for (const module of ['desktop.mjs', 'lan.mjs']) {
    copyFileSync(join(import.meta.dirname, module), brief('reproduction/' + module))
  }
  const other = await import(pathToFileURL(brief('reproduction/lan.mjs')).href)
  for (const role of ['host', 'guest']) {
    const location = 'reference/fixtures/L06/' + role + '.steps'
    const lines = readFileSync(join(import.meta.dirname, '..', location), 'utf8').replace(/\r?\n/g, '\r\n')
    const run = () => other.launchPlan(manifest, {}, 'control', tree, path('output'), role, port)
    writeFileSync(brief(location), lines)
    assert.doesNotThrow(run)
    writeFileSync(brief(location), lines + 'wait 1234\r\n')
    assert.throws(run, /Changed handoff input/)
    const replacement = role === 'host' ? 'guest.steps' : 'host.steps'
    copyFileSync(join(import.meta.dirname, '../reference/fixtures/L06', replacement), brief(location))
    assert.throws(run, /Changed handoff input/)
  }
  assert.deepEqual(readdirSync(temp.path).sort(), ['brief', 'synthetic tree'])
})

test('staged accepts only the two authenticated loopback controls with unchanged plans', () => {
  using tmp = scratch()
  const { tree, path } = workspace(tmp.path)
  const session = path('private run')
  for (const role of ['host', 'guest']) {
    const plan = launchPlan(manifest, {}, 'staged', tree, session, role, port)
    const direct = launchPlan(manifest, {}, 'control', tree, session, role, port)
    assert.equal(plan.mode, 'staged')
    assert.equal(direct.mode, 'control')
    checkLive(plan, role === 'host', loopback, loopback, 'silence_ridge.v0001', true)
    assert.notEqual(plan.args[3], direct.args[3])
    const normalized = p => ({ ...p, mode: 'control', args: p.args.with(3, 'unique.prefs') })
    assert.deepEqual(normalized(plan), normalized(direct))
  }
  for (const bad of [[], ['join', port], ['host', '15000'], ['guest', port, 'extra'], ['host', loopback, port]]) {
    assert.throws(() => launchPlan(manifest, {}, 'staged', tree, session, ...bad), assert.AssertionError)
  }
  assert.deepEqual(readdirSync(tmp.path), ['synthetic tree'])
})

const pipeOptions = { cwd: import.meta.dirname, windowsHide: true, timeout: 10000, shell: false }
const acknowledge = [
  "import { waitForStart } from './desktop.mjs'",
  'waitForStart()',
  "process.stdout.write(JSON.stringify({status:0}) + '\\n')",
].join('\n')

async function handshake(program, args, onReady) {
  const child = spawn(process.execPath, ['--input-type=module', '-e', program, ...args], pipeOptions)
  const closed = once(child, 'close')
  let output = '', error = ''
  child.stderr.on('data', bytes => { error += bytes })
  try {
    for await (const bytes of child.stdout) {
      const waiting = !output.includes('\n')
      output += bytes
      if (waiting && output.includes('\n')) {
        assert.equal(output, 'READY\n')
        await onReady(child.stdin)
      }
    }
  } finally {
    if (!child.stdin.writableEnded) child.stdin.end()
  }
  const [status, signal] = await closed
  assert.equal(signal, null, error)
  return { output, error, status }
}

test('a private pipe receives READY before a fragmented START and EOF', async () => {
  const result = await handshake(acknowledge, [], async input => {
    input.write('STA')
    await new Promise(resolve => setTimeout(resolve, 15))
    input.end('RT\n')
  })
  assert.deepEqual(result, { output: 'READY\n{"status":0}\n', error: '', status: 0 })
})

test('cancel without the precise ASCII token and immediate EOF', async () => {
  for (const reply of ['', 'STA', 'START', 'start\n', 'START\r\n', 'START\n\n', 'START\n\0', ' START\n', 'STÁRT\n']) {
    const result = await handshake(acknowledge, [], input => input.end(reply))
    assert.equal(result.status, 1, JSON.stringify(reply))
    assert.equal(result.output, 'READY\n')
    assert.match(result.error, /Launch cancelled|Invalid launch acknowledgement/)
  }
  const extra = await handshake(acknowledge, [], async input => {
    input.write('START\n')
    await new Promise(resolve => setTimeout(resolve, 20))
    input.end('X')
  })
  assert.equal(extra.output, 'READY\n')
  assert.equal(extra.status, 1)
  assert.match(extra.error, /Invalid launch acknowledgement/)
})

test('ordinary files or missing descriptors cannot substitute for the parent pipes', () => {
  using tmp = scratch()
  const token = join(tmp.path, 'token.txt')
  writeFileSync(token, 'START\n')
  const fd = openSync(token, 'r')
  try {
    for (const stdin of [fd, 'ignore']) {
      const result = spawnSync(process.execPath, ['--input-type=module', '-e', acknowledge], {
        ...pipeOptions, encoding: 'utf8', stdio: [stdin, 'pipe', 'pipe'],
      })
      assert.equal(result.status, 1, result.stderr)
      assert.equal(result.stdout, '')
      assert.match(result.stderr, /Expected private launch pipes|EBADF/)
    }
  } finally {
    closeSync(fd)
  }
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', acknowledge], {
    ...pipeOptions, input: 'START\n', encoding: 'utf8', stdio: ['pipe', 'ignore', 'pipe'],
  })
  assert.equal(result.status, 1, result.stderr)
  assert.match(result.stderr, /Expected private launch pipes|EBADF/)
})

test('EOF cancels a verified prepared session before a native start', {
  skip: process.platform !== 'win32' || process.arch !== 'x64',
}, async () => {
  using tmp = scratch()
  const { tree, path } = workspace(tmp.path)
  const session = path('session')
  const sample = { format: 1, files: [], scenarios: manifest.scenarios }
  const file = join(tree, 'manifest.json')
  const text = JSON.stringify(sample, null, 2) + '\n'
  writeFileSync(file, text)
  const prepare = [
    "import { catalog, launch } from './desktop.mjs'",
    "import { launchPlan } from './lan.mjs'",
    'const manifest = { format:1, files:[], scenarios:catalog().scenarios }',
    "const plan = launchPlan(manifest, {}, 'staged', process.argv[1], process.argv[2], 'guest', '16002')",
    'launch(manifest, plan)',
  ].join('\n')
  const result = await handshake(prepare, [tree, session], input => {
    const request = JSON.parse(readFileSync(join(session, 'request.json')))
    assert.equal(request.before.sha256, hash('sha256', text))
    assert.equal(request.mode, 'staged')
    assert.equal(request.hidden, true)
    assert.equal(request.cwd, session)
    assert.equal(request.steps, hash('sha256', readFileSync(join(session, 'control.steps'))))
    for (const dir of ['profile/Documents', 'profile/AppData/Local', 'profile/AppData/Roaming', 'temp', 'cache', 'vault', 'shaders']) {
      assert(existsSync(join(session, dir)), dir)
    }
    input.end()
  })
  assert.equal(result.output, 'READY\n')
  assert.equal(result.status, 1)
  assert.match(result.error, /Launch cancelled/)
  const receipt = JSON.parse(readFileSync(join(session, 'result.json')))
  assert.equal(receipt.status, null)
  assert.match(receipt.failure, /Launch cancelled/)
  for (const name of ['stdout.txt', 'stderr.txt', 'game.log', 'game.scfareplay']) {
    assert(!existsSync(join(session, name)), name)
  }
  writeFileSync(file, '{}')
  const failed = await handshake(prepare, [tree, path('bad')], () => assert.fail('Unverified tree reported ready'))
  assert.equal(failed.output, '')
  assert.equal(failed.status, 1)
  assert.match(failed.error, /File mismatch manifest.json/)
  assert(!existsSync(path('bad')))
})
