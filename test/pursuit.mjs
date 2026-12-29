import assert from 'node:assert/strict';
import {Game} from '../src/game.mjs';
import {driveVan} from '../src/mission.mjs';
import {chase,deploy} from '../src/ai.mjs';
import {dt,distance} from '../src/drive.mjs';
import {integrate,vehicle} from '../src/motion.mjs';
import {clear,free} from '../src/paths.mjs';

const events=(g,name)=>g.events.filter(e=>e.kind===name);
function encounter(x=-54){
  const g=new Game(),van=g.vans[0];
  Object.assign(van,{x,z:25,a:0,vx:9,speed:9});
  Object.assign(g.car,{x:x-25,z:25,vx:17,speed:17});
  return {g,van};
}
function next(g,b){
  g.t+=dt;
  driveVan(g,b);
  const x=b.x,z=b.z;
  integrate(b);
  assert.ok(Math.hypot(b.x-x,b.z-z)<.34,'van moved discontinuously');
}

{
  const {g,van}=encounter();
  let peak=0,boost=0;
  for(let i=0;i<320;i++){
    next(g,van);
    peak=Math.max(peak,van.speed);boost=Math.max(boost,van.escapeBoost);
  }
  const calls=g.events.filter(e=>e.kind.startsWith('van'));
  assert.deepEqual(calls.map(e=>e.kind),['vanAlert','vanBurst','vanRecover']);
  assert.ok(calls[1].t-calls[0].t>=.55);
  assert.ok(peak>24&&boost===1);
  assert.ok(van.speed<9&&van.escapePhase==='recover'&&van.escapeBoost===0);
}
{
  const {g,van}=encounter(-6);
  Object.assign(g.car,{x:-6,z:0,vx:0,vz:13});
  assert.ok(!clear(g.car,van));
  next(g,van);
  assert.equal(van.escapePhase,'cruise');
}
{
  const {g,van}=encounter();
  for(const b of g.cars)if(b!==van&&b!==g.car)b.active=false;
  Object.assign(g.civ[0],vehicle('car',van.x+5,van.z,0));
  Object.assign(van,{speed:0,vx:0,stuck:.39});
  next(g,van);
  assert.ok(van.detour&&clear(van,van.detour,1.46));
  assert.ok(Math.abs(van.detour.z-van.z)>3&&van.reverse===0);
}
for(const stop of ['pulse','hook','bend']){
  const {g,van}=encounter(stop==='bend'?68:-54);
  for(let i=0;i<68;i++)next(g,van);
  assert.equal(van.escapePhase,'burst');
  if(stop==='hook')g.tow=van;
  if(stop==='pulse'){g.car.x=van.x-8;g.mission.surge(g)}
  for(let i=0;i<42;i++)next(g,van);
  assert.equal(van.escapePhase,'recover');
  assert.equal(van.escapeBoost,0);
  assert.equal(events(g,'vanBurst').length,1);
}

function pursuit(stars=6){
  const g=new Game();
  g.stars=stars;g.t=2;
  Object.assign(g.car,{x:-8,z:27,a:0,vx:18,speed:18});
  g.nav.update(g.car);
  return g;
}
function patrol(g,id,x=-24,z=27,age=2){
  return Object.assign(g.cops[id],vehicle('cop',x,z,0,id),{age,vx:18,speed:18});
}
{
  const g=pursuit(),car=g.cops[1];
  deploy(g,car,true);
  assert.ok(car.active&&distance(g.car,car)>=35&&free(car.x,car.z,car.r+car.d));
  const p={x:car.x,z:car.z};
  deploy(g,car,true);
  assert.equal(distance(p,car),0,'a nearby officer was recycled');
}
{
  const g=pursuit(),lead=patrol(g,0),second=patrol(g,1,-27,29);
  for(let i=0;i<48;i++){
    g.t+=dt;
    g.car.x+=g.car.vx*dt;
    for(const b of [lead,second]){chase(g,b);integrate(b)}
    if(!i)assert.ok(lead.ramWindup>0&&lead.ramBoost===0);
  }
  assert.equal(events(g,'copCharge').length,1,'charges must be staggered');
  assert.ok(lead.speed>24&&lead.ramBoost>.9);
  const easy=pursuit(2);
  chase(easy,patrol(easy,0));
  assert.equal(events(easy,'copCharge').length,0);
}
for(const id of [1,2]){
  const g=pursuit(),officer=patrol(g,id,-32,27,0);
  chase(g,officer);
  assert.equal(Math.sign(officer.w),id===1?1:-1,'opposite interception lanes');
}
{
  const g=pursuit(),tank=g.tank;
  Object.assign(tank,vehicle('tank',-35,27,0));
  chase(g,tank);
  const shot=tank.activeShot;
  assert.ok(shot&&shot.x-g.car.x>24);
  const x=shot.x;
  g.car.x-=3;chase(g,tank);
  assert.equal(shot.x,x,'warning moved after lock');
  Object.assign(tank,{x:-40,z:0});
  assert.ok(!clear(tank,shot));
  shot.left=.001;chase(g,tank);
  assert.equal(tank.activeShot,null);
  assert.equal(events(g,'cannon').length,0,'tank fired through a building');
}
console.log('PASS van alerts, bursts, counterplay, converging patrols and tank lead');
