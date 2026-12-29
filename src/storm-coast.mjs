import {T,Model,canvas,tex,sign,PI,tau} from './kit.mjs';
import {randomStream} from './drive.mjs';

const steel='#59788c',paper='#daebe6',ink='#193248',red='#ff502a',aqua='#84ffff',sun='#ffb13b';
const xs=[-132,-68,0,68,132],zs=[-104,-52,0,52,104];
function wet(map){
  const c=canvas(3080,2540),rand=randomStream(1415);
  c.scale(10,10);c.translate(154,127);
  function paint(x,z,w,h,color){
    c.fillStyle=color;c.fillRect(x-w/2,z-h/2,w,h);
  }
  paint(0,0,308,254,'#324e61');
  for(let x=-150;x<=154;x+=7)for(let z=-126;z<130;z+=7)
    paint(x,z,6.93,6.93,rand()>.5?'#597885':'#668192');
  for(const x of xs)paint(x,0,17,254,'#334660');
  for(const z of zs)paint(0,z,308,17,'#334660');
  function street(len,cuts){
    for(const s of [-1,1]){
      for(let i=-len;i<len;i+=1){
        if(cuts.some(p=>Math.abs(i-p)<8.8))continue;
        paint(i,8.24*s,1.02,.18,'#e9ece6');
        paint(i,7.86*s,1.02,.09,'#9ab2c8');
        if(i%3)paint(i,.24*s,1.03,.14,'#ffc455');
        if(i%6===0)paint(i,4.2*s,2.8,.14,'#bed8db');
      }
      for(const x of cuts){
        paint(x+10*s,4.3*s,.42,7.9,'#c4dbd9');
        for(let k=0;k<7;k++)paint(x+12*s,(k+1)*s,2.1,.58,'#a2bdc4');
      }
    }
  }
  for(const x of xs){
    c.save();c.translate(x,0);c.rotate(PI/2);street(127,zs);c.restore();
  }
  for(const z of zs){
    c.save();c.translate(0,z);street(154,xs);c.restore();
  }
  for(const b of map.solids){
    paint(b.x,b.z,b.w+1.7,b.d+1.7,'#304653');
    paint(b.x,b.z,b.w+1.4,b.d+1.4,'#56737e');
    paint(b.x,b.z,b.w+.48,b.d+.48,'#183342');
  }
  for(let i=0;i<48000;i++){
    const x=rand()*308-154,z=rand()*254-127;
    paint(x,z,rand()*.76+.14,rand()*.15+.052,rand()>.5?'#9aeefd1f':'#1226304a');
  }
  // Wet asphalt stretches the harbour lights into broken streaks.
  for(const s of [-1,1])for(let i=-7;i<=7;i++){
    const x=i*22+s*5;
    for(let j=0;j<126;j++){
      const u=rand();
      paint(x+(rand()-.5)*u*7,-126+u*22,.24+rand()*2,.08+rand()*.17,
        s<0?'#ffd26a53':'#6afaff77');
    }
  }
  for(const p of map.props)if(p.type==='pole'){
    c.save();c.translate(p.x,p.z);c.rotate(p.a);
    const shade=c.createRadialGradient(0,3,0,0,3,6);
    shade.addColorStop(0,'#ffab4152');shade.addColorStop(1,'#ffab4100');
    paint(0,3,12,12,shade);
    for(let j=0;j<40;j++)
      paint((rand()-.5)*1.73,rand()*8,.27+rand()*.86,.07+rand()*.13,'#ffd97c46');
    c.restore();
  }
  for(const x of xs)for(const z of zs)for(let i=0;i<4;i++){
    c.save();c.translate(x,z);c.rotate(i*PI/2);
    for(let j=0;j<9;j++){
      c.beginPath();c.arc(8.5,8.5,4+rand()*8,PI,PI*1.5);
      c.lineWidth=.16+rand()*.26;c.strokeStyle='#091b2a24';c.stroke();
    }
    c.restore();
  }
  for(const s of [-1,1])for(let i=-150;i<152;i+=2.5){
    paint(i,s*124,1.25,1,i%5?'#efb43d':'#1b2938');
    if(Math.abs(i)<125)paint(s*151,i,1,1.25,i%5?'#eb9a2f':'#182d39');
  }
  for(const s of [-1,1])for(const x of [-106,-53,0,53,106]){
    c.save();c.translate(x,118*s);c.rotate(s<0?0:PI);
    if(x||s<0){
      c.font='900 3.5px sans-serif';c.fillStyle='#ece6c3';c.textAlign='center';
      c.fillText(x?'Ⅴ    南 湾 防 潮 堤':'泄 洪 区',0,0);
    }
    c.restore();
  }
  const mapTex=tex(c.canvas);
  const mesh=new T.Mesh(new T.PlaneGeometry(308,254),new T.MeshLambertMaterial({
    map:mapTex,emissiveMap:mapTex,emissive:0xffffff,emissiveIntensity:.28}));
  mesh.rotation.x=-PI/2;mesh.receiveShadow=true;return mesh;
}
function station(b){
  const m=new Model(),{w,d,h}=b;
  if(b.kind==='tank'){
    const r=w*.49;
    m.cylinder(0,h*.46,0,r,h*.92,paper,20);
    m.cylinder(0,h*.96,0,r,h*.08,steel,20,0,.52);
    for(const f of [.05,.49,.53,.88])m.cylinder(0,h*f,0,r+.11,h*.054,f===.49||f===.53?red:ink,20);
    m.cylinder(0,h,0,1.7,.4,ink,14);
    for(const s of [-1,1]){
      m.box(s*.51,h*.5,r,.12,h,.18,steel);
      m.glow(s*r*.72,h*.93,s*r*.72,.3,.29,.3,sun);
    }
    for(let y=.4;y<h;y+=.57)m.box(0,y,r+.1,1.1,.09,.12,ink);
  }else if(b.kind==='tower'){
    m.cylinder(0,1.5,0,w*.5,3,ink,10);
    for(let i=0;i<5;i++)m.cylinder(0,h*(i+.5)*.16,0,4.6-i*.38,.163*h,i%2?paper:red,12,0,.91);
    m.cylinder(0,h*.8,0,4,.68,steel,12);
    m.cylinder(0,h*.88,0,2.5,h*.15,ink,12);
    for(let i=0;i<12;i++)m.at(0,0,0,i*PI/6,()=>{
      m.glow(0,h*.88,2.43,1.14,2,.11,'#fff7ce');
      m.box(0,h*.84,3.8,.12,1.35,.12,paper);
    });
    m.cylinder(0,h*.965,0,3.7,h*.083,red,12,0,.23);
    m.glow(0,h+.15,0,.45,.41,.45,sun);
  }else if(b.kind==='stack'){
    for(let i=0;i<2;i++)for(let j=0;j<2;j++){
      const y=h*(.25+i*.5),x=w*(j?-.25:.25);
      m.box(x,y,0,w*.49,h*.49,d,[red,steel,'#4279b8','#eca024'][(i+j*2+(b.x>0?1:0))%4]);
      for(const s of [-1,1]){
        m.box(x,y,s*d/2,w*.45,h*.41,.11,ink);
        m.box(x,y,s*(d/2+.07),w*.41,h*.38,.1,steel);
        for(const u of [-1,1])m.box(x+u*.61,y,s*(d/2+.17),.076,h*.4,.1,paper);
      }
      for(let z=-d/2+1;z<d/2;z+=1.6)m.box(x*2,y,z,.2,h*.46,.17,ink);
    }
  }else{
    const office=b.kind==='control',wall=office?steel:'#a1c4ca';
    m.box(0,h*.48,0,w,h*.96,d,wall,0,.32);
    m.box(0,h*.96,0,w+.25,h*.081,d+.25,ink);
    m.box(0,h*.1,0,w+.14,h*.2,d+.14,ink);
    m.box(0,h*.74,0,w+.27,.72,d+.27,red);
    m.box(0,h+.17,0,w*.45,.34,d*.43,steel);
    for(const s of [-1,1]){
      m.box(w*.35*s,h+.62,0,3.6,1.24,d*.4,steel);
      m.cylinder(w*.35*s,h+1.25,0,1.36,.23,ink,12);
      for(let i=-2;i<=2;i++)m.box(w*.35*s,h+1.41,i*.42,2.31,.12,.11,paper);
      m.box(0,h+.16,d*.46*s,w,.32,.17,red);
      for(let i=-3;i<=3;i++)m.glow(i*w*.14,h+.39,d*.46*s,.48,.18,.22,sun);
    }
    for(const s of [-1,1]){
      for(let i=-2;i<=2;i++){
        m.box(w*.204*i,2.16,s*d*.501,w*.18,4.27,.21,steel);
        m.glow(w*.204*i,3.96,s*(d*.5+.14),w*.16,.16,.11,i%2?sun:aqua);
        for(let j=1;j<=4;j++)m.box(w*.204*i,.7*j,s*(d*.5+.14),w*.17,.095,.1,ink);
      }
      m.box(0,h*.77,s*(d*.5+.13),w*.71,2.8,.31,ink);
      m.decal(0,h*.77,s*(d*.5+.31),w*.68,2.62,sign(b.label,'#122838','#c0ffff','',{ratio:4.8}),s<0?PI:0);
      for(let i=-3;i<=3;i++){
        m.box(s*w*.5,h*.5,d*.142*i,.31,h,.35,ink);
        for(const y of office?[.38,.57,.83]:[.62]){
          m.glow(s*(w*.5+.03),h*y,d*.142*i+.48,.1,1.15,d*.103,i%3?'#ffba4a':'#f9e9bd');
        }
      }
      for(const t of [-1,1])m.glow(s*(w/2-.5),h+.25,t*(d/2-.5),.34,.39,.34,red);
    }
  }
  const obj=m.pack();obj.position.set(b.x,0,b.z);return {...b,obj};
}

function coast(){
  const m=new Model(),rng=randomStream(8971);
  m.box(0,-2.62,0,308,5.21,254,ink);
  m.box(0,-3.3,0,760,.2,720,'#1c5367');
  for(const s of [-1,1]){
    for(const [x,z,a,n] of [[154*s,0,PI/2,21],[0,127*s,0,25]]){
      m.at(x,0,z,a,()=>{
        for(let i=-n;i<=n;i++){
          m.box(i*6,.51,0,5.98,1.02,.52,steel);
          m.box(i*6,1.06,0,5.98,.2,.61,i%2?paper:ink);
          m.glow(i*6,1.23,0,1,.15,.5,i%4?aqua:sun);
          m.box(i*6,1.56,0,.12,.84,.12,ink);
          m.box(i*6,1.86,0,6,.063,.09,steel);
        }
      });
    }
    for(let i=0;i<430;i++){
      const z=rng()*354-177,x=(156+rng()*68)*s;
      m.box(x,-3.01,z,1+rng()*7,.09,.16+rng()*.52,rng()>.4?'#3a9ea6':paper,rng()*.27);
      m.box(z,-3.02,s*(129+rng()*34),rng()*8+.5,.12,.28,'#42a1b1',rng()*.21);
    }
    for(let i=-12;i<=12;i++){
      m.rock(s*(185+rng()*22),-4,i*12,11,7+rng()*8,10,steel,rng()*4,1);
    }
  }
  // The spillway shields the north wall. Sluices sit behind the parapet.
  for(let j=-7;j<=7;j++)m.at(j*22,0,-144,0,()=>{
    m.box(0,6,0,22,20,7,steel);
    m.box(0,16,0,22,2,9,ink);
    m.box(0,17.5,0,21.8,.8,9,red);
    m.box(-11,9,4,5,25,10,steel);
    for(const s of [-1,1]){
      m.box(-11+s*1.9,10,9,.5,24,.5,paper);
      m.glow(-11+s*1.9,20,9.35,.18,2,.2,sun);
    }
    m.box(-11,22,4,6,1.2,11,ink);
    m.glow(-11,23,4,.49,.61,.52,red);
    m.box(0,9,4,16.7,9,1,ink);
    for(let i=0;i<5;i++)m.box(0,9+i,4.64,16,.81,.51,'#63849c');
    m.glow(0,15.5,4.7,12,.25,.25,j%2?sun:aqua);
    for(const s of [-1,1]){
      m.box(6.2*s,16.78,4.79,1.85,.87,.64,ink);
      m.glow(6.2*s,16.78,5.19,1.61,.61,.21,'#ffe791');
      m.film(s*6.2,10.5,5.33,2.75,11.98,sun,.083);
    }
    for(let i=0;i<6;i++)m.glow(-11,2.5+1.21*i,9.07,3.72,.43,.17,i%2?'#ffa035':'#eeeac3');
    m.box(0,1.16,7.44,16.6,12,.46,'#419cbf',[-.52,0,0]);
  });
  m.box(0,18.8,-134.3,25,4.64,.95,ink);
  m.decal(0,18.8,-133.77,24,4.4,sign('南湾防潮大坝','#142e40','#bffff8','NANWAN  •  05',{ratio:6}));
  for(const s of [-1,1]){
    m.box(55*s,26,-140,9,7,11,steel);
    for(let i=-2;i<=2;i++){
      m.glow(s*55+i*1.72,27,-134.43,1.35,2,.12,sun);
      m.glow(s*55-s*4.54,27,-140+i*1.92,.11,2,1.57,sun);
    }
    m.box(55*s,29.6,-140,10,.58,12,red);
    m.pipe([55*s,30,-140],[55*s,36,-140],.23,paper);
    m.glow(55*s,36,-140,.68,.61,.68,red);
  }
  return m.pack(false,true);
}
function blades(){
  const m=new Model();
  for(let i=0;i<3;i++)m.at(0,0,0,[0,0,i*tau/3],()=>{
    m.face([[-.42,0,0],[-1.18,4,0],[.33,14,0],[.51,14,0],[.62,3,0],[.27,0,0]],paper,true);
    m.box(.33,13,0,.56,1.23,.27,red,[0,0,-.085]);
  });
  m.rock(0,0,.4,1.4,1.4,1.1,paper);return m.pack(false);
}
function flood(){
  const m=new Model(),r=randomStream(15);
  for(let j=-7;j<=7;j++){
    for(let i=0;i<15;i++){
      const x=j*22+(r()-.5)*16;
      const y=r()*5;
      m.glow(x,y,-.59*y,.19+r()*.48,.4+r()*1.8,.11,i%2?'#63bddb':'#a8e8ed',[-.52,0,0]);
    }
  }
  return m.pack(false,false);
}
function bolt(){
  const m=new Model(),r=randomStream(8983);
  let x=0;
  for(let i=0;i<13;i++){
    const y=i*4,n=x+(r()-.46)*6;
    m.glow((x+n)*.5,y+2,0,.22,Math.hypot(4,n-x)+.08,.24,'#bcfaff',[0,0,-Math.atan2(n-x,4)]);
    if(i===6||i===9)m.glow(x-4,y-5,0,.14,13,.14,'#b1e1ff',[0,0,-.65]);
    x=n;
  }
  return m.pack(false,false);
}
function lamps(root){
  const g=canvas(64,64),rad=g.createRadialGradient(32,32,0,32,32,32);
  rad.addColorStop(0,'#ffffff');rad.addColorStop(.1,'#ffffffb6');
  rad.addColorStop(.36,'#ffffff58');rad.addColorStop(1,'#ffffff00');
  g.fillStyle=rad;g.fillRect(0,0,64,64);
  const mat=new T.MeshBasicMaterial({map:tex(g.canvas),blending:T.AdditiveBlending,transparent:true,
    fog:false,opacity:.81,depthWrite:false});
  const pool=new T.InstancedMesh(new T.PlaneGeometry(),mat,124),points=[];
  const add=(x,y,z,r,c)=>points.push({x,y,z,r,c:new T.Color(c)});
  for(let i=-7;i<=7;i++){
    add(22*i-11,23.11,-140,5.2,red);
    for(const s of [-1,1])add(22*i+s*6.2,16.7,-138.62,6.8,sun);
    for(const s of [-1,1])add(22*i,1.34,126.5*s,4.2,i%2?sun:aqua);
  }
  for(const s of [-1,1]){
    add(s*55,36.36,-140,6,red);
    for(const b of [-1,1])for(let i=0;i<7;i++)add(b*153.7,1.37,s*(i+.5)*18,4.6,i%2?sun:aqua);
  }
  const transform=new T.Object3D();
  pool.frustumCulled=false;root.add(pool);
  return (cam,state)=>{
    pool.count=0;pool.visible=!state.low;
    if(state.low)return;
    transform.quaternion.copy(cam.quaternion);
    for(const p of points){
      const d=Math.hypot(cam.position.x-p.x,cam.position.z-p.z);
      if(d>195)continue;
      transform.position.set(p.x,p.y,p.z);
      transform.scale.setScalar(p.r*(1+d*.005));transform.updateMatrix();
      pool.setMatrixAt(pool.count,transform.matrix);pool.setColorAt(pool.count++,p.c);
    }
    pool.instanceMatrix.needsUpdate=true;
    if(pool.instanceColor)pool.instanceColor.needsUpdate=true;
  };
}
export class Dam{
  constructor(parent,map){
    const root=new T.Group();
    root.add(wet(map),coast());parent.add(root);
    this.lamps=lamps(root);
    this.blocks=map.solids.map(b=>station(b));
    const haze=new T.ConeGeometry(2.6,30,16,1,true);
    haze.translate(0,-15,0);
    const beam=new T.MeshBasicMaterial({color:0xfff4b8,opacity:.096,transparent:true,
      side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending});
    this.beacons=[];
    for(const b of this.blocks){
      root.add(b.obj);
      if(b.kind!=='tower')continue;
      const rotor=new T.Group(),lamp=new T.Mesh(haze,beam);
      lamp.rotation.z=1.41;rotor.position.y=.88*b.h;rotor.add(lamp);
      b.obj.add(rotor);this.beacons.push(rotor);
    }
    const mount=new Model(),prop=blades();
    this.wind=[];
    for(const s of [-1,1])for(const z of [-112,-54,7,67,114]){
      const x=s*167;
      mount.cylinder(x,13,z,1.36,36,paper,10,0,.52);
      mount.cylinder(x,5,z,1.45,1.15,red);
      mount.box(x,31,z,3.5,2.5,2.4,paper);
      mount.glow(x,32.4,z,.51,.24,.51,red);
      const obj=prop.clone();obj.position.set(x-1.93*s,31,z+1.1);
      obj.rotation.order='YXZ';obj.rotation.y=-s*1.22;root.add(obj);this.wind.push(obj);
    }
    root.add(mount.pack(false));
    this.water=[flood(),flood()];
    this.lightning=bolt();
    root.add(...this.water,this.lightning);
  }
  draw(g,state,cam){
    const t=g.t;
    this.lamps(cam,state);
    this.beacons.forEach((o,i)=>{
      o.rotation.y=t*.61+i*2.7;o.visible=!state.low;
    });
    this.wind.forEach((o,i)=>o.rotation.z=t*1.4+i*3.16);
    this.water.forEach((o,i)=>{
      const y=3.1-((t*9)%5)+i*5;
      o.position.set(0,y,-135.34-.59*y);
    });
    const p=t%8.87;
    this.lightning.visible=state.flash&&!state.steady&&p<.23;
    if(this.lightning.visible){
      this.lightning.position.set(g.car.x+Math.cos(g.car.a)*49,14,g.car.z+Math.sin(g.car.a)*49);
      this.lightning.rotation.y=-g.car.a+PI/2;
    }
  }
}
