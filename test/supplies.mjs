import assert from 'node:assert/strict';
import {dt,distance} from '../src/drive.mjs';
import {free,clear} from '../src/paths.mjs';
import {pads,jumps,objects} from '../src/objects.mjs';
import {gates} from '../src/city-gates.mjs';
import {vehicle} from '../src/motion.mjs';
import {Supplies,supplyDuration} from '../src/supplies.mjs';
import {Winch} from '../src/winch.mjs';
import {Game} from '../src/game.mjs';

const props=objects();
function scenario(){
 const g={
   car:vehicle('hero',-61,27,0),profile:{tow:0},winch:new Winch(),
   t:0,events:[],wait:1.5,punch:0,mission:{state:'hunt'},
   event(kind,p,extra){this.events.push({kind,p,...extra})}
 };
 g.supplies=new Supplies(g);
 return g;
}
function tick(g,n=1){
 for(let i=0;i<n;i++){g.t+=dt;g.supplies.tick(g)}
}
const sites=scenario().supplies.items;
for(const p of sites){
 assert.ok(free(p.x,p.z,3));
 assert.ok(Math.abs(p.z-27)>12,'leave the opening chase clear');
 assert.ok(props.every(q=>distance(p,q)>q.r+2));
 assert.ok(pads.every(q=>distance(p,q)>11));
 assert.ok(jumps.every(q=>distance(p,q)>12));
 assert.ok(gates.every(q=>distance(p,q)>12));
 assert.ok(sites.every(q=>p===q||distance(p,q)>24));
 // Drive in from 9 metres with real traffic, props and ramps enabled.
 const route=[0,Math.PI,Math.PI/2,-Math.PI/2].some(a=>{
   const dx=Math.cos(a),dz=Math.sin(a),q={x:p.x-dx*9,z:p.z-dz*9};
   if(!free(q.x,q.z,1.2)||!clear(p,q,1.2))return false;
   const g=new Game();
   Object.assign(g.car,q,{a,vx:14*dx,vz:14*dz});
   for(let i=0;i<70;i++)g.step({gas:1});
   const events=g.events.filter(e=>e.kind==='supply');
   return events.length===1&&events[0].type===p.type&&distance(events[0],p)<.01;
 });
 assert.ok(route,'inaccessible crate '+JSON.stringify(p));
}
for(const [type,duration] of Object.entries(supplyDuration)){
 assert.equal(sites.filter(p=>p.type===type).length,4);
 const g=scenario(),s=g.supplies,b=g.car,p=s.items.find(p=>p.type===type);
 g.winch.wait=1;
 Object.assign(b,{x:p.x-4.65,z:p.z,y:2,vx:19});
 g.punch=1;tick(g);assert.ok(!p.spent,'jump over the lid');
 b.y=0;g.punch=0;tick(g);assert.ok(!p.spent,'out of reach');
 g.punch=1;tick(g);
 assert.equal(b.vx,19);
 assert.equal(g.events.length,1);
 assert.deepEqual(g.events[0],{kind:'supply',p,type,duration});
 assert.ok(p.spent&&s[type]===duration);
 assert.equal(g.wait,type==='rush'?0:1.5);
 assert.equal(g.winch.wait,type==='magnet'?0:1);
 tick(g,Math.round(duration/dt)-1);
 assert.ok(s[type]>0&&s[type]<=dt+1e-8);
 tick(g);
 assert.equal(s[type],0);
 assert.equal(g.events.length,1);
 assert.ok(!scenario().supplies.items.some(q=>q.spent));
}
{
 const g=scenario(),s=g.supplies;
 assert.ok(!s.grant(g,'invalid'));
 for(const type of ['rush','shield','magnet'])s.grant(g,type);
 assert.ok(s.items.every(p=>!p.spent));
 tick(g,90);
 s.grant(g,'rush');
 assert.equal(s.rush,7);
 assert.ok(s.shield<8&&s.magnet<10);
 assert.equal(g.events.at(-1).p,g.car);
 g.mission.state='sail';
 assert.ok(!s.grant(g,'rush'));
}
for(const tow of [0,1]){
 const g=scenario(),s=g.supplies,w=g.winch;
 g.profile.tow=tow;
 const b=vehicle('car',g.car.x+34,g.car.z,0);
 g.cars=[g.car,b];g.launch=o=>{o.alive=false};
 w.step(g);assert.equal(w.target,null);
 s.grant(g,'magnet');w.step(g,{hook:true});
 assert.equal(g.tow,b);
 assert.equal(w.reach,36);
 w.step(g);
 assert.equal(w.wait,.4);
 tick(g,900);w.step(g);
 assert.equal(w.reach,tow?30:23);assert.equal(w.cooldown,tow?1.05:1.5);
}
{
 const g=new Game();
 g.supplies.grant(g,'shield');
 g.damage(15,'cop');
 assert.equal(g.hp,g.maxHp);
 g.supplies.grant(g,'rush');
 for(let i=0;i<180;i++)g.step({heldBoost:true});
 assert.ok(g.events.filter(e=>e.kind==='boost').length>=2);
}
console.log('Supplies: drive-in pickups, blade reach, shield, boost, expiry and magnetic winch passed');
