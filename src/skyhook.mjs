import {PI,clamp,dt,ease,mix,wrap,distance,roadX,roadZ} from './drive.mjs';
import {clear,free,X,Z} from './paths.mjs';
import {detachAircraft} from './crash.mjs';
import {canPullDown} from './magnet.mjs';
import {solids} from './layout.mjs';

const castTime=21*dt,pullTime=54*dt;
const position=b=>({x:b.x,z:b.z,y:b.y});

export function initSkyhook(g){
 return g.skyhook={phase:'idle',wait:0,pull:0,cast:0,age:0,
   roll:0,pitch:-.16,rotor:1,rotorTime:0,lights:true,damage:0};
}

export function trySkyhook(g){
 const s=g.skyhook,h=g.heli;
 if(!canPullDown(g)||g.done||g.mission?.state==='sail')return false;
 const reverse=!!h.mark?.claw,grid=!!h.mark&&!reverse;
 h.mark=null;h.clawNext=false;
 if(reverse)g.event('counterHook',g.car);
 const p=g.car,side=(h.z-p.z)*Math.cos(p.a)-(h.x-p.x)*Math.sin(p.a);
 Object.assign(s,{phase:'cast',age:0,start:position(h),yaw:h.a,sign:side<0?-1:1,
   rotorTime:g.t,roll:Math.sin(g.t*.94)*.093,lights:false});
 g.event('skyCast',p,{grid});
 return true;
}

// Pick a wide section of road ahead of the moving truck. The tail sweeps
// a 6.5 m radius, so a clear skid point alone is not enough for the spin.
function touchdown(g,s){
 const p=g.car,turn=clamp(p.w,-3,3);
 // Reel faster on a hairpin, before the chase camera rotates past the skid.
 s.duration=pullTime-.18*clamp((Math.abs(turn)-.9)/1.7);
 const a=p.a+turn*(s.duration-.09);
 const x=Math.cos(a),z=Math.sin(a),speed=Math.hypot(p.vx,p.vz);
 const half=turn*s.duration*.5,step=s.duration*(1-Math.abs(half)*.19);
 const lead={x:p.x+step*(p.vx*Math.cos(half)-p.vz*Math.sin(half)),
             z:p.z+step*(p.vz*Math.cos(half)+p.vx*Math.sin(half))};
 const aim={x:lead.x+11*x-3*s.sign*z,z:lead.z+11*z+3*s.sign*x};
 let best=Infinity;
 function candidate(u,v){
   const q={x:clamp(u,7-X,X-7),z:clamp(v,7-Z,Z-7)};
   if(!free(q.x,q.z,6.65))return;
   const forward=(q.x-lead.x)*x+(q.z-lead.z)*z;
   const side=Math.abs((q.x-lead.x)*z-(q.z-lead.z)*x);
   const score=distance(aim,q)+Math.max(0,6-forward)*.91+(clear(p,q,.6)?0:16)+
     Math.max(0,6-distance(lead,q))*4+Math.max(0,side-7-forward*.35)*2;
   if(score<best){best=score;s.land=q}
 }
 candidate(aim.x,aim.z);
 if(best>0)for(const ahead of [11,8,5,2])for(const lateral of [0,-4,4,-7,7]){
   candidate(lead.x+x*ahead-z*lateral,lead.z+z*ahead+x*lateral);
 }
 if(best>0)for(const offset of [0,-5,5,-11,11]){
   for(const u of roadX)candidate(clamp(aim.x,u-4.3,u+4.3),aim.z+offset);
   for(const v of roadZ)candidate(aim.x+offset,clamp(aim.z,v-4.3,v+4.3));
 }
 // Some docks have no six-metre shoulder. Scan all cross streets before
 // accepting a narrower touchdown and keep the wash on the street.
 if(!s.land)for(const u of roadX)for(const v of roadZ)candidate(u,v);
 if(!s.land)s.land={x:p.x,z:p.z};
 const q=s.land;
 // Skids keep sliding after contact. Shorten the runout at a blind bend.
 for(let d=5+Math.min(17,speed*.6);d>=0;d=Math.max(0,d-1)){
   const end={x:q.x+x*d,z:q.z+z*d};
   if(!d||free(end.x,end.z,6.65)&&clear(q,end,6.65)){s.end=end;break}
 }
}

function roof(x,z,map){
 let floor=0;
 for(const b of map?.solids||solids){
   const gap=Math.max(Math.abs(x-b.x)-b.w/2,Math.abs(z-b.z)-b.d/2);
   if(gap<6.65)floor=Math.max(floor,(b.h+1.2)*ease((6.65-gap)/2.3));
 }
 return floor;
}

// Rotor wash follows the taut cable back down the street. The skids also
// strike patrols directly during the slide. Walls stop both effects.
function sweep(g,s){
 const reach=Math.min(s.span,s.age*55+4);
 for(const b of g.cops){
   if(!b.active||!b.alive||b.y>2.4)continue;
   const x=b.x-s.land.x,z=b.z-s.land.z;
   const along=x*s.fx+z*s.fz,side=z*s.fx-x*s.fz;
   const contact=g.heli.y<1.9&&distance(g.heli,b)<4.3;
   const gust=s.age<s.span/55+.05&&along>=-5&&along<=reach&&Math.abs(side)<=5.5;
   if(!(contact||gust)||!clear(contact?g.heli:s.land,b,.32))continue;
   const sign=side<0?-1:1;
   g.launch(b,.6*s.fx-sign*.8*s.fz,.6*s.fz+sign*.8*s.fx,true);
 }
}

function clearance(g){
 const h=g.heli;
 if(h.y>6)return;
 for(const b of g.cars){
   if(!b.active||!b.alive||b.kind==='cop')continue;
   const d=distance(h,b);
   if(d>6)continue;
   const height=b.kind==='tank'?3.1:b.job||b===g.car?2.7:1.8;
   h.y=Math.max(h.y,(b.y+height)*ease((6-d)/2.6));
 }
}

function impact(g,s){
 const h=g.heli,c=g.car;
 h.x=s.land.x;h.z=s.land.z;h.y=.17;
 clearance(g);
 s.phase='fall';s.age=0;s.wait=10;
 const a=Math.atan2(c.z-h.z,c.x-h.x);
 s.fx=Math.cos(a);s.fz=Math.sin(a);
 s.span=clamp(distance(c,h)+10,14,25);
 g.addMoney(h,480,0,'拽落直升机');
 g.skyDowns++;g.event('skyHit',h);
 detachAircraft(g,h,s);
 sweep(g,s);
}

// Returns true while the hook controls the aircraft or the sky is clear.
// The normal pursuit AI takes over again with a fresh acquisition interval.
export function stepSkyhook(g){
 const s=g.skyhook,h=g.heli,p=g.car;
 if(s.phase==='idle')return false;
 h.mark=null;
 s.wait=s.wait>dt+1e-8?s.wait-dt:0;
 if(s.phase==='clear'){
   h.active=false;
   if(s.wait)return true;
   initSkyhook(g);return false;
 }
 if(!h.active||g.mission?.state==='sail'){
   h.active=false;s.phase='clear';s.cast=s.pull=0;
   return true;
 }
 s.age+=dt;
 const t=s.age;
 if(s.phase==='cast'){
   const u=clamp(t/castTime);
   s.cast=u;s.pull=ease(u*2);
   h.x+=p.vx*dt*.56;h.z+=p.vz*dt*.56;
   h.y=Math.max(roof(h.x,h.z,g),s.start.y-.44*u*u);
   s.roll=mix(s.roll,s.sign*.18,u);
   if(t>=castTime-1e-8){
     s.phase='pull';s.age=0;s.start=position(h);
     touchdown(g,s);
   }
 }else if(s.phase==='pull'){
   const u=clamp(t/s.duration);
   const f=1-(1-u)**2;
   h.x=mix(s.start.x,s.land.x,f);h.z=mix(s.start.z,s.land.z,f);
   h.y=Math.max(roof(h.x,h.z,g),mix(s.start.y,.17,u*u));
   clearance(g);
   h.a=wrap(s.yaw+s.sign*2.27*u*u);
   s.roll=s.sign*(.18-.11*u+.43*Math.sin(PI*u));
   s.pitch=-.16+.125*u-.19*Math.sin(PI*u);
   s.rotor=1-.43*u;s.damage=.65*u;
   if(t>=s.duration-1e-8)impact(g,s);
 }else{
   // After disintegration only the debris wake can knock patrols over.
   const slide=1-Math.exp(-1.94*t);
   h.x=mix(s.land.x,s.end.x,slide);h.z=mix(s.land.z,s.end.z,slide);
   h.a=wrap(s.yaw+s.sign*(2.27+3.77*(1-Math.exp(-2*t))));
   s.cast=1-ease(t/.18);s.pull=1-ease(t/.28);
   s.rotor=0;
   h.y=Math.max(.12,3.8*t-9.4*t*t);
   clearance(g);
   if(t<.87)sweep(g,s);
   if(t>=.87){
     h.active=false;h.timer=0;
     s.phase='clear';s.roll=s.pitch=s.damage=0;
     g.event('skyClear',h,{wait:s.wait});
   }
 }
 s.rotorTime+=dt*s.rotor;
 return true;
}
