import {T,shadow} from './kit.mjs';
import {dt,clamp} from './drive.mjs';
import {frameKit} from '../garage/breakup.js';

const V=T.Vector3,Q=T.Quaternion;
const up=new V(0,1,0),ground=new V(0,-1,0),origin=new V(),pos=new V();
const normal=new V(),delta=new V(),tmp=new V(),point=new V(),direction=new V();
const local=new V(),torque=new V(),offset=new V(),angular=new V(),j=new V();
const rest=new Q(),invert=new Q(),q=new Q(),rot=new T.Euler();
const softSign=x=>clamp(x*35,-1,1);
function random(seed){
 return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
function pose(b,air){
 const a=air?b.roll:b.spin,c=air?b.pitch:b.tilt;
 rest.setFromEuler(rot.set(a,-b.a,c,'YXZ'));
 origin.set(b.x,b.y,b.z);
 if(!air){
   const h=b.kind==='tank'||b.who==='tank'?1.17:.79;
   origin.y+=Math.abs(Math.sin(b.spin))*.39+h;
   origin.sub(tmp.set(0,h,0).applyQuaternion(rest));
 }
}
// Support point in local space. Tyres roll on cylindrical tread, sheet metal
// tumbles on the corners of its oriented box. Position and torque are in metres.
function support(b,dir){
 local.copy(dir).applyQuaternion(invert.copy(b.q).invert());
 const h=b.shape.size;
 if(b.shape.tire){
   const r=.344/Math.max(.001,Math.hypot(local.x,local.y));
   point.set(local.x*r,local.y*r,h.z*softSign(local.z));
 }else point.set(h.x*softSign(local.x),h.y*softSign(local.y),h.z*softSign(local.z));
 return point.applyQuaternion(b.q);
}
function turn(b,axis){
 return torque.crossVectors(point,axis).applyQuaternion(invert).multiply(b.invI).applyQuaternion(b.q);
}
function impulse(b,axis,speed){
 // invI is multiplied by the mass of the part so the impulse is in m/s.
 const dw=turn(b,axis);
 const dv=speed/(1+axis.dot(j.crossVectors(dw,point)));
 b.v.addScaledVector(axis,dv);b.w.addScaledVector(dw,dv);
 return dv;
}
function contact(b,n,depth,groundHit){
 b.p.addScaledVector(n,depth);
 const v=delta.crossVectors(b.w,point).add(b.v);
 const strike=-v.dot(n);
 if(strike<=0)return 0;
 const tyre=b.shape.tire;
 const spring=strike<1.42?0:tyre?.62:b.shape.mass>125?.22:.32;
 const reaction=impulse(b,n,strike*(1+spring));
 direction.copy(v).addScaledVector(n,strike);
 const slide=direction.length();
 if(slide>.012){
   direction.multiplyScalar(1/slide);
   impulse(b,direction,-Math.min(slide,reaction*(tyre?.94:.76)));
 }
 if(groundHit){
   b.w.multiplyScalar(tyre?.996:.959);
   b.v.x*=tyre?.996:.982;b.v.z*=tyre?.996:.982;
   if(!tyre&&b.v.y<-.24)b.v.y=-.24;
 }
 return strike;
}
function scenery(b,g){
 let impact=0;
 for(const s of g.solids){
   const p=b.p,rx=p.x-s.x,rz=p.z-s.z;
   const dx=Math.abs(rx)-s.w*.5,dz=Math.abs(rz)-s.d*.5;
   if(dx>b.r||dz>b.r||p.y>s.h+b.r)continue;
   const ro=p.y-s.h;
   if(ro>0&&ro>=Math.max(dx,dz))normal.copy(up);
   else if(dx>dz)normal.set(rx>=0?1:-1,0,0);
   else normal.set(0,0,rz>=0?1:-1);
   support(b,tmp.copy(normal).negate());
   const dist=normal.y?ro:normal.x?dx:dz;
   const depth=-point.dot(normal)-dist;
   if(depth>0)impact=Math.max(impact,contact(b,normal,depth,!!normal.y));
 }
 return impact;
}
function plough(b,g){
 if(b.age<.27||b.cool>0||b.p.y>2.9)return;
 const p=b.p;
 for(const c of g.cars){
   if(!c.active||c===b.source||!c.alive||Math.abs(c.y+.89-p.y)>1.34)continue;
   const dx=p.x-c.x,dz=p.z-c.z;
   if(dx*dx+dz*dz>21||c.vx*c.vx+c.vz*c.vz<20)continue;
   const f=Math.cos(c.a),s=Math.sin(c.a),t=clamp(dx*f+dz*s,-c.d,c.d);
   const x=dx-f*t,z=dz-s*t;
   const d=Math.hypot(x,z);
   if(d>c.r+Math.min(.78,b.r*.68))continue;
   const nx=d>.062?x/d:f,nz=d>.062?z/d:s;
   const hit=(c.vx-b.v.x)*nx+(c.vz-b.v.z)*nz;
   if(hit<1.22)continue;
   const push=Math.min(21,hit)*clamp(1.28-.0009*b.shape.mass,.53,1.19);
   b.v.x+=nx*push+c.vx*.19;b.v.z+=nz*push+c.vz*.19;
   b.v.y=2.3+push*.285;
   b.w.set(-nz*6,3,nx*8);
   b.cool=.375;b.rest=0;b.asleep=false;
   return hit;
 }
}
function tick(b,g){
 const p=b.p,w=b.w,v=b.v;
 b.cool-=dt;
 let impact=plough(b,g)||0;
 if(b.asleep)return 0;
 v.y-=20.6*dt;
 v.multiplyScalar(1-dt*b.drag);
 p.addScaledVector(v,dt);
 const speed=w.length();
 if(speed>.001){
   q.setFromAxisAngle(angular.copy(w).multiplyScalar(1/speed),Math.min(32,speed)*dt);
   b.q.premultiply(q).normalize();
 }
 w.multiplyScalar(1-.33*dt);
 if(p.y<=b.r+.08){
   support(b,ground);
   const depth=.027-p.y-point.y;
   if(depth>0)impact=Math.max(impact,contact(b,up,depth,true));
   if(depth>-.044&&v.lengthSq()<.11&&w.lengthSq()<1.32)b.rest+=dt;
   else b.rest=0;
   if(b.rest>.083){b.asleep=true;w.set(0,0,0);v.set(0,0,0)}
 }
 return Math.max(impact,scenery(b,g));
}
function separate(parts){
 // Secondary part-to-part knocks use the metal centre, leaving air between
 // the open window frames. One shell only, bounded at 28 pairs per step.
 for(let i=0;i<parts.length;i++){
   const a=parts[i];
   if(!a.live||a.source||a.asleep)continue;
   for(let k=0;k<i;k++){
     const b=parts[k];
     if(!b.live||b.source)continue;
     normal.subVectors(a.p,b.p);
     const d=normal.length(),range=a.bump+b.bump;
     if(d>=range||d<.002)continue;
     normal.multiplyScalar(1/d);
     const approach=delta.subVectors(b.v,a.v).dot(normal);
     if(approach<=.081)continue;
     const ratio=a.shape.mass/(a.shape.mass+b.shape.mass);
     a.v.addScaledVector(normal,approach*1.22*(1-ratio));
     b.v.addScaledVector(normal,-approach*1.22*ratio);
     b.asleep=false;b.rest=0;
   }
 }
}
function attach(b){
 const c=b.source;
 if(!c.active||c.split!==b.serial)return b.live=false;
 pose(c,false);b.q.copy(rest);
 b.p.copy(b.shape.mid).applyQuaternion(b.q).add(origin);
 support(b,ground);b.p.y=Math.max(b.p.y,.048-point.y);
 b.scale=c.scale;
 return true;
}
function part(){
 const mesh=new T.Mesh(new T.BufferGeometry());
 mesh.matrixAutoUpdate=false;mesh.receiveShadow=true;
 const sign=new T.Mesh(mesh.geometry,mesh.material);mesh.add(sign);
 const mark=shadow(1,1,.6);
 return {mesh,sign,mark,p:new V(),v:new V(),q:new Q(),w:new V(),invI:new V(),live:false};
}
function configure(b,shape,e,rng){
 const air=e.who==='heli',tank=e.who==='tank',h=shape.size;
 b.live=true;b.age=0;b.rest=0;b.cool=0;b.scale=1;b.asleep=false;
 b.serial=e.serial;b.source=shape.i===0&&!air?e.body:null;b.shape=shape;
 b.mesh.geometry=shape.geo;b.mesh.material=shape.finish;
 b.sign.visible=!!shape.label;
 if(shape.label){b.sign.geometry=shape.label;b.sign.material=shape.ink}
 b.r=h.length();b.bump=Math.min(.89,b.r*.51);
 b.drag=shape.blade?.62:shape.tire?.217:.12+32/(shape.mass+29);
 b.life=b.source?Infinity:(tank||air?4.9:3.76)+rng()*.98;
 b.invI.set(3/(h.y*h.y+h.z*h.z),3/(h.x*h.x+h.z*h.z),3/(h.y*h.y+h.x*h.x));
 b.q.copy(rest);
 if(shape.blade||shape.head)b.q.multiply(q.setFromAxisAngle(up,shape.blade?e.rotor:-e.aim));
 else if(!air&&!shape.tire)b.q.multiply(q.setFromEuler(rot.set(e.roll,0,e.pitch,'ZXY')));
 offset.copy(shape.mid).applyQuaternion(b.q);b.p.copy(offset).add(origin);
 if(b.source)return;
 const kick=clamp(1.35-Math.sqrt(shape.mass)*.037,.43,1.16)*e.power;
 const kickY=shape.tire?(shape.i===6?5.85:1.22):shape.blade?2.9:
   tank?shape.i===1?6.1:2.22:air?3.3:shape.i===1?-3.71:shape.i===3?4.06:1.04;
 const outward=direction.copy(offset);
 outward.y*=.28;outward.normalize();
 angular.set(Math.cos(e.a)*e.rot,-e.w,Math.sin(e.a)*e.rot);
 b.v.set(e.vx,e.vy,e.vz).multiplyScalar(.64+.16*rng());
 b.v.addScaledVector(tmp.crossVectors(angular,offset),air?.22:.37);
 b.v.addScaledVector(outward,kick*(3.2+rng()*4.68));
 b.v.addScaledVector(normal.set(e.nx,0,e.nz),kick*(rng()*6.4-4.83));
 b.v.y+=kick*(kickY+rng()*2.56);
 b.v.y=clamp(b.v.y,1.3,shape.tire?14.28:12.44);
 b.w.copy(angular).multiplyScalar(.51);
 b.w.addScaledVector(tmp.set(rng()-.5,rng()-.5,rng()-.5).normalize(),kick*(3.6+rng()*8.76));
 if(shape.blade){
   b.v.addScaledVector(tmp.crossVectors(up,offset),5.2*e.power);
   b.w.set(rng()*4-2,11+5*rng(),rng()*4-2);
 }else if(shape.tire)b.w.addScaledVector(tmp.set(0,0,1).applyQuaternion(b.q),-13);
}
export class Wrecks{
 constructor(scene){
   this.root=new T.Group();scene.add(this.root);this.sets=[];this.pool=[];
   this.nextSound=0;
 }
 reclaim(set){
   this.root.remove(set.node);this.pool.push(set);
 }
 warm(world,count){
   // Split the three liveries, tank and helicopter one at a time during
   // idle frames on the menu so a first impact does not pay the CPU cost.
   if(!globalThis.requestIdleCallback)return;
   const queue=[[world.heli,'heli'],[world.cars[count+1],'tank']];
   for(let i=3;i>=1;i--)queue.push([world.cars[i],'cop']);
   const prepare=deadline=>{
     if(deadline.timeRemaining()>5){
       const [model,kind]=queue.pop();
       frameKit(model,kind);
     }
     if(queue.length)requestIdleCallback(prepare);
   };
   requestIdleCallback(prepare);
 }
 reset(){
   for(const set of this.sets)this.reclaim(set);
   this.sets.length=0;this.nextSound=0;
 }
 on(e,g,world){
   const air=e.who==='heli';
   const object=air?world.heli:world.cars[g.cars.indexOf(e.body)];
   if(!object)return;
   const kit=frameKit(object,e.who);
   let set=this.pool.pop();
   if(!set){
     set={node:new T.Group(),parts:Array.from({length:8},part)};
     for(const b of set.parts)set.node.add(b.mesh,b.mark);
   }
   const rng=random(e.seed);
   pose(e,air);
   for(let i=0;i<8;i++)configure(set.parts[i],kit[i],e,rng);
   set.serial=e.serial;set.kind=e.who;
   this.sets.push(set);this.root.add(set.node);
 }
 step(g,fx,audio){
   for(let k=this.sets.length-1;k>=0;k--){
     const set=this.sets[k];let live=false;
     for(const b of set.parts){
       if(!b.live)continue;
       b.age+=dt;
       if(b.source){
         if(attach(b))live=true;
         continue;
       }
       if(b.age>b.life||b.p.y< -5){b.live=false;continue}
       live=true;
       b.scale=clamp((b.life-b.age)*3.7);
       const energy=tick(b,g);
       if(b.age<.81&&(set.kind==='heli'?b.shape.i===2:b.shape.i===1)&&
           (b.p.x-g.car.x)**2+(b.p.z-g.car.z)**2<1800){
         const f=Math.round(b.age/dt);
         if(f%6===2){
           const {x,y,z}=b.p;
           fx.dust(x,z,.68+b.age*.62,y,true);
           if(f<37){
             fx.spark(x,z,2,y,-b.v.x*.145,-b.v.z*.145);
             fx.bit('glow',x,y,z,.68,.44,1,'#ff721a',b.v.x*.36,0,b.v.z*.36,0,.103,0);
           }
         }
       }
       if(energy>5.47){
         const {x,y,z}=b.p,tyre=b.shape.tire;
         if(!tyre)fx.spark(x,z,Math.min(8,Math.floor(energy*.4)),Math.max(.086,y*.25),-b.v.x*.19,-b.v.z*.19);
         if(energy>8.3)fx.dust(x,z,tyre?.61:1.09,.19);
         if(g.t>=this.nextSound&&(x-g.car.x)**2+(z-g.car.z)**2<700){
           audio.play({kind:'clatter',t:g.t,x,z,tyre,heavy:b.shape.mass>100},g);
           this.nextSound=g.t+.123;
         }
       }
     }
     if(!live){this.reclaim(set);this.sets.splice(k,1)}
     else if(set.parts[1].age>.145)separate(set.parts);
   }
 }
 draw(g,cam,state){
   const max=state.low?36:57;
   const eye=cam.position,c=g.car;
   for(const set of this.sets)for(const b of set.parts){
     const {p,q,mesh,mark,scale,r}=b;
     const dx=p.x-c.x,dz=p.z-c.z;
     const hidden=!b.live||dx*dx+dz*dz>max*max||p.distanceToSquared(eye)<(1.26+r)**2;
     mesh.visible=!hidden;
     if(hidden){mark.visible=false;continue}
     mesh.matrix.compose(p,q,tmp.setScalar(scale));mesh.matrixWorldNeedsUpdate=true;
     mark.visible=(!state.low||r>.71)&&p.y<6.6;
     if(!mark.visible)continue;
     mark.position.set(p.x,.034,p.z);
     const dim=scale*(1.93*b.bump+.51+p.y*.113);
     mark.scale.set(dim*1.62,dim,1);
     direction.set(1,0,0).applyQuaternion(q);
     mark.rotation.set(-Math.PI*.5,-Math.atan2(direction.z,direction.x),0,'YXZ');
     mark.material.opacity=.69*scale*clamp(1-.141*p.y);
   }
 }
}
