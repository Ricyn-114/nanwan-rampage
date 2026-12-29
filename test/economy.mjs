import assert from 'node:assert/strict';
import {Game,defaultProfile,repairProfile,purchase,settle,upgrades} from '../src/game.mjs';
import {distance,wrap,clamp} from '../src/drive.mjs';
import {DEPARTURE_TIME} from '../src/mission.mjs';
import {DROP_RADIUS} from '../src/twins.mjs';
import {pilot} from './drive.mjs';
import {projectedLoot,jobs} from '../src/economy.mjs';
import {action} from '../src/chapters.mjs';

// All upgrades are monotone, so the n cheapest ranks are also a legal
// purchase order. Verify this using the actual garage, down to the last ¥.
const ranks=upgrades.flatMap(u=>u.cost.map((price,i)=>({key:u.key,i,price})))
  .sort((a,b)=>a.price-b.price);
function buy(bank){
 const p=defaultProfile();p.bank=bank;
 let count=0;
 for(const {key,i,price} of ranks){
   if(p.bank<price){assert(!purchase(p,key));break}
   assert.equal(p[key],i);
   const before=p.bank;assert(purchase(p,key));assert.equal(before-p.bank,price);
   count++;
 }
 return count;
}
for(const [n,price] of [[4,15200],[5,25000],[6,41000]]){
 assert.equal(buy(price-1),n-1);assert.equal(buy(price),n);
}
const total=ranks.reduce((s,o)=>s+o.price,0);
assert.equal(buy(total),24);

function checkReceipt(p,g){
 const before=p.bank,pay=g.payout;
 if(g.done==='escaped')assert.equal(pay,g.principal+g.salvage+g.prize);
 assert.equal(g.events.find(e=>e.kind==='finish').amount,pay);
 assert(settle(p,g));assert(!settle(p,g));
 assert.equal(p.bank,before+pay);assert.equal(g.payout,pay);
 assert.equal(repairProfile(JSON.parse(JSON.stringify(p))).bank,p.bank);
 return pay;
}

// A stock car follows the port route with the same actions as the stage
// test. No manual grants, direct hits or position changes in these runs.
function trainDriver(extra){
 let reverse=0,lastWall=-1;
 return g=>{
   const c=g.car,m=g.mission,p=m.route.find(q=>distance(c,q)>5.8)||m.target;
   const off=wrap(Math.atan2(p.z-c.z,p.x-c.x)-c.a);
   const turn=clamp((off-c.w*.085)*2.4,-1,1);
   const boost=!g.wait&&Math.abs(off)<.5&&(m.state==='hunt'?distance(c,m.real)<15:
     m.phase==='gates'&&distance(c,m.target)<16||
     m.phase==='train'&&Math.abs(c.z)<16&&m.train.some(b=>b.gold&&Math.abs(b.x-c.x)<9)||g.captured>.06);
   if(c.recent>lastWall&&Math.abs(c.speed)<3){reverse=40;lastWall=c.recent}
   const switchTarget=extra&&m.boat;
   if(switchTarget)extra=false;
   if(m.boat&&distance(c,m.target)<DROP_RADIUS-.35)return {};
   if(reverse>0){reverse--;return {gas:-1,turn:-Math.sign(turn)}}
   return {gas:Math.abs(off)>.65?.24:.69,turn,boost,drift:Math.abs(off)>1.25,switchTarget};
 };
}
for(const [plan,raid] of [[0,false],[1,false],[0,true],[1,true]]){
 const p=defaultProfile(),payments=[];
 for(const [stage,driver] of [[1,pilot(plan)],[2,trainDriver(raid)]]){
   const g=new Game(p,43856,stage);
   while(!g.done&&g.t<140)g.step(driver(g));
   assert.equal(g.done,'escaped');assert(!g.repeat);
   assert.equal(g.mission.loot,stage===1?(plan?17000:5000):(raid?16000:10500));
   const sum=g.events.filter(e=>e.kind==='score').reduce((n,e)=>n+e.amount,0);
   assert.equal(sum,g.salvage);
   payments.push(checkReceipt(p,g));
 }
 const count=buy(p.bank);
 assert(buy(payments[0])>=1);
 assert.equal(p.cleared,3);
 assert(count>=4&&count<=5);
 console.log('实跑',plan?'双车':'单车',raid?'两厢':'单厢',payments.join(' + '),'=',p.bank,count+' 点');
}

// Controlled closing frames test exact bounds and save transitions. The
// pay calculation and settle() are the normal game functions in all cases.
function win(p,stage,loot,extras={},cap=0){
 const g=new Game(p,4321,stage),m=g.mission;
 Object.assign(m,{loot,state:'sail',sail:DEPARTURE_TIME,boardedAt:44},extras);
 if(cap){
   g.bestJump=19;
   for(let i=0;i<20;i++)g.addMoney(g.car,80000,1,'连击');
   assert.equal(g.salvage,cap);
   assert.equal(g.events.filter(e=>e.title?.includes('奖金已满')).length,1);
   assert.equal(g.streak,20);assert(g.heat>0);
   assert(!g.events.some(e=>e.kind==='score'&&!e.amount));
   assert.equal(g.events.reduce((s,e)=>s+(e.kind==='score'?e.amount:0),0),cap);
 }
 g.finish('escaped');checkReceipt(p,g);
 return g;
}
{
 const p=defaultProfile();
 win(p,1,5000);win(p,2,10500);
 assert.equal(p.bank,15500);assert.equal(buy(p.bank),4);
}
{
 const p=defaultProfile();
 win(p,1,17000,{double:true},3000);win(p,2,16000,{bullion:true},3000);
 assert.equal(p.bank,40200);assert.equal(buy(p.bank),5);
 win(p,3,24000,{loaded:3},5000);
 assert.equal(p.bank,69200);assert.equal(buy(p.bank),7);
 console.log('封顶验算 2 关 40200 = 5 点，3 关',p.bank,'= 7 点，24 点共',total);
 for(const [stage,cap] of [[4,6000],[5,8000],[6,10000]])win(p,stage,1,{},cap);
}
{
 const p=defaultProfile();
 assert.equal(win(p,1,5000).principal,5000);
 assert.equal(win(p,1,5000).principal,2000);
 assert.equal(win(p,1,17000,{double:true}).principal,17000);
 const replay=win(p,1,17000,{double:true},3000);
 assert(replay.repeat);assert.equal(replay.principal,6800);
 assert.equal(replay.payout,6800+3000+1200);
 assert.equal(win(p,1,17000,{double:true},3000).payout,9800);
 p.manhunt=true;p.cleared=31;
 assert.equal(win(p,1,17000,{double:true}).principal,17000);
 assert.equal(win(p,1,17000,{double:true}).principal,6800);
}
{
 const p={...defaultProfile(),demolition:true};
 for(const [level,count,repeat] of [[0,6,false],[0,7,true],[1,11,false],[1,13,true],[2,16,false],[3,25,false],[3,25,true]]){
   const g=win(p,1,3000,{level,count});
   assert.equal(g.repeat,repeat);assert.equal(g.principal,repeat?1200:3000);
   assert.equal(p.cleared,0);assert.equal(p.smashed1,count);
 }
}
{
 const old={bank:7654321,total:8600000,wins:4,engine:2,tires:3,armor:3,
   ram:1,tow:2,cooler:1,shockwave:1,screen:3,chassis:15,kit:15,owned:15,fleet:7};
 const p=repairProfile(old);
 for(const [k,v] of Object.entries(old))assert.equal(p[k],v);
 const g=new Game(p);
 g.addMoney(g.car,100000,1);g.finish('quit');
 assert.equal(checkReceipt(p,g),0);assert.equal(p.bank,old.bank);
 const lost=new Game(p);
 lost.mission.loot=17000;lost.addMoney(lost.car,100000,1);lost.finish('caught');
 assert.equal(checkReceipt(p,lost),1100);
}
// Net offers include any restored first-medal discount. Never advertise
// the gross price if the actual repeat receipt would be lower.
for(const stage of [1,2,3,6]){
 for(const [cleared,medals,manhunt,hunted] of [[0,0,false,0],[63,0,false,0],[63,63,false,0],[63,63,true,0],[63,63,true,63]]){
   const p={...defaultProfile(),cleared,medals,manhunt,hunted};
   const g=new Game(p,43856,stage),m=g.mission;
   const [cash,bonus]=jobs[stage];
   const normal=win({...p},stage,cash).payout;
   const optional=win({...p},stage,cash+bonus,{double:true,bullion:true,loaded:3}).payout;
   assert.equal(m.offer.normal,normal);
   assert.equal(m.offer.delta,optional-normal);
   assert.equal(projectedLoot(g),normal);
   if(stage===1){
     g.hitVan(g.vans[0],2,'boost');
     assert(action(m).includes((optional-normal).toLocaleString('en-US')));
   }
   if(stage===6){
     m.open(g);m.loaded=2;m.loot=36000;m.target=m.tables[2];m.recalc(g);
     assert(action(m).includes((optional-normal).toLocaleString('en-US')));
     m.toggle(g);assert.equal(projectedLoot(g),optional);
     m.toggle(g);assert.equal(projectedLoot(g),normal);
   }
 }
}
{
 const g=new Game({...defaultProfile(),cleared:7},43856,3),m=g.mission;
 m.award(g,5000,'test');assert.equal(m.bonusPay,2000);
 assert.equal(m.offer.normal,10400);assert.equal(m.offer.optional,29000);
 assert.equal(m.offer.delta,18600);
}
console.log('PASS real drives, repeat and first-medal quotes, loss, old balances and purchases');
