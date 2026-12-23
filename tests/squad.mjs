import assert from 'node:assert/strict';
import {Squads,mobile,destinations} from '../web/squad.js';

const unit=id=>({own:true,id,goal:{x:96,z:70-id},fraction:1,path:[],hp:140});
const roster=Array.from({length:17},(_,i)=>unit(i));
const squads=new Squads();
squads.select([{...unit(1),structure:true}]);
squads.toggle(roster[0]);
squads.toggle(roster[1]);
squads.save(2);
for(const variant of [{own:false},{fraction:.5},{structure:true},{hp:0}]) {
  const actor={...unit(4),...variant};
  assert.ok(!mobile(actor));
  squads.toggle(actor);
}
squads.toggle(roster[1]);
assert.deepEqual([...squads.active],[roster[0]]);
assert.ok(squads.recall(2));
assert.deepEqual([...squads.active],roster.slice(0,2));
squads.remove(roster[0]);
squads.select([unit(0)]);
assert.ok(squads.recall(2));
assert.deepEqual([...squads.active],[roster[1]]);
squads.remove(roster[1]);
assert.equal(squads.recall(2),false);
const orders=destinations(roster.slice(0,4),{x:47.5,z:64.5},128,false);
assert.deepEqual(orders.map(({actor,x,z})=>[actor.id,x,z]),
  [[3,47.5,61.5],[2,47.5,63.5],[1,47.5,65.5],[0,47.5,67.5]]);
for(const x of [0,128]) for(const z of [0,128]) {
  const points=destinations(roster,{x,z},128,false);
  assert.equal(new Set(points.map(p=>p.x+','+p.z)).size,17);
  assert.ok(points.every(p=>Math.min(p.x,p.z)>=1 && Math.max(p.x,p.z)<=127));
}
roster.forEach((a,i)=>a.path.push({point:{x:47+i,z:35}}));
const turn=destinations(roster.slice(0,3),{x:48,z:70},128,true);
assert.deepEqual(turn.map(({x,z})=>[x,z]),[[46,70],[48,70],[50,70]]);
console.log('PASS selection, control groups, ID reuse, formation edges and queued turn');
