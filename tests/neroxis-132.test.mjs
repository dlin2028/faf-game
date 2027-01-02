import { catalog129, catalog132, check129, check132 } from '../spec/reproduction/syrtis.mjs'
import { syrtis129Pins, syrtis132Pins } from '../tools/neroxis-field.mjs'
import { install132, neroxis132, plan132, verify132 } from '../tools/neroxis-library.mjs'
import { base132 } from '../tools/neroxis-player.mjs'
import { verifyFieldInstallation } from './helpers/seven-fields.mjs'

verifyFieldInstallation({
  fixture:'T744', version:132, catalog:catalog132, check:check132, pins:syrtis132Pins, base:base132,
  player:neroxis132, playerBytes:3559461607, independentBytes:3559214267,
  install:install132, plan:plan132, verify:verify132,
},{
  fixture:'T677', catalog:catalog129, check:check129, pins:syrtis129Pins, playerBytes:3559442007,
},[130,131,132],6)
