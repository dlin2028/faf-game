import {parseArgs,runReproductionPlan} from './trial.mjs'

export function reproductionArgs(input) {
  if (input.includes('--edition')) throw Error('The historical reproduction trial is pinned to sim-24')
  return parseArgs(input)
}

if (import.meta.main) {
  try {
    const result=await runReproductionPlan(reproductionArgs(process.argv.slice(2)))
    if (!result.passed) process.exitCode=1
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode=1
  }
}
