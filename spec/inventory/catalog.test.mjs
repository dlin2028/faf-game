import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { canonical, compile, digest, fromTables, readReference, validate } from './catalog.mjs'
import { expected, sha256 } from './edition.mjs'

const root = process.env.INVENTORY_REFERENCE
const read = readReference(root)
const catalog = compile(root)
const files = new Map(catalog.files.map(f => [f.vpath, f]))
const unit = id => files.get(`/units/${id}/${id}_lod0.scm`)
const nameAt = (id, slot) => unit(id).names.find(n => n.index === slot)?.name

test('the pinned inventory reproduces with CRLF and LF sources', () => {
  assert.deepEqual(catalog.summary, expected)
  assert.equal(digest(catalog), sha256)
  const crlf = fromTables(source => read(source).replace(/\r?\n/g, '\r\n'))
  assert.equal(digest(crlf), sha256)
  assert.deepEqual([...files.keys()], [...files.keys()].sort())
  assert.equal(files.size, catalog.files.length)
  assert.ok(catalog.retained.every(f => f.provider.endsWith('.nx2') && !files.has(f.vpath)))
  assert.ok(catalog.files.every(f => f.provider.endsWith('.scd') && !f.vpath.startsWith('/maps/')))
})

test('all desktop additions and later reads preserve their own headers', () => {
  const cursors = catalog.files.filter(f => f.vpath.startsWith('/textures/ui/common/game/cursors/'))
  assert.equal(cursors.length, 205)
  assert.ok(cursors.every(f => f.role === 'load' && f.width === 32 && f.height === 32 &&
    f.mip_count === 1 && f.format === 'B8G8R8A8'))
  const move = files.get('/meshes/game/move_lod0.scm')
  assert.equal(move.bone_count, 1)
  assert.deepEqual(move.names, [])
  assert.equal(move.loads.length, 8)
  assert.equal(files.get('/units/uel0101/uel0101_lod1.scm').promotion, 'D07')
  assert.equal(files.get('/units/url0106/url0106_adeath01.sca').promotion, 'T07')
  assert.equal(files.get('/units/ual0001/ual0001_awalk.sca').duration_seconds, '2.7999999523162841796875')
  assert.equal(files.get('/textures/ui/uef/game/tab-l-btn/tab-open_btn_up.dds').promotion,
    'fixtures/D10/textures-promotions.tsv')
})

test('a mesh request can resolve to a different filename', () => {
  const dart = files.get('/projectiles/caananodart01/caananodart01_lod0.scm')
  assert.ok(dart.requests.some(r => r.test === 'T40/p02' && r.mesh === '/projectiles/caananodart04/caananodart04_mesh'))
  assert.ok(!files.has('/projectiles/caananodart04/caananodart04_lod0.scm'))
  assert.equal(files.get('/effects/entities/spheresection01/spheresection01_lod0.scm').bone_count, 1)
})

test('two later requests use T40 paths and two new ones have measured headers', () => {
  const path = id => '/projectiles/'+id+'/'+id+'_lod0.scm'
  const query = (id,test) => files.get(path(id)).requests.find(r=>r.test==='T47/'+test)?.mesh
  assert.equal(query('caamissilenanite01','p01'),'/projectiles/caamissilenanite03/caamissilenanite03_mesh')
  assert.equal(query('caananodart01','p02'),'/projectiles/caananodart03/caananodart03_mesh')
  assert.equal(query('cdfrocketiridium01','p03'),'/projectiles/cdfrocketiridium01/cdfrocketiridium01_mesh')
  assert.equal(query('cifcorsairmissile01','p04'),'/projectiles/cifcorsairmissile01/cifcorsairmissile01_mesh')
  for (const id of ['caamissilenanite01','cifcorsairmissile01']) {
    const file=files.get(path(id))
    assert.equal(file.bone_count,1)
    assert.equal(file.source,'fixtures/T47/models-extra.tsv')
  }
  assert.ok(!files.has(path('caamissilenanite03')))
  assert.ok(!files.has(path('caananodart03')))
})

test('T45 uses a distinct slot four on each of two positive models',()=>{
  assert.equal(nameAt('uel0205',4),'Turret_Recoil_Right')
  assert.equal(nameAt('ueb2304',4),'Turret_Muzzle_Left02')
})

test('T57 counts nine new markers and credits repeated observations once', () => {
  const queries = catalog.files.flatMap(m => m.queries ?? []).filter(q => q.source.startsWith('fixtures/T57/'))
  assert.equal(queries.length, 9)
  assert.ok(queries.every(q => q.source === 'fixtures/T57/a30-model-queries.tsv'))
  assert.equal(nameAt('uea0302', 1), 'Contrail_Right')
  assert.equal(nameAt('uea0304', 9), 'Contrail_Right')
  assert.equal(nameAt('ura0104', 29), 'Front_Left_Leg03_B02')
  assert.equal(nameAt('url0309', 5), 'Buildpoint_Center')
  const prior = unit('ueb2304').queries.filter(q => q.selector === 'Turret_Muzzle_Left03')
  assert.deepEqual(prior.map(q => q.source), ['fixtures/T53/d09-model-queries.tsv'])
})

test('T56 confirms a third right effect after all earlier tips',()=>{
  assert.equal(nameAt('ueb2304',8),'Turret_Muzzle_Right03')
})

test('T53 confirms the third left attachment independently',()=>{
  assert.equal(nameAt('ueb2304',5),'Turret_Muzzle_Left03')
})

test('T50 establishes the second right attachment through a separate operation',()=>{
  assert.equal(nameAt('ueb2304',7),'Turret_Muzzle_Right02')
})

test('A30 adds 14 confirmed targets and A11 contributes only two additional names',()=>{
  for(const [id,index,token] of [
    ['xsa0104',36,'Exhaust'],['url0309',4,'Buildpoint_Left'],['xsl0309',6,'Turret_Muzzle'],
    ['xsa0203',8,'Left_Muzzle02'],['xsa0203',10,'Right_Muzzle02'],['ura0203',4,'Exhaust_Right'],
    ['xsa0204',2,'Contrail_R']
  ]) assert.equal(nameAt(id,index),token)
  const right = unit('url0309').queries.filter(q=>q.selector==='Buildpoint_Right')
  assert.deepEqual(right.map(q=>q.source), ['fixtures/T63/a30-model-queries.tsv'])
  assert.equal(nameAt('url0309',3),'Buildpoint_Right')
})

test('target order, absent names, callbacks and numeric slots remain separate', () => {
  assert.equal(nameAt('uel0001', 26), 'Right_Arm_Muzzle')
  assert.equal(nameAt('uea0104', 44), 'Attachpoint_Med_03')
  assert.ok(unit('url0001').numeric.includes(0))
  assert.ok(unit('xsl0001').misses.includes('Head'))
  assert.equal(unit('xsl0001').targets[0].selectors[0], 'Head')
  const retained = catalog.retained.find(f => f.targets?.some(t => t.unit === 'urb0201'))
  assert.deepEqual(retained.targets.find(t => t.unit === 'urb0201').selectors.slice(2, 4), ['B15', 'B15'])
  assert.ok(catalog.retained.some(f => f.vpath === '/units/ura0002o/ura0002o_lod0.scm'))
  assert.ok(catalog.retained.some(f => f.role === 'stat' && f.queries?.some(q => q.source.includes('T16/'))))
  for (const [id, slot, name] of [
    ['uea0204', 1, 'Contrail_Right'], ['uea0204', 2, 'Contrail_Left'], ['uel0303', 20, 'Barrel_L'],
    ['uel0205', 3, 'Turret_Recoil_Left'], ['xaa0202', 14, 'Contrail_Left'],
    ['ueb2304', 6, 'Turret_Muzzle_Left01'], ['xsb2104', 4, 'Turret_Muzzle01'],
    ['uel0205',9,'Turret_Muzzle_Right'],
    ['xaa0202',15,'Contrail_Right'],
    ['ueb2304',9,'Turret_Muzzle_Right01'],
    ['ues0202',26,'Back_Turret02_Projectile01'],
    ['xsb2104',5,'Turret_Muzzle02'],
    ['dra0202',4,'B02'],
    ['uaa0204',3,'Contrail_R'],
    ['xsa0203',1,'B01'],
    ['drl0204',21,'Turret_Muzzle_02'],
    ['url0202',6,'Turret_Muzzle02'],
    ['xsb3202',0,'XSB3102'],
    ['xss0202',7,'Projectile01'],
    ['xss0202',10,'Left_Turret01_Muzzle02'],
    ['xss0202',12,'Right_Turret01_Muzzle02'],
  ]) assert.equal(nameAt(id, slot), name)
})

test('the second Albatross Cut readings bind only their confirmed slots', () => {
  for (const [id,slot,name] of [
    ['ura0203',5,'Exhaust_Left'],
    ['dra0202',2,'B04'],
    ['drl0204',20,'Turret_Muzzle_03'],
    ['uea0304',8,'Contrail_Left'],
    ['xsa0204',1,'Contrail_L'],
  ]) assert.equal(nameAt(id,slot),name)
})

test('two independent observations bind the same walker slot once', () => {
  const walker = unit('drl0204')
  assert.deepEqual(walker.queries.filter(q => q.selector === 'Turret_Muzzle_02').map(r => r.source), [
    'fixtures/T35/a11-model-queries.tsv', 'fixtures/T35/a14-model-queries.tsv',
  ])
  assert.deepEqual(walker.names.filter(n => n.index === 21), [{name:'Turret_Muzzle_02', index:21}])
})

test('split-prop labels are derived separately from direct names', () => {
  const group = files.get('/env/desert/props/trees/groups/cactus01_group1_lod0.scm')
  assert.equal(group.children[0].label, 'cactus01_s1_1')
  assert.equal(group.children.length, group.bone_count - 1)
  assert.equal(group.names.length, 0)
  const [wreck] = catalog.files.filter(f => f.family === 'bp')
  assert.deepEqual(wreck.authored, ['RECLAIMABLE'])
  assert.deepEqual(wreck.registered, ['RECLAIMABLE', 'OBSTRUCTSBUILDING'])
})

test('catalog validation rejects an unsupported counterpart and a changed header', () => {
  const row = unit('uel0205')
  const mutate = change => ({ ...catalog, files: catalog.files.map(f => f === row ? { ...f, ...change } : f) })
  assert.throws(() => validate(mutate({ names: [...row.names, { index: 0, name: 'Unmeasured' }] })), /differs/)
  assert.throws(() => validate(mutate({ bone_count: row.bone_count + 1 })), /differs/)
})

test('the command reads and checks the canonical byte stream', () => {
  const cli = fileURLToPath(new URL('catalog.mjs', import.meta.url))
  const args = [cli, ...(root ? ['--reference', root] : []), '--check']
  const run = input => spawnSync(process.execPath, args, { input, encoding: 'utf8' })
  const correct = run(canonical(catalog))
  assert.equal(correct.status, 0, correct.stderr)
  assert.equal(JSON.parse(correct.stdout).sha256, sha256)
  const changed = run('{}\n')
  assert.equal(changed.status, 1)
  assert.match(changed.stderr, /input differs/)
})

function rejects(label, path, before, after, expectedError) {
  test(label, () => {
    const original = read(path)
    const changed = original.replace(before, after)
    assert.notEqual(changed, original, 'mutation missed its source row')
    assert.throws(() => fromTables(source => source === path ? changed : read(source)), expectedError)
  })
}

test('T46 A29 covers four new sliders, a static wing and a shared prior',()=>{
  assert.deepEqual([7,8,9].map(n=>nameAt('uas0302',n)),
    ['Turret_Back_Barrel02','Turret_Front_Barrel02','Turret_Middle_Barrel02'])
  assert.equal(nameAt('xsl0303',7),'Turret_Barrel_Recoil')
  assert.equal(nameAt('ura0203',1),'B01')
  assert.equal(nameAt('xsl0309',6),'Turret_Muzzle')
})
rejects('T46 stopped without a recorded cutoff','fixtures/T46/a29-trial.tsv',
  '28000\ttrue\tabsent','28000\tfalse\tpassed',/invalid T46 origin/)
rejects('T46 report invented at cutoff','fixtures/T46/a29-trial.tsv',
  '561\t560\t28000','561\t561\t-',/invalid T46 origin/)
rejects('T46 clipped terminal replay','fixtures/T46/a30-trial.tsv',
  '24483\tfalse\tpassed','24483\ttrue\tabsent',/invalid T46 origin/)
rejects('T46 mismatched reader tail','fixtures/T46/a29-trial.tsv',
  '6\t3\t7396','6\t2\t7396',/invalid T46 origin/)
rejects('T46 wrong recorded control digest','fixtures/T46/a30-controls.tsv',
  '776693a96096','776693a96095',/invalid T46 controls/)
rejects('T46 crossed actor and log','fixtures/T46/a30-requests.tsv',
  '\txsa0203\tcfunc_CreateTrailL','\txsa0104\tcfunc_CreateTrailL',/inconsistent T46 attribution/)
rejects('T46 dropped multiple actual reads','fixtures/T46/a30-reads.tsv',
  'uea0304_lod0.scm\tsim-11\t2','uea0304_lod0.scm\tsim-11\t1',/inconsistent T46 model reads/)
rejects('T46 analyst credited ordinary misses','fixtures/T46/a30-observed.tsv',
  '659\t0\t1184','1843\t0\t0',/inconsistent T46 errors/)
rejects('T46 coverage count for a short recording','fixtures/T46/a30-controls.tsv',
  '61\t2\t1\t2','61\t2\t2\t2',/invalid T46 controls/)
rejects('T48 replaced a measured prior with an unrelated slot','fixtures/T48/a11-prior.tsv',
  'A30\t8\thit','A30\t9\thit',/T48 prior/)
rejects('T48 reader with a crossed recording','fixtures/T48/a11-playback.tsv',
  'ccb32c6d','ccb32c6e',/inconsistent T48 playback/)
rejects('T48 changed model measurement','fixtures/T48/a11-model-queries.tsv',
  'Contrail_R\t2\thit','Contrail_R\t1\thit',/conflicting slot|unsupported validity result/)
rejects('T50 with a substituted donor','fixtures/T50/c09-inputs.tsv',
  '05464c94879adddf289f1d8f2e609f492b4ef8c6b108e2b3db386570c8f019b3','db9d8164fe6b35af3476fad67785e5467517fa64519afdcff2051ef4b7fd2a56',/incompatible T50 input/)
rejects('T50 with an early end','fixtures/T50/c09-playback.tsv',
  '13518\t271\t13515','13518\t271\t13514',/inconsistent playback/)
rejects('T50 with a borrowed index','fixtures/T50/c09-model-queries.tsv',
  'Right02\t7\thit','Right02\t8\thit',/unsupported validity result/)
rejects('T50 changing the failed API','fixtures/T50/c09-requests.tsv',
  'cfunc_CreateAttachedEmitterL','cfunc_UnknownL',/unattributed T50 failure/)
rejects('T50 with the wrong control status','fixtures/T50/c09-controls.tsv',
  'False\t1\tfalse','False\t0\tfalse',/invalid T50 controls/)
rejects('T50 mounting an unread lower detail file','fixtures/T50/c09-mounts.tsv',
  '0\t0\t0','1\t0\t0',/inconsistent T50 mounts/)
rejects('T50 changed the actor read','fixtures/T50/c09-reads.tsv',
  'ueb2304_lod0.scm\tsim-22\t1','ueb2304_lod0.scm\tsim-11\t1',/inconsistent model reads/)
rejects('T53 with a substituted donor','fixtures/T53/d09-inputs.tsv',
  '019ae12b137f6ee5ee38a309c392af83f75181fdf01e348b0898cdc694908800','db9d8164fe6b35af3476fad67785e5467517fa64519afdcff2051ef4b7fd2a56',/incompatible T53 input/)
rejects('T53 with an early end','fixtures/T53/d09-playback.tsv',
  '13310\t267\t13307','13310\t267\t13306',/inconsistent playback/)
rejects('T53 with a borrowed index','fixtures/T53/d09-model-queries.tsv',
  'Left03\t5\thit','Left03\t8\thit',/unsupported validity result/)
rejects('T53 changing the failed API','fixtures/T53/d09-requests.tsv',
  'cfunc_CreateAttachedEmitterL','cfunc_UnknownL',/unattributed T53 failure/)
rejects('T53 with the wrong control status','fixtures/T53/d09-controls.tsv',
  'False\t1\tfalse','False\t0\tfalse',/invalid T53 controls/)
rejects('T53 mounting an unread lower detail file','fixtures/T53/d09-mounts.tsv',
  '0\t0\t0','1\t0\t0',/inconsistent T53 mounts/)
rejects('T53 changed the actor read','fixtures/T53/d09-reads.tsv',
  'ueb2304_lod0.scm\tsim-25\t1','ueb2304_lod0.scm\tsim-11\t1',/inconsistent model reads/)
rejects('D09 claiming a fifth unused report','fixtures/T53/d09-playback.tsv',
  '4\t13350\t13500','5\t13350\t13500',/inconsistent playback/)
rejects('D09 claiming a different input profile','fixtures/T53/d09-inputs.tsv',
  '345dd6cd4af4c2fd','545dd6cd4af4c2fd',/incompatible T53 input/)
rejects('T57 with a substituted slot', 'fixtures/T57/a30-model-queries.tsv',
  'Right_Contrail\t3', 'Right_Contrail\t4', /unreviewed T57 evidence for a30/)
rejects('T57 with a rejected report', 'fixtures/T57/a30-reports.tsv',
  '0\t0\tmatched', '0\t0\tdifferent', /unreviewed T57 evidence for a30/)
rejects('T57 with a missing earlier provider', 'fixtures/T57/a30-prior.tsv',
  'T53/d09-', 'T56/e09-', /unreviewed T57 evidence for a30/)
rejects('T57 with an unsupported second field actor', 'fixtures/T57/a14-actors.tsv',
  'uea0302', 'uea0305', /unreviewed T57 evidence for a14/)
rejects('T57 with a misreported second field caller', 'fixtures/T57/a14-requests.tsv',
  'cfunc_CreateTrailL', 'cfunc_UnknownL', /unreviewed T57 evidence for a14/)
rejects('T56 with a substituted donor','fixtures/T56/e09-inputs.tsv',
  '53682efaedb6f08057b43cd58f333f3b739c350f071c67e2945feecf57b7f4cf','db9d8164fe6b35af3476fad67785e5467517fa64519afdcff2051ef4b7fd2a56',/incompatible T56 input/)
rejects('T56 with a manufactured end','fixtures/T56/e09-playback.tsv',
  '13539\t271\t-\tFalse','13539\t271\t13536\tTrue',/inconsistent playback/)
rejects('T56 with a borrowed index','fixtures/T56/e09-model-queries.tsv',
  'Right03\t8\thit','Right03\t5\thit',/conflicting slot 5/)
rejects('T56 changing the failed API','fixtures/T56/e09-requests.tsv',
  'cfunc_CreateAttachedEmitterL','cfunc_UnknownL',/unattributed T56 failure/)
rejects('T56 with the wrong control status','fixtures/T56/e09-controls.tsv',
  'False\t1\tfalse','False\t0\tfalse',/invalid T56 controls/)
rejects('T56 mounting an unread lower detail file','fixtures/T56/e09-mounts.tsv',
  '0\t0\t0','1\t0\t0',/inconsistent T56 mounts/)
rejects('T56 changed the actor read','fixtures/T56/e09-reads.tsv',
  'ueb2304_lod0.scm\tsim-27\t1','ueb2304_lod0.scm\tsim-11\t1',/inconsistent model reads/)
rejects('E09 claiming a spurious unused report','fixtures/T56/e09-playback.tsv',
  '11550\t0\t-\t-','11550\t1\t13500\t13500',/inconsistent playback/)
rejects('E09 claiming a different input profile','fixtures/T56/e09-inputs.tsv',
  '28ade323beb38810','545dd6cd4af4c2fd',/incompatible T56 input/)
rejects('a missing A09 observer call','fixtures/T45/a09-playback.tsv',
  '0\t1\t1\t99','0\t1\t0\t99',/inconsistent playback/)
rejects('T45 A09 with a different test pair','fixtures/T45/a09-controls.tsv',
  'final1\tsim-19\ttrue','final1\toverlay\ttrue',/inconsistent evidence/)
rejects('T45 B09 with a substituted donor','fixtures/T45/b09-inputs.tsv',
  'db9d8164fe6b35af3476fad67785e5467517fa64519afdcff2051ef4b7fd2a56','090cb2f066af398c86093e66f2b728be82311e8b07d7a9ae1598b13e153cc965',/incompatible T45 input/)
rejects('T45 B09 with a wrong positive index','fixtures/T45/b09-model-queries.tsv',
  'Turret_Muzzle_Left02\t4','Turret_Muzzle_Left02\t5',/unsupported validity result/)
rejects('T45 B09 with an absent donor reading','fixtures/T45/b09-reads.tsv',
  'ueb2304_lod0.scm\tsim-19\t1','ueb2304_lod0.scm\tsim-19\t0',/b09-reads\.tsv.*invalid integer/)
rejects('T45 B09 with a different prior trail','fixtures/T45/b09-requests.tsv',
  'Contrail_R','Contrail_T',/unattributed T45 failure/)
rejects('T45 A09 without its T06 positive','fixtures/T45/a09-controls.tsv',
  'False\ttrue','False\tfalse',/invalid T45 controls/)
rejects('a later alias crossed with an unrelated model','fixtures/T47/readings.tsv',
  'true\t/projectiles/caananodart01/caananodart01_lod0.scm', 'true\t/projectiles/cdfrocketiridium01/cdfrocketiridium01_lod0.scm', /unmatched projectile controls/)
rejects('a later missing model disguised as an existing alias','fixtures/T47/readings.tsv',
  'false\t-\t0','true\t/projectiles/caamissilenanite01/caamissilenanite01_lod0.scm\t1', /unmatched projectile controls/)
rejects('a later trial with a crossed provider','fixtures/T47/readings.tsv',
  'p02\tsim-20', 'p02\tsim-11', /unmatched projectile controls/)
rejects('a header for a model already present in sim-20','fixtures/T47/models-extra.tsv',
  'caamissilenanite01/caamissilenanite01_lod0.scm', 'caananodart01/caananodart01_lod0.scm', /inconsistent evidence|duplicate prior path/)
rejects('a missing A11 reader observation', 'fixtures/T35/a11-validity.tsv',
  'Contrail_R\ttrue', 'Contrail_R\tfalse', /invalid T35 controls/)
rejects('a crossed A11 read', 'fixtures/T35/a11-validity.tsv',
  'uaa0204\t/units/uaa0204', 'dra0202\t/units/uaa0204', /inconsistent evidence/)
rejects('a lost A11 mesh warning', 'fixtures/T35/a11-playback.tsv',
  '5\t160\t270', '5\t159\t270', /inconsistent playback/)
rejects('an A14 control with an omitted model read', 'fixtures/T35/a14-controls.tsv',
  '61\t2\t2', '61\t2\t1', /invalid T35 controls/)
rejects('a T42 reading from an unrelated game', 'fixtures/T42/c11-playback.tsv',
  'a0f7990b','a0f7991b', /inconsistent playback/)
rejects('a T42 reading using the wrong control', 'fixtures/T42/c11-requests.tsv',
  '9\tfinal1','9\tfinal4', /unsupported T42 positive/)
rejects('a T42 positive attributed to an unrelated slot','fixtures/T42/c11-model-queries.tsv',
  'Contrail_Left\t8','Contrail_Left\t9', /unsupported validity result/)
rejects('a T42 reference run with two recorded reports instead of one', 'fixtures/T42/a11-controls.tsv',
  '61\t2\t1\t1','61\t2\t2\t1', /invalid T42 controls/)
rejects('a T42 unmeasured variant of an existing effect', 'fixtures/T42/a11-requests.tsv',
  'Turret_Muzzle02','Turret_Muzzle_02', /unattributed T42 failure/)
rejects('a T42 model missing the active observation', 'fixtures/T42/a11-reads.tsv',
  'observer\t/units/ura0203/ura0203_lod0.scm\tsim-15\t1',
  'observer\t/units/ura0203/ura0203_lod0.scm\tsim-15\t0', /inconsistent model reads|invalid integer/)
rejects('a T42 overlay with an unrelated donor', 'fixtures/T42/b11-inputs.tsv',
  '7394e12f','7395e12f', /wrong replacement set/)
rejects('a T42 measurement credited to an unlayered model', 'fixtures/T42/b11-reads.tsv',
  'observer\t/units/dra0202/dra0202_lod0.scm\tsim-18','observer\t/units/dra0202/dra0202_lod0.scm\tsim-11',
  /inconsistent model reads/)
rejects('a T42 reference slot incorrectly marked absent', 'fixtures/T42/b11-validity.tsv',
  'B04\ttrue','B04\tfalse', /invalid T42 controls/)
rejects('a T41 miss credited as a hit', 'fixtures/T41/controls.tsv',
  'False\tfalse', 'False\ttrue', /invalid T41 controls/)
rejects('a T41 corroboration detached from its control', 'fixtures/T41/a06-requests.tsv',
  'Turret_Muzzle_Right', 'Turret_Muzzle_R', /unattributed T41 failure/)
rejects('a T41 read assigned to the wrong provider', 'fixtures/T41/a10-reads.tsv',
  'observer\t/units/ues0202/ues0202_lod0.scm\tsim-11', 'observer\t/units/ues0202/ues0202_lod0.scm\tsim-16', /inconsistent model reads/)
rejects('a T41 error without any calls', 'fixtures/T41/a09-requests.tsv',
  'error\t1\tfinal1', 'error\t0\tfinal1', /invalid integer/)
rejects('a shortened promotion seat list', 'fixtures/D04/textures-promotions.tsv',
  'stat\tload\t2,3,4', 'stat\tload\t2,4', /inconsistent evidence/)
rejects('a compressed cursor', 'texture-dimensions.tsv',
  'attack-01.dds\tload\t32\t32\t1\tB8G8R8A8', 'attack-01.dds\tload\t32\t32\t1\tDXT5', /cursor layout/)
rejects('an escaped texture path', 'texture-dimensions.tsv',
  '/textures/ui/', '/textures/../', /invalid virtual path/)
rejects('a missing supplement', 'fixtures/D07/move-extra.tsv',
  /\/meshes\/game\/move_lod0\.scm[^\n]*\n?/, '', /expected 1 rows/)
rejects('a retained provider substituted for a measured source', 'fixtures/T23/models-extra.tsv',
  'effects.scd', 'effects.nx2', /unmatched measurement/)
rejects('an imprecise decimal that rounds to the same double', 'animation-timing.tsv',
  '2.7999999523162841796875', '2.79999995231628417968751', /inexact decimal/)
rejects('a negative control reporting a successful projectile lookup', 'fixtures/T40/readings.tsv',
  'false\t-\t0', 'true\t-\t0', /unmatched projectile controls/)
rejects('a projectile with the wrong positive case', 'fixtures/T40/models-extra.tsv',
  '\tp02\t', '\tp01\t', /inconsistent evidence/)
rejects('an out-of-range numeric endpoint', 'fixtures/T01/model-queries.tsv',
  '1..27\tsame', '1..28\tsame', /invalid integer/)
rejects('an inverted numeric run', 'fixtures/T01/model-queries.tsv',
  '1..27\tsame', '27..1\tsame', /invalid strict result/)
rejects('a changed measured count', 'fixtures/T01/model-queries.tsv',
  '\tnone\t-\t28\tcount', '\tnone\t-\t27\tcount', /invalid count result/)
rejects('an illegal negative sentinel', 'fixtures/T02/model-queries.tsv',
  '-1\tsame\tspecial', '-3\tsame\tspecial', /invalid extended result/)
rejects('an invented reverse name', 'fixtures/T01/model-queries.tsv',
  'omitted\t-\t-\tpresent', 'omitted\tInvented\t-\tpresent', /invalid reverse result/)
rejects('two names for one slot', 'fixtures/T01/model-queries.tsv',
  'string\tTorso\t1\thit', 'string\ttorso\t1\thit', /conflicting slot/)
rejects('one name at two indices', 'fixtures/T01/model-queries.tsv',
  'string\tTorso\t1\thit', 'string\tTorso\t0\thit', /contradicts Torso/)
rejects('a measured miss converted to a hit', 'fixtures/T01/model-queries.tsv',
  'Floatation\t-\tmiss', 'Floatation\t0\thit', /contradicts Floatation|conflicting slot/)
rejects('a split-prop target absent from the registry', 'fixtures/T08/children.tsv',
  'cactus01_s1_prop.bp', 'invented_prop.bp', /unregistered prop/)
rejects('a failed candidate request without reference attribution', 'fixtures/T35/a06-requests.tsv',
  'Contrail_Left', 'Contrail_Right', /unsupported T35 positive/)
rejects('a probe disagreeing with the reference slot', 'fixtures/T35/a10-model-queries.tsv',
  'Turret_Muzzle01\t4', 'Turret_Muzzle01\t0', /unsupported validity result|conflicting slot/)
rejects('an unsupported reference control', 'fixtures/T35/a09-controls.tsv',
  'False\ttrue', 'False\tfalse', /invalid T35 controls/)
rejects('a missing positive read', 'fixtures/T35/a06-reads.tsv',
  '\t1\t1\t1', '\t1\t0\t1', /inconsistent model reads/)
