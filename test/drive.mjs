import {distance,clamp,wrap} from '../src/drive.mjs';

export function pilot(plan=0){
 let targetNext=plan>=1,unwind=0,wall=-3;
 return function control(g){
   const c=g.car,m=g.mission,second=g.vans[1],one=g.vans[0];
   const first=!g.hauls,switchTarget=!!(targetNext&&!first&&!m.double&&!m.followSecond);
   if(switchTarget)targetNext=false;
   if(first&&g.t<8.1&&g.profile.runs%4!==2){
     if(plan===2)return {gas:1,boost:g.tick===0,hook:g.t>1.8&&g.t<2.26};
     return {gas:1,boost:g.t>=6.8&&g.t<6.84,hook:g.t>=6.36&&g.t<7.5};
   }
   const bank=m.boat&&!switchTarget;
   const mark=first?one:second;
   let cut=m.route.slice(1),p=cut.find(b=>distance(b,c)>6.4)||cut.at(-1);
   if(bank&&Math.abs(c.z+27)<6&&c.x<-55)p={x:-121,z:-27};
   const d=distance(c,p);
   const err=wrap(Math.atan2(p.z-c.z,p.x-c.x)-c.a);
   let turn=clamp((err-c.w*.088)*2.55,-1,1);
   if(Math.abs(err)<.027)turn=0;
   let gas=1,drift=Math.abs(err)>1.08,boost=false,hook=false,pulse=false;
   if(c.recent>wall&&Math.abs(c.speed)<3.4){unwind=.51;wall=c.recent}
   if(unwind>0){unwind-=1/90;return{turn:-Math.sign(turn),gas:-1,switchTarget}}
   if(g.wait<=0&&Math.abs(err)<.19&&bank&&((d>44&&c.x>-45)||(c.x<-67&&c.x>-91&&Math.abs(c.z+27)<4)))boost=true;
   if(!bank){
     const range=distance(c,mark);
     hook=range<22&&(g.winch.target===mark||g.tow===mark);
     if(range<12&&Math.abs(err)<.68&&g.wait<=0)boost=true;
     if(m.emp&&range<15&&mark.job===2&&mark.armor===4)pulse=true;
   }
   if(m.emp&&(g.captured>.04||bank&&c.x<-75&&Math.abs(c.z+27)<6))pulse=true;
   if(g.captured>.1&&g.wait<=0)boost=true;
   // Follow the same counter shown above the pedals during an electric stall.
   if(g.shock&&g.wait<=0)boost=true;
   else if(g.shock&&m.emp)pulse=true;
   // Counter a marked grid with the roof attachment. Leave time to see
   // the searchlight lock before pressing Q on the second job.
   if(g.accessory==='skyhook'&&g.heli.active&&g.skyhook.phase==='idle'&&!g.tow&&g.heli.mark&&
      (bank||plan===1&&g.heli.mark.phase==='locked'))hook=true;
   return {turn,gas,drift,boost,hook,pulse,switchTarget}
 }
}
