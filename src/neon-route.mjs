import {distance,wrap} from './drive.mjs';
import {clear} from './paths.mjs';

// Prefer a sweeping avenue to the shortest footpath between the stalls.
// A grid of unobstructed through streets is independent of the trailer's
// motion. Fall back to the ordinary solver for side alleys and tight turns.
const nodes=[];
for(const z of [-106,-56,0,56,106])for(const x of [-132,-76,0,76,132])nodes.push({x,z});
const bearing=(p,q)=>Math.atan2(q.z-p.z,q.x-p.x);
function options(from,path,score){
  let a=from.a,p=from,dist=0;
  for(const q of path){
    const d=distance(p,q);
    if(d<1)continue;
    const next=bearing(p,q);
    const diff=Math.abs(wrap(next-a));
    dist+=d+(diff>.27?(diff-.27)*(p===from?11:6.7):0);
    if(dist>score)return Infinity;
    a=next;p=q;
  }
  return dist;
}
export function route(guide,c,to){
  const start={x:c.x,z:c.z};
  if(clear(c,to,2.46))return [start,to];
  const enter=nodes.filter(n=>clear(c,n,2.48));
  const leave=nodes.filter(n=>clear(n,to,2.93));
  let best=null,score=Infinity;
  for(const a of enter)for(const b of leave){
    for(const turn of [{x:a.x,z:b.z},{x:b.x,z:a.z}]){
      const points=[a,turn,b,to];
      const s=options(c,points,score);
      if(s<score){score=s;best=points}
    }
  }
  if(!best)return guide.route(c,to);
  // Remove collinear turns and duplicate points without cutting corners.
  const out=[start];
  for(let i=0;i<best.length;i++){
    const p=best[i],prev=out[out.length-1];
    if(i<best.length-1&&(distance(prev,p)<1||clear(prev,best[i+1],3.9)))continue;
    if(distance(prev,p)>.06)out.push(p);
  }
  return out;
}
