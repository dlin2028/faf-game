import { win32 } from 'node:path'
import { requireFact, sha256 } from '../files.mjs'
import { readReplay } from '../replay.mjs'
import { isLaunchProfile, isNativeRoster } from './header.mjs'
import { generatedField } from '../neroxis-field.mjs'
import { isOrderProfile, syrtisInputs, syrtisRoster } from './syrtis.mjs'
import { moveControl } from './control.mjs'

const approved = [
  ['fba9e657ec7fce9dea6090e2c0d5abfc583d66950f7cc65c2dc1132f5e619c8e', 'sim-32', 'Historical'],
  ['a56f195d79239493f98f2236e9361e042ef0113fa59a91908524ecfab7aeb68f', 'sim-33', 'Historical'],
  ['b21f2fe8c12d53546b6a5a8f216618597ef0c1bba0d741a352b502eae5cbb78a', 'sim-34', 'Historical'],
  ['d5fc965dd6404462744c21caef44f966769a6e1294da3b1427eca87174d20f65', 'sim-35', 'Historical'],
  ['98a3b2b82907ffad850121b4d05e39531360a8433a77cabdcdf91e74faf47dd5', 'sim-36', 'Historical'],
  ['6bbf01dca21b47e9eb730b3423bd7d3ca3797f3d212666bddc0a5d141bd52c05', 'sim-37', 'Historical'],
  ['fc50dc96d2aaa53d794b0bc8c60685e90bd62764679ae4cca226f7d320ecb989', 'sim-38', 'Historical'],
  ['67ed445d45723c93c39ea582963baa3b470d1a911b329315e36eefbf3d44cc09', 'sim-39', 'Historical'],
  ['9b0e9c5f1a5515482ce20d11aa7577f73acf7d086c05518cf48839e153ddddff', 'sim-40', 'Historical'],
  ['31b1c039aa4cf4d68b70e7914170a361454a6a87574604aba4dfc565ce61345a', 'sim-41', 'Historical'],
  ['7d70eaf273eb355f2d066658ddeb2c0c80b8451665257285145148e147dfe542', 'sim-42', 'Historical'],
  ['256e7bd901763c2ab30363aa1024f67ac48fe399f625ded35be197f8bad99d74', 'sim-43', 'Historical'],
  ['b2864abfd5d1d575048984c5c26b3d83ff0f192aa2c018e36c965ea4c9bb76e7', 'sim-44', 'Historical'],
  ['453f0774a61744a4d2eec684a7d2b19e74ba2d57253f341678ccb12362666bd6', 'sim-45', 'Historical'],
  ['c90b4d8ca3491e3b2da8d6d352ec0982e4e7e7d1f2ba09239b71ab8011c25c22', 'sim-46', 'Historical'],
  ['248a74ce155b70ba86b90a1507619acdb70d0151c4b2e94a58244d917d2c6b92', 'sim-47', 'Historical'],
  ['8e3edc2cc371d973238c2beec957aca3b20f37643685c2e1f6f9a8c31bcac4de', 'sim-48', 'Historical'],
  ['4c78ec0a040c002defb1402e0d100ba6b4121b80d87a391ea6a13a49ef0bef21', 'sim-49', 'Historical'],
  ['effb7a73505d64b8eb9ff792a336dcdcfc2da2cff6898728fec52c05381b3d20', 'sim-50', 'Historical'],
  ['b4d9fecda2c4b2905d7445c6e148c478c528ac85f31111ce21c14ec5729bb5f7', 'sim-51', 'Historical'],
  ['929fd779b52408735b2e0acc821bdff157fcee7c4104828a3cbe7e836d85235e', 'sim-52', 'Historical'],
  ['c61e0a35c2ac3beafa9457428afd74904a2126a206bd649ba17aa723ad16aa1b', 'sim-53', 'Historical'],
  ['5671666fdc02b83b1540be57e04ac247f2fc499ea77b426cf0fe0e94fef343a2', 'sim-54', 'Historical'],
  ['47454fc78c1907f6977989a56a63ff78cece0049d2f6b4e51330e21f35b0e272', 'sim-55', 'Historical'],
  ['3d7fd666b7199ace2b62901c740dbdf7a0557722fbf11d509179c911d6554071', 'sim-56', 'Historical'],
  ['aaff64ab51cda21eaf133569a7c35cae2b1a0c0458e4c9c18bab82259f2d4b12', 'sim-57', 'Historical'],
  ['e5f5e10dfe83ced787e8e2741a9f9da1849a720f315236949d7b90fa3a60b752', 'sim-58', 'Historical'],
  ['8284eae019e0bbfe4753c5cca04102156dd05aa099263ef673f1a3769600c534', 'sim-59', 'Historical'],
  ['f850902612066863f20b7a1e6b2ef417f6d70ecd3cf9d6493458e63d0b97661a', 'sim-60', 'Historical'],
  ['2f51bd838ced9b78f8e65b30c73c09846c0dc3ef99359633b984d0644918f02a', 'sim-61', 'Historical'],
  ['b66163b671cd5725f249a8c33d558dbdda472012733d0ea90f430acca092c730', 'sim-62', 'Historical'],
  ['3a0551eb8ea97a79daba765d148ac2622cc455e4737a04b8f0c6be5600caf48c', 'sim-63', 'Historical'],
  ['8195a5cd5d08e3b1707303b9cbffcb28b776740fb299c9dc211f7a134b9aab18', 'sim-64', 'Historical'],
  ['a51053a988ee9326264dc52cb16c8a01c00b80d3a693469901ce18675e47d210', 'sim-65', 'Historical'],
  ['332cb013cd085751982b8d4180282f67735a8ffa3aa80c666826d66f7b2b0c29', 'sim-66', 'Historical'],
  ['5544f0cf197687c4d501384a273ac141843e02c6a57c9fc140d92c820cadb4f0', 'sim-67', 'Historical'],
  ['b2b6f8ce75ec0fdc61e74b39d95f0c303deaf288f34b71d452ae774afbd2a5b7', 'sim-68', 'Historical'],
  ['4f99a2fada70f203be728e053d5627a30bf2741a666892b36451330b43eb3445', 'sim-69', 'Historical'],
  ['abf929b5ba57d93b3b6b9b8b0b038e8ffa536b91c861a0c0ac977206a1272b1a', 'sim-70', 'Historical'],
  ['e5b3a63d660dd9eabada6f91719802eac20cf820daeb4ea8c962ff7606027af2', 'sim-71', 'Historical'],
  ['6449b95a6913043ed918035509e8015169ef5b85222f2d3705e1d744d52f02a9', 'sim-72', 'Historical'],
  ['796a41ea3b680a963073b73304507e4a51625e3794e360752625eb60d521c2ae', 'sim-73', 'Historical'],
  ['5372feb5e378103e12e6e487f38086ad572c77fc2f6959561f889f2666ec7b4e', 'sim-74', 'Historical'],
  ['c36d56bdea4215349982484fd79c2b9c8938e10227af35a41c1f9be6cb1e1938', 'sim-75', 'Historical'],
  ['754e6d2b7f0cb153a2eeeebf7cd5582c41000348571df898503d03ffadbc1318', 'sim-76', 'Historical'],
  ['23424127d5e308c2653d91760e67d54d6a9c31627f63bf6c1823bf66a4f71740', 'sim-77', 'Historical'],
  ['5671823c372044c1d4fa61ea94e6df2ae4cfa7bb9848a7566d13f6285c786284', 'sim-78', 'Historical'],
  ['1e5c279fd482b9eac2bd9bb878c73483c96149da170a88dde22afe78d23b0433', 'sim-79', 'Historical'],
  ['959fb33e3cbfe28eb5ac8d1f99b78b9e469894b2ea8b1c072134f34765bf8a7c', 'sim-80', 'Historical'],
  ['9fb06b6b9bca11a13cc688d89afe8e57b6a6189c03c01d994ae37987f8beb334', 'sim-81', 'Historical'],
  ['b8d170396b883175698c418c9046609276780531d3fd0425682c105f3535f07e', 'sim-82', 'Historical'],
  ['cbea51b26d68585921f336b440b6734131cb4b486f27684bc5f776792cd8f13a', 'sim-83', 'Historical'],
  ['62356d7795828445e58a3968878cbf0ee068a01e55ceb94aca92843d7b7f2483', 'sim-84', 'Historical'],
  ['8cd9ec00f9098ddae7c0c20da9c5f4091351761d312af78a3257a71b10bb9561', 'sim-85', 'Historical'],
  ['4629d82d5fdd86daa9b08529e90f7806a15c4581c6a786681b8753600ce928bb', 'sim-86', 'Historical'],
  ['6bd937187a3d4738f2fdfae6bc00e4729d8bb4f4c15cf759f24384f48a100373', 'sim-87', 'Historical'],
  ['597a89661da6a451b158e2a4174b3e06142ac20d3d8eb83b6c97c013c93ecf51', 'sim-88', 'Historical'],
  ['3e9605f6be3bc74a934a5882b8721b1c219c3c7091702c38d42e1660618f9731', 'sim-89', 'Historical'],
  ['076d9bb9af6f88573ce1ebe215ee3f794887d0e31209f86e551a97f48054d2b1', 'sim-90', 'Historical'],
  ['dea6fd767e272f7f65cb24bf8c42b22d7e9b0a4cfa9e8a8a417168e47b66f762', 'sim-32', 'Local'],
  ['536160dab74c554ba297f36d914e0db15d901ae7cfbe029cc446ddf74ff265bf', 'sim-33', 'Local'],
  ['b1036838e225d6d5c368956e1911e45e4a8a16685f17d6db368839a54b120d97', 'sim-34', 'Local'],
  ['ee3f7457bcdd92ab793788164108252d8d37a944ee02da3f6c6cd277ddc545fa', 'sim-35', 'Local'],
  ['ba390be3fbdf19cea58eb95fe89cd7d72669bb3957ab083221f9ed396173a486', 'sim-36', 'Local'],
  ['2189ea272682bee184131064c77cb6ce24add60a02e87fec25025c55e0caae88', 'sim-37', 'Local'],
  ['74876841d633747d3abb34845adaf9a1d2d8dcc0910cf7864d1bb1df02e468ed', 'sim-38', 'Local'],
  ['4cda46463b9823a41d856b5f8a2278ab08a22aad85db31a85b9c1f29f398c245', 'sim-39', 'Local'],
  ['4a00e7236b132f292765b961a45df8ce3e214f069088cc7d3fff812d4fa2a60a', 'sim-40', 'Local'],
  ['7951bf5b7986abe86bd788bf576c029144be03a0b469895cc8db0001824efb40', 'sim-41', 'Local'],
  ['a9ba2fa2d7a93ad41aa60bfc487465cc2c936234537ea2a03e10c082a3e79a02', 'sim-42', 'Local'],
  ['4fdab0cb70781dd65fd5a28df61030cbcdcf36f6894ead671a04c642fc91859a', 'sim-43', 'Local'],
  ['1ecc5e09070c42a782d5a1d4742a69098de6484b1840f34238bcb1edf855dd91', 'sim-44', 'Local'],
  ['6bf87b3bb417a0179dc1ee8ab0f14d406980b35c8d50854d7f56804544378d2a', 'sim-45', 'Local'],
  ['f1f6e26b2444dbbbd3c0413a5b99719531f32513e22a747cae4fff908352ab9d', 'sim-46', 'Local'],
  ['5c521af9a0b83bbbd06f5748e48432d5f61dd9efec0682f0b4beb593f6b426a6', 'sim-47', 'Local'],
  ['72f846d61f44295d8d20f9268f5fe76749731ebbd66bd04ae2d471cb6064dbf5', 'sim-48', 'Local'],
  ['27e7b93c618fb65d69b052c52db6be8d8ca947d7938660138c2a17ef2fc8911b', 'sim-49', 'Local'],
  ['378e991c347cae19457f3fbfdd1f95970ecd2b1664f1dd37e0ac0b5a1fd891a9', 'sim-50', 'Local'],
  ['ceddfe777a18eaf5f843d25b995afe9913c138dbc42b9c185e346ff638e9fed6', 'sim-51', 'Local'],
  ['c8bfc5216ef7fbb4905be97c7b61fa3aa2a655ae821e2d23df337943bcbf84a4', 'sim-52', 'Local'],
  ['63ca38dba65b98d7fe75e10e5fb11f50a09459eec55964295be41ce67fd57ce5', 'sim-53', 'Local'],
  ['c028cda8a5754b0846e913ef9feb186360dc05c0f9555d2600e90d87f4334e8c', 'sim-54', 'Local'],
  ['0d08b3b456da8ce39e4f6fdbf1807df2a0deca8ef9358d4ce0e48b11573c6072', 'sim-55', 'Local'],
  ['8ba179a1fc2a85c0dd8eac3b5b9c9e705bd26f07be2e4b4fbce6466632bed831', 'sim-56', 'Local'],
  ['9ada99b56682b77991f6d74b7b759261870f53b4c90bcdaa6e0c87c7d750abb9', 'sim-57', 'Local'],
  ['6811b12125698848eaee1da17afc3f9ee3fa3b9c9cab63f19afeda83a81cd81f', 'sim-58', 'Local'],
  ['7f657d19e0666a7ddf745b63a1a55d6d7b212a84b19c8298e9a6f4f4c48bc594', 'sim-59', 'Local'],
  ['15f7c6ae218371b772b2bfcfde4ec658822463fa6a97b6b7e237e03ec2956ee3', 'sim-60', 'Local'],
  ['d735235234d3347e07a9756fb5b610f0c0e205475861e850665ea5b8aa7aff80', 'sim-61', 'Local'],
  ['92c5a4541a7c2aad58e695426144111d116b49c9a166df8ec23125acd9d29826', 'sim-62', 'Local'],
  ['76906ec7a1e4a12989903847b3f4d21996a70248f493d563409ff6a5589df498', 'sim-63', 'Local'],
  ['d700e5a88f1a19b8e317cfb8d0c3bd9334395ff1caed1a3cffa777945f440f4e', 'sim-64', 'Local'],
  ['55fcefadf79ee1861c97f6a60d44f4bb672940fa9c2aae398d889ab6b0c121e3', 'sim-65', 'Local'],
  ['432f6ad511a0a22977ea7535df970d1c5b6ddd1ca467689356bea4af27bebf24', 'sim-66', 'Local'],
  ['7839f97a889ca6b8e8dd3a6de959362af83454028cc58e318f1ca17f376ae495', 'sim-67', 'Local'],
  ['2c4d91577e0018acdeb7d3fd134632fc33901aec53362c39fc32bc4c0026227d', 'sim-68', 'Local'],
  ['71e79d4c929acf6f31d285d52a0c7cde2ecbcc71abf3ad47cf2cb2b8ee3cf672', 'sim-69', 'Local'],
  ['151467150b3a81a29929f24c8e0956103d3a73f92a00b92278afe3c2c3170972', 'sim-70', 'Local'],
  ['8be47f7eecef936a1aa9ed6bd1908fe4363d22d71c64a9e813908e3b8b8baf46', 'sim-71', 'Local'],
  ['defb6255b36aa80832e5eafc7d0e4a4a28a73f347703806b3840e3d126b5f845', 'sim-72', 'Local'],
  ['51848b3537d8e19fa7a4eb7a9ecb553ef790a11a05581017a87069e5ef3c695b', 'sim-73', 'Local'],
  ['5b6aa16db04535f13971f51b062cc33d7b7cc49e10553ac93e77f83bcb205a18', 'sim-74', 'Local'],
  ['00ca0a0c9ab8b4d20210e81f25b863ce5394efa8b5f7fadd0ee30d6a7a89c92a', 'sim-75', 'Local'],
  ['a7bfb5ca6d47d7a7a6e174743729d8ee4ef426f8b895c31e302e9885796a6bc2', 'sim-76', 'Local'],
  ['39c87a5431d45078be7bf36c6ccf2e075c0e79ec9f4760a71496c4b4e4e5bc51', 'sim-77', 'Local'],
  ['87737d495cd85383b516818e6cc927463024c00013f17f352ff4f4c43c2a2164', 'sim-78', 'Local'],
  ['c1bd037e19b39d3ab72219c711e3e325c3c99c4eca705bb1aa6fa576cdc09ec8', 'sim-79', 'Local'],
  ['a082c8c0f376ec6abdefb3b431793fc84ebd13c0b32945126a41e0829320a06a', 'sim-80', 'Local'],
  ['c6e9b8b0c2ec5eba36f93c905746942b90972e8f63015ffcca0a2174388ea4ae', 'sim-81', 'Local'],
  ['f13f3ba6fde30e8eca6f00e253689eaee2f3bf74e77a71a0b006fce444cde767', 'sim-82', 'Local'],
  ['0f89cef05810cd169ab5d022e0e6257c9f399d89681530c4e0733455893869e5', 'sim-83', 'Local'],
  ['8a066bc24eba6110fd11c1314d434a1429434d640ed5738896c7af461a05ee47', 'sim-84', 'Local'],
  ['cf2930ce359cf6cfbb54c3404c5c45e68068eb0442a3339ae38c1bf926aee138', 'sim-85', 'Local'],
  ['5d576f85ee944f17968c5e8dbe2a2f839022420ae7c6b86daa5baea468661b44', 'sim-86', 'Local'],
  ['0288278add9db19589907996444707011d809611ef677c288b9500abcc6b4da2', 'sim-87', 'Local'],
  ['0d55b855c662a31dd34cdc8768416335eb7825df5b7085955d00238ca53d645c', 'sim-88', 'Local'],
  ['bddaf5252267091647fd3e0f4367ca27e064d6e1e289f7f2af2d2eb6dc7774ab', 'sim-89', 'Local'],
  ['faa6cef668d893971815336a1fd9abae311b3e64633f7f55d175707aa027cfdf', 'sim-90', 'Local'],
  ['26fd00a99de5f0761ea61b5fb1ee3f777e4636a1019184e6a7d2129ad6c8b791', 'sim-34', 'Native negotiation'],
  ['742a8e7ed09c4f41cc271dba2e8b526a9ef99f4ca265deb2dd5e9bf6e45f66ad', 'sim-36', 'Native negotiation'],
  ['1aba6a648ca1a2579af08304deb02e79b7365ece8e6138bcb4bcd681e6e78596', 'sim-37', 'Native negotiation'],
  ['08ab8257c89a8f02534ed2b25ab557da86463b3880f3a4e03f32a08188c486a4', 'sim-38', 'Native negotiation'],
  ['cfd32601fd7c5e9300f893927619d6601c3dc2e3e7da52849adefb05f12614f7', 'sim-39', 'Native negotiation'],
  ['c94e6d7d9a6106b0dfb5f09d826ccb99943715df7ed64084db4b9906208294c7', 'sim-40', 'Native negotiation'],
  ['62e6db631175a3b3e628da93f14f286e88291e00edee9f3c6e9b5504cc5ab768', 'sim-41', 'Native negotiation'],
  ['b15b0a40944b00a9cbc239bf62f3ec3bbe0c4d7d7b64f5de9c84cc4959556e97', 'sim-42', 'Native negotiation'],
  ['55c0811322b5e69db2f91ddd6d62c72990c66513e5c27b20d42cfcfe29d18159', 'sim-43', 'Native negotiation'],
  ['74ff2b1d27fcaafe4c0056cddaac4ae40f2a8eafb98e85085a37532ed11dbc76', 'sim-44', 'Native negotiation'],
  ['fca2c80c45c8b016ad8570090d203479b239afb43d37ee90b12d536bd84c9ae7', 'sim-45', 'Native negotiation'],
  ['ccdf1770618ef60ab84d9be33acf0742911025a691adb89cb4d83f2a1bc9f556', 'sim-46', 'Native negotiation'],
  ['7383fb72b2c8c974fce51961a62a211512370cd113c76741bc9ef12d653f0cd7', 'sim-47', 'Native negotiation'],
  ['5c3bfed860c980184aefdcc600878f3f1f6e9c0db01e399e8e07928f949c0518', 'sim-48', 'Native negotiation'],
  ['a15190f12669e9f4b83ca2b3623f37e3acae4ff3617fe53a0ac7ea4663cead33', 'sim-49', 'Native negotiation'],
  ['7735d3ec8f68763047953820706e0f03763ceea6f8883f530aae82993bd7a351', 'sim-50', 'Native negotiation'],
  ['f781b7376448b13899ecefed515f2a0d5ada821c585e8b570ab1dd80950eb98f', 'sim-51', 'Native negotiation'],
  ['c3dee15776ddeea2ba0173f52dc7cb02e23adf03fac2931c914b941ac5530dae', 'sim-52', 'Native negotiation'],
  ['e1cb2dc9e5921fa79f3d5b9521e4b8fe6494a14e44fe772b99c7c662d807d735', 'sim-53', 'Native negotiation'],
  ['b99cfa9012d2c6bc6bbda91412455a94a70a154a2e5f1639a0514f45a886362c', 'sim-54', 'Native negotiation'],
  ['56fb66eb7ab97af3d92228d4b8e26d249291d5fab2bde7fbc43a9c9968ea7e38', 'sim-55', 'Native negotiation'],
  ['71ce32d93c41473f83537996724eba0838dfec0526586e899859811d505c6c51', 'sim-56', 'Native negotiation'],
  ['757f90639dde166f6e1422e587a42272a36611520bc2a88cb1845c943fa49bb8', 'sim-57', 'Native negotiation'],
  ['03d2261f29a3e5e1924c2d335d73932a703cbd6b03a8208f506dce258c86629a', 'sim-58', 'Native negotiation'],
  ['44137c00d3837ae737ce8b72ca0eea4c40c525966f14990fda74182324b7d96b', 'sim-59', 'Native negotiation'],
  ['5f2298ad48fc59aed6db7e7031024715835f8d82525eeb2ccdc2378a4dae7e57', 'sim-60', 'Native negotiation'],
  ['b288566a22a80c55e4e0f92f8d6866e16c13961a6f4bbac6727ba874fdbb28a9', 'sim-61', 'Native negotiation'],
  ['5ae6b7444182fb5a22e04cb97eb2e5e5f33b58592630da6346117cb539dcfeef', 'sim-62', 'Native negotiation'],
  ['b160e606b9b85686ca23922b80354664536422cdf3ccb8840f9f8d10ac1868d0', 'sim-63', 'Native negotiation'],
  ['a305f6cff38429d3aab46fa63dc74c968e5a7107535badb9a0449635fc95173f', 'sim-64', 'Native negotiation'],
  ['d16d7ddf8f29bdd90631cd22c7f1fce523378e35096c34443023402ce4e17ff9', 'sim-65', 'Native negotiation'],
  ['390d71d5a0b0ddcc67233a844ce277adf92a2867882ac78041038d4bc5e35356', 'sim-66', 'Native negotiation'],
  ['467c796421be04582bcc83cdffb2b109fa7427f08285f3557fec01b273528862', 'sim-67', 'Native negotiation'],
  ['073c743b4738be0a8264c176ed6d5b2c8ed39d28a6f2414889eca2b3c159a49f', 'sim-68', 'Native negotiation'],
  ['b298295a14eec3742c35f8a37d6d82296000c0f21f35e43edb1e1614106fcaeb', 'sim-69', 'Native negotiation'],
  ['62757c032afa8a5b9d7143d2fc44e9dbc151575c8eddf764f45d1ea3242376aa', 'sim-70', 'Native negotiation'],
  ['dcd9bf0137f14c66a9daff72524745651357751b81bd5cee48af7de1a81982f7', 'sim-71', 'Native negotiation'],
  ['d7401eb9df1005da2915c1dbab0799c5779e60e5528b86b885eb8ee223e4d8e5', 'sim-72', 'Native negotiation'],
  ['7b366a1d0bebbb9813cfcbcce26b2a02945561d55335fcc816bdbd97a59482a8', 'sim-73', 'Native negotiation'],
  ['690aa4673f158b20b12d0fe946217d990c70bf855fb48ab92c8b09e21d3089cf', 'sim-74', 'Native negotiation'],
  ['b90cd22bd5599791d544d111980771658e416552c64d36495d11c89a64105f0c', 'sim-75', 'Native negotiation'],
  ['cbff8d6f348c46985cc24a92336a78bc94c27d45cb9b3300c48f9c0df91f15e8', 'sim-76', 'Native negotiation'],
  ['67cf64717e742c75453b269ae5e4dd29ebbb32ff009bc8468f9f84a6cc398708', 'sim-77', 'Native negotiation'],
  ['e2663a2e2b982a2afb1a5f329124fd0b3b1a63b7804d7fc375b3594b2fab8e79', 'sim-78', 'Native negotiation'],
  ['401b2fe9e8be32e207f236f9400c87d50d53310f53bdefb208e5960c3e783cd5', 'sim-79', 'Native negotiation'],
  ['eea61a2cb89b9298b234968da9f718b6b8711cc1a8f5fc2689833d1e2486cd37', 'sim-80', 'Native negotiation'],
  ['08fd12ec481798f8ef347021032aac349f878f5069f55d3799ac37d6ba4ed5c4', 'sim-81', 'Native negotiation'],
  ['a05f14f24300edc77163f5ca24d07f2ad198d567442552d9b51d0e14025b4fe9', 'sim-82', 'Native negotiation'],
  ['c8d4f0b68f070083ac1b35c69dcc4a0f5192464ba1bb91d345ada42b831feb7e', 'sim-83', 'Native negotiation'],
  ['1d396fb1cb29a3521bbd337cfea5072934fa1a7f1488e215145dc9bfc8ab239a', 'sim-84', 'Native negotiation'],
  ['bc8faa014baf34317baab4166e88464bfb1e59ffcde720cbc49cc804dbf7c877', 'sim-85', 'Native negotiation'],
  ['4593f62d623272a2d7d748f5d367de23dfb1a305c4e099e237dec4c8df10d3f9', 'sim-86', 'Native negotiation'],
  ['9b12b04cf5ce63eafc974b20b139e2ea6f362bea02bc043b93b934c68f0521bb', 'sim-87', 'Native negotiation'],
  ['585bb197204816531ca304c08c2e16058a8e37d95900f75d7b0171080ad0d0c8', 'sim-88', 'Native negotiation'],
  ['4b838c9963f98b6475823cbc07fe70332d73a8c645a52c209e918eb198dd6c00', 'sim-89', 'Native negotiation'],
  ['8bb90a3340b2980c31ea72921bbed620f3b38197361342a1c0053c471598b2a0', 'sim-90', 'Native negotiation'],
  ['52b836ec532a0fb1d27e9efe809c751ef845100155155521d87d44c70d18537e', 'sim-91', 'Historical'],
  ['d34399ccc832dd5ee17d51ead16325c6a491f8c2ac1a624bd05ab3abd33a6bcd', 'sim-91', 'Local'],
  ['f7a60ed4c115b5b4af842a88cc3d04d0af7b91502cd3a3269b0357c124e27b90', 'sim-91', 'Native negotiation'],
  ['b0eb8fb10b8c2c1f3d10564b986a110f7fc8e1ff1c2d8f4e92ec647e279870d2', 'sim-92', 'Historical'],
  ['d5e161c97858844ae861413562cb98d3cb07c89cddb82fee201e439a308f7d9a', 'sim-92', 'Local'],
  ['1876afd3a78924fda1b11e54fdc3bb0fb8412b67c2bc943cb6bd20c615496141', 'sim-92', 'Native negotiation'],
  ['59eef8bb1cf28f90512bec1639194b33d8daf29cd6aae499395e697333943be5', 'sim-93', 'Historical'],
  ['c017be22299ef89763d2d959de00cdaba35434653c9e8f7e7d3a85324555095f', 'sim-93', 'Local'],
  ['e39c8463af225ff9ded18c790334972e58c3319ed489deecb5e5fe4704e54057', 'sim-93', 'Native negotiation'],
  ['4efaef2a2efb11ffc35c485b8a99cee17ce7b1f1fb159c805ff7023820dc3272', 'sim-94', 'Historical'],
  ['3c83c93b04864f77ec1afc1ec9b7fe69c4485af00e1318afb95b9ee4953b81c5', 'sim-94', 'Local'],
  ['a8f5c879d8785bdcb6ebe994ec6b4a75f7bc5557336e363f4be9d6d8c2eb6664', 'sim-94', 'Native negotiation'],
  ['0bdc86955bcdb57893c072072a30f32a337734bdefe2e66a20cf444afac558d5', 'sim-95', 'Historical'],
  ['07f553da9ad65f5c3d2a2066885cdf8867e2e0efe27178f621be7c9ccd39b110', 'sim-95', 'Local'],
  ['656948e5e46aadbe5489fc6e32edba182b09e15035d6ddcae7646e4706876384', 'sim-95', 'Native negotiation'],
  ['dbe39895fa63cda8ea67866655a66ec7cd7b3e0452a02aa78192c53b859a0198', 'sim-96', 'Historical'],
  ['cb5217664faa5514bd3aed9e47e247959276e2a48d508119d59eadf9bf4af04b', 'sim-96', 'Local'],
  ['c1f93617f6ad68a1ca0e0dcb51a52cb41b1ba4e3ba3270fe8c2998edc5809a96', 'sim-96', 'Native negotiation'],
  ['0a41d2c41afec743347e351e3ba21d85b1453c1c95e32bd726921faf447372bb', 'sim-97', 'Historical'],
  ['04b18f8bbcaa7fdbb6310feb62329c9ea85acc5b22d0bf152a41764d2ee44799', 'sim-97', 'Local'],
  ['990c87d89a2101bee079a3840e770c95c094f8bf2154f6175a29f3cb82fb8c0c', 'sim-97', 'Native negotiation'],
  ['9630f8df8f267a0be221d8406a5caf199bcfc36fb2ced64353683be78651995e', 'sim-98', 'Historical'],
  ['22015c580ef6e6a2f8076147163791c8767b5eb719c7ead2cab62047aaadbd36', 'sim-98', 'Local'],
  ['c0ec4fd54a5c70fca7dfc43c16dee551c58ec3b1f2a160a94a0a50456d26b061', 'sim-98', 'Native negotiation'],
  ['f5aac0fa99cf7e8a517c9c9ef29c56041dcfaaba8ce1446a5a9d071c1a4c1550', 'sim-99', 'Historical'],
  ['fd9aa90dd17672f08323cd62acd3b6efe7547c71ba333ef1ebe20561aa491641', 'sim-99', 'Local'],
  ['094b88dc5155b18e92ed9a338a0605c4a708b756ff4893411b1a44a53a1b9b0d', 'sim-99', 'Native negotiation'],
  ['e32eaa3ca2fb36de1700dc267740c5c223456d8aca50cbc7d14ea6a8d335c539', 'sim-100', 'Historical'],
  ['305ab14b540f425bd291553395c1ae81d6ae7c6444d5e39865b034693fb8f6e2', 'sim-100', 'Local'],
  ['ce5656e88ca694ead2bfd782d1bd983b59de088e22f98abe8458cd99278e2964', 'sim-100', 'Native negotiation'],
  ['c2579a4cb74e090bac70175b7a5e6aecd11f0d444854b0b9c633c3aa53603a7b', 'sim-101', 'Historical'],
  ['19f32721bd6adf3731d7f805a9b5e622ebc0fa06cb85a5b1bd47e14cf6747c73', 'sim-101', 'Local'],
  ['ecfc64bf09135340bc482a132768a1114a6508635fa948c62389ac82f5966cba', 'sim-101', 'Native negotiation'],
  ['9a5c13e6237548751d56df92e09188e092c8706435ce2405347cb31a71072c18', 'sim-102', 'Historical'],
  ['7328a2b7eaabc555c061ad11ebba7e59cef510435a4062a9915a54fdc425d94c', 'sim-102', 'Local'],
  ['90d3728fe35f8a89d3618ad62c0c5e9459e8b6968df701a90ded299dd50d27ae', 'sim-102', 'Native negotiation'],
  ['5fc57b9d25600a66b9797011311d20a02c4243e0e7623fb7b9297387d5037d0d', 'sim-103', 'Historical'],
  ['c2608224c2e3ff679fea7db7c2ec3f4c2d22e05852c3bf7e30915adf50ca0742', 'sim-103', 'Local'],
  ['35f6f7f73655d3babf3226e92de44238a450280607a0e5d67158a013d2b98830', 'sim-103', 'Native negotiation'],
  ['a9c97ed18b5302f2f836c673a45d3a147e0d2e10113462ed4fe009b7ebc7fdc1', 'sim-104', 'Historical'],
  ['bc3c496da08ad6ba3e1f2b6a2912bab8f49eb17f2b609ddc11c3d6b2e95a6464', 'sim-104', 'Local'],
  ['ae6bf294236995e47b645427553e8da39ff3da3e0ce95999b0a3d5d0a1b6624d', 'sim-104', 'Native negotiation'],
  ['b4d35b9e154818f3a586eafd20623a88f9954b978f2114ff56a46b11d28c5824', 'sim-105', 'Historical'],
  ['fa3ee1799079e0242c4cc89888b4134fe778afa7065da5bc86512ce191fec115', 'sim-105', 'Local'],
  ['e137250cc6fe9eed0efdd77b30b5d6e32226140fdf87a680f02508f4a2923975', 'sim-105', 'Native negotiation'],
  ['1b92a452ac3308a2901865c2ea3e456f2ede009d9d95616f6ee354d175737dc8', 'sim-106', 'Historical'],
  ['65865841e4812e48cb51d03f9dcd047b7457e20c5be030985ce16f946e9a619b', 'sim-106', 'Local'],
  ['011cf264a851a998498123027a2dffabd3bfcb930d280db652dfb5dc5000a6c6', 'sim-106', 'Native negotiation'],
  ['899897790bdadee520213f0035a265c0bdea81a26b65267b1349bc453196d7f9', 'sim-107', 'Historical'],
  ['07599d82a5fa55c8ade645b2243be32c5e14758b6d8e0014b772606b567469fa', 'sim-107', 'Local'],
  ['8274d16577c8cbd35be690edcebe2b7e00f9a9cb331ea1680fcb70e423b3e500', 'sim-107', 'Native negotiation'],
  ['225bcfd149bf34d3c07fee398c7749decdd169d8697aa0ad256820671990fd78', 'sim-108', 'Historical'],
  ['a741ecb1c9e745e080b51398087841a1fb4eff60359c9b45e97277f138d74c02', 'sim-108', 'Local'],
  ['9a5d799a747b9679cee6f4d9331ae0fa9106fad39bd4f8aeba3d756e2724af58', 'sim-108', 'Native negotiation'],
  ['846d4067335a0b68d13487e61f181ddd7ab144ee4db88a99cb0e7c557210b257', 'sim-109', 'Historical'],
  ['f9868d276c8d02b98a562536b7c090abc3fc28d9a676e960f747effdf270f6e8', 'sim-109', 'Local'],
  ['d1accc84f98a3a21203829d738fc72026103060ff585bd21ce8c1387cb8681ca', 'sim-109', 'Native negotiation'],
  ['f26e76eb79fa88117609cb3b64497ecf962c8f3d136948287a9e8cb1925bead9', 'sim-110', 'Historical'],
  ['55abc3551e508d55c880cefd1ac0fc84a593753677b0a6bbd7e9994bde5ff5d4', 'sim-110', 'Local'],
  ['a7b07ae056a7acc6102c313bcf429b5ab46dc289402a3e2488ea21c344f4d956', 'sim-110', 'Native negotiation'],
  ['d91bc5a0e542ee1436f09a5d549cf819fc44df70ab22f8ee20366192008fd230', 'sim-111', 'Historical'],
  ['0f2e7a6aa63b497b251b0d01a6108433f68f33c44855c5a85e6553fb10fb44ff', 'sim-111', 'Local'],
  ['882f29bde3336538aa0a125a4e86a0ef00309001840db09bfb2a0d7b3f29ce0f', 'sim-111', 'Native negotiation'],
  ['9119213b7e00b4e11be017fa13db9e051b96e73e14894b2455162d29798ea8b4', 'sim-112', 'Historical'],
  ['e137338ecdb3721cb4c7a05921c24124bf8572f71e9c7f7f13871e11fa43e061', 'sim-112', 'Local'],
  ['987e498aa6ed677c71f1c65f0dfeaa5d530ff3fcd6c08ff961769215a989cfef', 'sim-112', 'Native negotiation'],
  ['29b79698d2d565193b94a16660ed9e12917510c3340651e8be74150e8cf7b1a6', 'sim-113', 'Historical'],
  ['ab447dc339788094b4c56feb981b39594012342644d032a8906f1f9dbc432739', 'sim-113', 'Local'],
  ['838f4bd5cf8e435839f9021530e60e68de39ecae4f7dbba56aff091f013e1e2d', 'sim-113', 'Native negotiation'],
  ['63c8109f91e9b61eec0f06379ff4eaa72f8c203d948d3d27a6ff9974e260e054', 'sim-114', 'Historical'],
  ['a77d156147921a8d9c180de3668271810cec93913e1ffdfc0eb56224c94574e9', 'sim-114', 'Local'],
  ['b1a0316086a6f6fccc6b5cd333f977c37f59ba90de50041d5d7d56facc41713a', 'sim-114', 'Native negotiation'],
  ['d007f0a2c44b9657dc796e1ce14bbce78175be034879c8ffc2d42ab337dc3c4b', 'sim-115', 'Historical'],
  ['2b6388f3da6f115afec9a9cced1bdbe7fdbcad04174d9b26b17379ec47628cea', 'sim-115', 'Local'],
  ['445526acceb7a47355d576847f3460d0c7ae6ff28a4bec794287eea4eae1db2a', 'sim-115', 'Native negotiation'],
  ['7e03e191340df7cc191c9c76701fced4b405fb60fc0af17da1161300c49969ee', 'sim-116', 'Historical'],
  ['ccee79c098c5fd41b4fc2c79a035c19c8313b83ae0d6931172012495bb80b28c', 'sim-116', 'Local'],
  ['cc09f0dc3eeaf1add1b387889229adde81351e48862c9acd4e4cb04e13e56f97', 'sim-116', 'Native negotiation'],
  ['a7a11a41446ce16370b27f7c8543f80483d66ee7912c8d12bc303335f93c6c05', 'sim-117', 'Historical'],
  ['ddabbc0dfbe821af9bc4f2ae345c1edea65c810e7fcb81c1658f68e6e855fe98', 'sim-117', 'Local'],
  ['b9a1271efd80a588b89129239ac6f148dae9d90d227b6ccbc7c0b7ff61074520', 'sim-117', 'Native negotiation'],
  ['3db9e18c1b8f92696b9694c5be192e975873e28c4c59c620ee7e82af59bc84e5', 'sim-118', 'Historical'],
  ['4ad451c0ad33654aaf6520d5e4ec921f82a9721b91d1b55a13832fcbfbb8a28f', 'sim-118', 'Local'],
  ['ed66a2bc03e1a7e8365b137f6954c5e20d372ab70d6336677667dfd5c83ef362', 'sim-118', 'Native negotiation'],
  ['601fc29e0568f4d7f95f6fa67e370e6fcee33b126dc8311404131912fd3669bb', 'sim-119', 'Historical'],
  ['3261258c7bbcc45d3446f9fc3664ab8e9afc7a9505e40b3a4441f1fbfd80995a', 'sim-119', 'Local'],
  ['6972e1d738eaa0fd13fdd158ad8c23457a171a3c2d52e2bdfb042c61c8e3fa7a', 'sim-119', 'Native negotiation'],
  ['f46ac5d1773334407309608ec45d776cb9396ee65d351214f8e2653a4556d3d2', 'sim-120', 'Historical'],
  ['3dd262560e21883683276eef3eeb69ba0834533e33d949266773a1c72780c160', 'sim-120', 'Local'],
  ['630d961f465ad7458a1b1291eececd81170c747dc0df27302bc715584d6305c6', 'sim-120', 'Native negotiation'],
  ['793dc2cc2b51e381f673b13d92c6efa57ba005fc92a3363400b178e43943876f', 'sim-121', 'Historical'],
  ['666ed4517534f01907e5e632dc98a43cf66d12a24b323eafc4a3a12e6dbb1a96', 'sim-121', 'Local'],
  ['de20b97ceac6673c686b8cc63f4f2c7c99c6607146aef23f218f4f5530d1a234', 'sim-121', 'Native negotiation'],
  ['fd229fe91b5f0f664890b72fba414b65369ededff567468c536de2b8e8e0ba33', 'sim-122', 'Historical'],
  ['40d7a80de86d682aee874477a9282d3c6ae942d0c7e6c4cbdfcf8c7f3e8072eb', 'sim-122', 'Local'],
  ['c87e2c6c80a02113b29024a7f650b3bfd6f5d0459e5ee93cb5f5f7bb421c1db9', 'sim-122', 'Native negotiation'],
  ['777a0c4624c70f68109e1fd16333959dc15aabaec1f31f9a14d50cd81d4a1b9a', 'sim-123', 'Historical'],
  ['af7994191706a2ceda44b90cc87197e7e43d2332896ad10ba0bb3d3cdfe39c67', 'sim-123', 'Local'],
  ['7ab71c2dafd0e933b2645f5e9afb95bc1a579598b02ffc3d8c4792011a329ec4', 'sim-123', 'Native negotiation'],
  ['04e38cc55f80db16eac4316e6ebc465514ae78f7d83fb737f407a54749274974', 'sim-124', 'Historical'],
  ['17246e87d25354993aa740e417484215f6a85fd8b8c626e4d382490de79403a9', 'sim-124', 'Local'],
  ['5a8ffa93d4e2e89dbfd0c691bf649543ae0cb79cbe19ea7d8d10fa007f683e84', 'sim-124', 'Native negotiation'],
  ['888df6c42be1b98faa8886631357b82ae20afb30f5d468bf240037e892936934', 'sim-125', 'Historical'],
  ['d9498bae2307742660088905e50ca80de949634722d24e70fd470c3d63ef478d', 'sim-125', 'Local'],
  ['6fe06e791e542392ef78459d4ff41939c685c70335ad0c9526aea8aac3333466', 'sim-125', 'Native negotiation'],
  ['932f47521000a8becbfbd7c6dd5d810820f9f8a56f9317f560d648c1f18d52e6', 'sim-126', 'Historical'],
  ['82a2b4084a4123e644afd1e4d69e4da3e12073ecb87fa73f9eba7235a21d1511', 'sim-126', 'Local'],
  ['4bfe92ca073b65945b4ee79ab608fc729d7680c1f9b86202240060a9316d82fb', 'sim-126', 'Native negotiation'],
  ['832e30dfcf3e6ce76fde1ba3d60f16dd550addc0ac8aa0364283f5167365cd87', 'sim-127', 'Historical'],
  ['c4152cb041b8f99f00e59bc702f434c947480dfea3fcc03ef4f265b6f5821063', 'sim-127', 'Local'],
  ['c1163cefb1f558c8ed47bccaa2206280ca295b1ad19e7677563c547c862d42a9', 'sim-127', 'Native negotiation'],
  ['9d91edb889ec37be0d3c6cd009d1585816d35829b88221eb96c824b87819c8b1', 'sim-128', 'Historical'],
  ['fa5452dbbe1d1ab3332237d47400fb081a5b5da5f623f3e2b33e2433af62aa28', 'sim-128', 'Local'],
  ['ef2a25a7f0b6e6406c49d9e3f467d350032612e7325f0b85db8e6a5cb02c051c', 'sim-128', 'Native negotiation'],
  ['a241156f92e2f94866c7c0f4ad9cb16b8e929101568d7c14ed05cf140f6c503a', 'sim-129', 'Historical'],
  ['eb489f76bed69f3734c76a0fd802f327a377dd9287f639371a2785d8583a4584', 'sim-129', 'Local'],
  ['2e1fc5d9d9e4c4f8c6696d711c2feecac47ed3b9b5ceb96827e5929f57a14222', 'sim-129', 'Native negotiation'],
  ['7821cb2f1124c30e9c660a10feff91f035cfdaca9d61892d6ead00a8259bcba9', 'sim-130', 'Historical'],
  ['681ffe0da7c96bd3e86ee83a429f1823a10e23c68b69a491929527cd8910d19a', 'sim-130', 'Local'],
  ['be8efef32867e0b560ad4fc9b41937bf35d2841a3cf262de9e4f9909db8f9bfd', 'sim-130', 'Native negotiation'],
  ['eb436866989ed276ff51efcdc4dfc475dbc9641867d3a08b40aba7ae409fe47d', 'sim-131', 'Historical'],
  ['04789a47398df9fafba3b9d3d2157fae8dc3ef43fea84963006cfe42ab42a38c', 'sim-131', 'Local'],
  ['18c3254015e8b315dec9471196147f92e19137a72c372b18359a6d0f4d1a4802', 'sim-131', 'Native negotiation'],
  ['ea3f45076a09f772b5335263b6bf126d3f652f417e29a736cc63603fe392ef14', 'sim-132', 'Historical'],
  ['c8c8e5adbb45308150af8a1c50b0437c465c4ac89de9e91901eae0c235d67f6d', 'sim-132', 'Local'],
  ['7a03fa4570515431ea2222a78623164e27efe4108dceeff7b45998c1d88706a0', 'sim-132', 'Native negotiation'],
  ['5f7357e5407501a2ffa253bdb0f5be4adc63d9a4f5c036eec0d2c69fd1f26854', 'sim-108', 'Player']
]
const producers = new Set(['local','skirmish','lan','native-peer','syrtis-peer','syrtis-orders','syrtis-launch','syrtis-combat'])
export const usage = 'Usage  node tools/compare-replay.mjs local|skirmish|lan|native-peer|syrtis-peer GAME.scfareplay FIRST SECOND NEW_FOLDER\n' +
  '       node tools/compare-replay.mjs syrtis-orders|syrtis-launch|syrtis-combat END PLAYER_ROLE MOVE_SCOPE GAME.scfareplay FIRST SECOND NEW_FOLDER'

export function edition(manifest) {
  const entry = approved.find(([hash])=>hash===manifest)
  requireFact(entry,'Unrecognized production manifest')
  return {build:entry[1], launcher:entry[2]}
}

function inside(root, path) {
  const rel = win32.relative(root,path)
  return !rel || (rel !== '..' && !rel.startsWith('..\\') && !win32.isAbsolute(rel))
}

function local(value, cwd, drives) {
  requireFact(typeof value==='string' && value.trim() && !/^[\\/]|^[a-z]:(?![\\/])/i.test(value),usage)
  for (const part of value.replace(/^[a-z]:/i,'').split(/[\\/]/)) {
    if (!part || part==='.' || part==='..') continue
    requireFact(!/[<>:"|?*\x00-\x1f]|[. ]$/.test(part) &&
      !/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:[ .]|$)/i.test(part),'Invalid local path')
  }
  const full = win32.resolve(cwd,value)
  requireFact(/^[a-z]:\\./i.test(full) && drives.includes(full.slice(0,2).toUpperCase()),'Expected a local drive')
  return full
}

export function resolvePaths(args, tools, cwd, drives) {
  const [producer,...paths] = args
  let control
  if (isOrderProfile(producer)) {
    const [beat,role,scope] = paths.splice(0,3)
    requireFact(typeof beat==='string' && /^[1-9]\d*$/.test(beat),usage)
    control = moveControl(Number(beat),role,scope)
    requireFact(!isLaunchProfile(producer) || scope==='two-seat',usage)
  }
  requireFact(producers.has(producer) && paths.length===4,usage)
  const [replay,first,second,output,bin] = [...paths,tools].map(p=>local(p,cwd,drives))
  requireFact(/\.scfareplay$/i.test(replay),usage)
  const roots = [first,second,bin]
  for (const [index,root] of roots.entries()) {
    requireFact(!inside(root,output) && !inside(root,replay) && !inside(output,root) &&
      !roots.some((other,i)=>i!==index && inside(root,other)), 'Overlapping inputs or output')
  }
  requireFact(!inside(replay,output) && !inside(output,replay), 'Output overlaps recording')
  return {producer,replay,first,second,output,tools:bin,...(control ? {control} : {})}
}

export function fieldIdentity(manifest, header, producer) {
  const {terrain,scenario,armies} = header
  const field = manifest.scenarios.find(s=>s.scenarioFile === scenario.Options.ScenarioFile)
  const generated = generatedField(terrain)
  if (generated) {
    requireFact(field && field.id === generated.id && field.slots === generated.slots &&
      field.title === generated.title && field.scenarioFile === generated.scenarioFile &&
      manifest.scenarios.filter(s => s.id === field.id || s.scenarioFile === field.scenarioFile).length === 1,
    'Wrong generated scenario or capacity')
    const profile = producer ?? (armies[0]?.setup.Human ? 'syrtis-peer' : 'local')
    const players = syrtisRoster(header, profile)
    const starts = players.map(number => armies[number - 1].setup.StartSpot)
    return { id: field.id, slots: field.slots, starts, files: syrtisInputs(manifest, generated) }
  }
  requireFact(field && field.title === scenario.name,'Scenario is not installed')
  const stem = field.scenarioFile.slice(0,-'_scenario.lua'.length)
  const paths = [stem+'.scmap',field.scenarioFile,stem+'_save.lua',stem+'_script.lua']
  requireFact(terrain === paths[0] && scenario.map === terrain && scenario.save === paths[2] &&
    scenario.script === paths[3], 'Recording names a different terrain, save or script')
  const starts = armies.map(a=>a.setup.StartSpot)
  requireFact(new Set(starts).size === starts.length && starts.every(s=>Number.isInteger(s) && s>0 && s<=field.slots),
    'Invalid roster for installed scenario')
  const files = paths.map(name=>{
    const row = manifest.files.find(f=>f.path==='content'+name)
    requireFact(row,'Missing installed scenario input')
    return {path:row.path,bytes:row.bytes,sha256:row.sha256}
  })
  return {id:field.id,slots:field.slots,starts,files}
}

const identity = buffer => ({bytes:buffer.length,sha256:sha256(buffer)})

export function recordingIdentity(decoded, data) {
  const {container,header,stream,records,closure,orders,producer,issues} = decoded
  const {version,terrain,seed,mods,sources,armies} = header
  const file = identity(data)
  requireFact(producers.has(producer) && container.encoding==='raw' && !issues.length &&
    stream.size===file.bytes && stream.sha256===file.sha256,'Changed or unsupported recording')
  const validSources = producer==='native-peer' ? isNativeRoster(armies.length,sources.length) : [1,2].includes(sources.length)
  const players = syrtisRoster(header, producer)
  requireFact(version===3840 && !Object.keys(mods ?? {}).length && armies.length>=2 &&
    (players || armies.length<=8) && armies.every((a,i)=>a.id===i) && validSources,
  'Expected a supported FAF 3840 recording and roster')
  if (players && producer === 'local') {
    requireFact(records[0]?.name === 'SetCommandSource' && records[0].source === 0 &&
      records.slice(1).every(r => r.name === 'Advance' || r.name === 'VerifyChecksum') &&
      closure.finalAdvance, 'Unexpected generated AI command')
  }
  requireFact(records.length===stream.commands && records.at(-1)?.offset + records.at(-1)?.size === data.length &&
    (closure.finalAdvance || closure.endGame), 'Incomplete commands')
  requireFact(stream.delta>0 && stream.advances[1]===stream.delta && Object.keys(stream.advances).length===1,
    'Expected unit advances')
  return {producer,file,version,terrain,seed,sources:sources.length,armies:armies.length,
    ...(players ? { playerArmies: players } : {}),
    ...(decoded.control ? {control:decoded.control} : {}),
    header:identity(data.subarray(0,stream.header)),commands:identity(data.subarray(stream.header)),
    records:records.length,advances:stream.delta,orders:orders.length,closure:closure.endGame?'EndGame':'Advance'}
}

export function readRecording(data, producer, control) {
  const decoded = readReplay(data,{producer,profile:'advance-eof',control})
  return {recording:recordingIdentity(decoded,data),header:decoded.header,reports:decoded.reports}
}
