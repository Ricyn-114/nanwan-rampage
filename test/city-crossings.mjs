// Drive a stock truck through each breakable gate in both directions.
// Run with node test/city-crossings.mjs. No browser or DOM required.
import assert from 'node:assert/strict';
import {Game} from '../src/game.mjs';
import {gates} from '../src/city-gates.mjs';
import {objects,pads} from '../src/objects.mjs';
import {solids} from '../src/layout.mjs';
import {roadX,roadZ,dt} from '../src/drive.mjs';

for(const [index,g] of gates.entries()){
  for(const b of solids)assert.ok(Math.abs(b.x-g.x)>=(b.w+g.w)/2||Math.abs(b.z-g.z)>=(b.d+g.d)/2,g.label+' overlaps '+b.kind);
  for(const x of roadX)assert.ok(Math.abs(x-g.x)>g.w/2+7.7);
  for(const z of roadZ)assert.ok(Math.abs(z-g.z)>g.d/2+7.7);
  for(const o of [...objects(),...pads]){
    const radius=o.r??4;
    const distance=Math.hypot(Math.max(0,Math.abs(g.x-o.x)-g.w/2),Math.max(0,Math.abs(g.z-o.z)-g.d/2));
    assert.ok(distance>radius,g.label+' overlaps '+(o.label||o.type));
  }
  for(let side of [-1,1]){
    const game=new Game(),car=game.car;
    const a=(g.d>g.w?0:Math.PI/2)+(side>0?0:Math.PI),dx=Math.cos(a),dz=Math.sin(a);
    Object.assign(car,{x:g.x-dx*9,z:g.z-dz*9,vx:dx*16,vz:dz*16,speed:16,a});
    let hits=0;
    for(let tick=0;tick<Math.round(1/dt);tick++){
      game.step({gas:1,turn:0});
      for(const event of game.clearEvents())if(event.kind==='gate'&&event.i===index)hits++;
    }
    assert.equal(hits,1,g.label);
    assert.equal(game.opened,1<<index);
    assert.ok((car.x-g.x)*dx+(car.z-g.z)*dz>3,g.label+' not cleared');
  }
  console.log(g.label,'passed from both directions');
}
