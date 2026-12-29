import {clamp,distance} from './drive.mjs';
import {clear} from './paths.mjs';

export const edge=(p,b)=>({
 x:clamp(p.x,b.x-b.w/2,b.x+b.w/2),
 z:clamp(p.z,b.z-b.d/2,b.z+b.d/2)
});

// Precompute the closest points between walls. Recheck actual visibility
// after every breach, since a player may have opened a new path since then.
export function neighbours(plots){
 for(const p of plots){
   p.near=[];
   for(const q of plots){
     if(p===q)continue;
     const to=edge(p.body,q.body),from=edge(to,p.body),gap=distance(to,from);
     if(gap>24)continue;
     const dx=(to.x-from.x)/(gap||1),dz=(to.z-from.z)/(gap||1);
     p.near.push({id:q.id,from,to,gap,dx,dz});
   }
 }
}

export function wave(g,m,origin,strong=false,small=false){
 const radius=strong?21:small?10:14;
 const duration=strong?.49:.39;
 m.waves.push({x:origin.x,z:origin.z,start:g.t,duration,radius,strong,small,hit:new Set()});
}

// A failed support transfers its load across one span. Each collapse has
// only one outgoing link. A powered chain can cross a second span, but the
// last link has just enough force to bring down an already cracked wall.
export function transfer(g,m,p,strong,depth=0){
 if(depth>=2||depth===1&&!strong)return;
 let best=null,bestScore=Infinity;
 for(const link of p.near){
   const {id,from,to,gap,dx,dz}=link,q=m.plots[id];
   if(!q.hp||q.pending||gap>(strong?24:16)||!gap)continue;
   if(!clear(from,{x:to.x-dx*.1,z:to.z-dz*.1}))continue;
   const alignment=dx*p.dx+dz*p.dz;
   // Prefer a side wall to leave a clear line for the player's next ram.
   const score=gap*.52+q.hp*3+Math.max(0,alignment)*4+distance(p.from,from)*.08;
   if(score<bestScore){best=link;bestScore=score}
 }
 if(!best)return;
 const start=g.t+.08,end=start+.23+best.gap*.011;
 const link={...best,strong,depth:depth+1,start,end,damage:strong&&!depth?2:1};
 m.plots[best.id].pending=link;
 m.links.push(link);
}

export function advanceWaves(g,m){
 for(let i=m.waves.length-1;i>=0;i--){
   const w=m.waves[i],age=g.t-w.start;
   if(age>w.duration+.28){m.waves.splice(i,1);continue}
   if(age>w.duration)continue; // Only lingering dust remains.
   const radius=w.radius*clamp(age/w.duration);
   for(const b of g.enemies){
     if(!b.active||!b.alive||w.hit.has(b)||distance(b,w)>radius||b.y>3.4||!clear(w,b))continue;
     w.hit.add(b);
     const a=Math.atan2(b.z-w.z,b.x-w.x),x=Math.cos(a),z=Math.sin(a);
     if(b.kind==='tank'&&!w.strong){
       b.stun=Math.max(b.stun||0,1.2);b.activeShot=null;b.timer=1.4;
       b.vx+=11*x;b.vz+=11*z;
     }else{
       g.launch(b,x,z,true,true);m.swept++;
     }
   }
 }
 for(let i=m.links.length-1;i>=0;i--){
   const link=m.links[i],p=m.plots[link.id];
   if(p.hp&&g.t<link.end)continue;
   m.links.splice(i,1);
   p.pending=null;
   if(!p.hp)continue;
   g.event('blast',link.to,{radius:link.strong?8:5});
   m.damage(g,p,link.damage,link.to,false,link);
 }
}
