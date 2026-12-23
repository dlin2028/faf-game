import * as T from './three.module.js';

// The observation stream has per-army health and visibility, but no projectile
// transforms. Draw a short trail and sparks only for an observed hit.
export function combat(scene, colors) {
  const pool=[];
  const rod=new T.CylinderGeometry(.026,.026,1,6);
  const sphere=new T.IcosahedronGeometry(1,2);
  const chip=new T.IcosahedronGeometry(.055,0);
  const up=new T.Vector3(0,1,0);
  function instance(geometry, tint, position, seconds, motion) {
    const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({
      color:tint,transparent:true,depthWrite:false,toneMapped:false
    }));
    mesh.position.copy(position);
    scene.add(mesh);
    pool.push({mesh,life:seconds,duration:seconds,motion});
    return mesh;
  }
  function burst(pos, large) {
    instance(sphere,0xffe2a6,pos,large?1.1:.17,large?4:.43);
    const count=large?54:9;
    for(let n=0;n<count;n++) {
      const a=n*2.39996;
      const v=new T.Vector3(Math.sin(a),.5+(n%7)*.32,Math.cos(a)).multiplyScalar(large?4:2.4);
      const spark=instance(chip,n%2?0xff9a39:0xffffba,pos,large?1.8:.44,v);
      if(large) spark.scale.setScalar(2.7);
    }
  }
  function impact(to) {
    const point=to.mesh.position.clone();
    point.y+=to.kind==='scout' ? .27 : ['tank','skipper','mortar'].includes(to.kind) ? .36 : to.structure ? .45 : 1.32;
    burst(point,false);
    return point;
  }
  function hit(from,to,side) {
    const point=impact(to);
    // The high arc cannot be reconstructed from a single damage event.
    // Keep the impact and orient the carriage without drawing a flat ray.
    if(from.kind==='mortar') {
      const bearing=point.clone();
      bearing.y=from.mesh.position.y+.246;
      from.mesh.userData.turret.lookAt(bearing);
      return;
    }
    let muzzle;
    if(from.kind==='tank' || from.kind==='skipper' || from.kind==='sentry') {
      const {turret,barrel}=from.mesh.userData;
      turret.lookAt(point);
      const port=from.bp==='uel0106' ? new T.Vector3(.264,-.135,.39) :
        new T.Vector3(0,0,from.kind==='skipper' ? .3 : .82);
      muzzle=turret.localToWorld(port);
      if(from.bp==='uel0201') barrel.position.z=-.14;
    } else {
      const port=from.kind==='scout'?new T.Vector3(0,.34,.24):new T.Vector3(.58,1.15,.93);
      muzzle=from.mesh.localToWorld(port);
    }
    const delta=point.clone().sub(muzzle);
    const trail=instance(rod,colors[side],muzzle.lerp(point,.5),.2,0);
    trail.scale.y=delta.length();
    trail.quaternion.setFromUnitVectors(up,delta.normalize());
  }
  function step(dt) {
    for(let i=pool.length-1;i>=0;i--) {
      const item=pool[i], {mesh,motion,duration}=item;
      item.life-=dt;
      if(item.life<=0) {
        scene.remove(mesh);
        mesh.material.dispose();
        pool.splice(i,1);
        continue;
      }
      mesh.material.opacity=Math.min(1,1.45*item.life/duration);
      if(typeof motion==='number') {
        if(motion) mesh.scale.setScalar(motion*Math.sqrt(1-item.life/duration));
      } else {
        motion.y-=dt*12;
        mesh.position.addScaledVector(motion,dt);
      }
    }
  }
  return {hit,burst,impact,step};
}
