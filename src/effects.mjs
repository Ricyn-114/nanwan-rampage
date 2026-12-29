import {T,Model,v,PI,tau,tint,shadow,canvas,tex} from './kit.mjs';
import {clamp,dt,mix,norm,randomStream,spot,wrap} from './drive.mjs';
import {makeGates,gates} from './city-gates.mjs';
import {AirSignal} from './air-signal.mjs';
const elevation=()=>0;
const brick=['#b49a70','#cbb68a','#bfb8ab','#e2c794','#898574','#a79168','#917759'];
const pane=['#94c3c7','#7db3c7','#d1ece5','#568393','#d7ffff'];
const sparks=['#fff8da','#fff373','#ff9e25','#ff6914'];
const metal=['#1b252a','#485358','#b4b7ad','#77786a','#111d27'];
const cash=['#87a272','#e7dbaa','#c1b589','#e7d89c'];
const rock=new T.DodecahedronGeometry(1),cube=new T.BoxGeometry(1,1,1);
const p=v(),rot=new T.Quaternion(),euler=new T.Euler(0,0,0),mat=new T.Matrix4();
const select=(a,r)=>a[Math.floor(r()*a.length)];
function batch(root,shape,n,mat){
 const obj=new T.InstancedMesh(shape,mat,n);
 obj.instanceMatrix.setUsage(T.DynamicDrawUsage);obj.frustumCulled=false;obj.count=0;
 obj.castShadow=obj.receiveShadow=!mat.isMeshBasicMaterial;
 root.add(obj);return obj;
}
function put(obj,pos,q,scale,color){
 if(obj.count>=obj.instanceMatrix.count)return;
 mat.compose(pos,q,scale);
 obj.setMatrixAt(obj.count,mat);obj.setColorAt(obj.count,typeof color==='string'?new T.Color(color):color);obj.count++;
}
function shards(){
 const geom=new T.BufferGeometry();
 const points=[-.62,-.18,0,.52,-.48,0,.21,.73,.041];
 geom.setAttribute('position',new T.Float32BufferAttribute(points,3));geom.computeVertexNormals();return geom;
}
class Scuffs{
 constructor(scene){
   this.max=3700;
   const geom=new T.BufferGeometry(),buf=new T.BufferAttribute(new Float32Array(this.max*18),3);
   buf.setUsage(T.DynamicDrawUsage);
   geom.setAttribute('position',buf);
   this.obj=new T.Mesh(geom,new T.MeshBasicMaterial({color:'#1d1920',opacity:.596,transparent:true,
     depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
   this.obj.frustumCulled=false;this.obj.renderOrder=1;
   scene.add(this.obj);this.buf=buf;this.reset();
 }
 reset(){this.cursor=0;this.last=[];this.count=0;this.obj.geometry.setDrawRange(0,0)}
 trace(id,at,width,going,dir){
   let prev=this.last[id];if(!going){this.last[id]=null;return}
   if(prev&&norm(at.x-prev.x,at.z-prev.z)<.087)return;
   const y=.03+elevation(at.x,at.z);
   const dx=Math.sin(dir)*width*.5,dz=-Math.cos(dir)*width*.5;
   const l=[at.x+dx,y,at.z+dz],r=[at.x-dx,y,at.z-dz];
   if(prev){
    this.buf.array.set([...l,...prev.l,...prev.r,...prev.r,...r,...l],this.cursor*18);
    this.cursor=(this.cursor+1)%this.max;
    this.count=Math.min(this.count+1,this.max);
    this.obj.geometry.setDrawRange(0,this.count*6);
    this.buf.needsUpdate=true;
   }
   this.last[id]={x:at.x,z:at.z,l,r};
 }
}
function plume(){
 const g=canvas(128,128),grad=g.createRadialGradient(64,64,8,64,64,64);
 grad.addColorStop(0,'#ffffffff');grad.addColorStop(.48,'#ffffffcc');grad.addColorStop(.82,'#ffffff3f');grad.addColorStop(1,'#ffffff00');
 g.fillStyle=grad;g.fillRect(0,0,128,128);return tex(g.canvas);
}
export class Impact {
  constructor(scene){
    this.trails=new Scuffs(scene);

    const solid=new T.MeshLambertMaterial({flatShading:true});
    const thin=new T.MeshLambertMaterial({side:T.DoubleSide,emissive:'#244750'});
    this.batch={
      rubble:batch(scene,rock,360,solid),piece:batch(scene,cube,355,solid),glass:batch(scene,shards(),140,thin),
      fire:batch(scene,cube,420,new T.MeshBasicMaterial()),
      glint:batch(scene,rock,220,new T.MeshLambertMaterial({emissive:0x432008,flatShading:true})),
      glow:batch(scene,new T.PlaneGeometry(),95,new T.MeshBasicMaterial({map:plume(),transparent:true,opacity:.76,blending:T.AdditiveBlending,depthWrite:false})),
      wave:batch(scene,new T.RingGeometry(.978,1,54),14,new T.MeshBasicMaterial({transparent:true,opacity:.66,depthWrite:false,side:T.DoubleSide})),
      paper:batch(scene,cube,95,new T.MeshLambertMaterial({side:T.DoubleSide})),
      haze:batch(scene,new T.PlaneGeometry(),112,new T.MeshBasicMaterial({map:plume(),vertexColors:false,transparent:true,opacity:.29,depthWrite:false}))
    };
    this.batch.haze.renderOrder=9;
    this.batch.glow.renderOrder=10;
    this.gates=makeGates(scene);
    this.signals=new Signals(scene);this.restart();
  }
  restart(){
    this.trails.reset();this.seed=randomStream(271);
    this.t=0;this.n=0;this.tick=0;this.bits=[];this.sprays=[];this.thrown=[];this.energy=0;

  }
  bit(kind,x,y,z,sx,sy,sz,color,vx,vy,vz,w,life,gravity=15){
    const rand=this.seed;
    this.bits.push({kind,x,y,z,sx,sy,sz,c:new T.Color(color),vx,vy,vz,w:rand()*w-.5*w,tilt:rand()*w*.64,wz:rand()*w-w*.5,age:0,life,
      floor:.05+Math.min(sx,sy,sz)*.42,gravity,bounced:0});
  }
  dust(x,z,rad=1.3,y=.27,dark=false){
    const r=this.seed;
    this.bit('haze',x,y,z,rad,rad,1,dark?'#2a2727':r()>.45?'#f0dfb9':'#d9d2bb',(r()-.5)*1.72,.91+r()*.97,(r()-.5)*1.47,0,1.043+.49*r(),0);
  }
  spark(x,z,n,y=.25,dx=0,dz=0){
    const r=this.seed;
    for(let i=0;i<n;i++){
      const a=r()*tau,s=1.4+r()*7.8;
      this.bit('fire',x,y,z,.021+r()*.036,.021+r()*.032,.163+r()*.661,select(sparks,r),dx+s*Math.cos(a),r()*6.38,dz+s*Math.sin(a),0,.12+.49*r(),17);
    }
  }
  scatter(kind,palette,n,x,z,y,size,speed){
    const r=this.seed;
    for(let i=0;i<n;i++){
      const a=tau*r(),s=r()*speed,v=(.2+r()*.8)*size;
      const note=kind==='paper',shard=kind==='glass';
      this.bit(kind,x+r()-.5,y+r()*.7,z+r()-.5,v,note?.014:v*.65,shard?v:note?v*.53:v*.7,select(palette,r),
        s*Math.cos(a),1+r()*(note?6.1:7.2),s*Math.sin(a)+(z<-10?2.24:0),18,note?2.7+r()*1.08:3.2+r()*2.1,note?6.4:16);
    }
  }
  draw(r,cam,state){
    this.gates.forEach(({obj},i)=>obj.visible=r.stage===1&&!(r.opened&(1<<i)));
    this.signals.draw(r,cam,state);
    for(const item of Object.values(this.batch))item.count=0;
    const car=r.car,eye=cam.position;
    const dx=eye.x-car.x,dy=eye.y-car.y-1.22,dz=eye.z-car.z;
    const inv=1/Math.max(1,dx*dx+dy*dy+dz*dz);
    for(const a of this.bits){
      const u=a.age/a.life;
      let scale=clamp((1-u)*6);
      if(a.kind==='glow'){
        rot.copy(cam.quaternion);scale=(1-u**1.55)*(state.flash?1:.42);
      }else if(a.kind==='wave'){
        rot.setFromAxisAngle(v(1,0,0),-PI/2);scale=Math.sqrt(u)*clamp(11*(1-u));
      }else if(a.kind==='glint'){
        rot.setFromEuler(euler.set(a.age*a.w,a.age*a.tilt,0));scale=(1-u**1.52);
      }else if(a.kind==='haze'){
        rot.copy(cam.quaternion);scale=(.45+u*1.73)*(1-u**2);
      }else if(a.kind==='fire'){
        rot.setFromUnitVectors(v(0,0,1),v(a.vx,a.vy,a.vz).normalize());
        scale=(1-u)**.62;
      }else{
        const t=a.age;
        const stop=a.bounced>=3;
        if(stop&&!a.stop)a.stop=t;
        rot.setFromEuler(euler.set(stop?0:t*a.w,(a.stop||t)*a.tilt,stop?0:t*a.wz));
      }
      // A falling whole facade already clears the camera ray. Apply the
      // same rule to loose concrete and dust, including the near plane.
      if(r.demolition&&(a.kind==='rubble'||a.kind==='piece'||a.kind==='haze')){
        const x=a.x-car.x,y=a.y-car.y-1.22,z=a.z-car.z;
        const f=(dx*x+dy*y+dz*z)*inv;
        if(f>-.1){
          const gap=Math.hypot(x-f*dx,y-f*dy,z-f*dz);
          const size=Math.max(a.sx,a.sy,a.sz);
          const k=clamp((gap-1.2-.66*size-1.35*f)/1.75);
          scale*=k*k*(3-2*k);
          if(scale<=.015)continue;
        }
      }
      put(this.batch[a.kind],p.set(a.x,a.y,a.z),rot,v(a.sx*scale,a.sy*scale,a.sz*scale),a.c);
    }
    for(const item of Object.values(this.batch)){
      item.instanceMatrix.needsUpdate=true;if(item.instanceColor)item.instanceColor.needsUpdate=true;
    }
  }
  animate(){
    const bits=this.bits;
    let keep=0;
    for(const a of bits){
      a.age+=dt;if(a.age>a.life)continue;
      if(a.bounced<3){
        a.x+=a.vx*dt;a.y+=a.vy*dt;a.z+=a.vz*dt;a.vy-=dt*a.gravity;
        const floor=a.floor+elevation(a.x,a.z);
        if(a.y<floor&&a.kind!=='haze'&&a.kind!=='glow'&&a.kind!=='wave'){
          a.bounced++;a.y=floor;
          a.vy*=-.31;a.vz*=.67;a.vx*=.67;
          if(a.kind==='fire')a.bounced=3;
        }
      }
      bits[keep++]=a;
    }
    bits.length=keep;
  }

  reset(){this.restart()}
  on(e,g){
    const {x,z,type}=e,rand=this.seed;
    if((x-g.car.x)**2+(z-g.car.z)**2>55**2&&e.kind!=='cannon')return;
    if(e.kind==='hammerHit'){
      this.spark(x,z,17,.93);this.dust(x,z,.95,.63);
    }
    if(e.kind==='collapse'){
      const b=e.body,concrete=[0xaa9279,0xaeaea5,0x524945,0x78766d,0xc8bc9e];
      this.spark(x,z,32,1.46,e.dx*8,e.dz*8);
      this.scatter('glass',pane,28,x,z,1.9,.58,14.69);
      for(let k=0;k<35;k++){
        const sx=(rand()-.5)*b.w,sz=(rand()-.5)*b.d;
        if(k%2)this.dust(b.x+sx,b.z+sz,2+rand()*3.71,.47+rand()*1.37);
        const width=.48+rand()*1.78;
        this.bit('rubble',b.x+sx,rand()*b.h*.68+1.31,b.z+sz,width,.16+rand()*.65,width*.64,
          select(concrete,rand),sx*.82+e.dx*6.52,rand()*7.48,sz*.92+e.dz*6.52,10,1.88+rand(),23);
      }
      for(let i=0;i<11;i++){
        const a=i*tau/11,s=6+rand()*10;
        this.bit('piece',x,1.12+rand()*2,z,1.52+rand()*1.21,.16,.59+rand()*.48,select(concrete,rand),
          Math.sin(a)*s+e.dx*8.23,rand()*7.4,Math.cos(a)*s+e.dz*8.23,14,1.88+rand()*1.22,18);
      }
    }
    if(e.kind==='gate'){
      for(let o of this.gates[e.i].pieces){
        this.bit('piece',o.x,o.y,o.z,o.w,o.h,o.d,o.c,(o.x-x)*1.25+e.vx*.49+rand()*3-1,rand()*8.72,
             (o.z-z)*1.24+e.vz*.49+rand()*3-1,15,6+rand()*1.6,17);
      }
      if(gates[e.i].kind==='glass')this.scatter('glass',pane,71,x,z,2,.67,9.7);
      this.spark(x,z,42,.84);for(let j=0;j<11;j++)this.dust(x+rand()*4-2,z+rand()*2-1,2.5,rand()*1.4);
    }
    if(e.kind==='break'){
      const food=type==='stand'||type==='melon',wood=food||['box','cart','bench'].includes(type);
      const rod=['pole','bollard','tree','barrier','cone','board','fence','bench','ice','hydrant'].includes(type);
      const vx=e.vx*.32,vz=e.vz*.32,scale=type==='cone'?.45:1;
      if(!rod){
        for(let i=0;i<(food?14:12);i++){
          const a=rand()*tau;
          const colors=wood?['#b9753e','#dba25c','#895735','#74452b']:type==='bottle'?['#ab3720','#2d6651','#569660']:['#b4b8ad','#495150','#e74621'];
          this.bit('piece',x+rand()-.5,.38+rand(),z+rand()-.5,wood?.31+rand()*.65:.27,.067,.22+rand()*.25,select(colors,rand),
             Math.cos(a)*5+vx,rand()*8,Math.sin(a)*5+vz,19,5+rand()*2);
        }
      }
      if(type==='tree')this.scatter('paper',['#93ad4f','#426039','#7ea344'],28,x,z,3.4,.32,5.4);
      if(type==='cart'||type==='stand'){
        for(let i=-4;i<=4;i++){
          this.bit('piece',x+i*.29,2.29,z,.314,.057,.93,i%2?'#fce5b7':type==='cart'?'#1a8b71':'#d44826',vx+i*.95,3+rand()*4,vz+rand()*5-2,9,4.1);
        }
      }
      if(food){
        for(let i=0;i<28;i++){
          const a=rand()*tau,rad=rand()*.066+(type==='melon'?.182:.112);
          this.bit('rubble',x+rand()*2-1,1.221+rand()*.3,z+rand()-.5,rad,rad,rad,select(type==='melon'?['#649934','#41742d','#94b546']:['#71933f','#ff9f12','#df3621','#f3c635'],rand),Math.cos(a)*5+vx,2+rand()*7.66,Math.sin(a)*6+vz,23,6.1+rand()*2);
        }
      }
      if(type==='hydrant')this.sprays.push({x,z,age:0});
      if(type==='ice'||type==='bottle')this.scatter('glass',pane,20,x,z,1.75,.216,5.87);
      for(let i=0;i<4;i++)this.dust(x+rand()-.5,z+rand()-.5,scale*(1.34+rand()),.25+rand()*.56);
      if(!wood)this.spark(x,z,type==='pole'?19:6,.52,vx,vz);
    }
    if(e.kind==='gridbreak'||e.kind==='supply'){
      const dense=e.kind==='gridbreak'&&e.source==='rush';
      const color=e.type==='rush'?'#ffab36':e.type==='magnet'?'#64dfbc':'#71e2ff';
      this.bit('wave',x,.27,z,dense?10:3.9,dense?10:3.9,1,color,0,.49,0,0,dense?.47:.35,0);
      for(let i=0;i<(dense?34:15);i++){
        const a=rand()*tau,s=5+rand()*(dense?18:6);
        this.bit('glint',x,.46,z,.09,.22,.12,color,Math.cos(a)*s,rand()*6,Math.sin(a)*s,12,.4,8);
      }
    }
    if(e.kind==='skyHit'||e.kind==='slam'||e.kind==='piston'){
      const radius=e.radius||(e.kind==='piston'?2.7:e.kind==='skyHit'?5.7:8.3);
      this.bit('wave',x,.1,z,radius,radius,1,e.kind==='skyHit'?'#9eeaff':'#ffde83',0,.35,0,0,.39,0);
      this.spark(x,z,Math.floor(radius*8),.48);
      for(let i=0;i<12;i++){
        const a=i*tau/12,s=radius*.46;
        this.dust(x+s*Math.cos(a),z+s*Math.sin(a),1.36,.12);
      }
    }
    if(e.kind==='pulse'){
      for(let i=0;i<3;i++)this.bit('wave',x,.22+i*.37,z,16-i*1.5,16-i*1.5,1,['#19ddee','#ddfbff','#48acff'][i],0,.48,0,0,.48+i*.138,0);
      for(let i=0;i<54;i++){
        const a=rand()*tau,s=6+rand()*20;
        this.bit('glint',x,1,z,.119,.29,.14,'#52ebff',Math.cos(a)*s,rand()*5,Math.sin(a)*s,15,.5,5)
      }
    }
    if(e.kind==='armour'||e.kind==='barricade'){
      this.spark(x,z,38,.95);
      this.scatter('piece',e.kind==='armour'?metal:['#d96032','#fafad7','#233536'],22,x,z,1,.48,8);
      for(let i=0;i<4;i++)this.dust(x+rand(),z+rand(),1.65,.45)
    }
    if(e.kind==='fold'&&e.crushed){
      const a=Math.cos(e.a),b=Math.sin(e.a);
      for(const sign of [-1,1]){
        const px=x+a*2.76-b*sign*1.63,pz=z+b*2.76+a*sign*1.63;
        this.dust(px,pz,1.35,.27);this.spark(px,pz,6,.29,-a*3,-b*3);
      }
    }
    if(e.kind==='payday'){
      this.scatter('paper',['#e4ffd1','#83e595','#ffe070','#8bbb67','#ffefbe'],68,x,z,2,.67,11.83);
      for(let i=0;i<23;i++){
        const a=rand()*tau,d=rand()*6.19+1;
        this.bit('glint',x,1.48,z,.19,.128,.149,rand()<.4?'#ffb20f':'#fff177',Math.sin(a)*d,rand()*8.2,Math.cos(a)*d,12,1.52,12.97);
      }
    }
    if(e.kind==='clawGrip'||e.kind==='clawEnd'||e.kind==='counterHook'){
      this.spark(x,z,e.kind==='clawGrip'?9:19,1.94);
    }
    if(e.kind==='wreck'){
      const h=Math.max(.52,e.y+1.03);
      this.spark(x,z,e.who==='heli'?24:18,h,e.nx*4,e.nz*4);
      const radius=e.who==='heli'?3.42:e.who==='tank'?2.9:2.06;
      this.bit('glow',x,h,z,radius,radius,1,'#ff9d3a',e.vx*.73,3,e.vz*.73,0,.125,0);
      if(e.who!=='tank')this.scatter('glass',pane,14,x,z,h,.21,7.3);
      for(let i=0;i<3;i++)this.dust(x+rand()-.5,z+rand()-.5,1.25,h-.39);
    }else if(e.kind==='launch'&&e.who){
      this.spark(x,z,21,.87,e.nx*7,e.nz*7);
      for(let i=0;i<3;i++)this.dust(x+rand()*2-1,z+rand()*2-1,1.45+rand(),.32);
    }else if(e.kind==='launch'||e.kind==='dent'){
      this.spark(x,z,44,.93);this.scatter('glass',pane,26,x,z,1.31,.28,8.6);
      this.scatter('piece',metal,14,x,z,1.01,.22,8.96);
      this.scatter('paper',cash,8,x,z,1.18,.34,4.72);
      for(let i=0;i<6;i++)this.dust(x+rand()*2-1,z+rand()*2-1,1.8+rand(),.41);
    }
    if(e.kind==='bump'||e.kind==='wall'||e.kind==='land'){
      this.spark(x,z,17,.57);this.dust(x,z,2.15);
    }
    if(e.kind==='cannon'||e.kind==='blast'||e.kind==='arc'){
      const big=e.kind==='blast',k=big?1:.34;
      const x0=e.kind==='cannon'?x+Math.cos(e.aim)*4.26:x,z0=e.kind==='cannon'?z+Math.sin(e.aim)*4.26:z;
      const y0=e.kind==='cannon'?1.99:.39;
      this.bit('wave',x0,.116,z0,7*k,7*k,1,e.kind==='arc'?'#78e6fd':'#f7d89b',0,0,0,0,.355,0);
      this.bit('glow',x0,y0+.51,z0,9*k,9*k,1,e.kind==='arc'?'#388eff':'#ff9e19',0,4,0,0,.47,0);
      for(let i=0;i<27;i++){
        let s=k*(.32+rand()*.877),a=rand()*tau;
        const blue=e.kind==='arc';
        this.bit('glint',x0+Math.cos(a)*k,y0+rand()*k,z0+Math.sin(a)*k,s,s*1.2,s,
          select(blue?['#d4fffe','#6adeff','#3387ff']:['#ff5b14','#ffb512','#ffe970','#ed4119','#fff7be'],rand),
          Math.cos(a)*k*6,rand()*k*10+1,Math.sin(a)*k*6,9,.21+rand()*.32,7);
        if(i%3===0)this.bit('glow',x0+Math.cos(a)*k,y0+.52,z0+Math.sin(a)*k,5*s,5*s,1,blue?'#29c0ff':'#fa6a1a',Math.cos(a)*4,rand()*7,Math.sin(a)*4,0,.32+rand()*.25,4);
      }
      if(big){
        this.spark(x,z,92,1.06);
        this.scatter('rubble',metal,23,x,z,1.26,.281,12.44);
        for(let i=0;i<14;i++)this.dust(x+rand()*3-1.5,z+rand()*3-1.5,2.1+rand()*1.73,.54+rand()*2.69,true);
      }
    }
    if(e.kind==='boost'||e.kind==='release'){
      for(let s of [-1,1]){
        const p=spot(g.car,-2,s);
        this.dust(p.x,p.z,1.66);this.spark(p.x,p.z,8,.23,-g.car.vx*.2,-g.car.vz*.2);
      }
    }
  }
  step(g){
    this.tick++;
    if(g.mission.state==='sail'){this.animate();return}
    let b=g.car;
    for(let s of [-1,1]){
      const p=spot(b,-1.6,s*.88);
      const slip=(g.slip||g.rush>.39||b.impact>.67)&&b.y<.18;
      this.trails.trace(1+s,p,.245,slip,b.a);
      if(slip&&this.tick%4===0)this.dust(p.x,p.z,.773,.128);
    }
    for(let b of g.cars)if(b.active&&!b.alive&&Math.abs(b.x-g.car.x)<36&&Math.abs(b.z-g.car.z)<36){
      if(this.tick%14===0)this.dust(b.x,b.z,1.23,.98+b.y,true);
      if(b.y<.35&&this.tick%6===0&&(b.age<1.3||b===g.tow))this.spark(b.x,b.z,3,.163,-b.vx*.18,-b.vz*.18);
    }
    if(g.hp<g.maxHp*.38&&this.tick%9===0){
      const p=spot(b,1.92,.37);this.dust(p.x,p.z,.82,b.y+1.33,true)
    }
    for(let i=this.sprays.length-1;i>=0;i--){
      let j=this.sprays[i];j.age+=dt;
      if(j.age>5){this.sprays.splice(i,1);continue}
      if(this.tick%2)continue;
      const r=this.seed,a=r()*tau,s=r()*.71;
      this.bit('glint',j.x,.3,j.z,.113,.351,.114,r()<.5?'#88cced':'#d6f8ff',s*Math.sin(a),8+r()*4,s*Math.cos(a),4,1.3,16);
    }
    this.animate();
  }
}
const up=v(0,1,0);
function align(mesh,start,end){
  const a=end.clone().sub(start);
  mesh.position.copy(start).lerp(end,.5);mesh.scale.y=a.length();
  mesh.quaternion.setFromUnitVectors(up,a.normalize())
}
class Signals{
  constructor(scene){
    this.air=new AirSignal(scene);
    const color=0xff4521;
    const group=new T.Group();
    const circle=(r1,r2,y,opacity)=>{
      const m=new T.Mesh(new T.RingGeometry(r1,r2,48),new T.MeshBasicMaterial({color,depthWrite:false,transparent:true,opacity}));
      m.rotation.x=-PI/2;m.position.y=y;group.add(m);return m;
    };
    const fill=circle(0,1,.07,.26),outer=circle(.944,1,.083,.94),inner=circle(.947,1,.094,.76);
    const bar=new T.Mesh(new T.BoxGeometry(.04,.011,.57),new T.MeshBasicMaterial({color:0xfffbd3}));
    bar.position.y=.112;group.add(bar);const bar2=bar.clone();bar2.rotation.y=PI/2;group.add(bar2);
    this.shell={group,inner,fill,outer};scene.add(group);
    this.beam=new T.Mesh(new T.CylinderGeometry(.142,3.38,1,19,1,true),new T.MeshBasicMaterial({
      transparent:true,opacity:.16,color:0xbeebfe,depthWrite:false,blending:T.AdditiveBlending}));
    scene.add(this.beam);
  }
  draw(g,cam,state){
    const {group,inner,fill}=this.shell,m=g.tank.activeShot;
    group.visible=!!m&&g.tank.active&&g.tank.alive;
    if(group.visible){
      group.position.set(m.x,0,m.z);group.scale.set(m.r,1,m.r);
      inner.scale.setScalar(clamp(m.left/1.5));
      fill.material.opacity=.21+.12*clamp(1-m.left);
    }
    const h=g.heli;
    this.beam.visible=h.active&&g.skyhook.lights&&!g.done&&g.mission.state!=='sail'&&g.t-g.mission.empAt>1.28;
    this.air.draw(this.beam.visible&&!h.mark?.claw&&h.mark,g.t,g.car,state);
    if(this.beam.visible){
      const mark=h.mark?.phase!=='live'&&h.mark;
      const to=mark||g.car;
      align(this.beam,v(to.x,0,to.z),v(h.x+1.8*Math.cos(h.a),h.y+.22,h.z+1.8*Math.sin(h.a)));
      this.beam.material.color.setHex(mark?.claw?0xff6a30:mark?.phase==='locked'?0xffc346:0x78e2ff);
      this.beam.material.opacity=mark?.285:.14;
    }
  }
}
