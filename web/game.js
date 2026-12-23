import {Squads,mobile,destinations} from './squad.js';
import {combat} from './combat.js';
import * as T from './three.module.js';
import {height, terrain, marshal, dynamo, pump, deposit, foundry, fitter, kite, lance, volley, skipper, sentry, beacon, watchtower, ring, strategicIcon} from './world.js';

const $=id=>document.getElementById(id);
const screen=$('field'), radar=$('radar');
const renderer=new T.WebGLRenderer({canvas:screen,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.09;
const scene=new T.Scene();
scene.background=new T.Color(0x233a40);
scene.fog=new T.FogExp2(0xe9dfc4,.012);
const camera=new T.PerspectiveCamera(45,1,.1,650);
const light=new T.DirectionalLight(0xffedc8,2.7);
light.position.set(-23,36,16);
light.castShadow=true;
light.shadow.mapSize.set(2048,2048);
Object.assign(light.shadow.camera,{left:-18,right:18,top:18,bottom:-18,near:1,far:95});
light.shadow.normalBias=.018;
light.shadow.bias=-.00022;
scene.add(light,light.target,new T.HemisphereLight(0xd6edff,0xc5a27d,1.7));
const {deposits,exhibition}=await (await fetch('./state')).json();
const extent=deposits ? 256 : 128;
const ground=terrain(scene,extent);
const markers=(deposits || []).map(([x,z])=>deposit(x,z));
for(const marker of markers) scene.add(marker);
const colors=[0x21ddc3,0xff7143];
const effects=combat(scene,colors);
const actors=new Map(), keys=new Set();
const squads=new Squads(), outlines=[];
const ray=new T.Raycaster(), ndc=new T.Vector2();
const focus=new T.Vector3(24.5,12,64.5);
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
let distance=12, desired=12, me=null, frame, seat=0, selected=null, action=null;
let watching=false;
let lastUpdate=performance.now(), lastBeat=-1, click=null;
const route = new T.Line(new T.BufferGeometry(),new T.LineDashedMaterial({
  color:0xfff4be,dashSize:.26,gapSize:.14,transparent:true,opacity:.94,depthTest:false
}));
route.renderOrder=5;
const reticle=ring(.55,.075,0xffdf7a);
const outline=ring(1.25,.049,0x9dfff1);
const beam=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:0x99ffff}));
const preview=new T.Mesh(new T.BoxGeometry(1.9,.09,1.9),
  new T.MeshBasicMaterial({color:0x98ffde,transparent:true,opacity:.54}));
beam.visible=preview.visible=false;
scene.add(route,reticle,outline,beam,preview);
route.visible=reticle.visible=outline.visible=false;
function resize() {
  renderer.setSize(innerWidth,innerHeight,false);
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
}
resize();
window.addEventListener('resize',resize);
function look() {
  const fraction=clamp((distance-9)/135,0,1);
  const slope=.67+.89*fraction;
  const span=distance*Math.cos(slope);
  focus.x=clamp(focus.x,0,extent);
  focus.z=clamp(focus.z,0,extent);
  focus.y=height(focus.x,focus.z);
  const angle=.35*(1-fraction);
  camera.position.set(focus.x+span*Math.sin(angle),focus.y+distance*Math.sin(slope),focus.z+span*Math.cos(angle));
  camera.lookAt(focus);
  camera.setViewOffset(innerWidth,innerHeight,0,innerHeight*.05*clamp((distance-130)/90,0,1),innerWidth,innerHeight);
  camera.updateMatrixWorld();
  light.target.position.copy(focus);
  light.position.set(focus.x-23,focus.y+36,focus.z+16);
  light.castShadow=distance<48;
  scene.fog.density=.012/(1+distance/25);
}
function pick(x,y) {
  ndc.set(x/innerWidth*2-1,1-y/innerHeight*2);
  ray.setFromCamera(ndc,camera);
  return ray.intersectObject(ground)[0]?.point;
}
function center() {
  if(!me) return;
  focus.copy(me.goal);
  desired=deposits?36:12;
  select(me);
}
const units={
  commander:['Marshal','Commander'], engineer:['Fitter','Engineer'],
  mortar:['Volley','Mobile artillery'], skipper:['Skipper','Light assault bot'], tank:['Lance','Light tank'], scout:['Kite','Radar scout'], pump:['Pump','Mass extractor'], sentry:['Sentry','Point defense'],
  beacon:['Beacon','Radar'], watchtower:['Watchtower','Air defense'],
  factory:['Foundry','Land factory'], generator:['Dynamo','Generator']
};
const travel=['move','engage','patrol'];
const products=['fitter','kite','lance'];
const tankRange=bp=>bp==='uel0201'?18:26;
const construction=['build','foundry','pump'];
const actions=[...travel,'stop',...construction,...products];
function select(actor) {
  squads.select(actor?[actor]:[]);
  selectionChanged();
}
function selectionChanged() {
  selected=squads.active.values().next().value??null;
  $('selection').hidden=!selected;
  if(selected) panel();
  mode(null);
  shortcuts();
}
function shortcuts() {
  const bar=$('groups');
  bar.replaceChildren();
  for(const [slot,group] of [...squads.groups].sort()) {
    const button=document.createElement('button');
    button.textContent=slot+'  ·  '+group.size;
    button.title='Recall group '+slot+' ('+group.size+' units)';
    button.classList.toggle('active',group.size===squads.active.size && [...group].every(a=>squads.active.has(a)));
    button.onclick=()=>recall(slot);
    bar.append(button);
  }
  bar.hidden=!bar.childElementCount;
}
let previousGroup=null, recalledAt=0;
function recall(slot) {
  if(!squads.recall(slot)) return;
  selectionChanged();
  const now=performance.now();
  if(previousGroup===slot && now-recalledAt<450) {
    focus.set(0,0,0);
    for(const a of squads.active) focus.add(a.goal);
    focus.divideScalar(squads.active.size);
  }
  previousGroup=slot;
  recalledAt=now;
}
// The native health cap already includes promotions. Derive rank on
// every selection so reusing an entity ID cannot transfer its history.
const hull={uel0101:29,ual0101:20,uel0201:300,ual0201:140};
function showRank(bp,max) {
  const badge=$('rank');
  const rank=hull[bp]?Math.round(10*(max/hull[bp]-1)):0;
  badge.hidden=rank<1;
  if(!badge.hidden) {
    badge.textContent='★ '+rank;
    badge.title='Veteran rank '+rank+' · +'+(rank*10)+'% maximum HP · +'+rank+' HP/s';
  }
}
function groupPanel() {
  $('rank').hidden=true;
  const group=[...squads.active];
  const hp=group.reduce((total,a)=>total+a.hp,0), max=group.reduce((total,a)=>total+a.max,0);
  const tanks=group.filter(a=>a.kind==='tank').length;
  const armed=group.every(a=>a.kind==='tank' || a.kind==='commander');
  $('unitId').textContent='MOBILE GROUP';
  $('unitName').textContent=group.length+(tanks===group.length?' Lances':' units');
  $('health').textContent=hp.toLocaleString('en-US')+' / '+max.toLocaleString('en-US')+' HP';
  document.querySelector('.hp i').style.width=100*hp/max+'%';
  $('coords').textContent=group.length+' selected';
  for(const id of actions) $(id).hidden=watching || !(travel.includes(id) || id==='stop') || (id==='engage' && !armed);
}
function panel() {
  if(squads.active.size>1) return groupPanel();
  const {kind,bp,hp,max,goal,fraction}=selected;
  const [name,role]=units[kind];
  $('unitId').textContent=role.toUpperCase()+'  /  '+bp.toUpperCase();
  $('unitName').textContent=name;
  showRank(bp,max);
  $('health').textContent=hp.toLocaleString('en-US')+' / '+max.toLocaleString('en-US')+' HP';
  document.querySelector('.hp i').style.width=100*hp/max+'%';
  $('coords').textContent='X '+goal.x.toFixed(1)+'   Z '+goal.z.toFixed(1);
  if(kind==='factory') {
    const cost=bp==='ueb0101'?'12 mass · 80 energy':'8 mass · 40 energy';
    const armor=bp==='ueb0101'?'56 mass · 266 energy':'52 mass · 260 energy';
    $('lance').title='Produce a light tank · '+armor+' (T)';
    $('kite').title='Produce a radar scout · '+cost+' (K)';
  }
  const active=!watching && fraction===1;
  for(const id of actions) {
    $(id).hidden=!active || (id==='pump' && !deposits) || (id==='engage' && kind!=='commander' && kind!=='tank') ||
      ((kind==='scout' || kind==='tank' || kind==='skipper' || kind==='mortar') && construction.includes(id)) ||
      (products.includes(id)?kind!=='factory':selected.structure);
  }
}
function mode(next) {
  if(watching || (next && (!selected || $(next).hidden))) next=null;
  action=next;
  preview.visible=false;
  for(const button of actions) $(button).classList.toggle('active',action===button);
  $('tip').textContent=exhibition?'16 native bots  ·  Tab to cycle units  ·  Space to focus  ·  Scroll to zoom':
    watching?'Watching computer pilots  ·  Space to focus  ·  Scroll to zoom  ·  Drag to pan':
    action==='pump'?'Choose a green deposit  ·  36 mass  /  360 energy  ·  Esc to cancel':
    action==='build'?'Place Dynamo  ·  75 mass  /  750 energy  ·  Esc to cancel':
    action==='foundry'?'Place Foundry  ·  240 mass  /  2,100 energy  ·  Esc to cancel':
    action==='engage'?'Attack-move to a point  ·  Shift to queue  ·  Esc to cancel':
    action==='patrol'?'Choose a point  ·  Shift-click more points to patrol  ·  Esc to cancel':
    action==='move'?'Click a destination  ·  Shift to queue  ·  Esc to cancel':
    squads.active.size>1?'Ctrl + 1–9 to save  ·  Number to recall  ·  Shift-click to toggle':
    selected?.kind==='factory'?'E engineer  ·  K scout  ·  T light tank  ·  Tab to cycle units':
    selected?.kind==='tank'?'Gun range '+tankRange(selected.bp)+'  ·  H selects all tanks  ·  Shift-drag to select':
    selected?.kind==='scout'?'Radar range '+(selected.bp==='uel0101'?45:50)+'  ·  Sight 24  ·  Right-click to move':
    selected?.structure?'Space to focus commander  ·  Tab to cycle units':
    selected && deposits?'Click a green deposit to build a pump  ·  Scroll to zoom':
    selected?'Right-click to move  ·  Shift to queue  ·  Tab to cycle units':'Click a unit to select  ·  Space to focus';
}
$('focus').onclick=center;
for(const name of actions) $(name).onclick=()=>{
  if(products.includes(name) || name==='stop') issue(selected.goal,name);
  else mode(action===name?null:name);
};
function cycle() {
  const local=[...actors.values()].filter(a=>a.own && (!a.structure || a.kind==='factory') && a.fraction===1);
  if(!local.length) return;
  const next=local[(local.indexOf(selected)+1)%local.length];
  select(next);
  focus.copy(next.goal);
}
function notice(label) {
  $('notice').hidden=!label;
  $('notice').textContent=label;
}
let pendingOrder=Promise.resolve();
async function issue(point, command=action || 'move') {
  if(watching || !frame || !me || !selected || !point || $('link').textContent!=='LIVE') return;
  if($(command).hidden) return;
  const shift=keys.has('ShiftLeft') || keys.has('ShiftRight');
  const replace=command==='stop' || (!shift && !products.includes(command));
  if((!shift && command!=='patrol') || command==='stop') mode(null);
  const structure=command==='build' || command==='foundry' || command==='pump';
  const site=grid(point,command);
  if(!site) return notice('Choose a green deposit');
  const orders=travel.includes(command)
    ? destinations(squads.active,point,extent,shift)
    : [...squads.active].map(actor=>({actor,x:structure?site.x:actor.goal.x,z:structure?site.z:actor.goal.z}));
  // Freeze the membership and destinations on click. Keep the whole group
  // ahead of the next waypoint, even when the selection changes immediately.
  pendingOrder=pendingOrder.then(async()=>{
    for(const {actor,x,z} of orders) {
      if(actors.get(actor.id)!==actor) continue;
      const response=await fetch('./'+command,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({unit:actor.id,x,z,replace})}).catch(()=>null);
      if(!response?.ok) {notice('Order rejected');continue;}
      if(replace) actor.path=[];
      if(travel.includes(command)) actor.path.push({point:new T.Vector3(x,height(x,z)+.085,z),command});
    }
  });
  return pendingOrder;
}
screen.oncontextmenu=e=>e.preventDefault();
screen.onpointerdown=e=>{
  if(e.button===2) return issue(pick(e.clientX,e.clientY));
  if(e.button!==0) return;
  screen.setPointerCapture(e.pointerId);
  click={x:e.clientX,y:e.clientY,focus:focus.clone(),dragged:false,box:!action && e.shiftKey};
};
function pan(x,y) {
  const angle=.35*(1-clamp((distance-9)/135,0,1));
  focus.x+=Math.cos(angle)*x+Math.sin(angle)*y;
  focus.z+=Math.cos(angle)*y-Math.sin(angle)*x;
}
function grid(point,order=action) {
  // A one-cell footprint is centered half a cell beyond its origin.
  // Integer center orders round ties to an even origin in the live driver.
  if(order==='pump') {
    let closest=null, radius=clamp(distance*.03,1.7,6);
    for(const marker of markers) {
      const {x,z}=marker.position, d=Math.hypot(point.x-x,point.z-z);
      if(marker.visible && d<radius) {closest={x,z}; radius=d;}
    }
    return closest;
  }
  const margin=order==='foundry'?4:2;
  const cell=v=>clamp(2*Math.round((v-.5)/2),margin,extent-margin);
  return {x:cell(point.x),z:cell(point.z)};
}
screen.onpointermove=e=>{
  if(action==='build' || action==='foundry' || action==='pump') {
    const size=action==='foundry'?4.1:1;
    preview.scale.set(size,1,size);
    const hit=pick(e.clientX,e.clientY);
    const site=hit && grid(hit);
    preview.visible=!!site;
    if(site) {
      const offset=action==='pump'?0:.5;
      const x=site.x+offset,z=site.z+offset;
      preview.position.set(x,height(x,z)+.09,z);
    }
  }
  if(!click) return;
  const dx=click.x-e.clientX, dy=click.y-e.clientY;
  if(Math.hypot(dx,dy)>4) click.dragged=true;
  if(click.dragged && click.box) {
    const box=$('marquee');
    box.hidden=false;
    Object.assign(box.style,{left:Math.min(e.clientX,click.x)+'px',top:Math.min(e.clientY,click.y)+'px',
      width:Math.abs(dx)+'px',height:Math.abs(dy)+'px'});
  } else if(click.dragged) {
    focus.copy(click.focus);
    pan(dx*distance*.82/innerHeight,dy*distance*1.1/innerHeight);
  }
};
screen.onpointerup=e=>{
  if(!click) return;
  const start=click;
  click=null;
  $('marquee').hidden=true;
  if(!me) return;
  if(start.dragged) {
    if(!start.box) return;
    const inside=[...actors.values()].filter(a=>{
      if(!mobile(a)) return false;
      const p=a.mesh.position.clone();
      p.y+=a.kind==='commander' ? .96 : .3;
      p.project(camera);
      const x=(p.x+1)*innerWidth/2,y=(1-p.y)*innerHeight/2;
      return Math.abs(p.z)<=1 && (x-start.x)*(x-e.clientX)<=0 && (y-start.y)*(y-e.clientY)<=0;
    });
    squads.select(inside);
    selectionChanged();
    return;
  }
  const point=pick(e.clientX,e.clientY);
  if(action) return issue(point);
  // Pick the nearest visible owned surface, including the strategic icons.
  const local=[...actors.values()].filter(a=>a.own);
  const hit=ray.intersectObjects(local.map(a=>a.mesh.visible?a.mesh:a.icon),true)[0];
  let picked=null;
  if(hit) {
    let top=hit.object;
    while(top.parent && top.parent!==scene) top=top.parent;
    picked=local.find(a=>a.mesh===top || a.icon===top);
  } else {
    let radius=18;
    for(const a of local) {
      const p=a.mesh.position.clone();
      p.y+=a.structure ? .5 : a.kind==='commander' ? .96 : .3;
      p.project(camera);
      const delta=Math.hypot((p.x+1)*innerWidth/2-e.clientX,(1-p.y)*innerHeight/2-e.clientY);
      if(delta<radius) { radius=delta; picked=a; }
    }
  }
  if(start.box) {
    squads.toggle(picked);
    return selectionChanged();
  }
  if(!picked && point && selected && !$('pump').hidden && deposits && grid(point,'pump'))
    return issue(point,'pump');
  select(picked);
};
function cancelDrag() {click=null;$('marquee').hidden=true;}
screen.onpointercancel=cancelDrag;
screen.addEventListener('wheel',e=>{
  e.preventDefault();
  const hit=pick(e.clientX,e.clientY);
  const full=235*(extent/128)/Math.min(1,camera.aspect);
  const newDistance=clamp(desired*Math.exp(clamp(e.deltaY*.002,-.5,.5)),4.5,full);
  if(newDistance<desired && hit) focus.lerp(hit,1-newDistance/desired);
  if(newDistance>desired) focus.lerp(new T.Vector3(extent/2,12,extent/2),clamp((newDistance-desired)/(full-desired),0,1));
  desired=newDistance;
},{passive:false});
window.onkeydown=e=>{
  if(/^Digit[1-9]$/.test(e.code) && !e.altKey && !e.metaKey) {
    e.preventDefault();
    if(e.repeat) return;
    const slot=e.code.slice(-1);
    if(e.ctrlKey) {
      squads.save(slot);
      shortcuts();
    } else recall(slot);
    return;
  }
  if(e.code==='KeyH' && !e.ctrlKey && !e.metaKey) {
    const tanks=[...actors.values()].filter(a=>mobile(a) && a.kind==='tank');
    if(tanks.length) {squads.select(tanks);selectionChanged();}
  }
  if(e.code==='Space') {e.preventDefault();center();}
  if(e.code==='Tab') {e.preventDefault();cycle();}
  if(e.code==='KeyP' && selected && deposits) mode('pump');
  if(e.code==='KeyF' && selected) mode('foundry');
  if(e.code==='KeyE' && selected && !e.repeat && !$('fitter').hidden) issue(selected.goal,'fitter');
  if(e.code==='KeyK' && selected && !e.repeat && !$('kite').hidden) issue(selected.goal,'kite');
  if(e.code==='KeyT' && selected && !e.repeat && !$('lance').hidden) issue(selected.goal,'lance');
  if(e.code==='KeyB' && selected) mode('build');
  if(e.code==='KeyM' && selected) mode('move');
  if(e.code==='KeyG' && selected) mode('engage');
  if(e.code==='KeyL' && selected) mode('patrol');
  if(e.code==='KeyX' && selected && !e.repeat && !$('stop').hidden) issue(selected.goal,'stop');
  if(e.code==='Escape') action?mode(null):select(null);
  keys.add(e.code);
};
window.onkeyup=e=>keys.delete(e.code);
window.onblur=()=>{keys.clear();cancelDrag();};
radar.oncontextmenu=e=>e.preventDefault();
radar.onpointerdown=e=>{
  const r=radar.getBoundingClientRect();
  const x=(e.clientX-r.left)*extent/r.width,z=(e.clientY-r.top)*extent/r.height;
  if(e.button===2 || action) issue(new T.Vector3(x,0,z)); else focus.set(x,height(x,z),z);
};
function minimap() {
  const ctx=radar.getContext('2d');
  ctx.drawImage(ground.material.map.image,0,0,384,384);
  ctx.fillStyle='rgba(3,19,29,.60)';
  ctx.fillRect(0,0,384,384);
  ctx.strokeStyle='#ffffff19';
  ctx.lineWidth=1;
  for(let n=0;n<384;n+=48) {
    ctx.beginPath();ctx.moveTo(n,0);ctx.lineTo(n,384);ctx.moveTo(0,n);ctx.lineTo(384,n);ctx.stroke();
  }
  const scale=384/extent;
  ctx.fillStyle='#d6ff53';
  for(const m of markers) if(m.visible) ctx.fillRect(m.position.x*scale-3,m.position.z*scale-3,6,6);
  ctx.strokeStyle='#f9ffef';
  ctx.lineWidth=2;
  const w=distance*scale*camera.aspect*.83, h=distance*scale*.9;
  ctx.strokeRect(focus.x*scale-w/2,focus.z*scale-h/2,w,h);
  if(selected?.fraction===1 && ['scout','tank','mortar'].includes(selected.kind)) {
    const ranges=selected.kind==='tank' ? [[20,'#d4fff6'],[tankRange(selected.bp),'#ffad60']]
      : selected.kind==='mortar' ? [[5,'#ffad60'],[18,'#d4fff6'],[30,'#ffad60']]
      : [[24,'#d4fff6'],[selected.bp==='uel0101'?45:50,'#54cde3']];
    for(const [r,color] of ranges) {
      ctx.strokeStyle=color;
      ctx.beginPath();
      ctx.arc(selected.goal.x*scale,selected.goal.z*scale,r*scale,0,2*Math.PI);
      ctx.stroke();
    }
  }
  for(const actor of actors.values()) {
    ctx.fillStyle=actor.kind==='contact'?'#ffd966':actor.own?'#68ffe5':actor.ally?'#69baff':'#ff7359';
    ctx.fillRect(actor.goal.x*scale-5,actor.goal.z*scale-5,10,10);
  }
}
function forget(a) {
  scene.remove(a.mesh,a.icon);
  actors.delete(a.id);
  if(a===me) me=null;
  if(squads.remove(a)) selectionChanged();
  else if(squads.groups.size || !$('groups').hidden) shortcuts();
}
function actor(id,bp,x,y,z,own,fraction=1,ally=false) {
  const kind=!bp?'contact':bp==='uel0101' || bp==='ual0101'?'scout':
    bp==='ual0103'?'mortar':bp==='uel0106' || bp==='ual0106'?'skipper':bp==='uel0201' || bp==='ual0201'?'tank':
    bp?.endsWith('3101')?'beacon':
    bp?.endsWith('2104')?'watchtower':
    bp?.endsWith('1103')?'pump':bp?.endsWith('1101')?'generator':bp?.endsWith('2101')?'sentry':
    bp?.endsWith('0101') || bp?.endsWith('0102')?'factory':
    bp?.endsWith('0105')?'engineer':'commander';
  const structure=kind==='beacon' || kind==='pump' || kind==='factory' || kind==='generator' || kind==='sentry' || kind==='watchtower';
  let a=actors.get(id);
  if(a && bp!==a.bp) {
    forget(a);
    a=null;
  }
  if(!a) {
    if(structure) ground.userData.clearSite(x,z,kind==='factory'?4:2.25);
    const tint=kind==='contact'?0xffd966:ally?0x57aaff:colors[own?seat:1-seat];
    const model={pump,mortar:volley,skipper,sentry,beacon,watchtower,tank:lance,scout:kite,contact:()=>new T.Group(),factory:foundry,engineer:fitter,generator:dynamo,commander:marshal}[kind];
    const mesh=model(tint,bp?.startsWith('ual')), icon=strategicIcon(kind,tint);
    mesh.position.set(x,y,z);
    mesh.rotation.y=structure?0:own && seat===0 ? .86 : -.86;
    scene.add(mesh,icon);
    a={mesh,icon,kind,bp,path:[],own,ally,structure,goal:new T.Vector3(),id,angle:mesh.rotation.y};
    actors.set(id,a);
  }
  a.goal.set(x,y,z);
  a.fraction=fraction;
  a.beat=frame.beat;
  return a;
}
function track(a,hp) {
  a.damage=hp!=null && hp<a.hp ? a.hp-hp : 0;
  a.hp=hp;
}
function update(data) {
  const first=!frame;
  seat=data.seat;
  frame=data.view;
  if(frame.beat===lastBeat) return;
  lastBeat=frame.beat;
  lastUpdate=performance.now();
  notice('');
  $('link').textContent=data.replay?'REPLAY':'LIVE';
  $('time').textContent=[Math.floor(frame.tick/600),Math.floor(frame.tick/10)%60]
      .map(v=>String(v).padStart(2,'0')).join(':');
  if(first) {
    if(deposits) {
      const name=data.delta?'Delta Duel':'Quarry';
      document.querySelector('.ident b').textContent=name.toUpperCase();
      document.title=name+' · faf-game';
      screen.setAttribute('aria-label',name+' battlefield');
      if(data.delta) $('result').querySelector('small').textContent='DELTA DUEL  /  1 VS 1';
      document.querySelector('aside .row span:last-child').textContent='256 × 256';
    }
    if(data.rally || data.march) {
      const name=data.march?'March':'Rally';
      const label=data.front?name+' Front':name;
      document.querySelector('.ident b').textContent=label.toUpperCase();
      document.title=label+' · faf-game';
      screen.setAttribute('aria-label',label+' battlefield');
      const size=data.front?'  /  8 VS 8':data.allies?'  /  2 VS 2':' DUEL';
      $('result').querySelector('small').textContent=label.toUpperCase()+size;
    } else if(data.front) {
      document.querySelector('.ident b').textContent='FRONT';
      document.title='Front · faf-game';
      screen.setAttribute('aria-label','Front battlefield');
    }
    watching=data.automated;
    $('call').textContent=watching?'SPECTATOR':'PILOT 0'+(seat+1)+(data.rival?'  /  VS CPU':'');
    if(data.opponent) $('call').textContent='PILOT 01  /  VS '+data.opponent.toUpperCase()+' AI';
    if(exhibition) {
      $('call').textContent='ARMY '+String(data.army??seat+1).padStart(2,'0')+'  /  '+data.profile.toUpperCase();
      $('switch').hidden=!data.other;
      $('switch').href=data.other;
      $('switch').textContent='View army 0'+(2-seat)+' →';
      if(exhibition==='marchfront') {
        $('rally').hidden=false;
        $('rally').querySelector('small').textContent='8 VS 8  /  MARCH FRONT';
        $('rally').querySelector('b').textContent='First team to lose a commander loses';
      } else if(exhibition==='firstblood') {
        document.querySelector('.ident b').textContent='FIRST BLOOD';
        document.title='First Blood · faf-game';
        screen.setAttribute('aria-label','First Blood battlefield');
        $('rally').hidden=false;
        $('rally').querySelector('small').textContent='8 VS 8  /  FIRST BLOOD';
        $('rally').querySelector('b').textContent='First team to lose a mobile unit loses';
      }
    }
    if(watching) {
      $('move').hidden=$('build').hidden=true;
      mode(null);
    }
  }
  if(first) document.documentElement.style.setProperty('--team',seat?'#ff9168':'#65ffe1');
  if(data.rally) {
    const remaining=Math.ceil(((data.front?200:350)-frame.tick)/10);
    $('rally').hidden=remaining<=0;
    if(remaining>0) $('rally').querySelector('b').textContent='Deploy your forces  ·  '+remaining+'s';
  }
  const eco=frame.eco;
  for (const [i,key] of ['m','e'].entries()) {
    $(key).textContent=Math.floor(eco.stored[i]).toLocaleString('en-US');
    const net=Math.round((eco.income[i]-eco.spent[i])*10);
    $('d'+key).textContent=(net>=0?'+':'')+net;
    $('m'+key).max=eco.max[i];
    $('m'+key).value=eco.stored[i];
  }
  $('work').hidden=true;
  for(const [id,bp,x,y,z,hp,max,fraction] of frame.own) {
    const a=actor(id,bp,x,y,z,true,fraction);
    track(a,hp);
    a.max=max;
    if(a.kind==='commander') me=a;
    if(fraction<1) {
      $('work').hidden=false;
      $('work').querySelector('span').textContent=units[a.kind][0];
      $('work').querySelector('meter').value=fraction;
      $('work').querySelector('b').textContent=Math.round(fraction*100)+'%';
    }
  }
  if(selected) panel();
  let rival=null, friend=0, engineers=0, plants=0, allies=0;
  for(const [id,bp,,,x,y,z,,hp,max,army] of frame.contacts) {
    const ally=army!=null && army%2===seat;
    const a=actor(id,bp,x,y,z,false,1,ally);
    track(a,hp);
    if(ally) {
      if(a.kind==='commander' && hp>0) {
        allies++;
        friend+=hp;
      }
      if(a.kind==='engineer') engineers++;
      if(a.kind==='factory') plants++;
      continue;
    }
    if(a.kind==='commander' && max>0 && (army===1-seat || !rival)) {
      rival=a;
      $('enemy').querySelector('b').textContent=hp.toLocaleString('en-US')+' HP';
      $('enemy').querySelector('i').style.width=100*hp/max+'%';
    }
  }
  $('ally').hidden=!data.allies && !data.delta;
  if(deposits) {
    const active=[...actors.values()].filter(a=>a.kind==='pump' && a.beat===frame.beat);
    for(const m of markers) m.visible=!active.some(a=>a.goal.distanceTo(m.position)<1);
    $('ally').querySelector('small').textContent=data.delta?'DELTA DUEL  /  1 VS 1':'FIRST TO 16 PUMPS  /  8 VS 8';
    $('ally').querySelector('b').textContent=data.delta?'Defeat the rival commander':
      'Our team  '+data.score[seat]+'   ·   Rival  '+data.score[1-seat];
    const count=active.filter(a=>a.own && a.fraction===1).length;
    $('ally').querySelector('span').textContent=count+' active '+(count===1?'pump':'pumps')+' in your base';
  } else if(data.allies) {
    const label=data.front?'FRONT  /  8 VS 8':'ALLY 0'+(seat+3);
    $('ally').querySelector('small').textContent=label+'  /  '+data.allies.toUpperCase();
    $('ally').querySelector('b').textContent=friend?
        (data.front?allies+' allies  ·  ':'')+friend.toLocaleString('en-US')+' HP':'No contact';
    $('ally').querySelector('span').textContent='Factories '+plants+'  ·  Engineers '+engineers;
  }
  // The native view contains health changes but no projectile IDs.
  // Limit inferred trails to a single visible gun in range. For crossfire
  // show the impact without guessing which vehicle fired.
  const visible=[...actors.values()].filter(a=>a.beat===frame.beat && a.hp!=null);
  for(const target of visible) {
    if(!target.damage || !['scout','tank','skipper','mortar','commander'].includes(target.kind)) continue;
    const sources=visible.filter(u=>{
      if(u.hp<=0 || u.fraction<1 || (u.own || u.ally)===(target.own || target.ally)) return false;
      if(u.kind==='mortar') return !target.structure && u.goal.distanceTo(target.goal)>=5 && u.goal.distanceTo(target.goal)<=31;
      const range=u.kind==='sentry'?26:u.kind==='tank'?tankRange(u.bp):u.kind==='commander'?22:u.kind==='scout'?25:u.kind==='skipper'?14:0;
      return range && u.goal.distanceTo(target.goal)<=range+1;
    });
    if(sources.length===1) {
      const [source]=sources;
      effects.hit(source,target,source.own || source.ally ? seat : 1-seat);
      if(source.kind==='commander') {
        const offset=target.goal.clone().sub(source.goal);
        source.angle=Math.atan2(offset.x,offset.z);
      }
    } else {
      effects.impact(target);
      for(const u of sources) {
        if(u.mesh.userData.turret) u.mesh.userData.turret.lookAt(target.mesh.position);
      }
    }
  }
  $('enemy').hidden=!rival;
  for(const [id,a] of actors) if(a.beat!==frame.beat) {
    if(a.own || data.outcome) effects.burst(a.mesh.position.clone(),a.kind==='commander');
    forget(a);
  }
  if(first) center();
}
async function poll() {
  try {
    const data=await (await fetch('./state')).json();
    if(data.desync!=null) {
      $('link').textContent='DESYNC';
      notice('Checksum mismatch at tick '+data.desync+' · Orders disabled');
      return;
    }
    if(data.view) update(data);
    if(data.outcome) {
      const {winner,tick}=data.outcome;
      $('link').textContent='FINAL';
      $('switch').hidden=true;
      $('rally').hidden=true;
      $('result').hidden=false;
      $('result').querySelector('strong').textContent=!winner?'Draw':winner===seat+1?'Victory':'Defeat';
      if(data.allies && !data.rally) $('result').querySelector('small').textContent=deposits?'QUARRY  /  8 VS 8':data.front?'FRONT  /  8 VS 8':'BASIN  /  2 VS 2';
      if(exhibition) {
        $('result').querySelector('strong').textContent=winner?'Team 0'+winner+' wins':'Draw';
        if(!deposits) $('result').querySelector('small').textContent=(exhibition==='marchfront'?'MARCH FRONT':'FIRST BLOOD')+'  /  8 VS 8';
      }
      const detail=exhibition?(deposits?data.score.join(' – ')+' pumps':
        (winner?'Team 0'+(3-winner)+(exhibition==='marchfront'?' lost a commander':' lost a mobile unit'):'Simultaneous losses')):
        data.score?data.score[seat]+' – '+data.score[1-seat]+' pumps':data.allies?(!winner?'Both teams lost a commander':'Team 0'+winner+' wins'):
        (!winner?'Both commanders lost':
        'Pilot 0'+(3-winner)+' lost their commander');
      $('result').querySelector('span').textContent=detail+'  ·  Tick '+tick;
      $('tip').hidden=true;
      $('enemy').hidden=true;
      select(null);
      return;
    }
  } catch { $('link').textContent='OFFLINE';notice('Session disconnected'); }
  setTimeout(poll,60);
}
let previous=performance.now();
function draw(now) {
  const dt=Math.min(.1,(now-previous)*.001);
  previous=now;
  const k=code=>Number(keys.has(code));
  pan((k('KeyD')-k('KeyA'))*dt*distance*.68,(k('KeyS')-k('KeyW'))*dt*distance*.68);
  distance=blend(distance,desired,1-Math.exp(-10*dt));
  look();
  if(frame && now-lastUpdate>1800 && $('link').textContent==='LIVE') $('link').textContent='STALLED';
  beam.visible=false;
  for(const a of actors.values()) {
    const {mesh,goal,icon}=a;
    const next=a.path[0];
    if(next && next.command!=='patrol' && next.point.distanceTo(mesh.position)<1.1) a.path.shift();
    if(a.structure) {
      mesh.scale.y=.12+.88*a.fraction;
      if(mesh.userData.dish && a.fraction>=1) mesh.userData.dish.rotation.y+=dt*1.9;
      if(mesh.userData.piston && a.fraction>=1) mesh.userData.piston.position.y=.16*Math.sin(now*.005+a.goal.x);
      if(mesh.userData.fan && a.fraction>=1) mesh.userData.fan.rotation.y+=dt*3.5;
      if(a.kind==='factory') {
        const {gantry,head}=mesh.userData;
        const working=[...actors.values()].some(u=>!u.structure && u.fraction<1 && u.goal.distanceTo(a.goal)<3);
        const x=working ? .34*Math.sin(now*.005):-1.5;
        gantry.position.x=blend(gantry.position.x,x,1-Math.exp(-6*dt));
        head.position.z=working ? .48*Math.cos(now*.003):0;
      }
      if(me && a.own && a.fraction<1) {
        const builder=[...actors.values()].filter(u=>u.own && (u.kind==='commander' || u.kind==='engineer') && u.fraction===1)
          .sort((b,c)=>b.goal.distanceTo(a.goal)-c.goal.distanceTo(a.goal))[0] || me;
        const source=builder.mesh.localToWorld(builder.kind==='engineer'?new T.Vector3(0,.68,.5):new T.Vector3(-.5,1.05,.38));
        const end=mesh.position.clone().add(new T.Vector3(.4*Math.sin(now*.005),mesh.scale.y,0));
        beam.geometry.setFromPoints([source,end]);
        beam.visible=true;
      }
    } else if(a.kind!=='contact') {
      if(mesh.userData.dish) mesh.userData.dish.rotation.y+=dt*3;
      if(a.kind!=='commander') mesh.scale.setScalar(.15+.85*a.fraction);
      const offset=goal.clone().sub(mesh.position);
      const delta=Math.hypot(offset.x,offset.z);
      if(delta>.055) a.angle=Math.atan2(offset.x,offset.z);
      const rotation=a.angle-mesh.rotation.y;
      mesh.rotation.y+=Math.atan2(Math.sin(rotation),Math.cos(rotation))*(1-Math.exp(-10*dt));
      mesh.position.lerp(goal,1-Math.exp(-13*dt));
      const {legs,body,barrel}=mesh.userData;
      if(barrel) barrel.position.z*=Math.exp(-8*dt);
      mesh.userData.walk+=dt*7;
      const phase=Math.sin(mesh.userData.walk)*Math.min(1,delta*6);
      legs.forEach((leg,i)=>{
        const step=phase*(i?1:-1);
        leg.position.z=.16*step;
        leg.position.y=.105*Math.max(0,step);
      });
      body.position.y=Math.abs(phase)*.035;
    }
    if(a.kind==='contact') mesh.position.copy(goal);
    mesh.visible=a.kind!=='contact' && distance<49;
    icon.visible=!mesh.visible;
    icon.position.copy(mesh.position);
    icon.position.y+=.3;
    const pixels=a.kind==='commander'?25:a.kind==='factory'?18:15;
    icon.scale.setScalar(distance*.83*pixels/innerHeight);
  }
  let index=0;
  for(const actor of squads.active) {
    if(index===outlines.length) {
      const circle=index ? outline.clone() : outline;
      if(index) scene.add(circle);
      outlines.push(circle);
    }
    const circle=outlines[index++];
    circle.visible=true;
    circle.position.copy(actor.mesh.position);
    circle.position.y+=.09;
    circle.scale.setScalar(Math.max(actor.kind==='factory'?3.1:actor.kind==='commander' ? 1 : .6,distance*.016));
  }
  for(;index<outlines.length;index++) outlines[index].visible=false;
  route.visible=reticle.visible=!!selected?.path.length;
  if(route.visible) {
    const points=selected.path.map(item=>item.point);
    reticle.position.copy(points[points.length-1]);
    const loop=points.length>1 && selected.path.every(item=>item.command==='patrol');
    if(loop) points.push(points[0]);
    else points.unshift(outline.position);
    if(route.geometry.attributes.position?.count!==points.length) {
      route.geometry.dispose();
      route.geometry=new T.BufferGeometry();
    }
    route.geometry.setFromPoints(points);
    route.geometry.computeBoundingSphere();
    route.computeLineDistances();
    reticle.scale.setScalar(1+.13*Math.sin(now*.006));
  }
  effects.step(dt);
  for(const m of markers) m.scale.setScalar(Math.max(1,distance*.005));
  minimap();
  renderer.render(scene,camera);
  requestAnimationFrame(draw);
}
function blend(a,b,t) {return a+(b-a)*t;}
poll();
requestAnimationFrame(draw);
