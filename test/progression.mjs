import assert from 'node:assert/strict';
import {Game,defaultProfile,repairProfile,settle,coatings} from '../src/game.mjs';
import {firstOpen,canRun,marks,stamped,recommended,hasQuake,chapterBits} from '../src/progression.mjs';

for(let mask=0;mask<=chapterBits;mask++){
 const p={...defaultProfile(),cleared:mask};
 let open=1;
 while(open<6&&(mask&1<<(open-1)))open++;
 assert.equal(firstOpen(p),open);
 for(let stage=0;stage<=7;stage++){
   const allowed=stage>0&&stage<=open;
   assert.equal(canRun(p,stage),allowed);
   assert.equal(canRun(p,stage,true,false),allowed);
   assert.equal(canRun(p,stage,false,true),allowed&&(mask&31)===31);
   assert.equal(canRun(p,stage,true,true),false);
 }
 if(mask!==63)assert.equal(recommended(p),open);
 assert.equal(coatings[8].locked(p),(mask&31)!==31);
 assert.equal(coatings[9].locked(p),mask!==63);
 const checked=repairProfile({...p,chapter:6,bank:44922});
 assert.equal(checked.chapter,open);
 assert.equal(checked.bank,44922);
}
{
 const p=repairProfile({wins:1,chapter:5,runs:3,best:1881,bank:7541,paint:1});
 assert.equal(p.cleared,1);assert.equal(p.chapter,2);
 assert.equal(p.visits1,3);assert.equal(p.bank,7541);assert.equal(p.paint,1);
 const gap=repairProfile({cleared:18,bank:77,paint:9,fleet:7,hero:2,chapter:6});
 assert.equal(gap.cleared,18);assert.equal(gap.bank,77);assert.equal(gap.paint,0);assert.equal(gap.hero,2);
 assert.equal(gap.chapter,1);assert.equal(firstOpen(gap),1);
}
function success(p,g){
 Object.assign(g.mission,{sail:5,state:'sail',boardedAt:43});
 g.finish('escaped');
 assert.ok(settle(p,g));assert.ok(!settle(p,g));
}
{
 const p=defaultProfile();
 for(const state of ['missed','wrecked','caught','quit']){
    const g=new Game(p);
    g.finish(state);settle(p,g);
    assert.equal(firstOpen(p),1);assert.equal(p.cleared,0);
 }
 for(let stage=1;stage<=6;stage++){
    assert.equal(recommended(p),stage);
    p.chapter=stage;
    const g=new Game(p);
    if(stage===6)g.mission.loot=60000;
    success(p,g);
    assert.equal(marks(p),(1<<stage)-1);
    if(stage===6){
       assert.deepEqual(g.unlocked,['金街夜行']);assert.ok(stamped(p,6));
       assert.equal(repairProfile({...p,paint:9}).paint,9);
    }
    assert.equal(recommended(p),Math.min(6,stage+1));
 }
}
{
 const p=defaultProfile();p.demolition=true;
 for(let stage=1;stage<=3;stage++){
    assert.equal(firstOpen(p,true),stage);p.chapter=stage;
    const g=new Game(p);g.mission.count=g.mission.quota;success(p,g);
    assert.equal(firstOpen(p,false),1);assert.equal(p.cleared,0);
    assert.equal(hasQuake(p),stage===3);assert.equal(g.quakeWon,stage===3);
 }
 const campaign=repairProfile({...p,demolition:false});
 assert.equal(campaign.chapter,1);assert.equal(recommended(campaign,true),4);
 assert.equal(new Game(campaign).quake,true);
}
console.log('PASS all 64 completion masks, five-stage legacy migration, six distinct clears, failed attempts, paint, demolition perks');
