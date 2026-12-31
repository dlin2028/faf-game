import { readFileSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'
import { compile } from '../spec/inventory/catalog.mjs'
import { boardingAction, contactMotion, movementAction, productionModel, transferModel, waterlineAction } from './model/contact-actions.mjs'
import { hasImpactFrames, hasExtendedWalk, hasWaterline, meshTables, clipTables, hasCreationBindings, hasWalkingSupports, hasSupportArms, hasHeavyMounts, hasLineMounts, hasCybranLegs, hasPassengerFolds, hasMovingPassengers, hasTransportHooks, hasAirTransports, hasEngineerArm, profile } from '../spec/inventory/edition.mjs'
import { creationSlots } from '../spec/inventory/creation.mjs'
import { attachments, attachEffects, attachMovement, controlFrames, hasCommanderFrames, usesEscorts } from './model/frames.mjs'
import { activates, activationMotion, keepsPanel } from './model/activation.mjs'
import { attachmentMotion, heldOrigin, lightCarrierAction, unfold } from './model/openings.mjs'
import { walkRig } from './model/mounts.mjs'
import line from '../spec/inventory/line-mounts.json' with { type: 'json' }
import { rocketWalk, footfallWalk, controlPoints } from './model/cybran-walk.mjs'
import { engineerAction } from './model/engineer-arm.mjs'
import { bayLayout, lightBay, takeoff } from './model/transport-bay.mjs'
import { transportMotion } from './model/transport-motion.mjs'
import moving from '../spec/inventory/transport-motion.json' with { type: 'json' }
import { passengerFold } from './model/passenger-fold.mjs'
import passengers from '../spec/inventory/passengers.json' with { type: 'json' }
import { lightAction } from './model/light-walk.mjs'
import { commanderWalk } from './model/commander-walk.mjs'
import { assaultWalk, assaultFall } from './model/assault-walk.mjs'
import { walkingControls } from './model/walking-layout.mjs'
import { lineAction } from './model/line-walk.mjs'
import { striderWalk } from './model/strider.mjs'
import { supportSteps } from './model/contact.mjs'
import { walkingSupports } from './model/stride.mjs'
import { deployGunship, scoutDescent, surfaceGun, submarineCannon, launcherAction } from './model/deployment.mjs'
import { landing } from './model/shuttle.mjs'
import { beamControls, beamShip } from './model/beams.mjs'
import { creationBindings } from './model/creation.mjs'
import { rig } from './model/rig.mjs'
import { launchControls } from './model/launch.mjs'
import { surface } from './model/surface.mjs'
import { treeCreation } from './model/tree-creation.mjs'
import { hasChildSockets, hasForestGroups } from '../spec/inventory/edition.mjs'
import { animate, alignFall } from './model/motion.mjs'
import { writeSCM, writeSCA } from './model/format.mjs'

function table(reference, name) {
  const [fields, ...rows] = readFileSync(join(reference, name + '.tsv'), 'utf8').trimEnd().split(/\r?\n/)
  const keys = fields.split('\t')
  return rows.map(row => {
    const values = row.split('\t')
    if (values.length !== keys.length) throw Error('Bad row in ' + name)
    return Object.fromEntries(keys.map((k, i) => [k, values[i]]))
  })
}

function limits(reference, ext, ...tables) {
  const files = new Map()
  for (const file of tables) {
    for (const row of table(reference, file)) {
      const { vpath, version, provider } = row
      const expected = '/' + provider.slice(0,-4) + '/'
      if (version !== '5' || !provider.endsWith('.scd') || !vpath.startsWith(expected) ||
          !vpath.endsWith(ext) || files.has(vpath))
        throw Error('Invalid model inventory entry ' + vpath)
      const n = +(row.bone_count ?? row.frame_count)
      if (!Number.isInteger(n) || n<1 || n>65535) throw Error('Invalid resource count ' + vpath)
      files.set(vpath, row)
    }
  }
  return files
}

function observations(reference, files) {
  const rows = ['T01','T02','T03','T04','T06','T14','T15','T16','T23','T26','T32'].flatMap(id => table(reference, 'fixtures/' + id + '/model-queries'))
  for (const prefix of ['', 'a06-', 'a09-', 'a10-', 'a11-', 'a14-']) {
    rows.push(...table(reference, 'fixtures/T35/' + prefix + 'model-queries'))
  }
  for (const prefix of ['', 'a06-', 'a09-', 'a10-']) {
    rows.push(...table(reference, 'fixtures/T41/' + prefix + 'model-queries'))
  }
  for (const prefix of ['a11-', 'b11-', 'c11-']) {
    rows.push(...table(reference, 'fixtures/T42/' + prefix + 'model-queries'))
  }
  for (const prefix of ['a09-', 'b09-']) {
    rows.push(...table(reference, 'fixtures/T45/' + prefix + 'model-queries'))
  }
  for (const source of ['T46/a30-', 'T46/a29-', 'T48/a11-', 'T50/c09-', 'T53/d09-', 'T56/e09-', 'T57/a30-',
      'T57/a14-', 'T63/a30-', 'T59/a29-', 'T59/a52-', 'T59/a07-', 'T59/a28-', 'T79/a29-']) {
    rows.push(...table(reference,'fixtures/'+source+'model-queries'))
  }
  const result = new Map()
  for (const [path, queries] of Map.groupBy(rows, row => row.model)) {
    const count = files.has(path) ? +files.get(path).bone_count : Infinity
    const names = new Map()
    const missing = new Set()
    const fail = value => { throw Error('Inconsistent selector for ' + path + ' (' + value + ')') }
    for (const { kind, status, selector, index } of queries) {
      if (kind === 'string' && status === 'miss') missing.add(selector)
      if (kind === 'string' && (status === 'hit' || status === 'callback')) {
        const i = +index
        if (!Number.isInteger(i) || i < 0 || i >= count || i >= 65535 || (names.has(i) && names.get(i) !== selector))
          fail(selector)
        names.set(i, selector)
      }
      if (!files.has(path)) continue
      if (status === 'count' && +index !== count) fail(index)
      if (status === 'special') {
        const number = kind === 'number' && index === 'same' && ['-2','-1'].includes(selector)
        const nil = kind === 'nil' && index === '-1'
        if (!number && !nil) fail(selector)
      }
      if (kind === 'number' && status === 'hit') {
        for (const range of selector.split(',')) {
          const [low, high = low] = range.split('..').map(Number)
          if (!Number.isInteger(low) || !Number.isInteger(high) ||
              !(low >= 0 && high >= low && high < count && index === 'same')) fail(range)
        }
      }
    }
    const seen = new Set()
    for (const token of names.values()) {
      if (seen.has(token) || missing.has(token)) fail(token)
      seen.add(token)
    }
    result.set(path, { names, missing, queries })
  }
  const children = table(reference, 'fixtures/T08/children')
  for (const { model, index, spawned_blueprint } of children) {
    if (!result.has(model)) result.set(model, { names: new Map(), missing: new Set(), queries: [] })
    const { names } = result.get(model)
    const i = +index
    if (names.has(i) || !Number.isInteger(i) || !(i>0 && i<+files.get(model)?.bone_count))
      throw Error('Invalid child slot ' + model)
    const stem = spawned_blueprint.split('/').at(-1).replace(/_prop\.bp$/, '')
    names.set(i, stem + '_' + i)
  }
  return result
}

export function* designs(reference, edition = 'sim-32') {
  for (const record of plannedDesigns(reference,edition)) {
    if (record.motion) yield movementAction(waterlineAction(boardingAction(record,edition),edition),edition)
    else yield productionModel(transferModel(attachMovement(attachEffects(record,edition),edition),edition),edition)
  }
}

function* plannedDesigns(reference,edition) {
  if (!isAbsolute(reference)) throw TypeError('An absolute reference directory is required')
  profile(edition)
  const files = limits(reference, '.scm', ...meshTables(edition))
  const clips = limits(reference, '.sca', ...clipTables(edition))
  const bindings = observations(reference, files)
  const data = join(import.meta.dirname,'../spec/v2/data')
  const createTree = hasChildSockets(edition)
    ? treeCreation(table(data,'tree-creation'), table(reference,'fixtures/T08/children'),
                   hasForestGroups(edition) ? table(data,'tree-extensions') : undefined) : undefined
  const actors = new Map(table(reference, 'fixtures/T06/actors').map(r => [r.unit, r]))
  const scale = new Map(table(reference, 'fixtures/T05/scale').map(row =>
    [row.id, { dims: [+row.bound_x, +row.bound_y, +row.bound_z], motion: +row.motion_index }]))
  for (const [id, actor] of actors) {
    const target = actor.model.split('/')[2]
    if (!scale.has(target) && scale.has(id)) scale.set(target, scale.get(id))
  }
  const escorts = usesEscorts(edition)
  const firing = escorts || edition === 'sim-39'
  const families = new Map()
  function family(path, n, main = true) {
    const id = path.split('/').at(-1).split('_lod')[0]
    const articulated = firing && main && (['ura0104','urs0201','xea0306'].includes(id) ||
      (escorts && id === 'uea0107') || !!bayLayout(id,edition))
    const layout = main ? walkRig(id,edition) : undefined
    const key = layout ? 'walker:' + path : articulated ? 'landing:' + path : path
    if (!families.has(key)) {
      const obs = bindings.get(path)
      const count = files.has(path) ? +files.get(path).bone_count :
        Math.max(1, n, ...Array.from(obs?.names.keys() ?? [], i => i + 1))
      const result = rig(path, id, count, scale.get(id), obs, +actors.get(id)?.choices_5 > 2, articulated, layout)
      families.set(key, result)
    }
    return families.get(key)
  }
  function clipModel(path) {
    const id = path.split('/')[2]
    return actors.get(id)?.model ?? '/units/' + id + '/' + id + '_lod0.scm'
  }
  const linked = firing || edition === 'sim-38'
  const replacements = new Map()
  if (hasCreationBindings(edition)) {
    const recordings = Map.groupBy(clips.keys(), clipModel)
    for (const entry of compile(reference, edition).files) {
      const slots = creationSlots(entry)
      const paired = ['sim-35', 'sim-36', 'sim-37'].includes(edition) && entry.vpath === beamShip
      if (!slots.length && !paired) continue
      const design = family(entry.vpath, entry.bone_count)
      const tracks = (recordings.get(entry.vpath) ?? []).flatMap(path => animate(design, path, true))
      const base = launchControls(design,edition)
      replacements.set(entry.vpath, paired ? beamControls(base, entry, tracks, edition) : creationBindings(base, slots, tracks))
    }
  }
  for (const [path, row] of files) {
    const first = path.replace(/_lod[12]/, '_lod0')
    const lod = +path.at(-5)
    const count = +row.bone_count
    const base = family(first, count, lod === 0)
    const design = replacements.get(path) ?? (lod === 0 ? launchControls(base,edition) : base)
    const framed = linked && lod === 0 ? attachments(design, edition) : design
    yield { path, design: createTree && lod === 0 ? createTree(framed) : framed, lod, count }
  }
  for (const [path, row] of clips) {
    const contact = contactMotion(path,+row.frame_count,+row.duration_seconds,edition)
    if (contact) {
      yield { path, frames:+row.frame_count, duration:+row.duration_seconds, motion:contact }
      continue
    }
    const first = clipModel(path)
    const base = family(first, 1)
    if (activates(path,edition)) {
      const frames = +row.frame_count, duration = +row.duration_seconds
      const design = path === '/units/xrl0403/xrl0403_awake.sca'
        ? { id:'xrl0403', path:base.path, bones:controlPoints(base), edition }
        : attachments(base,edition)
      const motion = activationMotion(design,path,frames,duration)
      if (keepsPanel(path)) motion.push(...animate(base,path,true))
      yield { path, frames, duration, motion }
      continue
    }
    if (hasMovingPassengers(edition) && moving[base.id] && /_a(un)?fold\.sca$/.test(path)) {
      const frames = +row.frame_count, duration = +row.duration_seconds
      const motion = transportMotion(attachments(base,edition),path,frames,duration)
      yield { path, frames, duration, motion }
      continue
    }
    if (hasPassengerFolds(edition) && passengers[base.id] && /_afold(01)?\.sca$/.test(path)) {
      const frames = +row.frame_count, duration = +row.duration_seconds
      const motion = passengerFold(attachments(base,edition),path,frames,duration)
      yield { path, frames, duration, motion }
      continue
    }
    const controls = walkingControls(base.id,edition)
    if (controls?.feet && (base.id !== 'url0107' || path.endsWith('_'+controls.walk+'.sca'))) {
      const frames = +row.frame_count, duration = +row.duration_seconds
      const motion = lightAction(attachments(base,edition),path,frames,duration)
      yield { path, frames, duration, motion }
      continue
    }
    const fall = controls?.fall && path.endsWith('_'+controls.fall+'.sca')
    if (fall || (controls && path.endsWith('_'+controls.walk+'.sca'))) {
      const frames = +row.frame_count, duration = +row.duration_seconds
      const create = fall ? assaultFall : hasCommanderFrames(base.id,edition) ? commanderWalk : assaultWalk
      const motion = create(attachments(base,edition),path,frames,duration)
      yield { path, frames, duration, motion }
      continue
    }
    if (hasCybranLegs(edition) && path === '/units/xrl0403/xrl0403_awalk01.sca') {
      const frames = +row.frame_count, duration = +row.duration_seconds
      yield { path, frames, duration, motion:footfallWalk(base,frames,duration,edition,path) }
      continue
    }
    if (hasCybranLegs(edition) && path === '/units/drl0204/drl0204_awalk.sca') {
      const frames = +row.frame_count, duration = +row.duration_seconds
      yield { path, frames, duration, motion:rocketWalk(attachments(base,edition),frames,duration,path) }
      continue
    }
    if (hasLineMounts(edition) && line[base.id] && /_(awalk|awalk01|attack01)\.sca$/.test(path)) {
      const frames = +row.frame_count, duration = +row.duration_seconds
      const deploy = path.endsWith('_attack01.sca')
      yield { path, frames, duration, motion:lineAction(attachments(base,edition),frames,duration,deploy,path) }
      continue
    }
    if (hasHeavyMounts(edition) && path === '/units/xsl0401/xsl0401_awalk.sca') {
      const frames = +row.frame_count, duration = +row.duration_seconds
      yield { path, frames, duration, motion:striderWalk(attachments(base,edition),frames,duration,path) }
      continue
    }
    const commander = hasCommanderFrames(base.id,edition)
    const walking = walkRig(base.id,edition) && /_a(walk01|001|fold01|fold)\.sca$/.test(path)
    const shore = hasWaterline(edition) && path === '/units/urs0201/urs0201_atransform02.sca'
    const design = commander || walking || shore ? attachments(base,edition) : base
    const frames = +row.frame_count, duration = +row.duration_seconds
    const torso = commander || (walking && base.torso) ? controlFrames(base.id,edition).get(base.torso)
      : linked && path === '/units/uel0301/uel0301_awalk01.sca'
        ? controlFrames('uel0301').get(3) : undefined
    const retainedRoot = hasCybranLegs(edition) && path === '/units/xrl0403/xrl0403_adeath.sca' ?
      controlPoints(base)[0] : undefined
    let motion = (linked ? attachmentMotion(path, frames, edition, duration) : undefined)
      ?? animate(design, path, files.has(first), torso, retainedRoot)
    if (escorts && path === '/units/ues0103/ues0103_a001.sca')
      motion = scoutDescent(frames)
    if (path === '/units/xss0304/xss0304_aopen.sca')
      motion = submarineCannon(attachments(launchControls(design), edition), frames)
    if (path === '/units/xel0306/xel0306_aopen.sca' || path === '/units/xel0306/xel0306_aload.sca')
      motion = launcherAction(attachments(launchControls(design), edition), frames, path.endsWith('_aload.sca'))
    if (escorts && path === '/units/xss0203/xss0203_aopen.sca')
      motion = surfaceGun(attachments(launchControls(design), edition), frames)
    if (firing && path === '/units/xea0306/xea0306_aunfold.sca')
      motion = [...motion, ...(escorts ? deployGunship(frames) : unfold(frames))]
    if (hasTransportHooks(edition) && path === '/units/uea0104/uea0104_atakeoff01.sca')
      motion = hasExtendedWalk(edition)
        ? takeoff(attachments(design,edition),frames,duration)
        : [...motion, ...takeoff(attachments(design, edition),frames,+row.duration_seconds)]
    if (hasAirTransports(edition) && path.startsWith('/units/ura0107/ura0107_')) {
      const action = path.split('_').at(-1).slice(0,-4)
      motion = [...motion, ...lightBay(action,frames,+row.duration_seconds)]
    }
    if (firing && path === '/units/uea0107/uea0107_atakeoff01.sca')
      motion = escorts ? landing(attachments(launchControls(design), edition), frames)
        : [heldOrigin('uea0107', frames), ...motion]
    if (hasImpactFrames(edition) && path === '/units/ual0105/ual0105_aopen01.sca')
      motion = [heldOrigin('ual0105', frames, edition), ...motion]
    if (firing && path === '/units/uel0105/uel0105_aopen.sca')
      motion = [heldOrigin('uel0105', frames), ...motion]
    if (firing && path.startsWith('/units/ura0104/ura0104_')) {
      const action = path.split('_').at(-1).slice(0,-4)
      motion = [...motion, ...lightCarrierAction(action, frames, escorts)]
    }
    if (base.id === 'uel0208' && hasEngineerArm(edition))
      motion = engineerAction(attachments(base,edition),path,frames,duration,motion)
    if (hasWalkingSupports(edition)) motion = walkingSupports(path,frames,duration,motion,edition,design)
    if (walking && design.support) motion = supportSteps(design,motion)
    if (hasSupportArms(edition)) motion = alignFall(path,frames,duration,motion,edition,retainedRoot)
    yield { path, frames, duration, motion }
  }
}

export function* models(reference, edition = 'sim-32') {
  for (const {path,design,lod,count,frames,duration,motion} of designs(reference, edition)) {
    if (motion) yield [path,writeSCA(frames,duration,motion)]
    else yield [path,writeSCM(design,surface(design,lod,count),count)]
  }
}
