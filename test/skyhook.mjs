import assert from 'node:assert/strict';
import {Game} from '../src/game.mjs';
import {dt} from '../src/drive.mjs';
import {free} from '../src/paths.mjs';
import {trySkyhook} from '../src/skyhook.mjs';
import {CameraRig} from '../src/view.mjs';
import {T} from '../src/kit.mjs';
import {solids} from '../src/layout.mjs';

const press={hook:true};
function arena(){
 const g=new Game();
 g.accessory='skyhook';
 Object.assign(g.car,{x:-32,z:-27});
 g.spawnAfter=999;g.tankAfter=999;
 g.heat=46;g.stars=3;
 g.civ=[];g.cars=[g.car,...g.cops];
 Object.assign(g.heli,{active:true,x:-21,z:-24,y:6.5,a:Math.PI,mark:{phase:'live',ttl:1.5}});
 return g;
}
{
 const g=arena();
 g.accessory='';
 assert.equal(trySkyhook(g),false);
 assert.ok(g.heli.mark);
 g.accessory='skyhook';g.tow=g.cops[0];
 assert.equal(trySkyhook(g),false);
 g.tow=null;g.heli.active=false;
 Object.assign(g.cops[0],{active:true,x:-23,z:-27});
 g.step(press);
 assert.equal(g.tow,g.cops[0],'the ordinary winch remains usable');
}
{
 const g=arena();
 for(const [i,[x,z]] of [[-38,-27],[-26,-27],[-20,-27],[-41,-16]].entries()){
   Object.assign(g.cops[i],{active:true,x,z,stun:3});
 }
 for(let i=0;i<125;i++){
   g.step(press);
   assert.ok(!g.heli.mark&&!g.skyhook.lights&&!g.tow);
   assert.ok(Number.isFinite(g.heli.y+g.heli.a+g.skyhook.roll+g.skyhook.rotorTime));
   if(i===74){
     assert.equal(g.skyhook.phase,'fall');
     assert.equal(g.skyhook.wait,10);
     assert.ok(g.heli.y<.5&&free(g.heli.x,g.heli.z,6.6));
   }
 }
 assert.equal(g.copsHit,3,'the gust travels down the lane past the truck');
 assert.ok(g.cops[3].alive,'the patrol beyond the gust is unaffected');
 assert.equal(g.hp,g.maxHp);
 assert.equal(g.events.filter(e=>e.kind==='skyCast').length,1);
 assert.equal(g.events.filter(e=>e.kind==='skyHit').length,1);
}
{
 const g=arena();
 for(let i=0;i<974;i++){
   g.step(press);
   assert.equal(g.heli.mark,null);
   if(i>=262)assert.ok(!g.heli.active&&g.skyhook.wait>0);
 }
 g.step(press);
 assert.equal(g.skyhook.phase,'idle');
 assert.ok(g.heli.active&&g.heli.timer>0);
 assert.equal(g.events.filter(e=>e.kind==='skyClear').length,1);
 g.step(press);assert.equal(g.skyhook.phase,'idle','require a fresh press');
 g.step();g.step(press);assert.equal(g.skyhook.phase,'cast');
}
{
 const g=arena();
 g.step(press);g.step();
 Object.assign(g.cops[0],{x:-24,z:-27,active:true,stun:1});
 g.step(press);
 assert.equal(g.tow,g.cops[0],'the roof spool does not lock the rear winch');
}
// Project the actual touchdown into the default chase camera. No camera
// overrides, no changes to the live traffic or the airborne model.
for(const [width,height] of [[1280,720],[390,760]])for(const turn of [0,.36,1]){
 globalThis.innerWidth=width;globalThis.innerHeight=height;
 const g=new Game(),rig=new CameraRig(),blocks=solids.map(b=>({...b,obj:{}}));
 g.heat=50;g.accessory='skyhook';
 for(let i=0;i<=194;i++){
   g.step({gas:1,hook:i===120,turn:i>=120?turn:0});
   rig.pose(g,dt,g.profile,blocks);
   if(g.skyhook.phase==='fall')break;
 }
 const h=g.heli;
 assert.equal(g.skyhook.phase,'fall');
 const screen=new T.Vector3(h.x,h.y+1.25,h.z).project(rig.cam);
 assert.ok(screen.z<1&&Math.abs(screen.x)<.78&&Math.abs(screen.y)<.82,
   JSON.stringify({width,height,turn,screen}));
}
console.log('Skyhook: control priority, grid interruption, patrol sweep, ten-second respite and chase framing passed');
