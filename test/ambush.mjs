import assert from 'node:assert/strict';
import {Game} from '../src/game.mjs';
import {skid} from '../src/ambush.mjs';
import {dt} from '../src/drive.mjs';

function runIn(z,speed=20){
  const g=new Game();
  assert.equal(g.mission.skid,undefined);
  g.hitVan(g.vans[0],2,'boost');
  g.clearEvents();
  Object.assign(g.car,{x:-55,z,a:Math.PI,vx:-speed,speed});
  return g;
}

function finishRun(g,boost=false){
  const events=[],cargo=g.mission.loot;
  assert.ok(cargo>0);
  let peak=0,pass=false;
  while(!g.done&&g.t<8){
    g.step({gas:1,boost:boost&&g.car.x<-74&&g.wait===0});
    const b=g.mission.intercept?.b;
    if(b?.active&&b.alive&&Math.abs(b.z+27)<4)pass=true;
    peak=Math.max(peak,g.car.y);
    events.push(...g.clearEvents());
  }
  assert.equal(g.done,'escaped');
  assert.equal(events.filter(e=>e.kind==='board').length,1);
  assert.equal(g.mission.loot,cargo);
  return {events,peak,pass};
}

const plain=runIn(-27),direct=finishRun(plain);
assert.ok(direct.events.some(e=>e.kind==='barricade'));
assert.ok(direct.events.some(e=>e.kind==='hurt'&&e.source==='barrier'));
assert.equal(plain.jumps,0);
assert.ok(plain.hp>60);
const fast=runIn(-27),ram=finishRun(fast,true);
assert.ok(ram.events.some(e=>e.kind==='barricade'));
assert.ok(!ram.events.some(e=>e.kind==='hurt'&&e.source==='barrier'));
assert.ok(fast.mission.boardedAt<plain.mission.boardedAt);

for(const [speed,boost,z] of [[0,false,skid.z],[20,false,skid.z],[20,true,-28.5],[20,true,-32.9]]){
  const g=runIn(z,speed),{events,peak,pass}=finishRun(g,boost);
  assert.ok(peak>2.8&&peak<4.2);
  assert.equal(g.jumps,1);
  assert.ok(g.bestJump>=26);
  assert.equal(g.mission.skid.crushed,false);
  assert.ok(events.find(e=>e.kind==='land').x<-106);
  assert.ok(!events.some(e=>e.kind==='hurt'&&e.source==='barrier'));
  if(speed===20&&!boost)assert.ok(pass,'police should cross the street below the jump');
}

{
  const g=runIn(-27),m=g.mission;
  g.step({switchTarget:true,gas:1});
  assert.ok(m.followSecond&&!m.intercept);
  g.step({switchTarget:true,gas:1});
  assert.ok(m.boat&&m.intercept);
  const b=m.intercept.b;
  Object.assign(g.car,{x:b.x,z:b.z+11});
  m.surge(g);
  assert.equal(b.alive,false);
  const velocity=[b.vx,b.vz];
  m.impact(g,b);
  assert.deepEqual([b.vx,b.vz],velocity);
}
{
  const g=runIn(-27),m=g.mission;
  m.left=1;
  Object.assign(g.car,{x:-113.4,vx:0,speed:0});
  g.step();
  assert.ok(m.offset>3&&m.state==='escape');
  g.car.x=-117.95;
  g.step();
  assert.equal(m.state,'sail');
  const x=g.car.x;
  g.step();
  assert.ok(g.car.x<x&&g.car.x>x-.3,'no position jump at cast-off');
  while(!g.done&&g.t<4)g.step();
  assert.equal(g.done,'escaped');
  assert.ok(Math.abs(g.car.x+m.offset+120.1)<.001);
}
{
  const g=runIn(-27);
  g.mission.left=dt;
  g.car.x=-113.4;
  g.step();
  assert.equal(g.done,'missed');
}
console.log('PASS two pier routes, interception, pulse, last-second boarding and miss');
