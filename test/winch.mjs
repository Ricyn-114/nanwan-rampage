import assert from 'node:assert/strict';
import {Game} from '../src/game.mjs';
import {distance,dt} from '../src/drive.mjs';
import {vehicle} from '../src/motion.mjs';
import {WinchView} from '../src/winch-view.mjs';
import {T} from '../src/kit.mjs';

// Use a real intersection, real vehicles, and the fixed-rate Game loop.
function lane(tow=0){
 const g=new Game();
 g.profile.tow=tow;
 Object.assign(g.car,{x:-32,z:27});
 g.cars=[g.car];g.civ=[];g.spawnAfter=Infinity;
 for(const o of g.props)o.broken=true;
 return g;
}
function add(g,dx,dz=0,b=vehicle('car',0,0,0)){
 Object.assign(b,{x:g.car.x+dx,z:g.car.z+dz,active:true,index:0});
 g.cars.push(b);return b;
}
function advance(g,ticks,input){
 for(let i=0;i<ticks;i++)g.step(input);
}
const hook={hook:true};

{
 const g=lane();
 add(g,6,0,g.tank);
 g.step(hook);
 assert.ok(!g.tow&&g.events.some(e=>e.kind==='hookMiss'));
 const cop=add(g,-8,0,g.cops[0]);
 g.heat=5;g.stars=1;
 g.step(hook);
 assert.equal(g.tow,null,'holding after a miss must not auto-hook');
 g.step();g.step(hook);
 assert.equal(g.tow,cop);
 assert.equal(g.copsHit,1);
 g.step();
 assert.equal(g.tow,null);
 assert.equal(g.winch.wait,g.winch.cooldown);
 const next=add(g,12);
 g.step(hook);
 assert.equal(g.tow,null);
 assert.equal(next.alive,true);
}
{
 const g=lane();
 const left=add(g,1,-13),right=add(g,9);
 g.step({hook:true,aim:-Math.PI/2});
 assert.equal(g.tow,left);
 assert.ok(right.alive);
 g.step({hook:true,aim:Math.PI});
 g.step();
 assert.ok(left.vx<-30,'retain the mouse angle after pointer-up');
}
{
 const g=lane(),b=add(g,15);
 g.step(hook);
 assert.equal(g.tow,b);
 // A block corner now crosses the line between the two vehicles.
 Object.assign(g.car,{x:-54,z:19});Object.assign(b,{x:-39,z:5});
 g.winch.step(g,hook);
 assert.equal(g.tow,null);
 assert.equal(g.events.at(-1).fling,false);
 g.winch.wait=0;g.winch.step(g,{});g.winch.step(g,hook);
 assert.equal(g.tow,null);
}
for(const turn of [-1,1]){
 const g=lane(),b=add(g,15);
 advance(g,54,{turn,hook:true});
 assert.equal(g.tow,b);
 assert.ok(distance(g.car,b)<8);
 assert.ok((b.z-g.car.z)*turn>5,'turn left/right to choose the sweep');
 g.step();
 assert.ok(Math.hypot(b.vx,b.vz)>40&&b.owned>0);
}
{
 const g=lane(),b=add(g,15),other=add(g,0,7);
 other.timer=10;
 advance(g,58,{turn:1,hook:true,aim:0});
 assert.equal(g.tow,b);
 assert.ok(!other.alive&&g.events.some(e=>e.chain),'hit traffic during the swing');
}
{
 const g=lane(),b=add(g,26);
 g.step(hook);
 assert.equal(g.tow,null);
 g.step();g.profile.tow=1;g.step(hook);
 assert.equal(g.tow,b);
 advance(g,75,hook);g.step();
 assert.ok(g.winch.wait<1.5&&Math.hypot(b.vx,b.vz)>49);
}
for(const job of [1,2]){
 const g=lane(),b=add(g,17,-1,g.vans[0]);
 Object.assign(b,{job,armor:2*job,full:2*job,vx:11});
 advance(g,35,hook);
 assert.equal(g.tow,b);assert.equal(b.armor,b.full);
 assert.ok(b.vx<5&&b.alive);
 g.step();
 assert.equal(b.armor,b.full-1);
 assert.equal(g.events.filter(e=>e.source==='hook').length,1);
 assert.equal(g.hauls,0);
}
{
 const g=lane();
 g.car.z=23; // Keep the boost clear of the jump in the middle lane.
 const b=add(g,16,0,g.vans[0]);
 advance(g,15,hook);g.step({hook:true,gas:1,boost:true});
 advance(g,60,{hook:true,gas:1});
 assert.ok(!b.alive&&!g.tow);
 assert.equal(g.hauls,1);assert.equal(g.events.filter(e=>e.kind==='payday').length,1);
}
{
 const g=lane(),b=add(g,11,3),van=add(g,23,-1,g.vans[0]);
 const view=new WinchView(new T.Scene()),cam=new T.PerspectiveCamera();
 cam.position.set(-45,12,27);cam.lookAt(g.car.x,0,27);cam.updateMatrixWorld();
 advance(g,24,{hook:true,aim:Math.atan2(3,11)});
 assert.equal(g.tow,b);
 g.step(hook); // mouse angle still points towards the first car
 g.step({hook:true,aim:0});
 assert.equal(g.winch.victim,van);
 view.draw(g,cam,g.profile,dt);
 assert.ok(view.line.visible&&view.lock.visible);
 assert.ok(view.rope.instanceMatrix.array.every(Number.isFinite));
 g.step();view.draw(g,cam,g.profile,dt);
 assert.ok(!view.line.visible&&!view.lock.visible);
 advance(g,90);
 assert.equal(g.hauls,1,'release onto the van and collect cargo through collision');
}
console.log('Winch: selection, cooldown, swing, chain, upgrades, van armour, boost and aimed release passed');
