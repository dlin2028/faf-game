import { product } from './frames.mjs'

export const add = (a,b) => a.map((v,i) => v+b[i])
export const sub = (a,b) => a.map((v,i) => v-b[i])
export const mul = (a,s) => a.map(v => v*s)
export const dot = (a,b) => a.reduce((sum,x,i) => sum+x*b[i],0)
export const length = v => Math.hypot(...v)
export const inverse = ([w,x,y,z]) => [w,-x,-y,-z]
export const rotate = (q,v) => product(product(q,[0,...v]),inverse(q)).slice(1)

export function unit(v) {
  const d = length(v)
  if (!(d > 1e-8)) throw Error('Degenerate joint direction')
  return mul(v,1/d)
}

export function swing(from,to) {
  const [x,y,z] = unit(from)
  const [a,b,c] = unit(to)
  return unit([1+x*a+y*b+z*c,y*c-z*b,z*a-x*c,x*b-y*a])
}
