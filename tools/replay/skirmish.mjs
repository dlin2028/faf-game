import { fail, scrKeys } from './binary.mjs'
import { editable } from '../../generators/skirmish.mjs'
import settings from '../../spec/reference/fixtures/T01/settings.json' with {type:'json'}

function labelsOf(scenario) {
  const teams = scenario.Configurations?.standard?.teams
  if (!teams || typeof teams !== 'object' || scrKeys(teams).length !== 1 || scrKeys(teams)[0] !== 1) return
  const labels = teams[1]?.armies
  if (!labels || typeof labels !== 'object') return
  const keys = scrKeys(labels)
  if (keys.length < 2 || keys.length > 8 || new Set(Object.values(labels)).size !== keys.length) return
  if (keys.every(n=>Number.isInteger(n) && n>=1 && n<=keys.length && typeof labels[n]==='string' &&
      /^ARMY_[1-8]$/.test(labels[n]) && Number(labels[n].slice(5))<=keys.length)) return labels
}

export function checkSkirmish({ version, scenario, terrain, sources, armies, offsets }, fixes, unsupported) {
  if (version !== settings.revision) unsupported(offsets.version,'unexpected skirmish version')
  if (sources.length !== 1 || sources[0].name !== 'West' || sources[0].timeoutBudget !== -1) {
    unsupported(offsets.sources,'expected one local West source')
  }
  const stem = terrain.slice(0,-6)
  const options = scenario.Options
  if (!/^\/maps\/([a-z][a-z0-9_]*)\.v(?!0000)\d{4}\/\1\.scmap$/.test(terrain) ||
      scenario.script !== stem+'_script.lua' || scenario.save !== stem+'_save.lua' ||
      options.ScenarioFile !== stem+'_scenario.lua') {
    unsupported(offsets.scenario,'inconsistent skirmish paths')
  }
  if (Object.keys(options).length !== settings.options.length+2 || options.ScfaSimFixes !== fixes) {
    unsupported(offsets.scenario,'unexpected skirmish options')
  }
  for (const choice of settings.options) {
    const value = options[choice.key]
    if (!choice.values.includes(value) || (!editable.includes(choice.key) && value !== choice.default)) {
      unsupported(offsets.scenario,'invalid local choice '+choice.key)
    }
  }
  const labels = labelsOf(scenario)
  if (!labels || armies.length < 2 || armies.length > Object.keys(labels).length) {
    unsupported(offsets.armies,'invalid skirmish starts')
    return
  }
  const taken = new Set()
  let prior = 0
  for (const { id, setup, sources:controlled } of armies) {
    const local=id===0, pos=setup.StartSpot
    const { setup:at, authority }=offsets.army[id]
    if (controlled.length!==1 || controlled[0]!==0 || setup.Human!==local || 'OwnerID' in setup) {
      fail('AUTHORITY',authority,'unexpected local controller')
    }
    if (!Number.isInteger(pos) || !Object.hasOwn(labels,pos) || taken.has(pos) || pos<=prior ||
        setup.ArmyName!==labels[pos] || setup.PlayerColor!==pos || setup.ArmyColor!==pos) {
      fail('ARMY',at,'inconsistent skirmish seat')
    }
    if (setup.Ready!==true || setup.Civilian!==false || setup.PlayerName!==(local?'West':'CPU'+pos) ||
        !(setup.Team>=1 && setup.Team<=9 && setup.Faction>=1 && setup.Faction<=4) ||
        !(local?setup.AIPersonality==='':settings.ai.includes(setup.AIPersonality))) {
      fail('ARMY',at,'unexpected skirmish player')
    }
    if (!local) prior=pos
    taken.add(pos)
  }
  const team=armies[0].setup.Team
  if (team!==1 && armies.every(a=>a.setup.Team===team)) fail('ARMY',offsets.armies,'no opposing seat')
}
