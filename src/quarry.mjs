import {Mission,DEPARTURE_TIME} from './mission.mjs';
import {PI,dt,clamp,distance,mix,wrap,spot,ease,norm} from './drive.mjs';
import {clear,nearest,free} from './paths.mjs';
import {pillarSites,blastLanes} from './quarry-layout.mjs';

import {jobs} from './economy.mjs';
const [cash]=jobs[4],limit=165;
const exit={x:0,z:109};
const signs=['南柱','西南柱','西北柱','东北柱','东南柱'];

// Distance along a rounded rectangle, including the rolling radius of
// the haul trucks. Both drop points and contacts use the same transform.
function trace(b){
 const {w,north,south,travel}=b,r=10,h=south-north-2*r,u=w*2-2*r,arc=r*PI/2;
 let t=travel%(2*(h+u)+4*arc),x=r-w,z=north,a=0;
 for(const length of [u,h,u,h]){
   const straight=Math.min(length,t);
   x+=straight*Math.cos(a);z+=straight*Math.sin(a);
   if(t<=length)break;
   t-=length;
   const turn=Math.min(t,arc)/r;
   x+=r*(Math.sin(a+turn)-Math.sin(a));
   z+=r*(Math.cos(a)-Math.cos(a+turn));
   a+=turn;
   if(t<=arc)break;
   t-=arc;
 }
 Object.assign(b,{x,z,a,vx:b.speed*Math.cos(a),vz:b.speed*Math.sin(a)});
 return b;
}
function haul(w,north,south,travel,speed){
 return trace({w,north,south,travel,speed,stop:0,hit:-10});
}
function relief(g,m,hp){
 g.wait=g.captured=g.shock=0;
 g.hp=Math.min(g.maxHp,g.hp+hp);g.car.damage=1-g.hp/g.maxHp;
 m.emp=m.maxEmp;m.nextPulse=0;
 g.heli.mark=null;g.heli.timer=3.45;
}
function blow(g,p){
 p.fired=g.t;
 const c=g.car;
 // Airborne cars clear the shock front. No collision with invisible debris.
 if(distance(c,p)<p.r&&c.y<1.56&&clear(p,c,.08)){
   g.damage(p.damage,'quarry');
   if(!g.supplies.shield){
     c.vy=Math.max(c.vy,5.8);
     const a=Math.atan2(c.z-p.z,c.x-p.x);
     c.vx+=7*Math.cos(a);c.vz+=7*Math.sin(a);
   }
 }
 g.event('blast',p,{radius:p.r});
 for(const o of g.enemies){
   if(!o.active||!o.alive||distance(o,p)>p.r+1||!clear(p,o))continue;
   const a=Math.atan2(o.z-p.z,o.x-p.x);
   g.launch(o,Math.cos(a),Math.sin(a),true,true);
 }
 for(const o of g.props)if(!o.broken&&distance(o,p)<p.r&&clear(p,o))g.breakProp(o,p,true,true);
}

export class QuarryMission extends Mission{
 constructor(g){
   super(g);
   for(const b of g.vans)b.active=false;
   Object.assign(g.car,{x:0,z:109,a:-PI/2});
   this.left=limit;this.phase='plant';this.count=0;
   this.pillars=pillarSites.map(([x,z],i)=>({x,z,name:signs[i],at:null}));
   this.target=this.pillars[0];
   this.trucks=[haul(g.variant%2?96:54,-108,-54,20+g.variant*37,10.3),haul(96,0,108,84+g.variant*63,13.3)];
   this.blasts=[];this.nextWave=Infinity;this.warn=-5;this.side=0;
   this.recalc(g);
 }
 get boat(){return this.phase==='escape'}
 get pending(){return this.pillars.filter(p=>p.at===null)}
 recalc(g){
   const c=g.car,markers=[];
   const f=this.brief={markers,value:cash,timer:true,timerLabel:this.boat?'塌方':'封矿'};
   if(this.phase==='plant'){
     const todo=this.pending;
     f.action='撞'+this.target.name;f.target='装药 '+this.count+'/5';
     f.hint='高速撞黄柱装药 · 立刻驶出红圈';
     if(todo.length>1)f.toggle='换支柱';
     for(const body of todo)markers.push({body,name:body.name,tone:body===this.target?'gold':'blue'});
     if(g.t<this.warn)f.titleHint='速度太慢 · 贴着支柱冲撞';
   }else if(this.phase==='truck'){
     this.target=spot(this.trucks[0],-5.4);
     f.action='撞金色车尾';f.target='劫矿卡';
     f.hint=this.emp?'冲撞金色车尾 · 或贴近放脉冲':'避开车头 · 冲撞金色车尾';
     markers.push({body:this.target,name:'金锁',tone:'gold'});
   }else if(this.phase==='cargo'){
     this.target=this.crate;
     f.action='压过金箱';f.target='取金';
     f.hint='开过金箱 · 南口撤离';
     markers.push({body:this.target,name:'金箱',tone:'gold'});
   }else{
     const entering=!this.side&&c.z<-50&&Math.abs(c.x)>9;
     if(c.z>82)this.side=0;
     this.target=this.side?{x:this.side*54,z:106}:entering?{x:0,z:-49}:exit;
     f.action=this.side?'走侧路':entering?'进中央爆区':'冲出南口';f.target='南口撤离';
     f.hint=this.side?'沿侧路绕开爆区 · 南口绿圈撤离':'中央连爆 · 冲上跳台或走侧路';
     if(c.z<=82)f.toggle=this.side?'走爆区':'走侧路';
     markers.push({body:exit,name:'南口',tone:'green'});
     if(this.side)markers.push({body:this.target,name:'侧路',tone:'green'});
   }
   for(const b of this.trucks)if(distance(c,b)<30&&!(b===this.trucks[0]&&this.phase==='truck'))
     markers.push({body:b,name:b.stop>g.t?'已刹车':'重型矿卡',tone:b.stop>g.t?'blue':'red'});
   const threat=this.blasts.find(p=>!p.fired&&p.at-g.t<=1.65&&distance(c,p)<p.r+3);
   if(threat)f.titleHint='快出红圈！'+Math.ceil((threat.at-g.t)*10)/10+' 秒';
   this.route=this.guide.route(c,this.target);
   if(this.boat&&this.target!==exit)this.route.push(exit);
   this.guideTime=g.t+.1;
 }
 toggle(g){
   if(g.done||!this.brief.toggle||this.state==='sail')return false;
   if(this.phase==='plant'){
     const todo=this.pending;
     this.target=todo[(todo.indexOf(this.target)+1)%todo.length];
   }else if(this.boat)this.side=this.side?0:Math.sign(g.car.x)||1;
   else return false;
   this.recalc(g);
   g.event('notice',g.car,{title:this.boat?(this.side?'改走侧路':'直穿爆区'):'导航 · '+this.target.name});
   return true;
 }
 beforeStep(g){
   if(g.tick===1){g.heat=17;g.tankAfter=Infinity}
   if(!this.boat)g.heat=clamp(g.heat,this.count>=3?43:0,this.count<2?40:61);
   else g.heat=Math.max(g.heat,87);
   for(const b of this.trucks){
     const top=b===this.trucks[0]?(this.phase==='truck'?14:10.3):13.3;
     b.speed=mix(b.speed,g.t<b.stop?0:top,g.t<b.stop?.24:.022);
     b.travel+=b.speed*dt;trace(b);
   }
 }
 // The inactive job slots preserve the fleet indices. Kinematic haul
 // trucks don't participate in the ordinary tow / launch lifecycle.
 drive(){}
 hit(){return false}
 impact(){}
 ignite(g,p,delay,r,damage){
   this.blasts.push({x:p.x,z:p.z,at:g.t+delay,start:g.t,r,damage,fired:0});
 }
 plant(g,p){
   p.at=g.t;this.count++;
   relief(g,this,8);
   g.heat=Math.max(g.heat,this.count<2?23:44);g.lastAct=g.t;g.hidden=0;
   g.event('barricade',p);g.addMoney(p,1600,0,'装药');
   this.ignite(g,p,1.78,12.5,24);
   // The broken charge head starts a fuse running towards the cliff.
   // Its second detonation can sweep police off the next corner.
   this.ignite(g,{x:p.x+Math.sign(p.x||1)*10,z:p.z},2.13,7,14);
   if(this.count>=2&&p.x){
     const dir=Math.sign(p.z);
     // Leave a gap in the centre of the fork. One branch runs along the
     // ring road and the other catches a pursuer cutting the hairpin.
     for(const side of [-1,1]){
       const q={x:p.x,z:p.z+side*dir*19};
       this.ignite(g,q,2.55,8.3,19);
     }
   }
   if(this.count<5){
     this.target=nearest(this.pending,g.car);
     if(this.count===3)g.supplies.grant(g,'rush',p);
     g.event('notice',p,{title:'已装药 '+this.count+'/5 · 快离开红圈！'});
   }else{
     this.phase='truck';this.trucks[0].stop=g.t+2;
     g.event('notice',p,{title:'矿卡金锁已开 · 追上撞车尾！'});
   }
   this.recalc(g);
 }
 unload(g,b){
   if(this.phase!=='truck')return;
   this.phase='cargo';this.unloaded=g.t;
   const back=spot(b,-5.4);
   // Throw the box onto the road behind the truck, including on a bend.
   let drop=back;
   for(let d=13;d>=6;d--){
     const q=spot(b,-d);
     if(free(q.x,q.z,3)&&clear(back,q,2)){drop=q;break}
   }
   this.crate={...drop,start:back};b.stop=g.t+2;
   g.wait=g.captured=0;
   g.event('barricade',back);
   g.event('notice',back,{title:'金箱掉了！开过去拿'});
   this.recalc(g);
 }
 surge(g){
   const old=this.emp;
   super.surge(g);
   if(this.emp===old)return;
   for(const b of this.trucks){
     if(distance(b,g.car)>16||!clear(g.car,b,.16))continue;
     b.stop=g.t+3;
     if(b===this.trucks[0])this.unload(g,b);
   }
 }
 blockade(g,o){
   if(g.done||!o.alive||o.y>3.8)return;
   const hero=o===g.car;
   if(hero&&this.phase==='plant'&&o.y<2.1){
     for(const p of this.pending){
       if(distance(o,p)>7||!clear(o,p))continue;
       const tip=spot(o,o.d+(g.rush?1.48:0));
       const d=distance(o,p);
       if(distance(tip,p)<3.6||d<3.65){
         if(g.rush||norm(o.vx,o.vz)>9){
           this.plant(g,p);break;
         }
         this.warn=g.t+1.2;
         const a=Math.atan2(o.z-p.z,o.x-p.x);
         o.x=p.x+Math.max(3.65,d)*Math.cos(a);o.z=p.z+Math.max(3.65,d)*Math.sin(a);
       }
     }
   }
   for(const b of this.trucks){
     if(distance(o,b)>13||!clear(b,o))continue;
     if(hero&&this.phase==='truck'&&b===this.trucks[0]&&o.y<3.4){
       const rear=spot(b,-4.7);
       if(distance(spot(o,o.d+(g.rush?1.3:0)),rear)<4.12&&(g.rush||o.speed>9))this.unload(g,b);
     }
     const dx=Math.cos(b.a),dz=Math.sin(b.a);
     const along=clamp(dx*(o.x-b.x)+dz*(o.z-b.z),-3.05,3.05);
     const axis=spot(b,along),d=distance(axis,o);
     const reach=o.r+2.97+o.d*Math.abs(Math.cos(o.a-Math.atan2(o.z-axis.z,o.x-axis.x)));
     if(d>=reach)continue;
     const a=Math.atan2(o.z-axis.z,o.x-axis.x),x=Math.cos(a),z=Math.sin(a);
     const hit=(b.vx-o.vx)*x+(b.vz-o.vz)*z;
     if(!hero&&o.kind==='cop'&&hit>6){
       g.launch(o,x,z,true,true);continue;
     }
     o.x=axis.x+x*reach;o.z=axis.z+z*reach;
     if(hit>0){o.vx+=x*hit*1.18;o.vz+=z*hit*1.18}
     if(hero&&hit>6&&g.t>b.hit+1){
       b.hit=g.t;g.event('bump',o);
       if(along>1&&b.stop<=g.t){g.damage(16,'quarry');b.stop=g.t+.95}
       else if(g.rush&&b.stop<=g.t)b.stop=g.t+1.55;
     }
   }
 }
 grab(g){
   this.state=this.phase='escape';this.firstAt=g.t;
   this.loot=cash;g.hauls=1;
   this.left=Math.min(this.left,36);
   relief(g,this,18);g.supplies.grant(g,'rush');
   g.heat=92;g.lastAct=g.t;g.hidden=0;g.tankAfter=0;
   this.nextWave=g.t;
   g.event('payday',this.crate,{value:cash,job:1});
   this.recalc(g);
 }
 tick(g){
   if(g.done)return;
   const c=g.car;
   this.service(g);
   if(this.phase==='cargo'&&g.t-this.unloaded>.58&&c.y<2.5&&distance(c,this.crate)<5)this.grab(g);
   if(g.t>=this.nextWave){
     blastLanes.forEach((z,i)=>this.ignite(g,{x:0,z},1.85+i*.67,10.2,28));
     this.nextWave=g.t+3.35;
   }
   for(const p of this.blasts)if(!p.fired&&g.t>=p.at)blow(g,p);
   if(this.blasts.length)this.blasts=this.blasts.filter(p=>!p.fired||g.t-p.at<1.4);
   if(g.done)return;
   if(this.boat&&distance(c,exit)<7&&c.y<2.5){
     this.state='sail';this.boardedAt=g.t;this.start={x:c.x,z:c.z,a:c.a};
     g.clinched=true;
     g.tow=g.flick=null;g.rush=g.punch=g.queued=g.rig.swing=g.captured=0;
     g.slip=false;g.heli.active=false;g.heli.mark=null;g.tank.activeShot=null;
     g.skyhook.phase='clear';g.skyhook.pull=g.skyhook.cast=0;
     c.slide=c.impact=c.w=c.steer=0;this.blasts=[];
     this.recalc(g);g.event('board',c,{value:this.loot});return;
   }
   this.left=Math.max(0,this.left-dt);
   if(!this.left){g.finish('missed');return}
   if(this.left<=this.lastAlert-1){this.lastAlert--;g.event('tick',c,{left:this.lastAlert})}
 }
 depart(g){
   const c=g.car;
   this.sail+=dt;
   const u=ease(this.sail/.92);
   c.x=mix(this.start.x,0,u);c.z=this.start.z+this.sail*10.8;
   c.a=this.start.a+wrap(PI/2-this.start.a)*u;
   c.speed=10.8;c.vx=c.vz=c.vy=0;c.y*=.92;c.tilt*=.9;c.roll*=.9;c.pitch*=.9;
   if(this.sail>=DEPARTURE_TIME)g.finish('escaped');
 }
 camera(g,cam,blocks,opts){
   const c=g.car,u=ease(this.sail/1.7),w=innerWidth,h=innerHeight,tall=w<=h;
   if(!this.frame)this.frame={eye:cam.position.clone(),rot:cam.quaternion.clone(),fov:cam.fov};
   const {eye,rot,fov}=this.frame;
   cam.position.set(mix(eye.x,opts.fixed||opts.steady?0:4,u),mix(eye.y,5.8,u),mix(eye.z,c.z-15,u));
   cam.lookAt(c.x,1.2,c.z);cam.quaternion.slerp(rot,1-u);
   cam.fov=mix(fov,tall?59:47,u);
   cam.setViewOffset(w,h,tall?0:-w*u*.14,tall?h*u*.19:0,w,h);
   cam.updateMatrixWorld();return cam;
 }
}
