import { requireFact, sha256 } from './files.mjs'
import { validateScenarios } from './runtime.mjs'
import settings from '../spec/reference/fixtures/T01/settings.json' with { type: 'json' }

const choices = new Map(settings.options.map(item=>[item.key,item.values]))
const defaults = Object.fromEntries(settings.options.map(item=>[item.key,item.default]))
const positive = (n,max=2147483647) => Number.isInteger(n) && n >= 1 && n <= max

function fields(value, allowed, name) {
  requireFact(value && Object.getPrototypeOf(value) === Object.prototype, 'Expected object for ' + name)
  for (const key of Object.keys(value)) requireFact(allowed.includes(key), 'Unexpected ' + name + ' field ' + key)
}

function optionsFor(options = {}) {
  fields(options, Object.keys(defaults), 'options')
  for (const [key,value] of Object.entries(options)) {
    requireFact(choices.get(key).includes(value), 'Unknown value for ' + key)
  }
  return {...defaults,...options}
}

function seats(count) {
  return Array.from({length:count},(_,i)=>({
    faction:[1,3,2,4][i%4],
    team:i%2+2,
    personality:i === 0 ? 'rushcheat' : 'easy'
  }))
}

function player(seat,i) {
  fields(seat,['faction','team','personality'],'player')
  const { faction, team, personality } = seat
  requireFact(positive(faction,4) && positive(team,9) && settings.ai.includes(personality),
    'Unknown faction, team or AI in seat ' + (i+1))
  return { army:i+1, name:'Test'+(i+1), faction, team, personality }
}

function slot({army,name,faction,team,personality}) {
  return [army,{
    PlayerName:name, Human:false, Civilian:false, AIPersonality:personality,
    Faction:faction, Team:team, StartSpot:army, Ready:true, PlayerColor:army, ArmyColor:army,
    MEAN:1500, DEV:500, PL:1000, NG:100, DIV:'', Country:'', Clan:'', BadMap:false
  }]
}

function lua(value) {
  if (typeof value !== 'object') return JSON.stringify(value)
  const entries = Object.entries(value).map(([key,item])=>{
    const index = /^\d+$/.test(key) ? key : JSON.stringify(key)
    return '[' + index + ']=' + lua(item)
  })
  return '{' + entries.join(',') + '}'
}

function prepare(item,scenarios,minPlayers = 2) {
  fields(item,['scenario','seed','limit','players','options'],'trial')
  const { scenario='relay_plain', seed=4165, limit=28000 } = item
  const entry = scenarios.find(x=>x.id === scenario)
  requireFact(entry && positive(seed) && positive(limit), 'Invalid scenario, seed or beat limit')
  const { scenarioFile, slots } = entry
  const { players: input = seats(slots) } = item
  requireFact(Array.isArray(input) && input.length >= minPlayers && input.length <= slots, 'Roster outside scenario capacity')
  const players = Array.from(input,player)
  const options = optionsFor(item.options)
  const map = scenarioFile.replace(/_scenario\.lua$/, '.scmap')
  const config = { GameMods:{}, Observers:{}, GameOptions:{...options,ScenarioFile:scenarioFile},
    PlayerOptions:Object.fromEntries(players.map(slot)) }
  const match = Buffer.from('MatchSeed=' + seed + '\nMatchConfig=' + lua(config) + '\n')
  const request = { profile:'standalone-3840', focus:-1, seed, limit, map, scenarioFile,
    options, players, matchSha256:sha256(match) }
  return { request, match }
}

export function matchPlan(plan,scenarios) {
  requireFact(Array.isArray(plan) && plan.length > 0, 'Expected a nonempty JSON array of trials')
  const verified = validateScenarios(scenarios)
  return Array.from(plan,item=>prepare(item,verified))
}

export function soloSandbox({scenario,seed,limit,player},scenarios) {
  return prepare({scenario,seed,limit,players:[player],options:{Victory:'sandbox'}},validateScenarios(scenarios),1)
}
