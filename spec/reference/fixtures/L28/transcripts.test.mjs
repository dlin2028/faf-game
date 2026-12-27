import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../T33/revision.mjs'
import {callback} from './interfaces.mjs'
import {readProjection} from './wire.mjs'

const rows=read(import.meta.url,'../L27/events')
const roles=['host','guest']
const ports={host:43101,guest:43202}
const names={host:'North',guest:'South'}
const ids={host:101,guest:202}

function integer(n){
  assert.ok(Number.isSafeInteger(n))
  const b=Buffer.alloc(4)
  b.writeInt32LE(n)
  return b
}
function string(s){
  assert.equal(typeof s,'string')
  const b=Buffer.from(s)
  return Buffer.concat([integer(b.length),b])
}
function serialize([name,types,args]){
  assert.equal(types.length,args.length)
  const fields=args.flatMap((v,i)=>{
    assert.ok(['I','T'].includes(types[i]))
    return types[i]==='I'?[Buffer.of(0),integer(v)]:[Buffer.of(1),string(v)]
  })
  return Buffer.concat([string(name),integer(args.length),...fields])
}

function projection(x64,events){
  assert.ok(roles.includes(x64))
  const trial=events.filter(e=>e.x64===x64)
  assert.deepEqual(trial.map(e=>+e.seq),Array.from({length:30},(_,i)=>i))
  const links=[]
  for(const role of roles){
    const peer=role==='host'?'guest':'host'
    const messages=trial.filter(r=>r.role===role && r.direction!=='observed')
    const sent=[],received=[]
    const order=[]
    for(const row of messages){
      const {command,direction}=row
      const args=JSON.parse(row.args),types=row.types==='-'?'':row.types
      assert.ok(direction==='toGame'||direction==='fromGame')
      order.push(command)
      if(command==='JsonStats'){
        assert.equal(direction,'fromGame')
        assert.equal(types,'T')
        assert.deepEqual(args,[x64==='host'?'<2388 bytes>':'<2390 bytes>'])
        continue
      }
      if(command==='CreateLobby'){
        assert.equal(args[1],'<local UDP>')
        args[1]=ports[role]
      } else if(command==='ConnectToPeer'||command==='JoinGame'){
        assert.equal(args[0],'<peer endpoint>')
        args[0]='127.0.0.1:'+ports[peer]
      }
      if(direction==='toGame')callback(command,types,args)
      const list=direction==='toGame'?sent:received
      list.push([command,types,args])
    }
    const host=role==='host'
    assert.deepEqual(order,['GameState','CreateLobby','GameState',
      ...(host?['HostGame','ConnectToPeer']:['JoinGame']),'EstablishedPeer',
      'GameState','GameResult','GameResult','JsonStats','GameEnded'])
    assert.deepEqual(sent,[
      ['CreateLobby','IITII',[1,ports[role],names[role],ids[role],1]],
      ...(host?[['HostGame','T',['scmp_012']]]:[]),
      [host?'ConnectToPeer':'JoinGame','TTI',['127.0.0.1:'+ports[peer],names[peer],ids[peer]]],
    ])
    const loser=x64==='host'?1:2
    assert.deepEqual(received,[
      ['GameState','T',['Idle']],['GameState','T',['Lobby']],
      ['EstablishedPeer','T',[String(ids[peer])]],['GameState','T',['Launching']],
      ['GameResult','IT',[loser,'defeat -10']],['GameResult','IT',[3-loser,'victory 10']],
      ['GameEnded','',[]],
    ])
    links.push(sent,received)
  }
  return links
}

for(const role of roles){
  test('L27 automatic controller with x64 '+role+' preserves all four typed streams',()=>{
    const streams=projection(role,rows)
    assert.equal(streams.flat().length,19)
    for(const stream of streams){
      const bytes=Buffer.concat(stream.map(serialize))
      for(let n=0;n<=bytes.length;n++)
        assert.deepEqual(readProjection([bytes.subarray(0,n),bytes.subarray(n)]),stream)
      assert.deepEqual(readProjection(Array.from(bytes,b=>Buffer.of(b))),stream)
    }
  })
}

for(const [name,command,mutate] of [
  ['attributing automatic start to custom readiness','CreateLobby',r=>r.args=r.args.replace('[1,','[0,')],
  ['substituting a peer','EstablishedPeer',r=>r.args='["999"]'],
  ['treating an integer as text','JoinGame',r=>r.types='TTT'],
  ['introducing an unscreened endpoint','ConnectToPeer',r=>r.args=r.args.replace('<peer endpoint>','127.0.0.1:2')],
  ['suppressing the other side of the result','GameResult',r=>r.direction='observed'],
  ['exposing a statistics body','JsonStats',r=>r.args='["{}"]'],
  ['reporting a launch as a finish','GameEnded',r=>r.command='GameState'],
]){
  test('reject '+name,()=>{
    for(const role of roles){
      const copy=structuredClone(rows)
      mutate(copy.find(r=>r.x64===role && r.command===command))
      assert.throws(()=>projection(role,copy),assert.AssertionError)
    }
  })
}
