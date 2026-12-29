import {T,Model,PI,tau} from './kit.mjs';
import {clamp,randomStream,spot} from './drive.mjs';
import {Fracture,fallTime} from './fracture.mjs';
import {BurstView} from './demolition-burst-view.mjs';
import {WreckingBall} from './ball-view.mjs';

const steel=0x232c2f,amber=0xffbf2b,green=0x66ffb2;
function zone(){
 const m=new Model();
 for(let i=0;i<18;i++)m.at(0,0,0,i*tau/18,()=>{
   m.glow(0,.105,5.92,1.85,.045,.33,green);
   if(i%3)return;
   m.cylinder(0,.33,5.9,.26,.64,steel,7);
   m.glow(0,.81,5.9,.33,.52,.33,green);
   m.film(0,2,5.9,.42,3.3,green,.23);
 });
 for(let i=-1;i<=1;i++){
   m.glow(0,.098,i*1.72,2.54,.034,.34,green);
   m.glow(i*1.02,.098,0,.26,.034,3.75,green);
 }
 return m.pack(false,false);
}
function marker(){
 const m=new Model();
 for(let i=-3;i<=3;i++){
   m.box(i*.85,.09,0,.83,.08,.83,steel);
   m.glow(i*.85,.15,0,.36,.02,.83,amber,[0,-.36,0]);
 }
 for(const x of [-2.75,2.75]){
   m.box(x,1.06,0,.21,2,.22,steel);
   m.glow(x,1.19,0,.225,1.67,.23,amber);
   m.glow(x,2.1,0,.38,.24,.37,0xff7038);
 }
 for(let i=0;i<2;i++)for(const s of [-1,1]){
   m.glow(s*.55,.076,.91+i*.91,1.36,.044,.29,amber,-s*.53);
 }
 // The opening between these uprights is the 5.8 m impact window.
 for(const s of [-1,1]){
   m.box(s*2,1.4,0,1.36,1.76,.18,steel);
   for(const dir of [-1,1])m.glow(s*1.94,1.4+dir*.31,.12,.89,.27,.08,amber,[0,0,s*dir*.76]);
 }
 return m.pack(false,false);
}
function fractureMark(){
 const m=new Model(),r=randomStream(2751);
 for(let i=0;i<8;i++){
   const a=tau*i/8;
   let x=0,y=1.46;
   for(let j=0;j<5;j++){
     const u=x+Math.cos(a)*.57+r()*.58-.29,h=y+Math.sin(a)*.68+r()*.57-.2;
     if(h<.1)break;
     m.pipe([x,y,.16],[u,h,.16],.14-.017*j,0x251714,4);
     if(j<2)m.pipe([x,y,.245],[u,h,.245],.047,0xf7863c,4);
     x=u;y=h;
   }
 }
 const o=m.pack(false,false);
 m.box(0,3.24,.22,2.86,.52,.19,steel);
 const bar=m.pack(false,false);o.add(bar);
 for(let i=0;i<3;i++){
   m.glow(0,3.24,.35,.77,.24,.07,amber);
   bar.add(m.pack(false,false));
 }
 return o;
}
function chips(group){
 const pool=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),96);
 pool.frustumCulled=false;
 pool.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const piece=new T.Object3D(),r=randomStream(61);
 const seeds=Array.from({length:18},()=>({
   along:r()*6-3,out:1.7+r()*4,up:r()*5.3,spin:r()*14-7,size:.15+r()*.31
 }));
 for(let i=0;i<96;i++)pool.setColorAt(i,new T.Color([0x704a39,0xb07144,0xc3a57b,0x534740][i%4]));
 pool.count=0;group.add(pool);
 return {pool,scatter(p,t,low){
   const {nx,nz,point}=p;
   for(let i=0;i<(low?8:seeds.length)&&pool.count<96;i++){
     const q=seeds[i],d=t*q.out+.31,k=q.along*(.2+t),s=q.size*clamp((.85-t)*4);
     piece.position.set(point.x+nx*d+nz*k,Math.max(s*.51,1.39+t*(q.up-11*t)),point.z+nz*d-nx*k);
     piece.rotation.set(t*q.spin,k,q.spin*.5*t);
     piece.scale.set(s,s*.54,s*.76);
     piece.updateMatrix();pool.setMatrixAt(pool.count++,piece.matrix);
   }
 }};
}
function rubble(b,id){
 const m=new Model(),r=randomStream(71815+id);
 m.box(0,.002,0,b.w,.05,b.d,0x69675b);
 const rows=Math.max(2,Math.ceil(b.d/5)),cols=Math.max(2,Math.ceil(b.w/5));
 const w=b.w/cols,d=b.d/rows;
 for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
   const x=w*(i+.5)-b.w/2,z=d*(j+.5)-b.d/2;
   m.box(x,.028+r()*.016,z,w-.09,.044,d-.09,r()<.6?0x857b69:0x958775);
   if((i===0||j===0||i===cols-1||j===rows-1)&&r()>.32){
     m.rock(x,.08,z,1.63,.31+r()*.21,1.35,0x6e5544,r(),1);
     m.box(x,.18,z,2+r(),.25,.83,0xa9957f,[.13,r()*PI,.21]);
   }
 }
 for(let k=0;k<43;k++){
   const x=b.w*(r()-.5),z=b.d*(r()-.5);
   m.box(x,.072+r()*.039,z,.4+r()*2,.087,.36+r()*1.36,r()>.5?0x70706b:0x434847,[0,r()*PI,0]);
   if(k<19)m.rock(x,.051,z,.13+r()*.72,.13+r()*.14,.14+r()*.42,k%3?0x9c9581:0x7d5337,r()*PI,1);
 }
 const obj=m.pack(false,true);obj.position.set(b.x,0,b.z);return obj;
}

export class Rubble{
 constructor(group,blocks){
   this.blocks=blocks;this.group=group;
   this.chips=chips(group);
   this.burst=new BurstView(group);
   const contact=fractureMark();
   this.patches=blocks.map((b,i)=>{
     const patch=rubble(b,i);patch.visible=false;group.add(patch);
     const pos=b.obj.position.clone(),rot=b.obj.rotation.clone();
     const crack=contact.clone(),bar=crack.children.at(-1);
     group.add(crack);crack.visible=false;
     return {patch,pos,rot,crack,bar};
   });
   this.mark=marker();this.zone=zone();group.add(this.mark,this.zone);
   this.restore();
 }
 restore(){
   this.blocks.forEach(({obj},i)=>{
     const {patch,pos,rot,crack}=this.patches[i];
     this.patches[i].fall?.dispose();this.patches[i].fall=null;
     patch.visible=crack.visible=false;obj.visible=true;
     obj.position.copy(pos);obj.rotation.copy(rot);obj.scale.setScalar(1);
   });
   this.burst.restore();
   this.chips.pool.count=0;this.mark.visible=this.zone.visible=false;
 }
 draw(g,state,cam){
   const m=g.mission;
   this.burst.draw(g,state);
   this.chips.pool.count=0;
   // Prioritize the nearest new impact. Off-screen aftershocks still
   // show dust and permanent rubble without splitting every distant roof.
   const active=[];
   for(const p of m.plots){
     const {patch,pos,crack,bar}=this.patches[p.id],{obj}=this.blocks[p.id];
     patch.visible=!p.hp;
     crack.visible=!!p.hp&&p.hp<p.max&&obj.visible&&!!p.point;
     if(p.hp){
       obj.position.copy(pos);
       if(!crack.visible)continue;
       const t=g.t-p.hit,{nx,nz,point}=p;
       crack.position.set(point.x+nx*.52,0,point.z+nz*.52);
       crack.rotation.y=Math.atan2(nx,nz);
       bar.visible=t<2.7;
       bar.children.forEach((cell,i)=>{
         cell.visible=i<p.hp;cell.position.x=(i-(p.hp-1)*.5)*.87;
       });
       if(!state.steady&&t<.85){
         const shake=clamp(1-t*4.6)*Math.sin(t*46)*.31;
         obj.position.x-=nx*shake;obj.position.z-=nz*shake;
         this.chips.scatter(p,t,state.low);
       }
       continue;
     }
     obj.visible=false;obj.position.copy(pos);
     const t=g.t-p.at,entry=this.patches[p.id];
     const range=Math.hypot(g.car.x-pos.x,g.car.z-pos.z);
     if(t>=fallTime||state.steady||range>(state.low?32:50)){
       entry.fall?.dispose();entry.fall=null;
     }else active.push({p,t,entry,priority:range+t*10});
   }
   active.sort((a,b)=>a.priority-b.priority);
   for(let i=0;i<active.length;i++){
     const {p,t,entry}=active[i];
     if(i>=(state.low?2:4)){
       entry.fall?.dispose();entry.fall=null;continue;
     }
     entry.fall??=new Fracture(this.group,this.blocks[p.id],p,state.low);
     entry.fall.draw(t,g.car,cam);
   }
   if(this.chips.pool.count)this.chips.pool.instanceMatrix.needsUpdate=true;
   const target=m.hot;
   this.mark.visible=!!target&&!m.boat&&!g.showcase;
   this.zone.visible=m.boat;
   if(this.mark.visible){
     const axis=target.axis==='x',dir=target.s;
     this.mark.position.set(target.x-(axis?2.44*dir:0),0,target.z-(axis?0:2.44*dir));
     this.mark.rotation.y=axis?dir*PI/2:dir===1?0:PI;
   }
   if(this.zone.visible)this.zone.position.set(m.exit.x,0,m.exit.z);
 }
}

export class DeployedTools{
 constructor(parent){
   this.ball=new WreckingBall(parent);
   const m=new Model();
   m.cylinder(0,.19,0,.79,.34,steel,10);
   m.cylinder(0,.38,0,.68,.11,0xdd4723,10);
   for(let i=-1;i<=1;i++)m.glow(i*.31,.46,0,.18,.1,.58,amber);
   const pack=this.mine=m.pack(false,true);
   const line=new T.Mesh(new T.RingGeometry(12.42,12.57,60),new T.MeshBasicMaterial({color:0xff9c48,transparent:true,opacity:.42,depthWrite:false}));
   line.rotation.x=-PI/2;line.position.y=.15;
   pack.add(line);parent.add(pack);
   this.strings=Array.from({length:3},()=>{
     const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(12*3),3);
     geo.setAttribute('position',pos);
     const thread=new T.Line(geo,new T.LineBasicMaterial({color:0x69faff,transparent:true,opacity:.89}));
     thread.frustumCulled=false;
     parent.add(thread);return thread;
   });
 }
 draw(g){
   this.ball.draw(g);
   const {anchor,cargo}=g.power,c=g.car;
   this.mine.visible=!!anchor&&!g.done;
   if(anchor)this.mine.position.set(anchor.x,0,anchor.z);
   this.strings.forEach((line,i)=>{
     const o=cargo[i];line.visible=!!o&&!g.done;
     if(!o)return;
     const start=spot(c,-2.74,i===1?-1.23:1.23);
     const pos=line.geometry.attributes.position;
     for(let n=0;n<12;n++){
       const f=n/11,j=.21*Math.sin(f*PI);
       pos.setXYZ(n,start.x+(o.x-start.x)*f+j*Math.cos(f*16+g.t*6),
         c.y+1.42+(o.y-c.y-.55)*f+j*Math.sin(f*17+g.t*15),start.z+(o.z-start.z)*f);
     }
     pos.needsUpdate=true;
   });
 }
}
