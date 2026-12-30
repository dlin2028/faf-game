import assert from 'node:assert/strict'
import { rotate } from '../../spec/v2/evaluate.mjs'

const f = Math.fround

// T239 and T464. The first component has a distinct accumulation order.
export function relativeRack(rest,current) {
  const axes = [[1,0,0],[0,1,0],[0,0,1]]
  const base = axes.map(v=>rotate(v,rest))
  const c = axes.map(v=>{
    const active = rotate(v,current)
    return base.map((axis,i)=>{
      const [x,y,z] = axis.map((a,j)=>f(a*active[j]))
      return i===0 ? f(f(x+y)+z) : f(f(y+z)+x)
    })
  })
  const trace = f(f(c[0][0]+c[1][1])+c[2][2])
  assert.ok(trace>0)
  const root = f(Math.sqrt(f(1+trace)))
  const factor = f(.5/root)
  const component = (i,j)=>f(f(c[i][j]-c[j][i])*factor)
  return [f(.5*root),component(1,2),component(2,0),component(0,1)]
}
