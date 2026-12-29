import {Game} from './game.mjs';
import {dt,PI} from './drive.mjs';
import {vehicle} from './motion.mjs';
import {specials} from './mods.mjs';
import {fleet,powers,switchHero} from './fleet.mjs';

// A fresh street outside the west dock. Freeze until the first input so
// a new player can see the control and the targets before trying it.
const setups={
 skyhook:[[6,1],[12,-2],[13,3],[19,1]],
 sweep:[[0,4.6],[0,-4.6],[5.3,1],[-5.7,0]],
 piston:[[.5,-5],[.5,5],[6.1,0],[-6.2,0],[5.7,4.65],[5.7,-4.65]],
 train:[[7,.8],[14,-.5],[21,1.14],[28,-.84],[35.5,.51],[43,-.7]]
};

export function trial(profile,slot,type='special'){
 const test={...profile,chapter:1,visits1:0,demolition:false,manhunt:false};
 if(type==='hero')switchHero(test,slot,true);else test[type]=slot;
 const g=new Game(test,771,1);
 const c=g.car,kit=type==='special'?g.accessory:type==='power'&&slot===2?'sweep':'train';
 const item=type==='hero'?fleet[slot]:(type==='special'?specials:powers)[slot-1];
 g.trial={name:item.name,type,slot,duration:type==='hero'?25:14};
 g.t=dt;g.tick=1;
 Object.assign(c,{x:-62,z:-27,a:0});
 for(const b of [...g.civ,...g.vans])b.active=false;
 g.civ=[];
 g.mission.route=[{x:c.x,z:c.z},{x:c.x+36,z:c.z}];
 g.mission.target=g.mission.route[1];g.mission.guideTime=Infinity;
 g.spawnAfter=3.7;g.tankAfter=6;
 g.heat=kit==='skyhook'?48:22;g.stars=kit==='skyhook'?3:2;
 if(kit==='skyhook')Object.assign(g.heli,{active:true,x:c.x+12,z:c.z+2.87,y:6.2,a:PI-.41,timer:1.17});
 const targets=type==='power'&&slot===1?[[-7,.8],[-10,-3],[-11,3],[13,1.13]]:
   type==='power'&&slot===4?[[0,-5.1],[6,-1.1],[2,4.9],[-5,3],[17,-1],[24,1]]:setups[kit];
 for(const [i,[x,z]] of targets.entries()){
   const b=g.cops[i];
   Object.assign(b,vehicle('cop',c.x+x,c.z+z,Math.atan2(-z,-x),i),{stun:2.36});
 }
 for(const p of g.people)if(Math.abs(p.z-c.z)<6&&Math.abs(p.x-c.x)<13)p.z=c.z+(p.z>c.z?7:-7);
 g.nav.update(c);
 return g;
}

export function trialTip(g,touch){
 if(g.trial.type==='hero')return fleet[g.trial.slot].tip;
 if(g.trial.type==='power')return (touch?'点'+g.power.def.label:'按 X')+'，'+g.power.def.trial;
 const key=touch?['点捕空','点掉头','点弹跳','点冲撞']:['按 Q','按 R','按 E','按空格'];
 const slot=g.trial.slot;
 const intro=['把直升机拽下来','展开铁臂，扫飞两侧警车','跳起来，砸飞周围的车','一口气冲穿车队'];
 return key[slot-1]+'，'+intro[slot-1];
}
