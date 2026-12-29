import assert from 'node:assert/strict';
import {Game} from '../src/game.mjs';
import {jumps} from '../src/objects.mjs';
import {integrate} from '../src/motion.mjs';
import {dt} from '../src/drive.mjs';
let passes=0;
for(let i=0;i<jumps.length;i++){
 const g=new Game(),r=g.ramps[i],b=g.car;
 function cross(from,speed,slide=false,back=false){
   const sign=Math.sign(speed);
   const ang=r.a+(slide?Math.PI/2:0),dx=Math.cos(ang),dz=Math.sin(ang);
   Object.assign(b,{a:ang+(back?Math.PI:0),x:r.x+from*dx,z:r.z+from*dz,y:0,
     vx:dx*speed,vz:dz*speed,w:0,vy:0,jump:0,onRamp:null,jumpX:undefined});
   let peak=0,foldAt=null;
   for(let k=0;k<Math.ceil(15/Math.abs(speed)/dt);k++){
     g.t=++g.tick*dt;
     integrate(b);g.vertical(b);
     if(foldAt===null&&r.foldedAt===g.t)foldAt=(b.x-r.x)*dx+(b.z-r.z)*dz;
     peak=Math.max(peak,b.y);
   }
   passes++;
   return {peak,foldAt};
 }
 const first=cross(-7,19);
 assert.ok(first.peak>1.7&&first.foldAt>2.8,'launch '+i);
 assert.equal(r.crushed,false);
 assert.equal(g.jumps,1);
 assert.equal(cross(7,-24).peak,0);
 assert.equal(cross(-7,19).peak,0);
 assert.equal(g.jumps,1);
 assert.equal(g.clearEvents().filter(e=>e.kind==='fold').length,1);
 for(const [speed,gear] of [[-25,false],[-7,true],[-40,false],[-1.71,true]]){
   r.foldedAt=null;
   const reverse=cross(7,speed,false,gear);
   assert.equal(reverse.peak,0);
   assert.ok(reverse.foldAt>5.89,'rear impact before overlap '+i+' '+reverse.foldAt);
   assert.ok(r.crushed);
 }
 r.foldedAt=null;
 assert.equal(cross(-7,16,true).peak,0);assert.ok(r.crushed);
 r.foldedAt=null;
 Object.assign(b,{x:r.x-r.dx*1.4,z:r.z-r.dz*1.4,a:r.a,y:.41,vy:0,vx:0,vz:0,onRamp:i});
 g.vertical(b);assert.ok(b.y>.395);
 for(let j=0;j<90;j++)g.vertical(b);
 assert.equal(r.foldedAt,null);assert.ok(b.y>.395);
 const reset=new Game();
 assert.ok(reset.ramps.every(r=>r.foldedAt===null&&!r.crushed));
 assert.equal(jumps[i].foldedAt,undefined);
}
console.log(jumps.length,'one-use ramps,',passes,'approaches, slow parking, per-run respawn passed');
