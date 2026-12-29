import assert from 'node:assert/strict';
import {Game,defaultProfile,settle,purchase,repairProfile} from '../src/game.mjs';
import {pilot} from './drive.mjs';
import {dt,distance,wrap} from '../src/drive.mjs';
import {integrate,vehicle} from '../src/motion.mjs';

function actualRun(plan,profile=defaultProfile()){
 const g=new Game(profile),move=pilot(plan),trace=[];
 let score=0;
 while(!g.done&&g.t<65){
   g.step(move(g));
   for(const e of g.clearEvents()){
     if(e.kind==='score')score+=e.amount;
     if(e.kind==='payday'&&e.job===1){
       assert.equal(g.mission.loot,5000);
       assert.equal(g.mission.left,40);
       assert.ok(distance(g.car,g.vans[1])>52);
     }
     if(e.kind==='board'){
       assert.ok(g.car.x<-113&&Math.abs(g.car.z+27)<5.61);
       assert.ok(g.mission.left>0);
       assert.equal(g.done,'');
       assert.equal(settle(profile,g),false);
     }
     trace.push(e.kind);
   }
 }
 assert.equal(g.done,'escaped');
 assert.equal(g.mission.loot,plan?17000:5000);
 assert.equal(g.hauls,plan?2:1);
 if(plan)assert.equal(g.peak,6);
 assert.equal(g.salvage,score);
 assert.equal(g.payout,g.mission.loot+score+g.prize);
 assert.ok(trace.includes('barricade')&&trace.includes('board'));
 assert.equal(trace.at(-1),'finish');
 if(plan===2&&profile.runs===0)assert.ok(trace.includes('release'));
 const bank=profile.bank;
 assert.equal(settle(profile,g),true);
 assert.equal(profile.bank,bank+g.payout);
 assert.equal(settle(profile,g),false);
 const reloaded=repairProfile(JSON.parse(JSON.stringify(profile)));
 for(const field of ['fastest','longest','bank','bestDouble','wins','doubles'])assert.equal(reloaded[field],profile[field]);
 console.log('Escape',plan,'in',g.mission.boardedAt.toFixed(1),'s,',g.hauls,'haul(s), payout',g.payout,'HP',Math.ceil(g.hp));
 return g;
}

for(const plan of [0,1,2])actualRun(plan);
{
 const p=defaultProfile();
 actualRun(0,p);
 assert.equal(p.wins,1);assert.ok(p.firstJump);
 assert.equal(purchase(p,'ram'),true);
 assert.equal(purchase(p,'ram'),false);
 assert.equal(purchase(p,'nonsense'),false);
 const g=actualRun(1,p);
 assert.equal(g.prize,0);
 assert.equal(p.wins,2);assert.equal(p.doubles,1);
 assert.equal(purchase(p,'tow'),true);
 assert.equal(p.tow,1);
 assert.ok(p.bank<18500);p.bank=18500;
 assert.equal(purchase(p,'tow'),true);
 assert.equal(p.tow,2);
 assert.equal(repairProfile({engine:88,armor:-1,paint:5,bank:7.1}).paint,0);
}
{
 const p=defaultProfile(),g=new Game(p);
 g.finish('escaped');assert.equal(g.done,'');
 g.step({switchTarget:true});
 assert.equal(g.mission.state,'hunt');
 assert.equal(g.mission.left,40);
 assert.equal(g.hitVan(g.vans[0],2,'boost'),true);
 g.step({switchTarget:true});assert.ok(g.mission.followSecond);
 g.step({switchTarget:true});assert.ok(g.mission.boat);
 assert.equal(settle(p,g),false);
 const start=g.mission.firstAt;
 while(!g.done&&g.t-start<41){g.tick++;g.t=g.tick*dt;g.mission.tick(g)}
 assert.equal(g.done,'missed');assert.equal(g.payout,0);
 assert.ok(Math.abs(g.t-start-40)<.02);assert.equal(g.mission.left,0);
 assert.equal(settle(p,g),true);assert.equal(p.wins,0);assert.equal(p.bank,0);
}
for(const reason of ['caught','wrecked','quit']){
 const p=defaultProfile(),g=new Game(p);
 g.hitVan(g.vans[0],2,'boost');g.hitVan(g.vans[1],4,'chain');
 g.addMoney(g.car,100000,0,'test');
 g.finish(reason);
 assert.equal(g.mission.loot,17000);
 assert.equal(g.payout,reason==='quit'?0:1100);
 settle(p,g);assert.equal(p.wins,0);
 assert.equal(p.runs,reason==='quit'?0:1);
 assert.equal(p.bank,g.payout);
}
{
 const g=new Game(),c=g.car,station=g.mission.stations[0];
 g.hp=41;g.mission.surge(g);assert.equal(g.mission.emp,0);
 Object.assign(c,{x:station.x,z:station.z});
 g.mission.tick(g);
 assert.equal(g.hp,66);assert.equal(g.mission.emp,1);assert.ok(station.spent);
 g.mission.surge(g);g.mission.tick(g);assert.equal(g.mission.emp,0);
 assert.equal(g.hp,66);
}
for(const [z,escape,possible] of [[-27,false,false],[-17,true,false],[-36,true,false],[-27,true,true]]){
 const v=vehicle('hero',-95,z,Math.PI);v.vx=-22;
 for(let k=0;k<100;k++)integrate(v,escape);
 assert.equal(v.x<-113,possible);
}
{
 const g=new Game(),a=g.car.a;
 for(let i=0;i<80;i++)g.step({flip:i===0||i===60});
 assert.ok(Math.abs(wrap(g.car.a-a))>3.07);
 assert.ok(g.turnReady>g.t);
}
console.log('PASS release accounting, saves, missed ferry, quit, repair, boarding limits, U-turn');
