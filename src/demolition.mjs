import {Mission,DEPARTURE_TIME} from './mission.mjs';
import {dt,distance,clamp,norm,spot,PI,ease,mix} from './drive.mjs';
import {useTerrain,registerSize,free,clear} from './paths.mjs';
import {initRail,moveRail,hitRail} from './port-rail.mjs';
import {hammerMask} from './ball.mjs';
import {edge,neighbours,wave,transfer,advanceWaves} from './demolition-wave.mjs';

const starts=[null,[-53,27,-PI/2],[32,-45,0],[0,0,-PI/4],[0,109,-PI/2],[-112,104,0],[-132,106,0]];
const limits=[0,6,8,10,12,14,16];
// Keeping the district completion bonus outside the multiplier makes the
// first getaway worthwhile without turning a large map into a money farm.
const fees=[0,93,130,176,160,166,165];
const completion=[0,650,1900,2550,3500,4400,5600];
const yardExits=[null,[[-96,-27],[96,27],[32,81],[-32,-81]],
  [[0,81],[0,-81],[96,27],[-96,-27]],[[96,0],[-96,0],[0,-81],[0,81]],
  [[0,109],[0,-109],[-139,0],[139,0]],[[132,0],[-132,0],[0,104],[0,-104]],
  [[-132,0],[132,0],[0,-106],[0,106]]];
const hard=new Set(['customs','steel','hotel','tea','cinema','warehouse','hangar','bunker','control','silo']);
const light=new Set(['fruit','frame','site','pier','tank','jet','radar','freight']);
export const quotas=(stage,count)=>[limits[stage],limits[stage]+5,limits[stage]+10,count];
export const rates=[1,1.5,2,3];
export const chargeMax=4,burstTime=4.5;

// Each collapsed block changes collision, navigation, line of sight and
// rendering together. The static layout remains untouched for the next run.
export class Demolition extends Mission{
 constructor(g){
   super(g);
   for(const van of g.vans)van.active=false;
   const [x,z,a]=starts[g.stage];
   Object.assign(g.car,{x,z,a});
   this.state='hunt';this.phase='wreck';this.gates=[];this.goldAt=-9;
   if(g.stage===2)initRail(g,this);
   this.plots=g.solids.map((body,id)=>{
     const hp=hard.has(body.kind)?3:light.has(body.kind)?1:2;
     return {id,body,hp,max:hp,hit:-5,at:-10};
   });
   neighbours(this.plots);
   this.waves=[];this.links=[];this.dominoes=0;this.swept=0;
   this.charge=0;this.fullAt=-1;this.burstLeft=0;this.bursts=0;
   this.burstHits=0;this.bestBurst=0;this.lastBurst=-10;
   this.count=0;this.district=g.stage;
   this.level=0;this.raw=0;this.marked=0;this.award=0;
   this.quotas=quotas(g.stage,this.plots.length);
   this.left=[0,70,76,88,104,112,120][g.stage];this.lastBreach=-10;this.chain=0;this.bestChain=0;
   this.timeCap=Math.max(this.left+12,105);
   this.pick(g);
 }
 get quota(){return this.quotas[this.level]}
 get boat(){return this.phase==='exit'}
 get risky(){return this.level>0}
 get multiplier(){return rates[this.level]}
 settleFee(){this.loot=this.award+Math.round(this.raw*this.multiplier)}
 // Return an accessible impact point on a street-facing wall.
 pick(g){
   const c=g.car,arr=[];
   const fast=this.charge===chargeMax||this.burstLeft>0;
   for(const plot of this.plots){
     if(!plot.hp)continue;
     const b=plot.body;
     for(const s of [-1,1]){
       for(const axis of ['x','z']){
         const x=b.x+(axis==='x'?s*(b.w/2+3):0),z=b.z+(axis==='z'?s*(b.d/2+3):0);
         if(!free(x,z,1.9))continue;
         const p={x,z,axis,s},d=distance(c,p);
         // Approach from the exposed side. A short straight line wins over
         // the face of the same building on the other side of a block.
         const side=s*(c[axis]-p[axis]);
         const ahead=Math.cos(Math.atan2(z-c.z,x-c.x)-c.a);
         // During a dash favour the next clear line through several
         // buildings. Don't turn the player back towards a falling wall.
         const score=d+(1-ahead)*(fast?35:10)+(side<-3?37:0)+(clear(c,p,.6)?0:24)
           +(plot.pending&&plot.pending.damage>=plot.hp?58:0)+g.rng()*(this.count?12:1);
         arr.push({p,plot,score});
       }
     }
   }
   arr.sort((a,b)=>a.score-b.score);
   this.bonus=arr[0]?.plot;
   this.hot=arr[0]?.p;
   if(!this.bonus&&this.count<this.plots.length){
     this.bonus=this.plots.find(p=>p.hp);
     this.hot={...edge(c,this.bonus.body),s:1,axis:'x'};
   }
   this.recalc(g);
 }
 recalc(g){
   const leave=this.boat;
   this.target=leave?this.exit:this.hot||g.car;
   this.route=this.guide.route(g.car,this.target);
   this.guideTime=g.t+.14;
   const mark=this.bonus;
   const markers=leave?[{body:this.exit,name:'撤离',tone:'green'}]:
     mark?[{body:this.hot,name:mark.hp===3?'重墙 ×2':'弱点 ×2',tone:'gold',hp:mark.hp,max:mark.max}]:[];
   const more=leave&&this.level<3&&this.count<this.plots.length;
   const next=more?this.quotas[this.level+1]:0;
   this.brief={
     timer:true,timerLabel:'封锁',markers,
     action:leave?'冲进撤离区':this.burstLeft?'直接穿楼':this.charge===chargeMax?'冲撞发动冲锋':
       mark?.hp===1?'击穿墙面':mark?.hp===3?'冲撞重墙':'瞄准黄框',
     value:this.loot+g.salvage,target:leave?'撤离 ×'+this.multiplier:'拆城 '+this.count+'/'+this.quota,
     toggle:more?'加码 ×'+rates[this.level+1]:'',
     hint:leave?(more?'绿圈收钱 · 加码拆到 '+next+' 栋'+(!this.level&&!(g.profile.kit&hammerMask)?' 拿破城锤':''):'冲进绿圈，带钱撤离'):
      this.burstLeft?'破城冲锋 · 直穿重墙，震爆邻楼':
      this.charge===chargeMax?'已蓄满 · 对准一排楼，再按冲撞':
      g.t-this.lastBreach<4?'连拆 '+this.chain+' 栋 · 4 秒内再拆蓄两格':
      mark?.hp===3?'重墙三格 · 拉开距离冲撞黄框':'助跑撞黄框多破一格 · 黄标双倍'
   };
 }
 beforeStep(g,input={}){
   if(g.stage===2)moveRail(g,this);
   if(this.burstLeft){
     this.burstLeft=Math.max(0,this.lastBurst+burstTime-g.t);
     // The driver can release the throttle, brake or pivot normally. The
     // blade extends again on acceleration while there is time left.
     if(this.burstLeft&&input.gas>0&&!g.flick&&!g.shock)g.rush=Math.max(g.rush,.29);
     if(!this.burstLeft){
       if(!this.boat)g.event('notice',g.car,{title:'冲锋结束 · 撞穿 '+this.burstHits+' 栋'});
       this.recalc(g);
     }
   }
   advanceWaves(g,this);
   if(g.t>1.8||this.count)g.heat=Math.max(g.heat,[10,42,64,103][this.level]+Math.min(38,this.count*2));
 }
 chargeUp(g){
   if(this.burstLeft||this.charge===chargeMax||this.count===this.plots.length)return;
   this.charge=Math.min(chargeMax,this.charge+(this.chain>1?2:1));
   if(this.charge!==chargeMax)return;
   this.fullAt=g.t;g.wait=0;
   g.event('refill',g.car,{reason:'demolition'});
   if(!this.boat&&this.count<this.quota)g.event('notice',g.car,{title:'已蓄满 · 下次冲撞直穿重墙！'});
 }
 discharge(g){
   this.charge=0;this.burstLeft=burstTime;this.lastBurst=g.t;
   this.burstHits=0;this.bursts++;
   g.captured=g.shock=0;
   const c=g.car,v=Math.max(0,35-norm(c.vx,c.vz));
   c.vx+=Math.cos(c.a)*v;c.vz+=Math.sin(c.a)*v;
   wave(g,this,c,true);
   g.event('slam',c,{radius:21,reason:'demolition'});
   g.event('notice',c,{title:'破城冲锋！4.5 秒直穿重墙'});
   this.recalc(g);
 }
 blockade(g,b){if(g.stage===2)hitRail(g,this,b)}
 toggle(g){
   if(!this.boat||this.level>=3||this.count===this.plots.length)return false;
   this.level++;this.phase='wreck';
   this.left=Math.min(this.timeCap,this.left+14);
   this.settleFee();
   g.hp=Math.min(g.maxHp,g.hp+15);g.car.damage=1-g.hp/g.maxHp;
   this.emp=this.maxEmp;g.wait=0;
   g.heat=[0,52,84,109][this.level];g.lastAct=g.t;g.hidden=0;
   g.event('notice',g.car,{title:'加码 ×'+this.multiplier+' · 再拆 '+Math.max(0,this.quota-this.count)+' 栋'});
   g.event('repair',g.car);
   if(this.count>=this.quota)this.extract(g);
   this.pick(g);
   return true;
 }
 extract(g){
   this.phase='exit';
   const exits=yardExits[g.stage].map(([x,z])=>({x,z}));
   this.exit=exits.sort((a,b)=>Math.abs(distance(a,g.car)-67)-Math.abs(distance(b,g.car)-67))[0];
   g.event('notice',g.car,{title:'可撤离 · 进绿圈收钱'});
   g.event('refill',g.car,{reason:'demolition'});
 }
 // Only a boosted bumper, a thrown car or an owned blast can break a wall.
 impact(g,b){
   const c=g.car,hero=b===c;
   if(hero&&this.charge===chargeMax&&g.lastBoost===g.t&&this.fullAt<g.t)this.discharge(g);
   const powered=hero&&this.burstLeft>0;
   if(!b.active||b.y>3.2||b.vacuum||hero&&(!g.rush||g.flick)||!hero&&(!(b.owned>0)||b.alive||norm(b.vx,b.vz)<12))return;
   const a=hero?b.a:Math.atan2(b.vz,b.vx);
   const tip=spot({...b,a},hero?b.d+1.61:b.d+.38);
   let best=null,d=hero?1.94:1.62;
   for(const p of this.plots)if(p.hp&&(powered||p.shaken||p.hit+.35<g.t)){
     const dist=distance(tip,edge(tip,p.body));
     if(dist<d){d=dist;best=p}
   }
   if(best){
     const heavy=!hero||g.power.thrust||g.profile.hero===2||g.profile.ram>=3;
     this.damage(g,best,powered?3:heavy?2:1,tip,hero);
     if(!hero)b.owned=0;
   }
 }
 blast(g,origin,radius){
   for(const p of this.plots)if(p.hp&&p.hit+.29<g.t&&distance(origin,edge(origin,p.body))<radius*.77)
     this.damage(g,p,radius>=10?2:1,origin);
 }
 hammer(g,s,radius){
   for(const p of this.plots){
     if(!p.hp||p.hit+.45>g.t||distance(s,edge(s,p.body))>radius)continue;
     this.damage(g,p,s.flying?2:1,s);
     if(!s.flying)break;
   }
 }

 damage(g,plot,amount,source,bumper=false,link=null){
   if(!plot.hp||this.state==='sail')return;
   const b=plot.body,c=g.car,point=edge(source,b),marked=plot===this.bonus;
   const gold=marked&&!link&&!this.boat,strong=link?link.strong:bumper&&this.burstLeft>0;
   // A mark belongs to one exposed face. Ramming the opposite side still
   // pays the marked rate, but the panel itself is the structural weak spot.
   const face=this.hot;
   const weak=gold&&face&&distance(point,face)<=4.18&&
     Math.abs(point[face.axis]-face[face.axis]+3*face.s)<.2&&
     (!bumper||g.t-g.lastBoost>=.15);
   if(weak)amount++;
   const xFace=Math.abs(point.x-b.x)-b.w/2>=Math.abs(point.z-b.z)-b.d/2;
   plot.nx=xFace?Math.sign(point.x-b.x)||1:0;
   plot.nz=xFace?0:Math.sign(point.z-b.z)||1;
   plot.point=point;plot.hit=g.t;plot.shaken=!!link;plot.hp=Math.max(0,plot.hp-amount);
   if(plot.hp){
     if(bumper){
       // Stop this stroke here. A single held boost cannot consume a
       // second layer during the same collision.
       const a=Math.atan2(c.z-point.z,c.x-point.x);
       c.vx=7.4*Math.cos(a);c.vz=7.4*Math.sin(a);
       c.impact=1;c.pitch=-.11;
       g.power.stop(g);g.rush=g.punch=0;
       g.wait=Math.min(.42,g.wait);
     }
     if(!link){
       g.event('dent',point,{nx:Math.cos(c.a),nz:Math.sin(c.a)});
       g.event('notice',point,{title:(weak?'命中弱点！':'墙裂了！')+'还剩 '+plot.hp+' 格'});
     }
     this.recalc(g);return;
   }
   plot.at=g.t;plot.from=point;plot.dx=link?.dx??Math.cos(c.a);plot.dz=link?.dz??Math.sin(c.a);
   plot.strong=strong;plot.indirect=!!link;
   if(link)this.dominoes++;
   else if(strong)this.bestBurst=Math.max(this.bestBurst,++this.burstHits);
   this.count++;if(gold)this.marked++;
   g.solids=g.solids.filter(o=>o!==b);
   registerSize(g.solids,g.map.extent);useTerrain(g.solids);g.nav.update(c);
   this.chain=g.t-this.lastBreach<=4?this.chain+1:1;
   this.bestChain=Math.max(this.bestChain,this.chain);this.lastBreach=g.t;
   this.chargeUp(g);
   const volatile=b.kind==='tank'||b.kind==='freight'||b.kind==='stack';
   wave(g,this,point,strong,!!link);
   if(strong||!link&&(weak||volatile))transfer(g,this,plot,strong,link?.depth||0);
   if(bumper){
     // Keep the impulse through the breach, including a car that started
     // its last stroke flush with the wall.
     const extra=Math.max(0,(strong?36:25)-(c.vx*plot.dx+c.vz*plot.dz));
     c.vx+=extra*plot.dx;c.vz+=extra*plot.dz;
   }
   const bonus=Math.min(3,this.chain-1)*.1;
   const rate=link ? .5 : gold ? 2 : 1;
   const fee=Math.round(fees[g.stage]*rate*(plot.max===3?1.5:1)*(1+bonus));
   const earned=Math.round((this.raw+fee)*this.multiplier)-Math.round(this.raw*this.multiplier);
   this.raw+=fee;this.settleFee();
   g.event('collapse',point,{id:plot.id,body:b,dx:plot.dx,dz:plot.dz,amount:earned});
   const title=link?'连爆半价':(gold?'双倍':'')+(bonus?'连拆 ×'+this.chain:weak?'破弱点':'拆除');
   g.event('score',point,{amount:earned,title,streak:this.chain});
   if(bonus){g.wait=0;if(g.t!==this.fullAt)g.event('refill',point,{reason:'demolition'})}
   else g.wait=Math.min(.45,g.wait);
   if(bumper&&g.rush>0)g.rush=Math.max(g.rush,strong?.52:.43);
   g.heat=clamp(g.heat+(gold?6:9),10,117);g.lastAct=g.t;g.hidden=0;
   if(gold){
     this.left=Math.min(this.timeCap,this.left+2);
     g.hp=Math.min(g.maxHp,g.hp+5);c.damage=1-g.hp/g.maxHp;
   }
   if(g.stage===3&&(b.kind==='tower'||b.kind==='radar')){
     this.emp=this.maxEmp;g.heli.mark=null;g.heli.timer=6;
     g.event('notice',point,{title:'夺取雷达 · 脉冲已补满'});
   }else if(volatile){
     // Fuel flashes on the far edge. The outward wave already applies
     // knockback, so the player won't be catapulted out of a clean run.
     if(!link)g.event('blast',b,{radius:9});
   }else if(this.count%3===0)g.supplies.grant(g,['rush','shield','magnet'][Math.floor(g.rng()*3)],point);
   if(this.count===this.quotas[0]){
     this.award=completion[g.stage];this.settleFee();
     g.event('score',c,{amount:this.award,title:'达标奖',streak:0});
   }
   if(this.count>=this.quota&&!this.boat)this.extract(g);
   if(this.count===this.plots.length){
     this.award+=2500;this.settleFee();this.left=Math.max(this.left,27);
     g.event('notice',c,{title:'全拆！另奖 2,500 · 进绿圈'});
   }
   if(marked||this.count===this.plots.length)this.pick(g);
   else this.recalc(g);
 }
 tick(g){
   if(g.done)return;
   this.service(g);
   const c=g.car;
   if(this.boat&&distance(c,this.exit)<6.3&&c.y<1.7){
     this.boardedAt=g.t;this.start={x:c.x,z:c.z};
     this.state='sail';g.clinched=true;
     this.burstLeft=this.charge=0;this.waves.length=this.links.length=0;
     g.tow=g.flick=null;g.rush=g.punch=g.queued=0;
     g.slip=false;g.heli.mark=null;g.tank.activeShot=null;
     c.slide=c.w=c.steer=0;g.event('board');
     return;
   }
   this.left=Math.max(0,this.left-dt);
   if(this.left<=0)g.finish('missed');
   if(this.left<=this.lastAlert-1){this.lastAlert--;g.event('tick',c)}
 }
 depart(g){
   this.sail+=dt;
   const u=ease(this.sail/.88),c=g.car;
   c.x=mix(this.start.x,this.exit.x,u);c.z=mix(this.start.z,this.exit.z,u);
   c.speed*=.92;c.vx=c.vz=c.vy=0;c.y*=.91;c.roll=c.pitch=c.tilt=0;
   if(this.sail>=DEPARTURE_TIME)g.finish('escaped');
 }
 camera(g,cam,blocks,opts){
   const u=ease(this.sail/2.3),c=g.car,x=innerWidth,y=innerHeight,tall=x<=y;
   if(!this.frame)this.frame={eye:cam.position.clone(),rot:cam.quaternion.clone(),fov:cam.fov};
   const {eye,rot,fov}=this.frame;
   const a=c.a+(opts.steady?0:1.55)*u;
   cam.position.set(mix(eye.x,c.x-12*Math.cos(a),u),mix(eye.y,7.35,u),mix(eye.z,c.z-12*Math.sin(a),u));
   cam.lookAt(c.x,.94,c.z);
   cam.quaternion.slerp(rot,1-u);
   cam.fov=mix(fov,tall?61:44,u);
   cam.setViewOffset(x,y,tall?0:-x*u*.16,tall?y*u*.2:0,x,y);
   cam.updateMatrixWorld();return cam;
 }
}
