import {resolve} from 'node:path'
import {runAtlasBatch} from './trial.mjs'

if(import.meta.main){
  try {
    const [root,output,batch,...rest]=process.argv.slice(2)
    if(!root||!output||!batch||(rest.length && (rest.length!==2||rest[0]!=='--edition')))
      throw Error('Use node tools/atlas-trial.mjs <installation> <new directory> <batch 1–8, lead1 or lead2> [--edition sim-26|sim-30|sim-31|sim-32|sim-33|sim-34|sim-35|sim-36|sim-37|sim-38|sim-39|sim-40|sim-41|sim-42|sim-43|sim-44|sim-45|sim-46|sim-47|sim-48|sim-49|sim-50|sim-51|sim-52|sim-53|sim-54|sim-55|sim-56|sim-57|sim-58|sim-59|sim-60|sim-61|sim-62|sim-63|sim-64|sim-65|sim-66|sim-67|sim-68|sim-69|sim-70|sim-71|sim-72|sim-73|sim-74|sim-75|sim-76|sim-77|sim-78|sim-79|sim-80|sim-81|sim-82|sim-83|sim-84|sim-85|sim-86|sim-87|sim-88|sim-89|sim-90|sim-91|sim-92|sim-93|sim-94|sim-95|sim-96|sim-97|sim-98|sim-99|sim-100|sim-101|sim-102|sim-103|sim-104|sim-105|sim-106|sim-107|sim-108|sim-109|sim-110|sim-111|sim-112|sim-113|sim-114|sim-115|sim-116|sim-117|sim-118|sim-119|sim-120|sim-121|sim-122|sim-123|sim-124|sim-125|sim-126|sim-127|sim-128|sim-129|sim-130|sim-131|sim-132]')
    const summary=await runAtlasBatch(resolve(root),resolve(output),batch,rest[1])
    if(!summary.passed) process.exitCode=1
  } catch (error) {
    console.error(error.message)
    process.exitCode=1
  }
}
