// A selection holds actor objects. A new unit can reuse a dead unit's
// native ID, but it must never inherit its predecessor's control groups.
export const mobile=a=>a?.own && !a.structure && a.fraction===1 && a.hp>0;

export class Squads {
  active=new Set();
  groups=new Map();

  select(actors) {
    this.active=new Set(actors);
  }
  toggle(actor) {
    if(!mobile(actor)) return;
    if(!this.active.delete(actor)) {
      this.select([...this.active].filter(mobile));
      this.active.add(actor);
    }
  }
  save(slot) {
    const members=[...this.active].filter(mobile);
    if(members.length) this.groups.set(slot,new Set(members));
    else this.groups.delete(slot);
  }
  recall(slot) {
    const group=this.groups.get(slot);
    if(group) this.select(group);
    return !!group;
  }
  remove(actor) {
    for(const [slot,group] of this.groups) {
      group.delete(actor);
      if(!group.size) this.groups.delete(slot);
    }
    return this.active.delete(actor);
  }
}

// The native driver accepts one actor per order. Assign destinations in
// lines perpendicular to the main direction of travel. Keep each line
// inside the map, including when the click lands on an edge.
export function destinations(members,target,extent,append) {
  const line=[...members].map(actor=>{
    const previous=append && actor.path.at(-1);
    return {actor,from:previous?.point || actor.goal};
  });
  const count=line.length;
  if(!count) return [];
  const mean=axis=>line.reduce((n,a)=>n+a.from[axis],0)/count;
  const acrossX=Math.abs(target.x-mean('x'))>=Math.abs(target.z-mean('z'));
  const [forward,side]=acrossX?['x','z']:['z','x'];
  const direction=target[forward]>=mean(forward)?1:-1;
  const width=Math.min(8,count);
  const depth=Math.ceil(count/width);
  const center=(axis,n)=>Math.max(n,Math.min(extent-n,target[axis]));
  if(depth>1) line.sort((a,b)=>direction*(b.from[forward]-a.from[forward]) || a.actor.id-b.actor.id);
  const result=[];
  for(let row=0;row<depth;row++) {
    const rank=line.slice(row*width,(row+1)*width);
    rank.sort((a,b)=>a.from[side]-b.from[side] || a.actor.id-b.actor.id);
    for(const [column,{actor}] of rank.entries()) {
      result.push({actor,
        [forward]:center(forward,depth)+direction*(depth-1-2*row),
        [side]:center(side,rank.length)+2*column+1-rank.length});
    }
  }
  return result;
}
