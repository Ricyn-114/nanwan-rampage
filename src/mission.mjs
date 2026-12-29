import {dt,clamp,wrap,mix,distance,PI,roadX,roadZ} from './drive.mjs';
import {free,clear,Navigator} from './paths.mjs';
import {vehicle,handle} from './motion.mjs';
import {pads} from './objects.mjs';
import {jobs,quoteJob} from './economy.mjs';
import {closePier,approach,crossStreet,takeSkid} from './ambush.mjs';

export const DOCK={x:-118,z:-27}, MOUTH={x:-95,z:-27};
export const DEPARTURE_TIME=2.4;
const cargo=[0,...jobs[1]];
export const loops=[
 [[94,25],[94,-25],[-34,-25],[-34,25]],
 [[94,26],[94,80],[-95,80],[-95,26]],
 [[34,25],[34,-80],[-94,-80],[-94,25]],
 [[-94,-26],[-94,79],[31,79],[31,-26]],
 [[93,-26],[93,25],[-32,25],[-32,-26]],
 [[93,-79],[-94,-79],[-94,-26],[93,-26]]
].map(arr=>arr.map(([x,z])=>({x,z})));

export function van(job,pos,route,i=0){
 const a=Math.atan2(route[i].z-pos.z,route[i].x-pos.x);
 const b=vehicle('car',pos.x,pos.z,a,job+31);
 const armor=job===1?2:4;
 return Object.assign(b,{job,route,i,armor,full:armor,stun:0,immune:0,wrong:0,
   escapePhase:'cruise',escapeLeft:0,escapeBoost:0,escapeCooldown:0,
   vx:Math.cos(a)*5,vz:Math.sin(a)*5,weight:job===1?3.72:4.8,d:1.38,r:1.08,nav:new Navigator()});
}
function spawnSecond(g){
 const c=g.car,choices=[];
 for(let j=1;j<loops.length;j++){
   const route=loops[j];
   for(let i=0;i<route.length;i++){
     const a=route[(i+3)%4],z=route[i],len=distance(a,z);
     for(let off=12;off<len-8;off+=10){
       const x=mix(a.x,z.x,off/len),y=mix(a.z,z.z,off/len);
       const p={x,z:y},d=distance(p,c);
       if(d<57||!free(x,y,2.36)||g.cars.some(o=>o.active&&distance(o,p)<6))continue;
       const f=((x-c.x)*Math.cos(c.a)+(y-c.z)*Math.sin(c.a))/d;
       const face=((z.x-a.x)*Math.cos(c.a)+(z.z-a.z)*Math.sin(c.a))/len;
       const bias=clear(c,p,1)?13:0;
       const score=Math.abs(d-76)-8*f-bias*.38+6*Math.abs(face)+g.rng()*11;
       choices.push({p,route,i,score});
     }
   }
 }
 const best=choices.sort((a,b)=>a.score-b.score)[0]||{p:loops[5][0],route:loops[5],i:1};
 return van(2,best.p,best.route,best.i);
}
function vanPhase(g,b,phase,duration){
 b.escapePhase=phase;b.escapeLeft=duration;
 if(phase==='cruise')return;
 const event=phase==='alert'?'vanAlert':phase==='burst'?'vanBurst':'vanRecover';
 g.event(event,b,{job:b.job,duration});
}

// Only a visible approach triggers a getaway. Each burst commits to one
// street, with a braking window if the driver reaches a corner or gets hooked.
function escapeVan(g,b,bend,remaining){
 const c=g.car,heavy=b.job===2;
 const canRun=!bend&&remaining>14&&b.stun===0&&g.tow!==b&&b.reverse===0&&b.y<.6;
 const burst=heavy?1.7:1.38;
 b.escapeLeft=Math.max(0,b.escapeLeft-dt);
 b.escapeCooldown=Math.max(0,b.escapeCooldown-dt);
 if(b.escapePhase==='cruise'){
   const gap=distance(c,b);
   const approach=(b.x-c.x)*c.vx+(b.z-c.z)*c.vz;
   if(canRun&&!b.escapeCooldown&&remaining>21&&gap<(heavy?36:35)&&
     (gap<14||approach>4*gap)&&clear(c,b,.61)){
     vanPhase(g,b,'alert',heavy?.46:.57);
   }
 }else if(b.escapePhase==='recover'){
   if(!b.escapeLeft)vanPhase(g,b,'cruise',0);
 }else if(!canRun||b.escapePhase==='burst'&&!b.escapeLeft){
   b.escapeCooldown=heavy?4.21:5.38;
   vanPhase(g,b,'recover',heavy?2.17:2.68);
 }else if(b.escapePhase==='alert'&&!b.escapeLeft){
   vanPhase(g,b,'burst',burst);
 }
 b.escapeBoost=b.escapePhase==='burst'?clamp(Math.min(burst-b.escapeLeft,b.escapeLeft)/.15):0;
}

export function driveVan(g,b){
 b.immune=Math.max(0,b.immune-dt);b.stun=Math.max(0,b.stun-dt);
 if(distance(b,b.route[b.i])<7)b.i=(b.i+1)%4;
 const goal=b.route[b.i];
 b.nav.update(goal);
 if(Math.abs(b.speed)<1.8&&b.stun===0&&g.tow!==b)b.stuck+=dt;
 else b.stuck=0;
 // If queued behind a slow NPC, steer around it before resorting to
 // reversing. Do not evade the player by changing position or velocity.
 if(b.stuck>.36&&!b.detour&&!b.reverse){
   const x=Math.cos(b.a),z=Math.sin(b.a);
   const blocker=g.cars.find(o=>{
     if(o===b||o===g.car||!o.active||o.y>1.5)return false;
     const dx=o.x-b.x,dz=o.z-b.z;
     const forward=x*dx+z*dz;
     return forward>1&&forward<7&&Math.abs(x*dz-z*dx)<2.32;
   });
   if(blocker){
     const away=x*(blocker.z-b.z)>z*(blocker.x-b.x)?-1:1;
     for(const side of [away,-away]){
       const p={x:b.x+5*x-side*3.84*z,z:b.z+5*z+side*3.84*x,until:g.t+.88};
       if(free(p.x,p.z,1.9)&&clear(b,p,1.46)&&!g.cars.some(o=>o!==b&&o.active&&distance(o,p)<3.2)){
         b.detour=p;break;
       }
     }
   }
 }
 if(b.detour&&(g.t>b.detour.until||distance(b,b.detour)<2||b.stun>0||b.reverse||g.tow===b))b.detour=null;
 if(b.stuck>1.15){b.stuck=0;b.reverse=.68}
 b.reverse=Math.max(0,b.reverse-dt);
 const target=b.detour||b.nav.target(b,goal);
 const angle=wrap(Math.atan2(target.z-b.z,target.x-b.x)-b.a);
 const hard=Math.abs(angle)>.58,near=distance(g.car,b)<22;
 const remaining=distance(b,goal);
 escapeVan(g,b,Math.abs(angle)>.41,remaining);
 const burst=b.escapePhase==='burst',braking=b.escapePhase==='recover'||remaining<12;
 const cruise=b.job===1?(near?11.5:9.6):(near?14.7:12.4);
 const max=hard?7.1:burst?(b.job===1?26:25.6):braking?(b.job===1?8.15:10.1):cruise;
 const gas=b.reverse>0?-.85:hard?.59:1;
 handle(b,b.stun>0?0:gas,clamp(angle*2.11,-1,1),max,burst?(b.job===1?57:45):braking?19:12,12,2.72);
}

export class Mission{
 constructor(g){
   this.offer=quoteJob(g);
   this.state='hunt';this.left=40;this.loot=0;this.sail=0;this.offset=0;
   this.blocks=[];this.followSecond=false;this.stations=(g.map?.pads||pads).map(p=>({...p,spent:false}));
   this.guide=new Navigator();this.route=[];this.guideTime=0;
   this.maxEmp=g.support==='cell'?2:1;
   this.emp=this.maxEmp;this.empAt=-20;this.nextPulse=0;this.firstAt=-1;this.lastAlert=11;
   this.double=false;
   const p={x:-3,z:25.1};
   g.vans=[van(1,p,loops[[0,1,2,1][g.profile.runs%4]]),Object.assign(vehicle('car',0,0,0),{active:false,job:2})];
   this.target=g.vans[0];
 }
 get boat(){return this.state==='escape'&&!this.followSecond}
 recalc(g){
   const landing=this.offset?{x:DOCK.x-this.offset,z:DOCK.z}:DOCK;
   const target=this.boat?landing:this.state==='hunt'?g.vans[0]:g.vans[1];
   this.target=target;
   const c=g.car;
   if(this.boat){
     // Route through the mouth, so the last segment never points through the sea wall.
     if(c.x<-92&&Math.abs(c.z+27)<5.4)this.route=[{x:c.x,z:c.z},landing];
     else this.route=this.guide.route(c,MOUTH).concat(landing);
   }else this.route=this.guide.route(c,{x:target.x,z:target.z});
   this.guideTime=g.t+.105;
 }
 toggle(g){
   if(this.state!=='escape'||this.double)return false;
   this.followSecond=!this.followSecond;this.recalc(g);
   g.event('guide',g.car,{boat:this.boat});return true;
 }
 hit(g,b,force,source){
   if(!b.active||!b.alive||b.immune>0||!b.job||g.done||this.state==='sail')return false;
   const c=g.car;
   b.immune=.77;b.armor=Math.max(0,b.armor-force);
   b.impact=1;b.damage=.88*(1-b.armor/b.full);
   g.heat=Math.max(14,g.heat+4);g.lastAct=g.t;g.hidden=0;
   if(b.armor>0){
     b.stun=Math.max(.46,b.stun);
     const a=Math.atan2(b.z-c.z,b.x-c.x);
     b.vx+=Math.cos(a)*8;b.vz+=Math.sin(a)*8;
     if(source==='ram'||source==='boost'){
       c.vx*=.39;c.vz*=.39;g.rush=0;g.wait=Math.min(g.wait,.99);
     }
     g.event('armour',b,{job:b.job,left:b.armor,source});
     return false;
   }
   const a=distance(c,b)<12?Math.atan2(b.z-c.z,b.x-c.x):b.a;
   g.launch(b,Math.cos(a),Math.sin(a),true,false);
   this.loot+=cargo[b.job];g.hauls++;
   g.event('payday',b,{job:b.job,value:cargo[b.job]});
   g.wait=0;
   if(b.job===1){
     this.state='escape';this.firstAt=g.t;g.heat=Math.max(g.heat,28);
     Object.assign(g.vans[1],spawnSecond(g));
     closePier(g,this);
   }else{
     this.double=true;this.secondAt=g.t;g.heat=Math.max(90,g.heat);
     this.followSecond=false;
     g.tankAfter=0;
   }
   this.recalc(g);return true;
 }
 surge(g){
   if(!this.emp||this.state==='sail'||g.done||g.t<this.nextPulse)return;
   this.emp--;this.empAt=g.t;this.nextPulse=g.t+.38;
   if(g.shock>0){g.shock=0;g.event('discharge')}
   const c=g.car;
   g.event('pulse',c);
   g.captured=0;g.wait=0;
   g.heli.mark=null;g.heli.timer=4.5;
   for(const b of g.cars){
     if(b===c||!b.active||!b.alive||distance(b,c)>16||!clear(c,b))continue;
     if(b.job){b.stun=3.15;continue}
     if(b.kind==='tank'){b.activeShot=null;b.timer=4.65;b.stun=3.15;continue}
     const a=Math.atan2(b.z-c.z,b.x-c.x);
     if(b.kind==='cop')g.launch(b,Math.cos(a),Math.sin(a),true);
     else {b.timer=2.3;b.vx*=.27;b.vz*=.27}
   }
   for(const block of this.blocks)if(distance(c,block)<16)this.smash(g,block);
 }
 smash(g,block){
   if(block.broken)return;
   block.broken=true;block.brokenAt=g.t;
   block.side=Math.sign(block.z-g.car.z)||1;
   g.event('barricade',block);
   g.addMoney(block,440,1.7,'破路障');
 }
 impact(g,b){crossStreet(g,this.intercept,b)}
 blockade(g,b){
   if(this.state!=='escape'||b.x>-75||Math.abs(b.z+27)>11)return;
   const hero=b===g.car;
   if(hero)takeSkid(g,this,b);
   if(b.y>1.35)return;
   const speed=Math.hypot(b.vx,b.vz);
   if(!hero&&b.owned<=0)return;
   for(const block of this.blocks){
     if(block.broken||Math.abs(block.x-b.x)>(hero&&g.rush>0?4.45:2.77)||Math.abs(block.z-b.z)>2.93)continue;
     const hard=g.rush>0||g.t-this.empAt<.37||!hero;
     if(!hard&&speed<.65)continue;
     this.smash(g,block);
     // Two panels can overlap the same bumper. Charge the impact once per row.
     if(hero&&!hard&&this.lastRow!==block.x){
       this.lastRow=block.x;
       b.vx*=.6;b.vz*=.6;g.damage(8,'barrier');
       g.event('slow',block);
     }
   }
 }
 service(g){
   const c=g.car;
   for(const p of this.stations)if(!p.spent&&c.y<1&&distance(p,c)<3.92&&(g.hp<g.maxHp||this.emp<this.maxEmp)){
     p.spent=true;const gain=Math.min(25,g.maxHp-g.hp);
     g.hp+=gain;c.damage=1-g.hp/g.maxHp;
     this.emp=this.maxEmp;this.nextPulse=0;g.event('repair',p,{gain});
   }
   if(g.t>=this.guideTime)this.recalc(g);
 }
 tick(g){
   if(g.done)return;
   this.service(g);
   const c=g.car;
   if(this.state!=='escape')return;
   approach(g,this);
   // In the last seven seconds the ferry creeps away. The ten-metre apron
   // still overlaps the quay at zero, including for a last-second crawl.
   this.offset=4.8*clamp(1-this.left/7)**2;
   if(this.flewAt&&c.y===0){
     if(c.x<-104&&Math.abs(c.z+27)<5.61)g.event('notice',c,{title:'飞越封锁！'});
     this.flewAt=0;
   }
   // The last part of the boarding ramp is on the sea side of the collision boundary.
   if(c.x<-113-this.offset&&Math.abs(c.z+27)<5.61&&c.y<1.31&&!this.flewAt){
      this.state='sail';this.boardedAt=g.t;this.start={x:c.x,z:c.z,a:c.a,offset:this.offset};
      g.tow=g.flick=null;g.slip=false;g.rush=g.punch=g.queued=0;
      g.heli.mark=null;g.tank.activeShot=null;
      c.slide=c.impact=c.w=c.steer=0;
      g.event('board');return;
   }
   if(g.t>this.firstAt)this.left=Math.max(0,this.left-dt);
   if(this.left<=0){this.state='lost';g.finish('missed');return}
   if(this.left<=this.lastAlert-1){this.lastAlert--;g.event('tick',c,{left:this.lastAlert})}
 }
 depart(g){
   this.sail+=dt;
   const c=g.car,u=clamp(this.sail/1.08),f=1-(1-u)**3;
   const gap=this.start.offset||0;
   this.offset=gap+10.7*clamp((this.sail-.35)/(DEPARTURE_TIME-.35))**2;
   c.x=mix(this.start.x+gap,-120.1,f)-this.offset;c.z=mix(this.start.z,-27,f);
   c.a=wrap(this.start.a+wrap(PI-this.start.a)*f);c.speed=18*(1-u)**2;
   c.y=mix(c.y,0,.11);c.vx=c.vz=c.w=c.vy=0;c.roll*=.87;c.pitch*=.87;c.tilt*=.87;
   if(g.heli.active){
     g.heli.x+=dt*9;g.heli.z-=dt*5;g.heli.y+=dt*7;
     g.heli.a=wrap(g.heli.a+clamp(wrap(-.56-g.heli.a),-dt*2.5,dt*2.5));
   }
   if(this.sail>=DEPARTURE_TIME)g.finish('escaped');
 }
}
