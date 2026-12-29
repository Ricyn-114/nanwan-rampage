import assert from 'node:assert/strict';
import {Game,defaultProfile} from '../src/game.mjs';
import {dt} from '../src/drive.mjs';
import {startPatrol} from '../src/dispatch.mjs';
import {armBreakup,testBreakup} from '../src/crash.mjs';
import {vehicle} from '../src/motion.mjs';

for(const kind of ['cop','tank','car']){
 for(const boost of [true,false]){
    const g=new Game(),b=kind==='cop'?g.cops[0]:kind==='tank'?g.tank:g.civ[0];
    Object.assign(b,vehicle(kind,-50,-27,Math.PI*.77));
    const d=b.d,r=b.r;
    g.launch(b,.87,.48,boost);assert.ok(!b.alive&&!b.split&&b.breakup);
    const paid=g.payout,hits=g.copsHit;
    for(let i=0;i<58;i++){
       b.age+=dt;testBreakup(g,b);
       if(!i)assert.equal(b.split,false);
    }
    const e=g.events.filter(e=>e.kind==='wreck');
    assert.equal(e.length,1);
    assert.equal(e[0].body,b);assert.equal(e[0].serial,b.split);
    assert.equal(e[0].who,kind);assert.ok(e[0].vy>b.vy);
    assert.ok(b.d<d&&b.r<r);
    assert.equal(g.payout,paid);assert.equal(g.copsHit,hits);
    if(kind==='cop'){
       b.active=false;startPatrol(g,b,{x:10,z:27},0,18);
       assert.ok(b.alive&&!b.split&&!b.breakup);
       assert.equal(b.r,r);assert.equal(b.d,d);
    }
 }
}
for(const holder of ['tow','vacuum']){
 const g=new Game(),b=vehicle('cop',-38,-27,0,0);
 g.launch(b,1,0,true);
 if(holder==='tow')g.tow=b;else b.vacuum=true;
 b.age=.5;testBreakup(g,b,14,0,8);
 assert.equal(b.split,false);
 g.tow=null;b.vacuum=false;testBreakup(g,b);
 assert.equal(b.split,false);
 b.age+=.04;testBreakup(g,b,12);
 assert.ok(b.split&&g.events.at(-1).hard);
}
{
 const b=vehicle('car',0,0,0);
 b.job=1;armBreakup(b,1,0,true,false);
 assert.equal(b.breakup,null);
}
{
 const g=new Game({...defaultProfile(),chapter:3,cleared:3});
 const fleet=g.cops.filter(b=>b.active);
 assert.equal(fleet.length,2,'the runway convoy should already be in the opening shot');
 g.step({gas:1});
 for(const b of fleet)assert.ok(b.active&&b.x< -32);
 const base=new Game();base.hp=50;
 base.t=10;base.lastDamage=0;base.step();
 assert.equal(base.hp,50,'no passive regeneration');
}
console.log('PASS single breakup, continued chassis, release/collision ordering, patrol reuse, runway opening, no idle healing');
