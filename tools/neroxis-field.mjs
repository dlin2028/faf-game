import { eightName, fieldName, sixName } from './neroxis.mjs'

export const syrtisPins = Object.freeze({
  player: '05d70e4bd8430ba90148f47c5ec7042648ea5278b085c2fe5e13640e7af8ec84',
  independent: '69181eab65511c35a35ab091d0a0d7448773ad0083cbc18317b8b8603ab52db4',
})

export const syrtis114Pins = Object.freeze({
  player: '770511f5e07204a2df14ad20bfd4d9b490c0e1b7c3b7d1214d9f27287ef6fe3f',
  independent: 'afd5536e0fb91d785558325f51f9e94c66833fcca16c576f6ca20c1a1b953766',
})

export const syrtis116Pins = Object.freeze({
  player: 'df373dd1e400817eae54a69eaa89d15f1edd096fb384b66e5bd9baf517716314',
  independent: '7c264e4e2c4be32578e4005b926e5b4b582734b993f29a1329ad658b60d4cfb7',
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

const providers = [
  { revision:'reproduction-sim-108-syrtis', pins:syrtisPins, fields:Object.freeze([plateau]), generated:6418, bytes:2729275552 },
  { revision:'reproduction-sim-114-syrtis', pins:syrtis114Pins, fields:threeFields, generated:6433, bytes:2739612706 },
  { revision:'reproduction-sim-116-syrtis', pins:syrtis116Pins, fields:threeFields, generated:6433, bytes:2739622058 },
].map(Object.freeze)

export const syrtisRevision = revision => providers.find(row => row.revision === revision)
export const syrtisProvider = digest =>
  providers.find(({pins}) => digest === pins.player || digest === pins.independent)

const byMap = new Map(threeFields.map(field => [field.scenarioFile.replace(/_scenario\.lua$/,'.scmap'),field]))
export const generatedField = map => byMap.get(map)
export const isGenerated = map => byMap.has(map)
