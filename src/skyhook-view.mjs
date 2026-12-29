import {T,v,Model,shadow,color} from './kit.mjs';
import {clamp,PI} from './drive.mjs';

const rod=new T.Object3D(),up=v(0,1,0),from=v(),to=v(),axis=v(),rotation=new T.Euler();
function batch(scene,geometry,n,opts={}){
 const mesh=new T.InstancedMesh(geometry,new T.MeshBasicMaterial(opts),n);
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 mesh.count=0;mesh.frustumCulled=false;
 scene.add(mesh);return mesh;
}
function put(mesh,ink){
 rod.updateMatrix();
 mesh.setMatrixAt(mesh.count,rod.matrix);
 mesh.setColorAt(mesh.count++,color(ink));
}
function segment(mesh,a,b,r,ink){
 axis.subVectors(b,a);
 rod.position.lerpVectors(a,b,.5);
 rod.scale.set(r,axis.length()+.023,r);
 rod.quaternion.setFromUnitVectors(up,axis.normalize());
 put(mesh,ink);
}
function grapple(){
 const m=new Model();
 m.cylinder(0,-.18,0,.174,.65,0x343941,8);
 m.cylinder(0,-.28,0,.208,.16,0xffb428,8);
 for(const sign of [-1,1]){
   m.pipe([0,-.18,0],[sign*.384,.126,0],.103,0xb53621);
   m.pipe([sign*.384,.126,0],[sign*.41,.45,0],.102,0xffb428);
   m.pipe([sign*.41,.45,0],[sign*.164,.337,0],.116,0x9cabaa,6,.12);
 }
 return m.pack(false,false);
}

export class SkyhookView{
 constructor(scene){
   this.cable=batch(scene,new T.CylinderGeometry(1,1,1,6),30);
   this.jaws=grapple();
   this.shade=shadow(8.5,5.7);
   this.shade.visible=this.jaws.visible=false;
   const map=this.shade.material.map;
   this.smoke=batch(scene,new T.PlaneGeometry(),72,{map,depthWrite:false,transparent:true,opacity:.5});
   this.smoke.renderOrder=7;
   this.sparks=batch(scene,new T.BoxGeometry(),25);
   this.path=new T.QuadraticBezierCurve3(v(),v(),v());
   this.exhaust=[];
   scene.add(this.jaws,this.shade);
 }
 rope(c,h,s,hero){
   const path=this.path,a=.31+.637*s.pull;
   // Follow the launcher pivot through the suspension and ramp rotations.
   path.v0.set(-.619+.79*Math.cos(a),(hero===1?1.92:hero===2?2.73:2.51)+.79*Math.sin(a),0)
     .applyEuler(rotation.set(c.roll,0,c.pitch,'ZXY')).y-=.79;
   path.v0.applyEuler(rotation.set(0,-c.a,c.tilt,'YXZ')).add(c);
   path.v0.y+=.79;
   path.v2.set(0,.39,0).applyEuler(rotation.set(s.roll,-h.a,s.pitch,'YXZ')).add(h);
   path.v1.lerpVectors(path.v0,path.v2,.55);
   path.v1.y+=s.phase==='cast'?2.4*(1-s.cast):s.phase==='pull'?-.47:.92;
   path.getPoint(0,from);
   for(let i=1;i<=30;i++){
     path.getPoint(s.cast*i/30,to);
     segment(this.cable,from,to,.091,i%3===0?0xffbc32:0x242e39);
     from.copy(to);
   }
   this.jaws.position.copy(to);
   this.jaws.quaternion.setFromUnitVectors(up,path.getTangent(s.cast,axis));
 }
 magnet(g,m){
   const h=g.heli,c=g.car,path=this.path;
   const reach=.11+.89*clamp((m.age-m.warn+.06)/.57);
   const tight=m.phase==='drag',lit=m.age>=m.warn&&m.age<=m.counter;
   const signal=lit?0xffea56:0xff542b;
   const coupler=g.profile.hero===1?1.7:g.profile.hero===2?2.45:2.07;
   path.v0.set(h.x+.36*Math.cos(h.a),h.y+.53,h.z+.36*Math.sin(h.a));
   path.v2.set(c.x+.18*Math.cos(c.a),c.y+coupler,c.z+.18*Math.sin(c.a));
   path.v1.lerpVectors(path.v0,path.v2,.42);
   path.v1.y-=tight?.13:1.3;
   if(tight)path.v1.x+=Math.sin(g.t*53)*.054;
   path.getPoint(0,from);
   for(let i=1;i<=24;i++){
     path.getPoint(i*reach/24,to);
     segment(this.cable,from,to,i%3===0?.112:.081,i%3===0?signal:0x241e21);from.copy(to);
   }
   this.jaws.position.copy(to);
   this.jaws.quaternion.setFromUnitVectors(up,path.getTangent(reach,axis));
   this.jaws.visible=true;
   // A magnetic shoe and two synchronised beacons at the hardpoint.
   rod.quaternion.setFromUnitVectors(up,axis);
   rod.position.copy(to).addScaledVector(axis,.348);
   rod.scale.set(.469,.18,.469);put(this.cable,0x292d31);
   rod.position.addScaledVector(axis,.08);
   rod.scale.set(.48,.074,.48);put(this.cable,signal);
   rod.position.copy(path.v0);rod.scale.set(.42,.54,.42);put(this.cable,0x262d33);
   rod.position.addScaledVector(axis,.16);rod.scale.set(.442,.146,.442);put(this.cable,signal);
 }
 plume(g,cam){
   const h=g.heli,s=g.skyhook,trail=this.exhaust;
   if(!trail.length||g.t-trail.at(-1).t>=.027){
     const pos=v(-1.97,2.56,.52*s.sign)
       .applyEuler(rotation.set(s.roll,-h.a,s.pitch,'YXZ')).add(h);
     trail.push({t:g.t,pos});
   }
   while(g.t-trail[0].t>.75)trail.shift();
   rod.quaternion.copy(cam.quaternion);
   for(const puff of trail){
     const t=g.t-puff.t,phase=puff.t*26;
     rod.position.copy(puff.pos);
     rod.position.y+=t*2.61;
     rod.position.x+=Math.sin(phase)*t;
     rod.position.z+=Math.cos(phase)*t;
     rod.scale.setScalar((1.08+3.7*t)*clamp((.75-t)*3));
     put(this.smoke,t>.47?0x7f8582:t>.18?0x4d5050:0x252a2d);
   }
 }
 wash(s,cam){
   const t=s.age;
   if(t>.76)return;
   // Dust rolls down the same lane as the impact, leaving the driver's
   // sightline clear. Skid sparks stop at the end of the first bounce.
   rod.quaternion.copy(cam.quaternion);
   for(let i=0;i<26;i++){
     const u=t-i*s.span/(26*55);
     if(u<0||u>.39)continue;
     const ahead=t*55-u*48,side=(i%2?1:-1)*(2.7+u*7+Math.cos(i*7));
     rod.position.set(s.land.x+ahead*s.fx-side*s.fz,.19+u*1.75,s.land.z+ahead*s.fz+side*s.fx);
     rod.scale.setScalar(3.5*Math.sin(u*8));
     put(this.smoke,0xdbc39b);
   }
   if(t>.53)return;
   for(let i=0;i<25;i++){
     const a=2.41*i,x=Math.cos(a),z=Math.sin(a),d=(8+i%6)*t;
     const y=.09+(3+i%4)*t-10*t*t;
     if(y<=0)continue;
     from.set(s.land.x+d*x,y,s.land.z+d*z);
     to.set(from.x+x*.57,y+.09,from.z+z*.57);
     segment(this.sparks,from,to,.047,i%3?0xffb32f:0xfff8c8);
   }
 }
 draw(g,cam,state,delta){
   const s=g.skyhook,h=g.heli;
   const flying=h.active&&s.phase!=='idle'&&s.phase!=='clear'&&g.mission.state!=='sail';
   if(this.last!==s||!flying){this.last=s;this.exhaust.length=0}
   this.cable.count=this.smoke.count=this.sparks.count=0;
   this.jaws.visible=flying&&!s.split&&s.cast>.01;
   this.shade.visible=flying&&!s.split&&h.y<12;
   if(this.shade.visible){
     this.shade.rotation.set(-PI/2,-h.a,0,'YXZ');
     this.shade.position.set(h.x,.043,h.z);
     this.shade.material.opacity=.74*clamp(1-h.y/12);
   }
   if(this.jaws.visible)this.rope(g.car,h,s,g.profile.hero);
   else if(h.active&&h.mark?.claw&&!g.done&&g.mission.state!=='sail')this.magnet(g,h.mark);
   if(flying&&!s.split&&s.damage>.09)this.plume(g,cam);
   if(flying&&s.phase==='fall')this.wash(s,cam);
   for(const mesh of [this.cable,this.smoke,this.sparks]){
     mesh.visible=mesh.count>0;
     if(!mesh.visible)continue;
     mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
   }
 }
}
