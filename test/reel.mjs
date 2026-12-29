// Short, reproducible driving takes. Only initial positions and state are
// staged. Subsequent contact, AI, steering, loot and effects run in Game.
export const shots=[
 ['home',42],['ram',93],['claw',123],['rush',100],['gold',97],['exit',97]
];
export function carFor(name){
 const late=name==='gold'||name==='exit';
 return {guideSeen:true,muted:true,seed:43856,chapter:late?6:1,hero:0,armor:late?1:0,
   ram:late?2:1,special:2,chassis:3,engine:1,cleared:late?63:0,medals:late?63:0,paint:late?9:0,
   demolition:name==='rush',manhunt:false,runs:4};
}
export function stage(g,name){
 const c=g.car,m=g.mission;
 g.t=7;g.tick=630;g.lastAct=g.t;g.traffic=[];g.onRoad=true;
 g.spawnAfter=g.tankAfter=Infinity;
 for(const b of g.cars)if(b!==c&&!b.job)b.active=false;
 function place(x,z,a,speed){
   Object.assign(c,{x,y:0,z,a,vx:Math.cos(a)*speed,vy:0,vz:Math.sin(a)*speed,w:0,speed});
 }
 if(name==='ram'){
   place(-60,-27,0,15);
   g.heat=35;g.stars=2;
   Object.assign(g.cops[0],{active:true,x:-43,z:-26.3,a:2.58,vx:-1.7,stun:2.2,alive:true});
   Object.assign(g.cops[1],{active:true,x:-27,z:-23.8,a:2.92,vx:-4.6,stun:1.2,alive:true});
 }else if(name==='claw'){
   place(-55,-27,0,6);
   g.heat=72;g.stars=4;
   Object.assign(g.heli,{active:true,x:-42,z:-25,y:7,a:Math.PI,timer:0,clawNext:true});
 }else if(name==='rush'){
   place(-36,12,0,12);
   m.charge=4;m.pick(g);
 }else{
   for(const b of g.vans)b.active=false;
   if(name==='exit')place(128,83,0,17);
   else place(-31,-54,Math.PI,14);
   m.open(g);
   m.store.at=1.1;m.firstAt=1.1;
   if(name==='exit'){
     Object.assign(m,{loaded:3,loot:48000,target:m.exit,phase:'garage'});
     Object.assign(m.cart,{x:121.59,z:82.83,a:.09,vx:16,vz:0});
   }else{
     Object.assign(m,{loaded:2,loot:36000,target:m.tables[2]});
     Object.assign(m.cart,{x:-25.12,z:-51.16,a:Math.PI+.48,vx:-13,vz:-1});
   }
   m.tables.slice(0,m.loaded).forEach(p=>p.at=1.5);
   g.heat=66;g.stars=4;
 }
 m.recalc(g);g.clearEvents();
}
export function pace(g,name){
 const t=g.t-7;
 if(name==='ram'&&t>.61&&t<1.24)return .36;
 if(name==='claw'&&t>1.94&&t<2.67)return .52;
 if(name==='rush'&&t>.48&&t<1.24)return .32;
 if(name==='gold'&&t>1.2&&t<1.98)return .44;
 return 1;
}
export function action(g,name){
 const t=g.t-7;
 if(name==='ram')return {gas:.93,boost:t>=.38&&t<.43};
 if(name==='claw')return {gas:.46,hook:t>1.33&&t<1.5};
 if(name==='rush')return {gas:1,boost:t>.24&&t<.3};
 if(name==='gold')return {gas:.93,turn:t>1.25&&t<1.72?-.7:0};
 return {gas:1};
}
