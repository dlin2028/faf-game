import { fieldName } from './neroxis.mjs'

export const syrtisPins = Object.freeze({
  player: '05d70e4bd8430ba90148f47c5ec7042648ea5278b085c2fe5e13640e7af8ec84',
  independent: '69181eab65511c35a35ab091d0a0d7448773ad0083cbc18317b8b8603ab52db4',
})

export const generatedName = fieldName
export const generatedTerrain = '/maps/' + generatedName + '/' + generatedName + '.scmap'
export const generatedScenario = generatedTerrain.slice(0,-6) + '_scenario.lua'
export const isGenerated = map => map === generatedTerrain
