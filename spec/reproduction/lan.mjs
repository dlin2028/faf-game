import assert from 'node:assert/strict'
import { networkInterfaces } from 'node:os'
import { join } from 'node:path'
import * as desktop from './desktop.mjs'

const loopback = '127.0.0.1'
const controls = new Map([
  ['host', ['c3a40f9b42697dc3bc5dc16788caca336261ee36c1db3ad5797a499ee15d8111', 24100]],
  ['guest', ['f17d807ca3349000ba0174945e9967e1a98948eda9cd4f436b7b63d8b481bbeb', 28150]],
])

function ipv4(text) {
  assert(typeof text === 'string', 'Missing IPv4 address')
  const parts = text.split('.')
  assert(parts.length === 4 && parts.every(s => /^(0|[1-9][0-9]{0,2})$/.test(s) && Number(s) <= 255),
    'Expected canonical IPv4')
  return parts.reduce((value, part) => value * 256 + Number(part), 0)
}

function privateAddress(text) {
  const address = ipv4(text)
  assert((address >>> 24) === 10 || (address >>> 20) === 0xac1 || (address >>> 16) === 0xc0a8,
    'Expected a private address')
  return address
}

function endpoints(local, peer, interfaces) {
  if (local === loopback) {
    assert(peer === undefined || peer === loopback, 'Loopback requires a loopback peer')
    return
  }
  const self = privateAddress(local)
  const rows = Object.values(interfaces).flat()
  const masks = new Set(rows.filter(row => row.family === 'IPv4' && row.internal === false && row.address === local)
    .map(row => row.netmask))
  assert.equal(masks.size, 1, 'Expected one local IPv4 netmask')
  const mask = ipv4([...masks][0])
  const hosts = (~mask) >>> 0
  assert(mask && hosts >= 3 && (hosts & (hosts + 1)) === 0, 'Invalid subnet mask')
  const usable = addr => (addr & hosts) > 0 && (addr & hosts) < hosts
  assert(usable(self), 'Invalid local host address')
  if (peer !== undefined) {
    const other = privateAddress(peer)
    assert(other !== self && (other & mask) === (self & mask) && usable(other), 'Invalid LAN peer')
  }
}

export function lanRoute(manifest, interfaces, mode, ...values) {
  const control = mode === 'control' || mode === 'staged'
  assert(control || mode === 'host' || mode === 'join', 'Unknown LAN operation')
  assert(values.length === (control ? 2 : 3) && values.every(v => typeof v === 'string'), 'Invalid LAN arguments')
  const port = values.at(-1)
  assert(/^[1-9][0-9]{3,4}$/.test(port) && Number(port) >= 1024 && Number(port) <= 65535 && port !== '15000',
    'Invalid game port')
  if (control) assert(controls.has(values[0]), 'Unknown control role')
  const host = control ? values[0] === 'host' : mode === 'host'
  const local = control ? loopback : values[host ? 1 : 0]
  const peer = host ? undefined : control ? loopback : values[1]
  endpoints(local, peer, interfaces)
  let args
  if (host) {
    const id = control ? 'silence_ridge' : values[0]
    const field = manifest.scenarios.find(f => f.id === id)
    assert(field, 'Unknown field')
    const folder = field.scenarioFile.split('/')[2]
    assert(/^[a-z][a-z0-9_]*\.v[0-9]{4}$/.test(folder) &&
      field.scenarioFile === '/maps/' + folder + '/' + id + '_scenario.lua', 'Invalid field folder')
    args = ['/hostgame', 'UDP', port, 'North', 'Trial', folder]
  } else args = ['/joingame', 'UDP', peer + ':' + port, 'South']
  args.push('/con', 'net_LobbyPeerFeatures=0;net_PeerFeatures=0')
  return { local, args }
}

function controlSteps(role) {
  const [pin, delay] = controls.get(role)
  const lines = desktop.pinned('reference/fixtures/L06/' + role + '.steps', pin)
  return (lines + 'wait ' + delay + '\nlog EndLANTrial\ncon UI_Lua ExitApplication()\n').replaceAll('\n', '\r\n')
}

export function launchPlan(manifest, interfaces, mode, tree, session, ...values) {
  if (mode === 'inspect') {
    const plan = desktop.launchPlan(manifest, mode, tree, session, ...values)
    const focus = plan.args.indexOf('--focus')
    assert(focus >= 0 && plan.args[focus + 2] === '--bot-obs' && plan.args[focus + 4] === '--bot-obs-every',
      'Unexpected desktop reader arguments')
    plan.args.splice(focus + 1, 5, '-1')
    return plan
  }
  const { args, local } = lanRoute(manifest, interfaces, mode, ...values)
  const plan = desktop.launchPlan(manifest, 'play', tree, session)
  const window = plan.args.indexOf('/windowed')
  const map = plan.args.indexOf('/map')
  assert(window >= 0 && map >= 0 && plan.args[map + 2] === '/faction' && plan.args[map + 4] === '/seed',
    'Unexpected desktop play arguments')
  plan.mode = mode
  plan.args.splice(window + 1, 2, '1920', '1080')
  plan.args.splice(map, 6, ...args)
  plan.options.env.SCFA_NET_LOCAL_ADDRESS = local
  if (mode === 'control' || mode === 'staged') {
    plan.steps = controlSteps(values[0])
    plan.args.push('/testinput', join(plan.session, 'control.steps'), '/exitattick', '440')
    plan.options.windowsHide = true
    plan.options.timeout = 600000
  }
  return plan
}

if (import.meta.main) {
  try {
    const { edition, mode, args } = desktop.desktopArguments(process.argv.slice(2))
    const manifest = desktop.catalog(edition)
    const interfaces = mode === 'host' || mode === 'join' ? networkInterfaces() : {}
    const plan = launchPlan(manifest, interfaces, mode, ...args)
    process.stdout.write(JSON.stringify(desktop.launch(manifest, plan), null, 2) + '\n')
  } catch (error) {
    console.error(error.message)
    process.exitCode ||= 1
  }
}
