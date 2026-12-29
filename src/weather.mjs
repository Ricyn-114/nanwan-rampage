import {T,v,canvas,tex} from './kit.mjs';
import {PI,clamp,randomStream,spot} from './drive.mjs';

// Morning light is the original harbour palette. Sunset keeps the two
// gold straps readable. In the rain the streetlamps and brakes pick out
// the road, even when the renderer has switched off real-time shadows.
const skies=[null,
 {sky:['#6a9aac','#9fc9d2','#e8dcc2','#e6d1ac'],fog:'#dfd8c9',far:140,near:42,
  sun:0xffedcc,power:2.3,at:v(-25,42,22),ambient:0xdef0ff,bounce:0xf6d2bd,fill:1.77},
 {sky:['#725c82','#ed8c61','#ffe5a2','#fdc783'],fog:'#fab982',far:136,near:33,
  sun:0xffcc89,power:3.24,at:v(39,25,-24),ambient:0xd6c9ef,bounce:0xf5ae8d,fill:1.81},
 {sky:['#091a32','#243d5a','#5181a0','#283c51'],fog:'#345574',far:108,near:26,
  sun:0x9dcaff,power:1.5,at:v(29,46,12),ambient:0x9cbee8,bounce:0xa0929b,fill:1.32},
 {sky:['#678c99','#c9916a','#ffd78d','#db8764'],fog:'#ecb27c',far:191,near:46,
  sun:0xffd8a4,power:2.74,at:v(-46,30,-24),ambient:0xc7e4fc,bounce:0xffae86,fill:1.83},
 {sky:['#091426','#172e44','#416476','#203f56'],fog:'#31546b',far:147,near:36,
  sun:0xb3e6ff,power:1.94,at:v(-32,36,11),ambient:0x9edbff,bounce:0x92a2be,fill:1.53},
 {sky:['#100e28','#241948','#423154','#98604d'],fog:'#433257',far:185,near:35,
  sun:0xfdccba,power:1.57,at:v(-24,49,17),ambient:0xd2c7fd,bounce:0xd59177,fill:1.54}
];
function skyBox(p){
 const g=canvas(8,512),grad=g.createLinearGradient(0,0,0,512);
 p.sky.forEach((color,i)=>grad.addColorStop([0,.19,.54,1][i],color));
 g.fillStyle=grad;g.fillRect(0,0,8,512);
 return tex(g.canvas);
}
function softMap(wet){
 const c=canvas(128,128);
 const g=c.createRadialGradient(64,64,0,64,64,64);
 g.addColorStop(0,'#ffffffff');g.addColorStop(.17,'#ffffffba');
 g.addColorStop(.44,'#ffffff50');g.addColorStop(1,'#ffffff00');
 c.fillStyle=g;c.fillRect(0,0,128,128);
 if(wet){
   const rand=randomStream(1208);
   c.globalCompositeOperation='destination-out';
   for(let i=0;i<280;i++){
     c.fillStyle='rgba(0,0,0,'+(.11+.79*rand())+')';
     c.fillRect(rand()*150-40,rand()*128,rand()*68+9,rand()*2.4+.4);
   }
 }
 return tex(c.canvas);
}
const up=v(0,1,0),segment=v(),transform=new T.Object3D();
function lamps(parent,size,map,opacity){
 const mesh=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
   map,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false
 }),size);
 mesh.frustumCulled=false;mesh.count=0;
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 parent.add(mesh);return mesh
}
const tint=new T.Color();
function flare(pool,x,y,z,width,length,angle,color){
 if(pool.count>=pool.instanceMatrix.count)return;
 transform.position.set(x,y,z);
 if(typeof angle==='number')transform.rotation.set(-PI/2,-angle,0,'YXZ');
 else transform.quaternion.copy(angle);
 transform.scale.set(width,length,1);transform.updateMatrix();
 pool.setColorAt(pool.count,tint.set(color));pool.setMatrixAt(pool.count++,transform.matrix);
}
function shower(parent){
 const n=1100,coords=new Float32Array(n*6),seeds=[],rng=randomStream(4303);
 const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(coords,3);
 geo.setAttribute('position',pos);pos.setUsage(T.DynamicDrawUsage);
 for(let i=0;i<n;i++)seeds.push([rng()*61,rng()*26,rng()*61,23+rng()*7,.3+rng()*.68]);
 const mesh=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xc3e9ff,transparent:true,opacity:.31,depthWrite:false}));
 mesh.frustumCulled=false;parent.add(mesh);
 const mod=(value,d)=>value-d*Math.floor(value/d);
 return (c,t,low,steady)=>{
   const count=low||steady?420:n;
   geo.setDrawRange(0,count*2);
   for(let i=0;i<count;i++){
     const [sx,sy,sz,speed,len]=seeds[i],j=i*6;
     const x=mod(sx+4.3*t-c.x,61)-30.5+c.x,y=mod(sy-t*speed,26),z=mod(sz+1.9*t-c.z,61)-30.5+c.z;
     coords[j]=x;coords[j+1]=y;coords[j+2]=z;
     coords[j+3]=x+.17*len;coords[j+4]=Math.max(0,y-len);coords[j+5]=z+.076*len;
   }
   pos.needsUpdate=true;
 };
}
class StreetLights{
 constructor(scene){
   const root=this.root=new T.Group(),soft=softMap(false);
   scene.add(root);
   this.halo=lamps(root,80,soft,.6);
   this.reflection=lamps(root,90,softMap(true),.82);
   this.pools=lamps(root,82,soft,.44);
   this.rain=shower(root);
 }
 draw(g,cam,state,time,focus){
   const c=g.car,{pools,reflection,halo}=this;
   halo.count=pools.count=reflection.count=0;
   this.rain(c,time,state.low,state.steady);
   for(const p of g.props){
     if(p.type!=='pole'||p.broken||(p.x-focus.x)**2+(p.z-focus.z)**2>58*58)continue;
     const {x,z}=spot(p,0,1.906),a=Math.atan2(cam.position.z-z,cam.position.x-x);
     const color=p.id%4===1?0x50c6ff:0xffb34c;
     flare(halo,x,6.07,z,4.25,4.25,cam.quaternion,color);
     flare(pools,x,.028,z,9.6,10.8,a,color);
     flare(reflection,x+Math.cos(a)*1.97,.032,z+Math.sin(a)*1.97,2.84,10.2,a-PI/2,color);
   }
   if(!g.ending?.wreck){
     const a=c.a;
     for(const s of [-1,1]){
       const front=spot(c,6.18,1.09*s),tail=spot(c,-2.94,1.07*s);
       if(c.y<1.8){
         flare(pools,front.x,.033,front.z,14.2,5.6,a,0xffebac);
         flare(reflection,tail.x,.041,tail.z,1.07,5.21,a-PI/2,0xff3228);
       }
       const lamp=spot(c,-2.65,s*1.03);
       flare(halo,lamp.x,c.y+1.08,lamp.z,1.51,1.51,cam.quaternion,0xff3333);
     }
   }
   for(const b of g.cops)if(b.active&&b.alive&&b.y<.8){
     const red=state.steady||!state.flash?b.id%2:Math.cos(g.t*9+b.id)>0;
     flare(reflection,b.x,.032,b.z,6.7,8,b.a,red?0xff302d:0x338cff);
   }
   const b=g.mission.target;
   if(b.alive&&b.y<1){
     const q=spot(b,-5.66);
     flare(reflection,q.x,.038,q.z,4.8,8.7,b.a-PI/2,g.mission.shot?0xff3017:0xffb739);
   }
   for(const p of [halo,pools,reflection]){
     p.instanceMatrix.needsUpdate=true;
     if(p.instanceColor)p.instanceColor.needsUpdate=true;
   }
 }
}
export class Atmosphere{
 constructor(scene,sun,ambient){
   this.scene=scene;this.sun=sun;this.ambient=ambient;
   this.backdrops=[];this.change(1);
 }
 change(stage){
   if(this.stage===stage)return;
   this.stage=stage;
   const {ambient,sun,scene}=this,p=skies[stage];
   scene.background=this.backdrops[stage]??=skyBox(p);
   scene.fog=new T.Fog(p.fog,p.near,p.far);
   ambient.color.set(p.ambient);ambient.groundColor.set(p.bounce);ambient.intensity=p.fill;
   sun.color.set(p.sun);sun.intensity=p.power;
   if(stage===3&&!this.night)this.night=new StreetLights(scene);
   if(this.night)this.night.root.visible=stage===3;
 }
 draw(g,cam,state,t,focus){
   this.change(g.stage);
   if(g.stage===5){
     if(!this.squall){this.rainHub=new T.Group();this.scene.add(this.rainHub);this.squall=shower(this.rainHub)}
     this.squall(g.car,t,state.low,state.steady);
   }
   if(this.rainHub)this.rainHub.visible=g.stage===5;
   this.sun.position.copy(this.sun.target.position).add(skies[g.stage].at);
   if(g.stage===3)this.night.draw(g,cam,state,t,focus);
 }
}

// Branching electric arcs are local to the moving truck, so neither a
// corner nor a wheel landing can detach the bolt from its contact point.
export class ElectricArcs{
 constructor(hero){
   const root=this.root=new T.Group();
   const mesh=(color,alpha)=>{
     const m=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,5),new T.MeshBasicMaterial({
       color,transparent:alpha<1,opacity:alpha,blending:alpha<1?T.AdditiveBlending:T.NormalBlending,depthWrite:alpha===1
     }),100);
     m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(m);return m;
   };
   this.core=mesh(0xeaffff,1);this.glow=mesh(0x139dff,.56);
   this.a=v();this.b=v();this.root.visible=false;hero.add(root);
 }
 draw(g,state){
   const {root,core,glow}=this;
   root.visible=!!(g.shock>0&&!g.done&&g.mission.state!=='sail');
   if(!root.visible)return;
   const quiet=state.steady||!state.flash;
   const frame=Math.floor(g.t*(quiet?7:19)),rng=randomStream(84717+frame*71);
   const scale=clamp(g.shock*6,.14,1);
   glow.material.opacity=(quiet?.28:.5)*scale;core.count=glow.count=0;
   const bolt=(ax,ay,az,bx,by,bz,n=6)=>{
     const from=this.a.set(ax,ay,az),to=this.b;
     for(let i=1;i<=n;i++){
       const f=i/n,amplitude=i===n?0:quiet?.35:.78;
       to.set(ax+(bx-ax)*f+amplitude*(rng()-.5),Math.max(.08,ay+(by-ay)*f+amplitude*(rng()-.4)),az+(bz-az)*f+amplitude*(rng()-.5));
       transform.position.copy(from).lerp(to,.5);
       const len=segment.subVectors(to,from).length();
       transform.quaternion.setFromUnitVectors(up,segment.normalize());
       const radius=scale*(quiet?.027:.033);
       transform.scale.set(radius,len+.026,radius);transform.updateMatrix();
       core.setMatrixAt(core.count++,transform.matrix);
       transform.scale.set(radius*3.66,len+.061,radius*3.66);transform.updateMatrix();
       glow.setMatrixAt(glow.count++,transform.matrix);from.copy(to);
     }
   };
   for(let s of [-1,1]){
     bolt(-2.27,.65,1.27*s,-.48,2.31,.87*s);
     bolt(-.48,2.31,.87*s,2.37,.74,1.33*s);
     bolt(-2.23,.67,1.23*s,-3.51-rng(),.08,1.78*s);
     bolt(-1.61,1.4,1.26*s,1.68,.79,1.38*s);
     bolt(-2.2,.83,s*1.27,-2.65,1.47,0,5);
   }
   bolt(-.95,2.26,1.1,-.93,2.27,-1.1);
   bolt(-2.8,.42,-1.15,-2.68,.98,1.19);
   core.instanceMatrix.needsUpdate=glow.instanceMatrix.needsUpdate=true;
 }
}
