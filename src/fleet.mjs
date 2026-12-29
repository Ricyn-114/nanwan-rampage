import {clamp,spot,dt,distance} from './drive.mjs';
import {clear,free} from './paths.mjs';
import {deployBall,swingBall,reward} from './ball.mjs';

export const fleet=[
 {name:'南湾拖车',paint:0,price:0,hp:0,speed:0,weight:0,turn:1,launch:1,
  talent:'快绞盘',tip:'绞盘回收快，甩车后立刻能再抓。'},
 {name:'赤狐',paint:1,price:9800,hp:-15,speed:4.7,weight:-.51,turn:1.09,launch:1.22,
  talent:'甩尾回气',tip:'高速甩尾半秒，冲撞立刻就绪。'},
 {name:'铁犀',paint:4,price:29800,hp:55,speed:-1.9,weight:2.16,turn:.91,launch:.97,
  talent:'重铲',tip:'普通加速就能顶飞警车，冲撞可掀翻坦克。'}
];
export function switchHero(p,id,preview=false){
 const hero=fleet[id];if(!hero)return false;
 if(!preview&&!(p.fleet&(1<<id))){
   if(p.bank<hero.price)return false;
   p.bank-=hero.price;p.fleet|=1<<id;
 }
 p['paint'+p.hero]=p.paint;p.hero=id;p.paint=p['paint'+id]??hero.paint;
 return true;
}
export const powers=[
 {name:'遥控炸包',label:'埋雷',key:'charge',price:6400,delay:6,tip:'丢在车后，再按一次炸飞追兵。',trial:'丢下炸包，等警车围过来再引爆'},
 {name:'电磁弹弓',label:'吸车',key:'coil',price:15200,delay:8,tip:'吸住附近三辆车，再按一次朝前甩出。',trial:'吸住警车，再按一次把它们甩出去'},
 {name:'火箭助推',label:'点火',key:'rocket',price:23000,delay:9,tip:'全速冲锋两秒，破电网、撞坦克。',trial:'对准拦路的车队，一口气撞穿'},
 {name:reward,label:'甩锤',key:'hammer',goal:'拆城加码后撤离',price:0,delay:8,tip:'绕车横扫，再按一次向前抛出。',trial:'扫开身边的警车，再按一次朝前抛锤'}
];
export function installPower(p,id){
 const def=powers[id-1];
 if(!def)return false;
 const bit=1<<(id-1);
 if(!(p.kit&bit)){
   if(def.goal||p.bank<def.price)return false;
   p.bank-=def.price;p.kit|=bit;
 }
 p.power=p.power===id?0:id;return true;
}

export function speed(p){return 20.24+p.engine*2.66+(fleet[p.hero]?.speed||0)}
export function durability(p){return [100,140,190,230][p.armor]+(fleet[p.hero]?.hp||0)}

export class Power{
 constructor(slot){
   this.def=powers[slot-1];this.ready=0;this.active=0;this.anchor=null;this.cargo=[];this.ball=null;
 }
 get label(){return this.ball?(this.ball.flying?'飞锤':'抛出'):this.anchor?'引爆':this.cargo.length?'甩出':this.active?'喷射':this.def?.label}
 get thrust(){return this.def?.key==='rocket'&&this.active>0}
 update(g,pressed){
   const def=this.def;if(!def)return;
   const b=g.car;
   this.active=Math.max(0,this.active-dt);
   if(this.ball){swingBall(g,this,pressed);return}
   if(this.anchor){
     if(!pressed&&this.active>0)return;
     const mark=this.anchor;
     this.anchor=null;this.ready=g.t+def.delay;this.active=0;
     const before=g.copsHit;
     g.explode(mark,12.6,'player');
     const tank=g.tank;
     if(tank.active&&tank.alive&&distance(mark,tank)<9&&clear(mark,tank)){
       const a=Math.atan2(tank.z-mark.z,tank.x-mark.x);
       g.launch(tank,Math.cos(a),Math.sin(a),true);
     }
     if(g.copsHit-before>=3)g.stunt('charge','一锅端',1850);
     return;
   }
   if(this.cargo.length){
     // Orbit recovered wrecks using forces, so walls block them. Release
     // on the second tap, or automatically before the capacitors overheat.
     const fire=pressed||!this.active;
     for(const [i,o] of this.cargo.entries()){
       if(!o.active||o.alive)continue;
       o.age=.08;o.owned=2.88;
       const s=i===2?0:i===1?-1:1;
       if(fire){
         const a=b.a-s*.052;
         o.vx=Math.cos(a)*51+b.vx*.2;o.vz=Math.sin(a)*51+b.vz*.2;
         o.rot=4*s+1.03;o.vy=1.9;o.w=2*s;o.vacuum=false;
       }else{
         const target=spot(b,s?1.92:5.44,4.39*s);
         o.vx=b.vx+clamp((target.x-o.x)*7,-32,32);o.vz=b.vz+clamp((target.z-o.z)*7,-32,32);
         o.vy=clamp((1.19+Math.sin(i+g.t*6)*.15-o.y)*7,-6,5);
         o.w=1.7;o.rot=2*s;
       }
     }
     if(fire){
       g.event('fling');this.cargo=[];this.ready=g.t+def.delay;this.active=0;
     }
     return;
   }
   if(!pressed||g.t<this.ready||this.active||g.flick)return;
   if(def.key==='hammer'){
     this.ball=deployBall(g);this.active=4.2;
   }else if(def.key==='charge'){
     this.anchor=spot(b,-3.45);
     if(!free(this.anchor.x,this.anchor.z,.42)||!clear(b,this.anchor,.3))this.anchor={x:b.x,z:b.z};
     this.active=7;g.event('plant',this.anchor);
   }else if(def.key==='coil'){
     const pool=g.cars.filter(o=>o!==b&&o.active&&o.alive&&o!==g.tow&&!o.job&&o.kind!=='tank'&&distance(o,b)<=19&&clear(b,o,.36));
     pool.sort((x,y)=>(x.kind==='cop'?0:12)+distance(x,b)-(y.kind==='cop'?0:12)-distance(y,b));
     this.cargo=pool.slice(0,3);
     if(!this.cargo.length){g.event('notice',b,{title:'附近没有可吸的车'});return}
     this.active=3.25;
     for(const o of this.cargo){
       const a=Math.atan2(b.z-o.z,b.x-o.x);
       g.launch(o,Math.cos(a),Math.sin(a));
       o.vacuum=true;o.vy=3.9;
     }
     g.captured=0;g.event('coil');
   }else{
     this.active=2.04;this.ready=g.t+this.active+def.delay;
     g.shock=0;g.captured=0;g.queued=0;g.rush=.72;g.punch=1;
     g.lastBoost=g.t;g.event('rocket');
   }
 }
 drive(g,turn){
   if(!this.thrust)return;
   const c=g.car;
   if(g.flick){this.active=0;return}
   // Reduce steering at full thrust and allow an early U-turn to brake.
   c.w=turn*1.44;
   const v=clamp(29+(2.04-this.active)*65,32,45);
   c.vx=Math.cos(c.a)*v;c.vz=Math.sin(c.a)*v;c.speed=v;c.pitch=.125;
   g.rush=.54;g.punch=1;g.captured=0;g.shock=0;g.lastBoost=g.t;
 }
 stop(g){
   if(!this.thrust)return;
   this.active=0;this.ready=g.t+this.def.delay;
   g.explode(spot(g.car,1.2),8.8,'player');
 }
}
