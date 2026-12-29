import {dt,clamp,distance} from './drive.mjs';
import {clear} from './paths.mjs';

// At four stars the pilot alternates between dropping a grid and committing
// to a low pass. The exposed line gives even a stock tow hook a counter.
export function grabWindow(g){
 const m=g.heli.mark;
 return !!(m?.claw&&m.age>=m.warn&&m.age<=m.counter&&g.skyhook.phase==='idle'&&!g.tow);
}
export function canPullDown(g){
 return g.skyhook.phase==='idle'&&g.heli.active&&!g.heli.leaving&&!g.tow&&
   (g.accessory==='skyhook'||grabWindow(g));
}
export function startClaw(g){
 const h=g.heli,c=g.car;
 if(!h.clawNext||g.stars<4||g.trial||g.mission.state==='sail')return false;
 if(distance(h,c)>29||!clear(c,h,.42)||h.y>13)return false;
 const fast=g.stars>=6;
 const warn=fast?.53:.68,drop=warn+.51;
 h.clawNext=false;
 h.mark={claw:true,phase:'dive',age:0,warn,drop,counter:drop+(fast?.74:.96),
    release:drop+(fast?1.64:1.87),danger:g.stars,side:Math.sin(h.a-c.a)<0?-1:1,
    x:c.x,z:c.z,y:c.y,blocked:0};
 g.event('clawAim',c);
 return true;
}
function cut(g,reason){
 const h=g.heli;
 h.timer=reason==='cover'?2.8:reason==='hit'?2.35:3.36;
 h.mark=null;
 if(reason==='shield')g.shieldHit=g.t;
 if(reason==='rush'){
    g.wait=0;
    g.addMoney(g.car,660,1,'挣断磁索');
 }
 g.event('clawEnd',g.car,{reason});
}
export function updateClaw(g,m){
 const c=g.car,h=g.heli;
 m.age+=dt;
 m.x=c.x;m.z=c.z;m.y=c.y;
 if(distance(c,h)>35||!clear(c,h,.19))m.blocked+=dt;
 else m.blocked=0;
 if(m.blocked>.089||g.stars<4||c.x< -103&&g.stage===1&&Math.abs(c.z+27)<6)return cut(g,'cover');
 if(m.phase==='dive'&&m.age>=m.warn){
   m.phase='cast';g.event('clawCast',c);
 }
 if(m.age<m.drop)return;
 if(g.supplies.shield>0)return cut(g,'shield');
 if(g.rush>0)return cut(g,'rush');
 if(c.y>1.4||g.rig.launched)return cut(g,'jump');
 if(m.phase==='cast'){
   if(g.spareJammer){
     g.spareJammer--;return cut(g,'jammer');
   }
   m.phase='drag';
   c.vx*=.78;c.vz*=.78;g.event('clawGrip',c);
 }
 // Limited drag leaves steering authority. The tug is telegraphed, can be
 // severed at any time, and never teleports or rotates the player's truck.
 const t=clamp((m.age-m.drop)*3.1);
 const f=1-dt*(1.2+t*.86);
 c.vx=c.vx*f-t*Math.sin(c.a)*m.side*4.3*dt;
 c.vz=c.vz*f+t*Math.cos(c.a)*m.side*4.3*dt;
 if(m.age>=m.release){
   cut(g,'hit');
   g.damage([0,0,0,0,13,16,19][m.danger],'claw');
   c.vx*=.55;c.vz*=.55;
 }
}
