import { eightName, fieldName, sixName, tenName, twelveName, fourteenName, sixteenName } from './neroxis.mjs'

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

export const syrtis118Pins = Object.freeze({
  player: 'c7b765341afce885d6e55a3e6003cb7813ebe8d31894d883402c14254c1ee2b1',
  independent: 'ec32011295a557afad488ed56ad129f01c36b99212d58fe2d18c95b9b9f99c6a',
})

export const syrtis120Pins = Object.freeze({
  player: '58dab0291f705e9c8b81f2a82c99b29b8e427d8fb84558c6375f26f7415c1803',
  independent: 'f1e50e9ae3606af83435640f207cd6e31e1b037ad706467e0342a727f1a5fa09',
})

export const syrtis124Pins = Object.freeze({
  player: 'ee0a1f082a6efe31ad91d0a84afcebc2f6fcf0737af3bef804ffa4e817a7f0c9',
  independent: '195ec8a84ea02eff83cce16ccff8001fb1c1c91b97969272a335649f7bfcdcf3',
})

export const syrtis129Pins = Object.freeze({
  player: 'dea3699f02c0fe32a3ae5865dece5ef7ed09f8f62c8ce94719e00c7e9f9b4e55',
  independent: 'c156c75981d081817db8c9e2fd20c41c3b5795a7f913e3e5ff10369cf711acdd',
})

export const syrtis132Pins = Object.freeze({
  player: '7810cb32a7dde2da0b567c0cfa346c4de1291681b6e25d87b255b612871004f2',
  independent: '7dc6290424615d2f939d0839a8c56575e32d85a7f36063d0cdfa0b748c6395ed',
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

export const ten = descriptor(tenName,'Syrtis Ten',10)
export const twelve = descriptor(twelveName,'Syrtis Twelve',12)
export const fourteen = descriptor(fourteenName,'Syrtis Fourteen',14)
export const sixteen = descriptor(sixteenName,'Syrtis Sixteen',16)
export const sevenFields = Object.freeze([...threeFields,ten,twelve,fourteen,sixteen])

const providers = [
  { revision:'reproduction-sim-108-syrtis', pins:syrtisPins, fields:Object.freeze([plateau]), generated:6418, bytes:2729275552 },
  { revision:'reproduction-sim-114-syrtis', pins:syrtis114Pins, fields:threeFields, generated:6433, bytes:2739612706 },
  { revision:'reproduction-sim-116-syrtis', pins:syrtis116Pins, fields:threeFields, generated:6433, bytes:2739622058 },
  { revision:'reproduction-sim-118-syrtis', pins:syrtis118Pins, fields:sevenFields, generated:6461, bytes:2758159050 },
  { revision:'reproduction-sim-120-syrtis', pins:syrtis120Pins, fields:sevenFields, generated:6461, bytes:2758446818 },
  { revision:'reproduction-sim-124-syrtis', pins:syrtis124Pins, fields:sevenFields, generated:6461, bytes:2758725662 },
  { revision:'reproduction-sim-129-syrtis', pins:syrtis129Pins, fields:sevenFields, generated:6461, bytes:2759404334 },
  { revision:'reproduction-sim-132-syrtis', pins:syrtis132Pins, fields:sevenFields, generated:6461, bytes:2759423934 },
].map(Object.freeze)

export const syrtisRevision = revision => providers.find(row => row.revision === revision)
export const syrtisProvider = digest =>
  providers.find(({pins}) => digest === pins.player || digest === pins.independent)

const byMap = new Map(sevenFields.map(field => [field.scenarioFile.replace(/_scenario\.lua$/,'.scmap'),field]))
export const generatedField = map => byMap.get(map)
export const isGenerated = map => byMap.has(map)
