import { catalog124, catalog129, check124, check129 } from '../spec/reproduction/syrtis.mjs'
import { syrtis124Pins, syrtis129Pins } from '../tools/neroxis-field.mjs'
import { install129, neroxis129, plan129, verify129 } from '../tools/neroxis-library.mjs'
import { base129 } from '../tools/neroxis-player.mjs'
import { verifyFieldInstallation } from './helpers/seven-fields.mjs'

verifyFieldInstallation({
  fixture:'T677', version:129, catalog:catalog129, check:check129, pins:syrtis129Pins, base:base129,
  player:neroxis129, playerBytes:3559442007, independentBytes:3559194667,
  install:install129, plan:plan129, verify:verify129,
},{
  fixture:'T635', catalog:catalog124, check:check124, pins:syrtis124Pins, playerBytes:3558763335,
},[125,126,127,128,129],17)
