import { eightName, fieldName, sixName } from './neroxis.mjs'

export const syrtisPins = Object.freeze({
  player: '05d70e4bd8430ba90148f47c5ec7042648ea5278b085c2fe5e13640e7af8ec84',
  independent: '69181eab65511c35a35ab091d0a0d7448773ad0083cbc18317b8b8603ab52db4',
})

export const syrtis114Pins = Object.freeze({
  player: '770511f5e07204a2df14ad20bfd4d9b490c0e1b7c3b7d1214d9f27287ef6fe3f',
  independent: 'afd5536e0fb91d785558325f51f9e94c66833fcca16c576f6ca20c1a1b953766',
})

export const generatedName = fieldName
export const generatedTerrain = '/maps/' + generatedName + '/' + generatedName + '.scmap'
export const generatedScenario = generatedTerrain.slice(0,-6) + '_scenario.lua'
function descriptor(id,title,slots) {
  const scenarioFile = '/maps/' + id + '/' + id + '_scenario.lua'
  return Object.freeze({id,title,scenarioFile,slots})
}

export const plateau = descriptor(fieldName,'Syrtis Plateau',4)
export const six = descriptor(sixName,'Syrtis Six',6)
export const eight = descriptor(eightName,'Syrtis Eight',8)
export const fields = Object.freeze([plateau,six])
export const threeFields = Object.freeze([...fields,eight])
const byMap = new Map(threeFields.map(field => [field.scenarioFile.replace(/_scenario\.lua$/,'.scmap'),field]))
export const generatedField = map => byMap.get(map)
export const isGenerated = map => byMap.has(map)
