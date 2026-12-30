import { createHash } from 'node:crypto'
import { hasFlightControls, hasCreationBindings, hasNavalTargets, hasActiveMounts, hasLineMounts, hasLightWalkers, hasPassengerFolds, hasMovingPassengers, hasBatteries, hasStrategicLaunches, hasStructureUpgrades, hasFiringPaths, hasAirSeaFire, hasBeamOrigins, hasSorties, hasFixedFire, hasContactActions } from './edition.mjs'
import { requireFact } from './tables.mjs'

const tables = [
  'access-differences', 'access', 'actors', 'commands', 'controls', 'counts', 'coverage', 'error-order',
  'logged', 'lookups', 'model-queries', 'observed', 'order', 'outcomes', 'playback', 'prior', 'reads',
  'reports', 'requests', 'runs', 'samples', 'statuses', 'targets', 'trial', 'warnings',
]

const additional = {
  T57: [],
  T63: ['control-details', 'control-reads', 'history-differences', 'history-events',
    'history-models', 'history', 'receipt', 'streams'],
  T59: ['receipts', 'sequence', 'stack'],
}

const reviewed = {
  'T57/a30': '1669c5090fb10ebcd1bed2dd512a8c02770d9b3ea19895c2db0207a1477e80b4',
  'T57/a14': '76a60c7ce5943f0ca2b2c07eb809cce9ff1238031b34887fe1072d42794a5785',
  'T63/a30': '9617d6cf1e8a1d8d06ec8bf82c192a2dff490cfca494a47f5f09aaaf8650c306',
  'T59/a29': '99efb3c4c10ef6c0e91af35ec4c80e42603dd366a222444abb839f45594d304b',
  'T59/a52': '04464d5a9d25169d216740cc70f605ab2c7ea07943a08d7dca8d9e517d1be450',
  'T59/a07': 'b329092c541231024dbd40a19ef745978037cf1d1bc72ef551ae9d1649914511',
  'T59/a28': 'a51cca46d3dcc94816cd8e4e43955d8e3b9539acd5f32e068cd2eba23e2f3564',
}

const t79 = [
  'a29-model-queries', 'access', 'access-differences', 'actors', 'error-order', 'notices', 'observed',
  'prior', 'readers', 'reads', 'reports', 'requests', 'short-controls', 'short-lookups', 'short-notices',
  'short-readers', 'short-reports', 'short-samples', 'statuses', 'unresolved', 'warnings',
]

export function reviewedTrails(read, edition) {
  const checked = new Map()
  function review(prefix, names, pin, label) {
    const evidence = names.map(name => {
      const file = 'fixtures/' + prefix + name + '.tsv'
      const value = read(file).replaceAll('\r\n', '\n')
      checked.set(file, value)
      return [name, value]
    })
    const actual = createHash('sha256').update(JSON.stringify(evidence)).digest('hex')
    requireFact(actual === pin, 'unreviewed ' + label)
  }
  for (const [prefix, pin] of Object.entries(reviewed)) {
    const [series, field] = prefix.split('/')
    const files = [...tables, ...additional[series]].map(name => name + '.tsv').sort()
    review(prefix + '-', files.map(file => file.slice(0, -4)), pin, series + ' evidence for ' + field)
  }
  review('T79/', t79, 'e450d0ee42c745521a398636accd15b07441851488b383079cea909622c42b53', 'T79 evidence for a29')
  if (edition === 'sim-33' || hasCreationBindings(edition)) {
    review('D11/', ['captures','measurements','textures-extra','textures-promotions'],
      '8fab97aedcb9ed5c300badb769100916b785eb443f767e753cfd922e388bccb8', 'D11 desktop evidence')
  }
  if (hasCreationBindings(edition)) {
    review('T05/', ['scale'],
      '0fc7b13f9c0dadbb2a5c583208b4caf77abc16889454ddaf8a40234cd6cf5e71', 'T05 placement scales')
    review('T104/', ['a29-model-queries', 'controls', 'observed-controls', 'passes', 'plan', 'readers', 'reads', 'results'],
      '11736fac78dfeed8aeac7d263399e02790d8a6a6e5a0d67988fe781cf8037f6d', 'T104 evidence for a29')
  }
  if (hasNavalTargets(edition)) {
    review('T136/', ['access','animation-timing'],
      '4c52dcbda8f4efc677395314c0c23dd5aee473dd266b00db2529e1a8c7ffdc2d', 'T136 deployment evidence')
  }
  if (hasActiveMounts(edition)) {
    review('T137/', ['access','animation-timing'],
      '055ec664c51cf886527450e18cdddb05f6725b2fc5174ccffb2f772e5980959c', 'T137 launcher evidence')
  }
  if (hasLineMounts(edition)) {
    review('T162/', ['access','animation-timing'],
      '1d2bfc9e3caef138284b21ddc8df92aae1c6bd00271e6a5e237e46c4a33e824f', 'T162 artillery evidence')
  }
  if (hasLightWalkers(edition)) {
    review('T166/', ['access','animation-timing'],
      '87d5d7b7b2b77d703be45deaf6ba6c98ed2bdb2c18fe0660393536b753fcfabb', 'T166 transport evidence')
  }
  if (hasPassengerFolds(edition)) {
    review('T167/', ['access','animation-timing'],
      '60b998c9ec0b2ae73035a45d36b4591e3e4ce273a811978f90783b53ae0448fc', 'T167 transport evidence')
    review('T168/', ['access','animation-timing'],
      'a605343ab9097ff10fb99c4747398a153d73e9838bfa8858f906907163da47ab', 'T168 transport evidence')
  }
  if (hasMovingPassengers(edition)) {
    review('T169/', ['access','animation-timing'],
      '0acf884cecd375a88cb3e5e5a6655c0ae328260600851d3a036f2e9f9607f51e', 'T169 transport evidence')
    review('T170/', ['access','animation-timing'],
      'f34284d1ceab221bc090611ba052fa70f5efe577ff1bf4967b99a8b1ab8161c5', 'T170 transport evidence')
  }
  if (hasFlightControls(edition))
    review('T445/', ['access','models-extra'],
      '6989c9120c6a6051b947fef06784b5b72441b1515a6b3d9fd04d934d0fed8320', 'T445 ferry marker evidence')
  if (hasBatteries(edition)) {
    review('T188/', ['access','animation-timing','models-extra'],
      'dca246b4465893d1b5dd50c51caedd7400f14969ff0a9281a2a6925c53cfb7a1', 'T188 weapon evidence')
  }
  if (hasStrategicLaunches(edition)) {
    review('T217/', ['access','animation-timing'],
      'f50ee4e7bfda427377e60aab42b180bba157201ee2074ed8b66fbe08559e8461', 'T217 launch evidence')
    review('T218/', ['access','animation-timing'],
      '5cac714f46b1eb093275621b04f16e49e3a36b339cdea11b84e1ed625c628132', 'T218 activation evidence')
  }
  if (hasStructureUpgrades(edition))
    review('T221/', ['access','animation-timing'],
      '4acd6e3413ac775e8314d273c622b879c7cacc25209a4fa86ccad3e675b1353b', 'T221 upgrade evidence')
  if (hasFiringPaths(edition)) {
    review('T224/', ['access','animation-timing'],
      'ed82cc7846d086c1772ca13fc1a356fb54b1f6107837134d5c7e3c7a57d02389', 'T224 tactical launches')
    review('T225/', ['access'],
      'c8c90ed8154a8fc3ffb3fd7393284b57a6eb5f730dfa5e604b72b9abe36d0be7', 'T225 battery fire')
  }
  if (hasAirSeaFire(edition)) {
    review('T228/', ['access'],
      'b6284fbadfe9c245fb49d168c360e09a590334ab7c54c6ec02e5588f628478b4', 'T228 aircraft fire')
    review('T229/', ['access'],
      'fc7ec9d2acf682a1dbca176c363f3d00058b7683fc803e8cabbb6b8a7aea022c', 'T229 surface fire')
    review('T231/', ['access'],
      '7a2e44521a0aef0790bdb0a4d8e37fc8d328cd195baadae82634375a584284ed', 'T231 alternating batteries')
  }
  if (hasBeamOrigins(edition)) {
    review('T232/', ['access','animation-timing'],
      'e94809497c3a8deb64e064ba245a0d0347022a5035b7eeb6bb6fd3cc33d7de69', 'T232 aircraft contacts')
    review('T233/', ['access','animation-timing'],
      'd575e5265f6f02e4f40c72ba1a20493e7e33ce48f8918edea185867cf06c99d8', 'T233 beam contacts')
    review('T234/', ['access'],
      '13defb6679ec718319b38fbe63ee1958efe26cff3b02a2c41be849a7adc0a52b', 'T234 mobile guns')
    review('T235/', ['access'],
      '5cf8ec82e6744a745a29088bd4ced26ec9603ad81b5586ec25391062f4b87ed5', 'T235 naval batteries')
  }
  if (hasSorties(edition)) {
    review('T237/', ['access','animation-timing'],
      '6ec9f888723fe30a543dfc529c94712854c3f52782dd31feea662d8c5812e147', 'T237 mobile artillery')
    review('T238/', ['access'],
      '66c0f4acf78056f323a708d0314e98491c414a38bf5b5afe38b072cfc6b7814c', 'T238 bombers')
    review('T239/', ['access'],
      'a781dfaf08114d00cd0befe4c322f0aa8f37a0ed0dc6dbc1ffd1174b4128ad8b', 'T239 fighters')
    review('T240/', ['access'],
      '53440557cb70019f663fc8e01e7730e1c81cbca4eddf7d4a419417cf931a073d', 'T240 gunships')
  }
  if (hasFixedFire(edition)) {
    review('T241/', ['access'],
      'caa79c9c953b5f4f58cfd1aacb672fedf619907f5b367230c01a35b60d6f965a', 'T241 fixed weapons')
    review('T242/', ['access'],
      '2bf22fef059c424536e167d05e64fa5c23ec6d526d4932ad00484934f57684e5', 'T242 mobile aiming')
    review('T243/', ['access'],
      '936364fc9554bc663d98d231eea97004eed4d39d3fbfb9e7b67de760abd563e3', 'T243 missile defense')
    review('T244/', ['access'],
      '640dda5558bd390b72846918f342a42c43075561d327a257ffc84daf14ac0747', 'T244 torpedoes')
    review('T245/', ['access','animation-timing'],
      '0d28bf8f0603b0119a554b1ba862be515b6611281e3236e536abfab5c1f6916a', 'T245 mobile artillery')
  }
  if (hasContactActions(edition)) {
    review('T259/', ['access','animation-timing'],
      'aa5772c2130648b6c4b829fd9d7bbe786178d9f2b658f33bc1e76b8ca896b1ff', 'T259 boarding')
    review('T260/', ['access','animation-timing'],
      '75f58ab5129982a1421292cb72ceb5ffb2a030db055f647a1f5b0b3580d60fda', 'T260 upgrades and movement')
  }
  return source => checked.get(source) ?? read(source)
}
