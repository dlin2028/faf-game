import { rotate } from '../../spec/v2/evaluate.mjs'

const f=Math.fround

// The socket translation uses the rotation before normalization.
export function normalized(q) {
  const squares=q.map(v=>f(v*v)).reduce((a,b)=>f(a+b))
  const scale=f(1/f(Math.sqrt(squares)))
  return q.map(v=>f(v*scale))
}

export function pending(seat,anchor) {
  const [,,,w,i,j,k]=seat
  const [dx,dy,dz,a,b,c,d]=anchor
  const row=(p,q,r,s)=>f(f(f(f(p)+f(q))+f(r))+f(s))
  const q=[row(w*a,i*b,j*c,k*d),row(-j*d,-w*b,i*a,k*c),
    row(-k*b,-w*c,j*a,i*d),row(-i*c,-w*d,k*a,j*b)]
  const at=rotate([-dx,-dy,-dz],q).map((v,n)=>f(v+seat[n]))
  return [...at,...q]
}

export function solve(seat,anchor) {
  const result=pending(seat,anchor)
  return [...result.slice(0,3),...normalized(result.slice(3))]
}
