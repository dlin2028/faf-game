import {parseArgs,runReproductionPlan} from './trial.mjs'

if (import.meta.main) {
  try {
    const result=await runReproductionPlan(parseArgs(process.argv.slice(2)))
    if (!result.passed) process.exitCode=1
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode=1
  }
}
