import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { generators, packageSelection, playScript } from '../tools/package.mjs'
import { edition as replayEdition } from '../tools/replay/selection.mjs'
import { parseArgs } from '../tools/trial.mjs'

const base = ['--edition', 'sim-34']
const flag = '--native-launcher'
const install = ['build', 'target', 'engine', 'packages']
const verify = ['verify', 'target']

test('only explicitly supported builds can use native negotiation', async () => {
  for (const args of [install, verify]) {
    assert.deepEqual(packageSelection(args), { edition: 'sim-32', nativeLauncher: false, localLauncher: false, args })
    for (const edition of ['sim-32', 'sim-33', 'sim-34', 'sim-35', 'sim-36', 'sim-37', 'sim-38', 'sim-39', 'sim-40', 'sim-41', 'sim-42', 'sim-43', 'sim-44', 'sim-45', 'sim-46', 'sim-47', 'sim-48', 'sim-49', 'sim-50', 'sim-51', 'sim-52', 'sim-53', 'sim-54', 'sim-55', 'sim-56', 'sim-57', 'sim-58', 'sim-59', 'sim-60', 'sim-61', 'sim-62', 'sim-63', 'sim-64', 'sim-65', 'sim-66', 'sim-67', 'sim-68', 'sim-69', 'sim-70', 'sim-71', 'sim-72', 'sim-73', 'sim-74', 'sim-75', 'sim-76', 'sim-77', 'sim-78', 'sim-79', 'sim-80', 'sim-81', 'sim-82', 'sim-83', 'sim-84', 'sim-85', 'sim-86', 'sim-87', 'sim-88', 'sim-89', 'sim-90', 'sim-91', 'sim-92', 'sim-93', 'sim-94', 'sim-95', 'sim-96', 'sim-97', 'sim-98', 'sim-99', 'sim-100', 'sim-101', 'sim-102', 'sim-103', 'sim-104', 'sim-105', 'sim-106', 'sim-107', 'sim-108', 'sim-109', 'sim-110', 'sim-111', 'sim-112', 'sim-113', 'sim-114', 'sim-115', 'sim-116', 'sim-117', 'sim-118', 'sim-119', 'sim-120', 'sim-121', 'sim-122', 'sim-123', 'sim-124', 'sim-125', 'sim-126', 'sim-127', 'sim-128', 'sim-129', 'sim-130', 'sim-131', 'sim-132']) {
      const select = ['--edition', edition]
      assert.deepEqual(packageSelection([...select, ...args]),
        { edition, nativeLauncher: false, localLauncher: false, args })
      const source = Object.freeze([...select, flag, ...args])
      if (['sim-34', 'sim-36', 'sim-37', 'sim-38', 'sim-39', 'sim-40', 'sim-41', 'sim-42', 'sim-43', 'sim-44', 'sim-45', 'sim-46', 'sim-47', 'sim-48', 'sim-49', 'sim-50', 'sim-51', 'sim-52', 'sim-53', 'sim-54', 'sim-55', 'sim-56', 'sim-57', 'sim-58', 'sim-59', 'sim-60', 'sim-61', 'sim-62', 'sim-63', 'sim-64', 'sim-65', 'sim-66', 'sim-67', 'sim-68', 'sim-69', 'sim-70', 'sim-71', 'sim-72', 'sim-73', 'sim-74', 'sim-75', 'sim-76', 'sim-77', 'sim-78', 'sim-79', 'sim-80', 'sim-81', 'sim-82', 'sim-83', 'sim-84', 'sim-85', 'sim-86', 'sim-87', 'sim-88', 'sim-89', 'sim-90', 'sim-91', 'sim-92', 'sim-93', 'sim-94', 'sim-95', 'sim-96', 'sim-97', 'sim-98', 'sim-99', 'sim-100', 'sim-101', 'sim-102', 'sim-103', 'sim-104', 'sim-105', 'sim-106', 'sim-107', 'sim-108', 'sim-109', 'sim-110', 'sim-111', 'sim-112', 'sim-113', 'sim-114', 'sim-115', 'sim-116', 'sim-117', 'sim-118', 'sim-119', 'sim-120', 'sim-121', 'sim-122', 'sim-123', 'sim-124', 'sim-125', 'sim-126', 'sim-127', 'sim-128', 'sim-129', 'sim-130', 'sim-131', 'sim-132'].includes(edition)) {
        assert.deepEqual(packageSelection(source), { edition, nativeLauncher: true, localLauncher: false, args })
      } else {
        assert.throws(() => packageSelection(source))
      }
      for (const bad of [
        [flag, ...select, ...args], [...select, flag, flag, ...args], [...select, ...args, flag],
        [...select, flag, '--local-launcher', ...args], [...select, '--local-launcher', flag, ...args],
      ]) assert.throws(() => packageSelection(bad))
    }
    assert.throws(() => packageSelection([flag, ...args]))
    assert.throws(() => packageSelection(['--edition', 'SIM-36', flag, ...args]))
  }
  assert.throws(() => packageSelection([...base, 'build', flag, 'a', 'b']))
  for (const edition of ['sim-32', 'sim-33', 'sim-35', undefined]) await assert.rejects(generators(edition, true))
  for (const edition of ['sim-34', 'sim-36', 'sim-37', 'sim-38', 'sim-39', 'sim-40', 'sim-41', 'sim-42', 'sim-43', 'sim-44', 'sim-45', 'sim-46', 'sim-47', 'sim-48', 'sim-49', 'sim-50', 'sim-51', 'sim-52', 'sim-53', 'sim-54', 'sim-55', 'sim-56', 'sim-57', 'sim-58', 'sim-59', 'sim-60', 'sim-61', 'sim-62', 'sim-63', 'sim-64', 'sim-65', 'sim-66', 'sim-67', 'sim-68', 'sim-69', 'sim-70', 'sim-71', 'sim-72', 'sim-73', 'sim-74', 'sim-75', 'sim-76', 'sim-77', 'sim-78', 'sim-79', 'sim-80', 'sim-81', 'sim-82', 'sim-83', 'sim-84', 'sim-85', 'sim-86', 'sim-87', 'sim-88', 'sim-89', 'sim-90', 'sim-91', 'sim-92', 'sim-93', 'sim-94', 'sim-95', 'sim-96', 'sim-97', 'sim-98', 'sim-99', 'sim-100', 'sim-101', 'sim-102', 'sim-103', 'sim-104', 'sim-105', 'sim-106', 'sim-107', 'sim-108', 'sim-109', 'sim-110', 'sim-111', 'sim-112', 'sim-113', 'sim-114', 'sim-115', 'sim-116', 'sim-117', 'sim-118', 'sim-119', 'sim-120', 'sim-121', 'sim-122', 'sim-123', 'sim-124', 'sim-125', 'sim-126', 'sim-127', 'sim-128', 'sim-129', 'sim-130', 'sim-131', 'sim-132']) {
    for (const value of [null, 1, [], 'false']) await assert.rejects(generators(edition, value))
    await assert.rejects(generators(edition, true, true))
    assert.equal((await generators(edition, true)).nativeLauncher, true)
    assert.equal((await generators(edition)).nativeLauncher, false)
    assert.throws(() => parseArgs(['--edition', edition, flag, 'path', 'output']))
  }
})

test('the native recording comparator distinguishes native installation identities', () => {
  const prior = '26fd00a99de5f0761ea61b5fb1ee3f777e4636a1019184e6a7d2129ad6c8b791'
  const current = '742a8e7ed09c4f41cc271dba2e8b526a9ef99f4ca265deb2dd5e9bf6e45f66ad'
  assert.deepEqual(replayEdition(prior), { build: 'sim-34', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition(current), { build: 'sim-36', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('1aba6a648ca1a2579af08304deb02e79b7365ece8e6138bcb4bcd681e6e78596'), { build: 'sim-37', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('08ab8257c89a8f02534ed2b25ab557da86463b3880f3a4e03f32a08188c486a4'), { build: 'sim-38', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('cfd32601fd7c5e9300f893927619d6601c3dc2e3e7da52849adefb05f12614f7'), { build: 'sim-39', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('c94e6d7d9a6106b0dfb5f09d826ccb99943715df7ed64084db4b9906208294c7'), { build: 'sim-40', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('62e6db631175a3b3e628da93f14f286e88291e00edee9f3c6e9b5504cc5ab768'), { build: 'sim-41', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('b15b0a40944b00a9cbc239bf62f3ec3bbe0c4d7d7b64f5de9c84cc4959556e97'), { build: 'sim-42', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('55c0811322b5e69db2f91ddd6d62c72990c66513e5c27b20d42cfcfe29d18159'), { build: 'sim-43', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('74ff2b1d27fcaafe4c0056cddaac4ae40f2a8eafb98e85085a37532ed11dbc76'), { build: 'sim-44', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('fca2c80c45c8b016ad8570090d203479b239afb43d37ee90b12d536bd84c9ae7'), { build: 'sim-45', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('ccdf1770618ef60ab84d9be33acf0742911025a691adb89cb4d83f2a1bc9f556'), { build: 'sim-46', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('7383fb72b2c8c974fce51961a62a211512370cd113c76741bc9ef12d653f0cd7'), { build: 'sim-47', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('5c3bfed860c980184aefdcc600878f3f1f6e9c0db01e399e8e07928f949c0518'), { build: 'sim-48', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('a15190f12669e9f4b83ca2b3623f37e3acae4ff3617fe53a0ac7ea4663cead33'), { build: 'sim-49', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('7735d3ec8f68763047953820706e0f03763ceea6f8883f530aae82993bd7a351'), { build: 'sim-50', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('f781b7376448b13899ecefed515f2a0d5ada821c585e8b570ab1dd80950eb98f'), { build: 'sim-51', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('c3dee15776ddeea2ba0173f52dc7cb02e23adf03fac2931c914b941ac5530dae'), { build: 'sim-52', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('e1cb2dc9e5921fa79f3d5b9521e4b8fe6494a14e44fe772b99c7c662d807d735'), { build: 'sim-53', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('b99cfa9012d2c6bc6bbda91412455a94a70a154a2e5f1639a0514f45a886362c'), { build: 'sim-54', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('56fb66eb7ab97af3d92228d4b8e26d249291d5fab2bde7fbc43a9c9968ea7e38'), { build: 'sim-55', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('71ce32d93c41473f83537996724eba0838dfec0526586e899859811d505c6c51'), { build: 'sim-56', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('757f90639dde166f6e1422e587a42272a36611520bc2a88cb1845c943fa49bb8'), { build: 'sim-57', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('03d2261f29a3e5e1924c2d335d73932a703cbd6b03a8208f506dce258c86629a'), { build: 'sim-58', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('44137c00d3837ae737ce8b72ca0eea4c40c525966f14990fda74182324b7d96b'), { build: 'sim-59', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('5f2298ad48fc59aed6db7e7031024715835f8d82525eeb2ccdc2378a4dae7e57'), { build: 'sim-60', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('b288566a22a80c55e4e0f92f8d6866e16c13961a6f4bbac6727ba874fdbb28a9'), { build: 'sim-61', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('5ae6b7444182fb5a22e04cb97eb2e5e5f33b58592630da6346117cb539dcfeef'), { build: 'sim-62', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('b160e606b9b85686ca23922b80354664536422cdf3ccb8840f9f8d10ac1868d0'), { build: 'sim-63', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('a305f6cff38429d3aab46fa63dc74c968e5a7107535badb9a0449635fc95173f'), { build: 'sim-64', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('d16d7ddf8f29bdd90631cd22c7f1fce523378e35096c34443023402ce4e17ff9'), { build: 'sim-65', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('390d71d5a0b0ddcc67233a844ce277adf92a2867882ac78041038d4bc5e35356'), { build: 'sim-66', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('467c796421be04582bcc83cdffb2b109fa7427f08285f3557fec01b273528862'), { build: 'sim-67', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('073c743b4738be0a8264c176ed6d5b2c8ed39d28a6f2414889eca2b3c159a49f'), { build: 'sim-68', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('b298295a14eec3742c35f8a37d6d82296000c0f21f35e43edb1e1614106fcaeb'), { build: 'sim-69', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('62757c032afa8a5b9d7143d2fc44e9dbc151575c8eddf764f45d1ea3242376aa'), { build: 'sim-70', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('dcd9bf0137f14c66a9daff72524745651357751b81bd5cee48af7de1a81982f7'), { build: 'sim-71', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('d7401eb9df1005da2915c1dbab0799c5779e60e5528b86b885eb8ee223e4d8e5'), { build: 'sim-72', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('7b366a1d0bebbb9813cfcbcce26b2a02945561d55335fcc816bdbd97a59482a8'), { build: 'sim-73', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('690aa4673f158b20b12d0fe946217d990c70bf855fb48ab92c8b09e21d3089cf'), { build: 'sim-74', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('b90cd22bd5599791d544d111980771658e416552c64d36495d11c89a64105f0c'), { build: 'sim-75', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('cbff8d6f348c46985cc24a92336a78bc94c27d45cb9b3300c48f9c0df91f15e8'), { build: 'sim-76', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('67cf64717e742c75453b269ae5e4dd29ebbb32ff009bc8468f9f84a6cc398708'), { build: 'sim-77', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('e2663a2e2b982a2afb1a5f329124fd0b3b1a63b7804d7fc375b3594b2fab8e79'), { build: 'sim-78', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('401b2fe9e8be32e207f236f9400c87d50d53310f53bdefb208e5960c3e783cd5'), { build: 'sim-79', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('eea61a2cb89b9298b234968da9f718b6b8711cc1a8f5fc2689833d1e2486cd37'), { build: 'sim-80', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('08fd12ec481798f8ef347021032aac349f878f5069f55d3799ac37d6ba4ed5c4'), { build: 'sim-81', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('a05f14f24300edc77163f5ca24d07f2ad198d567442552d9b51d0e14025b4fe9'), { build: 'sim-82', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('c8d4f0b68f070083ac1b35c69dcc4a0f5192464ba1bb91d345ada42b831feb7e'), { build: 'sim-83', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('1d396fb1cb29a3521bbd337cfea5072934fa1a7f1488e215145dc9bfc8ab239a'), { build: 'sim-84', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('bc8faa014baf34317baab4166e88464bfb1e59ffcde720cbc49cc804dbf7c877'), { build: 'sim-85', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('4593f62d623272a2d7d748f5d367de23dfb1a305c4e099e237dec4c8df10d3f9'), { build: 'sim-86', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('9b12b04cf5ce63eafc974b20b139e2ea6f362bea02bc043b93b934c68f0521bb'), { build: 'sim-87', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('585bb197204816531ca304c08c2e16058a8e37d95900f75d7b0171080ad0d0c8'), { build: 'sim-88', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('4b838c9963f98b6475823cbc07fe70332d73a8c645a52c209e918eb198dd6c00'), { build: 'sim-89', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('8bb90a3340b2980c31ea72921bbed620f3b38197361342a1c0053c471598b2a0'), { build: 'sim-90', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('f7a60ed4c115b5b4af842a88cc3d04d0af7b91502cd3a3269b0357c124e27b90'), { build: 'sim-91', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('1876afd3a78924fda1b11e54fdc3bb0fb8412b67c2bc943cb6bd20c615496141'), { build: 'sim-92', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('e39c8463af225ff9ded18c790334972e58c3319ed489deecb5e5fe4704e54057'), { build: 'sim-93', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('a8f5c879d8785bdcb6ebe994ec6b4a75f7bc5557336e363f4be9d6d8c2eb6664'), { build: 'sim-94', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('656948e5e46aadbe5489fc6e32edba182b09e15035d6ddcae7646e4706876384'), { build: 'sim-95', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('c1f93617f6ad68a1ca0e0dcb51a52cb41b1ba4e3ba3270fe8c2998edc5809a96'), { build: 'sim-96', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('990c87d89a2101bee079a3840e770c95c094f8bf2154f6175a29f3cb82fb8c0c'), { build: 'sim-97', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('c0ec4fd54a5c70fca7dfc43c16dee551c58ec3b1f2a160a94a0a50456d26b061'), { build: 'sim-98', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('094b88dc5155b18e92ed9a338a0605c4a708b756ff4893411b1a44a53a1b9b0d'), { build: 'sim-99', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('ce5656e88ca694ead2bfd782d1bd983b59de088e22f98abe8458cd99278e2964'), { build: 'sim-100', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('ecfc64bf09135340bc482a132768a1114a6508635fa948c62389ac82f5966cba'), { build: 'sim-101', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('90d3728fe35f8a89d3618ad62c0c5e9459e8b6968df701a90ded299dd50d27ae'), { build: 'sim-102', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('35f6f7f73655d3babf3226e92de44238a450280607a0e5d67158a013d2b98830'), { build: 'sim-103', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('ae6bf294236995e47b645427553e8da39ff3da3e0ce95999b0a3d5d0a1b6624d'), { build: 'sim-104', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('e137250cc6fe9eed0efdd77b30b5d6e32226140fdf87a680f02508f4a2923975'), { build: 'sim-105', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('011cf264a851a998498123027a2dffabd3bfcb930d280db652dfb5dc5000a6c6'), { build: 'sim-106', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('8274d16577c8cbd35be690edcebe2b7e00f9a9cb331ea1680fcb70e423b3e500'), { build: 'sim-107', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('9a5d799a747b9679cee6f4d9331ae0fa9106fad39bd4f8aeba3d756e2724af58'), { build: 'sim-108', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('d1accc84f98a3a21203829d738fc72026103060ff585bd21ce8c1387cb8681ca'), { build: 'sim-109', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('a7b07ae056a7acc6102c313bcf429b5ab46dc289402a3e2488ea21c344f4d956'), { build: 'sim-110', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('882f29bde3336538aa0a125a4e86a0ef00309001840db09bfb2a0d7b3f29ce0f'), { build: 'sim-111', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('987e498aa6ed677c71f1c65f0dfeaa5d530ff3fcd6c08ff961769215a989cfef'), { build: 'sim-112', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('838f4bd5cf8e435839f9021530e60e68de39ecae4f7dbba56aff091f013e1e2d'), { build: 'sim-113', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('b1a0316086a6f6fccc6b5cd333f977c37f59ba90de50041d5d7d56facc41713a'), { build: 'sim-114', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('445526acceb7a47355d576847f3460d0c7ae6ff28a4bec794287eea4eae1db2a'), { build: 'sim-115', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('cc09f0dc3eeaf1add1b387889229adde81351e48862c9acd4e4cb04e13e56f97'), { build: 'sim-116', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('b9a1271efd80a588b89129239ac6f148dae9d90d227b6ccbc7c0b7ff61074520'), { build: 'sim-117', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('ed66a2bc03e1a7e8365b137f6954c5e20d372ab70d6336677667dfd5c83ef362'), { build: 'sim-118', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('6972e1d738eaa0fd13fdd158ad8c23457a171a3c2d52e2bdfb042c61c8e3fa7a'), { build: 'sim-119', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('630d961f465ad7458a1b1291eececd81170c747dc0df27302bc715584d6305c6'), { build: 'sim-120', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('de20b97ceac6673c686b8cc63f4f2c7c99c6607146aef23f218f4f5530d1a234'), { build: 'sim-121', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('c87e2c6c80a02113b29024a7f650b3bfd6f5d0459e5ee93cb5f5f7bb421c1db9'), { build: 'sim-122', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('7ab71c2dafd0e933b2645f5e9afb95bc1a579598b02ffc3d8c4792011a329ec4'), { build: 'sim-123', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('5a8ffa93d4e2e89dbfd0c691bf649543ae0cb79cbe19ea7d8d10fa007f683e84'), { build: 'sim-124', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('6fe06e791e542392ef78459d4ff41939c685c70335ad0c9526aea8aac3333466'), { build: 'sim-125', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('4bfe92ca073b65945b4ee79ab608fc729d7680c1f9b86202240060a9316d82fb'), { build: 'sim-126', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('c1163cefb1f558c8ed47bccaa2206280ca295b1ad19e7677563c547c862d42a9'), { build: 'sim-127', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('ef2a25a7f0b6e6406c49d9e3f467d350032612e7325f0b85db8e6a5cb02c051c'), { build: 'sim-128', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('2e1fc5d9d9e4c4f8c6696d711c2feecac47ed3b9b5ceb96827e5929f57a14222'), { build: 'sim-129', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('be8efef32867e0b560ad4fc9b41937bf35d2841a3cf262de9e4f9909db8f9bfd'), { build: 'sim-130', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('18c3254015e8b315dec9471196147f92e19137a72c372b18359a6d0f4d1a4802'), { build: 'sim-131', launcher: 'Native negotiation' })
  assert.deepEqual(replayEdition('7a03fa4570515431ea2222a78623164e27efe4108dceeff7b45998c1d88706a0'), { build: 'sim-132', launcher: 'Native negotiation' })
  assert.throws(() => replayEdition(current.slice(0, -1) + '0'))
})

test('historical packages keep the original launcher and reject source drift', () => {
  const source = readFileSync(new URL('../runtime/Play.ps1', import.meta.url))
  const old = playScript(source, false)
  assert.equal(old.length, 12521)
  assert.equal(hash('sha256', old), '7036014e323b9a102234be18b8c68af82e139b0637b60a0bb142004f588a96d0')
  assert(!old.includes('NativeNegotiation'))
  assert(source.includes('NativeNegotiation'))
  assert.deepEqual(playScript(source, true), source)
  for (const malformed of [old, source.subarray(1), Buffer.concat([source, Buffer.from('extra\n')])]) {
    assert.throws(() => playScript(malformed, false))
    assert.throws(() => playScript(malformed, true))
  }
})
