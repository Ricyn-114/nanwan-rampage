import {T,Model,canvas,tex,PI,tau,surface,words} from './kit.mjs';
import {randomStream,clamp} from './drive.mjs';

const dark='#211e35',black='#130f24',gold='#ffbe45',paper='#fff4cb',mint='#56efdb',pink='#ff4365',red='#cb273d';
const palettes=[
  ['#8a5145','#652e39','#ff533c','#ffe29b'],
  ['#bf894c','#6d2430','#ffba2e','#fff89a'],
  ['#643f69','#34233e','#ff367b','#ffd9b0'],
  ['#337b78','#133b4a','#39f5df','#fff1b7'],
  ['#7d644d','#573226','#ff9147','#fffad7'],
  ['#505988','#1d294f','#6eacff','#f3b6ff']
];
const font='"Microsoft YaHei","PingFang SC",sans-serif';

// Draw the translucent tube and its coloured afterglow into the same
// sign texture. The outside frame stays legible in the long street view.
export function marquee(label,skin=1,tall=false){
  const [wall,back,line,ink]=palettes[skin];
  return surface('neon-shop-'+skin+'-'+tall+'-'+label,tall?144:624,tall?128*label.length:144,(c,w,h)=>{
    c.fillStyle=back;c.fillRect(0,0,w,h);
    const gradient=c.createLinearGradient(0,0,w,h);
    gradient.addColorStop(0,'#03032027');gradient.addColorStop(.56,'#16021b9c');gradient.addColorStop(1,'#32062600');
    c.fillStyle=gradient;c.fillRect(0,0,w,h);
    c.shadowColor=line;c.shadowBlur=16;c.strokeStyle=line;c.lineWidth=7;
    c.strokeRect(6,6,w-12,h-12);
    c.lineWidth=2;c.strokeStyle=ink;c.strokeRect(7,7,w-14,h-14);
    c.fillStyle=ink;c.textBaseline='middle';c.textAlign='center';
    const str=[...label];
    if(tall){
      c.font='900 100px '+font;
      str.forEach((letter,j)=>{
        c.shadowBlur=16;c.fillText(letter,w/2,h/str.length*(j+.5));
        c.shadowBlur=1;c.strokeStyle=ink;c.lineWidth=3;
        c.strokeText(letter,w/2,h/str.length*(j+.5));
      });
    }else{
      words(c,label,w*.5,h*.5,w*.8,h*.65,ink,font,900,.14,2);
      for(const s of [-1,1])for(let j=0;j<3;j++){
        c.beginPath();c.arc(w*(.5+s*.448),h*(.26+j*.24),6,0,tau);c.fill();
      }
    }
  },.83);
}

function lantern(m,x,y,z,r=.38){
  m.cylinder(x,y+.76*r,z,r*.61,.25*r,dark,7);
  m.rock(x,y,z,r,.97*r,r,'#fd3b26',0,1);
  m.cylinder(x,y-r*.72,z,r*.54,.24*r,gold,7);
  m.glow(x,y-1.31*r,z,r*.1,.97*r,r*.1,gold);
  m.glow(x,y,z,1.51*r,.86*r,1.49*r,'#ff5233');
}

function theatre(m,b){
  const w=b.w*.51,y=b.h-.93;
  m.box(0,y+.39,0,2*w,1.15,b.d+.78,b.skin===2?'#852959':red);
  for(const s of [-1,1]){
    m.glow(0,y+s*.41+.44,0,2*w+.09,.12,b.d+.91,pink);
    m.box(0,8,s*(b.d/2+.4),b.w*.97,4.85,1.6,dark);
    m.box(0,5.52,s*(b.d/2+1.24),b.w+.16,.48,3.53,red);
    m.glow(0,5.67,s*(b.d/2+2.94),b.w+.18,.28,.21,paper);
    for(let j=-9;j<=9;j++)m.glow(j*b.w/19,5.26,s*(b.d/2+2.7),.22,.17,.22,gold);
    for(const k of [-1,1])for(let j=0;j<4;j++)
      m.glow(k*(w-.61-j*.43),11.86,s*(b.d/2+.22),.22,7.54,.38,j%2?gold:pink);
    m.decal(0,8.1,s*(b.d/2+1.25),b.w*.91,4.55,marquee(b.label,b.skin),s<0?PI:0);
    for(let j=0;j<8;j++)m.at(0,13,s*(b.d/2+.43),[0,0,j*PI/4],()=>{
      m.glow(0,1.57,0,.34,1.44,.31,j%2?gold:mint);
    });
  }
}

function build(b,id){
  const {w,d,h,skin}=b;
  const [wall,awning,line,ink]=palettes[skin],m=new Model(),rand=randomStream(447+id);
  const shop=b.kind==='fruit',hotel=b.kind==='hotel',film=b.kind==='cinema';
  const name=marquee(b.label,skin);
  m.box(0,h*.5,0,w,h,d,wall,0,.45);
  m.box(0,2.02,0,w+.17,4.04,d+.17,dark);
  m.box(0,.23,0,w+.68,.46,d+.68,wall);
  m.box(0,h-.28,0,w+.49,.56,d+.49,awning);
  m.box(0,h+.24,0,w*.92,.52,d*.88,dark);
  m.box(0,4.07,0,w+.57,.4,d+.57,awning);
  if(!shop){
    m.box(w*.15,h+.91,-d*.15,w*.43,1.52,d*.41,wall);
    for(const s of [-1,1]){
      m.cylinder(s*1.45,h+1.74,-d*.15,1.16,.23,dark,10);
      m.box(s*w*.39,h+.68,d*.26,1.17,1.57,2.81,dark);
    }
    for(let j=0;j<5;j++)m.box(-w*.32,h+.49,-j*.74,w*.16,.19,.18,wall);
  }
  if(hotel){
    for(const s of [-1,1])for(const t of [-1,1])m.glow(s*w*.49,h*.56,t*d*.5,.25,h*.86,.2,line);
    m.glow(0,h-.29,0,w+.6,.19,d+.6,line);
    m.cylinder(0,h+2.81,0,.12,5,black,5);
    m.glow(0,h+5.37,0,.33,.34,.37,pink);
  }
  // The display window occupies the bottom floor. The reverse side
  // may line a shortcut, so all four sides have lit doors and cornices.
  for(const s of [-1,1]){
    for(const axis of [0,1]){
      const width=axis?d:w,depth=axis?w:d;
      const angle=axis?s*PI/2:s<0?PI:0;
      m.at(axis?s*depth*.5:0,0,axis?0:s*depth*.5,angle,()=>{
        const n=Math.max(2,Math.floor(width/3.4)),span=width/n;
        for(let j=0;j<n;j++){
          const x=(j+.5)*span-width*.5;
          m.box(x,1.98,.13,span-.26,3.11,.14,j%3?'#302d46':'#202737');
          m.glow(x,3.19,.23,span-.45,.37,.09,j%3?ink:line);
          if(j!==Math.floor(n/2)){
            m.box(x,1,.28,span*.91,1.25,.25,awning);
            m.glow(x,2.13,.29,span*.79,.95,.09,skin===1?'#fbaf40':j%2?'#cb7355':'#63a2a3');
            m.box(x,2.21,.37,.13,1.5,.14,black);
          }
        }
        const wide=width>=11;
        if(!axis||wide&&(id%3!==1||film)){
          if(!film||axis){
            m.box(0,5.22,.41,width*.92,2.33,.83,black);
            const sideText=axis&&b.label==='永昌金行'?marquee(b.x===148?'足金首饰':'黄金回收',0):name;
            m.decal(0,5.21,.85,Math.min(15,width*.9),2.28,sideText);
            m.glow(0,4.02,.94,width*.92,.13,.13,line);
            if(film&&axis)for(const v of [-1,1])for(let i=-9;i<=9;i++){
              m.glow(i*1.38,5.22+v*.96,.92,.18,.13,.12,ink);
            }
          }
        }
        if(!axis&&!film){
          if(s===Math.sign(b.z)||shop){
            const cnt=Math.floor(width/1.16);
            for(let j=0;j<cnt;j++){
              const u=width/cnt,x=(j+.5)*u-width/2,tint=j%2?awning:skin===1?gold:'#f0c988';
              m.box(x,3.39,.96,u,.17,1.94,tint,[.48,0,0]);
              m.box(x,2.87,1.79,u,.38,.18,tint);
            }
          }
          for(const r of [-1,1])lantern(m,r*width*.41,3.33,2.17,.42);
        }
        const ny=Math.max(0,Math.floor((h-6.24)/2.78));
        for(let i=0;i<ny;i++){
          if(film&&!axis)break;
          const y=7.99+i*2.76;
          const nx=Math.floor(width/3.54),dx=width/nx;
          for(let j=0;j<nx;j++){
            const x=(j+.5)*dx-width*.5;
            const tint=rand();
            if(tint>.44)m.glow(x,y,.053,2.21,1.41,.115,tint>.81?'#ffdb90':tint>.64?'#a08783':'#6a81a8');
            else m.box(x,y,.06,2.25,1.47,.13,'#252639');
            if(tint>.44){
              m.box(x,y,.16,.12,1.51,.08,black);
              m.box(x,y+.28,.17,2.24,.12,.08,black);
            }
            if(tint<.18){
              m.box(x+.52,y-.87,.4,.94,.63,.72,'#bcafa1');
              m.box(x+.63,y-.87,.77,.48,.42,.04,awning);
              for(const k of [-1,0,1])m.box(x+.63,y-.87+k*.11,.81,.49,.064,.04,'#a19387');
            }
          }
          m.box(0,y-.92,.16,width,.16,.26,awning);
        }
      });
    }
  }
  if(film)theatre(m,b);
  if(!shop&&h>10){
    const side=Math.sign(b.z),x=(id%2?1:-1)*w*.34;
    const tall=Math.min(10.7,h-4.96),y=h-tall*.5+.59;
    const z=side*(d*.5+2.05);
    for(const t of [-1,1]){
      m.box(x,y+t*tall*.32,side*(d*.5+1),.18,.18,2.4,dark);
      m.glow(x,y+t*(tall*.5+.15),z,.87,.18,2.91,line);
      m.decal(x+t*.44,y,z,2.64,tall,marquee(b.label,skin,true),t*PI/2);
    }
    m.box(x,y,z,.84,tall+.27,2.87,black);
  }
  const obj=m.pack();obj.position.set(b.x,0,b.z);
  return {...b,obj};
}

function pavement(map){
  const c=canvas(2464,2032),r=randomStream(317);
  c.scale(8,8);c.translate(154,127);
  const rect=(x,z,w,h,col)=>{c.fillStyle=col;c.fillRect(x-w/2,z-h/2,w,h)};
  rect(0,0,308,254,'#433b50');
  for(let i=0;i<54000;i++)
    rect(r()*308-154,r()*254-127,r()*.38+.09,.09+r()*.11,i%2?'#130d1d2f':'#b2a4cd21');
  const xs=[-132,-76,0,76,132],zs=[-106,-56,0,56,106];
  function lane(len,holes){
    for(let i=-len;i<=len;i++){
      if(holes.some(p=>Math.abs(p-i)<8.7))continue;
      for(const s of [-1,1]){
        rect(i,s*8.72,1.01,.18,'#cfc5bd');
        rect(i,s*8.21,1.02,.06,'#ddd3bb');
        if(i%4)rect(i,s*.2,1.02,.16,'#f0b44f');
        if(i%8===0)rect(i,s*4.31,3.2,.15,'#c5bfb2');
        if(i%12===0){
          rect(i,s*8.1,2,.51,'#252236');
          for(let j=-4;j<=4;j++)rect(i+.2*j,s*8.1,.056,.49,'#786c77');
        }
      }
    }
    for(const p of holes)for(const s of [-1,1]){
      rect(p+s*12,s*4.19,.43,7.45,'#dac7a9');
      for(let i=-7;i<=7;i++)if(i)rect(p+s*10.15,i*1.01,2.13,.61,'#bba998');
    }
  }
  for(const z of zs){c.save();c.translate(0,z);lane(153,xs);c.restore()}
  for(const x of xs){c.save();c.translate(x,0);c.rotate(PI/2);lane(126,zs);c.restore()}
  for(const x of xs)for(const z of zs){
    c.save();c.translate(x,z);
    for(let j=0;j<4;j++){
      c.rotate(PI/2);
      for(let i=0;i<9;i++){
        c.strokeStyle='#100e1a32';c.lineWidth=.19;
        c.beginPath();c.arc(8,8,4+r()*12,PI,PI*1.5);c.stroke();
      }
    }
    c.restore();
  }
  for(const b of map.solids){
    const {x,z,w,d,skin}=b;
    rect(x,z,w+4.8,d+4.8,'#211d33');
    rect(x,z,w+4.51,d+4.51,'#887278');
    rect(x,z,w+4.09,d+4.09,'#6c5c69');
    for(let i=-w/2;i<w/2;i+=1.8)rect(x+i,z,.07,d+4.1,'#48394b');
    for(let i=-d/2;i<d/2;i+=1.8)rect(x,z+i,w+4.1,.07,'#48394b');
    const line=palettes[skin][2];
    for(const s of [-1,1]){
      const y=z+s*(d/2+2);
      const glow=c.createRadialGradient(x,y,0,x,y,12);
      glow.addColorStop(0,line+'8c');glow.addColorStop(1,line+'00');
      rect(x,y,24,24,glow);
    }
  }
  for(const s of [-1,1]){
    rect(0,124*s,308,5.83,'#635369');rect(151*s,0,5.83,254,'#655269');
    for(let x=-153;x<154;x+=1.6){
      rect(x,121.12*s,1.57,.42,x%3<1?'#fdce68':'#342a3d');
      if(Math.abs(x)<126)rect(148.2*s,x,.42,1.58,x%3>2?'#e3b35a':'#292233');
    }
  }
  const t=tex(c.canvas);
  const mesh=new T.Mesh(new T.PlaneGeometry(308,254),new T.MeshLambertMaterial({
    map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.19
  }));
  mesh.rotation.x=-PI/2;mesh.receiveShadow=true;return mesh;
}

function towerWindows(seed){
  return surface('neon-towers-'+seed,128,384,(ctx,w,h)=>{
    const rng=randomStream(seed*311+7);
    ctx.fillStyle=['#201a36','#301e33','#142133','#1f203b'][seed];
    ctx.fillRect(0,0,w,h);
    for(let j=0;j<18;j++)for(let k=0;k<5;k++){
      const f=rng();
      ctx.fillStyle=f<.45?'#19162c':f<.6?'#d89d65':f<.81?'#504073':'#655870';
      ctx.fillRect(6+k*24,8+j*21,17,9);
    }
  },.61);
}
function skyline(){
  const m=new Model(),r=randomStream(807);
  const flat=['#343250','#333d60','#4c3459','#513849','#454568'];
  const glass=[0,1,2,3].map(towerWindows);
  for(const s of [-1,1])for(const axis of [0,1]){
    const length=axis?128:154;
    m.at(axis?s*154:0,0,axis?0:s*127,axis?-s*PI/2:s>0?PI:0,()=>{
      m.box(0,-2.3,-28,2*length+80,4.36,56,dark);
      for(let i=-length+7;i<length;i+=14){
        if(axis&&s>0&&Math.abs(i-83)<20)continue;
        const skin=Math.floor(r()*6);
        const h=8+r()*10;
        m.box(i,h*.5,-6,13.98,h,12,flat[Math.floor(r()*5)]);
        m.box(i,2.31,.2,13.95,4.63,.4,dark);
        m.glow(i,4.61,.54,13.86,.22,.14,palettes[skin][2]);
        m.box(i,h-.46,.27,14,.58,.63,black);
        m.glow(i,h-.22,.63,13.86,.11,.16,palettes[skin][2]);
        m.box(i+6.73,h*.5,.28,.42,h,.57,black);
        for(let j=-2;j<=2;j++)m.box(i+j*2.5,3.93,.92,2.47,.37,1.74,j%2?flat[skin%5]:red,[.36,0,0]);
        for(let k=-2;k<=2;k++){
          m.glow(i+k*2.67,2.31,.43,2.38,2.58,.14,k%2?'#c88849':'#814555');
          m.box(i+k*2.67,2.02,.57,2.62,.12,.14,black);
        }
        for(let j=0;j<3;j++)for(let y=8.1;y<h-.5;y+=2.8){
          const x=i+(j-1)*4;
          if(r()>.46)m.glow(x,y,.08,2.15,1.47,.19,r()>.5?'#775c73':'#f9b365');
          else m.box(x,y,.07,2.16,1.56,.16,dark);
        }
        const label=['海滨茶座','金湾旅馆','南湾百货','月光歌厅','大新商店','深夜冰室'][skin];
        m.decal(i,5.83,.48,11.27,1.93,marquee(label,skin));
      }
      for(let i=-length-20;i<length+26;i+=20){
        const h=21+r()*57,x=i+r()*6,z=-23-r()*11;
        m.box(x,h*.5,z,19,h,16,flat[Math.floor(r()*5)],0,.31);
        m.box(x,h+1.54,z,11,3.1,9,dark);
        m.glow(x,h-.64,z,19.1,.42,16.2,r()>.5?mint:pink);
        m.glow(x,h+3.14,z,.58,.59,.62,red);
        const sheet=glass[Math.floor(r()*4)];
        m.decal(x,h*.49,z+8.08,18,h*.91,sheet);
        for(const t of [-1,1])m.decal(x+t*9.56,h*.49,z,15,h*.92,sheet,t*PI/2);
      }
    });
  }
  return m.pack(false,true);
}

function gate(name,skin){
  const m=new Model(),t=palettes[skin][2];
  m.box(0,11,0,23.86,1.81,1.37,dark);
  for(const s of [-1,1]){
    m.glow(0,11+s*.87,0,23.95,.18,1.39,t);
    m.box(0,11,.93*s,13.73,3.61,.52,black);
    m.decal(0,11,s*1.21,13.53,3.42,marquee(name,skin),s<0?PI:0);
    for(const j of [1,2,3,4]){
      lantern(m,(6.2+j*1.15)*s,9.09,0,.58);
      m.glow((6.2+j*1.15)*s,11,0,.34,.37,1.42,gold);
    }
  }
  for(const s of [-1,1]){
    m.box(s*15.96,10.51,0,11.76,.48,.58,red);
    m.glow(s*15.96,10.11,0,11.82,.13,.62,gold);
    m.box(s*11.48,10.25,0,.86,4.32,.86,red);
    m.glow(s*11.48,10.13,0,.29,3.85,.89,gold);
    m.box(s*4.56,13.24,0,12.89,.64,3.64,dark,[0,0,-s*.092]);
    m.box(s*10.87,12.79,0,3.83,.65,3.47,dark,[0,0,s*.28]);
    m.glow(s*10.89,12.63,0,3.85,.09,3.52,t,[0,0,s*.28]);
    for(let i=0;i<4;i++)m.box(s*(7.5+i*.98),10.17-i*.33,0,1.05,.17,.8,red);
  }
  return m.pack(false,true);
}

function glowPool(parent,blocks){
  const g=canvas(96,96),grad=g.createRadialGradient(48,48,0,48,48,48);
  grad.addColorStop(0,'#ffffff');grad.addColorStop(.085,'#ffffffb3');
  grad.addColorStop(.3,'#ffffff58');grad.addColorStop(1,'#ffffff00');
  g.fillStyle=grad;g.fillRect(0,0,96,96);
  const texMap=tex(g.canvas);
  const lamps=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    map:texMap,blending:T.AdditiveBlending,transparent:true,opacity:.48,depthWrite:false,fog:false
  }),220);
  lamps.frustumCulled=false;
  parent.add(lamps);
  const points=[];
  for(const b of blocks){
    for(const s of [-1,1]){
      const color=new T.Color(palettes[b.skin][2]);
      points.push({b,x:b.x,y:4.23,z:b.z+s*(b.d*.5+1.72),color,r:7.13});
      if(b.kind!=='fruit')points.push({b,x:b.x+s*(b.w*.5+1.15),y:4.09,z:b.z,color,r:5.76});
    }
  }
  const matrix=new T.Object3D(),color=new T.Color();
  return (cam,low)=>{
    lamps.count=0;lamps.visible=!low;
    if(low)return;
    matrix.quaternion.copy(cam.quaternion);
    for(const p of points){
      if(!p.b.obj.visible)continue;
      const d2=(p.x-cam.position.x)**2+(p.z-cam.position.z)**2;
      if(d2>125*125)continue;
      matrix.position.set(p.x,p.y,p.z);matrix.scale.setScalar(p.r);matrix.updateMatrix();
      lamps.setMatrixAt(lamps.count,matrix.matrix);
      lamps.setColorAt(lamps.count++,color.copy(p.color).multiplyScalar(clamp(1-d2/15625)));
    }
    lamps.instanceMatrix.needsUpdate=true;
    if(lamps.instanceColor)lamps.instanceColor.needsUpdate=true;
  };
}

export class Market{
  constructor(parent,map){
    this.root=new T.Group();parent.add(this.root);
    this.root.add(pavement(map),skyline());
    this.blocks=map.solids.map(build);
    for(const b of this.blocks)this.root.add(b.obj);
    this.lights=glowPool(this.root,this.blocks);
    this.arches=[];
    for(const [x,z,a,text,skin] of [
      [-54,106,-PI/2,'南湾金街',1],[37,-106,PI/2,'金器一条街',2],
      [-132,28,0,'永乐夜市',0],[132,28,PI,'东门食街',3]
    ]){
      const o=gate(text,skin);
      o.position.set(x,0,z);o.rotation.y=a;
      this.arches.push(o);this.root.add(o);
    }
  }
  draw(g,cam,state){
    this.lights(cam,state.low);
    for(const o of this.arches){
      const axis=Math.abs(Math.sin(o.rotation.y))>.5?'x':'z';
      const x=o.position[axis];
      o.visible=(cam.position[axis]-x)*(g.car[axis]-x)>0&&Math.abs(cam.position[axis]-x)>4;
    }
  }
}
