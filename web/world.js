import * as T from './three.module.js';

let seed = 3981;
const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
const {sin, cos, abs, max, min, PI} = Math;
let flat=false;
export const height = (x,z) => flat?12:Math.round(128*(12 + .6*cos(x/11)*sin(z/15)))/128;
const blend = (a,b,t) => a+(b-a)*t;
const smooth = t=>t*t*(3-2*t);
const randomTable = Float32Array.from({length:65536},random);
function noise(x,z) {
  const a=Math.floor(x), b=Math.floor(z);
  const sample = (i,j)=>randomTable[(i&255) + ((j&255)<<8)];
  const u=smooth(x-a), v=smooth(z-b);
  return blend(blend(sample(a,b),sample(a+1,b),u),blend(sample(a,b+1),sample(a+1,b+1),u),v);
}
const grove = (x,z)=> noise(.1*x,.1*z)*.73 + noise(.24*x,.24*z)*.27;
const path = (x,z) => abs(z-64+1.7*sin(x*.2)+sin(x*.54));
function groundTexture() {
  const surface=document.createElement('canvas');
  surface.width=surface.height=1536;
  const ctx=surface.getContext('2d');
  const data=ctx.createImageData(1536,1536);
  for (let y=0, k=0; y<1536; y++) for (let i=0; i<1536; i++) {
    const x=i/12,z=y/12;
    const mottling=noise(x*.48,z*.48)*.6+noise(x*1.6,z*1.6)*.25+random()*.15;
    const brush=grove(x,z);
    const trail=smooth(min(1,max(0,1.4-path(x,z)*.33+2*(mottling-.5))));
    const stone=abs(noise(x*.09,z*.09)-.5)*1.7;
    const light=.74+.36*mottling + (random()-.5)*.1 - brush*.28 + .024*cos((x+z)*11+noise(x,z));
    const grass = min(1,max(0,(brush*.83 + mottling*.4 - .24)*1.25));
    data.data[k++]=light*blend(177-grass*94 + stone*13,192,trail);
    data.data[k++]=light*blend(145-grass*28 + stone*17,156,trail);
    data.data[k++]=light*blend(94-grass*15 + stone*12,112,trail);
    data.data[k++]=255;
  }
  ctx.putImageData(data,0,0);
  const texture=new T.CanvasTexture(surface);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=8;
  return texture;
}

function scatter(scene,geometry,instances,shadows) {
  const mesh=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({flatShading:true}),instances.length);
  const obj=new T.Object3D();
  instances.forEach(([x,y,z,w,h,d,angle,color],i)=>{
    obj.position.set(x,y,z);
    obj.rotation.set(0,angle,0);
    obj.scale.set(w,h,d);
    obj.updateMatrix();
    mesh.setMatrixAt(i,obj.matrix);
    mesh.setColorAt(i,new T.Color(color));
  });
  mesh.castShadow=shadows;
  mesh.receiveShadow=true;
  scene.add(mesh);
  return mesh;
}
export function terrain(scene,extent=128) {
  flat=extent===256;
  const field=new T.PlaneGeometry(extent,extent,128,128);
  field.rotateX(-PI/2);
  const p=field.attributes.position;
  for(let i=0;i<p.count;i++) p.setY(i,height(p.getX(i)+extent/2,p.getZ(i)+extent/2));
  field.computeVertexNormals();
  const surface=groundTexture();
  const ground=new T.Mesh(field,new T.MeshStandardMaterial({map:surface,roughness:1}));
  ground.position.set(extent/2,0,extent/2);
  ground.receiveShadow=true;
  scene.add(ground);
  // A cut edge marks the exact simulation boundary.
  const ledge=new T.Mesh(new T.BoxGeometry(extent,10,extent),new T.MeshStandardMaterial({color:0x564739}));
  ledge.position.set(extent/2,6.28,extent/2);
  scene.add(ledge);
  const forest=[],stones=[],bushes=[],trunks=[],grass=[];
  const tint=palette=>palette[Math.floor(random()*palette.length)];
  const spruce=[0x244b40,0x355844,0x204035,0x395944,0x415c40];
  for(let i=0;i<22000;i++) {
    const x=random()*extent,z=random()*extent,y=height(x,z);
    const size=.3+.7*random(), a=random()*PI*2;
    if(flat && Math.min(abs(x-76.5),abs(x-180.5))<11 && abs(z-23.5-30*Math.round((z-23.5)/30))<9) continue;
    if(path(x,z)<2.1 && random()<.94) continue;
    const cover=grove(x,z);
    if((cover>.67 || (z<61 && z>56 && x<31 && x>20)) && random()<.55 && abs(z-64)>3.5) {
      const h=size*2.45;
      trunks.push([x,y+h*.26,z,h*.064,h*.62,h*.064,a,0x4a362d]);
      for(let tier=0;tier<3;tier++) {
        const r=h*(.29-.05*tier);
        forest.push([x,y+h*(.43+.18*tier),z,r,.57*h,r,a+tier,tint(spruce)]);
      }
    } else if(cover>.5 && random()<.15) {
      bushes.push([x,y+.08,z,.36*size,.34*size,.41*size,a,tint([0xc5703a,0xb69a46,0x657637,0x818c47])]);
    } else if(random()<.11) {
      const s=abs(z-64)>5 && cover<.26 ? size*1.13 : size*.19;
      stones.push([x,y,z,s,s*.64,s*1.4,a,tint([0x696969,0x837f73,0x625b55,0x938778])]);
    } else {
      grass.push([x,y+.04*size,z,.068*size,.21*size,.046*size,a,tint([0xacb358,0x67753d,0xb29447,0xe6cb76])]);
    }
  }
  for(let i=0;i<240;i++) {
    const x=random()*extent, z=random()*extent;
    if(flat && Math.min(abs(x-76.5),abs(x-180.5))<14) continue;
    if(abs(z-64)<5) continue;
    for(let j=0;j<10;j++) {
      const xx=x+random()*3, zz=z+random()*2;
      const s=random()**2*.47+.035;
      stones.push([xx,height(xx,zz),zz,s*1.4,s*.84,s,random()*3,tint([0x7c776e,0x72645c,0x8a8076])]);
    }
  }
  const scenery=[
    scatter(scene,new T.CylinderGeometry(.8,1,1,5),trunks,true),
    scatter(scene,new T.ConeGeometry(1,1,7),forest,true),
    scatter(scene,new T.DodecahedronGeometry(1),stones,true),
    scatter(scene,new T.IcosahedronGeometry(1),bushes,true),
  ];
  scatter(scene,new T.ConeGeometry(1,1,3),grass,false);
  // The forest is decorative. Clear it only after observing a new site,
  // so the ground never reveals hidden construction to the other player.
  const removed=new T.Matrix4().makeScale(0,0,0);
  ground.userData.clearSite=(x,z,radius)=>{
    for(const mesh of scenery) {
      const matrix=mesh.instanceMatrix;
      let changed=false;
      for(let i=0;i<mesh.count;i++) {
        const offset=i*16;
        if(abs(matrix.array[offset+12]-x)>radius || abs(matrix.array[offset+14]-z)>radius) continue;
        mesh.setMatrixAt(i,removed);
        changed=true;
      }
      if(changed) matrix.needsUpdate=true;
    }
  };
  return ground;
}

const cube=new T.BoxGeometry();
const tube=new T.CylinderGeometry(1,1,1,10);
const mats=new Map();
function part(group,shape,color,x,y,z,w,h,d) {
  if(!mats.has(color)) mats.set(color,new T.MeshStandardMaterial({
    color,metalness:.34,roughness:.57,flatShading:true,
    emissive:color===0x83faff?0x2abbe9:0
  }));
  const item=new T.Mesh(shape,mats.get(color));
  item.position.set(x,y,z);
  item.scale.set(w,h,d);
  item.castShadow=true;
  item.receiveShadow=true;
  group.add(item);
  return item;
}
const box=(g,...args)=>part(g,cube,...args);
const axle=(g,...args)=>part(g,tube,...args);
export function marshal(team) {
  const root=new T.Group(), body=new T.Group();
  root.add(body);
  const dark=0x24303c, steel=0x667580, white=0xe5e6d5, visor=0x83faff, amber=0xef992d;
  const legs=[];
  for(const side of [-1,1]) {
    const leg=new T.Group();
    legs.push(leg);
    root.add(leg);
    leg.position.set(.235*side,0,0);
    box(leg,dark,0,.09,.05,.34,.18,.52);
    box(leg,steel,0,.16,.13,.32,.12,.37);
    box(leg,dark,0,.45,0,.19,.52,.23);
    box(leg,white,0,.36,.105,.28,.32,.19).rotation.x=-.17;
    box(leg,team,0,.415,.198,.16,.058,.024);
    box(leg,dark,0,.61,.03,.26,.2,.31);
    axle(leg,steel,side*.14,.61,.03,.089,.05,.089).rotation.z=PI/2;
    box(leg,steel,0,.79,-.04,.21,.32,.22).rotation.x=-.19;
    box(leg,team,side*.08,.81,-.046,.19,.24,.28);
    box(body,dark,side*.48,1.43,0,.32,.49,.37);
    box(body,team,side*.57,1.57,-.024,.4,.33,.62);
    box(body,white,side*.56,1.735,-.084,.28,.057,.45);
    box(body,amber,side*.61,1.59,.292,.21,.055,.012);
    axle(body,steel,side*.57,1.28,.015,.16,.3,.16).rotation.z=PI/2;
    box(body,dark,side*.58,1.08,.13,.28,.32,.46);
    box(body,white,side*.58,1.135,.24,.31,.31,.23);
    box(body,steel,side*.23,1.49,-.36,.28,.68,.28);
    for(let j=0;j<3;j++) box(body,dark,side*.24,1.67-j*.09,-.504,.2,.04,.03);
  }
  box(body,dark,0,1,0,.58,.22,.39);
  axle(body,steel,0,1.16,0,.27,.27,.27);
  box(body,dark,0,1.43,0,.72,.47,.52);
  box(body,white,0,1.5,.17,.69,.35,.31).rotation.x=.22;
  box(body,team,0,1.465,.343,.27,.21,.06).rotation.x=.18;
  box(body,visor,0,1.48,.382,.15,.034,.033);
  box(body,steel,0,1.59,-.09,.81,.19,.34);
  box(body,dark,0,1.807,.06,.34,.26,.35);
  box(body,team,0,1.929,.035,.37,.088,.37);
  box(body,visor,0,1.837,.244,.268,.058,.039);
  axle(body,dark,-.324,1.991,-.34,.018,.53,.018);
  for(const x of [.51,.65]) {
    axle(body,dark,x,1.15,.61,.068,.58,.068).rotation.x=PI/2;
    axle(body,steel,x,1.15,.9,.08,.12,.08).rotation.x=PI/2;
    axle(body,visor,x,1.15,.968,.045,.02,.045).rotation.x=PI/2;
  }
  for(const x of [-.49,-.65]) box(body,steel,x,1.04,.42,.092,.108,.22);
  root.userData={legs,body,walk:0};
  return root;
}

export function ring(radius,thickness,tint,start=0,arc=PI*2) {
  const mesh = new T.Mesh(new T.RingGeometry(radius-thickness,radius,72,1,start,arc),
    new T.MeshBasicMaterial({color:tint,side:T.DoubleSide,transparent:true,opacity:.93,depthWrite:false}));
  mesh.rotation.x=-PI/2;
  return mesh;
}

export function dynamo(team) {
  const chassis=new T.Group();
  const dark=0x273541, tile=0xcfdbce, steel=0x526373;
  box(chassis,dark,0,.07,0,1.65,.16,1.65);
  box(chassis,steel,0,.17,0,1.48,.09,1.48);
  for(const x of [-.59,.59]) for(const z of [-.59,.59]) {
    box(chassis,dark,x,.42,z,.31,.59,.31);
    box(chassis,team,x,.68,z,.31,.09,.31);
    box(chassis,tile,x,.76,z,.32,.07,.32);
  }
  axle(chassis,dark,0,.3,0,.62,.18,.62);
  axle(chassis,0x83faff,0,.54,0,.47,.35,.47);
  for(const y of [.43,.56,.69]) axle(chassis,steel,0,y,0,.52,.055,.52);
  axle(chassis,team,0,.785,0,.58,.13,.58);
  axle(chassis,dark,0,.88,0,.5,.1,.5);
  const fan=new T.Group();
  for(let i=0;i<8;i++) {
    const a=i*PI/4;
    box(fan,steel,.275*sin(a),.935,.275*cos(a),.095,.035,.28).rotation.y=a;
  }
  axle(fan,tile,0,.95,0,.135,.09,.135);
  chassis.add(fan);
  chassis.userData={fan};
  return chassis;
}

// A raised assembly cradle, a travelling overhead tool and two open exits.
export function foundry(team) {
  const root=new T.Group(), gantry=new T.Group(), head=new T.Group();
  const base=0x202c35, steel=0x495967, tile=0xbec6bd, cap=0xe0e4d5, amber=0xffab3c;
  box(root,base,0,.025,0,5.4,.14,5.25);
  for(const side of [-1,1]) {
    const ramp=box(root,steel,1.86*side,.235,0,1.65,.14,2.55);
    ramp.rotation.z=-side*.27;
    for(let j=-3;j<=3;j++) {
      const line=box(root,j===0?team:base,1.86*side,.31,j*.29,1.65,.015,.062);
      line.rotation.z=-side*.27;
    }
    box(root,steel,0,.21,side*1.96,5.42,.27,1.15);
    box(root,base,0,.415,side*1.79,4.7,.25,.57);
    box(root,team,0,.565,side*1.72,4.91,.06,.12);
    box(root,tile,0,.67,side*1.94,4.76,.1,.15);
    for(const end of [-1,1]) {
      const x=end*2.11,z=side*2.07;
      box(root,base,x,.62,z,.91,.84,.98);
      box(root,tile,x,.94,z,.98,.4,1);
      box(root,team,x,1.2,z,.91,.15,.93);
      box(root,base,x,1.3,z,.68,.08,.61);
      for(let j=-2;j<=2;j++) box(root,steel,x+j*.123,1.35,z,.061,.06,.5);
      box(root,0x83faff,x,.94,z+side*.51,.47,.066,.025);
      for(let j=-1;j<=1;j++) box(root,amber,x+j*.19,.54,z+side*.5,.095,.25,.025).rotation.z=-.3;
    }
    for(let i=-3;i<=3;i++) {
      box(root,steel,i*.42,.425,side*2.34,.37,.23,.42);
      box(root,i===0?team:tile,i*.42,.56,side*2.35,.35,.055,.36);
    }
    const post=new T.Group();
    gantry.add(post);
    post.position.set(0,.64,side*1.81);
    box(post,base,0,.18,0,.86,.39,.61);
    box(post,steel,0,.9,0,.44,1.5,.42);
    box(post,cap,0,1.18,side*.1,.52,.96,.51);
    box(post,team,0,1.81,0,.54,.37,.58);
    box(post,base,0,1.2,side*.37,.17,.59,.055);
    box(post,0x83faff,0,1.21,side*.4,.07,.33,.018);
  }
  box(root,base,0,.245,0,2.22,.45,2.68);
  for(let i=-3;i<=3;i++) box(root,steel,i*.305,.48,0,.285,.06,2.57);
  axle(root,tile,0,.54,0,.97,.065,.97);
  axle(root,base,0,.585,0,.79,.03,.79);
  for(const side of [-1,1]) box(root,amber,side*.95,.56,0,.057,.02,1.73);
  for(const x of [-.17,.17]) box(gantry,steel,x,2.41,0,.15,.16,3.6);
  box(head,base,0,2.4,0,.69,.5,.62);
  box(head,team,0,2.64,0,.74,.13,.69);
  box(head,cap,0,2.745,0,.57,.1,.42);
  axle(head,steel,0,2.01,0,.19,.28,.19);
  axle(head,0x83faff,0,1.83,0,.12,.12,.12);
  gantry.add(head);
  root.add(gantry);
  root.userData={gantry,head};
  return root;
}

export function fitter(team,hover) {
  const root=new T.Group(), body=new T.Group();
  const steel=0x536573, base=0x1a252f, ivory=0xe8e2cc;
  root.add(body);
  for(const side of [-1,1]) {
    box(root,base,side*.277,.143,0,.205,.249,.79);
    box(root,team,side*.27,.28,0,.234,.08,.71);
    for(let i=-1;i<=1;i++)
      axle(root,hover?0x83faff:steel,side*.376,.134,i*.245,.094,.035,.094).rotation.z=PI/2;
  }
  box(body,steel,0,.265,0,.48,.28,.71);
  box(body,ivory,0,.382,.07,.47,.147,.51);
  box(body,0x83faff,0,.354,.34,.31,.074,.047);
  axle(body,base,0,.469,-.07,.195,.073,.195);
  axle(body,team,0,.529,-.07,.165,.085,.165);
  box(body,steel,0,.64,.014,.092,.14,.36).rotation.x=-.53;
  box(body,ivory,0,.73,.296,.16,.14,.38).rotation.x=.21;
  box(body,0x83faff,0,.684,.499,.097,.071,.072);
  root.userData={body,legs:[],walk:0};
  return root;
}

export function kite(team,hover) {
  const root=new T.Group(), body=new T.Group(), dish=new T.Group();
  const steel=0x52616e, black=0x142330, lens=0x83faff;
  root.add(body);
  for(const side of [-1,1]) {
    const nacelle=new T.Group();
    body.add(nacelle);
    nacelle.position.set(side*.175,.105,-.05);
    nacelle.rotation.y=-side*.137;
    box(nacelle,black,0,0,0,.123,.14,.53);
    box(nacelle,team,0,.079,0,.134,.04,.5);
    if(hover) box(nacelle,lens,0,-.079,0,.106,.027,.38);
    else for(const z of [-.178,.178])
      axle(nacelle,steel,0,-.02,z,.091,.14,.091).rotation.z=PI/2;
  }
  box(body,team,0,.175,0,.25,.135,.61);
  box(body,steel,0,.25,-.04,.213,.093,.29);
  box(body,lens,0,.19,.311,.14,.053,.027);
  axle(body,black,0,.31,-.095,.043,.124,.043);
  dish.position.set(0,.375,-.095);
  box(dish,0xe9e3d8,0,0,0,.331,.086,.04);
  box(dish,lens,0,0,.021,.272,.04,.013);
  body.add(dish);
  root.userData={body,legs:[],walk:0,dish};
  return root;
}

export function skipper(team,aeon) {
  const root=new T.Group(), body=new T.Group(), turret=new T.Group();
  const legs=[], shell=0x465b72, joint=0x142330;
  root.add(body);
  body.add(turret);
  for(const side of [-1,1]) {
    const leg=new T.Group();
    root.add(leg);
    legs.push(leg);
    leg.position.x=side*.17;
    box(leg,joint,0,.055,.045,.15,.11,.32);
    box(leg,shell,0,.18,0,.12,.27,.13).rotation.x=.27;
    box(leg,team,0,.225,.065,.16,.13,.11);
  }
  box(body,shell,0,.342,0,.42,.19,.35);
  turret.position.y=.475;
  axle(turret,team,0,0,0,.22,.175,.22);
  box(turret,joint,0,.025,.205,.24,.125,.18);
  box(turret,0xaefaff,0,.025,.3,.166,.045,.02);
  if(!aeon) {
    for(const x of [-.264,.264]) {
      box(turret,joint,x,-.084,0,.116,.157,.14);
      box(turret,team,x,-.04,-.02,.135,.106,.21);
      box(turret,shell,x,-.135,.13,.116,.115,.35);
      box(turret,joint,x,-.135,.322,.082,.08,.12);
      box(turret,0xaefaff,x,-.135,.383,.047,.036,.014);
    }
  }
  root.userData={body,turret,legs,walk:0};
  return root;
}

export function volley(team) {
  const root=new T.Group(), body=new T.Group(), turret=new T.Group(), cradle=new T.Group();
  const steel=0x465967, black=0x182736, trim=0xe1e2d6, lens=0xaefaff;
  root.add(body);
  box(body,steel,0,.115,0,.46,.18,.59);
  for(const side of [-1,1]) {
    const x=side*.23;
    box(body,black,x,.089,0,.127,.165,.635);
    for(const z of [-.2,0,.2]) axle(body,steel,x,.087,z,.082,.147,.082).rotation.z=PI/2;
    box(body,team,x,.178,0,.154,.056,.59);
    box(body,trim,x,.21,.182,.115,.015,.088);
  }
  box(body,team,0,.202,.193,.29,.074,.195).rotation.x=.16;
  box(body,lens,0,.146,.299,.156,.035,.018);
  turret.position.set(0,.246,-.09);
  body.add(turret);
  axle(turret,black,0,-.035,0,.182,.06,.182);
  for(const x of [-.12,.12]) box(turret,team,x,.034,0,.085,.145,.215);
  turret.add(cradle);
  cradle.rotation.x=-Math.PI*.31;
  for(const [z,length,radius,finish] of [[.046,.26,.085,steel],[.243,.16,.063,trim],
                                         [.39,.14,.056,black],[.482,.085,.079,team],[.527,.01,.06,black]]) {
    axle(cradle,finish,0,0,z,radius,length,radius).rotation.x=Math.PI/2;
  }
  root.userData={body,turret,legs:[],walk:0};
  return root;
}

export function lance(team,hover) {
  const root=new T.Group(), body=new T.Group();
  const armor=0x425565, charcoal=0x172430, light=0xaefaff;
  root.add(body);
  for(const x of [-.275,.275]) {
    box(body,charcoal,x,.11,0,.176,.216,.81);
    box(body,team,x,.225,0,.195,.066,.83);
    if(hover) {
      box(body,light,x,.012,0,.13,.06,.69);
    } else {
      for(const z of [-.28,-.093,.093,.28])
        axle(body,armor,x,.104,z,.089,.19,.089).rotation.z=PI/2;
    }
  }
  box(body,armor,0,.21,-.03,.44,.22,.78);
  box(body,team,0,.285,.275,.4,.09,.25).rotation.x=.21;
  axle(body,charcoal,0,.318,-.065,.24,.07,.24);
  const turret=new T.Group(), barrel=new T.Group();
  turret.position.set(0,.39,-.065);
  body.add(turret);
  turret.add(barrel);
  axle(turret,team,0,.007,0,.195,.122,.195);
  box(turret,light,0,.031,.184,.166,.033,.043);
  axle(barrel,armor,0,0,.438,.046,.59,.046).rotation.x=PI/2;
  box(barrel,charcoal,0,0,.722,.136,.111,.19);
  root.userData={body,turret,barrel,legs:[],walk:0};
  return root;
}

export function sentry(team) {
  const root=new T.Group(), turret=new T.Group();
  const steel=0x596b74, joint=0x233644, ceramic=0xd1d5cb;
  axle(root,0x242e37,0,.12,0,.57,.26,.57);
  axle(root,team,0,.295,0,.5,.1,.5);
  axle(root,steel,0,.48,0,.37,.27,.37);
  turret.position.y=.715;
  root.add(turret);
  box(turret,ceramic,0,0,0,.57,.29,.66);
  box(turret,team,0,.175,0,.39,.09,.53);
  for(const x of [-.15,.15]) {
    axle(turret,joint,x,0,.49,.086,.66,.086).rotation.x=PI/2;
    axle(turret,team,x,0,.68,.096,.12,.096).rotation.x=PI/2;
    axle(turret,0xaefaff,x,0,.82,.05,.02,.05).rotation.x=PI/2;
  }
  root.userData={turret};
  return root;
}


export function beacon(team) {
  const mast=new T.Group(), dish=new T.Group();
  const steel=0x465a67, graphite=0x1e303a, ceramic=0xe5e8df;
  axle(mast,graphite,0,.11,0,.54,.23,.54);
  axle(mast,team,0,.25,0,.47,.095,.47);
  axle(mast,steel,0,.51,0,.19,.48,.19);
  axle(mast,ceramic,0,.78,0,.23,.12,.23);
  axle(mast,graphite,0,.9,0,.11,.13,.11);
  for(let i=0;i<4;i++) {
    const brace=new T.Group();
    brace.rotation.y=i*PI/2;
    box(brace,steel,0,.46,.276,.135,.52,.125).rotation.x=-.52;
    box(brace,team,0,.33,.392,.16,.11,.13);
    mast.add(brace);
  }
  dish.position.y=1.1;
  box(dish,graphite,0,-.08,-.075,.28,.26,.2);
  for(let i=-2;i<=2;i++) {
    const panel=new T.Group();
    panel.position.set(.21*i,0,.028*i*i);
    panel.rotation.y=-i*.25;
    panel.rotation.x=-.37;
    const h=.44-.042*i*i;
    box(panel,ceramic,0,0,0,.206,h,.065);
    box(panel,team,0,0,-.043,.18,h-.035,.033);
    box(panel,0x83faff,0,0,.038,.195,.036,.015);
    dish.add(panel);
  }
  axle(dish,graphite,0,.055,.18,.021,.42,.021).rotation.x=PI/2-.37;
  axle(dish,0x83faff,0,.136,.378,.049,.078,.049).rotation.x=PI/2-.37;
  mast.add(dish);
  mast.userData={dish};
  return mast;
}

export function watchtower(team) {
  const root=new T.Group(),steel=0x455562,base=0x192b36,ivory=0xdedbcc;
  axle(root,base,0,.12,0,.56,.25,.56);
  axle(root,team,0,.29,0,.49,.1,.49);
  axle(root,steel,0,.56,0,.33,.46,.33);
  axle(root,ivory,0,.76,0,.38,.095,.38);
  axle(root,base,0,.88,0,.3,.18,.3);
  for(const side of [-1,1]) {
    const pod=new T.Group();
    pod.position.set(side*.24,.98,.05);
    pod.rotation.x=-PI*.29;
    box(pod,team,0,0,0,.28,.29,.6);
    box(pod,steel,0,0,.29,.24,.245,.11);
    for(const x of [-.059,.059]) {
      axle(pod,ivory,x,0,.477,.046,.37,.046).rotation.x=PI/2;
      axle(pod,base,x,0,.653,.057,.063,.057).rotation.x=PI/2;
    }
    root.add(pod);
  }
  box(root,0x8afffa,0,1.135,-.12,.16,.058,.21);
  return root;
}

export function pump(team) {
  const root=new T.Group(),steel=0x40515a,dark=0x1c2b33,silver=0xe4e1cb;
  axle(root,dark,0,.09,0,.74,.18,.74);
  axle(root,team,0,.22,0,.63,.12,.63);
  for(const x of [-.39,.39]) {
    box(root,steel,x,.64,0,.19,.87,.44);
    box(root,silver,x,.9,0,.21,.29,.49);
    box(root,team,x,1.1,0,.21,.11,.5);
  }
  box(root,dark,0,1.23,0,1.12,.18,.54);
  const piston=new T.Group();
  axle(piston,silver,0,1.04,0,.114,.95,.114);
  axle(piston,team,0,1.55,0,.23,.17,.23);
  axle(piston,0x83faff,0,.64,0,.27,.25,.27);
  axle(piston,steel,0,.48,0,.32,.14,.32);
  root.add(piston);
  root.userData.piston=piston;
  return root;
}

export function deposit(x,z) {
  const root=new T.Group();
  root.position.set(x,12.035,z);
  const light=0xd6ff53;
  const rim=ring(1.24,.115,light);
  rim.material.toneMapped=false;
  root.add(rim);
  for(const sign of [-1,1]) {
    const arm=ring(.92,.15,light,sign*PI/2-.86,1.72);
    root.add(arm);
  }
  const stone=new T.Mesh(new T.OctahedronGeometry(.37),
    new T.MeshStandardMaterial({color:0xb4da33,emissive:0x51680d,flatShading:true}));
  stone.position.y=.37;
  root.add(stone);
  return root;
}


// Silhouettes remain upright when the camera rotates toward the map view.
const iconMaterials=new Map();
export function strategicIcon(kind,tint) {
  const key=kind+tint;
  if(!iconMaterials.has(key)) {
    const tile=document.createElement('canvas');
    tile.width=tile.height=96;
    const ctx=tile.getContext('2d');
    const paths={
      commander:'M48 5 89 29 80 72 48 91 16 72 7 29Z',
      factory:'M8 16H88V80H8Z',
      skipper:'M48 6 90 48 48 90 6 48Z',
      mortar:'M8 18H88V78H8Z',
      tank:'M7 28 48 10 89 28V76H7Z',
      scout:'M48 5 90 85 48 69 6 85Z',
      contact:'M48 6 90 48 48 90 6 48Z',
      engineer:'M8 48 48 8 88 48 48 88Z',
      beacon:'M48 5A43 43 0 1 0 48 91A43 43 0 1 0 48 5Z',
      generator:'M15 12H81V84H15Z',
      watchtower:'M48 5 91 60 74 85H22L5 60Z',
      sentry:'M48 6 92 84H4Z',
      pump:'M48 4 86 26V70L48 92 10 70V26Z'
    };
    const marks={
      commander:'M22 32 48 47 74 32V51L48 66 22 51Z',
      factory:'M22 31H74V64H61V45H35V64H22Z',
      skipper:'M26 43 48 26 70 43V56L48 41 26 56Z',
      mortar:'M22 61 58 25H72V39L36 67H22Z',
      tank:'M40 25H56V43H72V63H24V43H40Z',
      scout:'M48 28 61 55 48 50 35 55Z',
      contact:'M30 39Q30 26 48 26Q66 26 66 39L53 55H43V49L54 38H42V39ZM42 60H54V71H42Z',
      engineer:'M40 26H56V40H70V56H56V70H40V56H26V40H40Z',
      beacon:'M20 40H31A17 17 0 0 0 65 40H76A28 28 0 0 1 54 68V77H42V68A28 28 0 0 1 20 40ZM42 22H54V46H42Z',
      generator:'M50 20H69L52 42H68L35 77 42 54H29Z',
      watchtower:'M24 56 48 28 72 56V73L48 48 24 73Z',
      sentry:'M40 38H56V68H40Z',
      pump:'M34 36H62V61H34Z'
    };
    const shape=new Path2D(paths[kind]);
    ctx.fillStyle='#101e29';
    ctx.lineJoin='round';
    ctx.lineWidth=9;
    ctx.strokeStyle=ctx.fillStyle;
    ctx.stroke(shape);
    ctx.fillStyle='#'+tint.toString(16).padStart(6,'0');
    ctx.fill(shape);
    ctx.fillStyle='#102233';
    ctx.fill(new Path2D(marks[kind]));
    const map=new T.CanvasTexture(tile);
    map.colorSpace=T.SRGBColorSpace;
    iconMaterials.set(key,new T.SpriteMaterial({map,toneMapped:false,fog:false,depthTest:false,depthWrite:false}));
  }
  const icon=new T.Sprite(iconMaterials.get(key));
  icon.renderOrder=kind==='commander'?5:kind==='engineer'?4:3;
  return icon;
}
