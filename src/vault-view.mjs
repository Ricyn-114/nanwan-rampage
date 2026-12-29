import {T,Model,PI,tau,canvas,tex,shadow,sign} from './kit.mjs';
import {clamp,ease,randomStream,spot} from './drive.mjs';
import {dish} from './base-view.mjs';

const black='#171c26',steel='#455062',chrome='#b3c8cb',wine='#661e32',red='#c93831';
const brass='#ba7638',gold='#ffbe43',cream='#ffe3a0',hot='#ff3c1e',blue='#6becff';
const sideAxis=[PI/2,0,0],axle=[0,0,PI/2];

function wheels(m,positions,z,r){
  for(const x of positions)for(const s of [-1,1]){
    m.cylinder(x,r,s*z,r,r*.99,'#151b22',14,sideAxis);
    m.cylinder(x,r,s*(z+r*.41),r*.82,r*.24,black,14,sideAxis);
    m.cylinder(x,r,s*(z+r*.54),r*.58,r*.12,chrome,10,sideAxis);
    m.cylinder(x,r,s*(z+r*.62),r*.45,r*.05,steel,10,sideAxis);
    m.cylinder(x,r,s*(z+r*.68),r*.23,r*.13,brass,6,sideAxis);
    for(let i=0;i<6;i++){
      const a=i*PI/3;
      m.cylinder(x+r*.34*Math.cos(a),r+r*.34*Math.sin(a),s*(z+r*.66),.038,.05,chrome,5,sideAxis);
    }
  }
}

// The truck is built around an octagonal vault, with two removable
// saddles protecting its sides. +x is forward. The door faces the chase.
function carrier(){
  const m=new Model();
  wheels(m,[-4,-2.57,-1.14,.29,2.23,3.72],1.51,.69);
  m.box(.04,.83,0,9.36,.89,2.7,black);
  m.box(.04,1.31,0,9.6,.28,3.58,steel);
  m.cylinder(-1.35,2.46,0,1.68,5.94,black,8,axle);
  m.cylinder(-1.38,2.46,0,1.62,6.09,brass,8,axle);
  for(let i=0;i<8;i++){
    m.at(-1.37,2.46,0,[(i+.5)*PI/4,0,0],p=>{
      p.box(0,1.53,0,5.84,.115,1.15,steel);
      p.box(-.15,1.61,0,5.26,.07,.93,black);
      for(let j=0;j<10;j++)p.box(-2.27+j*.48,1.662,0,.38,.05,.64,j%3?brass:gold);
    });
  }
  for(const x of [-4.28,-1.41,1.44]){
    m.cylinder(x,2.46,0,1.77,.32,wine,8,axle);
    m.cylinder(x+.12,2.46,0,1.8,.08,brass,8,axle);
  }
  m.cylinder(-4.52,2.46,0,1.52,.35,black,16,axle);
  m.cylinder(-4.68,2.46,0,1.27,.09,brass,16,axle);
  m.cylinder(-4.75,2.46,0,1.18,.08,black,16,axle);
  for(let j=0;j<3;j++)for(let i=0;i<3;i++){
    m.glow(-4.79,2.04+j*.4,(i-1)*.53,.24,.36,.48,j%2?'#ffbb31':'#fff07d');
  }
  // Faceted cab, split windscreen and road-scraping bull bar.
  m.box(3.22,1.84,0,2.89,1.02,3.56,wine);
  m.box(3.06,2.66,0,2.48,.97,3.22,black);
  m.box(2.92,3.29,0,2.58,.24,3.55,red);
  m.box(4.16,3.21,0,.43,.17,3.64,brass);
  m.box(4.29,2.67,0,.34,1.1,3.15,'#244155',[0,0,.38]);
  m.box(4.5,2.66,0,.11,1.11,.13,steel,[0,0,.38]);
  m.box(4.67,1.84,0,.23,.91,2.07,black);
  for(let i=0;i<5;i++)m.box(4.82,1.49+i*.17,0,.1,.067,2.11,chrome);
  m.box(4.86,.92,0,.44,.9,3.86,steel,[0,0,-.18]);
  m.box(5.11,.62,0,.17,.19,3.92,brass);
  m.box(-4.83,.85,0,.47,.67,3.82,steel);
  m.box(-5.09,.84,0,.087,.4,3.7,black);
  for(let i=-4;i<=4;i++)m.box(-5.15,.85,i*.39,.06,.43,.18,gold,[.47,0,0]);
  for(const s of [-1,1]){
    m.box(0,1.42,s*1.76,9.26,.23,.32,brass);
    m.box(3.11,2.69,s*1.63,1.92,.69,.075,'#2e4a57');
    m.box(3.29,2.69,s*1.69,.12,.84,.12,brass);
    m.box(3.26,1.96,s*1.81,1.84,.56,.1,red);
    m.box(3.27,2.13,s*1.88,1.71,.092,.034,cream);
    m.pipe([4,2.99,s*1.62],[4,2.88,s*2],.066,chrome);
    m.box(4,2.77,s*2,.17,.44,.29,black);
    m.cylinder(1.83,2.89,s*1.73,.165,2.74,steel,9);
    m.cylinder(1.83,4.21,s*1.73,.203,.27,brass,9);
    m.cylinder(1.83,4.36,s*1.73,.13,.04,black,9);
    for(const x of [2.14,3.64])m.glow(x,3.43,s*1.37,.39,.12,.18,hot);
    m.glow(4.74,1.91,s*1.41,.16,.33,.69,'#fffdda');
    m.box(-4.57,2.21,s*1.61,.49,1.85,.43,wine);
    for(let j=0;j<3;j++)m.glow(-4.84,1.47+j*.27,s*1.62,.08,.17,.34,hot);
    m.glow(-4.84,2.29,s*1.62,.06,.09,.34,cream);
    m.pipe([-4.15,1.54,s*1.9],[1.38,1.54,s*1.9],.083,chrome);
  }
  return m.pack();
}

function saddle(index,s){
  const m=new Model(),paint=index===0?red:wine;
  m.box(0,0,0,2.74,1.73,.3,wine);
  m.box(.02,.03,s*.13,2.56,1.54,.22,paint);
  m.box(0,.96,-s*.4,2.73,.27,1.33,paint,[s*.66,0,0]);
  m.box(0,1.34,-s*1.34,2.73,.26,1.04,paint);
  m.box(0,1.47,-s*1.48,2.06,.09,.68,black);
  for(let i=-2;i<=2;i++)m.box(i*.37,1.53,-s*1.48,.19,.052,.56,brass,s*.42);
  for(const x of [-1.17,1.17]){
    m.box(x,.01,s*.22,.2,1.76,.17,brass);
    m.box(x,.96,-s*.31,.2,.38,1.54,brass,[s*.66,0,0]);
    for(const y of [-.71,.64])m.cylinder(x,y,s*.34,.071,.09,cream,6,sideAxis);
  }
  m.box(0,-.63,s*.25,2.18,.12,.06,gold);
  m.decal(0,.07,s*.26,2,.85,sign(index?'金 库':'南 湾',index?wine:red,cream,
    index?'VAULT  09':'NANWAN',{ratio:2.42,outline:false}),s<0?PI:0);
  m.glow(-1.4,.47,s*.01,.1,.23,.4,'#ff983c');
  return m.pack();
}
function door(){
  const m=new Model();
  for(const [x,r,c] of [[0,1.33,gold],[-.11,1.22,steel],[-.18,1.02,black],[-.26,.82,brass],[-.34,.71,wine]]){
    m.cylinder(x,0,0,r,.13,c,16,axle);
  }
  for(let i=0;i<12;i++)m.at(0,0,0,[i*PI/6,0,0],p=>{
    p.glow(-.207,1.12,0,.083,.16,.115,i%3?cream:gold);
    if(i%4===0){
      p.box(-.45,.51,0,.15,.85,.14,chrome);
      p.cylinder(-.5,.91,0,.14,.28,cream,8,axle);
    }
  });
  m.cylinder(-.45,0,0,.34,.35,gold,10,axle);
  m.cylinder(-.66,0,0,.23,.09,black,8,axle);
  return m.pack();
}
function latch(s){
  const m=new Model();
  m.box(0,0,0,.21,.43,1.18,steel);
  m.box(-.11,0,0,.12,.25,1.18,brass);
  m.glow(-.18,0,0,.043,.13,.98,cream);
  m.cylinder(-.04,0,s*.55,.32,.46,wine,8,axle);
  m.cylinder(-.31,0,s*.55,.16,.09,gold,6,axle);
  return m.pack();
}
function turret(){
  const m=new Model();
  m.cylinder(0,0,0,.77,.28,black,12);
  m.cylinder(0,.17,0,.68,.14,brass,12);
  for(const s of [-1,1]){
    m.box(0,.43,s*.53,1.61,.57,.72,wine,[0,0,.37]);
    m.box(.7,.69,s*.53,.26,.68,.82,steel,[0,0,.37]);
    m.glow(.84,.76,s*.53,.09,.38,.51,hot,[0,0,.37]);
    m.box(-.38,.66,s*.53,.44,.17,.42,red,[0,0,.37]);
  }
  return m.pack();
}

function escort(gilded=false){
  const m=new Model();
  const paint=gilded?gold:red,lamps=gilded?'#fff891':blue;
  wheels(m,[-2.04,-.79,1.72],.98,.57);
  m.box(-.07,.74,0,5.24,.6,2.23,black);
  m.box(-.24,1.22,0,4.9,.63,2.39,wine);
  m.box(-.58,1.81,0,2.57,.74,1.97,'#213e4c');
  m.box(-.68,2.21,0,2.65,.19,2.1,paint);
  m.box(.81,1.78,0,.29,.94,2.03,steel,[0,0,.59]);
  m.box(.87,1.76,0,.23,.68,1.94,'#294857',[0,0,.59]);
  m.box(1.51,1.55,0,1.43,.23,2.18,paint,[0,0,-.13]);
  m.box(-2.36,1.71,0,.51,.61,2.24,steel);
  m.box(-2.59,1.81,0,.23,.85,2.53,black);
  m.box(-.7,2.37,0,.53,.24,1.81,black);
  m.glow(-.7,2.49,0,.32,.15,1.76,lamps);
  if(gilded){
    m.cylinder(-1.63,2.36,0,.53,.14,brass,12);
    m.cylinder(-1.63,2.49,0,.47,.16,gold,12);
    m.box(-1.63,2.58,0,.29,.08,.29,black);
  }
  for(const s of [-1,1]){
    m.box(.06,1.81,s*.99,.2,.74,.09,brass);
    m.box(-.36,1.33,s*1.21,4.39,.41,.09,paint);
    m.glow(-.4,1.33,s*1.28,3.71,.1,.053,lamps);
    m.box(2.47,.79,s*.75,.35,1.22,1.71,gilded?gold:steel,[0,-s*.36,.34]);
    m.box(2.74,.34,s*.75,.36,.27,1.81,chrome,-s*.36);
    m.glow(2.61,1,s*.71,.13,.16,1.68,lamps,[0,-s*.36,.34]);
    m.pipe([-2.08,1.96,s*1.05],[-1.73,2.76,s*1.05],.085,chrome);
    m.glow(-2.74,1.24,s*.86,.13,.19,.49,hot);
    for(let i=0;i<2;i++)m.glow(-2.73,1.8,s*(.33+i*.46),.07,.56,.23,lamps,[s*.53,0,0]);
  }
  return m.pack();
}

function paintedZone(round){
  const w=512,h=round?512:192,g=canvas(w,h);
  g.fillStyle='#b00420a1';g.strokeStyle='#ff391f';g.lineWidth=13;
  g.beginPath();
  if(round)g.arc(256,256,249,0,tau);
  else g.rect(6,6,w-12,h-12);
  g.fill();g.stroke();g.clip();
  g.fillStyle='#ff5c465f';
  for(let x=-h;x<w;x+=48){
    g.beginPath();g.moveTo(x,h);g.lineTo(x+22,h);
    g.lineTo(x+22+h,0);g.lineTo(x+h,0);g.fill();
  }
  g.strokeStyle='#fff2c7';g.lineWidth=6;
  if(round){
    g.translate(256,256);
    g.beginPath();g.arc(0,0,232,0,tau);g.stroke();
    for(let i=0;i<4;i++){
      g.lineWidth=11;g.beginPath();g.moveTo(0,58);g.lineTo(0,239);g.stroke();
      g.beginPath();g.moveTo(-33,168);g.lineTo(0,132);g.lineTo(33,168);g.stroke();
      g.rotate(PI/2);
    }
  }else{
    g.strokeRect(6,11,w-12,h-22);
    for(let i=44;i<498;i+=76){
      g.lineWidth=12;g.beginPath();g.moveTo(i,50);g.lineTo(i+24,96);g.lineTo(i,142);g.stroke();
    }
  }
  const mesh=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    map:tex(g.canvas),transparent:true,depthWrite:false
  }));
  mesh.rotation.x=-PI/2;mesh.renderOrder=3;
  return mesh;
}
function warning(round){
  const root=new T.Group(),zone=paintedZone(round);
  const indicator=new T.Mesh(round?new T.RingGeometry(.9,1,40):new T.PlaneGeometry(.43,1),
    new T.MeshBasicMaterial({color:0xffee87,transparent:true,depthWrite:false,side:T.DoubleSide}));
  indicator.renderOrder=4;indicator.rotation.x=-PI/2;indicator.position.y=.04;
  const m=new Model();
  if(round){
    m.cylinder(0,0,0,.31,1.23,steel,8);
    m.cylinder(0,-.83,0,.04,.56,red,8,0,7.5);
    m.glow(0,.21,0,.38,2.27,.38,'#ff9b37');
    m.glow(0,1.38,0,.13,1.7,.13,cream);
  }else{
    for(const s of [-1,1]){
      m.glow(0,.41,s*.24,.62,.33,.56,hot,-s*.34);
      m.glow(.19,.67,s*.24,.56,.28,.56,cream,-s*.34);
    }
  }
  const projectile=m.pack(false,false);
  root.add(zone,indicator,projectile);
  return {root,zone,indicator,projectile};
}

function signals(warnings,m,state,t){
  const {shot,fired}=m,attack=shot||(fired&&t-fired.end<.38?fired:null);
  for(const [i,obj] of warnings.entries()){
    const {root,zone,indicator,projectile}=obj;
    const active=i===4?m.intercept:i===3?attack?.fork:attack;
    const wave=i===0||i>2;
    root.visible=!!active&&(wave?active.mode==='wave':!!active.targets[i-1]);
    if(!root.visible)continue;
    const u=clamp((t-active.start)/(active.end-active.start)),end=clamp((t-active.end)/.38);
    const flash=state.flash&&!state.steady;
    zone.material.opacity=(1-end)*(flash?.82+.18*Math.cos(u*PI*4):.91);
    indicator.visible=t<active.end;
    if(wave){
      const {a,width,length}=active;
      root.rotation.y=-a;
      root.position.set(active.x,.146+i*.003,active.z);
      zone.position.x=length/2;zone.scale.set(length,width,1);
      indicator.position.x=u*length;indicator.scale.y=width;
      projectile.visible=i!==4&&!shot;projectile.scale.set(1,1.8*(1-end),width);
      projectile.position.x=length*end;
    }else{
      const p=active.targets[i-1];
      root.position.set(p.x,.145,p.z);
      zone.scale.set(p.r*2,p.r*2,1);
      indicator.scale.setScalar(p.r*(1-.95*u));
      projectile.visible=!!shot&&u>.75;
      projectile.position.y=1+42*(1-u);
    }
  }
}

// Keep the loot airborne in one draw call. Its seed is visual only.
function ingots(){
  const bar=new Model();
  const top=[[-.31,.13,-.15],[-.31,.13,.15],[.31,.13,.15],[.31,.13,-.15]];
  const bottom=top.map(([x,y,z])=>[x*1.19,-y,z*1.41]);
  bar.face(top,'#fff89f');
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    bar.face([top[j],top[i],bottom[i],bottom[j]],['#e7810d','#ffce3a','#fc9a0b','#ffbd1e'][i]);
  }
  bar.face(bottom.reverse(),'#d67b16');
  bar.box(0,.135,0,.19,.014,.077,'#ca841c');
  const geometry=bar.pack(false,false).children[0].geometry;
  const mesh=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({vertexColors:true}),84);
  const rng=randomStream(973),pieces=[];
  for(let i=0;i<mesh.count;i++){
    const a=i*2.4,speed=3.7+rng()*10;
    pieces.push({dx:Math.cos(a)*speed,dz:Math.sin(a)*speed,dy:5+rng()*11,lag:rng()*.42});
    mesh.setColorAt(i,new T.Color([0xffc359,0xffe482,0xffffff,0xffdfcf][i%4]));
  }
  mesh.frustumCulled=false;
  const item=new T.Object3D();
  mesh.userData.draw=(m,low,age)=>{
    mesh.visible=age>=0&&age<2.92;
    if(!mesh.visible)return;
    mesh.position.set(m.breach.x,2.47+m.breach.y,m.breach.z);
    mesh.count=low?42:pieces.length;
    for(let i=0;i<mesh.count;i++){
      const {dx,dz,dy,lag}=pieces[i],t=Math.max(0,age-lag);
      const y=Math.max(-mesh.position.y+.18,t*(dy-9.05*t));
      item.position.set(dx*t,y,dz*t);
      item.rotation.set(t*dy,i+t*dx,t*dz);
      item.scale.setScalar(clamp(t*6.7)*clamp((2.39-t)*2));
      item.updateMatrix();mesh.setMatrixAt(i,item.matrix);
    }
    mesh.instanceMatrix.needsUpdate=true;
  };
  return mesh;
}

function pose(model,shadowMesh,b,lift){
  model.visible=shadowMesh.visible=b.active;
  if(!b.active)return;
  const bounce=b.impact*.081,roll=b.spin+b.roll*.47;
  model.rotation.set(roll,-b.a,b.tilt+b.pitch*.67,'YXZ');
  model.position.set(0,-lift,0).applyQuaternion(model.quaternion);
  model.position.x+=b.x;model.position.z+=b.z;
  model.position.y+=b.y+lift+bounce;
  model.scale.setScalar(b.scale);
  shadowMesh.rotation.set(-PI/2,-b.a,0,'YXZ');shadowMesh.position.set(b.x,.043,b.z);
  shadowMesh.material.opacity=.95*b.scale*clamp(1-b.y/10,.14,1);
}
function castOff(obj,b,x,y,z,t,s,spin){
  obj.visible=t<2;
  if(!obj.visible)return;
  const p=spot(b,x+2.6*t,z+s*7.4*t);
  obj.position.set(p.x,Math.max(.45,b.y+y+8.7*t-9.05*t*t),p.z);
  obj.rotation.set(t*spin,-b.a+t*s*3.8,-3.4*t,'YXZ');
  obj.scale.setScalar(clamp((2-t)*2));
}
function attach(part,parent){
  if(part.parent!==parent)parent.add(part);
  part.visible=true;part.scale.setScalar(1);part.rotation.set(0,0,0);
}

function halo(radius,color){
  const m=new Model();
  for(let j=0;j<20;j++){
    m.at(0,0,0,j*PI/10,p=>{
      p.glow(radius,.14,0,.32,.065,radius*.23,black);
      p.glow(radius,.18,0,.24,.075,radius*.21,color);
    });
  }
  return m.pack(false,false);
}
function radar(){
  const m=new Model();
  m.cylinder(0,.64,0,1.87,1.28,wine,8);
  m.cylinder(0,1.26,0,1.96,.23,brass,8);
  m.cylinder(0,1.65,0,1.48,.62,black,8);
  for(let j=0;j<8;j++)m.at(0,0,0,j*PI/4,p=>{
    p.glow(1.81,.74,0,.33,.54,.88,hot);
    p.glow(1.46,1.7,0,.18,.23,.64,cream);
    p.box(1.81,.27,0,1.26,.46,.52,steel);
  });
  const obj=m.pack(),rotor=dish(.86);
  rotor.position.y=2.03;
  obj.add(rotor,halo(3.35,gold));
  return {obj,rotor};
}
function cache(){
  const m=new Model();
  m.box(0,.53,0,2.43,.94,1.86,wine);
  m.box(0,.97,0,2.53,.19,1.92,brass);
  for(const s of [-1,1])m.box(s*.94,.52,0,.21,.98,1.93,gold);
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    m.glow(i*.72,1.23,j*.54,.68,.31,.49,j===0?'#ffda48':'#ffb220');
  }
  for(let k=0;k<2;k++)m.glow(0,1.59,(k-.5)*.64,1.23,.33,.56,'#fff68f');
  const obj=m.pack();
  obj.add(halo(2.64,gold));return obj;
}
function checkpoint(exit){
  const m=new Model(),width=exit?8.7:5.22,c=exit?'#76ffb2':hot;
  for(const s of [-1,1]){
    m.box(0,2.94,s*width,.79,5.88,.87,black);
    m.box(0,.84,s*width,1.11,1.69,1.19,steel);
    for(let j=0;j<4;j++)m.glow(0,2.23+j*.88,s*width,.86,.37,.98,c);
    for(const d of [-1,1]){
      m.decal(s*.61,5.57,0,7.25,1.28,sign(exit?'撤离通道':'军事封锁',black,c,'',{ratio:5.2}),s*PI/2);
      m.glow(s*.68,5.57,d*4.39,.14,.73,.33,c,[d*.51,0,0]);
    }
  }
  m.box(0,5.55,0,1.02,1.55,width*2+.72,black);
  m.glow(0,6.29,0,1.12,.13,width*2+.82,c);
  if(exit){
    for(let k=0;k<4;k++)for(const s of [-1,1]){
      m.glow(-k*3.7,.15,s*2.4,.63,.075,5.31,c,-s*.42);
    }
  }else{
    m.box(0,1.14,0,.71,1.47,width*2,wine);
    for(let j=-7;j<=7;j++)m.box(0,1.14,j*.68,.83,1.44,.29,cream,[.45,0,0]);
    m.glow(0,1.95,0,.89,.14,10,c);
  }
  return m.pack();
}
function flank(){
  const m=new Model();
  m.box(0,1.91,0,3.24,1.82,.44,black);
  m.glow(0,2,0,3,1.53,.49,'#f4a50b');
  m.glow(0,2,0,.33,1.42,.54,'#fff9c2');
  m.glow(0,2,0,2.46,.34,.54,'#fff9c2');
  for(const s of [-1,1])m.glow(s*1.23,3.43,0,.29,1.2,.41,gold,[0,0,-s*.49]);
  const obj=m.pack();obj.add(halo(2.2,gold));
  return obj;
}

export class VaultView{
  constructor(scene){
    const root=this.root=new T.Group();
    this.body=carrier();this.guard=escort();this.goldGuard=escort(true);
    this.shadow=shadow(14.4,6.4);this.guardShadow=shadow(8.3,4.6);
    this.turret=turret();this.door=door();this.locks=[];this.plates=[];
    this.body.add(this.turret,this.door);
    for(const s of [-1,1]){
      const bolt=latch(s);this.body.add(bolt);
      this.locks.push({s,bolt});
      for(let i=0;i<2;i++){
        const obj=saddle(i,s);
        this.plates.push({s,i,obj});this.body.add(obj);
      }
    }
    const m=new Model();
    for(let i=0;i<24;i++)m.at(0,0,0,[i*PI/12,0,0],p=>{
      p.glow(0,1.39,0,.14,.127,.27,'#ffffff');
    });
    for(const s of [-1,1]){
      m.glow(2.22,.98,s*1.43,3.21,.19,.18,'#ffffff');
      m.glow(.08,.38,s*1.61,.18,.34,.34,'#ffffff');
    }
    this.lamps=m.pack(false,false);
    this.lamps.children[0].material=this.lamps.children[0].material.clone();
    this.lamps.position.set(-4.94,2.46,0);this.body.add(this.lamps);
    this.warnings=[warning(false),warning(true),warning(true),warning(false),warning(false)];
    this.coins=ingots();
    this.radar=[radar(),radar()];
    this.caches=[cache(),cache(),cache()];
    this.gate=checkpoint(false);this.exit=checkpoint(true);
    this.lock=flank();
    root.add(...this.radar.map(r=>r.obj),...this.caches,this.gate,this.exit,this.lock);
    root.add(this.body,this.shadow,this.guard,this.goldGuard,this.guardShadow,this.coins,...this.warnings.map(o=>o.root));
    root.visible=false;scene.add(root);
  }
  draw(g,cam,state,delta,worldView){
    const m=g.mission,b=m.boss,t=g.t,age=m.breach?t-m.breach.t:-1;
    this.root.visible=true;
    for(const car of g.vans){
      const i=g.cars.indexOf(car);
      worldView.cars[i].visible=worldView.shadows[i].visible=false;
    }
    pose(this.body,this.shadow,b,2);
    this.guard.visible=this.goldGuard.visible=false;
    pose(m.guard.gold?this.goldGuard:this.guard,this.guardShadow,m.guard,1.16);
    const open=t<m.openUntil,shot=m.shot;
    this.radar.forEach(({obj,rotor},i)=>{
      const p=m.relays[i];
      obj.visible=!p.broken;obj.position.set(p.x,0,p.z);rotor.rotation.y=t*2.4+i*PI;
    });
    this.caches.forEach((obj,i)=>{
      const p=m.caches[i];
      obj.visible=!!p&&!p.taken;
      if(!obj.visible)return;
      const u=ease(age/.65);
      obj.position.set(m.breach.x+(p.x-m.breach.x)*u,4.5*Math.sin(PI*u),m.breach.z+(p.z-m.breach.z)*u);
      obj.rotation.y=t*.92+i;
    });
    this.gate.visible=m.phase==='gate';
    if(this.gate.visible){
      this.gate.position.set(m.gate.x,0,m.gate.z);
      this.gate.rotation.y=-m.gate.a;
    }
    this.exit.visible=m.phase==='runway'||m.phase==='out';
    if(this.exit.visible){
      this.exit.position.set(m.exit.x,0,m.exit.z);this.exit.rotation.y=m.exit.x<0?PI:0;
    }
    this.lock.visible=open&&b.armor<=6&&b.alive;
    if(this.lock.visible){
      const p=spot(b,-.92,m.side*2.04);
      this.lock.position.set(p.x,b.y,p.z);this.lock.rotation.y=-b.a;
    }
    const u=shot?clamp((t-shot.start)/(shot.end-shot.start)):0;
    const glow=open?0xffdb32:shot?0xff3214:b.armor<=6?0x5edeff:0xff9922;
    this.lamps.children[0].material.color.setHex(glow);
    this.lamps.visible=b.alive;
    this.turret.position.set(2.79,3.39+(shot?.24*ease(u*3):0),0);
    this.turret.rotation.y=shot?b.a-shot.a:PI;
    for(const {s,i,obj} of this.plates){
      const launch=m.breaks[i],x=-2.81+2.88*i,z=s*1.77;
      if(launch){
        attach(obj,this.root);castOff(obj,launch,x,2.57,z,t-launch.t,s,s*5.2);
      }else{
        attach(obj,this.body);
        obj.position.set(x,2.57,z);
      }
    }
    for(const {s,bolt} of this.locks){
      const launch=s===m.breaks[2]?.side?m.breaks[2]:m.breach;
      if(launch){
        attach(bolt,this.root);castOff(bolt,launch,-5.35,2.46,s*.93,t-launch.t,s,8);
      }else{
        attach(bolt,this.body);
        bolt.position.set(-5.46,2.46,s*(.93+(open?.53:0)));
      }
    }
    const door=this.door;
    if(m.breach){
      attach(door,this.root);
      castOff(door,m.breach,-4.8,2.46,0,age,-m.side,7.14);
    }else{
      attach(door,this.body);
      door.position.set(-4.82,2.46,0);
      door.rotation.set(open?t*3.6:shot?u*PI*1.5:0,0,0);
    }
    signals(this.warnings,m,state,t);
    this.coins.userData.draw(m,state.low,age);
  }
}
