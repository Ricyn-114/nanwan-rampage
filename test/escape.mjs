import assert from 'node:assert/strict';
import {Game,defaultProfile} from '../src/game.mjs';
import {dt} from '../src/drive.mjs';
for(const [stage,phase,demolition,manhunt] of [
 [4,'escape',false,false],[5,'surge',false,false],[6,'garage',false,false],
 [1,'wreck',true,false],[2,'hunt',false,true]
]){
 for(const alarm of [false,true]){
   const g=new Game({...defaultProfile(),chapter:stage,demolition,manhunt,cleared:63});
   g.mission.phase=phase;
   if(stage>=4)g.mission.state='escape';
   g.spawnAfter=g.tankAfter=Infinity;
   for(const b of g.enemies)b.active=false;
   g.t=30;g.activity=g.t;g.heat=80;g.hidden=6.5;g.wanted();
   assert.equal(g.evasions,1);
   assert.equal(g.stars,0);
   // Apply the mission's real alert floor with no new incidents.
   const step=()=>{
     g.t+=dt;g.activity=g.t;g.mission.beforeStep?.(g,{});g.wanted();
   };
   for(let i=0;i<90;i++){step();assert.equal(g.stars,0)}
   if(alarm){
     g.addMoney(g.car,1000,5,'collision');step();
     assert(g.stars>0,stage+' '+phase);assert.equal(g.coolOff,0);
   }else{
     while(g.t<g.coolOff-dt*1.1){step();assert.equal(g.stars,0)}
     step();step();assert(g.stars>0,stage+' '+phase);
   }
 }
}
console.log('Escape survives automatic alert floors, new damage restarts the chase.');
