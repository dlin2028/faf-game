import { catalog120, catalog124, check120, check124 } from '../spec/reproduction/syrtis.mjs'
import { syrtis120Pins, syrtis124Pins } from '../tools/neroxis-field.mjs'
import { install124, neroxis124, plan124, verify124 } from '../tools/neroxis-library.mjs'
import { base124 } from '../tools/neroxis-player.mjs'
import { verifyFieldInstallation } from './helpers/seven-fields.mjs'

verifyFieldInstallation({
  fixture:'T635', version:124, catalog:catalog124, check:check124, pins:syrtis124Pins, base:base124,
  player:neroxis124, playerBytes:3558763335, independentBytes:3558515995,
  install:install124, plan:plan124, verify:verify124,
},{
  fixture:'T615', catalog:catalog120, check:check120, pins:syrtis120Pins, playerBytes:3558484491,
},[121,122,123,124],29)
