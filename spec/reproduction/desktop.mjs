import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash, hash, randomUUID } from 'node:crypto'
import {
  closeSync, constants, copyFileSync, fstatSync, lstatSync, mkdirSync, mkdtempDisposableSync,
  openSync, readFileSync, readdirSync, readSync, realpathSync, renameSync, writeFileSync, writeSync,
} from 'node:fs'
import { basename, dirname, join, parse, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const spec = resolve(fileURLToPath(new URL('../', import.meta.url)))
const engine = '3478e1617c8d20e97d5ec1789c58b70ebf759406'
const diagnostic = 'bin/scfa_diag.log'
const json = value => JSON.stringify(value, null, 2) + '\n'
const digest = bytes => hash('sha256', bytes)
const total = files => files.reduce((sum, f) => sum + f.bytes, 0)

function component(part) {
  const device = /^(con|prn|aux|nul|conin\$|conout\$|com[0-9¹²³]|lpt[0-9¹²³]) *(?:\.|$)/i
  assert(part && !/[. ]$|[\x00-\x1f<>:"/\\|?*]/.test(part) && !device.test(part),
    'Invalid path component ' + JSON.stringify(part))
}

function plain(path, kind) {
  const info = lstatSync(path)
  assert(kind === 'directory' ? info.isDirectory() : info.isFile() && info.nlink === 1,
    'Expected plain ' + kind + ' at ' + path)
  return info
}

function absent(path) {
  assert(!lstatSync(path, { throwIfNoEntry: false }), 'Destination exists ' + path)
}

// Walk the supplied spelling before resolving ".." so a junction cannot disappear.
function physical(value, kind = 'directory') {
  assert(typeof value === 'string' && value.length, 'Missing path')
  const { root } = parse(value)
  if (sep === '\\') assert(!root || /^[a-z]:[\\/]$/i.test(root), 'Expected local path')
  const parts = value.slice(root.length).split(sep === '\\' ? /[\\/]/ : '/')
  const leaf = kind === 'directory' ? null : parts.pop()
  let path = root || process.cwd()
  for (const part of parts) {
    if (part === '.') continue
    if (part !== '..') component(part)
    path = resolve(path, part)
    plain(path, 'directory')
  }
  if (leaf !== null) {
    component(leaf)
    if (kind === 'file') {
      path = join(path, leaf)
      plain(path, 'file')
    }
  }
  const actual = realpathSync.native(path)
  assert(actual.toLowerCase() === path.toLowerCase(), 'Path alias ' + path)
  if (kind !== 'new') return actual
  const destination = join(actual, leaf)
  absent(destination)
  return destination
}

function separate(...paths) {
  const roots = paths.map(path => path.toLowerCase() + sep)
  for (const [i, root] of roots.entries()) {
    assert(!roots.some((other, j) => i !== j && root.startsWith(other)), 'Overlapping paths')
  }
}

function pinned(name, sha256) {
  const file = physical(join(spec, name), 'file')
  const text = new TextDecoder('utf8', { fatal: true, ignoreBOM: true })
    .decode(readFileSync(file)).replaceAll('\r\n', '\n')
  assert.equal(digest(text), sha256, 'Changed handoff input ' + name)
  return text
}

function table(name, sha256) {
  const [header, ...lines] = pinned(name, sha256).split('\n')
  assert.equal(lines.pop(), '')
  const keys = header.split('\t')
  return lines.map(line => {
    const cells = line.split('\t')
    assert.equal(cells.length, keys.length, 'Malformed row in ' + name)
    return Object.fromEntries(keys.map((key, i) => [key, cells[i]]))
  })
}

function record(row, path, source, reference, version) {
  assert(/^[1-9]\d*$/.test(row.bytes) && Number.isSafeInteger(Number(row.bytes))
    && /^[a-f0-9]{64}$/.test(row.sha256), 'Invalid file identity')
  return { path, bytes: Number(row.bytes), sha256: row.sha256, source, reference, revision: version }
}

function checkLayout(files) {
  const seen = new Set()
  for (const { path, source, reference } of files) {
    for (const part of path.split('/')) component(part)
    if (source === 'reproduction') {
      assert(path === 'init.lua' || path.startsWith('content/'), 'Invalid provider path')
    } else {
      assert(source === 'engine' || source === 'faf', 'Unknown runtime source')
      assert.equal(path, (source === 'engine' ? 'bin/' : 'packages/') + reference, 'Invalid runtime path')
    }
    const key = path.toLowerCase()
    assert(!seen.has(key), 'Duplicate installation path ' + path)
    seen.add(key)
  }
}

const providers = new Map([
  ['sim-24', {
    bytes: 2664072457,
    ledger: '3348566ec5a6547598a1c8c9f3d0daaef1e79b22760414df63c8907af9b8fdf5',
    manifest: '064e36627c4e302c0c28b98a4c6db70bad08dca16dcfc03f1c3244dcefd13806',
  }],
  ['sim-30', {
    bytes: 2664079949,
    ledger: 'd465c658ed76cff9f71279c082a742e54ec7eda24a78f62d1313e01b4645fa4f',
    manifest: '17bfb662ec78f72ffba6d44b456e3c2b1954a0d6bb11bcc6a7ba04c1d8defe06',
    changes: '8aca40f48eb2abe21cbb8fbc252f6b4e7c7c8a329e15147284ee48d910e8ce00',
  }],
  ['sim-31', {
    bytes: 2664079949,
    ledger: '0c146157483b9fb5c09da81671a32d7a9cf61e4429b4889dcf33fe4264ef4d2d',
    manifest: 'ec18a944ed557454f5b4c589e00d1e7c9ef07fa31bc0ddb9cdd6841966da8b46',
    changes: '9356455071999d939119c392270ad604b27882ed7093c6f02c6c4d6b15dd8440',
  }],
  ['sim-32', {
    bytes: 2664079985,
    ledger: 'ee3a3ff183234c62aff6988333ee17b6c5bfb42b92c4fea85611ade4433906cb',
    manifest: '1984460835dacc00bc022dc7b51fec3155dfab8aac5c47401c6e7c784db2d728',
    changes: '45b8771ea14ff5da4e5a4798cb2cabbc91a8ce989107ac5475fc57c571333040',
  }],
  ['sim-33', {
    parent: 'sim-32', bytes: 2667240233,
    ledger: '3a8a591811d9a0e476cc018c82a804e287f8e95eb56dd67d4d5fb373b3791a27',
    manifest: '9816adf7ce8d3da7d6c6b746bf2fa8f4da079bfc1cf1c4f4137b6d7153e652c9',
    additions: 'd7c91bcfd46e73cdd1e820969466f35565a87ac5f29bdd7f587ed37723ca9770',
  }],
  ['sim-34', {
    parent: 'sim-33', bytes: 2667240325,
    ledger: '50600f5c4166bbe7aa59ecbaccac0410854d669616c8fc3d6f6a6b67823f12b6',
    manifest: 'a96086af287a8edefef27304c2aa253af0a2c41ce8810216970a0123fed15751',
    changes: 'c5321c44530c4045fac3319fd034a0f60a5edf74ceac3ba1253841cb27b55a8e',
  }],
  ['sim-35', {
    parent: 'sim-34', bytes: 2667240325,
    ledger: '44099ee6c0bd88d45ef40915c7ee5fa510495fc682705e304003d8dfcaf557bd',
    manifest: '13184f496a0a2c79bb50f33fa476a5932b11dcf46e62e03e7c82a075ab4f4a98',
    changes: 'c147e90ce2dd0cafc8a326c2bf4dcdfd184872cb72b9d813d63cfeaa6b918487',
  }],
  ['sim-36', {
    parent: 'sim-35', bytes: 2667240325,
    ledger: 'bfb8c2108954db08e54d0c5f7cc1a65f52bcaedc7ef633206447641b547f0f21',
    manifest: '0b3b1cbfddad75ea1e09c7fc3b2e67d044712d7e9d311d93de65d9dc5d68f5bc',
    changes: '18b03f94d31fbe4c11c016afca76890fc999b8c8aae16ce751e84e4baff0a914',
  }],
  ['sim-37', {
    parent: 'sim-36', bytes: 2667240325,
    ledger: '65fc3e3220e0f83b9dea1709710c59958ad5180d6cd08f75821d3fe87e59d2eb',
    manifest: 'dbb43455181e55a13d50df5df11301d06c5c146a65cc155109b6bddee2d36d23',
    changes: '457c6cbef5282fd388a195ef6822c6f95c18028c0a46cefddd09b0cfb2821ee8',
  }],
  ['sim-38', {
    parent: 'sim-37', bytes: 2667360273,
    ledger: '639a16dda29950219cd67bd6c9675f57f741d8eab7bc6715e0711cb8653e119c',
    manifest: '09472b4749d9c3f43ebc9393359dab948b460da6ae87e2c81a140b9d7fd950dc',
    changes: '01379c5853bf2d3f0467e04c4c174813f62d389248cb94cca994883d02c69740',
  }],
  ['sim-39', {
    parent: 'sim-38', bytes: 2667565853,
    ledger: '1a8c47ba9661bba79719c2bec3234d84690edbebf7d6cdfefca6ce8e3bebaf3e',
    manifest: '848f9294ef53fa37670b78e50f4460b85d98503f084ae8d671faec598bd9ecd4',
    changes: 'c8198f9878ab08304c00c74f5fb0c03800ab5639012412404fa5ddb90eab4156',
  }],
  ['sim-40', {
    parent: 'sim-39', bytes: 2667616009,
    ledger: 'f0c0e8ded42bff17929e49ec2bfb070c23f1ab2b2678858dd8e543c90da4cbe6',
    manifest: 'd2c0acffc2ef2251fa51e87a9df26da9619bd570d070a0f1efb035d9d988f218',
    changes: 'ffe0a6e33311c8305415a697ef5b8b592d239b178201edca2c1d2f61ff6c6764',
  }],
  ['sim-41', {
    parent: 'sim-40', bytes: 2667616273,
    ledger: 'a956a1b9a5aa8e327daa3da822bb41441b88498a63b2e1006f88a17728577cd5',
    manifest: 'd6b6c0d1273f4655d07df1f056f43c87225f209c9c5b546716a9e4eaecdb6a92',
    changes: '5becbfdd5b6e1bd7f8191978cc1f03a426d532188f5d635791f189bc2976b14e',
  }],
  ['sim-42', {
    parent: 'sim-41', bytes: 2667616293,
    ledger: '99a9ec6794014a32cdf8f526780ae658797d16ecf357fada5cc38ba35ba20f5d',
    manifest: '4666a4de88a6c88db58f18c5d1213b7452f5e8c02c509367aa1f22778ab176d0',
    changes: 'e7b94d53b303b503a3ca6003425d7905bef88770c0709ce776bf5c75d9d7c665',
  }],
  ['sim-43', {
    parent: 'sim-42', bytes: 2667622125,
    actions: ['content/units/xss0304/xss0304_aopen.sca'],
    ledger: '8ca71552accdb9e641e127e5ae943373bf750db23f59c1405a7b22674e13287f',
    manifest: '148d7ff7362a2faea2ff433b43ad81d0614eefc84c3d3877a1ad1691b3504b6f',
    changes: '179be4eee05a940a4a6c098736224ca8a991c0afbe42c43d54f0823ce2bf0286',
  }],
  ['sim-44', {
    parent: 'sim-43', bytes: 2667622257,
    ledger: '03c79b1a79e3a62f845ff5ed5da3ad4f35d71b1835f31213281af9607db1abb1',
    manifest: 'e0cd036d220d65eec8476b1171c09e5db2e8c734e5206fbf9140570c53bf4587',
    changes: 'ede3e6a6dd4f06e59bc630efd8961ae662c74734de6d7e0f2ec5865b7068fe11',
  }],
  ['sim-45', {
    parent: 'sim-44', bytes: 2667628045,
    actions: ['content/units/xel0306/xel0306_aload.sca', 'content/units/xel0306/xel0306_aopen.sca'],
    ledger: '54325fedb17cf5d899382d9d11b0a8b63382e36190cb5e18b18d1aab03c7f995',
    manifest: '576ea930ce367e68ee9edfe8cfe367db04123788b660971820c9617e68a16db2',
    changes: 'e4c2b1f5d0710f415457d261ec2e6b5338689edf12114a38885da7dbda1552d8',
  }],
  ['sim-46', {
    parent: 'sim-45', bytes: 2667643373,
    ledger: 'eaeb9c680b564de553c64065655df25d5101a0dcb342e1c0961d5c165969d36c',
    manifest: '01addc4335eb3a19f8b60ce3ba15ad41b5586feebb731688afc7858ac63accf5',
    changes: '1d3dbc491d22f7d59a6f00c01031205b7cf1534f03dcd53c9e7f6b329bd30973',
  }],
  ['sim-47', {
    parent: 'sim-46', bytes: 2667652513,
    ledger: '10aa686f1f35c26690b5f953be7cc51d7c348d15d9bf4198deb383867436897d',
    manifest: '63a37e43252b785957fec8e943c5f66a50f7417e26b775b65ae10e7cd5cbe224',
    changes: 'ab86e26470083625ec4864a5fe69e05b8ddb9a5e699a22df23a0e887bd1e0e34',
  }],
  ['sim-48', {
    parent: 'sim-47', bytes: 2667661941,
    ledger: '4eb8bb2e3ede5caad4f34f77497a3f0afdbc2b8b4973f8e886fef6d6c19b604b',
    manifest: 'f8659a9f250e6dab47cc6c79a6b4c99ae2702e85cf6915d59ef1c35517f8c2e0',
    changes: 'b13696d173e9199d4d4e5a1d7497baafff0bb576b5f2dfca9d5fa19ee136b138',
  }],
  ['sim-49', {
    parent: 'sim-48', bytes: 2667657033,
    ledger: '2e1aa050562e613132f0433d52a2e37d23550dda336739141c61fc936493187d',
    manifest: '53c02f7568385d392197d733ff11fda74835acd34ee79d2925b364e172f80a9e',
    changes: 'faf64bc86c544cc134eddc28ef4d43e462763608cd54ba1cf4ab6ea3d780770e',
  }],
  ['sim-50', {
    parent: 'sim-49', bytes: 2667584493,
    actions: ['content/units/xsl0304/xsl0304_attack01.sca'],
    ledger: 'e5fa4289cc2e9da7eb59811dbc6cfe59827b2bcfdfbab1428748dd2a9dcde65f',
    manifest: 'b05f2d7ef361e910ca0f2d64335c3cc9e186a5758d1fd8f3267386181c40b7ad',
    changes: 'd8354ee61ce22959dd8a7e145b23b92e1c7b049e69fc60fc62dee9a421d1a4b9',
  }],
  ['sim-51', {
    parent: 'sim-50', bytes: 2667743329,
    ledger: 'bb46ee53c43d1ae66e59e276b017b739e1d6fd7e8a42ea275988540d3bea5673',
    manifest: 'a503f3d5a47fb93e6c56b3206bae2720f752d7ad1901fd38b63fc46c42d432db',
    changes: '80239664e05e93822939d14f86394d29dd7947a207e157c951d328d98ea05085',
  }],
  ['sim-52', {
    parent: 'sim-51', bytes: 2668002629,
    ledger: 'b8881286444c29a3fc6abda3909ce8fdc302aade8715e0dc994289d3721b856f',
    manifest: 'c81d1a7ee6b3fae8f778a1deed3f403591d33dc39e7b423547c93da3e5c5a773',
    changes: '407e8998a314e913ae2b82c7b802f95281baab0fb59735dac1249ec2274e46f3',
  }],
  ['sim-53', {
    parent: 'sim-52', bytes: 2669063521,
    ledger: '3fdea9e669779f40e7ffa360c93ac0007ef2155011ba184938748f62e4abb6cf',
    manifest: '30c78fdafd31f37aa0310850e64a711091cdbd74b859d0cb114c1bb644e5f8df',
    changes: '966253732a281e86b0c56d0f0d70ea2abb2fb7d4158dfaf48498a48ed887f8ad',
  }],
  ['sim-54', {
    parent: 'sim-53', bytes: 2668874181,
    actions: ['content/units/xrl0302/xrl0302_afold01.sca'],
    ledger: '2069a497dc32175bf37e11069195e5caf7ea902bb4de823aa66ef34885421ad0',
    manifest: '720f6ca4da4f01b6f7c3ce0bf75147c92f63c440933cdc76cb87d7b0c99fc5db',
    changes: '599337e853503c5c88b77796d46e88e2a1691358863a4096b20b30dd61df5901',
  }],
  ['sim-55', {
    parent: 'sim-54', bytes: 2669000729,
    actions: [
      'content/units/ual0303/ual0303_afold01.sca',
      'content/units/url0107/url0107_afold01.sca',
      'content/units/url0301/url0301_afold01.sca',
      'content/units/url0303/url0303_afold01.sca',
      'content/units/xal0305/xal0305_afold01.sca',
      'content/units/xel0305/xel0305_afold01.sca',
      'content/units/xsl0104/xsl0104_afold01.sca',
      'content/units/xsl0202/xsl0202_afold.sca',
    ],
    ledger: '89622f7abaffc221a3b18d8de766eb353c0a88bf4b0132e8ed2604944bdd46c7',
    manifest: 'cac36f7d4f77013abc701a02e82460d5d65477a63d12d03a708688549a18ed6c',
    changes: '9195b69e012159943f9ac6b15712101051a404271dc8c21e5d5747ccecedd1f3',
  }],
  ['sim-56', {
    parent: 'sim-55', bytes: 2669321121,
    actions: [
      'content/units/drl0204/drl0204_afold.sca',
      'content/units/drl0204/drl0204_aunfold.sca',
      'content/units/ual0001/ual0001_afold.sca',
      'content/units/ual0001/ual0001_aunfold.sca',
      'content/units/ual0301/ual0301_afold.sca',
      'content/units/ual0301/ual0301_aunfold.sca',
      'content/units/uel0001/uel0001_afold.sca',
      'content/units/uel0001/uel0001_aunfold.sca',
      'content/units/uel0301/uel0301_afold.sca',
      'content/units/uel0303/uel0303_afold.sca',
      'content/units/url0001/url0001_afold.sca',
      'content/units/url0001/url0001_aunfold.sca',
      'content/units/xsl0001/xsl0001_afold.sca',
      'content/units/xsl0001/xsl0001_aunfold.sca',
      'content/units/xsl0301/xsl0301_afold.sca',
      'content/units/xsl0301/xsl0301_aunfold.sca',
      'content/units/xsl0304/xsl0304_afold.sca',
    ],
    ledger: '1e3dbc4742e8f7f1f982974d5e4100403c692fba929f2da6fa2d0a9cc431e2c2',
    manifest: '69791bee70720dfff81fc10abb646559e2641f9e8063e57ede7e262971a59a8a',
    changes: 'd3b00da47270a5861e48ab37b3bfb9aa5e1313a5d387f20861149170b7ba987f',
  }],
  ['sim-57', {
    parent: 'sim-56', bytes: 2669363313,
    ledger: 'a2ca398fcf0ac8563443ddf6c536028ffe787ee287f8f6a96eeb99e9e3295478',
    manifest: '754491feced98ff8dbbb64ef514eaf24e2091a6da48568abf153b5788b6657be',
    changes: '508713837e3ad10c213f27ee42c227142b1e9528bb16f9fac4e9d39d59d0db72',
  }],
  ['sim-58', {
    parent: 'sim-57', bytes: 2669379601,
    ledger: '436897268869f52e73cb41ffdefa646c7bb10152571bb280f60445c659ad76c4',
    manifest: '2a7bc6b12a575a157fe2fdf3b99bc5d9bf3881692a9b289f7964c6933bb67cfa',
    changes: '1b95cfa47ccc82e7626a6e435f7f27d2395993280767d3c947798ac1ae874a52',
  }],
  ['sim-59', {
    parent: 'sim-58', bytes: 2669395385,
    ledger: '686676d162053dd9331ea98b7979187604a367ec426c2bdf8df0d934f173c326',
    manifest: '6fe46afac96b635d9fb9ca457088e3368dbf6ee52feee70a9dab334117390664',
    changes: '9e0b50935e4ba8539a3ffc1ab3dc214e0584bba9703078ef6a54198ab9702c42',
  }],
  ['sim-60', {
    parent: 'sim-59', bytes: 2669395385,
    ledger: 'f8d134e35823d65374a6dce407a5b89514acb1522908b349c81473393f53fccd',
    manifest: '499b5277f76af8e442fca9ac46e0daa66e5b72c6e275b052936f3b64b22b8d6d',
    changes: '2f83212573f01758ce28ce33797e11a84f4703b696350efcfb012107e4dad7ac',
  }],
  ['sim-61', {
    parent: 'sim-60', bytes: 2669349541,
    ledger: '5f65b439903231a630614533d140b81d24a8afd7ae31aa42ba6c63473e689d06',
    manifest: '5be45e6d5c41b7bcf7b448a61b519586e55bd018790bcf832299e85caf4c5588',
    changes: '4c21e2510a96b899e1c352659bbc7745048b640746219ce0de500025072c82ca',
  }],
  ['sim-62', {
    parent: 'sim-61', bytes: 2669485765,
    ledger: 'ffb9fa6fa485f20c45d4bf4c1bd2c317b22a7b77d282c1544a2dbce76c64f0c5',
    manifest: '627e5e481cc9c5144b4e0164fa738b172d1aefc521d4ef65fb70444e3d621803',
    changes: '3a4eff3f284ce90721396749e7f7952e751b78bd08938eb9536dd4da256c9704',
  }],
  ['sim-63', {
    parent: 'sim-62', bytes: 2669485765,
    ledger: 'acbb41498c5c507e93010adea618e3727faeec71f4808a5355e139123c4b369e',
    manifest: 'd48ce1fdc702d2cde6a79d70236e39379f0cc8954d56ad2705252a396cb5a436',
    changes: 'fdcae9798632d70e6eecf01551ee8c7a611711f4d1135da66c3a68200c696025',
  }],
  ['sim-64', {
    parent: 'sim-63', bytes: 2669485765,
    ledger: '9fd2a8009eaf1ab7b225e026b290f1510918e19d6f7d486c0c594b5143785183',
    manifest: '7dc6a634cb0ff6c09c6334380a6f3821f8ffd8a11522a2b5d4bf2e7fcb0c97c4',
    changes: '74b4536f5e52c795ccd88f66cdfcedcb1cf581e01d6dee9f6ba1f1031b8d1e5d',
  }],
  ['sim-65', {
    parent: 'sim-64', bytes: 2669485765,
    ledger: 'cc4a0faf31710388ecb614105c94c243ba0bc92fa7def83c7c73ae4da6aec802',
    manifest: 'f2f9a8912479736e8f711e1a9c9b7f74c6f2b859612b995a6dbb67aa2e4f9849',
    changes: 'bc7e0a5e25c58c49809104d20f69f50254ad6d7e8c6b2eb4f6c80040306ad570',
  }],
  ['sim-66', {
    parent: 'sim-65', bytes: 2669485765,
    ledger: 'c0b8ba3418900e0c6e29343e772baab70852cf3af30cef0ac83db223f194e968',
    manifest: '130fc78f698190598bc0ebccab26e88c6ae7dc55a2afcf1e4fee2cd0bfbe78cb',
    changes: '3517d2e3e70aebb28a483099054cbd381f8ca8edb813e0f40a12164d386b4f08',
  }],
  ['sim-67', {
    parent: 'sim-66', bytes: 2669485765,
    ledger: 'f4e869716a179ac801fc6ee2cbcf4ea201027751480c714dfc56500e4ae27bd8',
    manifest: 'f72fbdd8239b653f320dff2bb7a00f88cd247c9c0c9045de3e32e9dbf4f1e02f',
    changes: '7d5987f2355dd81cf045500509909d950299160e6e2a362ee0d1e187b654a41c',
  }],
  ['sim-68', {
    parent: 'sim-67', bytes: 2669485765,
    ledger: 'fcf1da9283063f2e52025c4aee85aecd6fe79a19bd82d25d128c42a65e26dd74',
    manifest: '158ef350a886d43e2391edf520836cb1595b4a512bfc0571ae4e45227d5ff4c2',
    changes: '37bbb0f468cfafe3a5b7d1e985b5d3758af127f202f32a8e2f954f2f32d83067',
  }],
  ['sim-69', {
    parent: 'sim-68', bytes: 2669381029,
    ledger: 'bc3adcdcd73008cdfb23f00a7750643fff56ef6eb1132fb5ddbcace22bc47bc1',
    manifest: 'a2b96494cf3e926a24643fe2f9bcd271940ab350a0885ced59c040ee1c65ca1c',
    changes: 'b3e20bd6e514f983e6fc4784bb12c4cf4c188cc655abab6e617f19c80a9493dc',
  }],
  ['sim-70', {
    parent: 'sim-69', bytes: 2669220201,
    ledger: 'ee1f3e3e76d4ffb4744bdd86c97fcea239bdc294e82cd176ca0bbb4bb90bfe0d',
    manifest: '685947e14f1b9451d0b5d7d7db8557371dcc5dcaab16d10fb93ab25b4f690bc0',
    changes: 'b4a433cd7b8dff20bafeb526c605fbc15e74b0bf912aa61a1ecc4ca236dab7f8',
    actions: [
      'content/projectiles/cankriltorpedo01/cankriltorpedo01_lod0.scm',
      'content/units/ueb2401/ueb2401_aopen.sca',
    ],
  }],
  ['sim-71', {
    parent: 'sim-70', bytes: 2669225537,
    ledger: '08b5d94e7ee32e31e5b286b915ce40f9b21f9f5df777a087f333b27927b23511',
    manifest: 'f7adc2261aec150f95fa1cf22ed85e80d090bd9ad25c87199e360db4e76084ef',
    changes: '8de09a569386dd309514812226367b8433e674eee0abe717d9d2ce3bf039c295',
  }],
  ['sim-72', {
    parent: 'sim-71', bytes: 2669225537,
    ledger: '2c9bc769b8a02b32356d95da23e9a1fed3b1d88a5b4079056d06b96743b95783',
    manifest: '4df11e4bdf19e7b27a0688252d88302fe525c7e78a1dee097522c7f6db81cc0c',
    changes: '633e9543c8fcc1238d46fca2037e7410ea8dca2caa95685eae93b5f929679740',
  }],
  ['sim-73', {
    parent: 'sim-72', bytes: 2669253065,
    ledger: '2d3fe69183f02d0db8920820895cc85c83bacca76e84ca6f93d909f67d7bc52d',
    manifest: 'beca2b3b8fa4b9a0d4e72ccc0c48f3a6e501335f0b702888a346266b517f9fe7',
    changes: '36aec14419d9b0c79952638a96139750c4becd019344b39a47c159d4bbc0c9ca',
  }],
  ['sim-74', {
    parent: 'sim-73', bytes: 2669267161,
    ledger: '3b4dd05ee4947947a657251df26089d3591e0a402d1282f5027e2bd9ab072207',
    manifest: '2439bd0d0aa79f7a51de2db357c1948b198b7eb4696b05661c685c26d078ce53',
    changes: '8c461fc1f216818918e0ab8f7dcd8814d09d2aa30cf53a0851c665c8833e939f',
  }],
  ['sim-75', {
    parent: 'sim-74', bytes: 2669188501,
    ledger: 'bb36669367671c8fa3db3910d5c29250f652cb1afb3177b4c74024602580dcda',
    manifest: 'f565f414359ab33f09d57b42394c72dede4f1535353493198c0fbe995f6bdcfc',
    changes: '2ad9631ab9e64e1f9b2a55d87d59a442db8ca8ab7635abf24c065781a0257728',
  }],
  ['sim-76', {
    parent: 'sim-75', bytes: 2669232577,
    ledger: 'c2c8eac282700a42677ed554794cba12e8efbe6314f9594ad257996062f7f8d6',
    manifest: '708ddbd69546f046a9e9f101ced749d56d20b9873b42c4ebf1555b00ab43d601',
    changes: 'abb4fd23cacb13a7775ea29902c701eb239bc218d09c5a36780a8c1479badc9f',
  }],
  ['sim-77', {
    parent: 'sim-76', bytes: 2670147357,
    ledger: '6f009065edfd1e7b2db66f0f69424bd7892caeb1b23d52d5088dccdd2cf5d81c',
    manifest: 'f665a38657673e460ae38c473131e07c40da8b35b4badd49e712f44bcf8c5969',
    changes: '1cb5280c63ff8593c4d4cdbcf5d4086c416a276755577ea254e371150f6bc9f1',
    actions: [
      'content/units/uab2305/uab2305_alaunchsequence.sca',
      'content/units/ual0401/ual0401_aactivate.sca',
      'content/units/ueb2305/ueb2305_aopen.sca',
      'content/units/urb2305/urb2305_aactivate.sca',
      'content/units/url0402/url0402_aactivate.sca',
      'content/units/xrl0403/xrl0403_awake.sca',
      'content/units/xsb2305/xsb2305_aopen.sca',
    ],
  }],
  ['sim-78', {
    parent: 'sim-77', bytes: 2670147357,
    ledger: '24c7becda6b21bb27a4d455ece6bf5466a9891eb16848a5f699c74818a37469f',
    manifest: 'cedac37003bf2184c2c249d20c32c4d63f1ef9693bdd03aac42d592a007b13fc',
    changes: 'f62be5b168354a90dec7b68324dfb2d14fa42c5440086533c7010d3a5c054ccf',
  }],
  ['sim-79', {
    parent: 'sim-78', bytes: 2670147357,
    ledger: 'b8a7c44cf6207977e76292cf837e348db0653ddfc26cb0bf11369057bf39a9b4',
    manifest: 'a54c2ddc444a3b78839bdc1dddb8196cfdae6ddeb67496fff79a0ca3a5e4eafc',
    changes: '8911356e7c4e3658f46cda0269e9c3300458e64d99e9bfc87458e67a520773e5',
  }],
  ['sim-80', {
    parent: 'sim-79', bytes: 2670159893,
    ledger: '41d848d2657fdd61da9654a080d3d75f4ba4052a885c95de20f37403f23b4a63',
    manifest: '6efe7a075691362e3e10348fe74dd9b930f9dd6c863157ab8089574f85d988ff',
    changes: 'e907bfea7fd3cb69f78068ec5f0a6d2a671e72edf4de46dc7326c7d871aad851',
    actions: [
      'content/units/urb4202/urb4202_aopen.sca',
      'content/units/urb4204/urb4204_aopen.sca',
      'content/units/urb4205/urb4205_aopen.sca',
      'content/units/urb4206/urb4206_aopen.sca',
      'content/units/xeb0104/xeb0104_aupgrade.sca',
    ],
  }],
  ['sim-81', {
    parent: 'sim-80', bytes: 2670351493,
    ledger: 'd594bb9c6720437e6afba37ba901ceedf2ecb5a3ab4079a7efa2a9446d20f41f',
    manifest: '8bc25d7e42b93a915ee46887e518a2b65ad0ec18f7c47aad2ce4c308c992eab7',
    changes: 'f94df18cbb9d1e231040011bc7a85d347528741ff3e8f4f8c278dfd1ae5432d4',
    actions: [
      'content/units/uab2108/uab2108_aopen.sca',
      'content/units/xsb2108/xsb2108_aopen.sca',
    ],
  }],
  ['sim-82', {
    parent: 'sim-81', bytes: 2670351493,
    ledger: 'e32a8a007e4de8ac911427eb3420162e2d1b0ab0553f39e7fdbdf2b8897d5775',
    manifest: 'fedef35cdf9a0324a3c1d1ffdf21fe7b4529bc5703a67a914f78dec5e8623f4d',
    changes: '39186bede09ad1c6770115c44ee075da66f3f8a79f149cd9379e39b7f0b2ccdb',
  }],
  ['sim-83', {
    parent: 'sim-82', bytes: 2670462509,
    ledger: '1a26bb1a1e3879561c7ef0c00332157522975502d1d92c04b82134c53649a8ed',
    manifest: '757f4952a1db3fb02a09d2f0ba6a4930cbca5c97ab1d219863f4c521ca017c37',
    changes: 'e747aaef39e4f7c6ad2b28bcaa77ef1367e0c936fcba2984ba143ed42c43f246',
    actions: [
      'content/units/uab4201/uab4201_aopen.sca',
      'content/units/ura0401/ura0401_aland.sca',
    ],
  }],
  ['sim-84', {
    parent: 'sim-83', bytes: 2670485977,
    ledger: 'd3f831a0d01a2b83743c74c7c918388e0ddaebf75697ef075666fac2673ba9e2',
    manifest: '4e4e0082639b3b4d610f0106de284857da4ffc05758960ab7f1b631c0a3b5387',
    changes: 'fff00f5c5f3eb88a5eec043300294eff9825fb4aa30e6fce8eed1f309554d058',
    actions: [
      'content/units/uel0111/uel0111_aopen01.sca',
      'content/units/uel0304/uel0304_aactivate.sca',
      'content/units/xsl0111/xsl0111_areload.sca',
    ],
  }],
  ['sim-85', {
    parent: 'sim-84', bytes: 2670599533,
    ledger: '89f52beda517ca196bf85ed0e31719332af23b529a63e6abb75fbec6bd49ebff',
    manifest: '09464bc69082aeaf2c790fb0a02f8cd281b3bd9f5a9a41de19feda7857c41906',
    changes: 'b2b33748597f06b7b1b65877e0e3055b97ed14d5f7c2d7019d7a4a4487657a4b',
    actions: [
      'content/units/url0401/url0401_aopen.sca',
    ],
  }],
  ['sim-86', {
    parent: 'sim-85', bytes: 2670601049,
    ledger: 'e990b4ade58bcf7af0f6742d20256dd275552f4e6463e6b2936bf3a51e2a644b',
    manifest: 'ead609ef776509a09cd1341889cd8e56ec0100e4e83f459d73ecbab7cfda89ed',
    changes: '81d86edb5d995f22b2c7e3c0a6c7810c536fad6fa7f3a55e6f7cec1a69064520',
  }],
  ['sim-87', {
    parent: 'sim-86', bytes: 2670693517,
    ledger: '8d8d46b68beabe619a6c837ec3746839b11571ac4dd7323fd815950edf1ee595',
    manifest: '098358f285fe1c69afefab1ea5cf63877e120a948cf2a6df4689b81f589f9820',
    changes: 'e4205c392f7d6b0e55947dc0500d68bbee70ae55b5f1a698f44881fa431c15a4',
    actions: [
      'content/units/del0204/del0204_afold1.sca',
      'content/units/uab1202/uab1202_aupgrade.sca',
      'content/units/uab3201/uab3201_aupgrade.sca',
      'content/units/ueb3102/ueb3102_aupgrade.sca',
      'content/units/ueb3202/ueb3202_aupgrade.sca',
      'content/units/urb3101/urb3101_aupgrade.sca',
      'content/units/url0208/url0208_awheels.sca',
      'content/units/url0309/url0309_awheels.sca',
    ],
  }],
  ['sim-88', {
    parent: 'sim-87', bytes: 2671510333,
    ledger: '42c2ea0d34a7c638c3328acfa6c3a578b33bb75a4de3d0e8a0dfaef24959f715',
    manifest: '5246c3ce1cc43151cdd407587e68ebf876a559f5eed32bb0c4acc3b89e8d9f7a',
    changes: 'e82980026cd71208d2f3b7bb9df5ad6a83811d4d5919756330e0a1045aa939de',
  }],
  ['sim-89', {
    parent: 'sim-88', bytes: 2673926757,
    ledger: '812ffcb1bb1557e23796bd5d10a0fc5192ba771fce0c80bac9ee8899bc7c526e',
    manifest: '45ef66b9b41eb47357012bbba4bb7811e9cea39bc575490443d6503e1a4def70',
    changes: '8c78118c9e626a5b8836e18419387bfe9db7e8e829d41e86a363d9adc8f2e3a3',
  }],
  ['sim-90', {
    parent: 'sim-89', bytes: 2675696513,
    ledger: '10703fe2dffa97c7c5d2bc9510c5055aa6996f93b48f0149e53c1095042bea02',
    manifest: '6b5ad64b137c526eab40f841a88eaf5e8b48a5ff53a6b39df95853e0db9f9884',
    changes: 'a9b901748ccd5fa1c275043d3a7c59e48578e7e8d17c9e3d23537599d18c55ae',
  }],
  ['sim-91', {
    parent: 'sim-90', bytes: 2677949669,
    ledger: 'b2f5b02d3850555eac8c74347ed74044d1fb408cffc5d069eeaf802a3a8e1ca4',
    manifest: 'aab521b4a4c97f55e854e554d8b20d8c08d244a7a907e43b7fbb22e938f00b5f',
    changes: '04d791d68f5d983c52d9e020bfd7949bf5c82a923334044c1b5b9f3d84ac6ec3',
  }],
  ['sim-92', {
    parent: 'sim-91', bytes: 2678028493,
    ledger: '2fbecd27bcfc2e5f251585b7d663d916123eb86a5e5ccbe971913293cc7d1de2',
    manifest: 'a6cba82bd80e7957090af1749c58d4b1f4bec2f43bf971a316c3d122bde2d693',
    changes: 'f0640b2a6febd68b7cd355833eeb0ca6a083b9a7305baa268360f42b914224c2',
    actions: ['content/units/xel0209/xel0209_afold.sca'],
  }],
  ['sim-93', {
    parent: 'sim-92', bytes: 2686437289,
    ledger: 'ad78ad9caf725da01363264039326501c8d43ff49285280e676346123441bd25',
    manifest: '05fefb4f3608b69987b77aeabe0bb5a099951e0f0997172f0d219205126f7656',
    changes: '68994606c2c30e4872f2db24692ef77cd86fc047b4f911a748d77bd7cc1d8bff',
    actions: [
      'content/units/uab3202/uab3202_aopen.sca',
      'content/units/ura0401/ura0401_afoldup.sca',
      'content/units/urb3102/urb3102_aupgrade.sca',
      'content/units/urb3201/urb3201_aupgrade.sca',
      'content/units/urs0201/urs0201_awalk.sca',
      'content/units/xsb3102/xsb3102_aupgrade.sca',
    ],
  }],
  ['sim-94', {
    parent: 'sim-93', bytes: 2687772993,
    ledger: '453a7cadd0d2d82e543196992bd8c2471197966e43e99faf7b5f52c06dff2924',
    manifest: '9c00c447d210590a54ab6185d90862ebce0bd8f66adc696d8c8f3d5ef2b76203',
    changes: '95b06fa8500baceb9d05d4349b754356842ad69d3d4ebbc07048d1a1775625fe',
    actions: [
      'content/units/uab3102/uab3102_aopen.sca',
      'content/units/urb3202/urb3202_aupgrade.sca',
    ],
  }],
  ['sim-95', {
    parent: 'sim-94', bytes: 2689691849,
    ledger: '99b1f4e786b965648776446d77da27c780339035a90aa47181a652dc51671cab',
    manifest: 'be9ac97fbaeba45b614f6af876c9504793dfcf540e6a09fe3877665e1a7607dc',
    changes: '2e235e92c1925e387fbacce5cac7dcb5deffeb8eec5f151abe841e634402a1ba',
    actions: ['content/units/xea0002/xea0002_aopen02.sca'],
  }],
  ['sim-96', {
    parent: 'sim-95', bytes: 2690188365,
    ledger: '41e123e4c9ed88aeb959b9777ef7121f3a1878b88bf147740507829e0ac19d22',
    manifest: '7dcf3bdf2a1983a1a5928996cb11ad01957522f21cb88e826d80af2461f1cb08',
    changes: 'a12d245a1b0e7b35ca29bb05dcec924cde4e1835a90af4006aa9659f49639d01',
  }],
  ['sim-97', {
    parent: 'sim-96', bytes: 2690287217,
    ledger: 'd58dea2bbb880301929645300a291784c13fa7eaf58bba7ebc28fddc46d603bf',
    manifest: 'e2e6cde5becdac47215a4f2119ee7ce96d838d6282e977b448409b7d27eee023',
    changes: 'f68309e9ec6b2cb00da44bea799e8d0e7df62b8d34304380ecfb1ad73275a084',
  }],
  ['sim-98', {
    parent: 'sim-97', bytes: 2690358565,
    ledger: '8d9719c6a413f723ad486867282ec77d98f196521b4dc5f235fa6e05ca006022',
    manifest: 'ff36f00137543f8af1a052eb917fb95aaf2cac99de2b20a836353ef161eed9bf',
    changes: 'd89536eda30fa55648fba907fb2e9548a8fc902a3ebf712da8655737dbe6304c',
  }],
  ['sim-99', {
    parent: 'sim-98', bytes: 2690528189,
    ledger: 'e19dfa0a537b2ffaa4558f7b43cca2d34df4e847a5a0ea1da1adfd5f4d69059a',
    manifest: 'f27bdde8f03788a0d6f36ffdbea566f47420dfaab3eb34f2107583f546d018cf',
    changes: 'e1b991e51bc3cdecd61079ecded0c72644d9982d0e5072e5c6c6b89cd56c50d2',
    actions: ['content/meshes/game/ferry_lod0.scm'],
  }],
  ['sim-100', {
    parent: 'sim-99', bytes: 2690528241,
    ledger: '05888e682667b67f29b46a3faa60e0abd7036229b5a5fd01f99b7928c83daee4',
    manifest: '8be02bb020440493b117cfc5ef7ee1785e818cecd9c1c152824335e19f85f61d',
    changes: '3b4a1d5553ef1ae2ef511874b59f8c86e63d85e9f7c0995138cbf7910593a26e',
  }],
  ['sim-101', {
    parent: 'sim-100', bytes: 2690533837,
    ledger: '4afff452e300c2af9d15c14c972727923f79808683ba546b8fb73a49dd4a75c2',
    manifest: '3dfe4cf976a2ea9046cb7bb6223a9a56dbf116bc1c3cf47e93e3ca088710c534',
    changes: '5a719cedab74e82a7a6aea536d22e0d201081990a39c381f989c60cb34bd3275',
  }],
  ['sim-102', {
    parent: 'sim-101', bytes: 2690566225,
    ledger: '165100d6d09a889c9e01217c789abccfd38f0ef5f5368cf48606edbab98edeba',
    manifest: '12c6f9552c51167028507795b11661ed6d00a3194218d51cb22e113e1373d58c',
    changes: 'eacb39fcff5ded62d6bcf54c7f78455f3b4c9aabe78cc7fea1123d9950e9a83a',
  }],
  ['sim-103', {
    actions: [
      'content/units/uac1902/uac1902_lod0.scm',
      'content/units/url0101/url0101_aagro.sca',
      'content/units/uxb0000/uxb0000_lod0.scm',
      'content/units/xrc1101/xrc1101_afloat.sca',
    ],
    parent: 'sim-102', bytes: 2690731057,
    ledger: 'c0d4d8f65a14edbeafe84076218b2fda91788411ab738e0d6d94b7a3cdaf03a8',
    manifest: '668dcfb31c5e87625ee74bbd40df0cc70e5e0f5391c398e3df7a574a8b43e487',
    changes: '1756afb0c4ee49798266d026a90f43171d33cd5699a7a5ff845f43b9121d6ef7',
  }],
  ['sim-104', {
    parent: 'sim-103', bytes: 2690736797,
    ledger: '0fe48a04a369564ad947d21d859c5ce6be922dc6160ce62f98143217806a334f',
    manifest: '1bb879316e03bc5adb34164ea2a1d1de0213e4ee037ad028a0f82779d7cd8c40',
    changes: 'fe054ae0c1961e43bfc8cafe8cbe37ebd0a6a6f2d6c6d0387220b4bf89e55c3d',
  }],
  ['sim-105', {
    parent: 'sim-104', bytes: 2691085985,
    ledger: 'd479ae290e84beb578ff6b85269f9f73984bb86a6903e7287600894b41ccbba1',
    manifest: 'eeae315bab63c0f6847b239dc357a7cc580b0c9df3f142980797462c85957194',
    changes: '4c9c49d83b2cbe419e19f11c810ccd66dcb98a552c1d9da70c55a7c3dcafca6a',
  }],
  ['sim-106', {
    parent: 'sim-105', bytes: 2691127329,
    ledger: '42b8e4268c63e4e8d45c370542ae7b9659ebb7d019341abc8b4d1748b20358f3',
    manifest: 'd4d462bb1abbc5ad8393d2b0ec435a99a28e70e62775fd0705a85796f747d544',
    changes: '5112061e7f8a1d7b79201181ad21e9949203e5619443f9fcc6a6aadfbe0ab35e',
  }],
  ['sim-107', {
    parent: 'sim-106', bytes: 2691157649,
    ledger: '9261b4c5abf6755ae4de06f66b717d05688ebec77927e4bc37db419b4a2648f9',
    manifest: '2018112035d69d56f5f5df6f1f66972e2ebc643e2e49369cf6d38fcd0cfff9b7',
    changes: 'b696f3fa42939ac17ace0c71f0411e913e7a29fbec4ba0ead957f6822de03966',
  }],
  ['sim-108', {
    parent: 'sim-107', bytes: 2692023545,
    ledger: 'ea5466c73e1e6204629cf4b33f2e7afd241a0091560779fbab8352fac613062d',
    manifest: '64d8ea2ab0db4dd231ad1680a49433f3f3532e33d637da60444d5fed57b85156',
    changes: 'fbc534dd89b4497989b99a90deffa1ee89a9d42046214a755179f83a05a2f9bc',
  }],
  ['sim-109', {
    parent: 'sim-108', bytes: 2692027537,
    ledger: 'd51630f5daaf34fed5036850630fa176680c4360263f90a4c3b80405fcc4e2a4',
    manifest: '7c91dc212f690256d90e55f2f9ee9afe9f044157be3d0d939f854750af2fd49b',
    changes: '15457d26feaf093739708244c04b1051e238469c450611f2cc4f41d1a447a929',
  }],
  ['sim-110', {
    parent: 'sim-109', bytes: 2692047181,
    ledger: '75f1f150dd89ca304172561ea90718b8f33b643202d74a8f2bedce3746bdcc13',
    manifest: '5448afd5e0c2dd9d0c3d4c914e8f626644dceda038f75d28a9b649724de93b64',
    changes: 'e2f33bced30176a774178c81b90cb17c6dbc3df937588e2379817ae73f006909',
  }],
  ['sim-111', {
    parent: 'sim-110', bytes: 2692135093,
    ledger: 'e078e8618dd43aa3cf4eb9eb6497dd79a42494385137f5ed3651927fc5996e2c',
    manifest: '3074d15024482ceaddd295773607c67293d9907266eab2270591ee15eed7e9ff',
    changes: '762ff62f01a49e6d3c3ee62a89a6aef324f8b951036e740ccb8b494aa8da68f3',
  }],
  ['sim-112', {
    parent: 'sim-111', bytes: 2692175197,
    ledger: '92bf76754e2665d25b17df58830dcff3353003be08cf362feb6a65209418349e',
    manifest: '3cc172414f880ebceaeef74dcd01754a7018b50fabad36f7a133d07448cc71b5',
    changes: 'ab6f33f5a02502c3b33d458b5564ab771980b946a2264215483d2a7946085e3a',
  }],
  ['sim-113', {
    parent: 'sim-112', bytes: 2692270809,
    ledger: 'fbffcb7122af8bc7fbb3e1c42c6495058d30b08a44a56a701c901425039b01cf',
    manifest: '67573800cd265ef58f8dfa340be9856a1939cfb14c11e54021a6ed3af54b7e4d',
    changes: 'c67d6f0526e2437a43f9fdd0a4969410f07753a97e745a4b3a423efbff163ecf',
  }],
  ['sim-114', {
    parent: 'sim-113', bytes: 2692270809,
    ledger: 'a1e68e2edfd2799c139b018348cbe3ac5532bc316238e34bf02f89bb45f8d5eb',
    manifest: '9dfe01162b31f4e3a3d3b87580d1931498083f58170164e18946da4fd6083091',
    changes: '63cb5233fe6f3d86c83f3a10c8f8f3ec9a96fff8ef9a071d23be0e7a15b3f58a',
  }],
  ['sim-115', {
    parent: 'sim-114', bytes: 2692277889,
    ledger: 'c6231be34b719ec4de8924f615c19df85daac2f2a03e016fd666b0b36921b357',
    manifest: 'a7896e971a7745f46d6674d25a2c04b7963bf4aa9864f03a8585975eee0fa76b',
    changes: 'bad9578e2b013c772c6ca342c30b13d35d0b43cb9e78620768dcc8c1d24dbdb5',
  }],
  ['sim-116', {
    parent: 'sim-115', bytes: 2692280161,
    ledger: 'e2b2c62c50dd949f17436e8a6caedde43795885afa0fa50334a498645cbbd5fd',
    manifest: 'cf4af52ff44d497e1355f6d06e284c7f060d3976500a6de20facefe70f05bfa6',
    changes: '79478a2d13dd23dc626b50e2fe87168faf721fe159d70be9214ae41abe01d9db',
  }],
  ['sim-117', {
    parent: 'sim-116', bytes: 2692289769,
    ledger: 'ed413691fe37b19f5de562dcc9e8441aa4eb0c3b23996034d133321e950815d0',
    manifest: 'fd11fd934cc28576076f2bda03a45d219e7201bab9879ea40314a2d4e55ec416',
    changes: '6e8f020220d0d8c65cb361ec16918e33deec20bfa1abbc826931223248768060',
  }],
  ['sim-118', {
    parent: 'sim-117', bytes: 2692297133,
    ledger: 'bcbd5121e37ef1c3a36e205fa098e252f0e2489e2fcb92821e40e15a71dade51',
    manifest: '9e574b011d9ae59d4bdf123eca4de67dedddd21e0ba2f2707f16f37bfd3ce998',
    changes: '7be0955093e69e0b3cdea9d21c5241f110025e7534c3d9f1e6b61b1483dd0834',
  }],
  ['sim-119', {
    parent: 'sim-118', bytes: 2692320905,
    ledger: '52d92b7e689607cdbef9909fa57e4d1078750e188972aecc4b8d1b8a662d2984',
    manifest: '60763c52bf874cd582d87f9511de7acba093b2ada14cc81d62386322ea2fa31a',
    changes: 'd859438597b17c14eca92ab8b91db95271d88fc667e161cb98d17e7522009f1e',
  }],
  ['sim-120', {
    parent: 'sim-119', bytes: 2692584901,
    ledger: 'e3a398fbe3b0f020a1276993d81c05d85eb92244e92f00cd72ea0e6261b2800d',
    manifest: 'a45adb44dfac08d9155c42377951568fa7891e23b9e4c596f96acf7b0e3a60d9',
    changes: '7e0b0f30f97048c822e602fa1d3cd3d98f732cc728b11585f5bd14cdebb62150',
  }],
  ['sim-121', {
    parent: 'sim-120', bytes: 2692733737,
    ledger: 'b38c0a15d65915e0b4676737e84cb55fffde89d204a693cc6d61ddc4d0a5f656',
    manifest: 'b5045cabd388d8c4ee3c27173f2e8ca10499858b311543ccffbeb00997b4f199',
    changes: '4920e89feb5d0e92cf97e4884b01e9d324ff282fba4bd8700182d8d1cd434181',
  }],
  ['sim-122', {
    parent: 'sim-121', bytes: 2692774753,
    ledger: 'a63963004f7f0ca8ac93a49575cfd1d7d442bafc261c9fda54b8fafe9ca14766',
    manifest: 'df2a587dec9bc209bb797f3f8836ab678065a216578219cffa2973d65c1ba4ac',
    changes: '8e9910259cbcab3f4578b42b72e6eb8854a3446257c6b03bdc525911f4e05291',
  }],
  ['sim-123', {
    parent: 'sim-122', bytes: 2692850905,
    ledger: '149dffd4fa4902ff4a78326adc5b0f33876be04ff7911cc494af84453991e243',
    manifest: '229dcfa587b435e0aac2b3c825f35897d14dc3c36421b345cba9b446860daa3d',
    changes: '00b9cfb78562b92ae092841745d54b87d3cc6b51c6c2dcaf1ec793f66ccce0b0',
  }],
  ['sim-124', {
    parent: 'sim-123', bytes: 2692863745,
    ledger: 'e52101222a520ba1b681369bcfe287231a99439446ed6fc77afeb4882a482c37',
    manifest: '7063335827eae1e147c0019521b99b49d494e2dcc01823d7fe52f7045a568ec2',
    changes: 'a8a7c2dfd5a4c29ffff969f989c4a99580734a7f1efd7b51b849573836827fe2',
  }],
  ['sim-125', {
    parent: 'sim-124', bytes: 2692914717,
    ledger: '0076e534acacb17164a88f1df0cef100bd497c24605e61277415940da50c87b0',
    manifest: '8a0b5778e757f4ff2d2ceee27a380c9ec4710e93f98329beca5bdfaa1d530415',
    changes: 'ba9ac875efc1eb347572a92b11ce939e6e246cd9e3d03ae36a741274b015239e',
  }],
  ['sim-126', {
    parent: 'sim-125', bytes: 2692916709,
    ledger: '3f2768c75c9b1008c6d0dabc540bbca284c309f1d3e2da6ca1e50d97408760d8',
    manifest: 'a6a97fbfaca3a0e61a8d50305057cb1194fb6ea85d1004dc68f9314aa947b802',
    changes: 'f020088e49178ce070fb250938caf2d8fbb000781149b9ebfeb7882b0e20b169',
  }],
  ['sim-127', {
    parent: 'sim-126', bytes: 2692950837,
    ledger: '90e902fd007ca5430836ea082f0b69c05ae7ce3c9f73a2681f8656e2cd99b2eb',
    manifest: '0f7a82300406606af11979207145e4fe6c174968964f8e18c94fb60b56e44d71',
    changes: 'a948236f8a7c864487cc0657dfed0b0c7370f43fa59836bc0310656d8b1ca0c6',
  }],
  ['sim-128', {
    parent: 'sim-127', bytes: 2693539665,
    ledger: 'fd3483cd6432e3d9bd2e2781929b916797e6ebf2169f4ea9b79f3195bcbb2fb0',
    manifest: '0966fc04d8122e5183cf65754fedadce27b899cf241a586c42700ab8906e3f9b',
    changes: '056378b7096dc9e33b6dc5de0438a666b1aebe47c1e7b3b131dee4bf89e8b357',
  }],
  ['sim-129', {
    parent: 'sim-128', bytes: 2693542417,
    ledger: '7e048a38cbcfa3a118633417e255d4652c7e04da17ea46658f2f57ae3e026ed0',
    manifest: '4d2994cda696b6b05a99cc0c6380c86e11f80a688d73901bb9300e86cb2c6d74',
    changes: '0c49e7412feff529f1039ab812496ab256021cdd2a232034989a7b6e0726d2d6',
  }],
  ['sim-130', {
    parent: 'sim-129', bytes: 2693543849,
    ledger: '28c6d6211b487e80bbf1c1ae8457895580358b8af610b90a01f174562fcffa1f',
    manifest: 'fe15b676d1353fe2cb28c80b326cfd9ec27bb78da4fc90d39d09cb24717488f5',
    changes: '84915c36158108cd0d40aa59d2df98b4d1a4e4cec0015b004bf752059b6bb1a3',
  }],
  ['sim-131', {
    parent: 'sim-130', bytes: 2693552169,
    ledger: '1c638cc7b11f6782b0333e61e83306717833589422717ef7575f933e6ffda065',
    manifest: '5edf2aa8ac664d55aff82456c6df1e7e3b4e620bfacadc30e0cc2f51fd4f856e',
    changes: '56cb4d228731b096ebcc709332754a9168a11299192e851e1f0dfd1a4555ba8f',
  }],
  ['sim-132', {
    parent: 'sim-131', bytes: 2693562017,
    ledger: '376e2698e9003f27060ec66dbca0671ab42666766ff086c659fc8d64c675f0a2',
    manifest: 'df02d6c4069d20fdb988c5d6ef318eb0036db874213e30a47462432d1f1bbcf9',
    changes: 'd9ebc789f15f7f00e2336d45b863854191442b3683261fe40d9f8a07304b124e',
  }],
])

export function desktopArguments(values) {
  const override = values[0] === '--edition'
  const edition = override ? values[1] : 'sim-24'
  const [mode, ...args] = values.slice(override ? 2 : 0)
  assert(providers.has(edition), 'Unknown installation edition')
  assert(mode && mode !== '--edition' && !args.includes('--edition'), 'Expected a mode after the edition')
  return { edition, mode, args }
}

export function applyChanges(base, changes) {
  const index = new Map(base.map((row, i) => [row.path, i]))
  const rows = base.slice()
  let previous = -1
  for (const row of changes) {
    const i = index.get(row.path)
    assert(i > previous && base[i].sha256 !== row.sha256, 'Invalid update to the provider inventory')
    rows[i] = row
    previous = i
  }
  return rows
}

function directories(paths) {
  const dirs = new Set()
  for (const file of paths) {
    for (let i = file.indexOf('/'); i >= 0; i = file.indexOf('/', i + 1)) dirs.add(file.slice(0, i))
  }
  return dirs
}

export function addImages(base, additions) {
  const known = new Set(base.map(r => r.path.toLowerCase()))
  const dirs = directories(known)
  let previous = ''
  for (const row of additions) {
    assert(/^content\/(textures|env|units)\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.dds$/.test(row.path),
      'Expected non-map DDS addition')
    for (const part of row.path.split('/')) component(part)
    assert(row.path > previous && !known.has(row.path) && !dirs.has(row.path),
      'Reordered or conflicting image addition')
    for (const dir of directories([row.path])) assert(!known.has(dir), 'Image below file ' + dir)
    record(row, row.path, 'reproduction', '', '')
    previous = row.path
  }
  return base.concat(additions).sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)
}

function updateModels(base, changes, actions = []) {
  if (!actions.length) return applyChanges(base, changes)
  const additions = changes.filter(row => actions.includes(row.path))
  assert(additions.length === actions.length && additions.every((row,i) => row.path === actions[i])
    && !base.some(row => actions.includes(row.path)), 'Invalid action addition')
  assert(changes.every((row,i) => !i || row.path > changes[i-1].path), 'Unordered model changes')
  const replacements = applyChanges(base, changes.filter(row => !actions.includes(row.path)))
  return replacements.concat(additions).sort((a,b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)
}

const verified = new Map()

export function catalog(edition = 'sim-24') {
  return structuredClone(installation(edition).manifest)
}

function installation(edition) {
  const expected = providers.get(edition)
  assert(expected, 'Unknown installation edition')
  const cached = verified.get(edition)
  if (cached) {
    for (const [file, identity] of cached.inputs) pinned(file, identity)
    return cached
  }
  const parent = expected.parent && installation(expected.parent)
  const inputs = new Map(parent?.inputs)
  function read(file, identity) {
    inputs.set(file, identity)
    return table(file, identity)
  }
  const revision = 'reproduction-' + edition
  const base = parent
    ? parent.manifest.files.filter(f => f.source === 'reproduction')
    : read('reproduction/sim-24.tsv', providers.get('sim-24').ledger)
  const changesFile = 'reproduction/' + edition + '-changes.tsv'
  const changes = expected.changes ? read(changesFile, expected.changes) : []
  const additionsFile = 'reproduction/' + edition + '-additions.tsv'
  const additions = expected.additions ? read(additionsFile, expected.additions) : []
  const generated = expected.additions ? addImages(base, additions) : updateModels(base, changes, expected.actions)
  const ledger = generated.map(row => [row.path, row.bytes, row.sha256].join('\t'))
  assert.equal(digest(['path\tbytes\tsha256', ...ledger, ''].join('\n')), expected.ledger, 'Changed provider ledger')
  const runtime = read('reference/runtime-inputs.tsv',
    '8a2d6fec07f9a5cf35c7474ee1da33f4f5eea9e0d2bce13463d21ba284a3cd73')
  const fields = read('atlas/fields.tsv',
    '15a938195f598a1912784db25dbc0ead9542b696bb4c5a7ca92c9ede4b1c0876')
  const changed = new Set(changes.map(r => r.path))
  const files = generated.map(row => {
    const inherited = row.reference ?? (expected.additions ? 'spec/' + additionsFile : 'spec/reproduction/sim-24.tsv')
    const reference = changed.has(row.path) ? 'spec/' + changesFile : inherited
    return record(row, row.path, 'reproduction', reference, revision)
  })
  const generatedCount = base.length + additions.length + (expected.actions?.length ?? 0)
  assert(files.length === generatedCount && total(files) === expected.bytes, 'Unexpected provider inventory')
  const names = new Set(files.map(f => f.path))
  const scenarios = fields.map(({ id, title, scenario, slots }) => {
    assert(names.has('content' + scenario), 'Missing scenario ' + id)
    return { id, title, scenarioFile: scenario, slots: Number(slots) }
  })
  assert(scenarios.length === 61 && new Set(scenarios.map(s => s.id)).size === 61, 'Invalid catalog')
  for (const row of runtime) {
    const { source, relative } = row
    const binary = source === 'engine'
    files.push(record(row, (binary ? 'bin/' : 'packages/') + relative, source, relative, binary ? engine : '3840'))
  }
  files.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)
  assert(files.length === generatedCount + 191 && total(files) === expected.bytes + 799790333, 'Unexpected installation size')
  checkLayout(files)
  const manifest = { format: 1, revision, engine, faf: 3840, scenarios, files }
  assert.equal(digest(json(manifest)), expected.manifest, 'Wrong installation manifest')
  const result = { manifest, inputs }
  verified.set(edition, result)
  return result
}

const chunk = Buffer.allocUnsafe(1024 * 1024)
function identity(path) {
  const { size } = plain(path, 'file')
  const input = openSync(path, 'r')
  const sha = createHash('sha256')
  let bytes = 0
  try {
    for (;;) {
      const n = readSync(input, chunk)
      if (!n) break
      sha.update(chunk.subarray(0, n))
      bytes += n
    }
  } finally {
    closeSync(input)
  }
  assert(bytes > 0 && bytes === size, 'Empty or changing file ' + path)
  return { bytes, sha256: sha.digest('hex') }
}

function match(path, entry) {
  const { bytes, sha256 } = identity(path)
  assert(bytes === entry.bytes && sha256 === entry.sha256, 'File mismatch ' + entry.path)
}

function inspect(root, entries, used) {
  const files = new Map(entries.map(f => [f.path, f]))
  const dirs = directories(files.keys())
  let log = false
  function visit(dir, prefix) {
    plain(dir, 'directory')
    for (const child of readdirSync(dir)) {
      const path = join(dir, child)
      const name = prefix + child
      if (dirs.has(name)) visit(path, name + '/')
      else if (used && name === 'bin/replay_keyframes') {
        plain(path,'directory')
        assert.equal(readdirSync(path).length,0,'Replay directory is not empty')
      } else if (used && name === diagnostic) {
        plain(path, 'file')
        log = true
      } else {
        const entry = files.get(name)
        assert(entry, 'Unexpected file or directory ' + name)
        match(path, entry)
        files.delete(name)
      }
    }
  }
  visit(root, '')
  assert(!files.size, 'Missing file ' + files.keys().next().value)
  return log
}

export function verify(manifest, directory, used = true) {
  const root = physical(directory)
  separate(spec, root)
  const text = json(manifest)
  const file = { path: 'manifest.json', bytes: Buffer.byteLength(text), sha256: digest(text) }
  const log = inspect(root, [...manifest.files, file], used)
  return { sha256: file.sha256, files: manifest.files.length, bytes: total(manifest.files), diagnostic: log }
}

export function install(manifest, generated, engineDir, packages, output) {
  checkLayout(manifest.files)
  const roots = { reproduction: physical(generated), engine: physical(engineDir), faf: physical(packages) }
  const target = physical(output, 'new')
  separate(spec, ...Object.values(roots), target)
  inspect(roots.reproduction, manifest.files.filter(f => f.source === 'reproduction'), false)
  using stage = mkdtempDisposableSync(join(dirname(target), '.install-'))
  const tree = join(stage.path, 'tree')
  mkdirSync(tree)
  const dirs = new Set()
  for (const entry of manifest.files) {
    const from = roots[entry.source]
    let source = join(from, entry.path)
    if (entry.source !== 'reproduction') {
      source = physical(join(from, entry.reference), 'file')
      assert(source === join(from, entry.reference), 'Input name differs ' + entry.reference)
      match(source, entry)
    }
    const file = join(tree, entry.path)
    const dir = dirname(file)
    if (!dirs.has(dir)) {
      mkdirSync(dir, { recursive: true })
      dirs.add(dir)
    }
    copyFileSync(source, file, constants.COPYFILE_EXCL)
  }
  writeFileSync(join(tree, 'manifest.json'), json(manifest), { flag: 'wx' })
  const summary = verify(manifest, tree, false)
  for (let attempt = 0; ; ++attempt) {
    if (attempt) physical(tree)
    absent(target)
    try {
      renameSync(tree, target)
      break
    } catch (error) {
      const busy = error.code === 'EPERM' || error.code === 'EBUSY'
      if (!busy || process.platform !== 'win32' || attempt === 6) throw error
      const delay = Math.min(40 * 2 ** attempt, 640)
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, delay)
    }
  }
  return summary
}

const controls = new Map([
  ['train', ['D07/train.steps', '1050', '82ae755713b6872cce0dcdb27dfb92266307d43f2c1486be82a47093a6feeeb7']],
  ['finish', ['L02/finish.steps', '650', '3e7ea26c3908c8b26d7ee7ad8693d999db205fe12bee461fa99f7e3140b1683d']],
])

function environment(session) {
  const folders = {
    LOCALAPPDATA: 'profile/AppData/Local', APPDATA: 'profile/AppData/Roaming', USERPROFILE: 'profile', TEMP: 'temp', TMP: 'temp',
    SCFA_ONLINE_VAULT: 'vault', SCFA_SHADER_CACHE_DIR: 'shaders',
  }
  const env = {}
  for (const [key, value] of Object.entries(process.env)) {
    if (!/^SCFA_/i.test(key) && !Object.hasOwn(folders, key.toUpperCase())) env[key] = value
  }
  for (const [key, dir] of Object.entries(folders)) env[key] = join(session, dir)
  return { env, directories: [...new Set([...Object.values(folders), 'cache', 'profile/Documents'])] }
}

export function launchPlan(manifest, mode, directory, output, ...values) {
  const live = mode === 'play' || mode === 'control'
  const hidden = mode === 'control' || mode === 'inspect'
  assert(live || mode === 'watch' || mode === 'inspect', 'Unknown launch mode')
  assert(mode === 'play' ? values.length <= 3 : values.length === 1, 'Wrong number of launch arguments')
  const tree = physical(directory)
  const session = physical(output, 'new')
  separate(tree, session, spec)
  const cwd = session
  const exe = join(tree, 'bin', 'main_x64.exe')
  const path = file => join(session, file)
  const prefs = 'Field-' + randomUUID() + '.prefs'
  const args = [
    '/init', join(tree, 'init.lua'), '/prefs', prefs, '/cachedir', path('cache'), '/log', path('game.log'),
    '/nosound', '/notelemetry', '/nobugreport', '/nosteam',
  ]
  if (mode !== 'inspect') args.push('/profile', 'West', '/windowed', '1280', '800', '/d3d12', '/nomovie')
  let steps, input
  const recording = path('game.scfareplay')
  if (live) {
    const [id = 'relay_plain', faction = '1', seed = '173'] = mode === 'play' ? values : []
    const field = manifest.scenarios.find(f => f.id === id)
    assert(field, 'Unknown field')
    assert(/^[1-4]$/.test(faction), 'Invalid faction')
    assert(/^[1-9][0-9]{0,9}$/.test(seed) && Number(seed) <= 2147483647, 'Invalid seed')
    args.push('/map', field.scenarioFile, '/faction', faction, '/seed', seed, '/savereplay', recording)
    if (mode === 'control') {
      const control = controls.get(values[0])
      assert(control, 'Unknown control')
      const [file, ceiling, sha256] = control
      steps = pinned('reference/fixtures/' + file, sha256)
      args.push('/testinput', path('control.steps'), '/exitattick', ceiling)
    }
  } else {
    const replay = physical(values[0], 'file')
    separate(tree, session, spec, replay)
    assert(basename(replay).endsWith('.scfareplay') && basename(replay) !== '.scfareplay', 'Invalid recording')
    input = { path: replay, ...identity(replay) }
    if (mode === 'watch') args.push('/replay', replay)
    else args.unshift('/replaykeyframes', '--replay', replay, '--focus', '0', '--bot-obs', path('view.jsonl'),
      '--bot-obs-every', '1', '--disk-trace', path('access.txt'), '--blueprint-order', path('ordinals.txt'),
      '--digests', path('digests.txt'), '--state-digests', path('state.txt'))
  }
  const { env, directories } = environment(session)
  return { mode, tree, session, recording, input, steps, directories, exe, args,
    options: { cwd, env, shell: false, windowsHide: hidden, timeout: hidden ? 600000 : 0 } }
}

function start({ session, exe, args, options }) {
  const logs = []
  try {
    if (options.windowsHide) {
      for (const name of ['stdout.txt', 'stderr.txt']) logs.push(openSync(join(session, name), 'wx'))
    }
    const stdio = logs.length ? ['ignore', ...logs] : 'inherit'
    return spawnSync(exe, args, { ...options, stdio })
  } finally {
    for (const fd of logs) closeSync(fd)
  }
}

export function waitForStart() {
  for (const fd of [0, 1]) {
    const info = fstatSync(fd)
    // Windows Node pipes report S_IFIFO even when isFIFO() returns false.
    assert((info.mode & constants.S_IFMT) === constants.S_IFIFO || info.isSocket(), 'Expected private launch pipes')
  }
  const ready = Buffer.from('READY\n')
  assert.equal(writeSync(1, ready), ready.length, 'Could not announce readiness')
  const token = Buffer.from('START\n')
  const reply = Buffer.alloc(token.length + 1)
  let size = 0
  for (;;) {
    const n = readSync(0, reply, size, reply.length - size, null)
    if (!n) break
    size += n
    assert(reply.subarray(0, size).equals(token.subarray(0, size)), 'Invalid launch acknowledgement')
  }
  assert.equal(size, token.length, 'Launch cancelled')
}

function launch(manifest, plan) {
  assert(process.platform === 'win32' && process.arch === 'x64', 'The desktop needs Windows x64')
  const { mode, tree, session, recording, input, steps, directories, exe, args, options } = plan
  const before = verify(manifest, tree)
  mkdirSync(session)
  const save = (file, text) => writeFileSync(join(session, file), text, { flag: 'wx' })
  const result = { status: null }
  try {
    for (const dir of directories) {
      const path = join(session, dir)
      mkdirSync(path, { recursive: true })
      plain(path, 'directory')
    }
    if (steps) save('control.steps', steps)
    if (input) match(input.path, input)
    save('request.json', json({
      before, mode, exe, args, cwd: options.cwd, hidden: options.windowsHide,
      timeout: options.timeout, input, steps: steps && digest(steps),
    }))
    if (mode === 'staged') waitForStart()
    const child = start(plan)
    result.status = child.status
    result.signal = child.signal
    if (child.error) result.error = child.error.message
    if (child.status !== 0 || child.error) process.exitCode = child.status || 1
    result.after = verify(manifest, tree)
    if (input) {
      result.input = identity(input.path)
      assert.equal(result.input.sha256, input.sha256, 'Recording changed during playback')
      absent(recording)
    } else if (child.status === 0 || lstatSync(recording, { throwIfNoEntry: false })) {
      result.recording = identity(recording)
    }
    if (child.error) throw child.error
    assert(child.status === 0, 'Native process failed with status ' + child.status)
  } catch (error) {
    result.failure = error.message
    throw error
  } finally {
    save('result.json', json(result))
  }
  return result
}

function main(...values) {
  const { edition, mode, args } = desktopArguments(values)
  const manifest = catalog(edition)
  if (mode === 'install') {
    assert.equal(args.length, 4, 'Expected generated, engine, FAF and output folders')
    return install(manifest, ...args)
  }
  if (mode === 'list' || mode === 'check') {
    assert.equal(args.length, 1, 'Expected just the installed folder')
    const summary = verify(manifest, args[0])
    return mode === 'list' ? manifest.scenarios.map(({ id, title, slots }) => ({ id, title, slots })) : summary
  }
  return launch(manifest, launchPlan(manifest, mode, ...args))
}

export { launch, physical, pinned, separate, table }

if (import.meta.main) {
  try {
    process.stdout.write(json(main(...process.argv.slice(2))))
  } catch (error) {
    console.error(error.message)
    process.exitCode ||= 1
  }
}
