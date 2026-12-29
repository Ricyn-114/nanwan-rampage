import {T,Model,PI,tau,canvas,tex,sign} from './kit.mjs';
import {randomStream} from './drive.mjs';

const tar='#233236',steel='#485c59',olive='#647361',tin='#a8b9ac',ivory='#ecdfb6';
const warm='#ffb643',red='#e45730',light='#a5faff',navy='#243746';
const axle=[0,0,PI/2];

// One continuous apron, kept in metres so the rubber marks, aircraft bays
// and thresholds remain in register with the geometry and runway lamps.
function apron(){
  const g=canvas(2140,1840),rnd=randomStream(3709);
  g.scale(10,10);g.translate(107,92);
  const rect=(x,z,w,d,c)=>{g.fillStyle=c;g.fillRect(x,z,w,d)};
  function line(x,z,u,v,c,width=.15){
    g.strokeStyle=c;g.lineWidth=width;g.beginPath();g.moveTo(x,z);g.lineTo(u,v);g.stroke();
  }
  function stencil(text,x,z,h,angle=0,color='#e5dfc4'){
    g.save();g.translate(x,z);g.rotate(angle);
    g.font='900 '+h+'px Impact,Arial,sans-serif';g.fillStyle=color;
    g.textAlign='center';g.textBaseline='middle';g.fillText(text,0,0);g.restore();
  }
  rect(-107,-92,214,184,'#687675');
  for(let x=-108;x<108;x+=6)for(let z=-96;z<96;z+=6){
    const c=70+Math.floor(rnd()*15);
    rect(x,z,5.94,5.95,'rgb('+c+','+(c+11)+','+(c+13)+')');
  }
  for(const s of [-1,1]){
    for(const z of [-81,-27,27,81]){
      for(let x=-97;x<=95;x+=6)rect(x,z+s*5.2,3.5,.13,'#eee2af');
      line(-97,z,97,z,'#f5ae42',.21);
    }
    for(const x of [-96,-32,32,96]){
      line(x+s*5.7,-81,x+s*5.7,81,'#efd39b');
      for(let z=-81;z<80;z+=7)rect(x,z,.19,4,'#f7c25e');
    }
    for(const x of [-96,-32,32,96]){
      for(const z of [-81,-27,27,81]){
        for(const d of [-1,1]){
          g.beginPath();g.strokeStyle='#efb43f';g.lineWidth=.2;
          g.arc(x+d*7,z+s*7,7,Math.atan2(-s,0),Math.atan2(0,-d),s*d>0);g.stroke();
        }
      }
    }
  }
  rect(-7.9,-92,15.8,184,'#39454b');
  for(const s of [-1,1]){
    rect(s*7.25,-92,.24,184,'#ffd06c');
    for(let z=-87;z<=88;z+=7)rect(-.17,z,.34,3.9,'#e6ece1');
  }
  rect(-107,-12,214,24,'#262f39');
  for(const s of [-1,1]){
    rect(-107,s*11.24,214,.26,'#f0f1e5');
    rect(-107,s*10.76,214,.09,'#d0d4ce');
    for(let j=-5;j<=5;j++)rect(s*95-3,j*1.8-.54,6,1.08,'#e2e6dc');
    stencil(s>0?'27':'09',s*84,0,9,-s*PI/2);
    for(const d of [-1,1])for(const x of [45,60,64]){
      rect(s*x-3,d*6-.5,6,x===45?1.35:.88,'#f3f1e4');
    }
    for(let k=0;k<42;k++){
      const x=s*(66-rnd()*33),z=(rnd()>.5?1:-1)*(1.8+rnd()*1.5);
      line(x,z,x-s*(rnd()*25),z+rnd()-.5,'#080f1738',.12+rnd()*.38);
    }
    for(let k=-1;k<=1;k++){
      const x=s*64+k*10;
      rect(x-3,s*33-.23,6,.46,'#ffca67');
    }
  }
  for(let x=-72;x<=72;x+=12)rect(x-3,-.24,6,.48,'#e9efeb');
  for(let i=0;i<38000;i++){
    const x=rnd()*214-107,z=rnd()*184-92;
    rect(x,z,.1+rnd()*.69,.075+rnd()*.13,rnd()<.5?'#ced8bb19':'#15212738');
  }
  for(const [x,z,num] of [[-65,-33,'A1'],[63,46,'B2'],[23,-33,'C4'],[-21,34,'C7']]){
    rect(x-4,z-1.75,8,3.5,'#dba432');stencil(num,x,z,3.4,0,'#242d2e');
  }
  const map=tex(g.canvas);
  const mesh=new T.Mesh(new T.PlaneGeometry(214,184),new T.MeshLambertMaterial({
    map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.24
  }));
  mesh.rotation.x=-PI/2;mesh.receiveShadow=true;
  return mesh;
}

function hangar(m,w,d,h,id){
  const eave=h*.63;
  m.box(0,eave*.5,0,w,eave,d,steel);
  for(const s of [-1,1]){
    for(let i=0;i<=10;i++)m.box(w*s*.5,eave*.5,(i/10-.5)*(d-.3),.19,eave,.23,tin);
    m.box(s*w*.25,(h+eave)*.5,0,Math.hypot(w*.5,h-eave)+.57,.44,d+.71,olive,
      [0,0,-s*Math.atan2(h-eave,w*.5)]);
    m.face([[-w*.5,eave,s*d*.5],[0,h,s*d*.5],[w*.5,eave,s*d*.5]],steel,true);
    m.box(0,eave*.47,s*(d*.5+.06),w*.85,eave*.94,.3,tar);
    for(let i=-4;i<=4;i++){
      m.box(i*w*.09,eave*.46,s*(d*.5+.22),w*.088,eave*.92,.12,i%2?olive:steel);
      m.glow(i*w*.09,eave*.71,s*(d*.5+.31),w*.078,.41,.045,'#82d6d7');
      m.box(i*w*.09,1.25,s*(d*.5+.31),w*.088,.39,.045,ivory);
    }
    m.decal(0,eave+1.03,s*(d*.5+.08),w*.34,1.8,
      sign('南湾空勤  '+id,tar,ivory,'',{ratio:6,outline:false}),s<0?PI:0);
    for(const u of [-1,1]){
      m.box(u*w*.46,eave*.5,s*(d*.5+.16),1.92,eave,.37,ivory);
      m.box(u*w*.46,eave*.47,s*(d*.5+.4),1.92,eave*.28,.14,red);
      m.glow(u*w*.39,eave+.11,s*(d*.5+.4),2,.2,.23,light);
    }
  }
  for(let i=-4;i<=4;i++){
    for(const s of [-1,1]){
      m.pipe([0,h+.26,i*d*.11],[w*.501*s,eave+.26,i*d*.11],.11,tar);
    }
  }
}

function fighter(m){
  // Raised nose, swept wings, twin exhausts and canted twin fins.
  m.cylinder(0,1.37,0,1.17,8.6,steel,8,axle,.74);
  m.cylinder(5.84,1.37,0,.09,3.62,tin,8,axle,12);
  m.rock(2.4,2.12,0,1.92,.72,.82,navy,[0,0,-.12]);
  m.box(0,.56,0,10,.4,2.95,tar);
  for(const s of [-1,1]){
    m.face([[4.6,1.48,s*.45],[-2.4,1.34,s*6.92],[-4,1.34,s*6.53],[-2.43,1.34,s*.43]],tin,true);
    m.face([[-3,1.41,s*1],[-6.22,1.4,s*4.6],[-7.36,1.4,s*4.5],[-6.51,1.36,s*.32]],olive,true);
    m.face([[-3,1.32,s*1.12],[-5.67,4.16,s*1.77],[-6.79,4.16,s*1.77],[-6.4,1.32,s*1.17]],steel,true);
    m.cylinder(-3.42,1.37,s*.82,.78,5.72,tar,10,axle);
    m.cylinder(-6.21,1.37,s*.82,.62,.74,steel,10,axle,.81);
    m.cylinder(-6.6,1.37,s*.82,.46,.12,tar,10,axle);
    m.cylinder(-2.5,1.41,s*4.06,.61,.07,red,12);
    m.glow(-3.21,1.4,s*6.6,.43,.11,.22,s>0?red:light);
    m.cylinder(-2.9,.45,s*1.52,.45,.4,tar,10,[PI/2,0,0]);
  }
}
function bunker(m,b){
  const {w,d,h}=b;
  m.box(0,h*.43,0,w,h*.86,d,olive);
  m.box(0,h*.91,0,w+.19,h*.18,d+.24,tin);
  for(const s of [-1,1]){
    m.box(0,h*.37,s*d*.5,Math.min(w*.7,7),h*.74,.15,tar);
    for(const y of [.14,.28,.42,.56,.7])m.box(0,h*y,s*(d*.5+.1),Math.min(w*.7,7),.1,.09,steel);
    m.glow(0,h*.79,s*(d*.5+.1),2.17,.13,.14,warm);
    for(let z=-d*.45;z<d*.46;z+=2.46)m.box(s*w*.5,h*.43,z,.28,h*.88,.43,tin);
  }
}
function station(m,b){
  const {w,d,h}=b;
  if(b.kind==='hangar')hangar(m,w,d,h,b.z<0?'01':'02');
  else if(b.kind==='jet')fighter(m);
  else if(b.kind==='tank'){
    m.cylinder(0,h*.45,0,w*.49,h*.9,tin,16);
    m.cylinder(0,h*.94,0,w*.5,h*.12,steel,16,0,.31);
    for(const y of [.18,.78])m.cylinder(0,h*y,0,w*.5,.7,red,16);
    for(let i=0;i<=9;i++)m.box(0,.61+i*.55,d*.5,1,.1,.18,tar);
    m.cylinder(0,h+.11,0,1,.27,tar);
  }else if(b.kind==='tower'||b.kind==='control'||b.kind==='radar'){
    const control=b.kind==='control',radar=b.kind==='radar';
    const top=radar?h-5:h-2.3;
    m.box(0,top*.5,0,w*.6,top,d*.56,olive);
    for(const s of [-1,1]){
      for(const side of [-1,1])m.box(w*.31*s,top*.5,d*.29*side,.5,top,.53,tin);
      m.box(0,top*.5,s*d*.29,w*.55,.6,.35,red);
      if(control)m.decal(0,top*.49,s*(d*.29+.22),4,5,
        sign('09',tar,ivory,'TOWER',{ratio:1}),s>0?0:PI);
      if(!control)for(let i=0;i<3;i++)for(const t of [-1,1]){
        m.pipe([s*w*.31,top*i/3,t*d*.29],[s*w*.31,top*(i+1)/3,-t*d*.29],.12,tar);
      }
    }
    m.box(0,top,0,w,.53,d,tar);
    m.box(0,top+.42,0,w*.94,.45,d*.94,tin);
    if(!radar){
      m.box(0,top+1.16,0,w*.89,1.09,d*.89,navy);
      for(const s of [-1,1])for(let j=-3;j<=3;j++){
        m.glow(w*.125*j,top+1.25,d*s*.45,w*.107,.75,.06,j%2?light:'#8dbdc4');
        m.glow(w*s*.45,top+1.25,d*.125*j,.06,.75,d*.102,j%2?light:'#8dbdc4');
      }
      m.box(0,h-.4,0,w,.39,d,olive);
      m.cylinder(0,h+.82,0,.096,2,ivory,6);
      m.glow(0,h+1.82,0,.37,.36,.37,red);
    }
  }else if(b.kind==='revetment'){
    for(let j=-4;j<=4;j++){
      m.box(j*w/9,h*.5,0,w/9-.08,h,d,olive);
      m.box(j*w/9,h-.11,0,w/9-.08,.22,d+.08,j%2?ivory:tar);
    }
  }else bunker(m,b);
}
export function dish(size=1){
  const m=new Model();
  m.cylinder(0,.36,0,.41,1.2,steel,8);
  m.at(0,1.71,0,[0,0,-.96],p=>{
    for(let j=0;j<16;j++){
      const arc=j*PI/8;
      const a=[Math.cos(arc)*2.87,1,Math.sin(arc)*2.87];
      const b=[Math.cos(arc+PI/8)*2.87,1,Math.sin(arc+PI/8)*2.87];
      p.face([[0,0,0],a,b],j%2?ivory:tin,true);
      p.pipe(a,b,.085,tar);
      if(j%4===0)p.pipe(a,[0,2.19,0],.054,steel);
    }
    p.glow(0,2.26,0,.39,.56,.39,red);
  });
  const obj=m.pack();obj.scale.setScalar(size);return obj;
}

function edges(){
  const m=new Model();
  for(const s of [-1,1]){
    for(let i=-17;i<=17;i++){
      const x=i*6;
      m.box(x,.13,s*11.8,.86,.26,.47,tar);
      m.glow(x,.31,s*11.8,.59,.19,.28,Math.abs(i)>14?warm:light);
      m.box(x,.77,s*91.94,5.98,1.54,.39,steel);
      m.box(x,1.56,s*91.94,5.98,.14,.53,i%2?ivory:tar);
      m.pipe([x,1.61,s*91.94],[x,2.84,s*91.94],.079,tar);
      for(const y of [1.94,2.41,2.75])m.pipe([x-3,y,s*91.94],[x+3,y,s*91.94],.033,tar,4);
    }
    for(let i=-15;i<=15;i++){
      const z=i*6;
      m.glow(s*7.7,.13,z,.28,.25,.52,'#3999ff');
      if(Math.abs(i)<=2)continue;
      m.box(s*106.9,.95,z,.39,1.9,5.98,steel);
      m.box(s*106.9,1.92,z,.52,.14,5.98,i%2?ivory:tar);
      m.pipe([s*106.9,2,z],[s*106.9,3,z],.08,tar);
    }
  }
  return m.pack();
}

export class BaseView{
  constructor(scene,map){
    const root=this.root=new T.Group();
    this.rotors=[];this.lights=[];
    root.add(apron(),edges());
    const beam=new T.ConeGeometry(4.85,28,20,1,true);
    beam.translate(0,-14,0);
    const haze=canvas(8,128),gradient=haze.createLinearGradient(0,0,0,128);
    gradient.addColorStop(0,'#fff');gradient.addColorStop(.32,'#ffffffb5');
    gradient.addColorStop(.76,'#ffffff61');gradient.addColorStop(1,'#ffffff00');
    haze.fillStyle=gradient;haze.fillRect(0,0,8,128);
    const lightMat=new T.MeshBasicMaterial({color:0xcdefff,map:tex(haze.canvas),transparent:true,opacity:.083,
      depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
    this.blocks=map.solids.map(b=>{
      const m=new Model();station(m,b);
      const obj=m.pack();obj.position.set(b.x,0,b.z);obj.rotation.y=b.a||0;
      if(b.kind==='radar'){
        const rotor=dish(1.18);rotor.position.y=b.h-4.37;obj.add(rotor);
        this.rotors.push(rotor);
      }
      if(b.kind==='tower'){
        const pivot=new T.Group();pivot.position.y=b.h;
        const lamp=new Model();
        lamp.cylinder(0,.57,0,.34,1.3,tar);
        lamp.cylinder(1,1.13,0,.77,1.79,olive,9,axle);
        lamp.glow(1.87,1.05,0,.13,.94,.97,'#fdfff5');
        const cone=new T.Mesh(beam,lightMat);
        cone.position.set(1.87,1.05,0);cone.rotation.z=.91;
        pivot.add(lamp.pack(),cone);obj.add(pivot);this.lights.push(pivot);
      }
      root.add(obj);return {...b,obj};
    });
    scene.add(root);root.visible=false;
  }
  draw(g,cam,state){
    this.root.visible=true;
    this.rotors.forEach((obj,i)=>obj.rotation.y=g.t*.83+i*PI);
    this.lights.forEach((obj,i)=>{
      obj.rotation.y=PI*i*.5+Math.sin(g.t*.53+i)*1.64;
      obj.children[1].visible=!state.low;
    });
  }
}
