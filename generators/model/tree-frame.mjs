const f = Math.fround

function basis([w,x,y,z]) {
  const twice = (a,b) => f(2*a*b)
  const diagonal = (a,b) => f(1-f(twice(a,a)+twice(b,b)))
  return [
    diagonal(z,y), f(twice(x,y)-twice(w,z)), f(twice(x,z)+twice(w,y)),
    f(twice(x,y)+twice(w,z)), diagonal(z,x), f(twice(y,z)-twice(w,x)),
    f(twice(x,z)-twice(w,y)), f(twice(y,z)+twice(w,x)), diagonal(y,x)
  ]
}

function decodeBasis(m) {
  const x = m[0], y = m[4], z = m[8]
  const trace = f(f(x+y)+z)
  const axis = trace > 0 ? -1 : x >= y && x >= z ? 0 : y >= z ? 1 : 2
  const i = (axis+1)%3, j = (axis+2)%3
  const d = axis < 0 ? trace : f(f(m[4*axis]-m[4*i])-m[4*j])
  const root = f(Math.sqrt(f(d+1))), factor = f(.5/root)
  const diff = (u,v) => f(f(m[3*u+v]-m[3*v+u])*factor)
  if (axis < 0) return [root/2, diff(2,1), diff(0,2), diff(1,0)]
  const q = [diff(i,j)]
  q[1+axis] = -root/2
  for (const k of [i,j]) q[1+k] = -f(f(m[3*axis+k]+m[3*k+axis])*factor)
  return q
}

function same(a,b) {
  return a.every((x,i) => x === b[i])
}

function registeredBasis(q) {
  const original = basis(q)
  if (same(q,decodeBasis(original))) return original
  for (const axis of q[0] > .5 ? [-1] : [1,2]) {
    const root = 2*(axis < 0 ? q[0] : -q[axis+1])
    if (root < 1) continue
    const factor = f(.5/root)
    const d = f(root*root-1)
    const m = original.slice()
    if (axis < 0) {
      m[8] = f(d-f(m[0]+m[4]))
    } else if (Math.abs(m[4])+Math.abs(m[8]) > .000001) {
      const a = 4*axis, b = 4*((axis+1)%3), c = 4*((axis+2)%3)
      m[c] = f(f(m[a]-m[b])-d)
    } else {
      m[0] = -d
      m[4] = 0
      m[8] = axis === 2 ? 2**-26 : 0
    }
    function pair(a,b,sign,value) {
      const sum = f(value/factor)
      const i = 3*a+b, j = 3*b+a
      if (Math.abs(m[i]) >= Math.abs(m[j])) m[j] = f(sign*(sum-m[i]))
      else m[i] = f(sum-sign*m[j])
    }
    if (axis < 0) {
      pair(2,1,-1,q[1])
      pair(0,2,-1,q[2])
      pair(1,0,-1,q[3])
    } else {
      const i = (axis+1)%3, j = (axis+2)%3
      pair(i,j,-1,q[0])
      pair(axis,i,1,-q[i+1])
      pair(axis,j,1,-q[j+1])
    }
    if (m.every((v,i) => Math.abs(v-original[i]) <= .000002) && same(q,decodeBasis(m))) return m
  }
  throw Error('Tree rotation does not round-trip')
}

function solve(m,[x,y,z]) {
  const [a,b,c,d,e,g,h,i,j] = m
  const det = a*(e*j-i*g)+b*(h*g-j*d)+c*(d*i-e*h)
  const row = (u,v,w) => (u*x+v*y+w*z)/det
  return [
    row(e*j-i*g, c*i-b*j, b*g-e*c),
    row(h*g-j*d, a*j-h*c, c*d-a*g),
    row(d*i-e*h, b*h-a*i, a*e-b*d)
  ]
}

function neighbors(value,count) {
  const word = new Float32Array([value])
  const bits = new Uint32Array(word.buffer)
  const center = bits[0], values = [word[0]]
  for (let i=1; word[0] && i<=count; i++) {
    bits[0] = center+i
    values.push(word[0])
    bits[0] = center-i
    values.push(word[0])
  }
  return values
}

function transformed(row,x,y,z) {
  return [0,3,6].map(i => f(f(f(x*row[i])+f(y*row[i+1]))+f(z*row[i+2])))
}

function displacement(q,local,scale,tilted) {
  const m = basis(q)
  const target = local.map(n => f(n*scale))
  const initial = solve(m,local)
  const count = tilted ? 32 : 5
  const [a,b] = initial
  for (const x of neighbors(a,count)) {
    for (const y of neighbors(b,count)) {
      const height = (local[1]-f(f(x*m[3])+f(y*m[4])))/m[5]
      for (const z of neighbors(height,2)) {
        const point = transformed(m,x,y,z).map(v => f(v*scale))
        if (same(point,target)) return [-x,-y,-z]
      }
    }
  }
  if (tilted) {
    const [xs,ys,zs] = initial.map(v => neighbors(v,3))
    for (const x of xs) for (const y of ys) for (const z of zs) {
      const point = transformed(m,x,y,z).map(v => f(v*scale))
      if (same(point,target)) return [-x,-y,-z]
    }
  }
  throw Error('Tree position does not round-trip')
}

export function registrationFrame(q,local,scale,tilted = false) {
  return [...registeredBasis(q), ...displacement(q,local,scale,tilted)]
}

export function inverseSocket({parent,local,rest,rotation,restRotation:frame}) {
  if (parent !== 0 || !same(local,rest) || !frame.every(n => Number.isFinite(n) && f(n) === n) ||
      !same(rotation,decodeBasis(frame))) throw Error('Invalid tree frame')
  const normal = basis(rotation)
  if (normal.some((n,i) => Math.abs(n-frame[i]) > .000002) ||
      transformed(normal,...frame.slice(9).map(v => -v)).some((v,i) => Math.abs(v-local[i]) > .00002))
    throw Error('Inconsistent tree frame')
  return frame.flatMap((n,i) => i%3 === 2 ? [n,i === 11 ? 1 : 0] : [n])
}
