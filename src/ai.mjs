import {clamp,dt,PI,wrap,norm,distance,spot,roadX,roadZ,mix} from './drive.mjs';
import {clear,free,civilRoutes} from './paths.mjs';
import {solids} from './layout.mjs';
import {vehicle,handle} from './motion.mjs';
import {airIntercept} from './air.mjs';
import {retreat, outsideView} from './dispatch.mjs';
export {dispatch as deploy} from './dispatch.mjs';
// Heat grows from sustained visual contact, never from time alone.
// Scripted mission limits are applied in beforeStep. Do not change lastAct:
// breaking line of sight must immediately start an honest escape.
export function patrolPressure(g){
 const c=g.car;
 if(!g.stars||g.trial||g.heat<=0||g.heat>=103||
    (g.stage===1&&!g.demolition&&!g.manhunt&&!g.mission.double&&!(g.profile.cleared&1))){
   g.contactTime=0;return;
 }
 let eyes=0;
 for(const b of g.cops){
   if(b.active&&b.alive&&!b.retiring&&b!==g.tow&&!(b.stun>0)&&
      distance(b,c)<29&&clear(b,c,.38))eyes++;
 }
 g.contactTime=eyes?Math.min(6,(g.contactTime||0)+dt):0;
 if(g.contactTime<1.6)return;
 const rate=(eyes>1?2.85:2.05)*(g.contactTime>4?1.32:1);
 g.heat=Math.min(103,g.heat+dt*rate);
}
export function retirePatrol(g,b){
 if(g.stars){b.retiring=false;b.exit=null;chase(g,b);return}
 b.retiring=true;
 unstuck(b);retreat(g,b);
}
const dir=(b,p)=>Math.atan2(p.z-b.z,p.x-b.x);
export function placeTraffic(r,b,first){
 const road=civilRoutes[b.id];
 let i=(b.id*13+5)%road.length;
 for(let j=0;j<road.length;j++){
   const p=road[i];
   if((first||outsideView(r,p,8))&&distance(p,r.car)>(first?18:49)&&!r.cars.some(o=>o!==b&&o.active&&distance(o,p)<8)&&
      !r.props.some(o=>!o.broken&&distance(o,p)<o.r+1.8)){
     Object.assign(b,vehicle('car',p.x,p.z,p.a,b.id),{index:(i+1)%road.length,vx:6*Math.cos(p.a),vz:6*Math.sin(p.a)});
     return;
   }
   i=(i+19)%road.length;
 }
}
function unstuck(b){
 if(Math.abs(b.speed)<1.8)b.stuck+=dt;else b.stuck=0;
 if(b.stuck>1.12){b.reverse=.95;b.stuck=0}
 b.reverse=Math.max(0,b.reverse-dt);
}
export function civil(r,b){
 const road=civilRoutes[b.id];
 if(distance(b,road[b.index])<5.87)b.index=(b.index+1)%road.length;
 let d=wrap(dir(b,road[b.index])-b.a);
 unstuck(b);
 const nearby=distance(b,r.car)<9;
 let gas=b.reverse?-.66:Math.abs(d)>.97?.32:1;
 if(b.timer>0){gas=0;b.timer-=dt}
 handle(b,gas,clamp(d*1.97,-1,1),nearby?11:7.3+(b.id%4)*.87,11,9,2.42);
}
export function chase(r,b){
 if(!b.active)return;
 const tank=b.kind==='tank',p=r.car,dist=distance(b,p);
 if(dist<=97)b.awayAt=null;
 const pressure=clamp(r.stars-3,0,3);
 const lead=tank?.4:dist<11?.061:[.21,.42,.11,.61,.27][b.id%5];
 const pred={x:p.x+p.vx*lead,z:p.z+p.vz*lead};
 // The first car keeps the rear bumper in sight. A pair goes for the
 // shoulders, and the next approaches the crossing ahead of the player.
 if(!tank&&pressure&&dist>6&&b.id>0&&Math.abs(p.speed)>5){
   const side=b.id%3===0?0:b.id%2?1:-1;
   const time=clamp((dist-5)*.044,0,side?.85:1.21);
   const bend=clamp(p.w*time*.36,-.48,.48);
   const forward=clamp(p.speed*time,-16,side?16:24);
   const across=side*clamp((dist-6)*.46,0,3.15);
   const cut=spot(p,forward*Math.cos(bend),across+forward*Math.sin(bend));
   if(free(cut.x,cut.z,2)&&clear(p,cut,1.25)&&clear(b,cut,1.85)){
     pred.x=cut.x;pred.z=cut.z;
   }
 }else if(!tank&&r.stars===3&&dist>9&&b.id>0&&Math.abs(p.speed)>5){
   const side=b.id%2?1:-1;
   const cut=spot(p,clamp(dist*.46,5,14)*Math.sign(p.speed),side*clamp((dist-9)*.32,0,2.75));
   if(free(cut.x,cut.z,2)&&clear(b,cut,1.85)){
     pred.x=cut.x;pred.z=cut.z;
   }
 }
 const target=r.nav.target(b,free(pred.x,pred.z,2)?pred:p);
 const d=wrap(dir(b,target)-b.a);
 unstuck(b);
 const slow=Math.abs(d)>.8;
 let gas=b.reverse?-.85:Math.abs(d)>1.85?.48:1,turn=clamp(d*1.87,-1,1);
 if(b.reverse>0)turn=Math.sign(d);
 if(!tank){
   if(dist>8)for(let o of r.cops)if(o!==b&&o.active&&o.alive){
     const near=distance(b,o);
     if(near<6){
       const side=wrap(dir(b,o)-b.a);
       if(Math.abs(side)<1.39)turn=clamp(turn-Math.sign(side)*.61,-1,1);
     }
   }
   // Stagger charges across the squad. Briefly commit to one bearing so
   // a sharp turn makes the interceptor overshoot instead of homing in.
   // A flashing light and sound precede the shove. Skip it if normal
   // closing speed alone would cause a collision before the driver can turn.
   const warning=.34,duration=warning+.56+pressure*.064;
   const closing=((b.vx-p.vx)*(p.x-b.x)+(b.vz-p.vz)*(p.z-b.z))/Math.max(dist,.1);
   // On a motorway run, save the burst until it can actually reach the
   // bumper. A bend or an obstructed lane ends the straight-line sprint.
   const straight=r.stars>=3&&Math.abs(d)<.24&&
     p.vx*Math.cos(b.a)+p.vz*Math.sin(b.a)>24&&clear(b,p,1.72);
   if(pressure&&r.t>=(b.ramReady||0)&&b.age>.83&&!b.reverse&&b.speed>8&&
      dist>8&&dist<(straight?15:21+pressure*1.6)&&dist-5>closing*(warning+.23)&&
      Math.abs(d)<.28&&b.y<.35&&p.y<1&&r.tow!==b&&
      clear(b,p,1.27)&&!r.cops.some(o=>o!==b&&o.active&&o.alive&&o.ramUntil>r.t-.62)){
     b.ramUntil=r.t+duration;
     b.ramStart=r.t+warning;
     b.ramReady=r.t+4.54-.38*pressure;
     b.ramAim=dir(b,target);
     r.event('copCharge',b,{duration});
   }
   if(!pressure||r.tow===b||b.y>.5||b.owned>0)b.ramUntil=0;
   const left=(b.ramUntil||0)-r.t;
   const time=r.t-(b.ramStart||0);
   b.ramWindup=left>0?Math.max(0,-time):0;
   b.ramBoost=left>0?clamp(Math.min(time,left)/.1):0;
   if(b.ramBoost){
     const steer=clamp(wrap(b.ramAim-b.a)*2.3,-.56,.56);
     handle(b,1,steer,(straight?37:33)+2.4*pressure,76,11,1.94);return;
   }
   const cooling=b.ramUntil>0&&left<=0&&left>-.84;
   // High-alert patrols can reel in an upgraded car on a long straight.
   // They still have to brake for a bend or after committing to a charge.
   const cruise=19.94+r.stars*.798;
   const pursuit=pressure?mix(cruise,28.4+2.32*pressure,clamp((dist-9)/19)):dist>31?27.6:cruise;
   const top=slow?11:cooling?14:straight?Math.max(pursuit,30+pressure*3.3):pursuit;
   handle(b,gas,turn,top,22+pressure*3.8+(straight?12:0),9,2.75+pressure*.084);return;
 }
 handle(b,dist<12?0:gas,turn,slow?7.3:14,13,10,1.92);
 // Keep the shell warning fixed after lock. Project along the visible
 // stretch of road only, shortening the lead at walls and blind corners.
 let aimAt=b.activeShot;
 if(!aimAt){
   aimAt=p;
   const speed=norm(p.vx,p.vz);
   const leadTime=Math.min(1.04+.13*pressure,32/Math.max(speed,1));
   for(let u=leadTime;u>.15;u-=.22){
     const q={x:p.x+p.vx*u,z:p.z+p.vz*u};
     if(free(q.x,q.z,.5)&&clear(p,q,.53)&&clear(b,q,.32)){aimAt=q;break}
   }
 }
 const off=wrap(dir(b,aimAt)-b.a-b.aim);
 b.aim=wrap(b.aim+clamp(off,-dt*2.25,dt*2.25));
 b.timer-=dt;
 if(b.activeShot){
   const point=b.activeShot;
   point.left-=dt;
   if(point.left<=0){
     b.activeShot=null;
     // Rushing the gunner can put the locked blast inside its own hull.
     if(distance(b,point)<point.r+2||!clear(b,point,.17)){b.timer=.7;return}
     b.fire=1;b.timer=2.48-.19*pressure;
     r.event('cannon',b,{aim:b.aim+b.a});
     r.explode(point,7.26,'tank');
   }
 }else if(b.timer<=0&&dist>11&&dist<52&&distance(b,aimAt)>10&&Math.abs(off)<.38&&clear(b,p,.17)){
   b.activeShot={x:aimAt.x,z:aimAt.z,left:1.5,r:7.26};r.event('lock',aimAt);
 }
}
export function air(r){
 const h=r.heli,c=r.car;
 if(r.stars<3){
   h.mark=null;h.timer=0;
   if(!h.active)return;
   // Break away above the roofline before retiring the aircraft. Cancel the
   // searchlight immediately; an existing aircraft can turn back if recalled.
   r.skyhook.lights=false;h.leaving=true;
   h.y+=dt*19;
   h.x+=Math.cos(h.a)*dt*13;h.z+=Math.sin(h.a)*dt*13;
   if(h.y>25&&(!r.dispatchView||outsideView(r,h,11)))h.active=false;
   return;
 }
 const p=spot(c,10.2+2.3*Math.sin(r.t*.52),5.4*Math.sin(r.t*.79));
 if(!h.active){
   // Enter above the real lens, including high fixed and portrait cameras.
   const eye=r.dispatchView||c;
   Object.assign(h,{x:eye.x,z:eye.z,y:Math.max(25,(eye.y||0)+18),active:true,
     enteredAt:r.t,leaving:false,
     timer:Math.max(r.stars>=4?.62:.88,r.mission.empAt+4.5-r.t),a:c.a});
   while(r.dispatchView&&!outsideView(r,h,10)&&h.y<92)h.y+=5;
 }
 if(h.leaving){h.leaving=false;h.timer=Math.max(h.timer,.62)}
 r.skyhook.lights=h.enteredAt==null||r.t-h.enteredAt>.37;
 h.a=wrap(h.a+clamp(wrap(dir(h,c)-h.a),-dt*1.95,dt*1.95));
 h.x=mix(h.x,p.x+c.vx*.52,dt*1.81);h.z=mix(h.z,p.z+c.vz*.52,dt*1.81);
 // Dip into the chase camera during acquisition and climb after release.
 // Keep the existing roof clearance, even with the searchlight active.
 const diving=h.mark?h.mark.phase!=='live':h.timer<.6;
 let height=(diving?5.62:7.31)+.24*Math.sin(r.t*1.95);
 for(const block of r.solids||solids){
   const dx=Math.abs(h.x-block.x)-block.w*.5,dz=Math.abs(h.z-block.z)-block.d*.5;
   const margin=Math.max(dx,dz);
   if(margin<7)height=Math.max(height,block.h+1.9-Math.max(0,margin-2)*1.6);
 }
 h.y+=clamp((height-h.y)*dt*(height<h.y?3.72:12),-31*dt,48*dt);
 airIntercept(r);
}
export function crowd(r){
 const result=[];
 for(let i=0;i<44;i++){
   let x=0,z=0;
   for(let attempt=0;attempt<38;attempt++){
     let lane=Math.floor(r.rng()*4),sign=r.rng()>.5?1:-1;
     x=(r.rng()-.5)*180;z=roadZ[lane]+sign*(6.7+r.rng()*1.8);
     if(i%3===2){x=roadX[lane]+sign*7.2;z=(r.rng()-.5)*158}
     if(i<9){x=-62+i*6.3;z=i%2?22:33}
     if(i>=9&&i<14){x=(i-11)*7;z=(i%2?1:-1)*2.64}
     if(free(x,z,.66)&&!r.props.some(o=>distance(o,{x,z})<o.r+.45))break;
   }
   const a=r.rng()*PI*2;
   result.push({i,x,z,a,y:0,vx:0,vz:0,vy:0,spin:0,rot:0,rest:0,fright:0,walk:r.rng()*3.8,speed:0});
 }
 return result;
}
export function pedestrians(r){
 for(const p of r.people){
   if(p.y>0||p.vy>0){
     p.vy-=dt*15.8;p.y+=p.vy*dt;p.spin+=p.rot*dt;
     const x=p.x+p.vx*dt,z=p.z+p.vz*dt;
     if(free(x,z,.37)){p.x=x;p.z=z}
     else {p.vx*=-.52;p.vz*=-.52}
     if(p.y<=0){p.y=0;p.vy=0;p.rest=1.55;p.spin=PI/2;p.fright=2}
     continue;
   }
   if(p.rest>0){p.rest-=dt;p.spin=clamp(p.rest/.43)*PI/2;continue}
   p.spin=0;
   let danger=9,threat=null;
   for(const b of r.cars){
     if(!b.active||b.y>1.47||b.vx*b.vx+b.vz*b.vz<19)continue;
     let dx=p.x-b.x,dz=p.z-b.z,ds=dx*dx+dz*dz;
     if(ds>100)continue;
     let f=Math.cos(b.a)*dx+Math.sin(b.a)*dz,side=Math.cos(b.a)*dz-Math.sin(b.a)*dx;
     if(Math.abs(f)<b.d+b.r+.18&&Math.abs(side)<b.r+.23){
       const speed=norm(b.vx,b.vz),s=b===r.car&&r.rush>0?1.15:.78;
       p.vx=b.vx*.42+Math.cos(p.a)*3;p.vz=b.vz*.42+Math.sin(p.a)*3;p.vy=clamp(3.1+speed*.23,4,10)*s;
       p.rot=(side>0?1:-1)*(6+r.rng()*4);p.speed=0;
       if(b===r.car)r.event('boing',p);
       break;
     }
     if(ds<danger*danger&&f>0){threat=b;danger=Math.sqrt(ds)}
   }
   if(threat){
     if(threat===r.car&&p.fright<=0&&Math.abs(r.car.speed)>11&&p.vy===0)r.event('fright',p);
     p.a=dir(threat,p);p.fright=1.6
   }
   p.fright-=dt;p.walk-=dt;
   if(p.walk<=0&&p.fright<=0){p.walk=r.rng()*7+1.3;p.a=Math.round(r.rng()*4)*PI/2;p.idle=r.rng()<.23}
   p.speed=p.fright>0?4.74:p.idle?0:1.06+.19*(p.i%4);
   const x=p.x+Math.cos(p.a)*p.speed*dt,z=p.z+Math.sin(p.a)*p.speed*dt;
   if(free(x,z,.55)){p.x=x;p.z=z}else p.a+=PI*.5;
 }
}
