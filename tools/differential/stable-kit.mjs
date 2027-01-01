import { watch } from 'node:fs'
import { setImmediate } from 'node:timers/promises'

// The file checks at both boundaries remain authoritative. Latch a
// write in between, even if the previous bytes have since been restored.
export async function withStableKit(kit,verify,run) {
  let failure
  const watcher=watch(kit,{recursive:true,persistent:false},(event,name)=>{
    failure ??= new Error('Installation changed during verification: '+event+' '+(name??kit))
  })
  watcher.on('error',error=>{ failure ??= error })
  const stable=()=>{ if(failure)throw failure }
  try {
    const manifest=verify()
    await setImmediate()
    stable()
    const result=await run(manifest,stable)
    stable()
    verify()
    // Give file notifications queued during the synchronous scan a turn.
    await setImmediate()
    await setImmediate()
    stable()
    return result
  } finally {
    watcher.close()
  }
}
