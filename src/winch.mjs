import {clamp,dt,distance,wrap} from './drive.mjs';
import {clear} from './paths.mjs';

const bearing=(p,b)=>Math.atan2(b.z-p.z,b.x-p.x);
const van=b=>b.job===1||b.job===2;

// The tether uses the same bodies and collision solver as the rest of the
// traffic. A captured wreck remains a weapon even before the player lets go.
export class Winch{
 constructor(){
   this.wait=0;this.cooldown=1.5;this.reach=23;
   this.down=false;this.target=null;this.victim=null;this.held=0;
   this.shot=0;this.aim=null;this.hauling=false;
 }
 get charge(){return clamp(this.held/.75)}

 pick(g,aim){
   const p=g.car,manual=Number.isFinite(aim);
   let best=null,score=Infinity;
   for(const b of g.cars){
     if(b===p||!b.active||b.vacuum||b.kind==='tank'||(!b.alive&&(van(b)||b.scale<.95)))continue;
     const d=distance(p,b);
     if(d>this.reach||d<.1||b.y>p.y+3.5)continue;
     const off=Math.abs(wrap(bearing(p,b)-(manual?aim:p.a)));
     // The mouse picks by bearing; keyboard players can snag a pursuing
     // police car even when the chase camera can't see behind the truck.
     const pinned=g.mission?.target===b&&(g.stage===2||g.stage===3&&g.mission.shot);
     const priority=van(b)?(pinned&&!manual?27:11):b.kind==='cop'?6:0;
     const cost=manual?off*48+d*.32-priority*.15:off*2.15+d-priority;
     const rank=cost+(b.alive?0:manual?8:45);
     if(rank<score&&clear(p,b,.12)){best=b;score=rank}
   }
   return best;
 }
 attach(g,b,turn){
   const p=g.car,a=bearing(p,b);
   this.held=0;this.side=Math.sign(turn||Math.sin(a-p.a))||1;
   this.hauling=van(b);
   if(!this.hauling){
     // Keep the game's single scoring path, then replace the random launch
     // impulse with a controlled yank. A recycled wreck pays nothing.
     if(b.alive)g.launch(b,-Math.cos(a),-Math.sin(a));
     b.vx=p.vx*.5-Math.cos(a)*9;b.vz=p.vz*.5-Math.sin(a)*9;
     b.vy=3.4;b.rot=this.side*4;b.w=this.side*2;
     b.age=0;b.owned=1;b.scale=1;
   }
   g.tow=b;g.event('cable',b,{job:b.job||0});
 }
 pull(g,b,d,turn,upgrade){
   const p=g.car,x=(b.x-p.x)/d,z=(b.z-p.z)/d;
   if(this.hauling){
     // The driver still steers and accelerates on the next NPC tick.
     // Brake and pull towards the truck without awarding collision credit.
     const brake=1-dt*(upgrade?3.3:2.5);
     const pull=clamp((d-6)*(upgrade?3.8:2.8),0,upgrade?45:32)*dt;
     b.vx=b.vx*brake-x*pull;b.vz=b.vz*brake-z*pull;
     return;
   }
   const vx=b.vx-p.vx,vz=b.vz-p.vz,radial=x*vx+z*vz,tangent=x*vz-z*vx;
   // Reel to a safe orbit. Feed steering into the tangent, leaving enough
   // inertia to swing wide on a turn or reverse the sweep with countersteer.
   const reel=clamp((6.8-d)*7,upgrade?-35:-29,15);
   const force=clamp((reel-radial)*12-tangent*tangent/d,-260,170);
   const forward=x*Math.cos(p.a)+z*Math.sin(p.a);
   const side=z*Math.cos(p.a)-x*Math.sin(p.a);
   // Clear the centreline when reeling a car from directly ahead or behind.
   const guide=clamp((.72-Math.abs(side))*3)*this.side*Math.sign(forward);
   const drive=turn||guide*.72;
   const sweep=drive?clamp((drive*(upgrade?31:27)-tangent)*9,-165,165):0;
   const fx=(x*force-z*sweep)*dt,fz=(z*force+x*sweep)*dt;
   b.vx+=fx;b.vz+=fz;
   p.vx-=fx*.035;p.vz-=fz*.035;
   b.owned=1;b.w+=dt*4*(tangent/d-b.w);
 }
 lineUp(g,b,turn,upgrade){
   const p=g.car,manual=Number.isFinite(this.aim);
   const heading=manual?this.aim:p.a+turn*.55;
   this.speed=36+this.charge*9+(upgrade?7:0);
   this.shot=heading;this.victim=null;
   let score=Infinity;
   for(const o of g.cars){
     if(o===p||o===b||!o.active||!o.alive||o.kind==='tank')continue;
     const d=distance(b,o);
     if(d>this.speed*.69)continue;
     const off=Math.abs(wrap(bearing(manual?p:b,o)-heading));
     if(off>(manual?.45:1.24))continue;
     // Lead moving traffic, accounting for air drag during the throw.
     const time=d/(this.speed*.91);
     const hit={x:o.x+o.vx*time,z:o.z+o.vz*time};
     const a=bearing(b,hit),x=Math.cos(a),z=Math.sin(a);
     const dx=p.x-b.x,dz=p.z-b.z,along=x*dx+z*dz;
     if(along>0&&along<d&&Math.abs(dx*z-dz*x)<3.3)continue;
     const rank=off*(manual?40:10)+d-(van(o)?9:o.kind==='cop'?5:0);
     if(rank<score&&clear(b,hit,1)){
       this.victim=o;this.shot=a;score=rank;
     }
   }
   if(!this.victim){
     // Deflect a blind forward throw just past our own bumper.
     const away=bearing(b,p),gap=wrap(heading-away);
     const avoid=Math.asin(Math.min(.98,3.8/distance(p,b)));
     if(Math.abs(gap)<avoid)this.shot=away+(Math.sign(gap)||-this.side)*avoid;
   }
 }
 drop(g,b,fling){
   g.tow=null;this.wait=this.cooldown;this.victim=null;
   const job=b.job||0;
   if(!this.hauling){
     b.age=0;b.owned=2.5;
     if(fling){
       b.vx=Math.cos(this.shot)*this.speed;b.vz=Math.sin(this.shot)*this.speed;
       b.vy=5.45;b.rot=this.side*8;b.w=this.side*5;
     }
   }else if(fling)g.hitVan(b,g.profile.tow>=3&&this.charge===1?2:1,'hook');
   this.held=0;this.aim=null;this.hauling=false;
   g.event('release',b,{job,fling});
 }
 step(g,{hook=false,turn=0,aim}={}){
   const magnet=g.supplies?.magnet>0,upgrade=magnet||g.profile.tow>0;
   this.reach=Math.max(magnet?36:0,[23,30,35,39][g.profile.tow]||23);
   this.cooldown=magnet?.4:([1.5,1.05,.8,.63][g.profile.tow]||1.5)*(g.profile.hero===0?.72:1);
   this.wait=this.wait>dt+1e-8?this.wait-dt:0;
   const pressed=hook&&!this.down;
   this.down=hook;
   this.target=!g.tow&&!this.wait?this.pick(g,aim):null;
   if(pressed&&!this.wait&&!g.tow){
     if(!this.target){g.event('hookMiss',g.car);return}
     this.attach(g,this.target,turn);this.target=null;
   }
   const b=g.tow;
   if(!b)return;
   const d=distance(g.car,b);
   if(!b.active||d>this.reach+5||d<.1||!clear(g.car,b,.05)||
     (this.hauling?(!b.alive||!van(b)):b.alive)){
     this.drop(g,b,false);return;
   }
   if(Number.isFinite(aim))this.aim=aim;
   if(!this.hauling)this.lineUp(g,b,turn,upgrade);
   if(!hook){this.drop(g,b,true);return}
   this.held+=dt;
   this.pull(g,b,d,turn,upgrade);
 }
}
