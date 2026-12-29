import {clamp,distance,norm} from './drive.mjs';
import {clear} from './paths.mjs';

// A chassis attachment changes one of the existing controls, independently
// of the smaller support item in the glovebox.
export const specials=[
 {key:'skyhook',name:'捕空索',desc:'随时按 Q 拽下直升机，砸翻追兵',touch:'随时点捕空，拽下直升机砸追兵',price:0},
 {key:'sweep',name:'回旋铁臂',desc:'按 R 掉头，横扫两侧车辆',touch:'点掉头，横扫两侧车辆',price:5800},
 {key:'piston',name:'液压跳架',desc:'按 E 起跳，落地震飞一圈车',touch:'点弹跳，落地震飞一圈车',price:12500},
 {key:'train',name:'连撞机头',desc:'冲撞时每掀一辆车，续冲半秒',price:22500}
];

export function install(profile,slot){
 const part=specials[slot-1];
 if(!part)return false;
 const mask=1<<(slot-1);
 if(!(profile.chassis&mask)){
   if(profile.bank<part.price)return false;
   profile.bank-=part.price;profile.chassis|=mask;
 }
 profile.special=profile.special===slot?0:slot;
 return true;
}

export function newRig(){
 return {ready:0,swing:0,launched:false,streak:0};
}
export function leap(g){
 const b=g.car,rig=g.rig;
 if(g.t<rig.ready||g.flick||b.y>.32||b.vy>1)return false;
 rig.ready=g.t+3.8;
 rig.launched=true;
 b.jump=.44;b.onRamp=null;b.vy=8.3;b.pitch=.12;
 b.jumpX=b.x;b.jumpZ=b.z;
 g.captured=0;g.jumps++;g.event('piston');return true;
}
// Follow the actual arms during the arc. Only what the moving beam
// sweeps is struck, and buildings shield cars on the neighbouring street.
export function sweep(g){
 const rig=g.rig,c=g.car;
 rig.swing=0;
 if(!g.flick)return;
 const u=clamp((g.t-g.flick.t)/.64);
 const k=rig.swing=clamp(Math.sin(u*Math.PI)*2);
 const reach=1.49+4.24*k,dx=Math.cos(c.a),dz=Math.sin(c.a);
 const touch=(b,w)=>{
   const x=b.x-c.x,z=b.z-c.z;
   return Math.abs(x*dx+z*dz)<1.18+w&&Math.abs(z*dx-x*dz)<reach+w&&clear(c,b);
 };
 if(k<.21)return;
 for(const b of g.cars){
   if(b===c||!b.active||!b.alive||b.y>1.7||!touch(b,b.r)||b.swiped===g.flick.t)continue;
   b.swiped=g.flick.t;
   if(b.kind==='tank'){b.stun=1.62;b.activeShot=null;continue}
   const a=Math.atan2(b.z-c.z,b.x-c.x);
   g.launch(b,Math.cos(a),Math.sin(a),true);
   if(b.breakup)b.breakup.after=.274;
   g.event('sweepHit',b);
 }
 for(const p of g.props)if(!p.broken&&Math.abs(c.x-p.x)<8&&Math.abs(c.z-p.z)<8&&touch(p,p.r))g.breakProp(p,c,true);
 for(const p of g.mission.blocks)if(!p.broken&&touch(p,1.2))g.mission.smash(g,p);
}
export function slam(g,radius=8.35){
 const c=g.car;
 g.rig.launched=false;
 g.event('slam',c,{radius});
 for(const o of g.cars){
   if(o===c||!o.active||!o.alive||o.y>1.68||distance(o,c)>radius||!clear(c,o))continue;
   if(o.kind==='tank'){o.activeShot=null;o.stun=2.3;continue}
   const a=Math.atan2(o.z-c.z,o.x-c.x);
   g.launch(o,Math.cos(a),Math.sin(a),true);
 }
 for(const o of g.props)if(!o.broken&&distance(c,o)<radius*.91&&clear(c,o))g.breakProp(o,c,true);
 for(const o of g.mission.blocks)if(!o.broken&&distance(c,o)<radius*.96)g.mission.smash(g,o);
}
export function extend(g,b){
 if(g.accessory!=='train'||g.rush<=0||distance(b,g.car)>7.6||g.rig.streak>=6)return;
 g.rig.streak++;
 g.rush=Math.min(1.72,g.rush+.5);
 g.wait=Math.max(g.rush+.18,g.wait);
 const c=g.car,vel=Math.max(28,norm(c.vx,c.vz));
 c.vx=vel*Math.cos(c.a);c.vz=vel*Math.sin(c.a);
 g.event('extend',b,{n:g.rig.streak});
}
