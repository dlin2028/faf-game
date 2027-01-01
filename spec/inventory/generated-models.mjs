import { createHash } from 'node:crypto'
import { hasPassengerTargets, hasStormControls, hasBoardingActions, hasContactActions, hasCrossingControls, hasNavalControls, hasProductionControls, hasEventControls, hasTransferControls, hasConsumerControls, hasFlightControls, hasUpgradeControls, hasResourceControls, hasAlternateRiderControls, hasWalkerLossControls, hasPowerControls, hasSharedTakeoffFix, hasHeldControls, hasMovementControls, hasWaterlineControls } from './edition.mjs'
import { requireFact as check } from './tables.mjs'
import { modelMarkers } from './creation.mjs'

function readNames(b, start, end, count) {
  const data = b.subarray(start, end)
  const names = []
  const offsets = []
  const used = new Set()
  let pos = 0
  for (let i = 0; i < count; i++) {
    const stop = data.indexOf(0, pos)
    check(stop >= 0, `missing name terminator at slot ${i}`)
    check(stop > pos, `empty name at slot ${i}`)
    const name = data.toString('latin1', pos, stop)
    check(!/[^\x01-\x7f]/.test(name), `non-ASCII name at slot ${i}`)
    check(!used.has(name), `duplicate name at slot ${i}`)
    names.push(name)
    offsets.push(start + pos)
    used.add(name)
    pos = stop + 1
  }
  return { names, offsets, used }
}

function finite(b, p, count) {
  for (let i = p; i < p + 4 * count; i += 4) {
    if (!Number.isFinite(b.readFloatLE(i))) throw new Error(`nonfinite value at byte ${i}`)
  }
}

function near(a, b, scale = 1) {
  return Math.abs(a - b) <= 1e-4 * scale
}

function dot(a, b) {
  let value = 0
  for (let i = 0; i < a.length; i++) value += a[i] * b[i]
  return value
}

function rotation(b, p) {
  const q = [0, 4, 8, 12].map(d => b.readFloatLE(p + d))
  check(near(dot(q, q), 1), `unnormalized rotation at byte ${p}`)
  return q
}

function matrix([w, x, y, z]) {
  return [
    [1 - 2 * (y*y + z*z), 2 * (x*y - z*w), 2 * (x*z + y*w)],
    [2 * (x*y + z*w), 1 - 2 * (x*x + z*z), 2 * (y*z - x*w)],
    [2 * (x*z - y*w), 2 * (y*z + x*w), 1 - 2 * (x*x + y*y)],
  ]
}

function bone(b, p, i, nameOffset, poses) {
  finite(b, p, 23)
  check(b.readUInt32LE(p + 92) === nameOffset, `name offset at slot ${i}`)
  const parent = b.readInt32LE(p + 96)
  check(parent >= -1 && parent < i, `parent at slot ${i}`)
  check(b.readBigUInt64LE(p + 100) === 0n, `reserved bone fields at slot ${i}`)
  const f = d => b.readFloatLE(p + d)
  const local = matrix(rotation(b, p + 76))
  const shift = [f(64), f(68), f(72)]
  const base = poses[parent]
  const axes = base ? base.axes.map(row => [0, 1, 2].map(j => dot(row, local.map(r => r[j])))) : local
  const pos = base ? base.axes.map((row, j) => base.pos[j] + dot(row, shift)) : shift

  const scale = Math.max(1, Math.hypot(...pos))
  for (let j = 0; j < 3; j++) {
    const column = 16 * j
    check(axes[j].every((x, k) => near(x, f(column + 4 * k))) && f(column + 12) === 0,
      `inverse basis at slot ${i}`)
    const inverse = -dot(axes.map(row => row[j]), pos)
    check(near(inverse, f(48 + 4 * j), scale), `inverse rest position at slot ${i}`)
  }
  check(f(60) === 1, `rest position padding at slot ${i}`)
  return { axes, pos }
}

export function checkScm(entry, b, edition) {
  check(b.length >= 64 && b.toString('latin1', 0, 4) === 'MODL', 'SCM signature or short header')
  const u = p => b.readUInt32LE(p)
  check(u(4) === entry.version, 'SCM version')
  const B = u(8), K = u(12), V = u(16), N = u(24), I = u(28), M = u(32), T = u(44)
  check(T === entry.bone_count, `bone count ${T}, expected ${entry.bone_count}`)
  check(K >= 1 && K <= T && K <= 256, 'skin count')
  check(N >= 3 && N <= 65536, 'vertex count')
  check(M > 0 && M % 3 === 0, 'triangle index count')
  check(!u(20) && !u(36) && !u(40), 'unsupported optional SCM sections')
  check(!u(48) && !u(52) && !u(56) && !u(60), 'reserved SCM header')
  check(B >= 64 && B % 4 === 0 && V % 4 === 0 && I % 2 === 0, 'SCM section offsets')
  check(B + 108*T <= V && V + 68*N <= I && I + 2*M <= b.length, 'overlapping or short SCM sections')
  const { names, offsets, used } = readNames(b, 64, B, T)
  for (const { index, name } of entry.names) check(names[index] === name, `expected ${name} at slot ${index}`)
  for (const name of entry.misses) check(!used.has(name), `${name} must be absent`)
  for (const i of entry.numeric) check(Number.isInteger(i) && i >= 0 && i < T, `numeric slot ${i}`)
  for (const { index, label } of entry.children) {
    check(names[index] === label, `expected split label ${label} at slot ${index}`)
  }
  const markers = modelMarkers(entry, edition)
  const parentOf = i => b.readInt32LE(B + 108*i + 96)
  for (const { index, parent, ancestor, child } of markers) {
    if (child !== undefined) check(child<T && parentOf(child)===index, 'Invalid creation child '+child)
    check(parentOf(index) === parent && parentOf(parent) === ancestor, `creation parent at slot ${index}`)
  }
  const poses = []
  for (let i = 0; i < T; i++) {
    if (markers.length) check(!markers.some(m => m.index === parentOf(i) && m.child !== i), `creation marker has child ${i}`)
    poses.push(bone(b, B + 108*i, i, offsets[i], poses))
  }
  for (let p = V; p < V + 68*N; p += 68) {
    finite(b, p, 16)
    if (b[p + 64] >= K) throw new Error(`skin index at byte ${p + 64}`)
    if (markers.length) check(!markers.some(m => m.index === b[p + 64]), 'weighted creation marker')
    if (b.readUIntLE(p + 65, 3) !== 0) throw new Error('unsupported multiple skin bindings')
  }
  for (let p = I; p < I + 2*M; p += 2) {
    if (b.readUInt16LE(p) >= N) throw new Error(`triangle index at byte ${p}`)
  }
}

// T254 and T261 include signed rotations on both sides of a hemisphere.
// Verify the entire measured channel, including every transition and held key.
const signedChannels = new Map([
  ['/units/ual0105/ual0105_aopen01.sca', ['Lug3','a7378746cfa5c503525f74d5ea30dee82a57690d430178922f9af3b6860cbfba']],
  ['/units/urs0103/urs0103_asink.sca', ['URS0103','cfe5223192619027f63c16f9722d11a8d964059c48eff978b67b62e3d1e027c1']],
  ['/units/url0309/url0309_awheels.sca', ['Lug2','252ef2a97d605b25d02922b2fad1c11cad336bf02f4f7c8647be29025e5b7b0a']],
])

// T272 records four root crossings on two sinking actions. Earlier
// editions have their own positive-dot controls at these same paths.
const sinkingRoots = new Map([
  ['/units/xss0103/xss0103_adeath01.sca', ['XSS0103','63c00d1fbb477acddd86566cc0fb57d33f2e014a9b5395ec3dd1a753b16a0f92']],
  ['/units/xss0103/xss0103_adeath02.sca', ['XSS0103','6b529bafd77e46eb3a47c156da957cf6d7f1981151d82751b7203b1c11cde0c6']],
])

// T486. A pump sign change is valid only for the complete measured channel.
const resourceRotations = new Map([
  ['/units/uab1102/uab1102_aopen.sca', [
    ['Lug7','234ffd5c41c344cf73f1fe1181d3ca2b029d041878bdcca49437c929aafe01e5'],
    ['Lug26','d54a442b508fd768293bae272700cc8f9e56d6c2a62eceaa50950d56cc25ae5b'],
  ]],
])
const upgradeRotations = new Map([
  ['/units/uab1302/uab1302_apump.sca', [
    ['Lug1','0030effaaac3dc8fbb0eea189f290a75b21fb7136631608ca8781ea42b524a5f'],
  ]],
  ['/units/urb1302/urb1302_apump.sca', [
    ['Lug2','c7f1b3668ba70a9e36dc62deb3db1a541368f062bc19f33dfb5be192ccdf05e7'],
    ['Lug3','ba314de79a48a65af0affdc22d372b6a4d533e4d4b10ce5ad003fa99496cb584'],
  ]]
])

// Only relax the sign check on individually verified signed paths.
const flightRotations = new Map([
  ['/units/uea0104/uea0104_atakeoff01.sca',[
    ['Lug6','1cc56dad841ad2e51e5f73d720ed53da466dc8f0d38cef0ba7e86646705361cf'],
    ['Lug7','e5835d6ad368452f27b3d37691d7cb37913a76a6e161e14dc863e478f395c78e'],
  ]]
])
const consumerRotations = new Map([
  ['/units/ual0303/ual0303_adeath01.sca',[
    ['Lug3','9ce95b41ed7048a4ef40397cfe17e73a30290472a2b181a8b9b019efcea2e0c1'],
  ]],
  ['/units/ura0401/ura0401_afoldup.sca',[
    ['Lug3','fd2b02716984ac88bf25d64ca2ce2d59f62925bde6b19980476af5cb0657f201'],
    ['Lug4','cd04d128c354873db4c0af53bcc83520e0aa133ae0448b00cade659e237087d9'],
  ]],
  ['/units/ues0401/ues0401_aopen.sca',[
    ['B03','ae661555152ed2d54b7788aec561f2b7e2f61d8db7bb326cc8a29fbdbf9dbd3e'],
  ]],
  ['/units/ues0401/ues0401_aopen02.sca',[
    ['Back_Panel','7d1598b2c55e970d4f2a8c16c7fcd0f7960b99fede860287876e8c6698aa654e'],
  ]],
])

const transferRotations = new Map([
  ['/units/uel0303/uel0303_adeath01.sca', [
    ['PisR_01','c8b4d09c250c9a111494b4920fc16a7c4cd09f7acf16729d2d9803ee22345598'],
  ]],
  ['/units/uel0303/uel0303_adeath02.sca', [
    ['PisL_02','8572e5b68e66fd4b50010257cc02b2975243086a28cb88201f4ab4c7d1b6a3eb'],
  ]],
])

const effectRotations = new Map([
  ['/units/uas0102/uas0102_adeath03.sca', [
    ['UAS0102','17b57bf390ea0d5dc01f3521372331565ec654a49a4414e27cc98dd42658f176'],
  ]],
  ['/units/xss0201/xss0201_adeath03.sca', [
    ['Back_Turret','80876f07be23c140d22d098934be96391e24193e3cd035479d128217d827f5f2'],
  ]],
  ['/units/xss0202/xss0202_adeath02.sca', [
    ['XSS0202','0f489af96b336ceb8d1ed4f12c3ddbc116b86153bd964f225728fb290a7818bb'],
    ['Lug8','c8f7e74fa51d581b2a9bdcba14644c40b4dc024ae15e321a3631f767860e2f1e'],
    ['Lug9','6013ef5f1700d88c6c2f9c17e4f3e32f110f9859acf6ec917793997d436005a4'],
  ]],
  ['/units/xss0202/xss0202_adeath03.sca', [
    ['XSS0202','74be602355632cb4734b89fa48b3f80da3159f5020b609b0c15460fa01103e64'],
    ['Lug8','ac76054620789baed83b82e4784d81723f15f987571e0b71a7bc596a098f8180'],
    ['Lug9','6fe8965566df35eda1db672e47d69b3a6ef38abf099857728a33c2c660008fe1'],
  ]],
])

const heldRotations = new Map([
  ['/units/uas0102/uas0102_adeath02.sca', [
    ['UAS0102','0266c23190b4f09342ea1f2edeac123ee19af1be7c75fb9bd408ed8aaa40ea86'],
  ]],
  ['/units/uel0106/uel0106_adeath01.sca', [
    ['Arm_Right_B01','b81c1cec410f6d6c9f76fd05d425792bd0f4ae9cec4a2d7b87ed8dc840c0fa0d'],
    ['Leg_Left_B03','b7a412537af550a5f3521dd15b6e2581a0b2dbab73f459c17d91b3cef4045934'],
  ]],
  ['/units/uel0106/uel0106_adeath02.sca', [
    ['Lug3','5bc580dc1b87756478935a313438a3dd15ca75755e54cd058c8a39e06110d3a6'],
    ['Arm_Right_B01','281ed811e2dada99a397cbb273f714e8fc64b707a56f097ff96d3a12c49c239a'],
    ['Leg_Left_B03','4a0f7d10033893cd84f6e76b6c28aaeaa868dc19807b442d71b66199046a4e08'],
  ]],
  ['/units/xes0205/xes0205_adeath01.sca', [
    ['XES0205','43124c7c8e70226235bbe50b6082cbbcbe872266ef96454cbeee9748a15841f4'],
  ]],
  ['/units/xsb4302/xsb4302_aopen.sca', [
    ['Lug1','3943d429f0f830d020fe9c5ee41efd23cb28890949b6618ec37243675b22f366'],
  ]],
])

const movementRotations = new Map([
  ['/units/del0204/del0204_adeath.sca', [
    ['Left_Exhaust','58bcf368724797bc50813ac4d1fe0c661fb129ded62d8e34e73a49c2b1eaef28'],
  ]],
  ['/units/del0204/del0204_adeath02.sca', [
    ['Left_Exhaust','7576bd30d8acadca51e622be078b507b30ce89ff60ec08e53deb22678384170d'],
  ]],
  ['/units/uas0103/uas0103_adeath01.sca', [
    ['UAS0103','9f285ef3b675163ac3f8e5b5683695819a5dd680d50541c56585d1f91eafe88a'],
  ]],
  ['/units/ues0103/ues0103_a001.sca', [
    ['UES0103','4a633a71a4d72d0465a8e5d93f15a6244359f11529ff5d32552dfa86ab2f667f'],
  ]],
  ['/units/ues0103/ues0103_adeath01.sca', [
    ['UES0103','4570aeee8aa7b7c1f86fd18a1b251f6bb2e71cf0c534828ab6a02186143b5207'],
  ]],
  ['/units/ues0202/ues0202_adeath01.sca', [
    ['UES0202','4aacd42fcc212728fa0469bbb42d7214242d61c2a020db1319864499bcbdabce'],
  ]],
  ['/units/url0106/url0106_adeath02.sca', [
    ['Lug2','1761fa06b4366697d98f2c36712737c3c10ed35fe184c07503a5b6467c89f90e'],
  ]],
  ['/units/url0107/url0107_adeath01.sca', [
    ['Lug4','f0c07e12f9229b65a0d609c8455831fb6021d3ad99e7caf52dbd95c4fc0c889c'],
    ['Torso','0906cd9db93aa39004002e9c4ecb88cf20b7110a953b8407eecd4c164ab2426e'],
  ]],
  ['/units/url0107/url0107_adeath02.sca', [
    ['Lug4','dda19cdc58e1fac693bb9cee5a48443d48ce0cdde400010f61e6a470e8295f55'],
  ]],
  ['/units/xes0205/xes0205_adeath02.sca', [
    ['XES0205','316a9ae56da42f710de3557dee980daf7d505a793dbc4282729ca9e1d7de6254'],
  ]],
  ['/units/xss0202/xss0202_adeath01.sca', [
    ['Lug8','6c6ccb7b1ede7ba202c79a536caf738d81ed32629ad1cd934debef7d29257957'],
    ['Lug9','63c51a59abe2ab9b70cd156374d8601323932d3baa49f5a1208551e2cf8bd981'],
  ]],
])

const navalRotations = new Map([
  ['/units/del0204/del0204_adeath03.sca',[['Left_Exhaust','d68ef7eb9f3a581cafa893b3882ea07ae46934af8a593c1cc16574f0e4d6b424']]],
  ['/units/drl0204/drl0204_adeath.sca',[['Lug4','88287b9c2b52456bcd7c1d6188876f75ad47325fcddb2612410c15dc37449804']]],
  ['/units/drl0204/drl0204_adeath01.sca',[['Lug4','e80c44f8534da2aa7c8f09ea2918882e29a5951872c29cb53f56c16a9870971d']]],
  ['/units/drl0204/drl0204_adeath02.sca',[['Lug4','1aeb5df997c30d644effad2b855787cff4f4f56d0d4df288fc27ebafe0646570']]],
  ['/units/uas0202/uas0202_adeath01.sca',[['UAS0202','d40e239169c8e2ed5afdd1b995662a7b4fd7b6242afc1f13541c3f3a0147119d']]],
  ['/units/uas0202/uas0202_adeath03.sca',[['UAS0202','22e7779e7722d15520c0468ffc038cff164f0881548c3d37f17bd6f1a6ec5c6a']]],
  ['/units/uas0302/uas0302_adeath03.sca',[['UAS0302','4f46adbf59c2798dbd4b4c9c4748ba488d3f2e345764e0a3d5d86aad616c6e99']]],
  ['/units/urs0201/urs0201_asink02.sca',[['Turret_Cannon','182da0fa17f2680d9bc05f69ff24769ea896935b9d37eff1188e60ba75364a0c']]],
  ['/units/urs0303/urs0303_asink03.sca',[['URS0303','d1f0d790c6e8bc3271ebc238608153557d5f5c004f6448c08052acbf4ad3ae5b']]],
  ['/units/xes0102/xes0102_adeath01.sca',[['XES0102','edf178beb68c1bd2c7b5da151147255badabddd1eac60b4094474c23aa0c0673']]],
  ['/units/xss0201/xss0201_adeath01.sca',[['XSS0201','67757464f1200e175ab2e2d88b502a65faea78968da6b9b17341a61c53e06982']]],
  ['/units/drl0204/drl0204_afold.sca',[['Lug4','4ff3479e62867c95b2962540dd227943b51e51a71aa660c88e60e677038d4a2b']]],
  ['/units/drl0204/drl0204_aunfold.sca',[['Lug4','17b4cc5a3433d839e23f54b43b0b01794305784ea769d807c2d133d787297eb6']]],
  ['/units/uab3202/uab3202_aopen.sca',[['Pivot3','752e4c791e40fd32d1179ee4f846f499b49141e5149a1cd9699cf54daf355e9b']]],
  ['/units/urb3201/urb3201_aupgrade.sca',[['Lug3','79e49e9cd86c1ecd722e9c316575304b22464b72bc713c8fd03b3d6a536e74f2']]],
])

const productionRotations = new Map([
  ['/units/uab1103/uab1103_apump.sca',[['Lug1','0149a0b282fc8f78d89f816947a5d58776d0bd3e8898ac770a2e9437713a627c']]],
  ['/units/uab1202/uab1202_apump.sca',[['Lug1','c77d0f34baeb96b3a6cf7bf52123ba1b93026b8bd0cc66928675d0ecd91af093']]],
  ['/units/urb1103/urb1103_apump.sca',[['Lug3','cd55693fb926b06550f1818d822fae5f459a6beacc0a3b85df307b2dd78c3a59']]],
  ['/units/urb1202/urb1202_apump.sca',[['Lug2','f2d31df143780afae99077c397b8f4cf5f135376618ba71fc1578ca70a07f6d8'],['Lug3','9791590c597e9ea865c36c058883feefb69678736037fefb4e554bafde4c9c22']]],
  ['/units/ueb3202/ueb3202_aupgrade.sca',[['B14','429b69c214e17ae9f68ccd930a17dd6a8808ba32a33c04fc51014a8b45d5b688']]],
  ['/units/urb3202/urb3202_aupgrade.sca',[['Lug5','ed313e7916327832b53ca683573a0e8c49954bebf2ea0556b39021bb244ef3b6'],['Lug6','09a3dd810e85a26f0bed78c7078590e8bdfb57c18b6ef3548ec0603546497b15'],['Lug7','1bd35c95b749f617eef297109f456400d64741c99cb9e80374ec77da1dfd4b41'],['Lug12','fe270b47977a2baea92ee84def929de3a8698f95e0c6f4ef0a95316c1fa90b97'],['Lug13','bfdc594798aef8d9ef7db556ee06a7d14e8ccdc4caecc5d2abaf6a7966fac58c'],['Lug14','c143d91cf67934464096e637ac63fb272c1ed740342210c2c8913910cdb4da70']]],
])

const eventRotations = new Map([
  ['/units/uas0201/uas0201_adeath01.sca',[['UAS0201','d70fe5bf08c5aad299855bb33da849fb62fda75a5f0089ca1dab8d4fbc21bb93']]],
  ['/units/uas0201/uas0201_adeath02.sca',[['UAS0201','b3d4b892633193b8d5d33df46ecb1c9db6d372b50eef73a65d0e41661a384b51']]],
  ['/units/uas0202/uas0202_adeath02.sca',[['UAS0202','b0a142a33c03b637fb4086fadb57a90a1812ee3a4b5f9222a93f3977858e6d28']]],
  ['/units/uas0302/uas0302_adeath02.sca',[['UAS0302','8bc7aea0ae0880c3b8df334cd4299f10999536a41289e88412648520af76ecdf']]],
  ['/units/uas0303/uas0303_adeath01.sca',[['UAS0303','05a05337da382d2297428f0b1fb49042f5b265aabe0e46fcc9799ba6ecc07887']]],
  ['/units/uas0303/uas0303_adeath02.sca',[['UAS0303','9d3df03ce44c278fbdafdfabf2066e36d1aabc82dbdd0faf015676551f61faae']]],
  ['/units/ues0302/ues0302_adeath02.sca',[['Front_Turret01','8683afed635d7ac21ec5cf0e9c4307b2be145053551a2a1cf199c8510f0fa6c9']]],
  ['/units/urs0302/urs0302_asink01.sca',[['Right_Turret','281730c086ba3e9483aadc783d2e62542cc202947c8cc8905421552caedd78c1']]],
  ['/units/xes0307/xes0307_adeath01.sca',[['XES0307','1d3642fd4ff621791225572bf6d8ab554e730bd3b1800dab24e72a9e9c2a6e09']]],
  ['/units/xes0307/xes0307_adeath02.sca',[['XES0307','f5c3989a1a06c09ae6d3f5d784e2ebbcca4d90e3ccbaa32b2578d9e0f9ff6e69']]],
  ['/units/xrs0205/xrs0205_adeath02.sca',[['XRS0205','c9ba0bfe909b99164679bb3bebca98b5f2e443935ea9c563023fecf68cc61df8']]],
  ['/units/xss0302/xss0302_adeath01.sca',[['xss0302','7133d4560efb78b81d5fcf4215d0f97d39738a724078764ae967ab2fd6c627ba']]],
])

export function checkSca(entry, b, edition) {
  check(b.length >= 32 && b.toString('latin1', 0, 4) === 'ANIM', 'SCA signature or short header')
  const u = p => b.readUInt32LE(p)
  check(u(4) === entry.version, 'SCA version')
  const F = u(8), D = b.readFloatLE(12), T = u(16), start = u(20), A = u(28)
  check(F === entry.frame_count && F >= 2, 'frame count')
  check(D > 0 && Number.isFinite(D) && D === Number(entry.duration_seconds), 'exact duration')
  check(T > 0, 'track count')
  check(!u(24), 'reserved SCA field')
  check(start >= 32 && start < A && A % 4 === 0, 'SCA section offsets')
  const stride = 8 + 28*T
  const end = A + 28 + F*stride
  check(Number.isSafeInteger(end) && end <= b.length, 'short SCA sections')
  const { names } = readNames(b, start, A, T)
  const signed = (hasBoardingActions(edition) && sinkingRoots.get(entry.vpath)) ||
    (hasContactActions(edition) && signedChannels.get(entry.vpath))
  const approved = new Set()
  const changes = (hasPassengerTargets(edition) && entry.vpath==='/units/xsl0001/xsl0001_afold.sca' &&
    [['Right_Foot','253ef8240a33c7f509af802b70ed0a80bc545df8e23fac1fcad10bc17fab94a0']]) ||
    (hasStormControls(edition) && entry.vpath==='/units/xsl0401/xsl0401_adeath01.sca' &&
    [['pelvis','01acc7327ca203acb3e0f9f3735f41444468762e9c97c18e5e6866998ff31159']]) ||
    (hasPowerControls(edition) && entry.vpath==='/units/xsb1301/xsb1301_adeath.sca' &&
    [['Orb','e6724a9fe3ff9db3ab18dfbc39203ffaeffb03fb33c221bd5067fba9888a98ed']]) ||
    (hasWalkerLossControls(edition) && entry.vpath==='/units/xsl0304/xsl0304_adeath02.sca' &&
    [['Back_Right_Leg_B02','53af756c90070cda16963f159c05b7e042a3da3b4bac06fd78ca4ddaa227e8dd']]) ||
    (hasAlternateRiderControls(edition) && entry.vpath==='/units/xal0305/xal0305_adeath02.sca' &&
    [['Lug5','8fc443bf7fae9ff5371f551160bae72ee2c12fdc039091fd29313bd75982ef0e']]) ||
    (hasResourceControls(edition) && resourceRotations.get(entry.vpath)) ||
    (hasUpgradeControls(edition) && upgradeRotations.get(entry.vpath)) ||
    (hasFlightControls(edition) && flightRotations.get(entry.vpath)) ||
    (hasConsumerControls(edition) && consumerRotations.get(entry.vpath)) ||
    (hasTransferControls(edition) && transferRotations.get(entry.vpath)) ||
    (hasEventControls(edition) && eventRotations.get(entry.vpath)) ||
    (hasProductionControls(edition) && productionRotations.get(entry.vpath)) ||
    (hasNavalControls(edition) && navalRotations.get(entry.vpath)) ||
    (hasCrossingControls(edition) && entry.vpath==='/units/xsl0001/xsl0001_awalk.sca' &&
      [['Right_Foot','2200da90c358d969046d734b6e771f0ab2f38fa47e4eed137b25afd382ead13e']]) ||
    (hasHeldControls(edition) && heldRotations.get(entry.vpath)) ||
    (hasMovementControls(edition) && movementRotations.get(entry.vpath)) ||
    (hasWaterlineControls(edition) && effectRotations.get(entry.vpath))
  for (const [name,pin] of (changes || (signed ? [signed] : []))) {
    const shared=hasSharedTakeoffFix(edition) && entry.vpath==='/units/uea0104/uea0104_atakeoff01.sca'
    const selector=shared&&name==='Lug6' ? 'Back_Right_Leg_B01'
      : shared&&name==='Lug7' ? 'Back_Left_Leg_B01' : name
    const track = names.indexOf(selector)
    check(track >= 0, 'missing signed rotation track')
    const digest = createHash('sha256')
    for (let p = A + 36 + track*28; p < end; p += stride)
      digest.update(b.subarray(p,p+28))
    check(digest.digest('hex') === pin, 'signed rotation channel mismatch')
    approved.add(track)
  }
  const identity = [0, 0, 0, 1, 0, 0, 0]
  check(identity.every((v, i) => b.readFloatLE(A + 4*i) === v), 'initial transform')
  const previous = []
  for (let p = A + 28; p < end; p += stride) {
    check(b.readBigUInt64LE(p) === 0n, `frame prefix at byte ${p}`)
    for (let t = 0; t < T; t++) {
      const key = p + 8 + 28*t
      finite(b, key, 7)
      const q = rotation(b, key + 12)
      if (!approved.has(t) && previous[t] && dot(previous[t], q) < -1e-6) throw new Error(`rotation sign at byte ${key + 12}`)
      previous[t] = q
    }
  }
}
