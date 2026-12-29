import {T, Model, PI, sign, surface, age, words, tex, canvas} from './kit.mjs';
import {clamp, ease, randomStream} from './drive.mjs';
import {ambushView} from './ambush-view.mjs';

// The transom is our origin. +x points along the gangway towards the street.
const stern=-112, berth=-27;
const jade='#116458',pine='#124c47',rubber='#222e33',steel='#52636b',ivory='#ffeed0';
const ochre='#ffae2e',scarlet='#e74624',glass='#244552',mint='#4affa5',lit='#fff5c1';
const sides=[-1,1],east=PI/2;
function add(parent,model,cast=true){
  const group=model.pack(cast,true);
  parent.add(group);
  return group;
}

function ring(m,x,y,z,a){
  m.at(x,y,z,a,()=>{
    for(let i=0;i<12;i++){
      const t=i*PI/6;
      m.box(.386*Math.sin(t),.386*Math.cos(t),0,.24,.152,.156,i%3?scarlet:ivory,[0,0,-t]);
    }
  });
}

function hull(m){
  const plan=[[0,-7],[-.55,-7.52],[-18.3,-7.52],[-21.8,-6.25],[-23.7,-3.65],
    [-24,0],[-23.7,3.65],[-21.8,6.25],[-18.3,7.52],[-.55,7.52],[0,7]];
  const at=([x,z],y,k=1)=>[(x+12)*k-12,y,z*k];
  const bands=[[-1.53,.956,scarlet],[-.82,.996,pine],[-.39,1,rubber],[-.18,1.004,ivory],[0,1]];
  for(let i=0;i<plan.length;i++){
    const a=plan[i],b=plan[(i+1)%plan.length];
    for(let j=1;j<bands.length;j++){
      const [lo,l,paint]=bands[j-1],[hi,h]=bands[j];
      m.face([at(a,lo,l),at(a,hi,h),at(b,hi,h),at(b,lo,l)],paint,true);
    }
    if(i===plan.length-1)continue;
    const high=i>=2&&i<=7?.9:.43;
    m.face([at(a,0),at(b,0),at(b,high),at(a,high)],jade,true);
    m.pipe(at(a,high),at(b,high),.115,ivory,6);
    m.pipe(at(a,high*.52),at(b,high*.52),.061,ochre,5);
    if(high>.5){
      m.pipe(at(a,1.7),at(b,1.7),.067,ivory,6);
      m.pipe(at(a,.91),at(a,1.7),.061,ivory,5);
    }
  }
  m.face(plan.map(p=>at(p,0)),steel,true);
  for(const [y,k,c] of [[-1.14,1.15,'#265f64'],[-1.12,1.07,'#173f4a']]){
    m.face(plan.map(p=>at(p,y,k)),c,true);
  }
  for(const s of sides){
    const z=s*7.36;
    for(let i=0;i<9;i++){
      const x=-1-i*2.1;
      m.box(x,.81,z,.085,.98,.09,ivory);
      if(i%2===0){
        m.cylinder(x,-.29,s*7.64,.56,.315,rubber,10,[east,0,0]);
        m.cylinder(x,-.29,s*7.64,.279,.338,pine,10,[east,0,0]);
        for(const k of sides)m.pipe([x+k*.18,.165,s*7.8],[x,.67,z],.039,'#bea47e',5);
      }
    }
    for(const y of [.79,1.3])m.box(-9.4,y,z,17,.076,.091,ivory);
    ring(m,-4.57,.94,z-s*.15,s>0?PI:0);
    // Edge walkways, scuppers and mooring bitts sit outside the 12 m driving lane.
    m.box(-9.1,.077,6.72*s,18,.15,1.37,'#92836b');
    m.box(-9.1,.133,6.1*s,18,.23,.22,ochre);
    for(let i=0;i<9;i++)m.box(-1-2*i,.147,6.1*s,.86,.23,.235,rubber);
    for(const x of [-.81,-10.6,-17.16]){
      m.box(x,.211,6.71*s,1.16,.162,.68,rubber);
      for(const k of sides){
        m.cylinder(x+k*.27,.507,6.71*s,.159,.448,rubber,7);
        m.cylinder(x+k*.27,.78,6.71*s,.216,.13,ochre,7);
      }
    }
  }
  m.box(-18.27,.204,0,.36,.4,12,rubber);
  for(let j=-5;j<=5;j++)m.box(-18.27,.224,j,.381,.392,.58,ochre);
}

// A worn roll-on deck, with inset tie-downs and shadow under the wheelhouse.
function deck(m){
  const mat=surface('ferry.deck',768,1152,(g,w,h)=>{
    const r=randomStream(171);
    g.fillStyle='#596764';g.fillRect(0,0,w,h);
    for(let i=0;i<6;i++)for(let j=0;j<9;j++){
      g.fillStyle=r()<.5?'#66716d':'#636e6b';
      g.fillRect(1+128*i,1+128*j,125,125);
      g.fillStyle='#364446';
      for(let u of [8,120])for(let v of [8,120])g.fillRect(i*128+u,j*128+v,3,3);
    }
    for(let x of [29,w-29]){
      g.fillStyle='#fee6b8';g.fillRect(x-5,0,10,h);
      for(let k=0;k<12;k++){
        g.fillStyle='#314043';g.beginPath();g.arc(x,35+96*k,8,0,7);g.fill();
      }
    }
    for(let i=0;i<3;i++){
      const x=w/2+(i-1)*222;
      for(let s of sides){
        for(let j=0;j<21;j++){
          g.fillStyle='#291f230a';
          g.fillRect(x+s*57+r()*36-21,h,6+20*r(),-h*r());
        }
        g.fillStyle='#feebbd';
        g.fillRect(x+99*s,86,7,64);
        g.fillRect(x+99*s,86,-62*s,8);
        g.fillRect(x+99*s,523,7,64);
        g.fillRect(x+99*s,579,-62*s,8);
      }
      words(g,'0'+(i+1),x,320,122,126,'#f1d9a8','Impact, sans-serif');
    }
    age(g,w,h,.48);
  });
  m.decal(-9,.01,0,12,18,mat,[-east,east,0]);
}

function wheelhouse(m){
  // Asymmetric bridge leaves a clear view from the bow to the car.
  m.at(-20.4,0,-2.09,0,()=>{
    m.box(0,.84,0,4.02,1.66,7.14,jade,0,.32);
    m.box(0,1.53,0,4.12,.24,7.25,ochre);
    m.box(0,1.91,0,4.76,.52,8.61,ivory);
    m.box(0,2.91,0,3.66,1.68,7.27,ivory);
    m.box(0,3.08,0,3.73,1.08,7.37,glass);
    m.box(0,3.78,0,4.1,.314,7.79,ivory);
    m.box(0,4.01,0,4.43,.21,8.16,jade);
    m.box(0,4.16,0,4.26,.098,8.03,'#a7bca3');
    for(const s of sides){
      for(let j=-3;j<=3;j++){
        m.box(1.88*s,3.08,j*1.155,.143,1.17,.113,ivory);
        if(j<3)m.box(1.87*s,3.29,j*1.155+.58,.042,.48,1.06,'#41606c');
      }
      for(let j=-2;j<=2;j++)m.box(j*.854,3.08,3.71*s,.103,1.13,.122,ivory);
      for(let j=-3;j<=3;j++)m.box(2.31*s,2.511,j*1.357,.066,.84,.064,ivory);
      m.box(2.31*s,2.947,0,.072,.07,8.22,ivory);
      m.box(2.31*s,2.51,0,.061,.053,8.22,ivory);
      m.box(0,2.947,s*4.11,4.66,.071,.09,ivory);
      m.box(0,4.348,s*3.87,.49,.36,.43,rubber);
      m.glow(0,4.484,s*3.895,.47,.18,.43,s===1?mint:'#ff492e');
      ring(m,0,2.65,s*4.159,s>0?0:PI);
    }
    for(let i=0;i<3;i++){
      m.cylinder(i*1.17-1.17,.934,3.603,.28,.146,ivory,10,[east,0,0]);
      m.cylinder(i*1.17-1.17,.934,3.626,.214,.15,glass,10,[east,0,0]);
    }
    m.decal(2.028,.85,.19,4.37,1.045,sign('銀燕號',pine,ivory,'SILVER SWALLOW',{ratio:4.2}),east);
    m.box(2.038,.7,-2.69,.089,1.43,.904,ivory);
    m.box(2.1,1.07,-2.69,.076,.489,.56,glass);
    ring(m,2.12,.849,3.015,east);
    // Raked funnel, radar mast and stays.
    for(const [y,h,c] of [[.62,1.24,scarlet],[1.33,.18,ivory],[1.68,.54,rubber]]){
      m.cylinder(-.52+y*.19,4.17+y,-1.8,.64,h,c,10,[0,0,-.19]);
    }
    m.cylinder(.36,5.69,1.19,.105,3.04,ivory,7,0,.59);
    m.box(.36,6.81,1.19,.544,.192,.539,pine);
    m.box(.36,5.77,1.19,.166,.135,3.05,ivory);
    for(const s of sides){
      m.pipe([.36,6.55,1.19],[.36,4.2,s*3.44],.036,rubber,4);
      m.cylinder(.36,6.15,1.19+s*1.4,.039,.78,rubber,4);
    }
  });
  // Bow derrick, deck lockers, and anchor windlass.
  for(const x of [-19.72,-20.84]){
    m.box(x,.469,4.38,.96,.94,1.72,'#b06c36');
    m.box(x,.93,4.38,.99,.11,1.76,'#da9453');
    for(const s of sides)m.box(x,.525,4.38+s*.51,1.022,.965,.081,rubber);
  }
  m.box(-22.78,.155,1.42,1.02,.269,2.94,jade);
  m.cylinder(-22.78,.58,1.42,.37,2.38,rubber,9,[east,0,0]);
  for(let k=-1;k<=1;k++)m.cylinder(-22.78,.58,1.42+k*1.14,.499,.15,ochre,10,[east,0,0]);
}

function crew(m){
  m.at(-2.92,.151,-6.68,0,()=>{
    for(const s of sides){
      m.box(0,.342,s*.161,.217,.684,.189,glass);
      m.box(.066,.07,s*.161,.369,.145,.21,rubber);
    }
    m.box(0,1,0,.385,.72,.544,scarlet,0,.38);
    m.box(0,.9,0,.395,.116,.555,lit);
    m.box(0,1.547,0,.336,.376,.362,'#cb8150');
    m.cylinder(0,1.784,0,.271,.175,ochre,8,0,.75);
    m.box(.183,1.705,0,.344,.054,.41,ochre);
    m.pipe([0,1.28,-.304],[.242,.808,-.409],.117,ivory,6);
  });
}

function boat(parent){
  const m=new Model();
  hull(m);deck(m);wheelhouse(m);crew(m);
  const vessel=add(parent,m);
  vessel.name='西平汽車渡輪 · 銀燕號';
  const antenna=new Model();
  antenna.box(0,0,0,.214,.265,2.26,ivory);
  antenna.box(0,.227,0,.15,.196,.15,rubber);
  const radar=add(vessel,antenna);
  radar.position.set(-20.04,7.24,-.9);
  const arm=new Model();
  arm.box(0,.252,0,.223,.579,.224,ivory);
  arm.box(0,.595,0,.186,.218,.186,'#cb8150');
  arm.box(0,.866,0,.084,.734,.077,rubber);
  arm.glow(0,1.173,0,.13,.657,.123,mint);
  const marshal=add(vessel,arm);
  marshal.position.set(-2.92,1.43,-6.36);
  return {vessel,radar,marshal};
}

// Soft halos are attached only to the road-facing side of the signal.
function halo(){
  const ctx=canvas(64,64),light=ctx.createRadialGradient(32,32,0,32,32,32);
  light.addColorStop(0,'#ffffff');
  light.addColorStop(.34,'#ffffff77');
  light.addColorStop(1,'#ffffff00');
  ctx.fillStyle=light;ctx.fillRect(0,0,64,64);
  return new T.MeshBasicMaterial({map:tex(ctx.canvas),transparent:true,depthWrite:false,
    vertexColors:true,blending:T.AdditiveBlending});
}

// Pier portals leave a gap above the centreline for the chase camera.
function portal(scene,s,beam){
  const m=new Model(),green=new Model(),red=new Model(),gate=new Model();
  const z=s*6.69;
  m.box(0,.419,z,1.33,.84,1.28,'#938673');
  m.box(0,3,z,.648,5.68,.609,pine);
  m.box(.329,3,z,.086,5.68,.32,jade);
  for(let i=0;i<4;i++)m.box(0,.937+i*.424,z,.714,.201,.702,ochre);
  m.box(0,5.806,z,.815,.219,1.056,ivory);
  m.box(0,6.142,z,.335,.54,.434,rubber);
  m.box(0,5.39,s*5.75,.429,.429,4.99,jade);
  m.pipe([0,3.53,z],[0,5.31,s*4.51],.13,jade,4);
  m.box(0,5.188,s*5.8,.805,1.49,5.166,pine);
  m.box(0,5.968,s*5.8,.996,.15,5.329,ochre);
  const face=s===1?sign('西平渡輪',jade,ivory,'SAI PING FERRY',{ratio:3.7}):
    sign('三號泊位',jade,ivory,'BERTH No. 3',{ratio:3.7});
  m.decal(.42,5.182,s*5.8,5.029,1.348,face,east);
  m.decal(-.42,5.182,s*5.8,5.029,1.348,face,-east);
  m.box(.15,3.52,z,.71,1.572,1.171,rubber);
  for(const [y,light,c] of [[3.851,red,'#ff3c24'],[3.154,green,mint]]){
    m.cylinder(.528,y,z,.299,.116,glass,10,[0,0,east]);
    light.glow(.619,y,z,.133,.404,.417,c);
    light.glow(.619,y,z,.133,.404,.417,c,[east/2,0,0]);
    light.glow(0,6.456,z,.427,.361,.429,c);
    light.decal(.71,y,z,1.59,1.59,beam,east,c);
    light.decal(.24,6.456,z,1.79,1.79,beam,east,c);
  }
  for(const [signal,c] of [[red,'#fc4c24'],[green,mint]]){
    signal.glow(.503,5.958,s*5.8,.054,.091,5.31,c);
    signal.glow(.392,2.555,z,.044,.194,.65,c);
  }
  // Cantilever arms close across the road when there is no ferry.
  gate.box(0,1.064,s*3.047,.184,.315,6.08,ivory);
  for(let i=0;i<7;i++)gate.box(0,1.064,s*(i*.838+.53),.193,.32,.442,scarlet);
  gate.box(0,1.052,s*3.047,.309,1.069,2.419,scarlet);
  for(const k of sides)gate.decal(.178*k,1.052,s*3.047,2.384,1.021,sign('暫停',scarlet,ivory,'STOP',{ratio:2.38}),east*k);
  const dock=add(scene,m);dock.position.set(-106.62,0,berth);
  const barrier=add(dock,gate),go=add(dock,green,false),stop=add(dock,red,false);
  const materials=[];
  dock.traverse(child=>{
    if(!child.isMesh)return;
    const mat=child.material=child.material.clone();
    mat.transparent=true;materials.push(mat);
  });
  return {go,stop,barrier,s,dock,materials};
}

// A late diagonal turn can put just one post between the chase camera and
// the cab. Fade that post locally, leaving the opposite lane marker intact.
function postOpacity(post,car,eye){
  if(!car||car.x>-88||car.x<-125)return 1;
  const dx=eye.x-car.x,dz=eye.z-car.z;
  const x=post.dock.position.x-car.x,z=berth+post.s*6.69-car.z;
  const t=clamp((x*dx+z*dz)/(dx*dx+dz*dz||1));
  const h=1.4+(car.y||0),y=h+(eye.y-h)*t;
  const side=post.s*(z-t*dz);
  const clearance=Math.max(Math.abs(x-t*dx)-1,y-6.52,
    y<3.34?Math.abs(side)-.83:Math.abs(side-.89)-2.67);
  return .12+.88*ease((clearance-.49)/1.29);
}

function apron(vessel){
  const m=new Model();
  m.box(5,-.144,0,10,.31,12,pine);
  for(let i=0;i<20;i++){
    m.box(i*.5+.25,.009,0,.443,.026,11.26,i%2?'#1c875d':'#197c56');
  }
  for(const s of sides){
    m.box(5,.02,s*5.32,10,.026,.141,lit);
    m.box(5,.081,s*5.8,10,.177,.38,rubber);
    for(let i=0;i<10;i++)m.box(i+.25,.09,s*5.8,.56,.18,.395,ochre);
    m.box(4.925,.025,s*4.77,9.76,.013,.273,'#42c889');
    m.box(5.005,.025,s*4.38,9.76,.013,.064,ivory);
  }
  for(const x of [.083,9.899])m.box(x,.016,0,.192,.035,11.31,steel);
  const ramp=add(vessel,m,false);
  // Lit inset arrows run from the intersection to the first row of tie-downs.
  const chase=[];
  for(let i=0;i<3;i++){
    const lights=new Model();
    for(let j=i;j<8;j+=3){
      const x=13.2-j*2.86;
      for(const s of sides){
        lights.glow(x,.03,s*1.581,.591,.009,3.84,lit,s*.53);
        lights.glow(x,.03,s*4.816,1.91,.009,.24,mint);
      }
    }
    const row=add(vessel,lights,false).children[0];
    row.material=row.material.clone();
    chase.push(row);
  }
  return {ramp,chase};
}

function roadblock(){
  const m=new Model(),red=new Model(),blue=new Model();
  for(const s of sides){
    m.box(0,.103,s*1.419,1,.206,.401,rubber);
    m.box(0,.756,s*1.419,.23,1.39,.22,'#31526f');
    m.box(0,1.389,s*1.419,.364,.129,.4,rubber);
    m.cylinder(0,1.602,s*1.419,.169,.319,s===1?scarlet:'#1168e4',7,0,.81);
    (s===1?red:blue).glow(0,1.616,s*1.419,.317,.361,.317,s===1?'#ff613a':'#5acfff');
  }
  m.box(0,.494,0,.201,.159,3.68,'#2a475c');
  m.box(0,1.014,0,.279,.751,3.9,ivory);
  for(const s of sides){
    for(let j=0;j<8;j++){
      const z=-1.779+j*.458,u=.145*s;
      m.face([[u,.65,z-.151],[u,.65,z+.065],[u,1.375,z+.274],[u,1.375,z+.058]],scarlet,true);
    }
    m.box(.172*s,1.019,0,.092,.831,1.684,'#203751');
    m.decal(.235*s,1.018,0,1.62,.784,sign('警察','#203751',ivory,'POLICE',{ratio:2.1}),s*east);
  }
  const body=m.pack();
  add(body,red,false).name='red';
  add(body,blue,false).name='blue';
  return body;
}

// Paint the bow wave and two propeller washes in metres. Broken edges give
// the long streaks the same grain as the water in the harbour.
function wash(sternWake){
  const width=sternWake?16:27;
  return surface('ferry.wash'+width,width*26,26*26,(g,w,h)=>{
    const r=randomStream(7712);
    g.translate(sternWake?0:26*26,h/2);
    g.scale(26,26);
    const froth=(x,z,a,b,angle,tone)=>{
      g.fillStyle=tone;
      g.beginPath();g.ellipse(x,z,a,b,angle,0,2*PI);g.fill();
    };
    for(const s of sides){
      g.save();g.scale(1,s);
      for(const tone of ['#438486','#64a59c','#94ceba','#d2ebd7']){
        if(sternWake){
          for(let i=0;i<231;i++){
            const t=r(),x=14.6*t,z=3.56+1.4*t+(r()-.5)*(4.7+5.2*t);
            const a=(1.51-t)*(.38+r());
            froth(x,z,a,a*(.045+r()*.17),.066+.163*Math.cos(5*t),tone);
          }
        }else{
          for(let i=0;i<422;i++){
            const t=r(),x=24*t-24.42;
            const z=t<.32?7.68*Math.sqrt(1-((t-.32)/.32)**2):7.68;
            const theta=t<.32?Math.asin(1-t/.32):.092;
            const a=.091+.78*r(),b=(.088+.32*r())*(1-.57*t);
            const side=r()**2*(1.26+2.63*t)-.4;
            froth(x-side*Math.sin(theta),z+side*Math.cos(theta),a,b,theta,tone);
          }
        }
      }
      g.restore();
    }
  });
}

// Out-of-phase splashes are driven by game time, so pause holds them still.
function wake(vessel){
  const water=new Model(),trail=new Model(),r=randomStream(905),spray=[];
  water.decal(-12.5,-1.083,0,27,26,wash(false),[-east,0,0]);
  trail.decal(8,-1.061,0,16,26,wash(true),[-east,0,0]);
  for(let i=0;i<3;i++){
    const drops=new Model();
    for(const s of sides){
      for(let j=0;j<17;j++){
        const t=r(),x=-24+5.8*t,z=s*(4.59+4.32*Math.sin(t*1.52)+r()*.79);
        const a=.06+r()*.18;
        drops.rock(x,-1.107+1.012*r(),z,a*1.31,a,a,'#daf5da',t,1);
      }
    }
    spray.push(add(vessel,drops,false));
  }
  const foam=add(vessel,water,false),wave=foam.children[0];
  wave.material=wave.material.clone();
  wave.material.transparent=true;wave.material.alphaTest=.02;
  return {foam,wave,trail:add(vessel,trail,false),spray};
}

export class Ferry{
  constructor(scene){
    this.root=new T.Group();
    scene.add(this.root);
    Object.assign(this,boat(this.root));
    const beam=halo();
    this.posts=sides.map(s=>portal(this.root,s,beam));
    Object.assign(this,apron(this.vessel),wake(this.vessel));
    this.ambush=ambushView(this.root,this.vessel);
    this.blocks=[];
    this.prototype=roadblock();
  }
  draw(g,cam,state,delta){
    const missed=g.ending?.miss;
    const mission=g.mission||{},open=g.stage===1&&mission.state==='escape',sailing=missed||g.stage===1&&mission.state==='sail';
    const t=g.t||0,elapsed=missed?g.ending.age*1.34:sailing?mission.sail:0;
    const distance=(mission.offset||0)+(missed?1.79*elapsed*elapsed:0);
    const castingOff=open&&mission.left<7;
    this.ambush(mission,t,open,sailing);
    this.vessel.visible=true;
    this.vessel.position.set(stern-distance,open?0:.014*Math.sin(t*1.81),berth);
    this.radar.rotation.y=t*2.62;
    this.marshal.rotation.z=open?-.83+.57*Math.sin(5.82*t):-1.89;
    for(const post of this.posts){
      const clear=open||(sailing&&elapsed<.42);
      post.go.visible=clear;
      post.stop.visible=post.barrier.visible=!clear;
      const opacity=postOpacity(post,g.car,cam.position);
      for(const mat of post.materials)mat.opacity=opacity;
    }
    const retracted=sailing?ease(clamp((elapsed-.29)/.85)):open?0:1;
    this.ramp.visible=retracted<1;
    this.ramp.position.set(-10*retracted,-.24*ease(retracted*12),0);
    const pulse=t*(mission.left<5?12:8),steady=state.steady||state.flash===false;
    this.chase.forEach((m,i)=>{
      m.visible=open;
      m.material.color.setScalar(steady?1:.64+.36*Math.cos(pulse-i*2*PI/3));
    });
    const underway=castingOff||sailing&&(elapsed>.04||distance>0);
    this.foam.visible=this.trail.visible=underway;
    const washTime=castingOff?7-mission.left:elapsed;
    this.wave.material.opacity=Math.max(ease(distance/5)*.47,ease(elapsed/.85));
    this.foam.scale.set(1+.005*Math.sin(washTime*13),1,1+.014*Math.cos(washTime*11));
    this.trail.scale.x=clamp(distance/15,.01,1);
    this.spray.forEach((m,i)=>{
      m.visible=underway&&(elapsed>.37||distance>1.5);
      const phase=(washTime*1.95+i/3)%1;
      m.position.set(phase*1.41,-.91+Math.sin(PI*phase)*.83,0);
    });
    const blocks=mission.blocks||[];
    while(this.blocks.length<blocks.length){
      const mesh=this.prototype.clone();
      this.root.add(mesh);
      this.blocks.push({mesh,red:mesh.getObjectByName('red'),blue:mesh.getObjectByName('blue')});
    }
    this.blocks.forEach(({mesh,red,blue},i)=>{
      const b=blocks[i];
      const age=b?.broken?t-b.brokenAt:0;
      mesh.visible=!!((open||sailing||mission.state==='lost')&&b&&age<.82);
      if(!mesh.visible)return;
      const side=b.side||1,scale=1-ease((age-.53)/.29);
      mesh.position.set(b.x-6*age,age*(12-14*age),b.z+side*age*8.8);
      mesh.rotation.set(side*age*5,side*age*3,age*6.3);
      mesh.scale.set(b.w*scale,scale,b.d*scale/3.9);
      red.visible=!b.broken&&(steady||(Math.floor(t*5)+i)%2===0);
      blue.visible=!b.broken&&(steady||!red.visible);
    });
  }
}
