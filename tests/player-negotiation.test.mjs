import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { table } from './helpers/weapon-models.mjs'

const read=name=>table('T512/'+name)
const games=read('games'),seats=read('seats'),reports=read('reports')
const readers=read('readers'),desktop=read('desktop')
const records=(game,rows)=>rows.filter(r=>r.game===game.game)
const values=(rows,key)=>new Set(rows.map(r=>r[key]))
const digest=/^[0-9a-f]{64}$/

test('T512 reverses host and guest on separate installations and closes both seats after the results',()=>{
  assert.deepEqual(games.map(r=>[r.game,r.host,r.guest,r.mode,+r.seed,+r.move,+r.toggle,+r.end]),[
    ['a101','North','South','room',13928160,110,155,311],
    ['a102','South','North','roomreverse',16755277,111,155,315]
  ])
  assert.deepEqual(games.map(r=>[+r.advances,+r.records,+r.commandBytes]),[[316,979,11057],[319,988,11102]])
  assert.equal(seats.length,4)
  for(const key of ['replaySHA256','headerSHA256'])assert.equal(values(seats,key).size,4)
  for(const g of games){
    assert.match(g.commandSHA256,digest)
    assert.match(g.statsSHA256,digest)
    assert.deepEqual([+g.lastStats1,+g.lastStats2],[311,311])
    assert.deepEqual([+g.headerDifferences,+g.reorderedTables],[1250,5])
    const pair=records(g,seats)
    assert.deepEqual(pair.map(r=>[r.role,+r.seat]),[['host',1],['guest',2]])
    for(const s of pair){
      assert.equal(s.install,g[s.role])
      assert.match(s.replaySHA256,digest)
      assert.match(s.headerSHA256,digest)
      assert.equal(+s.bytes,+g.commandBytes+2329)
      const order=['idle','create','lobby','hostOrJoin','connectOrJoin','full','launching','defeat','victory','ended','closed']
      let previous=0
      for(const key of order){
        const same=key==='connectOrJoin'&&s.role==='guest'
        assert(same?+s[key]===previous:+s[key]>previous,key)
        previous=+s[key]
      }
    }
  }
})

test('T512 checks every recorded report against both readers for each writer',()=>{
  assert.equal(reports.length,14)
  assert.equal(readers.length,8)
  for(const g of games){
    const checks=records(g,reports),cross=records(g,readers)
    assert.equal(checks.length,+g.checks)
    assert.equal(checks.length,1+Math.floor(+g.end/50))
    const bytes=checks.map((r,i)=>{
      assert.deepEqual([+r.beat,+r.hostPosition,+r.guestPosition],Array(3).fill(50*i))
      assert.match(r.checksum,/^[a-f0-9]{32}$/)
      return r.beat+' '+r.checksum+'\n'
    }).join('')
    const expected=hash('sha256',bytes)
    assert.equal(cross.length,4)
    for(const key of ['stateSHA256','syncSHA256']){
      assert.equal(values(cross,key).size,1)
      assert.match(cross[0][key],digest)
    }
    for(const role of ['host','guest']){
      const paths=cross.filter(r=>r.writer===role)
      assert.deepEqual(values(paths,'reader'),new Set([g.host,g.guest]))
      for(const r of paths){
        assert.deepEqual([+r.end,+r.states,+r.checks],[+g.end,+g.end+3,checks.length])
        assert.equal(r.checksSHA256,expected)
      }
    }
  }
})

test('T512 compares all desktop files through GameEnded and retains the three shutdown differences',()=>{
  assert.equal(desktop.length,8)
  for(const g of games){
    const rows=records(g,desktop)
    assert.equal(values(rows,'throughEndSHA256').size,1)
    assert.equal(values(rows,'bytes').size,1)
    assert.match(rows[0].throughEndSHA256,digest)
    for(const role of ['host','guest']){
      const seat=rows.filter(r=>r.seat===role)
      assert.deepEqual(seat.map(r=>r.kind),['live','opposite'])
      assert.deepEqual(seat.map(r=>r.writer),[role,role==='host'?'guest':'host'])
      for(const r of seat){
        assert.equal(r.install,g[role])
        assert.deepEqual([+r.end,+r.rows,+r.lastDeletes],[+g.end,+g.end+1,94])
        assert(+r.totalFiles>=+r.rows)
        if(+r.differentAfter)assert(r.kind==='opposite'&&+r.firstAfter>+g.end)
        else assert.equal(r.firstAfter,'-')
      }
    }
  }
  assert.deepEqual(desktop.filter(r=>r.kind==='opposite').map(r=>[r.firstAfter,+r.differentAfter]),
    [['317',2],['-',0],['320',4],['320',4]])
})
