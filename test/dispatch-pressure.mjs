import assert from 'node:assert/strict';
import {Game,defaultProfile} from '../src/game.mjs';
import {dt,distance} from '../src/drive.mjs';
import {startPatrol} from '../src/dispatch.mjs';
import {chase,patrolPressure} from '../src/ai.mjs';
import {integrate,contact} from '../src/motion.mjs';
import {speed} from '../src/fleet.mjs';

// Isolate a single tail on a long avenue. Use the actual steering model
// for a lane change starting 200 ms after the warning, with no boost.
function sprint(stars,hero,dodge){
 const g=new Game({...defaultProfile(),chapter:5,hero,engine:3});
 const c=g.car,b=g.cops[0],v=speed(g.profile);
 Object.assign(c,{x:-92,z:0,vx:v,vz:0,a:0,speed:v});
 g.stars=stars;
 startPatrol(g,b,{x:-125,z:0},0,18);
 let gap=Infinity,alert,burst,impact;
 while(c.x<125&&g.t<8&&(alert===undefined||g.t<alert+1.16)){
   g.t+=dt;
   const after=g.t-alert;
   const turn=dodge&&after>.2&&after<.9?(after<.55?1:-1):0;
   g.driver({gas:1,turn});
   integrate(c);
   g.nav.update(c);
   chase(g,b);
   integrate(b);
   gap=Math.min(gap,distance(c,b));
   if(b.ramWindup)alert??=g.t;
   if(b.ramBoost)burst??=g.t;
   if(contact(c,b)){impact=g.t;break}
 }
 return {gap,alert,burst,impact};
}
assert.ok(sprint(3,0,false).gap>22,'leave room to escape a low-alert patrol');
for(const [stars,hero] of [[5,0],[6,0],[6,1]]){
 const run=sprint(stars,hero,false);
 assert.ok(run.burst-run.alert>=.33);
 assert.ok(run.impact-run.alert>.65,'no warning or failed to catch full throttle');
 const dodge=sprint(stars,hero,true);
 assert.equal(dodge.alert,run.alert);
 assert.equal(dodge.impact,undefined,'committed charge must miss a well-timed swerve');
}
{
 const g=new Game(),b=g.cops[0],c=g.car;
 Object.assign(c,{x:-18,z:27,a:0,vx:18,speed:18});
 startPatrol(g,b,{x:-34,z:27},0,18);
 g.stars=5;g.t=2;b.age=2;
 chase(g,b);
 assert.ok(b.ramWindup>0);
 g.tow=b;g.t+=dt;chase(g,b);
 assert.equal(b.ramUntil,0,'hook must interrupt charge');
 assert.equal(b.ramWindup,0);
 const tank=g.tank;
 startPatrol(g,tank,{x:-24,z:27},0,8);
 tank.timer=0;
 chase(g,tank);
 assert.equal(tank.activeShot,null,'no point-blank locks');
 tank.activeShot={x:c.x,z:c.z,r:7.26,left:dt};
 chase(g,tank);
 assert.equal(tank.activeShot,null);
 assert.ok(!g.events.some(e=>e.kind==='cannon'),'gunner must not fire into its own hull');
}
{
 const g=new Game(),b=g.cops[0];
 Object.assign(g.car,{x:-32,z:27});
 startPatrol(g,b,{x:-48,z:27},0,18);
 g.stars=2;g.heat=25;
 const track=n=>{for(let i=0;i<n;i++){g.t+=dt;patrolPressure(g)}};
 track(900);
 assert.equal(g.heat,25,'first pickup is introductory');
 g.mission.double=true;
 track(130);assert.equal(g.heat,25);
 track(270);assert.ok(g.heat>30);
 const level=g.heat;
 Object.assign(b,{x:-52,z:10});
 assert.ok(distance(b,g.car)<29);
 track(180);assert.equal(g.heat,level,'cannot see through a corner');
 Object.assign(b,{x:-48,z:27});
 track(100);assert.equal(g.heat,level,'reacquisition has a grace period');
 b.stun=5;track(200);assert.equal(g.heat,level);
 b.stun=0;track(3600);
 assert.equal(g.heat,103);assert.equal(g.lastAct,0);
}
console.log('PASS high-speed pursuit, swerve, hook interruption, tank safety and visual contact');
