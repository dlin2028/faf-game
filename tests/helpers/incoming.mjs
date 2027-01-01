import assert from 'node:assert/strict'
import {table} from '../../tools/differential/tables.mjs'

const rows=(n,k)=>table(new URL('../../spec/reference/fixtures/T'+n+'/'+k+'.tsv',import.meta.url))

export function readTraces(source){
  function dictionary(name){
    const records=rows(source,name)
    const unique=new Set()
    for(const [i,{key,...entry}]of records.entries()){
      assert.equal(Number(key),i+1)
      unique.add(JSON.stringify(entry))
    }
    assert.equal(records.length,unique.size)
    return index=>{
      const {key,...entry}=records[+index-1]
      assert.equal(key,index)
      return entry
    }
  }

  const frame=dictionary('frames'),body=dictionary('bodies'),point=dictionary('points')
  const target=dictionary('targets'),clock=dictionary('clocks'),beam=dictionary('beams')
  return function traces(n){
    const byCase=new Map()
    for(const {id,tick,event} of rows(n,'events')){
      if(!byCase.has(id))byCase.set(id,[])
      const list=byCase.get(id)
      const [stage,entity,serial,index]=event.split('|')
      if(stage!=='frame'){
        list.push({tick,marker:event})
        continue
      }
      const data=frame(index)
      function emit(op,actor,fields){
        list.push({tick,marker:[op,actor,serial,...fields].join('|')})
      }
      function pose(actor,key,route){
        emit('body',actor,Object.values(body(key)))
        for(const slot of route.split(',')){
          const [k,sample]=slot.split('=')
          emit('point',actor,[k,...Object.values(point(sample))])
        }
      }
      emit('frame',entity,Object.values(clock(data.control)))
      if(data.body!=='-'){
        pose(entity,data.body,data.path)
        emit('absent',entity,data.missing.split(','))
      }
      const source='1048577'
      pose(source,data.mount,data.aim)
      emit('target',source,[2,...Object.values(target(data.gun))])
      emit('target',source,[6,...Object.values(target(data.laser))])
      emit('beam',source,Object.values(beam(data.beam)))
    }
    return byCase
  }
}
