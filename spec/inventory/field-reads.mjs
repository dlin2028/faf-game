import {requireFact,sameSet,uint} from './tables.mjs'

const roles=new Set(['reader','observer','t16-plain'])
const matchKeys='case field seats order match_sha256 replay_sha256 verdict winner built last advances live_states live_checks tail_states tail_checks first_state first_check changed_states changed_checks reports covered missing extra duplicate outOfOrder different wrongSource badTiming'
const earlier='4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7'
const replayKey='case role recording_sha256 manifest_sha256 registry states checks game_end mismatches selector_errors warnings'
const longKey='case role binary_sha256 recording_sha256 manifest_sha256 focus registry states checks game_end ended mismatches state_differences check_differences selector_errors warnings'

function origin(table,file,series,trial){
  if(series==='T46'){
    const [source]=table(file('trial'),'case field players seed focus recording_sha256 match_sha256 manifest_sha256 server_sha256 last_beat stopped verdict advances live_states live_checks reports missing same_beat reader_tail server_warnings server_selector_errors',1)
    const cutoff=trial==='A29'
    requireFact(source.case===trial && source.manifest_sha256===earlier && source.focus==='-1' &&
      source.field===(cutoff?'outer_beacon':'march_of_terns') && source.last_beat===(cutoff?'28000':'24483') &&
      source.stopped===String(cutoff) && source.verdict===(cutoff?'absent':'passed') &&
      source.advances===source.live_states && source.reader_tail===(cutoff?'3':'2') &&
      source.missing===(cutoff?'28000':'-') && +source.reports===Number(source.live_checks)-Number(cutoff) &&
      source.seed==='4165' && source.players==='8' && +source.live_states===Number(source.last_beat)+1 &&
      +source.live_checks===Math.ceil(source.live_states/50),trial+' invalid T46 origin')
    return {manifest:earlier,recording:source.recording_sha256,states:Number(source.live_states)+Number(source.reader_tail),
      end:source.stopped==='true' ? '-' : source.last_beat,provider:'sim-11'}
  }
  const [build]=table('fixtures/T42/matches/builds.tsv','type tag manifest_sha256',3).filter(r=>r.type==='fresh')
  const source=table('fixtures/T42/matches/fresh.tsv',matchKeys,2).find(r=>r.case===trial)
  requireFact(build?.tag==='sim-20' && source,trial+' invalid T48 origin')
  return {manifest:build.manifest_sha256,recording:source.replay_sha256,states:Number(source.live_states)+Number(source.tail_states),
    end:source.last,provider:build.tag}
}

function confirmPrior(table,file,series,trial,requests,targets,established){
  const prior=table(file('prior'),'case unit model selector control source source_case index status')
  const identity=r=>[r.model,r.selector,r.control??r.test].join('/')
  const active=new Set(targets.map(identity))
  const previous=new Set(requests.map(identity).filter(k=>!active.has(k)))
  sameSet([...new Set(prior.map(identity))],previous,trial+' prior')
  for(const r of prior){
    const key=identity(r)
    const old=established.get(key)
    requireFact(r.case===trial && r.status==='hit' && old?.unit===r.unit && old.index===r.index &&
      /^T\d{2}\/(?:[abc]\d\d-)?model-queries\.tsv$/.test(r.source),trial+' incorrect '+series+' prior')
    const rows=table('fixtures/'+r.source,'model api arg rule kind selector index status tests')
    requireFact(rows.some(q=>q.model===r.model && q.selector===r.selector && q.index===r.index &&
      q.tests.split(',').includes(r.control) && q.status==='hit'),trial+' unsupported '+series+' prior')
  }
}

export function fieldReads(table,file,series,trial,requests,targets,established){
  const long=series==='T46'
  const [observed]=table(file('observed'),'case rows errors invalid ordinary_misses'+(long?' unresolved':''),1)
  const errors=requests.reduce((n,r)=>n+uint(r.calls,r.at,1),0)
  requireFact(observed.case===trial && +observed.errors===errors && observed.invalid==='0' &&
    (!long || observed.unresolved==='0'), trial+' inconsistent '+series+' errors')
  if(long)for(const r of requests){
    requireFact((r.log_actor==='-' || r.log_actor===r.unit) && (r.log_api==='-' || r.log_api===r.api),
      trial+' inconsistent T46 attribution')
  }

  const source=origin(table,file,series,trial)
  const stream=table(file('playback'),long ? longKey : replayKey,3)
  sameSet(stream.map(r=>r.role),roles,trial)
  requireFact(stream.every(r=>r.case===trial && r.registry==='5334' && r.mismatches==='0' &&
    r.manifest_sha256===source.manifest && r.recording_sha256===source.recording &&
    r.game_end===source.end && +r.states===source.states && +r.checks===Math.ceil(source.states/50) &&
    +r.selector_errors===errors && (!long || (r.focus==='-1' && r.state_differences==='0' && r.check_differences==='0'))),
    trial+' inconsistent '+series+' playback')
  const byModel=Map.groupBy(table(file('reads'),'role model source reads'),r=>r.model)
  for(const model of new Set(requests.map(r=>r.model))){
    const group=byModel.get(model)??[]
    sameSet(group.map(r=>r.role),roles,trial)
    requireFact(group.every(r=>r.source===source.provider && r.reads===group[0].reads && uint(r.reads,r.at,1)),
      trial+' inconsistent '+series+' model reads')
  }
  confirmPrior(table,file,series,trial,requests,targets,established)
}
