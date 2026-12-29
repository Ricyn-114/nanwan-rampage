import {T,v,Model} from './kit.mjs';
import {clamp,distance,ease} from './drive.mjs';

const ink=0x10222b,cyan=0x65f2ff,gold=0xffcc3d;
const up=v(0,1,0),rod=new T.Object3D(),dir=v(),at=v(),end=v(),screen=v();
const steel=new T.Color(ink),cold=new T.Color(cyan),hot=new T.Color(gold);

// Copper coils and split magnetic jaws. The local +Y axis follows the cable.
function magnet(){
 const m=new Model();
 m.cylinder(0,.38,0,.19,.52,ink,8);
 m.cylinder(0,.53,0,.23,.13,0xff9224,8);
 m.cylinder(0,.22,0,.31,.2,0xd83d28,8);
 for(const s of [-1,1]){
   m.box(s*.29,.09,0,.34,.39,.42,ink,[0,0,-s*.47]);
   m.box(s*.35,.03,0,.28,.33,.45,0xffb634,[0,0,-s*.47]);
   m.glow(s*.4,-.14,0,.32,.14,.47,cyan);
 }
 return m.pack(false,false);
}
function brackets(color){
 const m=new Model();
 for(const x of [-1,1])for(const z of [-1,1]){
   for(const outline of [true,false]){
     const k=outline?.26:.14,y=outline?0:.021,c=outline?ink:color;
     m.glow(2.59*x,y,1.02*z,k,.03,.92+k,c);
     m.glow(2.13*x,y,1.48*z,.92+k,.03,k,c);
   }
 }
 return m.pack(false,false);
}
function chevrons(color){
 const m=new Model();
 for(const x of [0,.78])for(const s of [-1,1]){
   m.glow(x,0,s*.32,.98,.03,.31,ink,s*.85);
   m.glow(x,.022,s*.32,.86,.03,.18,color,s*.85);
 }
 return m.pack(false,false);
}

export class WinchView{
 constructor(scene){
   this.ready=brackets(cyan);this.lock=brackets(gold);
   this.direction=chevrons(gold);this.edge=chevrons(cyan);
   this.line=new T.Group();
   this.hook=magnet();
   this.curve=new T.CubicBezierCurve3(v(),v(),v(),v());
   this.rope=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,7),
     new T.MeshBasicMaterial(),40);
   this.rope.frustumCulled=false;
   this.rope.instanceMatrix.setUsage(T.DynamicDrawUsage);
   this.line.add(this.hook,this.rope);
   scene.add(this.line,this.ready,this.lock,this.direction,this.edge);
 }
 segment(i,a,b,r,color){
   dir.subVectors(b,a);
   rod.position.lerpVectors(a,b,.5);
   rod.scale.set(r,dir.length()+.032,r);
   rod.quaternion.setFromUnitVectors(up,dir.normalize());
   rod.updateMatrix();
   this.rope.setMatrixAt(i,rod.matrix);this.rope.setColorAt(i,color);
 }
 cable(p,b,w,t,still){
   const x=Math.cos(p.a),z=Math.sin(p.a),d=distance(p,b)||1;
   const front=clamp(((b.x-p.x)*x+(b.z-p.z)*z)/d+.59);
   const curve=this.curve;
   // Route forward casts over the cab from the actual rear fairlead.
   curve.v0.set(p.x-2.74*x,p.y+1.08,p.z-2.74*z);
   curve.v3.set(b.x,b.y+(w.hauling?2.32:1.69),b.z);
   curve.v1.copy(curve.v0);
   curve.v1.x-=front*.88*x;curve.v1.z-=front*.88*z;
   curve.v1.y+=front*4.45-.51;
   curve.v2.lerpVectors(curve.v0,curve.v3,.76);curve.v2.y+=1+front;
   const cast=still?1:ease(w.held/.11);
   const n=Math.ceil(clamp(d,10,20)),color=w.charge===1&&!w.hauling?hot:cold;
   let k=0;
   curve.getPoint(0,at);
   for(let i=1;i<=n;i++){
     curve.getPoint(cast*i/n,end);
     this.segment(k++,at,end,.088,steel);at.copy(end);
   }
   this.hook.position.copy(end);
   this.hook.quaternion.setFromUnitVectors(up,curve.getTangent(cast,dir).negate());
   this.hook.scale.setScalar(.83+.25*cast);
   // Bright bands run back towards the drum as the winch pulls.
   const phase=still?0:(t*3.6)%1;
   for(let i=1;i<=n;i++){
     const u=(i-phase)/n;
     curve.getPoint(cast*Math.max(0,u-.4/n),at);
     curve.getPoint(cast*u,end);
     this.segment(k++,at,end,.108,color);
   }
   this.rope.count=k;this.rope.instanceMatrix.needsUpdate=true;
   this.rope.instanceColor.needsUpdate=true;
 }
 draw(g,cam,state,delta){
   const w=g.winch,p=g.car,b=g.tow,still=state.steady;
   const target=w.target||w.victim;
   this.line.visible=!!b;
   this.direction.visible=!!b&&!w.hauling;
   if(b){
     this.cable(p,b,w,g.t,still);
     const len=3.1+(still?0:(g.t*2)%1)*.68;
     this.direction.position.set(b.x+Math.cos(w.shot)*len,.16,b.z+Math.sin(w.shot)*len);
     this.direction.rotation.y=-w.shot;
   }
   this.ready.visible=this.lock.visible=this.edge.visible=false;
   if(!target?.active||state.clean||g.done||g.mission?.state==='sail'||
      !b&&g.accessory==='skyhook'&&g.skyhook.phase==='idle'&&g.heli.active)return;
   const marker=w.target?this.ready:this.lock;
   screen.set(target.x,target.y+.45,target.z).project(cam);
   if(w.target&&(screen.z>1||Math.abs(screen.x)>.98||Math.abs(screen.y)>.96)){
     if(!target.job)return;
     // Keep a rear pursuit target readable just outside the chase camera.
     const a=Math.atan2(target.z-p.z,target.x-p.x);
     this.edge.visible=true;this.edge.rotation.y=-a;
     this.edge.position.set(p.x+Math.cos(a)*3.3,p.y+.34,p.z+Math.sin(a)*3.3);
   }else{
     marker.visible=true;
     marker.position.set(target.x,target.y+.13,target.z);
     marker.rotation.y=-target.a;
     marker.scale.setScalar((target.job?1.12:1)+(still?0:.042*Math.sin(g.t*6)));
   }
 }
}
