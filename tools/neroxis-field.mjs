import { fieldName } from './neroxis.mjs'

export const generatedName = fieldName
export const generatedTerrain = '/maps/' + generatedName + '/' + generatedName + '.scmap'
export const generatedScenario = generatedTerrain.slice(0,-6) + '_scenario.lua'
export const isGenerated = map => map === generatedTerrain
