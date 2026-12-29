import {T,v,PI,shadow} from './kit.mjs';
import {TwinsView} from './twins-view.mjs';
import {VaultView} from './vault-view.mjs';
import {Atmosphere,ElectricArcs} from './weather.mjs';
import {Attachments,exhaust} from './mods-view.mjs';
import {endingCamera,LooseWheel} from './ending.mjs';
import {PATROL_FLEET} from './game.mjs';
import {SkyhookView} from './skyhook-view.mjs';
import {makeCity} from './city.mjs';
import {PortView} from './port-view.mjs';
import {BaseView} from './base-view.mjs';
import {QuarryView} from './quarry-view.mjs';
import {StormView} from './storm-view.mjs';
import {Wrecks} from './debris.mjs';
import {NeonView} from './neon-view.mjs';
import {Outskirts} from './outskirts.mjs';
import {PowerMount} from './power-view.mjs';
import {DeployedTools,Rubble} from './demolition-view.mjs';
import {useTerrain} from './paths.mjs';
import {scout,slamCamera} from './scenery.mjs';
import {openingCamera} from './opening.mjs';
import {recordDispatchView,shadeLightBar} from './dispatch.mjs';
import {Shield} from './shield.mjs';
import * as models from '../garage/fleet.js';
import {Streets} from './streetlife.mjs';
import {Ferry} from './ferry.mjs';
import {WinchView} from './winch-view.mjs';
import {Guide} from './guide.mjs';
import {SupplyView} from './supplies-view.mjs';
import {clamp,wrap,mix,ease,distance,spot} from './drive.mjs';
const up=v(0,1,0),scratch=v(),ahead=v(),target=v();
function heightToClear(b,from,to,dx,dz){
 const u=(b.x-b.w/2-.93-from.x)/(dx||.0001),t=(b.x+b.w/2+.93-from.x)/(dx||.0001);
 const a=(b.z-b.d/2-.93-from.z)/(dz||.0001),k=(b.z+b.d/2+.93-from.z)/(dz||.0001);
 const start=Math.max(0,Math.min(u,t),Math.min(a,k)),end=Math.min(1,Math.max(u,t),Math.max(a,k));
 return start>end?0:(b.h+1.3-to.y)/Math.max(.156,1-end)+to.y;
}
export class CameraRig{
 constructor(){
   this.cam=new T.PerspectiveCamera(48,1,.24,274);
   this.reset()
 }
 reset(){
   this.trainBack=0;this.departure=null;this.cam.clearViewOffset();
   this.bearing=0;this.v=0;this.sway=0;this.rise=0;this.surge=0;this.jump=0;
   this.open=0;this.drift=0;this.t=0;this.lift=0;this.rattle=0;this.pulse=0;this.lastRattle=-1;
 }
 hit(size){
   // A single short nudge on contact. A pile-up must never retrigger
   // the camera every physics tick, especially while the car is turning.
   if(this.t-this.lastRattle<.18||size<.23)return;
   this.lastRattle=this.t;
   this.rattle=Math.min(.9,size);this.pulse=size;
 }
 // Capture once. Recomputing the shortest angle during the auto-park could
 // reverse the orbit halfway through. Only this camera owns the final shot.
 aboard(world,opt,blocks){
   const m=world.mission,cam=this.cam,b=world.car;
   const width=innerWidth,height=innerHeight,ratio=width/height,vertical=ratio<=1;
   if(!this.departure){
     const dx=cam.position.x-m.start.x,dz=cam.position.z-m.start.z;
     const heading=Math.atan2(-dz,-dx),back=Math.hypot(dx,dz);
     const toRoad=cam.getWorldDirection(v());
     const reach=clamp((cam.position.y-.87)/Math.max(.1,-toRoad.y),5,56);
     const look=toRoad.multiplyScalar(reach).add(cam.position).sub(v(m.start.x,0,m.start.z));
     this.departure={heading,back,height:cam.position.y,fov:cam.fov,look,
       swing:opt.steady||opt.fixed?0:clamp(wrap(2.1-heading),-1.23,1.23)};
     for(const o of blocks)o.obj.visible=true;
   }
   const start=this.departure,k=ease(m.sail/2.12);
   const a=this.viewAngle=start.heading+start.swing*k;
   const dist=mix(start.back,vertical?26:clamp(47/ratio,24.9,31.2),k);
   const climb=mix(start.height,vertical?18.4:13.1,k);
   cam.position.set(b.x-Math.cos(a)*dist,climb,b.z-Math.sin(a)*dist);
   const point=target.copy(start.look).lerp(scratch.set(-1.3,1.2,0),k);
   point.x+=b.x;point.z+=b.z;
   cam.lookAt(point);
   cam.fov=mix(start.fov,vertical?53:46.7,k);
   const shift=ease((m.sail-.24)/1.97);
   cam.setViewOffset(width,height,vertical?0:-width*.162*shift,vertical?height*.194*shift:0,width,height);
   cam.updateMatrixWorld();
   return cam;
 }
 pose(world,delta,opt,blocks){
   if(world.preview){
     this.viewAngle=scout(world,world.previewTime||0,this.cam);
     for(const b of blocks)b.obj.visible=true;
     return this.cam;
   }
   if(world.showcase){
     const eye=this.cam;
     this.viewAngle=slamCamera(world,eye);
     const b=world.car,roof=scratch.set(b.x,1.18,b.z);
     for(const o of blocks)o.obj.visible=heightToClear(o,eye.position,roof,b.x-eye.position.x,b.z-eye.position.z)<=eye.position.y;
     return eye;
   }
   if(world.ending)return endingCamera(world,this.cam,blocks);
   if(world.mission.state==='sail')return world.mission.camera?.(world,this.cam,blocks,opt)??this.aboard(world,opt,blocks);
   const b=world.car,cam=this.cam,ratio=innerWidth/innerHeight,slim=clamp((1.24-ratio)/.77);
   const {steady,fixed,handheld}=opt;
   // Keep a level horizon on phones. Reduce motion independently from the
   // saved accessibility settings so the same car still handles identically.
   const motion=steady?0:handheld?.22:1;
   const shake=motion*((opt.shake??0)/100);
   const f=rate=>1-Math.exp(-delta*rate);
   this.t+=delta;this.open=world.t<=0&&!world.onRoad?0:Math.min(1,this.open+delta*(steady?4.3:1.5));
   this.rattle=Math.max(0,this.rattle-delta*8.9);
   this.pulse*=1-f(21.4);
   const opening=1-ease(this.open);
   const yaw=fixed?-PI/2:b.a;
   const speed=Math.abs(b.speed);
   const turn=wrap(yaw-this.bearing);
   const pan=turn*f(steady?5.8:handheld?6.6:8.3);
   this.bearing=wrap(this.bearing+(handheld?clamp(pan,-5.2*delta,5.2*delta):pan));
   this.v=mix(this.v,clamp(speed/23),f(2.7));
   this.drift=mix(this.drift,clamp(-b.slide*.046,-.43,.43),f(5.6));
   this.surge=mix(this.surge,clamp(world.rush*1.53),f(world.rush>0?10:4));
   this.sway=mix(this.sway,clamp(b.w,-1,1),f(4.9));
   this.jump=mix(this.jump,b.y,f(6));
   const fast=handheld?.58+this.v*.36:this.v,azimuth=wrap(this.bearing+wrap(b.a-this.bearing)*opening);
   const a=azimuth-opening*(.377-.194*slim+motion*Math.sin(this.t*.45)*.054)+(fixed?0:motion*this.drift*.173);
   const x=Math.cos(a),z=Math.sin(a);
   this.viewAngle=a;
   const hv=motion*this.surge;
   this.trainBack=mix(this.trainBack,world.mission.cart?1:0,f(4.7));
   const drag=this.trainBack;
   const dist=fixed?8.75:13.5+fast*1.72+slim*1.04+drag*4.7;
   let back=mix(dist,10.3+slim*2.76,opening);
   let height=mix(fixed?26.1+(slim*7)+drag*3:10.85+fast*1.53+slim*1.85+drag*1.36,5.45+slim*.89,opening);
   const look=mix(fixed?0:4.4+fast*1.71-drag*3.36,2.67+slim*.24,opening);
   const lateral=fixed?0:motion*this.sway*.76;
   const focus=target.set(b.x+x*look-z*lateral,mix(.68,1.09,opening)+this.jump*.48,b.z+z*look+x*lateral);
   const eye=cam.position.set(b.x-x*back,height+this.jump*.53,b.z-z*back);
   const carRoof=scratch.set(b.x,1.1+b.y*.71,b.z);
   let deficit=0;
   for(let o of blocks){
     const need=heightToClear(o,eye,carRoof,b.x-eye.x,b.z-eye.z);
     deficit=Math.max(deficit,need-eye.y);
   }
   // Near a row of roofs, let the occlusion pass hide blockers rather
   // than repeatedly lifting and dropping the phone camera by a storey.
   const lift=clamp(deficit,0,handheld?(steady?0:1.4):7.4);
   this.rise=mix(this.rise,lift,f(handheld?3.5:lift>this.rise?8.5:3));
   eye.y+=this.rise;
   for(let o of blocks){
      const need=heightToClear(o,eye,carRoof,b.x-eye.x,b.z-eye.z);
      o.obj.visible=need<=eye.y;
   }
   if(shake>0&&this.rattle>0){
     const r=this.rattle*this.rattle*shake;
     const s=.18*r*Math.sin((this.t-this.lastRattle)*80),k=.27*r*Math.sin((this.t-this.lastRattle)*61);
     eye.y+=s;eye.x+=z*k;eye.z-=x*k;
     focus.x-=z*k*.24;focus.z+=x*k*.24;
   }
   cam.aspect=ratio;
   cam.fov=49.32+slim*16.35+fast*2.06+hv*4.36-opening*4.21-this.pulse*1.49*shake;
   if(opening>0&&ratio>1)cam.setViewOffset(innerWidth,innerHeight,-innerWidth*.107*opening,0,innerWidth,innerHeight);
   else if(cam.view?.enabled)cam.clearViewOffset();
   cam.updateProjectionMatrix();cam.lookAt(focus);
   if(!steady&&!fixed&&!handheld)cam.rotateZ(this.sway*.016);
   cam.updateMatrixWorld();
   return cam;
 }
}
export class WorldView{
 constructor(renderer){
   this.renderer=renderer;
   const scene=this.scene=new T.Scene();
   this.sun=new T.DirectionalLight(0xffedcc,2.3);
   this.sun.castShadow=true;
   this.sun.shadow.mapSize.set(2048,2048);
   Object.assign(this.sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:117});
   this.sun.shadow.bias=-.00028;this.sun.shadow.normalBias=.023;
   const ambient=new T.HemisphereLight(0xdef0ff,0xf6d2bd,1.77);
   scene.add(this.sun,this.sun.target,ambient);
   this.atmosphere=new Atmosphere(scene,this.sun,ambient);
   this.regions=[];
   this.supplies=new SupplyView(scene);this.looseWheel=new LooseWheel(scene);
   this.rig=new CameraRig();
   this.hero=models.makeHero();this.mods=new Attachments(this.hero);this.skyhook=new SkyhookView(scene);
   this.arcs=new ElectricArcs(this.hero);
   this.shield=new Shield(this.hero);
   this.power=new PowerMount(this.hero);
   this.deployed=new DeployedTools(scene);
   this.cars=[this.hero,...Array.from({length:PATROL_FLEET},(_,i)=>models.makeCop(i%3)),models.makeTank(),...Array.from({length:16},(_,i)=>models.makeCivilian(i%8))];
   this.cars.push(models.makeCivilian(8),models.makeCivilian(9));
   this.winch=new WinchView(scene);this.guide=new Guide(scene);
   this.exhaust=this.cars.map((car,i)=>i&&i<=PATROL_FLEET||i>=this.cars.length-2?exhaust(car,i>PATROL_FLEET):null);
   this.shadows=this.cars.map((_,i)=>shadow(i===PATROL_FLEET+1?8.75:7.29,i===PATROL_FLEET+1?5.49:3.86,.96));
   this.peds=Array.from({length:44},(_,i)=>models.makePed(i));
   this.feet=this.peds.map(()=>shadow(1.43,1.17,.75));
   this.wrecks=new Wrecks(scene);
   this.heli=models.makeHeli?.()||new T.Group();
   this.wrecks.warm(this,PATROL_FLEET);
   scene.add(...this.cars,...this.shadows,...this.peds,...this.feet,this.heli);
   this.frustum=new T.Frustum();this.viewProj=new T.Matrix4();this.ball=new T.Sphere(v(),4);
 }
 select(g){
   useTerrain(g.solids);
   if(this.active?.map===g.map)return;
   if(this.active){this.active.rubble?.restore();this.active.root.visible=false}
   let region=this.regions[g.stage];
   if(!region){
     const root=new T.Group(),map=g.map;
     this.scene.add(root);
     const art=g.stage===2?new PortView(root,map):g.stage===3?new BaseView(root,map):g.stage===4?new QuarryView(root,map):g.stage===5?new StormView(root,map):g.stage===6?new NeonView(root,map):null;
     const blocks=art?art.blocks:makeCity(root).occluders;
     const street=new Streets(root,map);
     const rim=art&&g.stage<=3?new Outskirts(root,g.stage):null;
     if(!art)this.ferry=new Ferry(root);
     region=this.regions[g.stage]={root,map,blocks,street,art,rim};
   }
   this.active=region;region.root.visible=true;
   this.street=region.street;this.blocks=region.blocks;
   for(let i=0;i<this.cars.length;i++)this.cars[i].visible=this.shadows[i].visible=false;
   for(let i=0;i<this.peds.length;i++)this.peds[i].visible=this.feet[i].visible=false;
 }
 reset(g){
   if(g)this.select(g);
   this.wrecks.reset();this.active?.rubble?.restore();this.street?.reset();this.rig.reset();
 }
 inside(b,r){
   this.ball.center.set(b.x,b.y+1,b.z);this.ball.radius=r;
   return this.frustum.intersectsSphere(this.ball)
 }
 render(g,state,delta,fx){
   this.select(g);
   const renderer=this.renderer,c=g.car;
   if(g.demolition)this.active.rubble??=new Rubble(this.active.root,this.blocks);
   const occluders=g.demolition?this.blocks.filter((_,i)=>g.mission.plots[i].hp):this.blocks;
   const cam=this.rig.pose(g,delta,state,occluders);
   if(g.flyIn)openingCamera(g,cam,occluders);
   const low=state.low;
   this.frustum.setFromProjectionMatrix(this.viewProj.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
   const focus=g.mission.state==='sail'?ahead.set(c.x-1,0,c.z):ahead.set(c.x+Math.cos(this.rig.viewAngle)*13,0,c.z+Math.sin(this.rig.viewAngle)*13);
   const step=low?.188:.094;
   this.sun.target.position.set(Math.round(focus.x/step)*step,0,Math.round(focus.z/step)*step);
   this.street.draw(g,focus,low?43:63,cam);
   const t=(g.t||this.rig.t)+(g.ending?.age||0);
   this.atmosphere.draw(g,cam,state,t,focus);
   recordDispatchView(g,this.frustum,cam,this.scene.fog?.far);
   this.active.art?.draw(g,cam,state,delta,this);
   this.active.rim?.draw(t,state);
   if(g.demolition)this.active.rubble.draw(g,state,cam);
   this.deployed.draw(g);
   this.looseWheel.draw(g);
   g.cars.forEach((b,i)=>{
     const obj=this.cars[i],s=this.shadows[i];
     s.visible=obj.visible=!b.split&&!(g.stage===5&&b.job)&&b.active&&(i===0||(this.inside(b,6)));
     if(!obj.visible)return;
     const flip=b.spin,scale=b.scale;
     obj.scale.setScalar(scale);
     const lift=b.kind==='tank'?1.17:.79;
     const y=b.y+Math.abs(Math.sin(flip))*.39*scale;
     obj.rotation.set(flip,-b.a,b.tilt,'YXZ');
     obj.position.set(b.x,y+lift*scale,b.z).sub(scratch.set(0,lift*scale,0).applyQuaternion(obj.quaternion));
     const args={hero:g.profile.hero,time:t,speed:b.speed,roll:b.roll,pitch:b.pitch,steer:b.steer,damage:b.damage*.81,aim:b.aim,fire:b.fire};
     if(!i)this.mods.set(g.profile,g.rig.swing);
     this.exhaust[i]?.(b,t);
     if(!i)Object.assign(args,{skyhook:g.accessory==='skyhook',skyPull:g.skyhook.pull,nitro:clamp(g.rush*3),punch:g.punch,engine:state.engine,ram:state.ram,armor:state.armor,paint:state.paint,tow:true,heavyWinch:!!state.tow,winchLevel:state.tow,hauls:g.hauls,steady:state.steady});
     obj.userData.update?.(args);
     if(b.kind==='cop')shadeLightBar(g,b,obj);
     s.rotation.set(-PI/2,-b.a,0,'YXZ');s.position.set(b.x,.036,b.z);
     s.material.opacity=.83*scale*clamp(1-b.y/10,.18,1);
   });
   g.people.forEach((p,i)=>{
     const o=this.peds[i],s=this.feet[i];
     s.visible=o.visible=distance(c,p)<(low?32:51)&&this.inside(p,2.2);
     if(!o.visible)return;
     const y=p.y+.98+(p.rest>0?-.656*clamp(p.rest/.4):0);
     o.rotation.set(p.spin*.247,-p.a,p.spin,'YXZ');
     o.position.set(p.x,y,p.z).sub(scratch.set(0,.95,0).applyQuaternion(o.quaternion));
     o.userData.update?.({time:t,speed:p.speed,tumble:p.y>0?1:clamp(p.rest*2)});
     s.position.set(p.x,.022,p.z);s.material.opacity=.73*clamp(1-p.y*.23,.11,1);
   });
   this.wrecks.draw(g,cam,state);
   this.heli.visible=g.heli.active&&!g.skyhook.split;
   if(this.heli.visible){
     const h=g.heli;this.heli.position.set(h.x,h.y,h.z);
     const s=g.skyhook,action=s.phase!=='idle'&&s.phase!=='clear';
     this.heli.rotation.set(action?s.roll:Math.sin(t*.94)*.093,-h.a,action?s.pitch:-.16,'YXZ');
     this.heli.userData.update?.({time:action?s.rotorTime:g.t,speed:12,damage:action?s.damage:0});
     for(const name of ['blue','red']){
       const lamp=this.heli.getObjectByName(name);if(lamp)lamp.visible=s.lights;
     }
   }
   this.arcs.draw(g,state);
   this.shield.draw(g,state);
   this.power.set(g.profile,g.power,t);
   if(this.twins)this.twins.root.visible=false;
   if(this.vault)this.vault.root.visible=false;
   if(g.stage===2&&!g.demolition)(this.twins??=new TwinsView(this.scene)).draw(g,cam,state,delta,this);
   if(g.stage===3&&!g.demolition)(this.vault??=new VaultView(this.scene)).draw(g,cam,state,delta,this);
   this.skyhook.draw(g,cam,state,delta);
   this.supplies.draw(g,state);this.guide.draw(g);this.winch.draw(g,cam,state,delta);
   if(g.stage===1)this.ferry.draw(g,cam,state,delta);
   if(fx)fx.draw(g,cam,state);
   renderer.render(this.scene,cam);
   return cam;
 }
}
