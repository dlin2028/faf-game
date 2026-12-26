import { readFileSync } from 'node:fs'
import { requireFact } from '../tools/files.mjs'
import settings from '../spec/reference/fixtures/T01/settings.json' with {type:'json'}

export const editable = [
  'Share','UnitCap','ShareUnitCap','FogOfWar','Victory','GameSpeed','CivilianAlliance',
  'RevealCivilians','PrebuiltUnits','NoRushOption','Score','ManualUnitShare',
  'FafInstantAssist','TeamLock','TeamShareOverflow','CheatMult','BuildMult','TMLRandom',
  'LandExpansionsAllowed','NavalExpansionsAllowed','OmniCheat'
]

const literal = value => {
  if (typeof value === 'string') requireFact(/^[a-zA-Z0-9_./-]+$/.test(value),'Invalid session token')
  else requireFact(typeof value === 'boolean','Invalid session value')
  return JSON.stringify(value)
}

const list = values => '{'+values.map(literal).join(',')+'}'

function optionRows({revision,ai,options}) {
  requireFact(revision===3840 && ai.length===12 && new Set(ai).size===12 &&
    ai.every(id=>/^[a-z]+$/.test(id)) && !ai.includes('human'),'Invalid opponent list')
  const keys = new Set(options.map(o=>o.key))
  requireFact(options.length===33 && keys.size===33 && editable.every(key=>keys.has(key)),'Invalid options')
  return options.map(({key,index,values,default:value})=>{
    requireFact(/^[a-zA-Z0-9]+$/.test(key) && Number.isInteger(index) && index>=1 &&
      index<=values.length && values.length<=99 && new Set(values).size===values.length &&
      values[index-1]===value && values.every(v=>typeof v===(key==='AllowObservers'?'boolean':'string')),
      'Invalid choices for '+key)
    const fixed = editable.includes(key) ? 'nil' : index
    return '    {'+literal(key)+','+list(values)+','+fixed+'},'
  })
}

function fieldRows(scenarios,fields) {
  requireFact(scenarios.length>0 && scenarios.length<=99 && fields.length===scenarios.length &&
    new Set(scenarios.map(s=>s.id)).size===scenarios.length,'Invalid field directory')
  return scenarios.map(({id,scenarioFile,slots},i)=>{
    const field = fields[i]
    requireFact(field.id===id && /^[a-z][a-z0-9_]*$/.test(id) &&
      new RegExp('^/maps/'+id+'\\.v(?!0000)[0-9]{4}/'+id+'_scenario\\.lua$').test(scenarioFile) &&
      field.starts.length===slots && slots>=2 && slots<=8,'Invalid scenario '+id)
    const starts = field.starts.map(([id])=>id)
    requireFact(new Set(starts).size===slots && starts.every(n=>Number.isInteger(n) && n>=1 && n<=slots),
      'Invalid army list for '+id)
    const terrain = scenarioFile.replace(/_scenario\.lua$/,'.scmap')
    return '    {'+literal(scenarioFile)+','+literal(terrain)+','+list(starts.map(n=>'ARMY_'+n))+'},'
  })
}

export function skirmish(scenarios,fields,catalog=settings) {
  const rows = optionRows(catalog)
  const maps = fieldRows(scenarios,fields)
  const source = [
    'local fields = {',...maps,'}',
    'local personalities = '+list(catalog.ai),
    'local choices = {',...rows,'}',
    readFileSync(new URL('../runtime/session.lua',import.meta.url),'utf8')
  ]
  return {
    catalog: Buffer.from(JSON.stringify({format:1,...catalog,editable},null,2)+'\n'),
    module: Buffer.from(source.join('\n'))
  }
}
