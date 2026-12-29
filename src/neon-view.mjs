import {T,Model,PI,tau,v,shadow} from './kit.mjs';
import {clamp,ease,mix,distance,spot} from './drive.mjs';
import {Market,marquee} from './neon-city.mjs';
import {garage,jeweller,counters} from './neon-layout.mjs';

const black='#151327',navy='#25263b',steel='#596079',ivory='#ffebbc',red='#ea3342';
const brass='#b87418',gold='#ffbf25',yellow='#fff585',green='#41ffb1',blue='#4affeb';
const axle=[PI/2,0,0],up=v(0,1,0),start=v(),end=v(),span=v();

function bullion(m,x,y,z,w=1){
  m.box(x,y,z,.74*w,.28*w,.39*w,gold);
  m.box(x,y+.16*w,z,.69*w,.069*w,.35*w,yellow);
  m.glow(x,y+.21*w,z,.21*w,.018*w,.14*w,ivory);
}

function plate(m,x,y,z,r){
  m.cylinder(x,y,z,r,.18,brass,12,[0,0,PI/2]);
  m.cylinder(x-.1,y,z,r*.86,.15,gold,12,[0,0,PI/2]);
  for(let i=0;i<4;i++)m.at(x-.21,y,z,[i*PI/4,0,0],()=>{
    m.box(0,0,0,.09,.067,r*1.53,black);
  });
  m.cylinder(x-.23,y,z,r*.38,.17,brass,9,[0,0,PI/2]);
}
function cabinet(){
  const root=new T.Group(),m=new Model(),wheels=[],loads=[];
  m.box(0,.59,0,3.51,.4,2.46,black);
  m.box(0,1.04,0,3.15,.83,2.27,navy);
  m.box(0,.71,0,3.31,.19,2.36,brass);
  m.box(0,1.45,0,3.36,.19,2.37,gold);
  m.box(0,1.54,0,3.11,.14,2.13,black);
  for(const s of [-1,1]){
    m.box(s*.5,1.63,0,.095,.094,2.08,steel);
    m.box(0,1.66,s*.98,3.09,.084,.14,brass);
    m.box(0,1.65,s*.63,2.97,.066,.079,steel);
  }
  m.box(1.86,1.31,0,.73,.21,.41,steel);
  m.cylinder(1.95,1.58,0,.21,.52,gold,8);
  plate(m,-1.62,1.06,0,.53);
  for(const s of [-1,1]){
    m.box(s*1.62,1.41,0,.23,1.16,2.26,navy);
    m.glow(s*1.64,1.98,0,.19,.084,2.29,gold);
    m.glow(-1.78,.88,s*.91,.13,.21,.39,red);
    m.box(-1.78,1.41,s*.91,.09,.58,.43,brass);
    for(const y of [1.23,1.42,1.61])m.glow(-1.84,y,s*.91,.068,.084,.31,yellow);
    for(const k of [-1,0,1]){
      m.box(k*1.17,1.13,s*1.16,.13,.78,.093,brass);
      m.glow(k*1.17,1.32,s*1.21,.098,.12,.08,yellow);
    }
    for(const t of [-1,1]){
      const tyre=new Model();
      tyre.cylinder(0,0,0,.41,.34,black,12,axle);
      tyre.cylinder(0,0,s*.19,.25,.09,steel,8,axle);
      tyre.box(0,0,s*.25,.31,.072,.04,ivory);
      const wheel=tyre.pack();
      wheel.position.set(t*1.08,.42,s*1.13);root.add(wheel);wheels.push(wheel);
    }
  }
  for(let i=0;i<3;i++){
    const stones=new Model();
    for(let j=0;j<4;j++)bullion(stones,0,1.76,(j-1.5)*.49,1.14);
    for(let j=0;j<3;j++)bullion(stones,0,2.13,(j-1)*.49,1.14);
    stones.box(0,1.2,0,.71,.52,2.42,brass);
    stones.glow(0,1.2,0,.54,.34,2.44,yellow);
    const load=stones.pack();load.position.x=i-1;root.add(load);loads.push(load);
  }
  root.add(m.pack());
  return {root,wheels,loads};
}
class Cart{
  constructor(parent){
    this.group=new T.Group();parent.add(this.group);
    Object.assign(this,cabinet());
    this.shadow=shadow(5.41,4.18,.85);
    const cable=new Model();
    cable.cylinder(0,.5,0,.117,1,black,7);
    for(let i=0;i<11;i++)cable.cylinder(0,(i+.5)/11,0,.146,.062,i%2?gold:ivory,6);
    this.chain=cable.pack(false);
    this.group.add(this.root,this.shadow,this.chain);
  }
  draw(g,m,state){
    const p=m.cart,c=g.car;
    this.group.visible=!!p;
    if(!p)return;
    const wobble=state.steady?0:clamp(1-(g.t-p.contactAt)/.35);
    this.root.position.set(p.x,p.y+wobble*.115,p.z);
    this.root.rotation.set(p.roll,-p.a,p.pitch+wobble*.08,'YXZ');
    this.shadow.position.set(p.x,.046,p.z);this.shadow.rotation.set(-PI/2,-p.a,0,'YXZ');
    this.shadow.material.opacity=.82/(p.y+1);
    for(let i=0;i<3;i++){
      const at=m.tables[i===2&&m.risky?3:i].at;
      this.loads[i].visible=i<m.loaded&&(state.steady||g.t-at>.34);
    }
    for(const wheel of this.wheels)wheel.rotation.z=-p.rollAngle;
    const a=spot(c,-2.03),b=spot(p,1.95);
    start.set(a.x,c.y+1.76,a.z);end.set(b.x,p.y+1.84,b.z);
    this.chain.position.copy(start);span.subVectors(end,start);
    this.chain.scale.y=span.length();this.chain.quaternion.setFromUnitVectors(up,span.normalize());
  }
}

function rollingDoor(w,h,color){
  const m=new Model();
  m.box(0,h*.5,0,w,h,.37,navy);
  for(let j=.18;j<h;j+=.29)m.box(0,j,0,w,.18,.48,steel);
  for(const s of [-1,1])for(const t of [-1,1]){
    m.glow(t*w*.43,h*.5,s*.25,.13,h,.08,color);
    for(let i=-1;i<=1;i++)m.glow(t*1.08+i*4,h*.46,.34*s,2.31,.29,.08,color,[0,0,-t*.54]);
  }
  m.glow(0,.16,0,w,.2,.48,color);return m.pack();
}
function store(){
  const m=new Model(),root=new T.Group();
  m.box(0,7.34,0,21.82,2.44,3.24,navy);
  for(const s of [-1,1]){
    m.box(10.21*s,3.25,0,1.27,6.5,3.22,red);
    m.glow(9.52*s,3.25,0,.21,6.5,3.28,gold);
    m.decal(0,7.35,s*1.66,12.24,2.31,marquee('永昌金行',1),s<0?PI:0);
    for(let j=0;j<4;j++)for(const t of [-1,1]){
      m.glow(s*(7.12+j*.81),7.35,t*1.67,.46,.61,.18,yellow);
      m.glow(s*(7.12+j*.81),6.04,t*1.69,.71,.14,.11,gold);
    }
    for(let j=-5;j<=5;j++)m.glow(j*1.42,.099,s*3.94,.84,.043,.37,gold);
  }
  const door=rollingDoor(19.14,6.17,gold);
  const panels=new Model();
  panels.box(0,0,0,2.37,2.92,.26,steel);
  for(let j=-4;j<=4;j++)panels.box(0,j*.31,0,2.37,.21,.34,navy);
  panels.glow(0,0,0,1.91,.19,.38,gold,[0,0,.54]);
  const panel=panels.pack(false);
  const pieces=Array.from({length:16},()=>panel.clone());
  const front=m.pack();
  root.add(front,door,...pieces);root.position.set(jeweller.x,0,jeweller.z);
  return {root,draw(g,m,cam,state){
    root.visible=m.phase==='shop'||g.t-m.store.at<.81;
    if(!root.visible)return;
    const delta=g.t-m.store.at;
    door.scale.y=1-ease(delta/.11);
    front.visible=distance(jeweller,g.car)>6&&(g.car.z-jeweller.z)*(cam.position.z-jeweller.z)>0;
    door.visible=door.scale.y>.01;
    pieces.forEach((o,i)=>{
      o.visible=delta>=0&&delta<.77&&!state.steady;
      if(!o.visible)return;
      const x=(i%8-3.5)*2.37,side=Math.sign(x),u=delta/.77;
      o.position.set(x+(side*9.3-x)*u,1.55+(i>7?3.04:0)+Math.sin(u*PI)*(i%2?2:3)-u*2.54,
        m.store.dir*u*(6+i%4));
      o.rotation.set(side*u*(i%2?4:6),u*7,side*u*4);
      o.scale.setScalar(1-ease((u-.41)/.59));
    });
  }};
}

function counter(p,i){
  const root=new T.Group(),m=new Model(),ring=new Model(),goods=new Model();
  root.position.set(p.x,0,p.z);
  const r=p.radius;
  for(let j=0;j<24;j++)ring.at(0,0,0,j*tau/24,()=>{
    ring.glow(0,.125,r,r*.206,.038,.32,gold);
    if(j%3===0)ring.glow(0,.124,r-.57,.26,.025,.68,yellow);
  });
  for(let j=-2;j<=2;j++)ring.glow(0,.108,j*1.18,2*Math.sqrt((r-.78)**2-j*j*1.39),.041,.19,'#ff9f33');
  const band=ring.pack(false,false);
  // A cut-glass island with polished corner rails and shelves.
  m.box(0,.47,0,6.21,.92,2.43,black);
  m.box(0,.81,0,6.35,.23,2.59,brass);
  m.box(0,.95,0,6.17,.17,2.45,red);
  m.glow(0,1.08,0,6.21,.07,2.49,yellow);
  m.film(0,2.12,0,6.24,2.52,'#bbfaff',.37,[-PI/2,0,0]);
  for(const s of [-1,1]){
    m.film(0,1.56,s*1.26,6.21,1.07,'#dbfeff',.24);
    m.glow(0,2.12,s*1.26,6.27,.08,.08,ivory);
    m.glow(s*3.09,2.12,0,.09,.08,2.57,ivory);
    m.decal(0,.51,s*1.26,3.55,.64,marquee(p.name+'金饰',1),s<0?PI:0);
    for(const t of [-1,1])m.box(s*3.09,1.56,t*1.24,.12,1.07,.12,gold);
  }
  for(let j=-2;j<=2;j++){
    for(const s of [-1,1])bullion(goods,j*1.06,.27,s*.49,1.35);
    if(i===3)goods.rock(j*1.05,.83,0,.52,.58,.52,'#7bffff',.51,1);
    else bullion(goods,j*1.06,.71,0,1.35);
  }
  const glass=m.pack(),bars=goods.pack(false);
  root.add(glass,bars,band);
  return {root,draw(g,m,state){
    const q=m.tables[i],time=g.t-q.at;
    root.visible=m.target===q||time<.54&&time>=0;
    if(!root.visible)return;
    root.rotation.y=-p.a;
    const u=ease(time/.54),k=ease((g.t-q.glass)/.17);
    glass.visible=k<1;glass.scale.y=1-k*.93;
    band.visible=u<.95;
    band.scale.setScalar(1-u*.42+(state.steady?0:Math.sin(g.t*5)*.037));
    if(m.target===q){
      bars.position.set(0,1-k*.83,0);bars.scale.setScalar(1);
    }else{
      const local=start.set(m.cart.x-p.x,m.cart.y+1.42,m.cart.z-p.z).applyAxisAngle(up,p.a);
      bars.position.set(local.x*u,mix(.32,local.y,u)+(state.steady?.3:2.32)*Math.sin(PI*u),local.z*u);
      bars.scale.setScalar(1-u*.92);
    }
  }};
}
function barrier(){
  const m=new Model();
  m.box(0,.68,0,4.37,1.34,.72,navy);
  for(const s of [-1,1]){
    m.glow(1.92*s,1.54,0,.31,.26,.35,red);
    for(let j=-2;j<=2;j++)m.glow(j*.81,.68,s*.38,.44,1.43,.08,j%2?ivory:red,[0,0,-.44]);
  }
  return m.pack();
}
function workshop(){
  const root=new T.Group(),m=new Model(),inside=new Model(),beam=new Model();
  for(const s of [-1,1]){
    m.box(s*10.96,5,0,1.55,10,4.18,navy);
    m.glow(s*10.91,3.87,2.2,.39,7.29,.21,green);
    m.glow(s*10.24,3.87,0,.19,7.49,4.28,green);
    m.box(s*8.68,9.21,0,3.68,3.18,3.76,black);
    for(let j=-1;j<=1;j++)m.glow(s*(8.46+j*.91),9.25,1.95,.52,.93,.11,gold);
    for(let j=0;j<4;j++)beam.glow(2.16*s,.086,4.39+j*3.38,4.26,.057,.68,green,-s*.51);
    beam.glow(8.53*s,.079,9,.28,.034,13.6,green);
    inside.box(s*10,3.67,-12,.61,7.34,24,steel);
    for(let j=0;j<6;j++){
      inside.box(s*9.45,3.65,-j*4,.87,7.3,.46,black);
      inside.glow(s*8.99,3.66,-j*4,.17,6.51,.34,j%2?green:yellow);
      inside.glow(s*3.55,7.35,-j*4,4.36,.15,.4,ivory);
      inside.glow(s*7.67,.038,-j*4,1.48,.041,1.82,gold);
    }
    for(let j=0;j<4;j++){
      inside.box(s*7.24,1+j*.85,-18,2.98,.81,5.43,j%2?red:navy);
      inside.glow(s*7.24,1+j*.85,-15.22,1.64,.116,.09,gold);
    }
  }
  inside.box(0,3.62,-24,20,7.42,.56,darkSteel);
  inside.box(0,7.57,-12,20,.36,24,black);
  inside.box(0,-.21,-12,20,.46,24,darkSteel);
  inside.decal(0,4.4,-23.62,11.58,2.91,marquee('一路发财',1));
  m.box(0,9.21,0,21.65,3.39,3.58,navy);
  m.decal(0,9.21,1.83,12.12,3.19,marquee('东升车房',3));
  m.glow(0,7.53,1.99,21.67,.16,.22,green);
  const door=rollingDoor(20.1,7.52,green);
  const plaque=new Model();
  plaque.box(0,3.68,.41,10.23,2.82,.25,black);
  plaque.decal(0,3.68,.57,10,2.71,marquee('收工大吉',1));
  const closed=plaque.pack(false);
  const arrows=beam.pack(false);
  root.add(m.pack(),inside.pack(false,true),door,arrows,closed);
  root.position.set(154,0,garage.z);root.rotation.y=-PI/2;
  return {root,draw(g,m){
    arrows.visible=m.boat&&!m.sail;
    door.scale.y=m.boat?ease((m.sail-1.49)/.63):1;
    door.visible=door.scale.y>.01;
    closed.visible=m.sail>2.05;
    closed.position.y=(1-ease((m.sail-2.05)/.13))*.47;
  }};
}
const darkSteel='#373347';

export class NeonView{
  constructor(parent,map){
    this.root=new T.Group();parent.add(this.root);
    this.market=new Market(this.root,map);this.blocks=this.market.blocks;
    this.action=new T.Group();this.root.add(this.action);
    this.cart=new Cart(this.action);
    this.shop=store();this.exit=workshop();
    this.tables=counters.map(counter);
    this.barriers=[];
    this.action.add(this.shop.root,...this.tables.map(o=>o.root));
    this.root.add(this.exit.root);
  }
  draw(g,cam,state){
    const m=g.mission;
    this.market.draw(g,cam,state);
    this.action.visible=!g.preview&&!g.demolition;
    this.exit.draw(g,this.action.visible?m:{boat:false,sail:0});
    if(!this.action.visible)return;
    this.cart.draw(g,m,state);
    this.shop.draw(g,m,cam,state);
    for(const table of this.tables)table.draw(g,m,state);
    while(this.barriers.length<m.blocks.length){
      const o=barrier();this.action.add(o);this.barriers.push(o);
    }
    for(let i=0;i<this.barriers.length;i++){
      const o=this.barriers[i],p=m.blocks[i];
      o.visible=!!p&&g.t-p.brokenAt<.51;
      if(!o.visible)continue;
      const k=ease((g.t-p.brokenAt)/.51);
      o.position.set(p.x,1.96*Math.sin(PI*k),p.z);
      o.rotation.set(k*3.91,-p.a,0,'YXZ');
      o.scale.set(1-k,(1-k)*ease(1-(p.up-g.t)/.38),1-k);
    }
  }
}
