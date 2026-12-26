import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {records} from '../../audit.mjs'

export const read=(url,file)=>records(readFileSync(new URL(file+'.tsv',url),'utf8'),file)

function integer(token) {
  assert.match(token,/^(?:0|[1-9]\d*)$/)
  assert.ok(Number.isSafeInteger(+token))
  return Number(token)
}

export function validateRevision(previous,next,rows) {
  const cases=next.map(r=>r.case)
  assert.equal(new Set(cases).size,cases.length)
  assert.deepEqual(rows.map(r=>[r.case,r.lane]),cases.flatMap(k=>[[k,'state'],[k,'digests']]))
  for (const [i,r] of next.entries()) {
    const [p,...excess]=previous.filter(q=>q.case===r.case)
    assert.ok(p && !excess.length)
    for(const k of ['match_sha256','field','seats','order'])assert.equal(r[k],p[k])
    for (const line of rows.slice(2*i,2*i+2)) {
      const step=line.lane==='state'?1:50
      const a=integer(line.old_live),b=integer(line.new_live),n=Math.min(a,b)
      assert.equal(a,Math.floor(integer(p.last)/step)+1)
      assert.equal(b,Math.floor(integer(r.last)/step)+1)
      assert.deepEqual([line.common,line.lost,line.added].map(integer),[n,a-n,b-n])
      const different=integer(line.different)
      assert.equal(integer(line.equal)+different,n)
      if (different) {
        const first=integer(line.first)
        assert.ok(first%step===0 && first/step<=n-different)
      } else assert.equal(line.first,'-')
      for(const hash of [line.old_sha256,line.new_sha256])assert.match(hash,/^[0-9a-f]{64}$/)
      assert.equal(line.old_sha256===line.new_sha256,different===0 && a===b)
    }
  }
}
