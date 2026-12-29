import {T,PI,Model,tex,canvas,words,sign,surface,tint} from './kit.mjs';
import {randomStream,distance,ease,mix} from './drive.mjs';
import {coming} from './port-rail.mjs';

const sides=[-1,1],iron='#293743',gold='#f4a82b',cream='#f9f2d9',orange='#d54f20';
const paint=['#327489','#a44431','#c77b33','#33746e','#466489','#90392d','#678b83','#d6c9a9'];
const choice=(rng,arr)=>arr[Math.floor(rng()*arr.length)];

function yard(map){
  const ctx=canvas(2140,1840),r=randomStream(7310);
  const rect=(x,z,w,d,c)=>{ctx.fillStyle=c;ctx.fillRect(x,z,w,d)};
  ctx.translate(1070,920);ctx.scale(10,10);
  rect(-107,-92,214,184,'#777876');
  for(let z=-92;z<92;z+=9.2)for(let x=-107;x<107;x+=10.7){
    rect(x,z,10.61,9.13,choice(r,['#99978a','#9c978f','#928e83','#96968c']));
    rect(x,z,10.61,.08,'#b2b0a2');
  }
  for(const x of [-96,-32,32,96])rect(x-7.25,-92,14.5,184,'#5d6465');
  for(const z of [-81,-27,27,81])rect(-107,z-7.3,214,14.6,'#5d6465');
  const yellow='#efbc55',pale='#ebdec2',ink='#303e46';
  function mark(x,z,a,fn){
    ctx.save();ctx.translate(x,z);ctx.rotate(a);fn();ctx.restore();
  }
  function stripe(x,z,w,d){
    rect(x,z,w,d,ink);
    for(let k=0;k<w-1;k+=1.48){
      ctx.fillStyle=yellow;
      ctx.beginPath();ctx.moveTo(x+k,z);ctx.lineTo(x+k+.68,z);
      ctx.lineTo(x+k+1.17,z+d);ctx.lineTo(x+k+.49,z+d);ctx.fill();
    }
  }
  for(const x of [-96,-32,32,96])for(const z of [-54,0,54]){
    for(const s of sides){
      const w=z?18:10;
      if(z)rect(x+s*6.86,z-w,.19,w*2,pale);
      else rect(x+s*6.86,s>0?6:-16,.19,10,pale);
      for(let t=9;t<17;t+=5)rect(x+.18*s,z+t*s,.16,3,yellow);
    }
  }
  for(const z of [-81,-27,27,81])for(const x of [-64,0,64]){
    for(const s of sides){
      for(const a of [-22,8])rect(x+a,z+6.92*s,14,.19,pale);
      for(let k=-23;k<=23;k+=5)rect(x+k,z+s*.18,3.72,.16,yellow);
    }
    for(const d of sides)mark(x-15*d,z-3.4*d,d>0?0:PI,()=>{
      rect(-1.6,-.18,2.67,.36,pale);
      for(const s of sides)mark(.66,.456*s,-s*.636,()=>rect(-.76,-.18,1.62,.36,pale));
    });
  }
  // Rubbery forklift arcs, rust-filled joints and container loading bays.
  for(const b of map.solids){
    rect(b.x-b.w/2-.66,b.z-b.d/2-.66,b.w+1.32,b.d+1.32,'#3a404299');
    rect(b.x-b.w/2,b.z-b.d/2,b.w,b.d,'#4a4d4e');
  }
  for(const s of sides){
    for(const x of [-64,64]){
      stripe(x-6.7,54*s-1,13.4,2);
      for(const j of sides)rect(x+j*5.7,54*s-16,.18,32,yellow);
      for(const j of sides)mark(x,54*s+j*6,j>0?0:PI,()=>{
        words(ctx,'海关',0,0,5.8,2.2,pale);
        rect(-4.6,-2.2,9.2,.24,pale);
      });
    }
    for(const j of sides){
      rect(j*9.6,58*s-14,.15,28,yellow);
      rect(j*9.82,58*s-14,.13,28,ink);
    }
    for(const x of [-13,13])for(const z of [38,74]){
      mark(x,z*s,x>0?0:PI,()=>words(ctx,'C '+(z===38?'04':'07'),0,0,6.8,2.62,'#e9d6ad'));
    }
    for(const x of [-96,-32,0,32,96]){
      stripe(x-6.15,s*6.6-.61,12.3,1.21);
      mark(x,s*19,s>0?0:PI,()=>words(ctx,'慢',0,0,3.47,2.9,pale));
    }
  }
  rect(-107,-2.9,214,5.8,'#514e4b');
  for(let x=-107;x<107;x+=.72){
    rect(x,-1.68,.268,3.36,choice(r,['#73604e','#392e2c','#7d715a']));
    for(const s of sides)rect(x-.07,s*.89-.26,.39,.52,'#343439');
  }
  for(const x of [-96,-32,0,32,96])rect(x-6.12,-3,12.24,6,'#747577');
  for(const s of sides){
    rect(-107,s*.89-.25,214,.5,'#242b2d');
    rect(-107,s*.89-.09,214,.18,'#b1a798');
  }
  for(let j=0;j<120;j++){
    const x=choice(r,[-96,-32,32,96])+r()*9-4.5;
    const z=choice(r,[-81,-27,27,81])+r()*9-4.5;
    const a=r()*PI*2,rad=3+r()*9;
    for(const s of sides){
      ctx.beginPath();ctx.arc(x,z,rad+s*.86,a,a+1.2);
      ctx.lineWidth=.239;ctx.strokeStyle='#101f2528';ctx.stroke();
    }
  }
  for(let i=0;i<47000;i++){
    rect(r()*214-107,r()*184-92,r()*.5,.07+r()*.14,r()<.5?'#1d28301d':'#ffe8cd29');
  }
  const floor=new T.Mesh(new T.PlaneGeometry(214,184),new T.MeshLambertMaterial({map:tex(ctx.canvas)}));
  floor.rotation.x=-PI/2;floor.receiveShadow=true;
  return floor;
}

// The stamped ribbed steel is shared across every stack. Lettering and
// corrosion live on the same sheet, leaving the door latches in relief.
function steel(end){
  const skin=surface(end?'port-ends':'port-walls',end?256:1024,256,(ctx,w,h)=>{
    ctx.fillStyle='#ededed';ctx.fillRect(0,0,w,h);
    for(let x=9;x<w-15;x+=32){
      ctx.fillStyle='#9b9b9b';ctx.fillRect(x,8,14,h-16);
      ctx.fillStyle='#cccccc';ctx.fillRect(x+5,8,9,h-16);
      ctx.fillStyle='#ffffff';ctx.fillRect(x+14,8,4,h-16);
    }
    ctx.lineWidth=8;ctx.strokeStyle='#666';ctx.strokeRect(4,4,w-8,h-8);
    if(end){
      ctx.fillStyle='#464646';ctx.fillRect(125,6,6,244);
      ctx.fillRect(22,152,65,27);ctx.fillRect(164,35,72,57);
      for(let k=0;k<4;k++){
        ctx.fillStyle='#eee';ctx.fillRect(166,38+11*k,48+k*4,4);
      }
      for(const x of [32,94,164,226]){
        ctx.fillStyle='#393939';ctx.fillRect(x-4,0,9,h);
        ctx.fillStyle='#efefef';ctx.fillRect(x,0,5,h);
        ctx.fillRect(x,161,17,8);
      }
    }else{
      for(let j=0;j<3;j++){
        ctx.fillStyle='#ffffffcc';
        ctx.beginPath();ctx.moveTo(60+56*j,71);ctx.lineTo(96+56*j,71);
        ctx.lineTo(155+56*j,175);ctx.lineTo(119+56*j,175);ctx.fill();
      }
      words(ctx,'NANWAN',515,125,446,82,'#ffffffcc','Arial',900,.04);
      words(ctx,'NW 32  /  780',903,47,164,22,'#ffffffd0','Arial');
      ctx.fillStyle='#36363688';ctx.fillRect(813,129,126,86);
      for(let k=0;k<4;k++){
        ctx.fillStyle='#d2d2d2';ctx.fillRect(816,134+16*k,99-5*k,6);
      }
    }
    const r=randomStream(517+w);
    for(let i=0;i<800;i++){
      ctx.fillStyle='#341c0a4b';ctx.fillRect(r()*w,r()*h,1+r()*3,1+r()*7);
    }
  });
  skin.vertexColors=true;
  return skin;
}
function stack(m,b,r){
  const yaw=b.w<b.d?PI/2:0,w=Math.max(b.w,b.d),d=Math.min(b.w,b.d);
  const tier=Math.round(b.h/2.7),nx=Math.max(1,Math.round(w/12)),nz=Math.max(2,Math.round(d/2.56));
  const l=w/nx,h=b.h/tier,a=d/nz;
  const wall=steel(false),door=steel(true);
  m.at(0,0,0,yaw,()=>{
    // A reinforced sill, rather than containers, carries the crane legs.
    const quay=Math.abs(b.x)===17;
    const j0=quay&&b.x>0?1:0,j1=quay&&b.x<0?nz-2:nz-1;
    if(quay){
      const t=-Math.sign(b.x);
      m.box(0,.815,t*(d-a)*.5,w,1.63,a,'#85827b');
      m.box(0,1.53,t*(d-a)*.5,w,.23,a,iron);
      for(let i=-11.8;i<12;i+=1.46)m.box(i,1.51,t*d/2,.77,.23,.11,gold);
    }
    for(let i=0;i<nx;i++)for(let j=j0;j<=j1;j++)for(let k=0;k<tier;k++){
      if(i&&i!==nx-1&&j!==j0&&j!==j1&&k<tier-1)continue;
      const x=(i-(nx-1)/2)*l,z=(j-(nz-1)/2)*a,y=h*(k+.5);
      const c=choice(r,paint);
      m.box(x,y,z,l-.055,h-.078,a-.055,c,0,.3);
      if(k===tier-1){
        for(const s of sides)m.box(x,y+h/2,z+s*(a/2-.114),l-.06,.074,.133,tint(c,.75));
      }
      for(const s of sides){
        if(j===(s<0?j0:j1)){
          m.decal(x,y,z+s*a/2,l-.069,h-.074,wall,s<0?PI:0,tint(c,1.27));
          for(const t of sides)m.box(x+t*(l*.5-.095),y,z+s*a/2,.162,h-.054,.096,tint(c,.73));
        }
        if(i===(s<0?0:nx-1)){
          m.decal(x+s*l/2,y,z,a-.058,h-.077,door,s*PI/2,c);
          for(const t of sides)m.box(x+s*(l/2+.046),y,z+t*a*.142,.086,h-.22,.073,'#b6b8a6');
        }
      }
    }
  });
}

function warehouse(m,b){
  const {w,d,h,label}=b,y=h-1.23;
  m.box(0,y*.5,0,w,y,d,'#aab3ad',0,.28);
  m.box(0,.67,0,w+.19,1.34,d+.2,'#58606a');
  for(const s of sides){
    m.box(s*w*.25,y+.63,0,w*.513,.218,d+.53,'#46646b',[0,0,-s*.156]);
    for(let z=-15;z<=16;z+=2.5)m.box(s*w*.25,y+.762,z,w*.512,.089,.127,'#688189',[0,0,-s*.156]);
    m.face([[-w/2,y,s*d/2],[w/2,y,s*d/2],[0,h,s*d/2]],cream,true);
    m.at(0,0,s*d/2,s>0?0:PI,()=>{
      m.box(0,2.26,.039,w*.64,4.52,.26,iron);
      for(let j=0;j<16;j++)m.box(0,.17+.27*j,.209,w*.602,.245,.169,'#728585');
      for(const t of sides)for(let j=0;j<5;j++)
        m.box(t*4.97,.28+j*.47,.263,.27,.38,.217,j%2?iron:gold,[0,0,-.13]);
      m.box(0,4.65,.4,11.67,.14,1.21,orange);
      m.decal(0,5.76,.16,9.85,1.77,sign(label,'#1d4250','#fff2cc','NANWAN     LOGISTICS'));
      m.glow(0,4.48,.44,2.09,.13,.16,cream);
    });
    for(let k=-15;k<=15;k+=5){
      m.box(s*w/2,y/2,k,.32,y,.41,'#778084');
      m.box(s*w/2,y-.88,k+1.1,.24,1.38,1.78,iron);
      for(const z of [.7,1.46])m.box(s*(w/2+.12),y-.88,k+z,.08,1.16,.64,'#6e9caa');
    }
    m.box(s*7.98,3.34,0,.28,.63,d,orange);
    m.box(s*4.16,h-.07,s*7,2.52,1.42,5.08,'#a4ada8');
    for(let z=-2;z<3;z++)m.box(s*4.16,h+.643,s*7+z,1.85,.078,.32,iron);
  }
}
function tower(m,b){
  m.box(0,5.27,0,8.73,10.54,8.73,'#e3d6bb');
  m.box(0,10.28,0,10,.72,10,orange);
  m.box(0,11.62,0,9.4,2.47,9.4,'#274358');
  m.box(0,13.08,0,10,.53,10,cream);
  m.box(0,13.54,0,9,.44,9,iron);
  for(let j=0;j<4;j++)m.at(0,0,0,j*PI/2,()=>{
    for(let x=-4;x<=4;x+=2)m.box(x,11.68,4.72,.14,2.45,.14,cream);
    m.box(0,7.88,4.39,8.5,.48,.15,orange);
    m.decal(0,5.51,4.41,4.92,2.73,sign(b.label,'#273c49','#f7e6a1','VTS  07',{ratio:2}));
    m.box(0,1.71,4.39,3.73,3.42,.24,'#51606c');
  });
  m.cylinder(0,15.3,0,.15,3.6,cream,7);
  for(const y of [14.37,15.11,15.75])m.box(0,y,0,2.4,.09,.087,iron);
  m.glow(0,17.1,0,.36,.36,.36,'#ff5635');
}

function gantry(){
  const m=new Model(),red='#c54821',white='#efd7ac';
  for(const s of sides){
    for(const t of sides){
      const x=12.35*s,z=9*t;
      m.pipe([x,0,z],[x,16.63,z],.85,red,6);
      m.pipe([x,6,z],[x,16.4,-z],.29,red,6);
      m.pipe([x,11,z],[x*.59,16.67,z],.41,orange,6);
      m.box(x,16.39,z,2.18,1.56,2.18,white);
      m.box(x,8.45,z,1.92,1.14,1.9,white);
    }
    m.box(0,16.54,s*9,26.3,1.56,1.63,red);
    m.box(12.35*s,16.54,0,1.66,1.52,19,red);
    m.pipe([s*9,17.1,9],[s*4.22,29.45,9],.41,red);
    m.pipe([s*4.22,29.45,9],[s*4.22,18,-12.5],.26,red);
    for(const z of [22,36,51,-18])m.pipe([s*4.22,29.45,9],[s*4.22,18,z],.083,iron);
    m.glow(s*4.22,29.85,9,.29,.38,.29,'#ff3617');
    m.box(s*4.22,18,16,.78,2.02,73,red);
    for(let z=-19;z<52;z+=7.2)m.box(s*4.22,18,z,.9,2.08,1.79,white);
    m.box(s*4.22,16.98,16,.94,.26,73,iron);
    for(const z of [-9,9,35,51])m.glow(s*4.22,16.64,z,.43,.21,1.18,cream);
  }
  m.box(0,29.45,9,9.2,.77,.78,red);
  m.box(0,19.82,-13.66,8.16,4.63,10.84,white);
  m.box(0,22.18,-13.66,8.41,.29,10.94,red);
  for(let z=-19;z<53;z+=3.48)m.box(0,18.28,z,8.34,.192,.32,red);
  m.box(7.37,14.95,3,3.45,3.74,5.13,orange);
  m.box(7.37,15.13,3,3.6,1.93,5.22,'#254456');
  for(const s of sides)m.box(7.37,15.13,3+s*.94,3.71,1.93,.135,cream);
  m.decal(0,16.59,-9.83,10.8,1.36,sign('南湾集装箱码头','#96341c','#fff1ce'),PI);
  return m.pack();
}
function bridge(){
  const m=new Model();
  for(const s of sides){
    m.box(s*133,-.98,0,52,1.93,7.6,iron);
    for(const z of sides){
      m.box(s*133,.04,z*.89,52,.145,.16,'#a9abb0');
      m.box(s*133,.44,z*3.68,52,.84,.26,orange);
      m.box(s*133,6.22,z*3.68,52,.52,.39,iron);
      for(let j=0;j<10;j++){
        const x=s*(108+j*5);
        m.pipe([x,0,z*3.68],[x,6.22,z*3.68],.216,iron);
        m.pipe([x,.61,z*3.68],[x+5*s,6.22,z*3.68],.143,iron);
        if(z>0)m.box(x,6.24,0,.242,.23,7.44,iron);
      }
    }
    for(let i=0;i<45;i++)m.box(s*(107.5+1.15*i),0,0,.23,.09,3.5,'#795245');
  }
  return m.pack();
}
function railSignal(x,z){
  const m=new Model();
  m.cylinder(0,1.85,0,.092,3.7,iron,7);
  m.box(0,2.78,0,1.53,.79,.34,iron);
  for(const s of sides)m.box(0,3.83,0,1.89,.176,.134,cream,[0,0,s*.51]);
  const pole=m.pack(false);
  m.glow(0,2.78,0,1.23,.45,.39,'#ff351b');
  const red=m.pack(false);
  m.glow(0,2.78,0,.49,.45,.39,'#65df80');
  const green=m.pack(false);
  pole.add(red,green);pole.position.set(x,0,z);
  return {pole,red,green,x};
}
function freight(index){
  const m=new Model(),engine=index===0,loaded=index===2;
  if(index===4||index===6){
    m.box(0,.25,0,11.73,.42,3.23,index===6?iron:'#1768ad');
    if(index===6){
      for(const s of sides){
        for(let i=-4;i<=4;i++){
          m.box(i,.47,s*1.48,.52,.04,.29,gold);
          m.box(i,.47,s*.82,.12,.04,1.16,'#71828d');
        }
        for(const x of [-4.7,4.7])m.cylinder(x,.25,s*1.36,.28,.35,iron,9,[PI/2,0,0]);
      }
      return m.pack();
    }
    for(const s of sides){
      m.glow(0,.365,s*1.63,11.46,.164,.056,'#45e7ff');
      for(const x of [-4.2,-2.1,0,2.1,4.2]){
        m.glow(x+s*.254,.484,0,.729,.035,.21,'#b1ffff',s*.716);
        m.glow(x+s*.254,.484,.77,.729,.035,.21,'#b1ffff',s*.716);
      }
    }
    return m.pack();
  }
  if(index===5){
    m.box(0,.464,0,11.8,.81,2.91,iron);
    m.box(0,1.711,0,11.47,1.879,3.03,'#187850');
    for(const s of sides){
      m.glow(0,2.517,1.527*s,11.37,.159,.081,'#a3ff9a');
      m.decal(0,1.675,s*1.531,5.68,1.38,sign('应急补给','#056c44','#fdffe3'),s>0?0:PI);
      for(const x of [-4.29,4.29]){
        m.glow(x,1.741,1.546*s,.36,1.21,.086,cream);
        m.glow(x,1.741,1.542*s,1.21,.36,.086,cream);
        m.glow(x,2.657,0,1.41,.026,.48,cream);
        m.glow(x,2.651,0,.48,.026,1.41,cream);
      }
    }
    return m.pack();
  }
  const body=engine?'#cb4026':loaded?'#f9b21e':index===1?'#2d7279':'#802f2c';
  m.box(0,.69,0,11.5,.4,3.05,iron);
  m.box(0,.52,0,11.87,.25,.48,'#4b4c4b');
  for(const s of sides){
    m.box(0,.83,s*1.54,11.5,.23,.1,body);
    for(const j of [-4.6,-3.45,3.45,4.6]){
      m.cylinder(j,.412,1.14*s,.393,.56,'#272e35',9,[PI/2,0,0]);
      m.cylinder(j,.412,1.45*s,.162,.11,'#75787b',7,[PI/2,0,0]);
    }
    for(let j=-4.8;j<5;j+=1.62)m.glow(j,.744,s*1.609,.52,.105,.055,cream);
  }
  if(engine){
    m.box(-1.12,1.67,0,8.74,1.83,2.7,body);
    m.box(3.6,1.93,0,3.62,2.34,3,body);
    m.box(3.7,2.465,0,3.58,.884,3.036,'#1d3746');
    m.box(3.65,3.07,0,3.88,.22,3.13,cream);
    for(const s of sides){
      m.box(0,1.67,s*1.414,10.78,.188,.217,cream);
      m.glow(5.47,1.52,s*.81,.11,.426,.508,'#ffe7a8');
      m.box(5.52,2.48,s*.73,.1,.91,.08,orange);
      for(let j=0;j<12;j++)m.box(-4.96+j*.392,2.14,s*1.376,.242,.627,.067,iron);
      for(let i=0;i<4;i++)m.box(5.802,.79,s*(.23+.356*i),.08,.61,.162,gold,[.34*s,0,0]);
    }
    for(const x of [-3,-.6])m.cylinder(x,2.64,0,.83,.17,iron,9);
  }else{
    m.box(0,1.73,0,10.98,1.73,2.92,body);
    for(const side of sides){
      m.decal(0,1.737,side*1.483,10.97,1.72,steel(false),side>0?0:PI,body);
      m.decal(side*5.52,1.737,0,2.92,1.72,steel(true),side*PI/2,body);
      if(loaded){
        m.glow(0,2.55,side*1.523,11,.15,.13,'#ffd53d');
        m.glow(0,.95,side*1.523,11,.15,.13,'#ffd53d');
        for(const x of [-5.4,5.4]){
          m.box(x,1.63,side*1.55,.78,1.32,.12,iron);
          for(const dir of sides)m.glow(x,1.63,side*1.64,.15,1.12,.09,'#ffe541',[0,0,.59*dir]);
        }
        m.box(0,1.73,side*1.506,5.15,1.55,.095,iron);
        m.decal(0,1.73,side*1.578,4.99,1.38,sign('运金专列','#252b35','#ffca28'),side>0?0:PI);
        for(const x of [-4.85,-3.3,3.3,4.85]){
          m.glow(x,1.75,side*1.523,.25,1.73,.13,'#fff1a7');
          m.glow(x,2.619,0,.25,.06,3,'#fff1a7');
        }
      }
    }
    if(loaded)m.decal(0,2.659,0,5.14,2.36,sign('金','#271c21','#f7cb41'),[-PI/2,0,0]);
  }
  return m.pack();
}
function gate(){
  const m=new Model(),root=new T.Group(),parts=[];
  for(const s of sides){
    m.box(s*7.19,3.04,0,.48,6,1.33,iron);
    m.glow(s*6.944,4.29,0,.121,1.74,1.22,'#ff4829');
    m.decal(0,5.57,s*.46,8.6,1.155,sign('海关查验通道','#155758','#ffefbc'),s<0?PI:0);
  }
  m.box(0,5.56,0,14.51,1.36,.91,iron);
  root.add(m.pack());
  for(let j=0;j<6;j++){
    const x=(j-2.5)*2.315;
    m.box(0,0,0,2.266,2.42,.666,iron);
    m.box(0,0,0,2.096,2.036,.697,orange);
    for(const s of sides){
      m.box(0,.80*s,0,2.286,.356,.74,cream);
      m.glow(0,1.133*s,0,2.245,.082,.71,'#ff5129');
      if(j===2||j===3)m.box(0,0,0,1.31,.196,.78,cream,[0,0,s*.816]);
      else for(let i=-1;i<=1;i++)m.box(i*.602,.795*s,0,.345,.362,.781,orange,[0,0,-.4]);
    }
    const obj=m.pack();root.add(obj);parts.push({obj,x});
  }
  return {root,parts};
}
export class PortView{
  constructor(scene,map){
    const root=this.root=new T.Group();scene.add(root);
    root.add(yard(map),bridge());
    const r=randomStream(3942);
    this.blocks=map.solids.map(b=>{
      const m=new Model();
      ({warehouse,stack,tower})[b.kind](m,b,r);
      const obj=m.pack();
      obj.position.set(b.x,0,b.z);root.add(obj);
      return {...b,obj};
    });
    const crane=gantry();
    this.cranes=sides.map(s=>{
      const obj=crane.clone();obj.rotation.y=s<0?PI:0;obj.position.z=s*58;
      root.add(obj);return obj;
    });
    this.signals=[];
    for(const x of [-88,-40,-8,8,40,88])for(const s of sides){
      const part=railSignal(x,s*5.6);
      this.signals.push(part);root.add(part.pole);
    }
    this.customs=[gate(),gate()];
    for(const o of this.customs)root.add(o.root);
    const stock=[0,1,2,3,4,5,6].map(freight);
    this.stock=Array.from({length:14},(_,i)=>{
      const n=i%7,obj=stock[n===0?0:n===2||n===5?2:n%2?1:3].clone();
      const pieces=[obj];
      if(n===3||n===4)pieces.push(stock[4].clone(),stock[5].clone());
      if(n===2||n===5)pieces.push(stock[6].clone());
      root.add(...pieces);return pieces;
    });
    const bar=new Model();
    bar.box(0,0,0,.89,.29,.47,gold,0,.42);
    bar.glow(0,.16,0,.8,.033,.35,'#ffef9c');
    const ingot=bar.pack(false);
    this.bars=Array.from({length:8},()=>{const mesh=ingot.clone();root.add(mesh);return mesh});
  }
  draw(g,cam,state){
    const m=g.mission,still=state.steady||state.flash===false;
    for(const {x,red,green} of this.signals){
      const danger=coming(m,x);
      green.visible=!danger;red.visible=danger&&(still||Math.sin(14*g.t)>.04);
    }
    this.stock.forEach((pieces,i)=>{
      const b=m.train[i];
      const obj=pieces[b.openedAt!=null||b.special==='flat'?1:b.special==='rescue'?2:0];
      for(const piece of pieces)piece.visible=false;
      obj.visible=distance(b,g.car)<(state.low?79:117);
      obj.position.x=b.x;obj.rotation.y=m.direction<0?PI:0;
    });
    this.bars.forEach((obj,i)=>{
      const t=(g.t-m.goldAt-i*.036)/.6;
      obj.visible=!!m.cargo&&t>=0&&t<1;
      if(!obj.visible)return;
      const arc=Math.sin(PI*t),f=ease(t);
      obj.position.set(mix(m.cargo.x+i-3.5,g.car.x,f),mix(1.3,g.car.y+1.54,f)+arc*(2.8+i%3),
        mix(0,g.car.z,f)+(i%2?1:-1)*arc);
      obj.rotation.set(i+4*t,3*t,5*t);
      obj.scale.setScalar(1-ease((t-.75)*4));
    });
    this.customs.forEach(({root,parts},i)=>{
      const p=m.gates[i];
      root.visible=!!p;
      if(!p)return;
      root.position.set(p.x,0,p.z);
      const t=p.broken?g.t-p.at:0;
      parts.forEach(({obj,x},j)=>{
        obj.visible=t<1.31;
        if(!obj.visible)return;
        obj.position.set(x+x*.102*t,Math.max(.54,1.21+(j%3+3.42)*t-6.47*t*t),
          (p.dir||1)*t*(2.48+2*(j%2)));
        obj.rotation.set(t*(3+j),x*t*.51,j*t*.26);
        obj.scale.setScalar(Math.min(1,(1.31-t)*3.4));
      });
    });
  }
}
