import {v,Model,PI} from './kit.mjs';
import {clamp,ease,mix,spot,dt} from './drive.mjs';

// Run only on a closed result. No input, collision, timer or economics
// are advanced while staging the last shot.
export function beginEnding(g,cam,fx,profile){
 const c=g.car,miss=g.done==='missed'&&g.stage===1&&!g.demolition,wreck=g.done==='wrecked';
 const pos=cam.position.clone(),dir=cam.getWorldDirection(v());
 const focus=dir.multiplyScalar(clamp((pos.y-1)/Math.max(.12,-dir.y),4,65)).add(pos);
 const o=g.ending={age:0,duration:profile.steady?.94:miss?2.02:1.79,carry:0,tick:0,
   yaw:Math.atan2(c.z-pos.z,c.x-pos.x),pos,focus,fov:cam.fov,miss,wreck,steady:profile.steady,
   y:c.y,tilt:c.tilt};
 g.tow=null;g.tank.activeShot=null;g.heli.mark=null;
 g.rush=g.punch=0;g.rig.swing=0;
 fx.trails.reset();
 if(miss)return;
 if(wreck){
   const p=spot(c,1.48);
   c.damage=1;
   fx.on({kind:'blast',x:p.x,z:p.z},g);
   fx.scatter('piece',['#ec9825','#283134','#bdc7ba'],22,p.x,p.z,1.24,.56,7.8);
 }else{
   for(const i of [-1,1]){
     const p=spot(c,-1.7,i*.91);
     fx.dust(p.x,p.z,1.77);
   }
 }
 c.speed=c.steer=c.roll=c.pitch=0;
 g.heli.active=false;
}

export function cutStep(g,fx,elapsed){
 const o=g.ending,b=g.car;
 o.age=Math.min(o.duration,o.age+elapsed);
 if(!o.miss){
   const t=o.age;
   b.y=o.y*(1-ease(t/.46))+(o.wreck&&!o.steady?Math.max(0,t*3.27-7*t*t):0);
   b.tilt=mix(o.tilt,o.wreck?-.086:0,ease(t/.42));
   b.roll=o.wreck?-.18*ease(t/.51):0;
   b.pitch=o.steady?0:(o.wreck?.21:-.11)*Math.sin(t*13)*Math.exp(-t*3.7);
   o.carry+=elapsed;
   while(o.carry>=dt){
     o.carry-=dt;o.tick++;fx.animate();
     if(o.wreck&&o.tick%5===0){
       const q=spot(b,1.54,-.31);
       fx.dust(q.x,q.z,2.06,1.87,true);
       fx.bit('glow',q.x,1.45,q.z,1.5,1.8,1,'#ff8b16',0,1.1,0,0,.28,0);
       if(o.tick%15===0)fx.spark(q.x,q.z,9,1.11);
     }
   }
 }
 return o.age>=o.duration;
}

export function endingCamera(g,cam,blocks){
 const c=g.car,o=g.ending,ratio=innerWidth/innerHeight,portrait=ratio<1;
 const t=ease(o.age/o.duration),k=o.steady?0:ease(o.age/(o.duration*.86));
 cam.aspect=ratio;
 if(o.miss){
   // A clean cut across the harbour shows the ship leaving without the truck.
   cam.position.set(-103-k*4,15+k*2,portrait?2-k*2:-5-k*3);
   cam.lookAt(-120-5*k,1.6,-27);
   cam.fov=portrait?73:48;
   for(const item of blocks)item.obj.visible=true;
 }else{
   const a=o.yaw+(o.wreck?-.41:.23)*t;
   const d=o.wreck?(portrait?12:9.1):(portrait?11:7.9);
   const eye=v(c.x-Math.cos(a)*d,o.wreck?5.9:16.7,c.z-Math.sin(a)*d);
   cam.position.copy(o.pos).lerp(eye,k);
   cam.lookAt(o.focus.clone().lerp(v(c.x, .55,c.z),k));
   cam.fov=mix(o.fov,portrait?60:48,k);
   if(k>.02)for(const b of blocks){
     let blocked=false;
     for(let i=0;i<16;i++){
        const x=mix(cam.position.x,c.x,i/16),z=mix(cam.position.z,c.z,i/16);
        if(Math.abs(x-b.x)<b.w/2+.82&&Math.abs(z-b.z)<b.d/2+.82&&
           mix(cam.position.y,1,i/16)<b.h+1.05){blocked=true;break}
     }
     b.obj.visible=!blocked;
   }
 }
 cam.updateProjectionMatrix();cam.updateMatrixWorld();return cam;
}

export class LooseWheel{
 constructor(scene){
   const m=new Model();
   m.cylinder(0,0,0,.53,.37,'#252a29',14,[PI/2,0,0]);
   m.cylinder(0,0,0,.32,.42,'#98a8a6',11,[PI/2,0,0]);
   for(let i=0;i<6;i++)m.cylinder(.2*Math.cos(i*PI/3),.2*Math.sin(i*PI/3),0,.064,.47,'#252a29',6,[PI/2,0,0]);
   this.mesh=m.pack();this.mesh.visible=false;scene.add(this.mesh);
 }
 draw(g){
   const o=g.ending;
   this.mesh.visible=!!o?.wreck&&!o.steady;
   if(!this.mesh.visible)return;
   const t=o.age;
   const a=o.yaw-1.37,p=spot(g.car,.89,-.6);
   const d=5.04*t-1.19*t*t;
   const y=Math.max(0,1.04+t*4.2-8.57*t*t,1.69*(t-.67)-5.3*(t-.67)**2);
   this.mesh.position.set(p.x+Math.cos(a)*d,.53+y,p.z+Math.sin(a)*d);
   this.mesh.rotation.set(-.05,-a,-7.3*t,'YXZ');
 }
}
