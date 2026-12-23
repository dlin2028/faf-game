"use strict";

const $ = selector => document.querySelector(selector);
const field = $("#field");
const screen = field.getContext("2d", {alpha:false});
const radar = $("#radar");
const mini = radar.getContext("2d");
const terrain = new Image();
const fog = document.createElement("canvas");
fog.width = fog.height = 1024;
const veil = fog.getContext("2d");
const WORLD = 2048;
const circle = Math.PI * 2;
const names = ["", "Commander", "Engineer", "Scout", "Tank", "Heavy tank", "Artillery", "Air defense",
  "Recon plane", "Interceptor", "Bomber", "Gunship", "Land factory", "Air factory", "Generator",
  "Extractor", "Battery", "Tier 2", "Tier 3"];
const sight = [0,153,92,205,116,136,97,148,315,185,112,137,91,91,85,62,121];
const reach = [0,125,0,69,108,125,235,165,0,155,90,110,0,0,0,0,155];
const sizes = [0,9,5.2,4.5,6.1,7.2,7.1,6.4,7.4,8,9,8.6,15,15,10,8.5,10];
const colors = {own:"#60f0ff", west:"#4bbcff", east:"#ff7458", ownEast:"#ff9862"};
const commands = [
  ["Move","M"], ["Stop","S"], ["Patrol","P"], ["Attack","A"], ["Build",""], ["Train",""],
  ["Rally","R"], ["Auto",""], ["Guard","G"]
];
const quick = [["Commander","C",[1]],["Engineer","E",[2]],["Factory","F",[12,13]]];
const armyKeys = "id team alive auto tier mass energy massRate energyRate spentMass spentEnergy built lost kills".split(" ");
const unitKeys = "id army role x z hp maxHp seen target queue head ready".split(" ");
const costKeys = "role mass energy ticks tier".split(" ");
const fxKeys = "tick source target role x z endX endZ damage flight team".split(" ");
const clamp = (n,lo,hi) => Math.max(lo, Math.min(n,hi));
const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const money = n => n < 0 ? "—" : Math.floor(n).toLocaleString("en-US");
const armyName = n => (n%2 ? "West " : "East ") + Math.ceil(n/2);
const tag = n => (n%2 ? "W" : "E") + Math.ceil(n/2);
const teamColor = team => team === 2 ? colors.west : colors.east;
const isAir = u => u.role >= 8 && u.role <= 11;
const factory = u => u.role === 12 || u.role === 13;
const mobile = u => u.role <= 11;
const canBuild = u => u.role <= 2;
const camera = {x:1024,z:1024,scale:1,min:.3,width:0,height:0,cx:0,cy:0};
let layout, frame, armed, drag, noticeTimer, lastPhase, lastMenu, lastPointer;
let online = false, focusArmy = 1, following = false, space = false;
let selection = new Set();
const groups = new Map();
const effects = new Map();
const markers = new Map();
const keys = new Set();
const touches = new Map();
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let requests = Promise.resolve();

function spectator() {
  return frame.mode === "bots" || (frame.mode === "solo" && frame.seat === 2);
}
function player() {
  return frame.armies.get(frame.seat);
}
function active() {
  return frame && online && frame.phase === "live" && !spectator() && player()?.alive;
}
function own(unit) {
  return !spectator() && unit.army === frame.seat;
}
function chosen() {
  return Array.from(selection, id => frame.units.get(id)).filter(Boolean);
}
function color(unit) {
  if (own(unit)) return frame.seat===1 ? colors.own : colors.ownEast;
  return teamColor(frame.armies.get(unit.army).team);
}
function annotate(selector, value) {
  const el = $(selector);
  if (el.textContent !== String(value)) el.textContent = value;
}
function notice(text, error = false) {
  clearTimeout(noticeTimer);
  $("#notice").toggleAttribute("data-error", error);
  annotate("#notice", text);
  $("#notice").hidden = false;
  noticeTimer = setTimeout(() => { $("#notice").hidden = true; }, error ? 4400 : 1800);
}
function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
  const use = document.createElementNS(svg.namespaceURI,"use");
  use.setAttribute("href","#" + name);
  svg.append(use);
  return svg;
}
function button(title, action) {
  const b = document.createElement("button");
  b.title = title;
  b.addEventListener("click",action);
  return b;
}
function decode(keys,row) {
  if (!Array.isArray(row) || row.length !== keys.length || !row.every(Number.isFinite)) throw Error("Invalid field record.");
  return Object.fromEntries(keys.map((key,i)=>[key,row[i]]));
}
function indexed(keys, rows, id) {
  const table = new Map();
  for (const row of rows) {
    const record = decode(keys,row);
    table.set(record[id],record);
  }
  return table;
}
function readSnapshot(data) {
  const armies = indexed(armyKeys,data.armies,"id");
  const units = indexed(unitKeys,data.units,"id");
  const roster = indexed(costKeys,data.roster,"role");
  if (data.phase === "live" && (armies.size!==16 || roster.size<16)) throw Error("Incomplete battlefield.");
  for (const a of armies.values()) a.units = [];
  for (const u of units.values()) {
    const a = armies.get(u.army);
    if (!a || u.role<1 || u.role>16) throw Error("Unrecognized army or unit.");
    a.units.push(u);
    if (u.role===1) a.commander = u;
    const prev = frame?.units.get(u.id);
    u.start = prev ? position(prev) : {x:u.x,z:u.z};
    u.heading = prev?.heading ?? (a.team === 2 ? 0 : Math.PI);
    u.moving = prev && distance(u,prev)>0;
    if (u.moving) u.heading = Math.atan2(u.z-prev.z,u.x-prev.x);
  }
  const delta = Math.max(0, data.tick-(frame?.tick ?? data.tick));
  return {...data, armies, units, roster, delta, received:performance.now()};
}
function updateEffects() {
  for (const kind of ["shots","impacts"]) {
    const ordinals = new Map();
    for (const row of frame[kind]) {
      const event = decode(fxKeys,row);
      const seq = ordinals.get(event.tick) || 0;
      ordinals.set(event.tick,seq+1);
      effects.set([kind,event.tick,seq].join("."),{...event,kind});
    }
  }
  for (const [key,event] of effects) {
    if (event.tick+Math.max(30,event.flight+15)<frame.tick) effects.delete(key);
  }
  for (const [id,marker] of markers) {
    if (!frame.units.has(id) || marker.tick+160<frame.tick ||
        distance(frame.units.get(id),marker)<3) markers.delete(id);
  }
}
function accept(data) {
  const next = readSnapshot(data);
  const initial = !frame?.armies.size && next.armies.size;
  frame = next;
  if (initial) {
    focusArmy = frame.seat;
    if (spectator()) fit();
    else {
      const commander = player()?.commander;
      if (commander) selection.add(commander.id);
      centerHome();
    }
  }
  for (const id of selection) if (!frame.units.has(id)) selection.delete(id);
  if (!selection.size || !active()) armed = null;
  if (frame.armies.size) {
    updateEffects();
    drawFog();
    dashboard();
    if (following) followAction();
  }
  phase();
}
function followAction() {
  const last=frame.impacts.at(-1) || frame.shots.at(-1);
  if (!last) return;
  const target={x:last[6],z:last[7]};
  if (distance(camera,target)>Math.min(camera.clearWidth,camera.height)/camera.scale*.35 || camera.scale<1) {
    center(target,Math.max(2.4,camera.min*5));
  }
}
function phase() {
  const state = online ? frame?.phase || "loading" : "offline";
  const terminal = state === "failed" || state === "verified";
  const description = {
    offline:["Link interrupted","Reconnecting to the local simulation…"],
    loading:["Opening battlefield","Waiting for all sixteen armies…"],
    verifying:["Checking result","Verifying both recordings against the battle."],
    failed:["Match failed","The simulation could not verify this match."],
    verified:[frame?.winner===0 ? "Draw" : (frame?.winner===2 ? "West wins" : "East wins"),
      "Verified at tick " + (frame?.tick ?? 0) + ". Open army reports for losses and production."]
  };
  const text = description[state];
  if (text) {
    annotate("#state",text[0]);
    annotate("#detail",state==="verified" ? text[1] : online && frame?.message || text[1]);
  }
  if (state===lastPhase) return;
  lastPhase = state;
  $("#phase").dataset.phase = state;
  annotate("#phase",state);
  $("#status").hidden = state==="live";
  $("#dismiss").hidden = !terminal;
  if (!active()) {
    armed = null;
    $("#auto").disabled = state!=="live" || (!spectator() && !player()?.alive);
    if (frame?.armies.size) menu();
  }
}
async function request(path, options) {
  const controller = new AbortController();
  const timer = setTimeout(()=>controller.abort(),4500);
  try {
    const response = await fetch(path,{cache:"no-store",...options,signal:controller.signal});
    if (!response.ok) throw Error((await response.json().catch(()=>({}))).error || "HTTP " + response.status);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}
async function poll() {
  try {
    const data = await request("state");
    const refresh = !online || !frame || data.tick!==frame.tick || data.phase!==frame.phase || data.message!==frame.message;
    online = true;
    if (refresh) accept(data);
  } catch (error) {
    online = false;
    phase();
    annotate("#detail","Reconnecting. " + error.message);
  }
  if (!online || !["verified","failed"].includes(frame?.phase)) {
    setTimeout(poll,online ? clamp(frame.pace*2,70,240) : 900);
  }
}

function fit() {
  center({x:1024,z:1024},camera.min);
}
function center(p,scale=camera.scale) {
  camera.scale = clamp(scale,camera.min,18);
  camera.x = p.x;
  camera.z = p.z;
  bound();
}
function bound() {
  const v = camera;
  const dx = Math.min(1024,v.clearWidth/2/v.scale);
  const dz = Math.min(1024,(v.height/2-18)/v.scale);
  v.x = clamp(v.x,dx,WORLD-dx);
  v.z = clamp(v.z,dz,WORLD-dz);
  annotate("#zoom",(v.scale/v.min).toFixed(1)+"×");
}
function centerHome() {
  const list = chosen();
  const start = layout.starts.find(s => s.army===focusArmy);
  const focus = list.length ? {
    x:list.reduce((sum,u)=>sum+u.x,0)/list.length, z:list.reduce((sum,u)=>sum+u.z,0)/list.length
  } : (frame?.armies.get(focusArmy)?.commander || start);
  const forward = list.length===1 && list[0].role===1 ? (list[0].army%2?8:-8) : 0;
  center({x:(focus?.x??1024)+forward,z:focus?.z??1024},clamp(camera.height/96,5,9));
}
function resize() {
  const v = camera;
  const wasFit = !v.width || v.scale===v.min;
  v.width = field.clientWidth;
  v.height = field.clientHeight;
  const ratio = Math.min(2,devicePixelRatio);
  field.width = Math.round(v.width*ratio);
  field.height = Math.round(v.height*ratio);
  screen.setTransform(ratio,0,0,ratio,0,0);
  const narrow = v.width <= 760;
  const left = narrow ? 4 : $("#teams").getBoundingClientRect().right+14;
  const right = narrow ? v.width-4 : $("#console").getBoundingClientRect().left-14;
  v.cx = (left+right)/2;
  v.cy = v.height/2;
  v.clearWidth = right-left;
  v.min = Math.min(right-left,v.height-8)/WORLD;
  if (wasFit) fit();
  else bound();
}
function project(p) {
  return {x:camera.cx+(p.x-camera.x)*camera.scale, y:camera.cy+(p.z-camera.z)*camera.scale};
}
function world(p) {
  return {x:camera.x+(p.x-camera.cx)/camera.scale, z:camera.z+(p.y-camera.cy)/camera.scale};
}
function zoom(factor,p={x:camera.cx,y:camera.cy}) {
  const before = world(p);
  camera.scale = clamp(camera.scale*factor,camera.min,18);
  const after = world(p);
  camera.x += before.x-after.x;
  camera.z += before.z-after.z;
  if (camera.scale===camera.min) fit();
  else bound();
}
function viewTick() {
  if (!frame) return 0;
  const interval = frame.pace || 70/Math.max(1,frame.delta);
  const elapsed = (performance.now()-frame.received)/interval;
  return frame.tick-frame.delta+clamp(elapsed,0,frame.delta);
}
function position(unit) {
  const t = !frame?.delta || reduced.matches ? 1 : 1-(frame.tick-viewTick())/frame.delta;
  return {x:unit.start.x+(unit.x-unit.start.x)*t, z:unit.start.z+(unit.z-unit.start.z)*t};
}

// Unit hulls are drawn once per role and team, then rotated in the world.
function poly(g,points,fill) {
  g.beginPath();
  for (let i=0;i<points.length;i+=2) g.lineTo(points[i],points[i+1]);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
}
function box(g,x,y,w,h,color) {
  g.fillStyle = color;
  g.fillRect(x,y,w,h);
}
function dot(g,x,y,r,fill) {
  g.fillStyle = fill;
  g.beginPath();
  g.arc(x,y,r,0,circle);
  g.fill();
}
function ring(g,x,y,r,width,stroke) {
  g.beginPath();
  g.arc(x,y,r,0,circle);
  g.lineWidth = width;
  g.strokeStyle = stroke;
  g.stroke();
}
function line(g,x,y,tx,ty,w,color) {
  g.beginPath();
  g.moveTo(x,y);g.lineTo(tx,ty);
  g.lineWidth=w; g.strokeStyle=color;
  g.stroke();
}
const sprites = new Map();
function sprite(role,paint) {
  const key = role+paint;
  if (sprites.has(key)) return sprites.get(key);
  const image = document.createElement("canvas");
  image.width=image.height=192;
  const g = image.getContext("2d");
  g.translate(96,96);
  g.scale(2,2);
  const ink="#0c1523", steel="#415564", trim="#94a7b1", light="#e0f6ff";
  const armor = (x,y,w,h,c=paint)=>{
    box(g,x,y,w,h,ink);
    box(g,x+1.5,y+1.5,w-3,h-3,c);
    box(g,x+2,y+2,w-4,1.4,"#ffffff88");
    box(g,x+2,y+h-4,w-4,2.5,"#11182466");
  };
  const cannon=(x,y,length)=>{
    box(g,x,y-2.8,length,5.6,ink);
    box(g,x,y-1.3,length,2.6,trim);
    box(g,x+length-6,y-2.8,5,5.6,steel);
  };
  if (role===1) {
    poly(g,[-33,-10,-18,-27,16,-25,29,-9,29,9,16,25,-18,27,-33,10],ink);
    for (const y of [-25,25]) {
      armor(-21,y-11,27,22);
      armor(2,y-7,20,14,steel);
      cannon(16,y,20);
      box(g,-14,y-8,4,16,light);
    }
    armor(-27,-14,22,28,steel);
    armor(-11,-16,30,32);
    poly(g,[1,-9,11,-11,21,-5,21,5,11,11,1,9],ink);
    box(g,10,-6,5,12,light);
    for (const x of [-23,-18]) box(g,x,-9,2,18,ink);
  } else if (role<=7) {
    for (const y of [-24,11]) {
      armor(-31,y,56,13,steel);
      for (let x=-27;x<24;x+=6) box(g,x,y+2,2,9,ink);
    }
    armor(-28,-17,48,34);
    armor(-23,-12,12,24,steel);
    for (const y of [-8,-3,2,7]) box(g,-20,y,7,2,ink);
    if (role===2) {
      armor(-7,-11,20,22,steel);
      for (const y of [-17,10]) {
        armor(10,y,23,9);
        box(g,29,y+1,10,7,light);
      }
      box(g,0,-7,5,14,light);
    } else if (role===3) {
      poly(g,[-10,-10,12,-12,30,0,12,12,-10,10],ink);
      poly(g,[0,-7,9,-7,19,0,9,7,0,7],light);
    } else if (role===7) {
      armor(-11,-11,33,22,steel);
      for (const y of [-14,4]) {
        armor(-8,y,37,10);
        for (let x=4;x<28;x+=5) box(g,x,y+2,2,6,ink);
      }
    } else {
      if (role===5) {cannon(6,-6,34);cannon(6,6,34);}
      else cannon(4,0,role===6?40:30);
      if (role===6) armor(-20,-12,26,24,steel);
      dot(g,-1,0,role===5?16:12,ink);
      dot(g,-2,-1,role===5?13:10,paint);
      box(g,-5,-5,7,10,steel);
      box(g,-5,-5,7,3,light);
    }
    box(g,19,-13,3,5,light);
    box(g,19,8,3,5,light);
  } else if (role<=11) {
    for (const side of [-1,1]) {
      g.save();
      g.scale(1,side);
      const tip = role===8 ? -2 : role===10 ? -20 : -14;
      poly(g,[-26,0,-35,20,-19,18,-12,10,tip-10,37,tip+3,37,26,4,34,0],ink);
      poly(g,[-13,5,tip-6,35,tip+2,34,22,5],paint);
      poly(g,[-21,7,-31,17,-19,15,-12,9],paint);
      line(g,tip-5,27,tip+8,27,3,light);
      if (role===11) {
        dot(g,-5,25,14,ink);
        ring(g,-5,25,11,4,paint);
        dot(g,-5,25,6,steel);
        cannon(2,17,21);
      }
      if (role===10 || role===9) armor(-23,7,27,7,steel);
      g.restore();
    }
    poly(g,[-31,-6,8,-10,43,0,8,10,-31,6],ink);
    poly(g,[-27,-4,8,-7,35,0,8,7,-27,4],paint);
    poly(g,[3,-5,10,-5,23,0,10,5,3,5],ink);
    line(g,7,-3,15,0,1.6,light);
    box(g,-33,-4,5,8,"#ffcf6e");
  } else {
    poly(g,[-39,-24,-24,-39,24,-39,39,-24,39,24,24,39,-24,39,-39,24],ink);
    poly(g,[-36,-22,-22,-36,22,-36,36,-22,36,22,22,36,-22,36,-36,22],steel);
    for (const y of [-32,18]) armor(-23,y,46,14);
    for (const x of [-35,26]) armor(x,-18,9,36,trim);
    if (role===12 || role===13) {
      armor(-29,-21,58,42,steel);
      box(g,-9,-17,39,34,ink);
      if (role===12) {
        for (let x=-4;x<27;x+=6) box(g,x,-15,3,30,steel);
        armor(-26,-18,22,36);
        for (let y=-14;y<=14;y+=6) box(g,-21,y,11,3,ink);
        for (let y=-15;y<=11;y+=5) line(g,22,y,28,y+4,2,"#f2b861");
      } else {
        for (let x=-24;x<=24;x+=8) box(g,x,-1,5,2,light);
        for (const y of [-14,11]) box(g,-23,y,48,3,paint);
      }
      for (const y of [-26,23]) {
        box(g,8,y,10,3,light);
        for (let n=0;n<5;n++) box(g,-18+3*n,y-1,1.6,5,ink);
      }
    } else {
      dot(g,0,0,27,ink);ring(g,0,0,21,5,trim);
      if (role===14) {
        dot(g,0,0,17,"#e18334");
        poly(g,[-2,-16,-12,2,-2,2,-4,16,12,-3,3,-3,5,-16],"#fff7aa");
      } else if (role===15) {
        dot(g,0,0,15,"#357b59");
        poly(g,[-12,-7,0,-14,12,-7,12,7,0,14,-12,7],"#96f8b2");
        line(g,-12,-7,0,0,2,"#408554");line(g,12,-7,0,0,2,"#408554");
        line(g,0,0,0,14,2,"#408554");
      } else {
        for (const y of [-6,6]) cannon(3,y,41);
        armor(-19,-15,34,30);
        dot(g,-4,0,8,ink);dot(g,-5,-1,4,light);
      }
    }
  }
  sprites.set(key,image);
  return image;
}

function drawFog() {
  veil.clearRect(0,0,1024,1024);
  if (spectator() || !player()) return;
  box(veil,0,0,1024,1024,"#061522b7");
  veil.globalCompositeOperation="destination-out";
  for (const u of frame.units.values()) {
    if (frame.armies.get(u.army).team!==player().team) continue;
    dot(veil,u.x/2,u.z/2,sight[u.role]/2,"#000");
  }
  veil.globalCompositeOperation="source-over";
}

function relief() {
  const tile = document.createElement("canvas");
  tile.width=tile.height=512;
  const g = tile.getContext("2d");
  let seed=438;
  const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  for (let i=0;i<11500;i++) {
    const x=random()*512,y=random()*512,w=1+random()*2;
    box(g,x,y,w,w/2,i%2?"#f3ebba29":"#18282137");
    if (i<180) {
      const d=random()*3+.5;
      dot(g,x+d*.4,y+d*.7,d,"#12242166");
      dot(g,x,y,d,"#8a855f7d");
      box(g,x-d*.6,y-d*.65,d,1,"#e7d6a16b");
    }
  }
  return screen.createPattern(tile,"repeat");
}
const grain = relief();

function landscape() {
  const g=screen,v=camera, origin=project({x:0,z:0}), edge=WORLD*v.scale;
  box(g,0,0,v.width,v.height,"#0c131b");
  if (!layout) return;
  g.drawImage(terrain,origin.x,origin.y,edge,edge);
  g.save();
  g.beginPath();
  g.rect(origin.x,origin.y,edge,edge);
  g.clip();
  box(g,origin.x,origin.y,edge,edge,"#071b2240");
  if (v.scale>1) {
    g.save();
    g.translate(origin.x,origin.y);
    g.scale(v.scale/5,v.scale/5);
    box(g,0,0,WORLD*5,WORLD*5,grain);
    g.restore();
  }
  const spacing = v.scale<.8?256:v.scale<3?64:16;
  for (let n=0;n<=WORLD;n+=spacing) {
    const {x,y}=project({x:n,z:n});
    const tint = n%256 ? "#d2f9ff13":"#d2f9ff33";
    if (x>=0 && x<=v.width) line(g,x,0,x,v.height,1,tint);
    if (y>=0 && y<=v.height) line(g,0,y,v.width,y,1,tint);
  }
  if (v.scale>1.1) {
    for (const site of layout.resources) {
      const {x,y}=project(site);
      if (x < -30 || y < -30 || x>v.width+30 || y>v.height+30) continue;
      const r=clamp(1.35*v.scale,4,14);
      const paint=site.type==="Mass"?"#aafeac":"#ffcd69";
      dot(g,x,y,r+3,"#0d2928cc");
      ring(g,x,y,r,1.5,paint);
      if (site.type==="Mass") {
        poly(g,[x-r*.6,y-r*.3,x,y-r*.66,x+r*.6,y-r*.3,x+r*.6,y+r*.3,x,y+r*.66,x-r*.6,y+r*.3],paint);
      } else poly(g,[x-r*.6,y+1,x+1,y-r,x,y-1,x+r*.6,y-1,x,y+r],paint);
    }
  }
  if ((frame && !spectator()) || !frame) g.drawImage(fog,origin.x,origin.y,edge,edge);
  g.restore();
}
function drawUnit(u) {
  const g=screen,v=camera;
  const {x,y}=project(position(u));
  const size = Math.max(u.role===1 ? 12:6,sizes[u.role]*v.scale);
  if (x < -size || x>v.width+size || y < -size || y>v.height+size) return;
  const selected=selection.has(u.id);
  const paint=color(u);
  const r=size*.57;
  if (selected) {
    dot(g,x,y,r,paint+"35");
    ring(g,x,y,r,4,"#071822");
    ring(g,x,y,r,2,"#f4ffff");
  }
  if (size<15) {
    if (u.role===1) {
      poly(g,[x,y-9,x+9,y,x,y+9,x-9,y],"#0d1521");
      poly(g,[x,y-7,x+7,y,x,y+7,x-7,y],paint);
      dot(g,x,y,2,"#10212e");
    } else if (isAir(u)) poly(g,[x-4,y+3,x,y-5,x+4,y+3],paint);
    else {
      box(g,x-3,y-3,6,6,"#08111f");
      box(g,x-2,y-2,4,4,paint);
    }
  } else {
    g.save();
    g.translate(x,y);
    g.rotate(mobile(u)?u.heading:0);
    if (u.moving && !reduced.matches && mobile(u)) {
      const exhaust = isAir(u);
      for (let i=0;i<5;i++) {
        const t=(viewTick()/4+i/5)%1;
        const d = exhaust ? .36+.23*t : .31+.4*t;
        const y = (i%2?1:-1)*size*(exhaust ? .04 : .16);
        g.globalAlpha=(1-t)*.67;
        dot(g,-size*d,y,size*(exhaust ? .075 : .08+t*.1),exhaust?"#91ecff":"#ddc78b");
      }
      g.globalAlpha=1;
    }
    const image=sprite(u.role,paint);
    const shadow=isAir(u)?size*.29:size*.08;
    g.shadowColor="#0009";
    g.shadowOffsetX=shadow*devicePixelRatio*.64;
    g.shadowOffsetY=shadow*devicePixelRatio;
    g.shadowBlur=isAir(u)?4:1;
    g.drawImage(image,-size/2,-size/2,size,size);
    g.restore();
  }
  if (selected || (size>16 && (u.hp<u.maxHp || u.role===1 || u.queue>0))) {
    const w=clamp(size*.78,21,80);
    box(g,x-w/2-1,y-r-8,w+2,6,"#07141d");
    box(g,x-w/2,y-r-7,w*u.hp/u.maxHp,4,u.hp/u.maxHp<.35?"#ff8b5e":"#94e5a7");
    if (u.queue>0) box(g,x-w/2,y-r-12,w*completion(u),3,colors.own);
  }
  if (u.role===1 && (size>21 || v.scale<1)) {
    const dy=y-r-(size>21?19:10);
    box(g,x-14,dy-8,28,16,"#0c1625ed");
    g.font="bold 11px monospace";
    g.textAlign="center";
    g.fillStyle=paint;
    g.fillText(tag(u.army),x,dy+4);
  }
}
function drawCombat() {
  const t=viewTick(),g=screen;
  const scale=clamp(camera.scale,.65,3);
  for (const event of effects.values()) {
    const age=t-event.tick;
    if (age<0) continue;
    const end=project({x:event.endX,z:event.endZ});
    const c=teamColor(event.team);
    if (event.kind==="shots" && age<=Math.max(event.flight,2)) {
      const start=project(event);
      const ratio=age/Math.max(event.flight,2);
      const dx=end.x-start.x,dy=end.y-start.y;
      const trail=Math.max(0,ratio-.18);
      const x=start.x+dx*ratio,y=start.y+dy*ratio;
      line(g,start.x+dx*trail,start.y+dy*trail,x,y,3*scale,c+"9e");
      line(g,start.x+dx*trail,start.y+dy*trail,x,y,scale,"#fff3ba");
      dot(g,x,y,1.8*scale,"#fffbe0");
      if (age<1) dot(g,start.x,start.y,4*scale,"#ffe9a8");
    }
    if (event.kind==="impacts" && age<=7) {
      const size=scale*clamp(Math.sqrt(event.damage),4,24);
      const f=age/7;
      g.globalAlpha=1-f;
      dot(g,end.x,end.y,size*(f+.5),"#f3853970");
      ring(g,end.x,end.y,size*(f+.5),1.5*scale,"#ffc35b");
      dot(g,end.x,end.y,size*(1-f)*.67,"#fff9bd");
      g.globalAlpha=1;
    }
  }
}
function minimap() {
  if (!layout) return;
  const g=mini, w=radar.width, ratio=w/WORLD;
  g.drawImage(terrain,0,0,w,w);
  box(g,0,0,w,w,"#06171e55");
  g.drawImage(fog,0,0,w,w);
  if (!frame) return;
  for (const u of frame.units.values()) {
    dot(g,u.x*ratio,u.z*ratio,u.role===1?7:3.6,color(u));
  }
  const tl=world({x:0,y:0}),br=world({x:camera.width,y:camera.height});
  const left=clamp(tl.x*ratio,1,w-1), top=clamp(tl.z*ratio,1,w-1);
  g.strokeStyle="#ffffff";
  g.lineWidth=3.5;
  g.strokeRect(left,top,clamp(br.x*ratio,1,w-1)-left,clamp(br.z*ratio,1,w-1)-top);
}

function report() {
  if (!frame?.armies.size || !$("#report").open) return;
  annotate("#summary","Seed "+frame.seed+"  ·  Tick "+frame.tick+"  ·  "+frame.mode+"  ·  "+frame.pace+" ms per tick");
  const body = $("#report tbody");
  body.replaceChildren();
  for (const a of frame.armies.values()) {
    const hidden=a.auto<0;
    const values = [armyName(a.id),!a.alive?"Defeated":hidden?"—":a.auto?"Auto":"Manual",
      money(a.tier),hidden?"—":a.units.length,money(a.mass),money(a.energy),money(a.spentMass),
      money(a.spentEnergy),money(a.built),money(a.lost),money(a.kills)];
    const row=body.insertRow();
    for (const text of values) row.insertCell().textContent=text;
    row.cells[0].className=a.team===2?"west":"east";
  }
  annotate("#privacy",spectator()?"Reports cover all sixteen armies.":"Enemy resource, order and unit totals are hidden.");
}
function inspectArmy(id) {
  const army=frame.armies.get(id);
  const focus=army.commander || layout.starts.find(s=>s.army===id);
  if (spectator()) focusArmy=id;
  choose(army.commander?[army.commander]:[]);
  center(focus,Math.max(4,camera.scale));
  if (!army.commander) notice(army.alive?"Commander outside sight":"Army eliminated");
  dashboard();
}
function dashboard() {
  const a=frame.armies.get(spectator()?focusArmy:frame.seat);
  const seconds=Math.floor(frame.tick/10);
  annotate("#time",String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0"));
  annotate("#mode",spectator()?"Spectator":frame.mode+" · "+tag(frame.seat));
  annotate("#stock",money(a.mass));
  annotate("#power",money(a.energy));
  annotate("#rate","+"+(a.massRate/10).toLocaleString("en-US")+"/s");
  annotate("#generation","+"+(a.energyRate/10).toLocaleString("en-US")+"/s");
  annotate("#count",a.units.length);
  annotate("#tier",a.tier);
  const armies=Array.from(frame.armies.values());
  annotate("#west",armies.filter(b=>b.team===2 && b.alive).length);
  annotate("#east",armies.filter(b=>b.team===3 && b.alive).length);
  for (const b of armies) {
    let row=$("#army"+b.id);
    if (!row) {
      row=button("",()=>inspectArmy(b.id));
      row.id="army"+b.id;
      row.append(tag(b.id),document.createElement("span"));
      $("#roster").append(row);
    }
    row.className=(b.team===2?"west":"east")+(b.id===a.id?" current":"")+(b.alive?"":" dead");
    const hp=b.commander;
    const ratio=hp?Math.ceil(100*hp.hp/hp.maxHp)+"%":"—";
    row.querySelector("span").textContent=b.alive?ratio:"Out";
    row.title=armyName(b.id)+(b.id===frame.seat && !spectator()?" · You":"")+" · "+
      (b.alive?hp?"Commander "+ratio:"Outside sight":"Eliminated");
  }
  annotate("#seat",(spectator()?"Watching ":"")+armyName(a.id)+(a.alive?"":" · Defeated"));
  $("#auto").disabled=spectator()?frame.phase!=="live":!active();
  $("#auto").setAttribute("aria-pressed",String(spectator()?following:Boolean(a.auto)));
  annotate("#auto",spectator()?following?"Following":"Follow action":a.auto?"Auto on":"Auto off");
  $("#auto").title=spectator()?"Follow recent impacts":"Toggle automated command of your army";
  menu();
  report();
}
function paintPreview(canvas,unit) {
  const g=canvas.getContext("2d");
  g.clearRect(0,0,canvas.width,canvas.height);
  g.save();
  g.translate(canvas.width/2,canvas.height/2);
  if (mobile(unit)) g.rotate(-.4);
  const width=canvas.height*(mobile(unit)?1.14:1);
  g.drawImage(sprite(unit.role,color(unit)),-width/2,-width/2,width,width);
  g.restore();
}
function duration(role,army) {
  const base=frame.roster.get(role)?.ticks || 0;
  return Math.max(1,base-(role<=11?(army.tier-1)*5:0));
}
function completion(u) {
  if (u.ready<=0 || !u.head) return 0;
  return clamp(1-(u.ready-frame.tick)/duration(u.head,frame.armies.get(u.army)),0,1);
}
function drawMenu(items,u,controllable) {
  const orders=$("#orders"), choices=$("#choices"), shortcuts=$("#quick");
  orders.replaceChildren();
  choices.replaceChildren();
  shortcuts.replaceChildren();
  $("#options").hidden=true;
  if (active()) {
    for (const [name,key,roles] of quick) {
      const b=button(name+" ("+key+")",()=>cycle(roles));
      b.dataset.key=key;
      b.append(icon(name.toLowerCase()),name);
      shortcuts.append(b);
    }
  }
  if (!u || !controllable) return;
  const ops=items.some(mobile)?[0,3,2,8,1]:[];
  if (items.some(factory)) ops.push(6);
  for (const op of ops) {
    const [name,key]=commands[op];
    const b=button(name+" ("+key+")",()=>arm(op));
    b.dataset.key=key;
    b.setAttribute("aria-pressed",String(armed?.op===op));
    b.append(icon(name.toLowerCase()),name);
    orders.append(b);
  }
  const builder=items.find(canBuild);
  const plant=items.find(factory);
  if (!builder && !plant) return;
  $("#options").hidden=false;
  annotate("#work",builder?"Construction":"Production");
  const roles=builder?[12,13,14,15,16]:plant.role===12?[2,3,4,5,6,7]:[8,9,10,11];
  const commander=items.find(unit=>unit.role===1);
  if (commander && player().tier<3) roles.push(16+player().tier);
  for (const role of roles) {
    const upgrade=role>16;
    const cost=upgrade ? (role===17?{mass:180,energy:1200,tier:1}:{mass:300,energy:1800,tier:2}) : frame.roster.get(role);
    const locked=cost.tier>player().tier;
    const limit=builder?6:12;
    const full=(builder||plant).queue>=limit;
    const title=upgrade ? "Immediate upgrade · training is 5 ticks faster" :
      locked?"Requires tier "+cost.tier : full?"Queue full" : names[role]+" · "+duration(role,player())+" ticks";
    const b=button(title,()=>{
      if (upgrade) send(5,[commander],undefined,-1,role);
      else if (builder) arm(4,role);
      else send(5,[plant],undefined,-1,role);
    });
    b.dataset.role=role;
    b.disabled=locked || (!upgrade && full);
    b.setAttribute("aria-pressed",String(armed?.option===role));
    if (upgrade) {
      b.className="upgrade";
      b.append(icon("tech"));
    } else {
      const thumbnail=document.createElement("canvas");
      thumbnail.width=96;thumbnail.height=90;
      paintPreview(thumbnail,{army:frame.seat,role});
      b.append(thumbnail);
    }
    const text=document.createElement("span");
    const name=document.createElement("strong");
    name.textContent=(upgrade?"Upgrade to ":"")+names[role]+(locked?" · T"+cost.tier:"");
    const price=document.createElement("small");
    for (const kind of ["mass","energy"]) {
      const amount=document.createElement("span");
      amount.textContent=cost[kind];
      amount.className=kind;
      if (kind==="energy") price.append(" · ");
      price.append(amount);
    }
    text.append(name,price);
    b.append(text);
    choices.append(b);
  }
}
function menu() {
  const items=chosen(), u=items[0];
  const controllable=active() && items.length && items.every(own);
  const signature=[Boolean(active()),Array.from(selection),player()?.tier,armed?.op,armed?.option,
    items.find(canBuild)?.queue,items.find(factory)?.queue].join("/");
  if (signature!==lastMenu) {
    lastMenu=signature;
    drawMenu(items,u,controllable);
    if (u) paintPreview($("#portrait"),u);
  }
  $("#identity").hidden=!u;
  $("#idle").hidden=!!u;
  $("#queue").hidden=true;
  if (u) {
    const hp=items.reduce((sum,b)=>sum+b.hp,0);
    const max=items.reduce((sum,b)=>sum+b.maxHp,0);
    const uniform=items.every(b=>b.role===u.role);
    annotate("#unit",items.length===1?names[u.role]:items.length+" × "+(uniform?names[u.role]:"Units"));
    annotate("#affiliation",armyName(u.army)+(own(u)?" · You":""));
    $("#health").value=hp/max;
    annotate("#hp",money(hp)+" / "+money(max)+" HP");
    const queue=items.find(b=>b.queue>0);
    if (queue) {
      $("#queue").hidden=false;
      annotate("#queue strong",names[queue.head]+" · "+queue.queue+" queued");
      annotate("#queue small",queue.ready>0 ? Math.max(0,queue.ready-frame.tick)+" ticks" : "Waiting");
      $("#queue progress").value=completion(queue);
    }
  } else annotate("#idle",spectator()?"Select a unit to inspect it, or choose an army to follow its economy.":
    "Select a unit or drag a box around your forces. Destroy all opposing commanders.");
  let tip="";
  if (u && !controllable) tip=reach[u.role]?"Range "+reach[u.role]+" · Sight "+sight[u.role]:"Sight "+sight[u.role];
  if (controllable) {
    if (canBuild(u)) tip="Choose a structure, then click a site. Place extractors on green mass nodes.";
    else if (factory(u)) tip="Click to queue production. Right-click the field to set the rally point.";
    else if (reach[u.role]) tip="Range "+reach[u.role]+" · Sight "+sight[u.role]+
      (u.role===7 || u.role===9?" · Air targets":" · Ground targets");
    if (items.length>1 && items.some(b=>canBuild(b)||factory(b))) tip="Construction and training use the first eligible unit in this selection.";
    if (player().auto) tip="Your general is active and may replace manual orders.";
  }
  let hint="Scroll to zoom · Space + drag to pan";
  if (controllable) hint="Right-click to order · Shift to add · Esc to clear";
  if (armed) {
    const action=armed.op===4?"Place "+names[armed.option]:armed.op===8?"Choose a friendly unit":
      armed.op===3?"Attack an enemy or advance":commands[armed.op][0]+" to a point";
    hint=action+" · Esc to cancel";
    tip=action+".";
  }
  if (spectator()) hint="Spectator · Select any unit · Tab for reports";
  annotate("#hint",hint);
  annotate("#tip",tip);
  field.toggleAttribute("data-tool",!!armed);
}
function choose(units) {
  selection=new Set(units.slice(0,128).map(u=>u.id));
  armed=null;
  if (spectator() && units.length) focusArmy=units[0].army;
  dashboard();
}
function cycle(roles) {
  if (!active()) return;
  const list=player().units.filter(u=>roles.includes(u.role));
  if (!list.length) return notice("No matching unit",true);
  const index=list.findIndex(u=>selection.has(u.id));
  choose([list[(index+1)%list.length]]);
  centerHome();
}
function arm(op,option=0) {
  if (!active()) return;
  const units=chosen().filter(own);
  const eligible=units.filter(op===6?factory:op===4?canBuild:mobile);
  if (!eligible.length) return notice("Select an eligible unit first",true);
  if (op===1) {
    armed=null;
    send(op,eligible);
  } else armed=armed?.op===op && armed.option===option?null:{op,option};
  menu();
}
function send(op,items=[],point={x:0,z:0},target=-1,option=0) {
  if (!active() || (op!==7 && !items.length) || !items.every(own)) return;
  const ids=items.map(u=>u.id);
  const order={op,ids,target,option,x:clamp(point.x,0,WORLD),z:clamp(point.z,0,WORLD)};
  requests=requests.then(async()=>{
    if (!active() || ids.some(id=>!frame.units.has(id) || !own(frame.units.get(id)))) {
      return notice("Order canceled. Unit unavailable.",true);
    }
    try {
      const reply=await request("order",{
        method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(order)
      });
      if (!reply.ok) throw Error(reply.error || "Order refused.");
      const title=op===5 || op===4?names[option]:commands[op][0];
      notice(title+" order sent");
      for (const id of ids) {
        if (op===1) markers.delete(id);
        else if (op!==5) markers.set(id,{...order,tick:frame.tick});
      }
    } catch (error) {
      notice("Order failed. "+error.message,true);
    }
  });
}
function siteAt(point,role) {
  if (point.x<5 || point.z<5 || point.x>2043 || point.z>2043) return null;
  const structures=Array.from(frame.units.values()).filter(u=>u.role>=12);
  if (role===15) {
    const mass=layout.resources.filter(r=>r.type==="Mass" && distance(r,point)<=14);
    mass.sort((a,b)=>distance(a,point)-distance(b,point));
    return mass.find(r=>!structures.some(u=>u.role===15 && distance(u,r)<1)) || null;
  }
  return structures.some(u=>distance(u,point)<=9)?null:point;
}
function execute(p,hit) {
  if (!active()) return;
  const items=chosen().filter(own);
  const friendly=hit && frame.armies.get(hit.army).team===player().team;
  const op=armed?.op ?? (!items.some(mobile) && items.some(factory)?6:hit?(friendly?8:3):0);
  const option=armed?.option ?? 0;
  let point=world(p),target=-1;
  if (point.x<0 || point.z<0 || point.x>WORLD || point.z>WORLD) return notice("Choose a point inside the field",true);
  let units=items.filter(op===6?factory:op===4?canBuild:mobile);
  if (op===4) {
    point=siteAt(point,option);
    if (!point) return notice(option===15?"Choose an open mass node":"Choose a clear site",true);
    units=units.slice(0,1);
  } else if (op===8) {
    if (!friendly) return notice("Choose a friendly unit to guard",true);
    target=hit.id;
    units=units.filter(u=>u.id!==target);
  } else if (op===3 && hit && !friendly) {
    target=hit.id;
    point=hit;
  }
  if (!units.length) return notice("Select a unit for this order",true);
  send(op,units,point,target,option);
  armed=null;
  menu();
}

function point(e) {
  const bounds=field.getBoundingClientRect();
  return {x:e.clientX-bounds.left,y:e.clientY-bounds.top};
}
function unitAt(p) {
  let best=null, d=Infinity;
  for (const u of frame.units.values()) {
    const q=project(position(u));
    const difference=Math.hypot(q.x-p.x,q.y-p.y);
    if (difference<d && difference<Math.max(9,sizes[u.role]*camera.scale*.51)) {
      d=difference;
      best=u;
    }
  }
  return best;
}
function chooseBox(first,last,add) {
  const inBox = Array.from(frame.units.values()).filter(u=>{
    const p=project(position(u));
    return own(u) && (p.x-first.x)*(p.x-last.x)<=0 && (p.y-first.y)*(p.y-last.y)<=0;
  });
  const units=inBox.some(mobile)?inBox.filter(mobile):inBox;
  choose(add?[...chosen().filter(own),...units]:units);
}
function interact(p,shift,right) {
  const hit=unitAt(p);
  if (right || armed) return execute(p,hit);
  if (!hit) {
    if (!shift) choose([]);
  } else if (shift && own(hit)) {
    const list=chosen().filter(own);
    choose(selection.has(hit.id)?list.filter(u=>u.id!==hit.id):[...list,hit]);
  } else choose([hit]);
}
function pinch() {
  const [a,b]=Array.from(touches.values());
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,distance:Math.max(2,Math.hypot(a.x-b.x,a.y-b.y))};
}
field.addEventListener("pointerdown",e=>{
  if (!frame?.armies.size) return;
  e.preventDefault();
  field.focus({preventScroll:true});
  field.setPointerCapture(e.pointerId);
  const p=point(e);
  if (e.pointerType==="touch") touches.set(e.pointerId,p);
  if (touches.size>1) {
    drag={type:"pinch",last:pinch()};
    return;
  }
  const type=space || e.button===1 || (e.pointerType==="touch" && !armed) ? "pan" : e.button===2?"order":"box";
  drag={type,button:e.button,first:p,last:p};
  field.toggleAttribute("data-pan",type==="pan");
});
field.addEventListener("pointermove",e=>{
  const p=point(e);
  lastPointer=p;
  if (!drag) return;
  if (touches.has(e.pointerId)) touches.set(e.pointerId,p);
  if (drag.type==="pinch") {
    if (touches.size<2) return;
    const both=pinch();
    zoom(both.distance/drag.last.distance,both);
    drag.last=both;
    return;
  }
  if (drag.type==="pan") {
    camera.x+=(drag.last.x-p.x)/camera.scale;
    camera.z+=(drag.last.y-p.y)/camera.scale;
    bound();
  }
  drag.last=p;
});
function endDrag(e) {
  touches.delete(e.pointerId);
  field.removeAttribute("data-pan");
  const current=drag;
  drag=null;
  if (!current || e.type!=="pointerup" || current.type==="pinch") return;
  const p=point(e);
  const moved=Math.hypot(p.x-current.first.x,p.y-current.first.y)>5;
  if (moved && current.type==="box" && !armed && !spectator()) chooseBox(current.first,p,e.shiftKey);
  else if ((!moved || armed) && current.button!==1 && !space) interact(p,e.shiftKey,current.type==="order");
}
field.addEventListener("pointerup",endDrag);
field.addEventListener("pointercancel",endDrag);
field.addEventListener("pointerleave",()=>{lastPointer=null;});
field.addEventListener("dblclick",e=>{
  if (!frame?.armies.size || armed) return;
  const hit=unitAt(point(e));
  if (hit && own(hit)) choose(player().units.filter(u=>{
    const p=project(u);
    return u.role===hit.role && p.x>=0 && p.x<=camera.width && p.y>=0 && p.y<=camera.height;
  }));
});
field.addEventListener("contextmenu",e=>e.preventDefault());
field.addEventListener("wheel",e=>{
  e.preventDefault();
  zoom(Math.exp(clamp(-e.deltaY*(e.deltaMode ? .08 : .002),-.75,.75)),point(e));
},{passive:false});
function mapPoint(e) {
  const rect=radar.getBoundingClientRect();
  const p={x:(e.clientX-rect.left)*WORLD/rect.width,z:(e.clientY-rect.top)*WORLD/rect.height};
  center(p,Math.max(camera.scale,camera.min*3));
}
radar.addEventListener("pointerdown",e=>{
  radar.setPointerCapture(e.pointerId);
  mapPoint(e);
});
radar.addEventListener("pointermove",e=>{if (radar.hasPointerCapture(e.pointerId)) mapPoint(e);});
$("#fit").onclick=fit;
$("#home").onclick=()=>{if (layout) centerHome();};
$("#out").onclick=()=>zoom(.67);
$("#in").onclick=()=>zoom(1.5);
$("#clear").onclick=()=>choose([]);
$("#auto").onclick=()=>{
  if (spectator()) {
    following=!following;
    if (following) followAction();
    dashboard();
  } else send(7,[],undefined,-1,player().auto?0:1);
};
$("#help").onclick=()=>$("#guide").showModal();
$("#stats").onclick=()=>{$("#report").showModal();report();};
$("#dismiss").onclick=()=>{$("#status").hidden=true;};
$("#full").hidden=!document.fullscreenEnabled;
$("#full").onclick=async()=>{
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { notice("Fullscreen unavailable",true); }
};
let previousGroup;
function recall(number) {
  const units=(groups.get(number)||[]).map(id=>frame.units.get(id)).filter(Boolean);
  if (!units.length) return notice("Group "+number+" is empty");
  choose(units);
  if (previousGroup?.number===number && performance.now()-previousGroup.at<460) centerHome();
  previousGroup={number,at:performance.now()};
}
function saveGroup(number) {
  const ids=chosen().filter(own).map(u=>u.id);
  if (ids.length) groups.set(number,ids);
  else groups.delete(number);
  const toolbar=$("#groups");
  toolbar.replaceChildren();
  for (const key of Array.from(groups.keys()).sort()) {
    const b=button("Recall group "+key,()=>recall(key));
    b.append(key+" · "+groups.get(key).length);
    toolbar.append(b);
  }
  notice(ids.length?"Group "+number+" saved":"Group "+number+" cleared");
}
document.addEventListener("keydown",e=>{
  if (e.key==="Tab" && !$("#guide").open && frame?.armies.size) {
    e.preventDefault();
    if (e.repeat) return;
    if ($("#report").open) $("#report").close();
    else $("#stats").click();
    return;
  }
  if ($("dialog[open]") || e.altKey || !frame?.armies.size) return;
  const key=e.key.toUpperCase();
  if (/^[0-9]$/.test(key) && !spectator()) {
    e.preventDefault();
    if (!e.repeat) {
      if (e.ctrlKey || e.metaKey) saveGroup(key);
      else recall(key);
    }
    return;
  }
  if (e.ctrlKey || e.metaKey) return;
  if (key.startsWith("ARROW")) {
    e.preventDefault();
    keys.add(key);
    return;
  }
  if (key===" ") {
    e.preventDefault();
    space=true;
    return;
  }
  if (e.repeat) return;
  if (key==="ESCAPE") {
    if (armed) {armed=null;menu();}
    else choose([]);
  }
  if (key==="?" || key==="H") $("#help").click();
  if (key==="O") fit();
  if (key==="HOME") {e.preventDefault();centerHome();}
  if (key==="=" || key==="+") zoom(1.5);
  if (key==="-") zoom(.67);
  for (const [,shortcut,roles] of quick) if (shortcut===key) cycle(roles);
  const op=commands.findIndex(([,shortcut])=>shortcut===key);
  if (op>=0) arm(op);
});
document.addEventListener("keyup",e=>{
  if (e.key===" ") space=false;
  keys.delete(e.key.toUpperCase());
});
window.addEventListener("blur",()=>{
  keys.clear();touches.clear();drag=null;space=false;
  field.removeAttribute("data-pan");
});

function overlays() {
  const g=screen;
  for (const unit of chosen()) {
    const p=project(position(unit));
    if (selection.size===1 && reach[unit.role] && camera.scale>.65) {
      g.setLineDash([6,8]);
      ring(g,p.x,p.y,reach[unit.role]*camera.scale,1.5,color(unit)+"ae");
      if (unit.role===6) ring(g,p.x,p.y,44*camera.scale,1.5,"#ffae7099");
      g.setLineDash([]);
    }
    const marker=markers.get(unit.id);
    const priority=frame.units.get(unit.target);
    if (!marker && !priority) continue;
    const dest=project(priority || frame.units.get(marker.target) || marker);
    const paint=priority || marker.op===3?"#ff9679":"#89ebff";
    g.setLineDash([6,5]);
    line(g,p.x,p.y,dest.x,dest.y,1.7,paint);
    g.setLineDash([]);
    ring(g,dest.x,dest.y,8,2,paint);
    dot(g,dest.x,dest.y,2,paint);
  }
  if (drag?.type==="box" && !armed) {
    const x=drag.first.x,y=drag.first.y,w=drag.last.x-x,h=drag.last.y-y;
    box(g,x,y,w,h,"#61c9fa25");
    g.strokeStyle=colors.own;
    g.lineWidth=1;
    g.strokeRect(x,y,w,h);
  }
  if (armed?.op===4 && lastPointer) {
    const p=world(lastPointer),site=siteAt(p,armed.option);
    const {x,y}=project(site||p);
    const paint=site?"#8dfcae":"#ff775d";
    const size=Math.max(30,sizes[armed.option]*camera.scale);
    g.globalAlpha=.8;
    g.drawImage(sprite(armed.option,paint),x-size/2,y-size/2,size,size);
    g.globalAlpha=1;
    ring(g,x,y,size*.6,2,paint);
  }
}
let lastDraw=0;
function draw(now) {
  requestAnimationFrame(draw);
  if (now-lastDraw<15) return;
  if (keys.size) {
    const delta=Math.min(50,now-lastDraw)*.65/camera.scale;
    camera.x+=delta*(Number(keys.has("ARROWRIGHT"))-Number(keys.has("ARROWLEFT")));
    camera.z+=delta*(Number(keys.has("ARROWDOWN"))-Number(keys.has("ARROWUP")));
    bound();
  }
  lastDraw=now;
  landscape();
  if (frame?.units.size) {
    for (const u of frame.units.values()) if (!mobile(u)) drawUnit(u);
    for (const u of frame.units.values()) if (mobile(u) && !isAir(u)) drawUnit(u);
    for (const u of frame.units.values()) if (isAir(u)) drawUnit(u);
    overlays();
    drawCombat();
  }
  minimap();
}
async function load() {
  try {
    terrain.src="highplain.png";
    const [map]=await Promise.all([request("highplain.json"),terrain.decode()]);
    if (map.size!==WORLD || map.starts.length!==16) throw Error("Wrong battlefield.");
    layout=map;
    poll();
  } catch (error) {
    annotate("#state","Map unavailable");
    annotate("#detail",error.message+" Retrying…");
    setTimeout(load,3000);
  }
}
window.addEventListener("resize",resize);
resize();
requestAnimationFrame(draw);
load();
