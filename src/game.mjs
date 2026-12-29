import {PI,tau,clamp,mix,wrap,dt,norm,distance,randomStream,spot} from './drive.mjs';
import {chapterBits,firstOpen,canRun,huntReady,hasQuake,goals} from './progression.mjs';
import {armBreakup,testBreakup} from './crash.mjs';
import {TwinsMission} from './twins.mjs';
import {VaultMission} from './vault.mjs';
import {Demolition} from './demolition.mjs';
import {hammerMask} from './ball.mjs';
import {Mission,driveVan,DEPARTURE_TIME} from './mission.mjs';
import {specials,newRig,leap,sweep,slam,extend} from './mods.mjs';
import {initSkyhook,trySkyhook,stepSkyhook} from './skyhook.mjs';
import {Winch} from './winch.mjs';
import {fleet,Power,powers,durability,speed} from './fleet.mjs';
import {Supplies} from './supplies.mjs';
import {solids,districts} from './layout.mjs';
import {objects,freshRamps,rampSize,pads,jumps} from './objects.mjs';
import {portMap} from './port-layout.mjs';
import {baseMap} from './base-layout.mjs';
import {QuarryMission} from './quarry.mjs';
import {NeonMission} from './neon.mjs';
import {neonMap} from './neon-layout.mjs';
import {StormMission} from './storm.mjs';
import {quarryMap} from './quarry-layout.mjs';
import {stormMap} from './storm-layout.mjs';
export const maps=[null,{solids,districts,pads,jumps},portMap,baseMap,quarryMap,stormMap,neonMap];
import {gates} from './city-gates.mjs';
import {clear,Navigator,nearest,civilRoutes,X,Z,registerSize,useTerrain} from './paths.mjs';
import {handle,vehicle,contact,integrate,bounce} from './motion.mjs';
import {patrolPressure,deploy,retirePatrol,placeTraffic,civil,chase,air,crowd,pedestrians} from './ai.mjs';

export const levels=[1,17,42,64,84,103];
export const PATROL_FLEET=8;
export const warnings=['畅行','巡警追击','增援封路','直升机锁定','坦克出动','夹击冲撞','全城围捕'];
import {upgrades,repeatRun,retainedLoot,takeHome,creditBonus} from './economy.mjs';
export {upgrades};
export const gadgets=[
 {key:'jammer',name:'空中干扰机',desc:'每局自动挡下首次电击或磁爪',price:4800},
 {key:'cell',name:'双芯电容',desc:'脉冲上限 1 → 2，快修补满',price:7200},
 {key:'flywheel',name:'回收飞轮',desc:'掀翻两辆追兵，连冲 7 秒',price:9500},
 {key:'rescue',name:'应急护盾',desc:'耐久降到 35 时护盾撑 8 秒',price:11600}
];
// Gadgets remain owned and can be swapped freely in the single rack.
export function fitGadget(profile,slot){
 const def=gadgets[slot-1];
 if(!def)return false;
 const mask=1<<(slot-1);
 if(!(profile.owned&mask)){
   if(profile.bank<def.price)return false;
   profile.bank-=def.price;profile.owned|=mask;
 }
 profile.gadget=profile.gadget===slot?0:slot;
 return true;
}
export const defaultProfile=()=>({chapter:1,cleared:0,medals:0,manhunt:false,hunted:0,visits1:0,visits2:0,visits3:0,visits4:0,visits5:0,visits6:0,best1:0,best2:0,best3:0,best4:0,best5:0,best6:0,lastBounty:0,cueMode:0,quietCrowd:false,bank:0,best:0,combo:0,peak:0,runs:0,total:0,armor:0,engine:0,ram:0,tow:0,tires:0,shockwave:0,cooler:0,screen:0,paint:0,owned:0,gadget:0,special:1,chassis:1,
 hero:0,fleet:1,paint0:0,paint1:1,paint2:4,kit:0,power:0,
 demolition:false,smashed1:0,smashed2:0,smashed3:0,smashed4:0,smashed5:0,smashed6:0,rubble1:0,rubble2:0,rubble3:0,rubble4:0,rubble5:0,rubble6:0,
 guideSeen:false,music:58,effectsOff:false,muted:false,steady:false,fixed:false,shake:38,low:false,flash:true,first:true,firstJump:false,seed:43856,longest:0,tanks:0,wins:0,doubles:0,fastest:0,bestDouble:0});
export const coatings=[
 {name:'工程黄',color:'#ffa215'},
 {name:'番茄红',color:'#d93628'},
 {name:'孔雀绿',color:'#18ac98'},
 {name:'桃花粉',color:'#ffa7bd'},
 {name:'炭黑',color:'#333940'},
 {name:'飞跃蓝',color:'linear-gradient(90deg,#176be1 30%,#fff 30% 43%,#176be1 43% 53%,#fff 53% 66%,#176be1 66%)',goal:'单次飞跃 35 米',locked:p=>p.longest<35},
 {name:'赤金虎',color:'repeating-linear-gradient(120deg,#68132c 0 8px,#ffc241 8px 12px)',goal:'掀翻一辆坦克',locked:p=>!p.tanks},
 {name:'夜航白',color:'linear-gradient(125deg,#faf7de 0 26%,#178788 26% 45%,#e45d32 45% 55%,#16475a 55% 72%,#faf7de 72%)',goal:'通关前三关',locked:p=>(p.cleared&7)!==7},
 {name:'风暴眼',color:'linear-gradient(115deg,#382a66 25%,#46eddc 25% 43%,#fff6ce 43% 51%,#ff7040 51% 65%,#382a66 65%)',goal:'通关前五关',locked:p=>(p.cleared&31)!==31},
 {name:'金街夜行',color:'linear-gradient(114deg,#102729 0 25%,#ffc94c 26% 34%,#102729 35% 51%,#ffe39b 52% 60%,#c7641a 61% 72%,#123537 73%)',goal:'通关全部六关',locked:p=>(p.cleared&chapterBits)!==chapterBits}
];
export function repairProfile(raw){
 const safe=defaultProfile();
 if(raw&&typeof raw==='object'){
   for(const [k,v] of Object.entries(safe)){
     const valid=['fastest','bestDouble','longest'].includes(k)?Number.isFinite(raw[k]):Number.isSafeInteger(raw[k]);
     if(typeof v==='number'&&valid&&raw[k]>=0)safe[k]=Math.min(1e10,raw[k]);
     if(typeof v==='boolean'&&typeof raw[k]==='boolean')safe[k]=raw[k];
   }
   for(let u of upgrades)safe[u.key]=Math.min(safe[u.key],u.cost.length);
   safe.shake=Math.min(100,safe.shake);
   safe.music=Math.min(100,safe.music);
   safe.cleared&=chapterBits;safe.hunted&=chapterBits;safe.medals&=safe.cleared;
   if(!huntReady(safe)||safe.demolition)safe.manhunt=false;
   if(safe.cueMode>3)safe.cueMode=0;
   if(!('cleared' in raw)&&safe.wins){safe.cleared=1;safe.visits1=safe.runs;safe.best1=safe.best}
   if(!canRun(safe,safe.chapter))safe.chapter=safe.chapter>6?1:firstOpen(safe,safe.demolition);
   if(!coatings[safe.paint]||coatings[safe.paint].locked?.(safe))safe.paint=0;
   safe.fleet=(safe.fleet&7)|1;safe.kit&=(1<<powers.length)-1;
   if(!fleet[safe.hero]||!(safe.fleet&(1<<safe.hero)))safe.hero=0;
   if(safe.power>powers.length||!(safe.kit&(1<<(safe.power-1))))safe.power=0;
   fleet.forEach((hero,i)=>{
     const n=safe['paint'+i];
     if(!coatings[n]||coatings[n].locked?.(safe))safe['paint'+i]=hero.paint;
   });
   safe['paint'+safe.hero]=safe.paint;
   safe.owned&=15;
   safe.chassis=(safe.chassis&15)|1;
   if(safe.special>specials.length||safe.special&&!(safe.chassis&(1<<(safe.special-1))))safe.special=1;
   if(safe.gadget>gadgets.length||!(safe.owned&(1<<(safe.gadget-1))))safe.gadget=0;
 }
 return safe;
}
export function purchase(profile,key){
 const item=upgrades.find(it=>it.key===key);
 const price=item?.cost[profile[key]];
 if(!price||price>profile.bank)return false;
 profile[key]++;profile.bank-=price;return true;
}
const toStars=t=>levels.filter(n=>n<=t).length;
const inactive=(kind,id=0)=>Object.assign(vehicle(kind,0,0,0,id),{active:false});
const angle=(a,b)=>Math.atan2(b.z-a.z,b.x-a.x);
const jobs=[
 {stat:'bestJump',goal:20,title:'飞跃',unit:'米',reward:'rush',name:'连冲'},
 {stat:'copsHit',goal:2,title:'掀翻警车',unit:'辆',reward:'shield',name:'护盾'},
 {stat:'broken',goal:12,title:'砸碎杂物',unit:'件',reward:'magnet',name:'磁钩'}
];
export class Game{
 constructor(profile=defaultProfile(),seed=profile.seed,stage=profile.chapter||1){
   this.stage=stage;
   this.map=maps[stage]||maps[1];this.solids=this.map.solids;registerSize(this.solids,this.map.extent);useTerrain(this.solids);
   this.demolition=!!profile.demolition;
   this.manhunt=!this.demolition&&huntReady(profile)&&profile.manhunt;
   this.quake=!this.demolition&&hasQuake(profile);this.quakeAt=-9;
   this.variant=profile['visits'+stage]||0;
   if(stage===1&&this.variant&&!this.demolition){
     const last=profile.lastBounty||0,choice=(last+Math.floor(randomStream(seed)()*(last?2:3)))%jobs.length;
     this.bounty={...jobs[choice],choice,paid:false};
   }
   this.shock=this.shockFor=0;this.clinched=false;this.lowWarning=false;
   this.t=0;this.tick=0;this.done='';this.events=[];
   this.profile={...profile};this.rng=randomStream(seed);
   this.car=vehicle('hero',-61,27,0);
   this.hero=fleet[profile.hero]||fleet[0];
   this.car.weight+=.36*profile.armor+this.hero.weight;
   this.power=new Power(profile.power);
   if(this.power.def&&profile.cooler)this.power.def={...this.power.def,delay:this.power.def.delay*(1-.08*profile.cooler)};
   this.ramps=freshRamps(this.map);this.props=objects(this.map);this.buildBins();this.opened=0;
   this.people=stage>=3?[]:crowd(this).slice(0,stage===2?16:44);
   // Keep van and escort model indices stable when fewer civilian cars spawn.
   this.civ=civilRoutes.map((_,i)=>inactive('car',i));
   this.traffic=this.civ.slice(0,[0,16,8,0,0,0,0][stage]);
   this.rig=newRig();
   this.accessory=specials[profile.special-1]?.key||'';
   this.support=gadgets[profile.gadget-1]?.key||'';
   this.profile.jammer=this.support==='jammer';this.spareJammer=+this.profile.jammer;
   this.rescueReady=this.support==='rescue';this.flywheelReady=this.support==='flywheel';
   this.supplies=new Supplies(this);
   this.winch=new Winch();
   const Mode=this.demolition?Demolition:([null,Mission,TwinsMission,VaultMission,QuarryMission,StormMission,NeonMission][stage]||Mission);
   this.mission=new Mode(this);
   this.hauls=0;
   this.cops=Array.from({length:PATROL_FLEET},(_,i)=>inactive('cop',i));
   this.tank=inactive('tank');this.heli={active:false,mark:null};
   initSkyhook(this);this.hookKey=false;this.casting=false;this.skyDowns=0;
   this.cars=[this.car,...this.cops,this.tank,...this.civ,...this.vans];
   this.enemies=[...this.cops,this.tank];
   this.mission.postInit?.(this);
   this.nav=new Navigator();this.nav.update(this.car);
   for(let b of this.traffic)placeTraffic(this,b,true);
   this.hp=this.maxHp=durability(profile);
   this.heat=0;this.stars=0;this.peak=0;this.lastAct=0;
   this.spawnAfter=0;this.tankAfter=0;this.captured=0;
   this.cooldown=[2.64,2.13,1.62,1.25][profile.ram];this.wait=0;this.rush=0;this.punch=0;this.queued=0;
   this.lastDamage=-10;this.lastBoost=-10;this.streak=0;this.bestCombo=0;this.timer=0;
   this.earned=0;this.broken=0;this.copsHit=0;this.destroyed=0;
   this.jumps=0;this.bestJump=0;this.tanks=0;this.drift=0;this.evasions=0;
   this.explosions=[];this.fractures=0;this.slip=0;this.tow=null;
   this.hidden=0;this.activity=0;this.coolOff=0;this.evadedAct=-1;
   this.flick=null;this.turnReady=0;
   this.mission.recalc(this);
   this.current=nearest(this.map.districts,this.car);this.visited=0;
   this.opening=0;this.tips=0;this.awards=new Set();
 }
 event(kind,p=this.car,info={}){this.events.push({kind,t:this.t,x:p.x,z:p.z,...info})}
 clearEvents(){const e=this.events;this.events=[];return e}
 buildBins(){
   this.bins=Array.from({length:2304},()=>[]);
   for(let p of this.props){
     for(let x=Math.floor((p.x-6)/8)+24;x<=Math.floor((p.x+6)/8)+24;x++){
       for(let z=Math.floor((p.z-6)/8)+24;z<=Math.floor((p.z+6)/8)+24;z++)this.bins[x+48*z].push(p)
     }
   }
 }
 get multiplier(){return 1+Math.min(4,Math.floor(this.streak/5))*.25}
 get prize(){return !this.profile.firstJump&&this.bestJump>=12?1200:0}
 get salvage(){return this.earned}
 get repeat(){return repeatRun(this)}
 get principal(){return retainedLoot(this)}
 get payout(){return takeHome(this)}
 get label(){
   if(this.demolition&&this.done==='escaped')return this.solids.length?'拆了 '+this.mission.count+' 栋':'全城拆光';
   if(this.demolition&&this.done==='missed')return '封锁了';
   return ({escaped:['',this.mission.double?'两车到手':'成功登船',this.mission.selected?'金条到手':'港口突围','冲出禁区','逃出矿谷','空中撤离','金街大满贯'][this.stage],caught:'被捕了',wrecked:'车毁了',missed:['','错过末班船','港区封锁','禁区封锁','矿谷坍塌','海堤决口','金街封锁'][this.stage],quit:'放弃行动'})[this.done]
 }
 get escape(){return clamp(this.hidden/6.5)}
 finish(reason){
   if(this.done||this.clinched&&reason!=='escaped'||reason==='escaped'&&(this.mission.state!=='sail'||this.mission.sail<DEPARTURE_TIME))return;
   this.done=reason;this.event('finish',this.car,{reason,amount:this.payout});
 }
 addMoney(o,money,heat,title=''){
   if(this.done||!money)return;
   this.timer=3.4;this.streak++;this.bestCombo=Math.max(this.streak,this.bestCombo);
   const amount=creditBonus(this,money);
   if(heat>0){
     this.heat=clamp(this.heat+heat,0,120);this.lastAct=this.t;this.hidden=0;
     this.wait=Math.max(0,this.wait-.074);
   }
   if(amount)this.event('score',o,{amount,title,streak:this.streak});
 }
 stunt(id,title,value){
   if(this.awards.has(id))return;
   this.awards.add(id);const before=this.earned;this.addMoney(this.car,value,0,title);
   this.event('stunt',this.car,{title,value:this.earned-before});
 }
 damage(amount,source){
   if(this.clinched||this.mission.state==='sail'||source==='barrier'&&this.profile.armor>=3)return;
   if(this.supplies.shield>0){this.shieldHit=this.t;return}
   if(this.t-this.lastDamage<.66||this.done)return;
   this.lastDamage=this.t;this.hp=Math.max(0,this.hp-amount);
   if(this.rescueReady&&this.hp<=35){
     this.rescueReady=false;this.hp=Math.max(this.hp,1);
     this.supplies.grant(this,'shield');
   }
   this.car.damage=1-this.hp/this.maxHp;
   this.car.impact=1;this.event('hurt',this.car,{amount,source});
   if(this.hp<=0)this.finish('wrecked');
   else if(this.hp*14<=this.maxHp*6&&!this.lowWarning){
     this.lowWarning=true;this.event('lowHealth',this.car);
   }
 }
 get boostDelay(){return this.supplies.rush>0?.79:this.cooldown}
 boost(){
   if(this.wait>.27)return;
   this.queued=.33;
 }
 fire(){
   const b=this.car;
   this.lastBoost=this.t;this.rig.streak=0;
   if(this.shock>0){this.shock=0;this.event('discharge')}
   this.queued=0;this.wait=this.boostDelay;this.rush=.68+.067*this.profile.engine;
   this.punch=1;this.captured=0;
   
   const v=Math.max(26+3*this.profile.engine,Math.max(0,b.speed)+10);
   b.vx=Math.cos(b.a)*v;b.vz=Math.sin(b.a)*v;
   b.pitch=.096;this.event('boost');
   // The spring can kick pursuers away even if the front bumper has been pinned.
   for(let o of this.cars){
     if(o===b||!o.active||!o.alive||distance(b,o)>5.76||!clear(b,o))continue;
     if(o.kind==='tank'){o.vx*=.32;o.vz*=.32;continue}
     const a=angle(b,o);
     this.launch(o,Math.cos(a),Math.sin(a),true);
   }
 }
 hitVan(b,force=1,source='ram'){return this.mission.hit(this,b,force,source)}
 launch(o,nx,nz,boost=false,chain=false){
   if(o.job&&o.armor>0)return this.hitVan(o,boost||chain?2:1,chain?'chain':boost?'boost':'ram');
   if(!o.active||!o.alive)return;
   const cop=o.kind==='cop',tank=o.kind==='tank',c=this.car;
   o.alive=false;o.damage=.94;o.impact=1;o.age=0;o.activeShot=null;o.owned=2.8;
   const spin=this.rng()<.5?-1:1;
   o.rot=spin*(boost?7.9:5.6);o.w=spin*(1.7+this.rng()*2.16);
   const push=tank?13:boost?26:18;
   const bias=boost?.48:.27;
   o.vx=nx*push+c.vx*bias-nz*spin*5.2;o.vz=nz*push+c.vz*bias+nx*spin*5.2;
   o.vy=(tank?6:boost?12:8.24)+this.rng()*1.64;
   armBreakup(o,nx,nz,boost,chain);
   this.event('launch',o,{who:o.kind,boost,chain,nx,nz});
   this.destroyed++;extend(this,o);
   if(cop)this.copsHit++;
   if(tank){this.tanks++;this.tankAfter=this.t+11}
   if(!o.job)this.addMoney(o,tank?2350:cop?740:450,tank?4.2:cop?3.25:2.42,chain?'连环撞':tank?'掀翻坦克':cop?'甩开追兵':'');
   if(this.flywheelReady&&this.copsHit+this.tanks>=2){
     this.flywheelReady=false;this.supplies.grant(this,'rush');
   }
   if(tank)this.stunt('tank','拆了个大家伙',1250);
   if(chain)this.stunt('chain','借车打车',680);
   if(this.quake&&cop&&boost&&!chain&&this.rush>0&&this.t-this.quakeAt>5){
     const nearby=this.cops.filter(b=>b.active&&b.alive&&distance(b,o)<7&&Math.abs(o.y-b.y)<2&&clear(o,b,.45));
     if(nearby.length){
       this.quakeAt=this.t;const b=nearest(nearby,o),a=angle(o,b);
       this.event('slam',o,{reason:'quake',radius:7});
       this.event('notice',o,{title:'余震铲 · 双车连击'});
       this.launch(b,Math.cos(a),Math.sin(a),true,true);
     }
   }
 }
 breakProp(p,b,owned=false,hot=false){
   if(p.broken)return;
   p.broken=true;p.dead=this.t;
   this.event('break',p,{index:p.id,type:p.type,vx:b.vx||0,vz:b.vz||0,owned});
   if(owned){
     this.broken++;this.addMoney(p,p.money,p.heat);
     if(p.type==='hydrant')this.stunt('jet','街头喷泉',240);
     if(p.type==='stand'||p.type==='melon')this.stunt('fruit','开张大吉',250);
   }
   if(p.type==='barrel')this.explosions.push({x:p.x,z:p.z,time:this.t+(hot?.135:.085),owned});
 }
 explode(p,radius,source){
   const enemy=source==='tank',own=source==='player';
   if(own)this.mission.blast?.(this,p,radius);
   this.event('blast',p,{radius,enemy});
   for(const b of this.cars){
     if(!b.active||distance(p,b)>radius||b.y>3.12||!clear(p,b))continue;
     const a=angle(p,b),x=Math.cos(a),z=Math.sin(a);
     if(b===this.car){
        if(enemy&&this.rush<=0)this.damage(24,'shell');
        if(!enemy&&own)this.stunt('blast','借火起飞',350);
        b.vy=Math.max(b.vy,enemy?4.25:6.85);
        b.vx+=x*(enemy?11:6);b.vz+=z*(enemy?11:6);
     }else if(b.kind!=='tank'){
        if(own&&b.alive)this.launch(b,x,z,true,true);
        else {b.vx+=x*16;b.vz+=z*16;b.vy=Math.max(4.72,b.vy)}
     }
   }
   for(let o of this.props)if(!o.broken&&distance(p,o)<radius&&clear(p,o))this.breakProp(o,p,own,true);
   for(let o of this.people)if(distance(p,o)<radius&&o.y===0){
      let a=angle(p,o);o.vx=7*Math.cos(a);o.vz=7*Math.sin(a);o.vy=7.1;o.rot=6;
   }
 }
 hitProps(b){
   const grid=this.bins[Math.floor(b.x/8)+24+(Math.floor(b.z/8)+24)*48];
   const hero=b===this.car,owned=hero||b.owned>0;
   if(!grid||!owned&&b.alive&&b.kind==='car')return;
   const v2=b.vx*b.vx+b.vz*b.vz;
   if(v2<(hero?2:13))return;
   if(owned&&this.stage===1)for(let i=0;i<gates.length;i++){
     if(this.opened&(1<<i))continue;
     const g=gates[i],overlapX=b.r+Math.abs(Math.cos(b.a))*b.d,overlapZ=b.r+Math.abs(Math.sin(b.a))*b.d;
     if(Math.abs(b.x-g.x)<g.w/2+overlapX&&Math.abs(b.z-g.z)<g.d/2+overlapZ&&b.y<g.h){
       this.opened|=1<<i;
       this.event('gate',g,{i,vx:b.vx,vz:b.vz});
       this.stunt('gate'+i,g.label,1850);
       this.heat+=3;this.lastAct=this.t;
       if(!this.rush){b.vx*=.81;b.vz*=.81}
     }
   }
   const x=Math.cos(b.a),z=Math.sin(b.a);
   for(let i=0;i<grid.length;i++){
     const p=grid[i];
     if(p.broken||b.y>p.h-.1)continue;
     const dx=p.x-b.x,dz=p.z-b.z;
     const f=x*dx+z*dz,s=dz*x-dx*z;
     const reach=hero&&this.rush>0?1.63:0;
     const l=f-clamp(f,-b.d,b.d+reach);
     if(l*l+s*s>(b.r+p.r+(hero?.13+this.profile.ram*.102:0))**2)continue;
     this.breakProp(p,b,owned);
     const drag=1-p.drag*(hero&&this.rush>0?.19:hero&&this.profile.hero===2?.31:1);
     b.vx*=drag;b.vz*=drag;
   }
 }

 collide(a,b){
   // The player is always at index zero. A fully extended shovel also hits before physical contact.
   const hero=a===this.car,ram=hero&&this.rush>0&&a.y<1.6;
   if(!a.active||!b.active||hero&&b.vacuum||a.vacuum&&b.vacuum)return;
   if(ram&&b.alive&&b.kind!=='tank'){
     const dx=b.x-a.x,dz=b.z-a.z;
     if(dx*dx+dz*dz<50){
       const f=Math.cos(a.a)*dx+Math.sin(a.a)*dz;
       if(f>0&&f<6.52&&Math.abs(Math.sin(a.a)*dx-Math.cos(a.a)*dz)<2.38+this.profile.ram*.32+(this.profile.ram===3?.52:0)){
         this.launch(b,Math.cos(a.a),Math.sin(a.a),true);
         if(!b.job||!b.alive||this.stage!==3)return;
       }
     }
   }
   const c=contact(a,b);
   if(!c)return;
   const {nx,nz,x,z,v}=c;
   if(hero){
     const speed=a.vx*nx+a.vz*nz,front=nx*Math.cos(a.a)+nz*Math.sin(a.a);
     if(!b.alive){
       if(v>0){
         const k=ram?2.1:1.58;
         b.vx+=nx*v*k;b.vz+=nz*v*k;b.vy=Math.max(3.25,b.vy);
         b.owned=1.74;b.rot=4;b.age=Math.min(b.age,1.85);
         if(v>6&&b.recent+.43<this.t){this.event('bump',c);b.recent=this.t}
       }
       return;
     }
     if(b.job){
       if((ram||front>.14&&(speed>6.4||v>6.7))&&b.immune<=0)this.hitVan(b,ram?2:1,ram?'boost':'ram');
       if(!b.alive)return;
     }else if(b.kind==='tank'){
       if(ram&&b.recent+.7<this.t){
         b.recent=this.t;b.damage+=this.profile.ram>=2||this.profile.hero===2||this.power.thrust?1:.52;
         if(b.damage>=1){this.launch(b,nx,nz,true);return}
         this.event('dent',c);this.addMoney(c,550,1,'破甲');
         b.vx+=nx*18;b.vz+=nz*18;b.impact=1;
         a.vx=-nx*5;a.vz=-nz*5;this.rush=.01;this.wait=Math.min(.9,this.wait);
         return;
       }
       if(this.t>b.recent+.7&&v>3.3&&this.rush<=0)this.damage(15,'tank');
     }else if(ram||speed>(front>.34?7.2:11)||front>.46&&a.speed>8.2&&v>4||this.profile.hero===2&&front>.08&&speed>3.1){
       this.launch(b,nx,nz,ram||this.profile.hero===2);
       if(!ram&&this.profile.hero!==2){a.vx*=.81;a.vz*=.81}
       return;
     }else if(b.kind==='cop'&&v>3.1&&this.t>b.recent+.56){
       this.damage(v>15?10:6,'cop');b.recent=this.t;b.impact=.7;
     }
     if(v>4&&this.t>a.bodyHit+.25){a.bodyHit=this.t;this.event('bump',c)}
     if(v>0&&b.kind==='car'){b.owned=1.4;b.timer=.32}
   }else if(a.alive!==b.alive){
     const source=a.alive?b:a,target=a.alive?a:b;
     if(v>3.38&&source.owned>0&&target.kind!=='tank'){
       testBreakup(this,source,0,0,v);
       const dir=source===b?-1:1;
       this.launch(target,nx*dir,nz*dir,false,true);return;
     }
   }
   bounce(a,b,c);
 }
 foldRamp(ramp,b,crushed){
   if(ramp.foldedAt!==null)return;
   ramp.foldedAt=this.t;ramp.crushed=crushed;
   this.event('fold',ramp,{crushed,hero:b===this.car,a:ramp.a});
   if(crushed&&b===this.car){
     b.pitch=-.063;
     // The back plate gives way. Keep the run moving even at crawling speed.
     if(this.rush<=0){b.vx*=.91;b.vz*=.91}
   }
 }
 overRamp(b){
   const {half,width,rise}=rampSize;
   const previous=b.onRamp;b.onRamp=null;
   if(b.jump>0||b.y>rise+.3||b.vy>1)return false;
   for(const ramp of this.ramps){
     if(ramp.foldedAt!==null)continue;
     const {dx:x,dz:z}=ramp,dx=b.x-ramp.x,dz=b.z-ramp.z;
     if(Math.abs(dx)>9||Math.abs(dz)>9)continue;
     const f=dx*x+dz*z,s=x*dz-z*dx;
     const dir=Math.cos(b.a-ramp.a),lateral=Math.sin(b.a-ramp.a);
     const nose=b.r+b.d*Math.abs(dir),flank=b.r+b.d*Math.abs(lateral);
     const speed=x*b.vx+z*b.vz,cross=x*b.vz-z*b.vx;
     const u=clamp((f+half)/(2*half)),y=u*rise;
     const supported=previous===ramp.id;
     // Check the approaching bumper, not only the centre. A head-on hit trips
     // the hinged back panel before the car can enter the solid wedge.
     if(!supported&&b.y<y+.09){
       const rear=speed<-.04&&f>0&&f<=half+nose+Math.min(1.24,-speed*.07)&&Math.abs(s)<width+flank-.35;
       const side=Math.sign(s)*cross<-.12&&Math.abs(s)<width+flank-.14&&Math.abs(f)<half+.32&&f>-2.77&&
         (Math.abs(cross)>Math.abs(speed)*.63||Math.abs(s)<width&&b.y<y-.35);
       const inside=Math.abs(s)<width&&Math.abs(f)<half&&b.y<y-.42;
       if(rear||side||inside){
         this.foldRamp(ramp,b,true);return false;
       }
     }
     if(!b.alive||Math.abs(s)>width+.04||Math.abs(f)>half)continue;
     if(b.y>y+.19)continue;
     b.onRamp=ramp.id;b.y=y;b.vy=0;
     b.tilt=mix(b.tilt,dir*.165,dt*14);
     if(u>.91&&speed>1.72){
       b.jump=.35;b.onRamp=null;
       b.vy=clamp(speed*.29,2.62,9.32);b.jumpX=b.x;b.jumpZ=b.z;
       if(b===this.car){
         const powered=this.t-this.lastBoost<.94&&speed>22;
         if(powered){
           const extra=clamp(33-speed,0,8);
           b.vx+=x*extra;b.vz+=z*extra;b.vy=Math.max(9.97,b.vy+.7);
         }
         this.event('jump',b,{powered});this.jumps++;
         this.addMoney(b,powered?760:275,1.21,powered?'氮气起跳':'腾空');
         this.foldRamp(ramp,b,false);
       }
     }
     return true;
   }
   return false;
 }
 vertical(b){
   b.jump=Math.max(0,b.jump-dt);
   if(this.overRamp(b))return;
   b.tilt=mix(b.tilt,clamp(b.vy*.024,-.27,.24),dt*8);
   if(b.y>0||b.vy>0){
     b.vy-=dt*18.1;b.y+=dt*b.vy;
     if(b.y<=0){
       const speed=-b.vy;
       b.y=0;b.vy=!b.alive&&speed>3.52?speed*.32:0;
       if(speed>4.9&&b===this.car){
         this.event('land');b.tilt=.058;
         if(this.rig.launched)slam(this);
         else if(b.jumpX!==undefined&&this.profile.shockwave)slam(this,3+2*this.profile.shockwave);
         if(b.jumpX!==undefined){
           const len=Math.round(norm(b.x-b.jumpX,b.z-b.jumpZ));
           this.bestJump=Math.max(this.bestJump,len);
           if(this.profile.engine>=3&&len>=10){this.wait=0;this.event('refill')}
           if(len>=20)this.stunt('air','飞越 '+len+' 米',900);
           delete b.jumpX;
         }
       }
     }
   }
 }
 // A handbrake turn uses the same contacts as normal driving. Keep the
 // steering direction for the whole arc even when crossing -pi.
 pivot(b,gas,turn,flip){
   if(flip&&!this.flick&&this.t>=this.turnReady&&b.y<.6){
     const next=this.mission.route.find(p=>distance(p,b)>5)||this.mission.target;
     const gap=wrap(angle(b,next)-b.a);
     const sign=Math.sign(turn||gap)||1;
     const yaw=Math.abs(gap)>2.67&&!turn?gap:sign*PI;
     if(this.accessory==='sweep')this.event('sweep');
     this.flick={t:this.t,start:b.a,yaw,entry:Math.min(16,Math.abs(b.speed))};
     this.rush=0;this.turnReady=this.t+1.32;this.activity=this.t;
   }
   const arc=this.flick;
   if(!arc)return false;
   const u=clamp((this.t-arc.t+dt)/.64),f=u*u*(3-2*u);
   const facing=arc.start+arc.yaw*f;
   b.w=clamp(wrap(facing-b.a)/dt,-9.5,9.5);
   const along=mix(arc.entry,gas>0?10:2,f);
   const a=facing-.81*Math.sin(PI*u)*Math.sign(arc.yaw);
   b.vx=Math.cos(a)*along;b.vz=Math.sin(a)*along;
   b.speed=Math.cos(facing-a)*along;b.slide=Math.sin(a-facing)*along;
   b.steer=Math.sign(arc.yaw);b.roll=-Math.sin(PI*u)*.12*Math.sign(arc.yaw);
   this.slip=true;this.punch=0;
   if(u>=1){this.flick=null;b.w=0;b.a=wrap(facing)}
   return true;
 }
 driver({turn=0,gas=0,drift=false,boost=false,flip=false,heldBoost=false}){
   const b=this.car;
   if(boost||heldBoost&&this.supplies.rush>0)this.boost();
   this.queued=Math.max(0,this.queued-dt);
   this.rush=Math.max(0,this.rush-dt);
   this.wait=Math.max(0,this.wait-dt);
   if(this.pivot(b,gas,turn,flip)){if(boost)this.queued=.74;return}
   if(this.queued>0&&this.wait<=0)this.fire();
   const active=this.rush>0;
   this.punch=this.rush&&this.rig.streak?clamp(this.rush*5):clamp(this.rush*4.6)*clamp((.70+.067*this.profile.engine-this.rush)*12);
   if(active&&gas>=0)gas=1;
   if(gas||turn)this.activity=this.t;
   const v=Math.abs(b.speed),max=speed(this.profile);
   const top=active?max+13.15:max;
   const slide=drift||(Math.abs(turn)>.69&&v>12&&b.y<.14);
   if(!turn&&v>5.86&&b.y<.7){
     const delta=Math.round(b.a/(PI/2))*PI/2-b.a;
     if(Math.abs(delta)<.243)turn=clamp(delta*2.01,-.37,.37)*Math.sign(b.speed);
   }
   const yaw=drift?3.64:mix(3.55,2.16,clamp((v-5)/15));
   handle(b,gas,turn,top,active?42:(22.1+this.profile.engine*4.3)*this.hero.launch,slide?(drift?3.12:5.38+this.profile.tires*.4):12.35*(1+.08*this.profile.tires),yaw*this.hero.turn*(1+.06*this.profile.tires),slide);
   if(this.shock>0){
     // Hold speed low while the current is visible, then ease the throttle back.
     const cap=4.05+max*.68*(1-clamp(this.shock/.69))**2;
     const limit=Math.min(1,cap/Math.max(.01,norm(b.vx,b.vz)));
     b.vx*=limit;b.vz*=limit;b.speed=clamp(b.speed,-cap,cap);
   }
   this.slip=Math.abs(b.slide)>3&&v>8&&b.y<.28;
   this.drift=this.slip?this.drift+dt:0;
   if(this.profile.hero===1&&this.drift>=.5&&this.drift-dt<.5&&this.wait>0){
     this.wait=0;this.event('refill');this.event('notice',b,{title:'甩尾回气'});
   }
   if(this.drift>.86)this.stunt('drift','长甩尾',340);
 }
 wanted(){
   const c=this.car;
   // One radio call after the first pickup. Leave time to turn around or
   // accept the second job, then let a clean getaway still drop the heat.
   const m=this.mission;
   if(this.stage===1&&m.state==='escape'&&!m.radio&&this.t-m.firstAt>=1.84){
     m.radio=true;
     if(!this.evasions){this.heat=Math.max(levels[2],this.heat);this.lastAct=this.t}
   }
   if(this.stage===1&&m.state==='escape'&&!this.evasions&&this.hidden<.65){
     const since=this.t-m.firstAt;
     if(since>10&&!m.armoured){m.armoured=true;this.heat=Math.max(levels[3],this.heat)}
     if(m.double&&this.t-m.secondAt>3.8&&!m.lockdown){
       m.lockdown=true;this.heat=Math.max(levels[5],this.heat);
     }
   }
   // Some jobs reapply a minimum alert level before every physics step.
   // Honour a clean escape even there, until the driver earns fresh heat.
   if(this.coolOff>this.t&&this.lastAct===this.evadedAct){
     this.heat=this.stars=this.hidden=this.captured=0;
     return;
   }
   this.coolOff=0;
   if(this.manhunt&&this.t>0){
     const floor=this.t>48?6:this.t>23?5:4;
     this.heat=Math.max(this.heat,levels[floor-1]);
     if(this.tankAfter===Infinity)this.tankAfter=5;
   }
   patrolPressure(this);
   const target=toStars(this.heat);
   if(target!==this.stars){
     this.stars=target;this.peak=Math.max(target,this.peak);
     this.event('wanted',c,{stars:target});
   }
   if(!target)return;
   const danger=this.enemies.filter(b=>b.active&&b.alive&&!b.retiring);
   const near=danger.some(o=>distance(o,c)<5.65);
   const h=this.heli;
   const tracked=h.active&&h.mark&&h.mark.phase!=='live'&&distance(h,c)<29&&clear(h,c,.32);
   const visible=tracked||danger.some(o=>distance(o,c)<29&&clear(o,c,.38));
   if(this.t-this.lastAct>1.5&&!visible&&this.t-this.activity<1.66)this.hidden+=dt;
   else if(visible)this.hidden=0;
   if(this.hidden>6.5){
     this.stars=0;this.heat=0;this.hidden=0;this.evasions++;
     this.coolOff=this.t+(this.manhunt?4:3);this.evadedAct=this.lastAct;
     this.contactTime=this.captured=0;
     this.addMoney(c,250*target,0,'脱身');
     for(let b of danger){b.retiring=true;b.activeShot=null}
     this.heli.mark=null;
     this.event('escape');return;
   }
   this.captured=clamp(this.captured+(near&&(norm(c.vx,c.vz)<2.9||this.t-this.activity>1.8)&&this.rush<=0?dt/4.5:-dt*.53));
   if(this.captured>=1){this.finish('caught');return}
   const count=[0,1,2,3,4,5,6][target];
   if(this.t>=this.spawnAfter&&this.hidden<2.07&&this.cops.filter(b=>b.active&&b.alive&&!b.retiring).length<count){
      const b=this.cops.find(b=>!b.active);
      if(b){
        const sent=deploy(this,b,this.opening%3!==0);
        if(sent)this.opening++;
        this.spawnAfter=this.t+(sent?(this.manhunt?.72:1)*(target>=6?.84:target>=5?1.04:target>=3?1.48:2.67):.18);
      }
   }
   if(target>=4&&!this.tank.active&&this.t>=this.tankAfter&&this.hidden<1.55)deploy(this,this.tank,true);
 }
 updateNpc(b){
   if(!b.active)return;
   if(!b.alive){
     b.scale=b===this.tow?1:clamp((5.91-b.age)*2.8);
     if(b.scale<=0)b.active=false;
     return;
   }
   if(b.job){
     if(this.mission.drive)this.mission.drive(this,b);else driveVan(this,b);
     return
   }
   if(b.kind==='car'){civil(this,b);return}
   if(b.stun>0){b.stun-=dt;b.vx*=.93;b.vz*=.93;return}
   if(!this.stars||b.retiring){retirePatrol(this,b);return}
   if(this.tick%32===0&&distance(b,this.car)>97&&this.hidden<1.8)deploy(this,b,true);
   chase(this,b);
 }
 step(input={}){
   useTerrain(this.solids);
   if(this.done)return;
   this.tick++;this.t=this.tick*dt;
   if(this.mission.state==='sail'){
     this.mission.depart(this);
     for(const b of this.cars)if(b!==this.car&&b.active){
       if(b.alive){b.vx*=.93;b.vz*=.93;b.w*=.91;b.speed*=.93}
       integrate(b);b.vy-=18.1*dt;b.y=Math.max(0,b.y+b.vy*dt);
       if(!b.y)b.vy=0;
     }
     pedestrians(this);
     return;
   }
   this.shock=Math.max(0,this.shock-dt);
   if(this.shock&&(this.supplies.shield>0||this.mission.empAt>this.t-dt*1.5))this.shock=0;
   if(this.lowWarning&&this.hp>this.maxHp*.5)this.lowWarning=false;
   this.mission.beforeStep?.(this,input);
   if(input.switchTarget)this.mission.toggle(this);
   // A jump never burns a stored pulse. While the lift is resetting the
   // same key is free to fire the pulse, as shown on the button.
   if(input.pulse&&(this.accessory!=='piston'||!leap(this)))this.mission.surge(this);
   if(this.tick%14===0)this.nav.update(this.car);
   if(!this.trial&&this.tick%33===0)for(let b of this.traffic)if(!b.active)placeTraffic(this,b,false);
   if(this.timer>0){this.timer-=dt;if(this.timer<=0)this.streak=0}
   this.power.update(this,input.power);
   this.driver(input);
   this.power.drive(this,input.turn||0);
   if(this.accessory==='sweep')sweep(this);
   if(input.hook&&!this.hookKey)this.casting=trySkyhook(this);
   this.hookKey=!!input.hook;
   if(!this.hookKey)this.casting=false;
   this.winch.step(this,this.casting?{...input,hook:false}:input);
   for(let b of this.cars){
     if(!b.active)continue;
     if(b!==this.car)this.updateNpc(b);
     if(!b.active)continue;
     this.mission.impact?.(this,b);
     const hit=integrate(b,this.stage===1&&b===this.car&&this.mission.state==='escape');
     this.mission.blockade(this,b);
     if(b===this.car&&hit>6.84&&this.t-b.recent>.55){
        this.event('wall',b,{speed:hit});b.recent=this.t;
        this.power.stop(this);
        if(this.rush>0)this.rush=0;
        if(Math.abs(b.speed)>8&&input.turn){
          b.w=clamp(b.w+input.turn*3.5,-5,5);
        }
     }
     const drop=!b.alive&&b.vy<0&&b.y+(b.vy-18.1*dt)*dt<=0?-b.vy:0;
     this.vertical(b);this.hitProps(b);
     if(!b.alive)testBreakup(this,b,hit,drop);
   }
   const cars=this.cars;
   for(let i=0;i<cars.length-1;i++)if(cars[i].active)for(let j=i+1;j<cars.length;j++)this.collide(cars[i],cars[j]);
   for(let i=this.explosions.length-1;i>=0;i--){
     const p=this.explosions[i];
     if(p.time<=this.t){this.explosions.splice(i,1);this.explode(p,6.62,p.owned?'player':'chain')}
   }
   if(this.clinched||this.done)return;
   this.wanted();
   if(!stepSkyhook(this))air(this);
   pedestrians(this);
   const c=this.car;
   this.current=nearest(this.map.districts,c);
   this.visited|=1<<this.map.districts.indexOf(this.current);
   if(this.visited===511)this.stunt('all','游遍南湾',2500);
   this.supplies.tick(this);
   if(this.bounty&&!this.bounty.paid&&!this.trial&&this[this.bounty.stat]>=this.bounty.goal){
     const job=this.bounty;job.paid=true;
     this.addMoney(c,2400,0,'悬赏达成');this.supplies.grant(this,job.reward);
     this.event('notice',c,{title:'悬赏达成 · 获得'+job.name});
   }
   this.mission.tick(this);
   // Getting out of sight clears the pursuit. Repairs require a station or a mission pickup.
 }
}
export function settle(profile,g){
 if(!g.done||g.paid||g.trial)return false;
 g.paid=true;
 if(g.done==='quit'){g.unlocked=[];return true}
 if(g.demolition&&g.done==='escaped'){
   if(g.mission.risky&&!(profile.kit&hammerMask)){
     profile.kit|=hammerMask;g.hammerWon=true;
   }
   profile['smashed'+g.stage]=Math.max(profile['smashed'+g.stage],g.mission.count);
   profile['rubble'+g.stage]=Math.max(profile['rubble'+g.stage],g.payout);
   g.quakeWon=hasQuake(profile)&&!hasQuake(g.profile);
 }else if(g.done==='escaped'){
   profile.wins++;
   profile.cleared|=1<<(g.stage-1);
   if(g.manhunt)profile.hunted|=1<<(g.stage-1);
   if(goals[g.stage]?.won(g.mission)){
     g.medalWon=!(profile.medals&(1<<(g.stage-1)));
     profile.medals|=1<<(g.stage-1);
   }
   const elapsed=Math.round(g.mission.boardedAt*100)/100;
   if(g.mission.double){profile.doubles++;profile.bestDouble=Math.min(profile.bestDouble||Infinity,elapsed)}
   if(g.stage===1)profile.fastest=Math.min(profile.fastest||Infinity,elapsed);
 }
 if(g.prize)profile.firstJump=true;
 profile.longest=Math.max(g.bestJump,profile.longest);
 profile.tanks+=g.tanks;
 g.unlocked=coatings.filter(k=>k.locked?.(g.profile)&&!k.locked(profile)).map(k=>k.name);
 if(g.bounty)profile.lastBounty=g.bounty.choice+1;
 if(!g.demolition){
   profile['visits'+g.stage]++;
   profile['best'+g.stage]=Math.max(profile['best'+g.stage],g.payout);
 }
 profile.bank+=g.payout;profile.runs++;profile.peak=Math.max(profile.peak,g.peak);
 profile.best=Math.max(profile.best,g.payout);profile.combo=Math.max(profile.combo,g.bestCombo);
 profile.total+=g.payout;profile.first=false;
 profile.seed=(profile.seed*31+217)>>>0;
 return true;
}
