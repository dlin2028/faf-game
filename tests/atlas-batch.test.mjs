import assert from 'node:assert/strict'
import {test} from 'node:test'
import {atlas} from '../generators/map/atlas.mjs'
import batches from '../spec/reference/fixtures/T52/batches.json' with {type:'json'}
import {batchPlan, batchPasses, atlasTrialPlan, atlasManifest} from '../tools/atlas-batch.mjs'

test('each full batch requires its independently pinned edition',()=>{
  for(const label of '12345678'){
    assert.equal(atlasManifest(label),'8dc8f37c536edccc310f03dde8c78f0783ef52ad655dffad216f737c5b509bab')
    assert.equal(atlasManifest(label,'sim-26'),atlasManifest(label))
    assert.equal(atlasManifest(label,'sim-30'),'166329b5477172a5136a92857a6bca5661dc4e4d9259612e83e2dd2ae6066de4')
    assert.equal(atlasManifest(label,'sim-31'),'dbc98c041dc17fca719889d3259f04a617d1b89624782fc21edf2c8a38e2b394')
    assert.equal(atlasManifest(label,'sim-32'),'fba9e657ec7fce9dea6090e2c0d5abfc583d66950f7cc65c2dc1132f5e619c8e')
    assert.equal(atlasManifest(label,'sim-34'),'b21f2fe8c12d53546b6a5a8f216618597ef0c1bba0d741a352b502eae5cbb78a')
    assert.equal(atlasManifest(label,'sim-35'),'d5fc965dd6404462744c21caef44f966769a6e1294da3b1427eca87174d20f65')
    assert.equal(atlasManifest(label,'sim-36'),'98a3b2b82907ffad850121b4d05e39531360a8433a77cabdcdf91e74faf47dd5')
    assert.equal(atlasManifest(label,'sim-37'),'6bbf01dca21b47e9eb730b3423bd7d3ca3797f3d212666bddc0a5d141bd52c05')
    assert.equal(atlasManifest(label,'sim-38'),'fc50dc96d2aaa53d794b0bc8c60685e90bd62764679ae4cca226f7d320ecb989')
    assert.equal(atlasManifest(label,'sim-39'),'67ed445d45723c93c39ea582963baa3b470d1a911b329315e36eefbf3d44cc09')
    assert.equal(atlasManifest(label,'sim-40'),'9b0e9c5f1a5515482ce20d11aa7577f73acf7d086c05518cf48839e153ddddff')
    assert.equal(atlasManifest(label,'sim-41'),'31b1c039aa4cf4d68b70e7914170a361454a6a87574604aba4dfc565ce61345a')
    assert.equal(atlasManifest(label,'sim-42'),'7d70eaf273eb355f2d066658ddeb2c0c80b8451665257285145148e147dfe542')
    assert.equal(atlasManifest(label,'sim-43'),'256e7bd901763c2ab30363aa1024f67ac48fe399f625ded35be197f8bad99d74')
    assert.equal(atlasManifest(label,'sim-44'),'b2864abfd5d1d575048984c5c26b3d83ff0f192aa2c018e36c965ea4c9bb76e7')
    assert.equal(atlasManifest(label,'sim-45'),'453f0774a61744a4d2eec684a7d2b19e74ba2d57253f341678ccb12362666bd6')
    assert.equal(atlasManifest(label,'sim-46'),'c90b4d8ca3491e3b2da8d6d352ec0982e4e7e7d1f2ba09239b71ab8011c25c22')
    assert.equal(atlasManifest(label,'sim-47'),'248a74ce155b70ba86b90a1507619acdb70d0151c4b2e94a58244d917d2c6b92')
    assert.equal(atlasManifest(label,'sim-48'),'8e3edc2cc371d973238c2beec957aca3b20f37643685c2e1f6f9a8c31bcac4de')
    assert.equal(atlasManifest(label,'sim-49'),'4c78ec0a040c002defb1402e0d100ba6b4121b80d87a391ea6a13a49ef0bef21')
    assert.equal(atlasManifest(label,'sim-50'),'effb7a73505d64b8eb9ff792a336dcdcfc2da2cff6898728fec52c05381b3d20')
    assert.equal(atlasManifest(label,'sim-51'),'b4d9fecda2c4b2905d7445c6e148c478c528ac85f31111ce21c14ec5729bb5f7')
    assert.equal(atlasManifest(label,'sim-52'),'929fd779b52408735b2e0acc821bdff157fcee7c4104828a3cbe7e836d85235e')
    assert.equal(atlasManifest(label,'sim-53'),'c61e0a35c2ac3beafa9457428afd74904a2126a206bd649ba17aa723ad16aa1b')
    assert.equal(atlasManifest(label,'sim-54'),'5671666fdc02b83b1540be57e04ac247f2fc499ea77b426cf0fe0e94fef343a2')
    assert.equal(atlasManifest(label,'sim-55'),'47454fc78c1907f6977989a56a63ff78cece0049d2f6b4e51330e21f35b0e272')
    assert.equal(atlasManifest(label,'sim-56'),'3d7fd666b7199ace2b62901c740dbdf7a0557722fbf11d509179c911d6554071')
    assert.equal(atlasManifest(label,'sim-57'),'aaff64ab51cda21eaf133569a7c35cae2b1a0c0458e4c9c18bab82259f2d4b12')
    assert.equal(atlasManifest(label,'sim-58'),'e5f5e10dfe83ced787e8e2741a9f9da1849a720f315236949d7b90fa3a60b752')
    assert.equal(atlasManifest(label,'sim-59'),'8284eae019e0bbfe4753c5cca04102156dd05aa099263ef673f1a3769600c534')
    assert.equal(atlasManifest(label,'sim-60'),'f850902612066863f20b7a1e6b2ef417f6d70ecd3cf9d6493458e63d0b97661a')
    assert.equal(atlasManifest(label,'sim-61'),'2f51bd838ced9b78f8e65b30c73c09846c0dc3ef99359633b984d0644918f02a')
    assert.equal(atlasManifest(label,'sim-62'),'b66163b671cd5725f249a8c33d558dbdda472012733d0ea90f430acca092c730')
    assert.equal(atlasManifest(label,'sim-63'),'3a0551eb8ea97a79daba765d148ac2622cc455e4737a04b8f0c6be5600caf48c')
    assert.equal(atlasManifest(label,'sim-64'),'8195a5cd5d08e3b1707303b9cbffcb28b776740fb299c9dc211f7a134b9aab18')
    assert.equal(atlasManifest(label,'sim-65'),'a51053a988ee9326264dc52cb16c8a01c00b80d3a693469901ce18675e47d210')
    assert.equal(atlasManifest(label,'sim-66'),'332cb013cd085751982b8d4180282f67735a8ffa3aa80c666826d66f7b2b0c29')
    assert.equal(atlasManifest(label,'sim-67'),'5544f0cf197687c4d501384a273ac141843e02c6a57c9fc140d92c820cadb4f0')
    assert.equal(atlasManifest(label,'sim-68'),'b2b6f8ce75ec0fdc61e74b39d95f0c303deaf288f34b71d452ae774afbd2a5b7')
    assert.equal(atlasManifest(label,'sim-69'),'4f99a2fada70f203be728e053d5627a30bf2741a666892b36451330b43eb3445')
    assert.equal(atlasManifest(label,'sim-70'),'abf929b5ba57d93b3b6b9b8b0b038e8ffa536b91c861a0c0ac977206a1272b1a')
    assert.equal(atlasManifest(label,'sim-71'),'e5b3a63d660dd9eabada6f91719802eac20cf820daeb4ea8c962ff7606027af2')
    assert.equal(atlasManifest(label,'sim-72'),'6449b95a6913043ed918035509e8015169ef5b85222f2d3705e1d744d52f02a9')
    assert.equal(atlasManifest(label,'sim-73'),'796a41ea3b680a963073b73304507e4a51625e3794e360752625eb60d521c2ae')
    assert.equal(atlasManifest(label,'sim-74'),'5372feb5e378103e12e6e487f38086ad572c77fc2f6959561f889f2666ec7b4e')
    assert.equal(atlasManifest(label,'sim-75'),'c36d56bdea4215349982484fd79c2b9c8938e10227af35a41c1f9be6cb1e1938')
    assert.equal(atlasManifest(label,'sim-76'),'754e6d2b7f0cb153a2eeeebf7cd5582c41000348571df898503d03ffadbc1318')
    assert.equal(atlasManifest(label,'sim-77'),'23424127d5e308c2653d91760e67d54d6a9c31627f63bf6c1823bf66a4f71740')
    assert.equal(atlasManifest(label,'sim-78'),'5671823c372044c1d4fa61ea94e6df2ae4cfa7bb9848a7566d13f6285c786284')
    assert.equal(atlasManifest(label,'sim-79'),'1e5c279fd482b9eac2bd9bb878c73483c96149da170a88dde22afe78d23b0433')
    assert.equal(atlasManifest(label,'sim-80'),'959fb33e3cbfe28eb5ac8d1f99b78b9e469894b2ea8b1c072134f34765bf8a7c')
    assert.equal(atlasManifest(label,'sim-81'),'9fb06b6b9bca11a13cc688d89afe8e57b6a6189c03c01d994ae37987f8beb334')
    assert.equal(atlasManifest(label,'sim-82'),'b8d170396b883175698c418c9046609276780531d3fd0425682c105f3535f07e')
    assert.equal(atlasManifest(label,'sim-83'),'cbea51b26d68585921f336b440b6734131cb4b486f27684bc5f776792cd8f13a')
    assert.equal(atlasManifest(label,'sim-84'),'62356d7795828445e58a3968878cbf0ee068a01e55ceb94aca92843d7b7f2483')
    assert.equal(atlasManifest(label,'sim-85'),'8cd9ec00f9098ddae7c0c20da9c5f4091351761d312af78a3257a71b10bb9561')
    assert.equal(atlasManifest(label,'sim-86'),'4629d82d5fdd86daa9b08529e90f7806a15c4581c6a786681b8753600ce928bb')
    assert.equal(atlasManifest(label,'sim-87'),'6bd937187a3d4738f2fdfae6bc00e4729d8bb4f4c15cf759f24384f48a100373')
    assert.equal(atlasManifest(label,'sim-88'),'597a89661da6a451b158e2a4174b3e06142ac20d3d8eb83b6c97c013c93ecf51')
    assert.equal(atlasManifest(label,'sim-89'),'3e9605f6be3bc74a934a5882b8721b1c219c3c7091702c38d42e1660618f9731')
    assert.equal(atlasManifest(label,'sim-90'),'076d9bb9af6f88573ce1ebe215ee3f794887d0e31209f86e551a97f48054d2b1')
    assert.equal(atlasManifest(label,'sim-91'),'52b836ec532a0fb1d27e9efe809c751ef845100155155521d87d44c70d18537e')
    assert.equal(atlasManifest(label,'sim-92'),'b0eb8fb10b8c2c1f3d10564b986a110f7fc8e1ff1c2d8f4e92ec647e279870d2')
    assert.equal(atlasManifest(label,'sim-93'),'59eef8bb1cf28f90512bec1639194b33d8daf29cd6aae499395e697333943be5')
    assert.equal(atlasManifest(label,'sim-94'),'4efaef2a2efb11ffc35c485b8a99cee17ce7b1f1fb159c805ff7023820dc3272')
    assert.equal(atlasManifest(label,'sim-95'),'0bdc86955bcdb57893c072072a30f32a337734bdefe2e66a20cf444afac558d5')
    assert.equal(atlasManifest(label,'sim-96'),'dbe39895fa63cda8ea67866655a66ec7cd7b3e0452a02aa78192c53b859a0198')
    assert.equal(atlasManifest(label,'sim-97'),'0a41d2c41afec743347e351e3ba21d85b1453c1c95e32bd726921faf447372bb')
    assert.equal(atlasManifest(label,'sim-98'),'9630f8df8f267a0be221d8406a5caf199bcfc36fb2ced64353683be78651995e')
    assert.equal(atlasManifest(label,'sim-99'),'f5aac0fa99cf7e8a517c9c9ef29c56041dcfaaba8ce1446a5a9d071c1a4c1550')
    assert.equal(atlasManifest(label,'sim-100'),'e32eaa3ca2fb36de1700dc267740c5c223456d8aca50cbc7d14ea6a8d335c539')
    assert.equal(atlasManifest(label,'sim-101'),'c2579a4cb74e090bac70175b7a5e6aecd11f0d444854b0b9c633c3aa53603a7b')
    assert.equal(atlasManifest(label,'sim-102'),'9a5c13e6237548751d56df92e09188e092c8706435ce2405347cb31a71072c18')
    assert.equal(atlasManifest(label,'sim-103'),'5fc57b9d25600a66b9797011311d20a02c4243e0e7623fb7b9297387d5037d0d')
    assert.equal(atlasManifest(label,'sim-104'),'a9c97ed18b5302f2f836c673a45d3a147e0d2e10113462ed4fe009b7ebc7fdc1')
    assert.equal(atlasManifest(label,'sim-105'),'b4d35b9e154818f3a586eafd20623a88f9954b978f2114ff56a46b11d28c5824')
    assert.equal(atlasManifest(label,'sim-106'),'1b92a452ac3308a2901865c2ea3e456f2ede009d9d95616f6ee354d175737dc8')
    assert.equal(atlasManifest(label,'sim-107'),'899897790bdadee520213f0035a265c0bdea81a26b65267b1349bc453196d7f9')
    assert.equal(atlasManifest(label,'sim-108'),'225bcfd149bf34d3c07fee398c7749decdd169d8697aa0ad256820671990fd78')
    assert.equal(atlasManifest(label,'sim-109'),'846d4067335a0b68d13487e61f181ddd7ab144ee4db88a99cb0e7c557210b257')
    assert.equal(atlasManifest(label,'sim-110'),'f26e76eb79fa88117609cb3b64497ecf962c8f3d136948287a9e8cb1925bead9')
    assert.equal(atlasManifest(label,'sim-111'),'d91bc5a0e542ee1436f09a5d549cf819fc44df70ab22f8ee20366192008fd230')
    assert.equal(atlasManifest(label,'sim-112'),'9119213b7e00b4e11be017fa13db9e051b96e73e14894b2455162d29798ea8b4')
    assert.equal(atlasManifest(label,'sim-113'),'29b79698d2d565193b94a16660ed9e12917510c3340651e8be74150e8cf7b1a6')
    assert.equal(atlasManifest(label,'sim-114'),'63c8109f91e9b61eec0f06379ff4eaa72f8c203d948d3d27a6ff9974e260e054')
    assert.equal(atlasManifest(label,'sim-115'),'d007f0a2c44b9657dc796e1ce14bbce78175be034879c8ffc2d42ab337dc3c4b')
    assert.equal(atlasManifest(label,'sim-116'),'7e03e191340df7cc191c9c76701fced4b405fb60fc0af17da1161300c49969ee')
    assert.equal(atlasManifest(label,'sim-117'),'a7a11a41446ce16370b27f7c8543f80483d66ee7912c8d12bc303335f93c6c05')
    assert.equal(atlasManifest(label,'sim-118'),'3db9e18c1b8f92696b9694c5be192e975873e28c4c59c620ee7e82af59bc84e5')
    assert.equal(atlasManifest(label,'sim-119'),'601fc29e0568f4d7f95f6fa67e370e6fcee33b126dc8311404131912fd3669bb')
    assert.equal(atlasManifest(label,'sim-120'),'f46ac5d1773334407309608ec45d776cb9396ee65d351214f8e2653a4556d3d2')
    assert.equal(atlasManifest(label,'sim-121'),'793dc2cc2b51e381f673b13d92c6efa57ba005fc92a3363400b178e43943876f')
    assert.equal(atlasManifest(label,'sim-122'),'fd229fe91b5f0f664890b72fba414b65369ededff567468c536de2b8e8e0ba33')
    assert.equal(atlasManifest(label,'sim-123'),'777a0c4624c70f68109e1fd16333959dc15aabaec1f31f9a14d50cd81d4a1b9a')
    assert.equal(atlasManifest(label,'sim-124'),'04e38cc55f80db16eac4316e6ebc465514ae78f7d83fb737f407a54749274974')
    assert.equal(atlasManifest(label,'sim-125'),'888df6c42be1b98faa8886631357b82ae20afb30f5d468bf240037e892936934')
    assert.equal(atlasManifest(label,'sim-126'),'932f47521000a8becbfbd7c6dd5d810820f9f8a56f9317f560d648c1f18d52e6')
    assert.equal(atlasManifest(label,'sim-127'),'832e30dfcf3e6ce76fde1ba3d60f16dd550addc0ac8aa0364283f5167365cd87')
    assert.equal(atlasManifest(label,'sim-128'),'9d91edb889ec37be0d3c6cd009d1585816d35829b88221eb96c824b87819c8b1')
    assert.equal(atlasManifest(label,'sim-129'),'a241156f92e2f94866c7c0f4ad9cb16b8e929101568d7c14ed05cf140f6c503a')
    assert.equal(atlasManifest(label,'sim-130'),'7821cb2f1124c30e9c660a10feff91f035cfdaca9d61892d6ead00a8259bcba9')
    assert.equal(atlasManifest(label,'sim-131'),'eb436866989ed276ff51efcdc4dfc475dbc9641867d3a08b40aba7ae409fe47d')
    assert.equal(atlasManifest(label,'sim-132'),'ea3f45076a09f772b5335263b6bf126d3f652f417e29a736cc63603fe392ef14')
    assert.equal(atlasManifest(label,'sim-33'),'a56f195d79239493f98f2236e9361e042ef0113fa59a91908524ecfab7aeb68f')
  }
  for(const label of ['lead1','lead2']){
    assert.equal(atlasManifest(label),atlasManifest('1'))
    for(const edition of ['sim-30','sim-31','sim-32','sim-33','sim-34','sim-35','sim-36','sim-37','sim-38','sim-39','sim-40','sim-41','sim-42','sim-43','sim-44','sim-45','sim-46','sim-47','sim-48','sim-49','sim-50','sim-51','sim-52','sim-53','sim-54','sim-55','sim-56','sim-57','sim-58','sim-59','sim-60','sim-61','sim-62','sim-63','sim-64','sim-65','sim-66','sim-67','sim-68','sim-69','sim-70','sim-71','sim-72','sim-73','sim-74','sim-75','sim-76','sim-77','sim-78','sim-79','sim-80','sim-81','sim-82','sim-83','sim-84','sim-85','sim-86','sim-87','sim-88','sim-89','sim-90','sim-91','sim-92','sim-93','sim-94','sim-95','sim-96','sim-97','sim-98','sim-99','sim-100','sim-101','sim-102','sim-103','sim-104','sim-105','sim-106','sim-107','sim-108','sim-109','sim-110','sim-111','sim-112','sim-113','sim-114','sim-115','sim-116','sim-117','sim-118','sim-119','sim-120','sim-121','sim-122','sim-123','sim-124','sim-125','sim-126','sim-127','sim-128','sim-129','sim-130','sim-131','sim-132'])assert.throws(()=>atlasManifest(label,edition),/lead/)
  }
  for(const invalid of [null,0,'','latest','sim-29','sim-133','sim-31 ','SIM-30','sim-30 ','../sim-30',{},['sim-30']]){
    assert.throws(()=>atlasManifest('1',invalid),/edition/)
  }
})

test('the full Atlas series covers all fields once, including the separately capped field',()=>{
  const seen=new Set()
  for(let n=1;n<=8;n++){
    const {plan,timeoutSeconds}=batchPlan(String(n))
    assert.equal(timeoutSeconds,n===1?21600:7200)
    assert.equal(plan.length,batches[n-1].length)
    for (const [i,item] of plan.entries()){
      const field=atlas[batches[n-1][i]-1]
      assert.deepEqual(item,field.case==='A29'?{scenario:'outer_beacon',limit:112000}:{scenario:field.id})
      assert.ok(!seen.has(item.scenario))
      seen.add(item.scenario)
    }
  }
  assert.deepEqual(seen,new Set(atlas.map(r=>r.id)))
})

test('only the two follow-ups add a 25 ms lead to the original protocol',()=>{
  const cases=[['lead1',[48,35,39,47,38,17]],['lead2',[32,2,4,43,54,18]]]
  for(const [label, ids] of cases){
    assert.deepEqual(atlasTrialPlan(label), {
      plan:ids.map(n=>({scenario:atlas[n-1].id})), timeoutSeconds:7200, leadMs:25,
    })
    assert.throws(()=>batchPlan(label))
  }
  for(let n=1;n<=8;n++)assert.deepEqual(atlasTrialPlan(String(n)),batchPlan(String(n)))
  for(const bad of ['lead','lead3','lead0','lead1 ','Lead1','01',1,undefined,{},['lead2']]){
    assert.throws(()=>atlasTrialPlan(bad))
  }
})

test('reject invalid batch labels and a corrupted allocation before a launch',()=>{
  for(const name of [undefined,'01',1,'','0','9','+1','1 ','1.0','..'])assert.throws(()=>batchPlan(name))
  for(const change of [
    q=>q.push([55]),q=>q[1].pop(),q=>q[3].push(4),q=>q[4][0]='49',
    q=>q[3][0]=[14],q=>q[2].push(q[1].splice(0).flat()),q=>q[1].push(...q[2].splice(0)),
    q=>[q[0],q[1]]=[q[1],q[0]]
  ]){
    const copy=structuredClone(batches)
    change(copy)
    assert.throws(()=>batchPlan('2',copy))
  }
})

test('a failed or missing per-army observation cannot rescue or supply the strict verdict',()=>{
  const strict=[{label:'001',passed:true},{label:'002',passed:true}]
  assert.equal(batchPasses(strict,strict),true)
  for(const alternate of [[],strict.slice(0,1),[strict[1],strict[0]],
    strict.map(row=>({...row,passed:false})),strict.map(row=>({...row,passed:'yes'}))]){
    assert.equal(batchPasses(strict,alternate),false)
    assert.equal(batchPasses(alternate,strict),false)
  }
  assert.equal(batchPasses([],[]),false)
})
