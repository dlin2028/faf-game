import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

export const survey = ['0101','1101','1102','1103','1105','1106','1201','1301','4202','5101'].map(x=>'ueb'+x)
export const modes = ['a','b','ab0','ab2','ba0','ba2']
export const cases = ['survey1','survey2','empty1',...modes.map(m=>m+'-1')]

const fragment = name => readFileSync(new URL(name+'.lua',import.meta.url),'utf8').replaceAll('\r\n','\n').trimEnd()+'\n'

export function scenario(id) {
  assert.ok(cases.includes(id) && id!=='survey1','Use a corrected survey or pair case')
  let input
  if (id==='survey2'||id==='empty1') {
    const kinds=id==='survey2'?survey:[]
    input='local kinds = {' + kinds.map(x=>JSON.stringify(x)).join(',') + '}\n' + fragment('survey')
  } else {
    input='local mode = ' + JSON.stringify(id.split('-')[0]) + '\nlocal only = nil\n' + fragment('pairs')
  }
  return fragment('sample') + input
}

export function sites(id) {
  assert.ok(cases.includes(id))
  if (id==='empty1') return []
  if (id.startsWith('survey')) return survey.map((type,i)=>({
    label:String(i+1),id:type,x:32+40*(i%5),z:40+56*Math.floor(i/5),removed:false,
  }))
  const mode=id.split('-')[0]
  const order=mode.replace(/[02]$/,'')
  const gap=mode.endsWith('2')?2:0
  const ids=[
    ['1201','4202',6],['1301','4202',7],['1201','0101',7],['1201','1105',4],
    ['1301','1105',5],['1103','1106',2],['1201','1201',6],['1101','1103',2],
  ]
  return ids.flatMap(([a,b,span],i)=>[...order].map((slot,index)=>({
    label:(i+1)+slot,id:'ueb'+(slot==='b'?b:a),x:30.5+56*(i%4)+(slot==='b'?span+gap:0),
    z:34.5+56*Math.floor(i/4),removed:index===1,
  })))
}
