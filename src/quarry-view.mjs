import {Model,T,PI,tau,shadow,sign} from './kit.mjs';
import {clamp,mix,ease,randomStream} from './drive.mjs';
import {landscape} from './quarry-land.mjs';
import {pillarSites} from './quarry-layout.mjs';

const steel='#394049',rubber='#22232c',amber='#f49e21',rust='#c4542e',ivory='#ffe5ae';
const gold='#ffe040',green='#76ffaf',red='#ff4c29',blue='#61d9ff',sides=[-1,1];

function circle(r,tone,n=18,thick=.28){
 const m=new Model();
 for(let j=0;j<n;j++)m.at(0,0,0,j*tau/n,()=>{
   m.glow(0,.11,r,5.51*r/n,.045,thick,tone);
   if(j%3===0)m.film(0,.7,r,3*r/n,1.2,tone,.25);
 });
 return m.pack(false,false);
}
function wheel(){
 const m=new Model(),axis=[PI/2,0,0];
 m.cylinder(0,0,0,1.57,1.34,rubber,16,axis);
 for(let j=0;j<16;j++)m.at(0,0,0,[0,0,j*tau/16],()=>m.box(0,1.56,0,.43,.12,1.37,'#363434'));
 m.cylinder(0,0,0,1.05,1.39,steel,16,axis);
 m.cylinder(0,0,0,.83,1.46,amber,12,axis);
 m.cylinder(0,0,0,.51,1.52,steel,10,axis);
 for(let i=0;i<8;i++)m.cylinder(.62*Math.cos(i*PI/4),.62*Math.sin(i*PI/4),0,.063,1.51,ivory,5,axis);
 return m.pack();
}
function hauler(id){
 const root=new T.Group(),m=new Model(),metal=id?rust:amber;
 const shade=shadow(17,10,.86);shade.position.y=.032;root.add(shade);
 m.box(0,2.35,0,10.4,1.7,4.78,steel);
 m.box(3.5,3.49,0,3.5,.8,6.6,metal);
 m.box(4.84,2.6,0,.96,2.37,4.4,rubber);
 for(let j=0;j<8;j++)m.box(5.36,1.82+j*.24,0,.16,.08,4.25,steel);
 m.box(5.29,1.21,0,.63,.76,5.5,metal);
 m.box(3.4,4.59,1.01,2.38,1.9,3.45,steel);
 m.box(3.46,4.71,1.02,2.43,1.28,3.54,'#397780');
 m.box(3.66,5.64,1.01,3,.21,3.85,ivory);
 m.box(4.74,4.69,1.07,.14,1.62,.11,metal);
 m.box(3.46,4.33,-1.79,2.42,1,1.91,metal);
 m.cylinder(2.74,5.63,-2.12,.22,2.63,steel,8);
 m.cylinder(2.74,6.81,-2.12,.29,.34,rubber,8);
 m.glow(4,5.96,1.9,.34,.46,.34,amber);
 for(const s of sides){
   m.glow(5.28,3.58,s*2.73,.11,.44,.86,'#fff5b1');
   m.glow(-5.24,2.67,s*2.2,.12,.32,.47,red);
   m.box(4.92,4.53,s*3,.13,1.42,.11,metal);
   m.box(4.9,5.18,0,.13,.13,6.2,metal);
   m.pipe([1,1.4,s*2.41],[-1.6,3.7,s*2.41],.22,amber);
   m.box(1.77,2.01,3.03*s,.17,3.2,.18,steel);
   for(let i=0;i<7;i++)m.box(1.19,.61+i*.46,3.15*s,1.32,.12,.16,ivory);
 }
 root.add(m.pack());
 // Tipping body pivots around the rear axle, leaving the cab stationary.
 m.box(3.68,.24,0,7.92,.62,6.28,metal);
 m.box(7.25,1.47,0,.43,2.72,6.26,metal,[0,0,-.19]);
 m.box(8.76,2.74,0,3.6,.32,6.32,metal);
 m.box(-.28,1.14,0,.36,1.99,6.32,metal,[0,0,.33]);
 for(const s of sides){
   m.box(3.51,1.21,3.16*s,8.18,2.15,.21,metal);
   m.box(3.42,2.33,3.16*s,8.81,.23,.32,ivory);
   for(let i=0;i<6;i++)m.box(.15+i*1.29,1.33,3.32*s,.33,2,.19,steel,[0,0,-.33]);
   m.decal(3.51,1.36,3.45*s,3.51,1.33,sign('Q - 0'+(id+1),rubber,ivory,'',{ratio:2.7}),s>0?0:PI);
 }
 const r=randomStream(631+id);
 for(let i=0;i<18;i++)m.rock(.8+r()*5.3,2.02+r()*.62,(r()-.5)*4,.86+r()*.57,.93,1.02,
   i%3?'#5b4540':'#a6663a',r(),1);
 const bed=m.pack();bed.position.set(-4.69,3.16,0);root.add(bed);
 const tire=wheel(),wheels=[];
 for(const x of [-3.41,3.13])for(const s of sides){
   const el=tire.clone();el.position.set(x,1.62,2.41*s);root.add(el);wheels.push(el);
 }
 m.box(-5.38,2.97,0,.46,2.31,3.45,rubber);
 m.glow(-5.65,2.97,0,.16,2.16,3.22,gold);
 for(const s of sides)m.box(-5.79,2.93,s*.61,.15,1.6,.36,rubber,[s*.61,0,0]);
 const lock=m.pack();root.add(lock);
 const zone=circle(3.8,gold);zone.position.x=-5.74;root.add(zone);
 const warn=circle(3.4,red);warn.position.x=5.26;root.add(warn);
 return {root,bed,wheels,lock,zone,warn};
}

function pillar(i){
 const m=new Model(),root=new T.Group();
 const [x,z]=pillarSites[i];
 root.position.set(x,0,z);
 for(const s of sides){
   for(const t of sides){
     m.box(1.43*s,3.42,1.43*t,.41,6.84,.41,steel);
     for(let k=0;k<2;k++){
       m.pipe([s*1.43,3.2*k,1.43*t],[s*1.43,3.2*(k+1),-1.43*t],.145,amber);
       m.pipe([s*1.43,3.2*k,1.43*t],[-s*1.43,3.2*(k+1),1.43*t],.145,amber);
     }
   }
 }
 m.box(0,6.75,0,4,.54,4,steel);
 m.box(0,1.26,0,3.49,2.51,3.49,rubber);
 for(let k=0;k<4;k++)m.at(0,0,0,k*PI/2,()=>{
   m.glow(0,1.48,1.78,3.2,1.64,.07,gold);
   for(const s of sides)m.box(.6*s,1.47,1.87,.27,1.26,.13,steel,[0,0,s*.61]);
   m.decal(0,5.14,1.73,2.9,1.69,sign('0'+(i+1),rubber,ivory,'',{ratio:1.8}));
 });
 const mast=m.pack();root.add(mast);
 const target=circle(5.2,gold),next=circle(4.5,blue);
 root.add(target,next);
 m.cylinder(0,.27,0,1.64,.51,steel,8);
 for(let i=0;i<5;i++)m.cylinder((i-2)*.39,.92,.15,.2,1.27,rust,8);
 m.glow(0,1.36,.08,2.21,.49,.58,red);
 const trap=m.pack();root.add(trap);
 return {root,mast,target,next,trap};
}
function cache(){
 const m=new Model(),root=new T.Group();
 m.box(0,.87,0,3.1,1.74,2.17,amber);
 for(const s of sides){
   m.box(s*.83,.91,0,.25,1.83,2.27,rubber);
   m.glow(0,1.52,1.11*s,3.24,.32,.11,gold);
   m.glow(0,.91,1.15*s,.72,.81,.12,ivory);
   m.box(s*.55,1.93,0,.82,.37,1.53,gold);
 }
 const chest=m.pack(),ring=circle(4.7,gold);
 root.add(chest,ring);return {root,chest};
}

function detonation(){
 const root=new T.Group(),edge=circle(1,red,24,.043),clock=circle(1,'#ffbd3d',24,.028);
 const fill=new T.Mesh(new T.CircleGeometry(1,48),new T.MeshBasicMaterial({
   color:0xf53e16,transparent:true,opacity:.26,depthWrite:false
 }));
 fill.rotation.x=-PI/2;fill.position.y=.05;root.add(edge,clock,fill);
 const m=new Model(),r=randomStream(934);
 for(let i=0;i<16;i++)m.rock((r()-.5)*8,r()*3,(r()-.5)*8,.68,.9,.65,i%2?rust:steel,i,1);
 const rocks=m.pack();root.add(rocks);
 return {root,edge,clock,fill,rocks};
}
function obstructs(cam,c,x,z,r,y){
 const eye=cam.position,dx=c.x-eye.x,dz=c.z-eye.z;
 const u=clamp(((x-eye.x)*dx+(z-eye.z)*dz)/(dx*dx+dz*dz||1),0,1);
 return u<.94&&Math.hypot(eye.x+dx*u-x,eye.z+dz*u-z)<r&&mix(eye.y,c.y+1,u)<y;
}

export class QuarryView{
 constructor(parent,map){
   const root=this.root=new T.Group(),job=this.job=new T.Group();
   Object.assign(this,landscape(root,map));
   this.trucks=[hauler(0),hauler(1)];
   this.pillars=pillarSites.map((_,i)=>pillar(i));
   this.cargo=cache();
   this.exit=circle(6.82,green,24,.62);this.exit.position.z=109;
   this.charges=Array.from({length:10},detonation);
   job.add(...[...this.trucks,...this.pillars,...this.charges,this.cargo].map(o=>o.root),this.exit);
   root.add(job);parent.add(root);root.visible=false;
 }
 draw(g,cam,state,delta,world){
   const m=g.mission,c=g.car,t=g.t;
   this.root.visible=true;
   for(const {obj,supports,ore} of this.bridges){
     const down=g.demolition&&supports.some(i=>!m.plots[i].hp);
     const eye=cam.position;
     // Keep the central expressway legible in both camera modes.
     const blocked=Math.abs(c.x)<25&&Math.min(eye.z,c.z)<obj.position.z+3&&
       Math.max(eye.z,c.z)>obj.position.z-3&&Math.abs(c.z-obj.position.z)<18;
     obj.visible=!down&&!blocked&&supports.every(i=>this.blocks[i].obj.visible);
     if(obj.visible)ore.forEach((p,i)=>p.position.x=(t*4+i*4)%36-18);
   }
   this.job.visible=!g.demolition&&!g.preview&&!!m.trucks;
   if(!this.job.visible)return;
   this.pillars.forEach((obj,i)=>{
     const p=m.pillars[i],lit=p.at!==null;
     obj.root.visible=!lit||t-p.at<1.78;
     if(!obj.root.visible)return;
     const k=lit?ease((t-p.at)/.22):0;
     obj.mast.scale.y=1-k*.98;obj.mast.visible=k<1;
     obj.next.visible=!lit&&m.target!==p;
     obj.target.visible=!lit&&m.target===p;
     obj.trap.visible=lit;
   });
   this.trucks.forEach(({root,bed,wheels,lock,zone,warn},i)=>{
     const b=m.trucks[i],active=m.phase==='truck'&&i===0;
     root.visible=!obstructs(cam,c,b.x,b.z,5.25,7.2);
     root.position.set(b.x,0,b.z);root.rotation.y=-b.a;
     for(const wheel of wheels)wheel.rotation.z=-b.travel/1.62;
     lock.visible=zone.visible=active;warn.visible=b.stop<t;
     bed.rotation.z=!i&&m.crate ? .5*Math.sin(PI*clamp((t-m.unloaded)/1.84)) : 0;
   });
   this.cargo.root.visible=m.phase==='cargo';
   if(this.cargo.root.visible){
     const {x,z,start}=m.crate,f=clamp((t-m.unloaded)/.58);
     this.cargo.root.position.set(x,0,z);
     this.cargo.chest.position.set((1-f)*(start.x-x),(1-f)*(4+11*f),(1-f)*(start.z-z));
     this.cargo.chest.rotation.z=(1-f)*PI*2;
   }
   this.exit.visible=m.boat&&m.state!=='sail';
   this.charges.forEach(({root,edge,clock,fill,rocks},i)=>{
     const p=m.blasts[i];
     root.visible=!!p&&p.at-t<=1.78;
     if(!root.visible)return;
     root.position.set(p.x,0,p.z);
     edge.visible=clock.visible=fill.visible=!p.fired;
     rocks.visible=!!p.fired&&!state.steady;
     if(p.fired){
       const a=t-p.at;
       rocks.position.y=Math.max(0,15*a-12*a*a);
       rocks.scale.setScalar((.44+a*1.42)*clamp((1.4-a)*2));
       rocks.rotation.y=a*1.5;
     }else{
       const k=clamp((p.at-t)/1.78);
       edge.scale.set(p.r,1,p.r);fill.scale.setScalar(p.r);
       fill.material.opacity=.14+.24*(1-k);
       clock.scale.set(p.r*k,1,p.r*k);
     }
   });
 }
}
