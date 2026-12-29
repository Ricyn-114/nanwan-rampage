import assert from 'node:assert/strict';
import {Game,defaultProfile} from '../src/game.mjs';
import {air} from '../src/ai.mjs';
import {trySkyhook} from '../src/skyhook.mjs';
import {grabWindow,canPullDown,startClaw,updateClaw} from '../src/magnet.mjs';
import {dt} from '../src/drive.mjs';

function stage(level,kit=0){
 const g=new Game({...defaultProfile(),special:kit,chassis:15});
 Object.assign(g.car,{x:-32,z:-27,a:0});
 Object.assign(g.heli,{active:true,x:-21,z:-24,y:6.5,a:Math.PI,clawNext:true,timer:0});
 Object.assign(g,{t:8,heat:level===6?104:68,stars:level,spawnAfter:999,tankAfter:999});
 return g;
}
function to(g,phase){
 for(let i=0;i<300;i++){
    g.t+=dt;
    if(!g.heli.mark)air(g);
    else if(g.heli.mark.phase===phase)return g.heli.mark;
    else updateClaw(g,g.heli.mark);
 }
 assert.fail('missing phase '+phase);
}
for(const level of [4,5,6]){
 const g=stage(level);
 assert.equal(startClaw(g),true);assert.ok(!canPullDown(g)&&!grabWindow(g));
 assert.equal(trySkyhook(g),false);
 to(g,'cast');assert.ok(grabWindow(g));
 assert.ok(trySkyhook(g));assert.equal(g.heli.mark,null);assert.equal(g.skyhook.phase,'cast');
 for(let n=0;n<95;n++)g.step();
 assert.equal(g.skyDowns,1);
 assert.equal(g.events.filter(e=>e.kind==='wreck'&&e.who==='heli').length,1);
 assert.equal(g.events.filter(e=>e.kind==='counterHook').length,1);

 const miss=stage(level);
 const m=to(miss,'drag');
 miss.car.vx=21;
 for(let i=0;i<185&&miss.heli.mark;i++){miss.t+=dt;updateClaw(miss,m)}
 assert.equal(miss.hp,miss.maxHp-[0,0,0,0,13,16,19][level]);
 assert.ok(miss.car.vx<2&&!miss.heli.mark&&!grabWindow(miss));
 assert.equal(miss.events.filter(e=>e.kind==='clawGrip').length,1);
}
for(const reason of ['rush','pulse','jammer','shield','jump','cover']){
 const g=stage(5);
 const mark=to(g,'cast');
 if(reason==='jammer')g.spareJammer=1;
 if(reason==='cover')g.heli.x=65;
 if(reason==='rush')g.rush=.76;
 if(reason==='pulse')g.mission.surge(g);
 if(reason==='jump')g.car.y=1.5;
 if(reason==='shield')g.supplies.grant(g,'shield');
 for(let n=0;n<90&&g.heli.mark;n++)updateClaw(g,mark);
 assert.equal(g.heli.mark,null);
 assert.equal(g.hp,g.maxHp);assert.equal(g.spareJammer,0);
 if(reason!=='pulse')assert.ok(g.events.some(e=>e.kind==='clawEnd'&&e.reason===reason));
}
{
 const g=stage(3);
 air(g);assert.ok(g.heli.mark&&!g.heli.mark.claw);
 const p=stage(4);p.heli.clawNext=false;
 for(let i=0;i<890;i++){p.t+=dt;air(p)}
 const order=p.events.map(e=>e.kind).filter(k=>['clawAim','spotlight'].includes(k));
 assert.deepEqual(order.slice(0,2),['spotlight','clawAim']);
 const hooked=stage(3,1);assert.ok(canPullDown(hooked)&&trySkyhook(hooked));
}
console.log('Grid / magnet rotation, six escapes, drag strength, stock Q counter, locked hook and one aircraft breakup passed');
