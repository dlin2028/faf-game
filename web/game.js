import {combat} from './combat.js';
import * as T from './three.module.js';
import {height, terrain, marshal, dynamo, ring} from './world.js';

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
const ground=terrain(scene);
const colors=[0x21ddc3,0xff7143];
const effects=combat(scene,colors);
const actors=new Map(), keys=new Set();
const ray=new T.Raycaster(), ndc=new T.Vector2();
const focus=new T.Vector3(24.5,12,64.5);
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
let distance=12, desired=12, me=null, frame, seat=0, selected=true, action=null;
let watching=false;
let lastUpdate=performance.now(), lastBeat=-1, click=null, destination=null;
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
  focus.x=clamp(focus.x,0,128);
  focus.z=clamp(focus.z,0,128);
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
  desired=12;
  select(true);
}
function select(value) {
  selected=value;
  $('selection').hidden=!value;
  mode(null);
}
function mode(next) {
  if(watching) next=null;
  action=next;
  preview.visible=false;
  for(const button of ['move','build']) $(button).classList.toggle('active',action===button);
  $('tip').textContent=watching?'Watching computer pilots  ·  Space to focus  ·  Scroll to zoom  ·  Drag to pan':action==='build'?'Place Dynamo  ·  75 mass  /  750 energy  ·  Esc to cancel':
    action==='move'?'Click a destination  ·  Esc to cancel':
    selected?'Right-click to move  ·  Scroll to zoom  ·  Drag to pan':'Click a unit to select  ·  Space to focus';
}
$('focus').onclick=center;
for(const name of ['move','build']) $(name).onclick=()=>mode(action===name?null:name);
function notice(label) {
  $('notice').hidden=!label;
  $('notice').textContent=label;
}
async function issue(point) {
  if(watching || !frame || !me || !selected || !point || $('link').textContent!=='LIVE') return;
  const command=action || 'move';
  mode(null);
  const site=grid(point);
  const x=command==='build'?site.x:clamp(point.x,1,127);
  const z=command==='build'?site.z:clamp(point.z,1,127);
  const response=await fetch('./'+command,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({unit:me.id,x,z})}).catch(()=>null);
  if(!response?.ok) return notice('Order rejected');
  if(command==='build') {
    destination=null;
    return;
  }
  destination=new T.Vector3(x,height(x,z)+.085,z);
  reticle.position.copy(destination);
}
screen.oncontextmenu=e=>e.preventDefault();
screen.onpointerdown=e=>{
  if(e.button===2) return issue(pick(e.clientX,e.clientY));
  screen.setPointerCapture(e.pointerId);
  click={x:e.clientX,y:e.clientY,focus:focus.clone(),dragged:false};
};
function pan(x,y) {
  const angle=.35*(1-clamp((distance-9)/135,0,1));
  focus.x+=Math.cos(angle)*x+Math.sin(angle)*y;
  focus.z+=Math.cos(angle)*y-Math.sin(angle)*x;
}
function grid(point) {
  // A one-cell footprint is centered half a cell beyond its origin.
  // Integer center orders round ties to an even origin in the live driver.
  const cell=v=>clamp(2*Math.round((v-.5)/2),2,126);
  return {x:cell(point.x),z:cell(point.z)};
}
screen.onpointermove=e=>{
  if(action==='build') {
    const hit=pick(e.clientX,e.clientY);
    preview.visible=!!hit;
    if(hit) {
      const {x,z}=grid(hit);
      preview.position.set(x+.5,height(x+.5,z+.5)+.09,z+.5);
    }
  }
  if(!click) return;
  const dx=click.x-e.clientX, dy=click.y-e.clientY;
  if(Math.hypot(dx,dy)>4) click.dragged=true;
  if(click.dragged) {
    focus.copy(click.focus);
    pan(dx*distance*.82/innerHeight,dy*distance*1.1/innerHeight);
  }
};
screen.onpointerup=e=>{
  if(!click) return;
  const dragged=click.dragged;
  click=null;
  if(dragged || !me) return;
  const point=pick(e.clientX,e.clientY);
  if(action) return issue(point);
  const projected=me.mesh.position.clone();
  projected.y+=.96;
  projected.project(camera);
  const delta=Math.hypot((projected.x+1)*innerWidth/2-e.clientX,(1-projected.y)*innerHeight/2-e.clientY);
  select(delta<Math.max(18,1.5*innerHeight/distance));
};
screen.onpointercancel=()=>click=null;
screen.addEventListener('wheel',e=>{
  e.preventDefault();
  const hit=pick(e.clientX,e.clientY);
  const full=235/Math.min(1,camera.aspect);
  const newDistance=clamp(desired*Math.exp(clamp(e.deltaY*.002,-.5,.5)),4.5,full);
  if(newDistance<desired && hit) focus.lerp(hit,1-newDistance/desired);
  if(newDistance>desired) focus.lerp(new T.Vector3(64,12,64),clamp((newDistance-desired)/(full-desired),0,1));
  desired=newDistance;
},{passive:false});
window.onkeydown=e=>{
  if(e.code==='Space') {e.preventDefault();center();}
  if(e.code==='KeyB' && selected) mode('build');
  if(e.code==='KeyM' && selected) mode('move');
  if(e.code==='Escape') action?mode(null):select(false);
  keys.add(e.code);
};
window.onkeyup=e=>keys.delete(e.code);
window.onblur=()=>keys.clear();
radar.oncontextmenu=e=>e.preventDefault();
radar.onpointerdown=e=>{
  const r=radar.getBoundingClientRect();
  const x=(e.clientX-r.left)*128/r.width,z=(e.clientY-r.top)*128/r.height;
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
  ctx.strokeStyle='#f9ffef';
  ctx.lineWidth=2;
  ctx.strokeRect(focus.x*3-distance*camera.aspect*1.25,focus.z*3-distance*1.35,
                 distance*camera.aspect*2.5,distance*2.7);
  for(const actor of actors.values()) {
    ctx.fillStyle=actor.own?'#68ffe5':'#ff7359';
    ctx.fillRect(actor.goal.x*3-5,actor.goal.z*3-5,10,10);
  }
}
function actor(id,bp,x,y,z,own,fraction=1) {
  const structure=bp?.endsWith('1101');
  let a=actors.get(id);
  if(!a) {
    const tint=colors[own?seat:1-seat];
    const mesh=structure?dynamo(tint):marshal(tint), icon=ring(1,.42,tint);
    mesh.position.set(x,y,z);
    mesh.rotation.y=structure?0:own && seat===0 ? .86 : -.86;
    scene.add(mesh,icon);
    a={mesh,icon,own,structure,goal:new T.Vector3(),id,angle:mesh.rotation.y};
    actors.set(id,a);
  }
  a.goal.set(x,y,z);
  a.fraction=fraction;
  a.beat=frame.beat;
  return a;
}
function track(a,hp) {
  a.hit=hp!=null && hp<a.hp;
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
  $('link').textContent='LIVE';
  $('time').textContent=[Math.floor(frame.tick/600),Math.floor(frame.tick/10)%60]
      .map(v=>String(v).padStart(2,'0')).join(':');
  if(first) {
    watching=data.automated;
    $('call').textContent=watching?'SPECTATOR':'PILOT 0'+(seat+1)+(data.rival?'  /  VS CPU':'');
    if(watching) {
      $('move').hidden=$('build').hidden=true;
      mode(null);
    }
  }
  if(first) document.documentElement.style.setProperty('--team',seat?'#ff9168':'#65ffe1');
  const eco=frame.eco;
  for (const [i,key] of ['m','e'].entries()) {
    $(key).textContent=Math.floor(eco.stored[i]).toLocaleString('en-US');
    const net=Math.round((eco.income[i]-eco.spent[i])*10);
    $('d'+key).textContent=(net>=0?'+':'')+net;
    $('m'+key).value=eco.stored[i];
  }
  $('work').hidden=true;
  for(const [id,bp,x,y,z,hp,max,fraction] of frame.own) {
    const a=actor(id,bp,x,y,z,true,fraction);
    track(a,hp);
    if(a.structure) {
      if(fraction<1) {
        $('work').hidden=false;
        $('work').querySelector('meter').value=fraction;
        $('work').querySelector('b').textContent=Math.round(fraction*100)+'%';
      }
      continue;
    }
    if(!me || me.id===id) {
      me=a;
      $('unitId').textContent='COMMANDER  /  '+bp.toUpperCase();
      $('health').textContent=hp.toLocaleString('en-US')+' / '+max.toLocaleString('en-US')+' HP';
      document.querySelector('.hp i').style.width=100*hp/max+'%';
      $('coords').textContent='X '+x.toFixed(1)+'   Z '+z.toFixed(1);
    }
  }
  let rival=null;
  for(const [id,bp,,,x,y,z,,hp,max] of frame.contacts) {
    const a=actor(id,bp,x,y,z,false);
    track(a,hp);
    if(!a.structure && max>0) {
      rival=a;
      $('enemy').querySelector('b').textContent=hp.toLocaleString('en-US')+' HP';
      $('enemy').querySelector('i').style.width=100*hp/max+'%';
    }
  }
  $('enemy').hidden=!rival;
  if(me && rival) {
    for(const a of actors.values()) {
      if(!a.hit || a.beat!==frame.beat) continue;
      const source=a.own?rival:me;
      effects.hit(source,a,a.own?1-seat:seat);
      const offset=a.goal.clone().sub(source.goal);
      source.angle=Math.atan2(offset.x,offset.z);
    }
  }
  for(const [id,a] of actors) if(a.beat!==frame.beat) {
    if(a.own || data.outcome) effects.burst(a.mesh.position.clone(),!a.structure);
    scene.remove(a.mesh,a.icon);
    actors.delete(id);
    if(a===me) {me=null;select(false);}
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
      $('result').hidden=false;
      $('result').querySelector('strong').textContent=!winner?'Draw':winner===seat+1?'Victory':'Defeat';
      $('result').querySelector('span').textContent=(!winner?'Both commanders lost':
        'Pilot 0'+(3-winner)+' lost their commander')+'  ·  Tick '+tick;
      $('tip').hidden=true;
      $('enemy').hidden=true;
      select(false);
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
    if(a.structure) {
      mesh.scale.y=.12+.88*a.fraction;
      if(a.fraction>=1) mesh.userData.fan.rotation.y+=dt*3.5;
      if(me && a.own && a.fraction<1) {
        const source=me.mesh.localToWorld(new T.Vector3(-.5,1.05,.38));
        const end=mesh.position.clone().add(new T.Vector3(.4*Math.sin(now*.005),mesh.scale.y,0));
        beam.geometry.setFromPoints([source,end]);
        beam.visible=true;
      }
    } else {
      const offset=goal.clone().sub(mesh.position);
      const delta=Math.hypot(offset.x,offset.z);
      if(delta>.055) a.angle=Math.atan2(offset.x,offset.z);
      const rotation=a.angle-mesh.rotation.y;
      mesh.rotation.y+=Math.atan2(Math.sin(rotation),Math.cos(rotation))*(1-Math.exp(-10*dt));
      mesh.position.lerp(goal,1-Math.exp(-13*dt));
      const {legs,body}=mesh.userData;
      mesh.userData.walk+=dt*7;
      const phase=Math.sin(mesh.userData.walk)*Math.min(1,delta*6);
      legs.forEach((leg,i)=>{
        const step=phase*(i?1:-1);
        leg.position.z=.16*step;
        leg.position.y=.105*Math.max(0,step);
      });
      body.position.y=Math.abs(phase)*.035;
    }
    mesh.visible=distance<49;
    icon.visible=!mesh.visible;
    icon.position.copy(mesh.position);
    icon.position.y+=.3;
    icon.scale.setScalar(distance*.012);
  }
  outline.visible=!!me && selected;
  if(me) {
    outline.position.copy(me.mesh.position); outline.position.y+=.09;
    outline.scale.setScalar(Math.max(1,distance*.016));
    if(destination && destination.distanceTo(me.mesh.position)<.5) destination=null;
  }
  route.visible=reticle.visible=!!(me && destination);
  if(route.visible) {
    route.geometry.setFromPoints([outline.position,destination]);
    route.computeLineDistances();
    reticle.scale.setScalar(1+.13*Math.sin(now*.006));
  }
  effects.step(dt);
  minimap();
  renderer.render(scene,camera);
  requestAnimationFrame(draw);
}
function blend(a,b,t) {return a+(b-a)*t;}
poll();
requestAnimationFrame(draw);
