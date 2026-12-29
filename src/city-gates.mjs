import {Model,PI,sign,tint} from './kit.mjs';
import {randomStream} from './drive.mjs';

// Kept separate from the permanent solids: these obstacles yield on impact.
// The renderer, scoring and collision code all use this stable array order.
export const gates=[
  {x:10.5,z:-40.4,w:8.6,d:.48,h:3.88,label:'冲进片场',kind:'glass'},
  {x:5,z:38.65,w:7.6,d:.48,h:3.9,label:'撞开旅社大门',kind:'glass'},
  {x:-85.43,z:-52.5,w:.62,d:12.55,h:3.95,label:'掀翻卷闸',kind:'shutter'},
  {x:64,z:-69.4,w:9.68,d:.62,h:2.72,label:'冲破工地围挡',kind:'wood'}
];

const gold='#f4ad36',paper='#f6e8c3',ink='#2c3438',iron='#4f5b5a';
const mint='#a0e5e3',red='#b43b24',jade='#245f55',shadeWood='#805333';
const palette=(r,a)=>a[Math.floor(r()*a.length)];

// The splinters are authored on the same local axes as the gate. Only the
// warehouse runs north/south, so a single exact axis swap covers all four.
function pieceWriter(gate,pieces){
  return (u,y,z,w,h,d,c)=>{
    if(gate.w<gate.d)pieces.push({x:gate.x+z,y,z:gate.z-u,w:d,h,d:w,c});
    else pieces.push({x:gate.x+u,y,z:gate.z+z,w,h,d,c});
  };
}

function lettering(m,x,y,z,w,h,name,bg,fg,sub=''){
  const face=sign(name,bg,fg,sub,{ratio:w/h,font:'"SimHei","Microsoft YaHei",sans-serif'});
  m.box(x,y,0,w+.064,h+.067,z*2-.027,tint(bg,.7));
  for(const side of [-1,1])m.decal(x,y,z*side,w,h,face,side<0?PI:0);
}
function caution(m,x,y,z,w){
  const n=Math.max(2,Math.round(w/.45)),step=w/n;
  m.box(x,y,z,w,.219,.074,ink);
  for(let i=0;i<n;i++){
    const l=x+(i-n/2)*step,r=l+step*.52;
    for(const s of [-1,1]){
      const v=z+s*.044;
      m.face([[l,y-.109,v],[r,y-.109,v],[r+.124,y+.109,v],[l+.124,y+.109,v]],gold,true);
    }
  }
}
function fracture(m,x,y,z,r){
  // A few small, irregular splits catch light on the laminated panes.
  for(let j=0;j<8;j++){
    const angle=j*PI/4+r()*.52,len=.23+r()*.35;
    const cx=x+Math.cos(angle)*len*.54,cy=y+Math.sin(angle)*len*.54;
    const u=x+Math.cos(angle+.11)*len,v=y+Math.sin(angle+.11)*len;
    m.pipe([x,y,z],[cx,cy,z],.012,'#e9faf4',3);
    m.pipe([cx,cy,z],[u,v,z],.009,'#c6e8eb',3);
    if(j%2)m.pipe([cx,cy,z],[cx+.09,cy-.141,z],.008,'#e2f8e6',3);
  }
}

function glassDoor(m,gate,write,r,cinema){
  const width=gate.w,h=gate.h,head=h-.91,step=(width-.24)/6;
  const trim=cinema?red:jade;
  const seal=cinema?'#edc278':'#d6b06d';
  m.box(0,.12,0,width,.217,.233,iron);
  m.box(0,head-.02,0,width,.142,.241,seal);
  for(let j=0;j<6;j++){
    const x=(j-2.5)*step;
    m.film(x,(head+.16)/2,0,step-.063,head-.19,cinema?'#81ccd9':'#8bdec7',.34);
    // Diagonal highlights stay on their own pane, including the two leaves.
    m.film(x-.126,1.76,.008,.219,2.246,'#cefff6',.24,[0,0,-.331]);
    m.film(x+.148,1.81,.012,.055,2.068,'#fffdea',.41,[0,0,-.331]);
    m.box(x,.91,0,step,.151,.051,trim);
    m.box(x,.798,0,step,.031,.053,seal);
    if(j===2||j===3){
      const pull=(j===2?-1:1)*.183;
      m.box(pull,1.497,0,.055,.671,.181,seal);
      m.box(pull,1.209,0,.111,.079,.215,iron);
    }
    // Several nonuniform shards per pane, plus the bottom kick plate.
    for(let k=0;k<7;k++){
      write(x+(r()-.5)*step*.45,.34+k*.378+r()*.13,(r()-.5)*.068,
        .19+r()*.49,.12+r()*.44,.038+r()*.057,palette(r,[mint,'#66bace','#f6fff7','#a5cdd1','#dbf5f1']));
    }
    write(x,.123,0,step*.894,.154,.148,iron);
    write(x,head+.41,0,step*.837,.54,.16,trim);
  }
  for(let j=0;j<=6;j++){
    const x=(j-3)*step,s=j===0||j===6?.151:.069;
    m.box(x,head*.5,0,s,head,.121,iron);
    m.box(x-.009,head*.5,0,s*.48,head-.027,.13,seal);
    write(x,1.561,0,.076,1.549,.106,seal);
  }
  fracture(m,-step*.61,1.68,.027,r);
  fracture(m,step*1.377,2.163,.026,r);
  m.box(0,h-.438,0,width,.876,.367,trim);
  m.box(0,h-.054,0,width,.108,.47,seal);
  lettering(m,0,h-.461,.219,Math.min(5.7,width*.704),.739,cinema?'星海片場':'海濱旅社',trim,paper);
  for(let s of [-1,1]){
    const x=s*(width*.425);
    for(let k=-1;k<=1;k++)m.box(x,h-.458+k*.126,0,width*.107,.053,.41,seal);
    caution(m,s*(width*.39),.917,0,width*.188);
  }
}

function roller(m,gate,write,r){
  const width=gate.d,h=gate.h;
  const rail='#747f7b',slat='#789397',rust='#90583c';
  const n=7,span=(width-.32)/n;
  m.box(0,h-.44,0,width,.862,.506,iron);
  m.box(0,h-.114,0,width,.201,.61,rail);
  lettering(m,0,h-.481,.294,5.751,.702,'三倉西閘','#235858',paper);
  for(let side of [-1,1]){
    const x=side*(width*.5-.164);
    m.box(x,1.625,0,.289,3.25,.421,iron);
    m.box(x,1.59,0,.111,3.172,.466,rail);
    for(let j=0;j<5;j++)m.box(x,.183+j*.313,0,.305,.149,.48,gold);
    caution(m,side*4.5,h-.49,.274,2.198);
    caution(m,side*4.5,h-.49,-.274,2.198);
  }
  // A damaged shutter with a lifted corner and holes between bent slats.
  for(let j=0;j<n;j++){
    const x=(j-(n-1)/2)*span;
    const gap=[.079,.121,.248,.466,.344,.131,.084][j];
    const rowH=(h-.842-gap)/8;
    for(let k=0;k<8;k++){
      const y=gap+(k+.5)*rowH;
      const color=palette(r,[slat,'#748b8e','#7c9698','#839c9b']);
      const missing=(k===4||k===5)&&(j===2||j===4);
      if(missing){
        for(let t of [-1,1])m.box(x+t*span*.46,y,0,span*.074,rowH,.123,ink);
        continue;
      }
      const z=(j===3||j===4)&&k<2?.086:0;
      m.box(x,y,z,span-.024,rowH-.018,.115,color);
      m.box(x,y-rowH*.39,z,span-.024,.055,.157,tint(color,.684));
      if(k===0)for(let s of [-1,1])caution(m,x,y,z+s*.084,span-.018);
      if(r()>.76)m.box(x+(r()-.5)*span*.7,y-.05,z,.13,.057,.142,rust);
      write(x,y,z,span-.037,rowH-.021,.085,color);
    }
    write(x,h-.451,0,span-.044,.487,.269,iron);
  }
  lettering(m,0,1.856,.162,2.73,.632,'貨車出入',red,paper);
}

function barricade(m,gate,write,r){
  const width=gate.w,h=gate.h;
  const woods=['#b2773e','#cd9050','#a26f43','#cf9a5c','#b28153'];
  const boardWidth=(width-.236)/16;
  for(let j=0;j<16;j++){
    const x=(j-7.5)*boardWidth,height=h-.233-r()*.38;
    const tilt=(r()-.5)*.068;
    const paint=palette(r,woods);
    for(let k=0;k<2;k++){
      const y=(k+.5)*height*.5;
      m.box(x-(y-1)*tilt,y,0,boardWidth*.835,height*.5-.015,.106,paint,[0,0,tilt],.145);
      write(x,y,0,boardWidth*.824,height*.5-.025,.117,paint);
    }
    m.box(x+boardWidth*.19,1.06,0,.028,1.649,.123,tint(paint,.56),[0,0,tilt]);
  }
  for(let j=-2;j<=2;j++){
    const x=j*(width-.262)/4;
    m.box(x,h*.5,0,.158,h,.343,iron);
    for(let y of [.36,1.68,2.521])m.box(x,y,0,.218,.135,.413,'#adac92');
    write(x,1.281,0,.14,2.119,.203,iron);
  }
  for(let j=0;j<4;j++){
    const x=(j-1.5)*width*.25;
    for(let side of [-1,1]){
      const paint=palette(r,woods);
      const angle=(j%2===0?1:-1)*side*.624;
      m.box(x,1.101,side*.142,width*.272,.159,.088,paint,[0,0,angle]);
      m.box(x,.467,side*.193,width*.246,.226,.131,shadeWood);
      caution(m,x,1.518,side*.258,width*.232);
      write(x,1.101,side*.142,width*.211,.165,.089,paint);
      write(x,.467,side*.193,width*.241,.193,.118,shadeWood);
    }
  }
  m.box(0,2.531,0,width,.104,.252,iron);
  lettering(m,0,2.123,.292,3.87,.892,'施工重地',red,paper);
  for(let i=-2;i<=2;i++)write(i*.744,2.218,0,.714,.616,.167,red);
}

export function makeGates(scene){
  return gates.map((gate,index)=>{
    const m=new Model(),pieces=[],write=pieceWriter(gate,pieces),r=randomStream(943+index*527);
    if(gate.kind==='glass')glassDoor(m,gate,write,r,index===0);
    else if(gate.kind==='shutter')roller(m,gate,write,r);
    else barricade(m,gate,write,r);
    const obj=m.pack();
    obj.position.set(gate.x,0,gate.z);
    if(gate.d>gate.w)obj.rotation.y=PI/2;
    obj.name=gate.label;
    scene.add(obj);
    return {obj,pieces};
  });
}
