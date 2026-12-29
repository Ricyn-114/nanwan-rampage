import assert from 'node:assert/strict';
import {Game,defaultProfile,purchase,repairProfile,fitGadget,upgrades} from '../src/game.mjs';
import {install} from '../src/mods.mjs';
import {vehicle} from '../src/motion.mjs';
import {dt} from '../src/drive.mjs';
import {CameraRig} from '../src/view.mjs';

function arena(special=1,gadget=0){
 const p=defaultProfile();
 Object.assign(p,{special,gadget,owned:15,chassis:15});
 const g=new Game(p);
 Object.assign(g.car,{x:-32,z:-27});
 g.spawnAfter=999;g.tankAfter=999;
 g.heat=21;g.stars=2;g.civ=[];g.cars=[g.car,...g.cops];
 g.props.forEach(o=>o.broken=true);
 return g;
}
const cop=(g,i,dx,dz)=>Object.assign(g.cops[i],vehicle('cop',g.car.x+dx,g.car.z+dz,0,i),{stun:12});
const frames=(g,n)=>{for(let i=0;i<n;i++)g.step({})};
const before=repairProfile({bank:23000,paint:3,tow:1,armor:2,owned:2,gadget:2,guideSeen:true});
assert.equal(before.special,1);assert.equal(before.chassis,1);
assert.equal(new Game(before).accessory,'skyhook');
assert.equal(new Game(before).mission.maxEmp,2);
assert.equal(install(before,2),true);assert.equal(before.bank,17200);
assert.equal(before.special,2);assert.equal(before.gadget,2);
for(const i of [1,2,2,2])assert.ok(install(before,i));
assert.equal(before.bank,17200);assert.equal(before.special,2);
assert.equal(install(before,4),false);assert.equal(before.special,2);
assert.equal(install(before,-1),false);
assert.equal(fitGadget(before,4),true);assert.equal(before.bank,5600);
assert.equal(fitGadget(before,3),false);assert.equal(before.gadget,4);
assert.deepEqual(repairProfile(JSON.parse(JSON.stringify(before))),before);
assert.equal(repairProfile({special:4,chassis:1}).special,1);
assert.equal(repairProfile({gadget:4,owned:1}).gadget,0);

{
 const p=defaultProfile();p.bank=600000;
 for(const u of upgrades) {
   assert.equal(u.next.length,3);
   for(let i=0;i<3;i++)assert.ok(purchase(p,u.key));
   assert.equal(purchase(p,u.key),false);
 }
 const g=new Game(p);g.step({gas:1});
 assert.equal(g.maxHp,230);assert.equal(g.cooldown,1.25);
 assert.equal(g.winch.reach,39);assert.equal(g.winch.cooldown,.63*.72);
 for(const hero of [1,2]){
   const other=new Game({...p,hero,fleet:7});other.step({gas:1});
   assert.equal(other.winch.cooldown,.63);assert.equal(other.winch.reach,39);
 }
 g.damage(10,'barrier');assert.equal(g.hp,230);
 const b=g.vans[0];g.winch.attach(g,b,0);g.winch.held=.89;
 g.winch.drop(g,b,true);assert.equal(g.hauls,1);
}
{
 const g=arena(2,3);const a=cop(g,0,0,5),b=cop(g,1,0,-5),distant=cop(g,2,0,10);
 g.step({flip:true});frames(g,11);
 assert.ok(!a.alive&&!b.alive&&distant.alive);assert.ok(g.rig.swing>.8);
 assert.ok(g.supplies.rush>6.8);assert.equal(g.flywheelReady,false);
 frames(g,66);assert.equal(g.rig.swing,0);assert.equal(g.copsHit,3);
 assert.ok(g.clearEvents().some(e=>e.kind==='launch'&&e.chain),'distant car must be reached by the thrown patrol');
}
{
 const g=arena(3,2),m=g.mission;
 g.step({pulse:true});assert.ok(g.rig.launched&&g.car.vy>7);assert.equal(m.emp,2);
 g.step({pulse:true});assert.equal(m.emp,1);
 frames(g,38);assert.ok(g.car.y>1.6);
 const a=cop(g,0,3,4),b=cop(g,1,0,-10);
 frames(g,49);
 assert.ok(!a.alive&&b.alive);assert.ok(!g.rig.launched);
 assert.equal(g.clearEvents().filter(e=>e.kind==='slam').length,1);
 g.step({pulse:true});assert.equal(m.emp,0);
 const q=m.stations[0];Object.assign(g.car,{x:q.x,z:q.z});
 g.step({});assert.equal(m.emp,2);assert.ok(q.spent);
}
{
 const g=arena(4),a=cop(g,0,4.97,0),b=cop(g,1,0,-5.28);
 g.step({gas:1,boost:true});
 assert.ok(!a.alive&&!b.alive);
 assert.equal(g.rig.streak,2);assert.ok(g.rush>1.6);
 assert.equal(g.clearEvents().filter(e=>e.kind==='extend').length,2);
}
{
 const g=arena(1,4);g.damage(105,'shell');
 assert.equal(g.hp,1);assert.equal(g.done,'');assert.ok(g.supplies.shield===8);
 frames(g,120);g.damage(24,'shell');assert.equal(g.hp,1);
 frames(g,635);g.damage(15,'cop');assert.equal(g.done,'wrecked');
}
{
 // Hold the impact high for two frames, then collide with rubble every tick.
 // A transient should die once and stay quiet for the rest of the window.
 globalThis.innerWidth=1280;globalThis.innerHeight=720;
 const g=arena(),r=new CameraRig();
 r.hit(1);
 for(let i=0;i<15;i++){r.pose(g,dt,g.profile,[]);r.hit(.25)}
 assert.equal(r.rattle,0);assert.ok(r.pulse<.04);
}
{
 globalThis.innerWidth=844;globalThis.innerHeight=390;
 const g=arena(),r=new CameraRig(),opt={...g.profile,handheld:true,shake:100};
 g.onRoad=true;
 Object.assign(g.car,{a:0,w:1,speed:23});
 r.open=1;
 const wall={x:g.car.x-5,z:g.car.z,w:4,d:5,h:18,obj:{}};
 const base=r.pose(g,dt,opt,[]).fov;
 g.rush=1;
 for(let i=0;i<90;i++)r.pose(g,dt,opt,[wall]);
 assert.ok(r.rise>0&&r.rise<=1.4);
 assert.ok(r.cam.fov-base<1.8);
 assert.ok(Math.abs(r.cam.matrixWorld.elements[1])<1e-6,'phone horizon should stay level');
 g.car.a=Math.PI;
 r.pose(g,dt,opt,[]);
 assert.ok(Math.abs(r.bearing)<=5.2*dt+1e-6);
}
console.log('PASS 24 upgrade levels, equipment, camera recovery and phone stability');
