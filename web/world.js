import * as T from './three.module.js';

let seed = 3981;
const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
const {sin, cos, abs, max, min, PI} = Math;
export const height = (x,z) => Math.round(128*(12 + .6*cos(x/11)*sin(z/15)))/128;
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
}
export function terrain(scene) {
  const field=new T.PlaneGeometry(128,128,128,128);
  field.rotateX(-PI/2);
  const p=field.attributes.position;
  for(let i=0;i<p.count;i++) p.setY(i,height(p.getX(i)+64,p.getZ(i)+64));
  field.computeVertexNormals();
  const surface=groundTexture();
  const ground=new T.Mesh(field,new T.MeshStandardMaterial({map:surface,roughness:1}));
  ground.position.set(64,0,64);
  ground.receiveShadow=true;
  scene.add(ground);
  // A cut edge marks the exact simulation boundary.
  const ledge=new T.Mesh(new T.BoxGeometry(128,10,128),new T.MeshStandardMaterial({color:0x564739}));
  ledge.position.set(64,6.28,64);
  scene.add(ledge);
  const forest=[],stones=[],bushes=[],trunks=[],grass=[];
  const tint=palette=>palette[Math.floor(random()*palette.length)];
  const spruce=[0x244b40,0x355844,0x204035,0x395944,0x415c40];
  for(let i=0;i<22000;i++) {
    const x=random()*128,z=random()*128,y=height(x,z);
    const size=.3+.7*random(), a=random()*PI*2;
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
    const x=random()*128, z=random()*128;
    if(abs(z-64)<5) continue;
    for(let j=0;j<10;j++) {
      const xx=x+random()*3, zz=z+random()*2;
      const s=random()**2*.47+.035;
      stones.push([xx,height(xx,zz),zz,s*1.4,s*.84,s,random()*3,tint([0x7c776e,0x72645c,0x8a8076])]);
    }
  }
  scatter(scene,new T.CylinderGeometry(.8,1,1,5),trunks,true);
  scatter(scene,new T.ConeGeometry(1,1,7),forest,true);
  scatter(scene,new T.DodecahedronGeometry(1),stones,true);
  scatter(scene,new T.IcosahedronGeometry(1),bushes,true);
  scatter(scene,new T.ConeGeometry(1,1,3),grass,false);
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

export function ring(radius,thickness,tint) {
  const mesh = new T.Mesh(new T.RingGeometry(radius-thickness,radius,72),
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
