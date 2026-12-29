import {T,Model,PI,tau,sign,shadow} from './kit.mjs';
import {clamp,distance,ease} from './drive.mjs';
import {Dam} from './storm-coast.mjs';
import {tail,lift,mineRadius} from './storm.mjs';

const dark='#142331',steel='#46647e',silver='#c0d4d6',red='#ff4032',gold='#ffca30',blue='#49ecff',green='#74ffac';
const axle=[PI/2,0,0];
function truck(escort){
  const m=new Model(),root=new T.Group(),wheels=[],len=escort?3.27:6.36,wide=escort?1.36:2.46;
  const paint=escort?'#ff7c20':'#953543';
  m.box(0,.93,0,len*2,.64,wide*2,dark);
  m.box(0,1.71,0,len*1.93,1.18,wide*1.94,steel,0,.26);
  m.box(.34*len,2.15,0,1.17*len,1.94,wide*1.89,paint);
  m.box(.76*len,2.84,0,.28*len,.93,wide*1.77,dark,[0,0,-.36]);
  m.box(.63*len,3.32,0,.55*len,.21,wide*1.96,silver);
  m.box(len,1.7,0,.3,1.93,wide*2.12,steel,[0,0,-.24]);
  m.box(len+.08,1.48,0,.46,1.35,wide*1.01,dark);
  for(let i=-3;i<=3;i++)m.box(len+.32,1.51,i*.18*wide,.12,1.12,.06,silver);
  m.box(-len*.56,2.63,0,len*.82,2.25,wide*1.95,dark);
  m.box(-len*.56,3.65,0,len*.87,.26,wide*2,paint);
  m.box(-len*.56,3.81,0,len*.47,.11,wide*1.74,steel);
  for(const s of [-1,1]){
    m.glow(len+.17,1.82,s*wide*.83,.17,.38,wide*.42,'#fffce1');
    m.glow(-len-.04,1.42,s*wide*.87,.14,.52,.27,red);
    m.box(.27*len,2.41,s*(wide-.15),.5,2.73,.38,dark);
    m.cylinder(.27*len,3.91,s*(wide-.15),.19,.59,silver,9);
    m.box(.6*len,2.87,s*wide*.96,len*.45,.68,.12,dark);
    m.glow(.6*len,2.52,s*wide*.97,len*.48,.11,.14,blue);
    for(const f of [-.89,-.58,-.27]){
      m.box(f*len,2.49,s*wide,len*.28,1.67,.24,paint,[s*.14,0,0]);
      m.glow(f*len,2.78,s*(wide+.19),.14,.81,.12,gold,[0,0,-.4]);
    }
    m.box(-len*.57,1.79,s*wide,len*.9,.31,.53,steel);
    m.box(-len,2.69,s*(wide-.17),.47,2.34,.41,steel);
    m.glow(.52*len,3.56,s*.6,.57,.23,.62,s>0?red:blue);
    const wheel=new Model(),r=escort?.68:.89;
    wheel.cylinder(0,0,0,r,.69,dark,14,axle);
    wheel.cylinder(0,0,s*.36,r*.64,.11,steel,12,axle);
    wheel.cylinder(0,0,s*.44,r*.38,.08,silver,10,axle);
    wheel.box(0,0,s*.51,r*.57,.12,.03,paint);
    const tyre=wheel.pack();
    for(const f of escort?[-.64,.64]:[-.77,-.43,.37,.74]){
      const o=tyre.clone();o.position.set(f*len,r,s*(wide-.14));
      root.add(o);wheels.push(o);
    }
  }
  if(!escort){
    m.cylinder(-2,3.96,0,1.66,.42,silver,12);
    m.cylinder(-2,4.38,0,1.29,.61,steel,10);
    for(const s of [-1,1])for(let i=0;i<3;i++){
      const z=s*(i*.39+.25);
      m.cylinder(-2.84,4.78,z,.24,2.44,dark,8,[0,0,1.28]);
      m.glow(-4.02,5.11,z,.29,.28,.26,red);
    }
    m.decal(0,3.16,0,2.3,2.5,sign('05','#8d2837','#ffc64a','',{ratio:1}),[-PI/2,0,PI/2]);
  }
  root.add(m.pack());
  const doors=[];
  for(const color of [red,blue,gold]){
    const door=new Model();
    door.box(-len,2.41,0,.28,2.13,wide*1.34,dark);
    for(const s of [-1,1]){
      door.glow(-len-.17,2.43,s*wide*.63,.09,2.1,.19,color);
      door.glow(-len-.17,2.43+s*.96,0,.09,.17,wide*1.31,color);
      door.glow(-len-.23,2.38,s*.38,.14,.24,1.16,color,[s*.67,0,0]);
    }
    const d=door.pack(false);root.add(d);doors.push(d);
  }
  if(escort)root.scale.y=.77;
  const shade=shadow(len*2.85,wide*3.24,.94);
  const burst=new Model();
  for(const s of [-1,1]){
    burst.glow(-len-1.54,1.29,s*wide*.87,3.13,.34,.32,blue);
    burst.glow(-len-.73,1.29,s*wide*.87,1.63,.42,.47,paperWhite);
  }
  const plume=burst.pack(false);root.add(plume);
  return {root,shade,draw(b,phase,t){
    root.visible=shade.visible=!!b.active;
    if(!b.active)return;
    root.position.set(b.x,b.y+Math.abs(Math.sin(b.spin))*1.38,b.z);
    root.rotation.set(b.spin+b.roll,-b.a,b.tilt+b.pitch,'YXZ');
    root.scale.set(b.scale,b.scale*(escort?.77:1),b.scale);
    plume.visible=b.alive&&b.boost>0;
    shade.position.set(b.x,.049,b.z);shade.rotation.set(-PI/2,-b.a,0,'YXZ');
    shade.material.opacity=.83*b.scale*clamp(1-b.y/8);
    doors.forEach((o,i)=>o.visible=i===(escort||phase==='breach'?2:phase==='draft'?1:0));
    for(const tire of wheels)tire.rotation.z=-t*b.speed;
  }};
}
function zone(color){
  const m=new Model(),w=tail.width,start=6.4,len=tail.to-start;
  m.film(-start-len/2,.079,0,len,w*2,color,.18,[-PI/2,0,0]);
  for(const s of [-1,1]){
    m.glow(-start-len/2,.097,w*s,len,.023,.17,color);
    for(let i=0;i<4;i++)m.glow(-start-3-6*i,.081,s*2.67,3.2,.04,.38,color,s*.55);
  }
  m.glow(-tail.to,.09,0,.16,.02,w*2,color);
  return m.pack(false,false);
}
function mine(){
  const m=new Model();
  m.cylinder(0,.36,0,.71,.62,dark,8);
  m.cylinder(0,.65,0,.58,.22,red,8);
  m.glow(0,.88,0,.64,.21,.64,'#ffba35');
  for(let i=0;i<22;i++)m.at(0,0,0,i*tau/22,()=>m.glow(mineRadius,.14,0,.2,.05,.84,red));
  const obj=m.pack(false);
  const arc=new T.Mesh(new T.CircleGeometry(mineRadius,40),
    new T.MeshBasicMaterial({color:red,opacity:.41,transparent:true,depthWrite:false}));
  arc.rotation.x=-PI/2;arc.position.y=.12;obj.add(arc);
  return {obj,arc};
}
function sluice(i){
  const m=new Model(),bar=new Model(),lane=new Model(),root=new T.Group();
  for(const s of [-1,1]){
    m.box(11.8*s,3,0,.71,6,1.31,steel);
    m.glow(11.8*s,3.4,0,.79,4,.59,gold);
    bar.box(0,.87,s*.17,10.84,1.73,.32,'#7a3441');
    for(let j=-5;j<=5;j++)bar.glow(j,.82,s*.35,.34,1.64,.09,red,[0,0,-.47]);
    lane.glow(4.7*s,.096,0,.16,.057,14,gold);
    lane.glow(4.7*s,.88,0,.19,1.74,.39,gold);
    m.decal(0,6.41,s*.58,8.75,1.65,sign('泄洪闸   0'+(i+1),'#102539','#fece4c','',{ratio:5}),s<0?PI:0);
  }
  m.box(0,6.34,0,24.43,1.92,1.09,dark);
  m.glow(0,5.42,0,22,.13,1.16,blue);
  for(let j=-3;j<=3;j++)lane.glow(0,.095,j*.77,9,.045,.31,gold);
  const panel=bar.pack(),gap=lane.pack(false),frame=m.pack();
  root.add(panel,gap,frame);
  return {root,draw(g,m,cam){
    const p=m.gates[i];root.visible=!!p&&m.passed>=i&&g.t-p.at<.62;
    if(!root.visible)return;
    root.position.set(p.x,0,p.z);
    // Drop the gantry overhead if it gets between the camera and the cab.
    frame.visible=(cam.position.z-p.z)*(g.car.z-p.z)>0&&distance(g.car,p)>7;
    gap.position.x=p.side*5.5;gap.visible=m.passed===i;
    panel.position.set(-p.side*5.5,5*ease((g.t-p.at)/.56),0);
  }};
}
function floodgate(index){
  const root=new T.Group(),m=new Model(),foam=new Model(),open=new Model();
  const middle=index?100:116;
  for(const s of [-1,1]){
    open.glow(0,.12,s*4.66,8,.05,.27,gold);
    open.glow(0,1.74,s*4.66,.3,3.45,.31,gold);
    for(let i=-2;i<=2;i++)
      open.glow(i*1.48,.11,s*1.85,.51,.06,2.91,gold);
  }
  for(const [a,b] of [[92,middle-4.7],[middle+4.7,125]]){
    const w=b-a,z=(a+b)*.5-middle;
    m.box(0,.26,z,1.8,.52,w,dark);
    for(const s of [-1,1]){
      m.glow(s*.95,.56,z,.09,.23,w,red);
      m.film(s*2.9,.16,z,4,w,red,.27,[-PI/2,0,0]);
    }
    m.box(0,1.25,z,.89,2.5,w,'#227da6');
    for(let j=a+.28;j<b;j+=.66){
      const k=j-middle,h=2.59+.82*Math.abs(Math.cos(k*3.6));
      m.box(.12,h*.52,k,.94,h,.69,j%2<1?'#48bedd':'#4a9ecb');
      foam.rock(0,h-.1,k,.82,.49,.59,paperWhite,k,1);
      for(const s of [-1,1]){
        foam.glow(.64*s,h*.63,k,.1,1.52,.18,blue);
        foam.glow(.77*s,h+.65,k,.09,.38,.16,paperWhite);
      }
    }
  }
  const wall=m.pack(false),crest=foam.pack(false),lane=open.pack(false);
  root.add(wall,crest,lane);
  return {root,draw(g,mission,state){
    const p=mission.waves[index];
    root.visible=!!p&&mission.phase==='surge'&&index===mission.crossed;
    if(!root.visible)return;
    root.position.set(p.x,0,p.z);
    const k=p.clearUntil>g.t?.04:1;
    wall.scale.y=k;
    crest.scale.y=k*(state.steady?1:1+.112*Math.sin(g.t*11));
    lane.scale.z=k===1?1:.01;lane.visible=k===1;
  }};
}
function skyCrane(){
  const m=new Model(),rotor=new Model(),pad=new Model(),halo=new T.Group();
  m.box(0,0,0,3.14,2.18,10.1,'#178384');
  m.rock(0,-.1,4.57,1.94,1.65,2.56,'#193a50',0,2);
  m.box(0,-.82,0,3.45,.86,9.6,silver);
  m.box(0,.78,0,3.4,.37,10.57,gold);
  for(const s of [-1,1]){
    for(let i=-3;i<=3;i++)m.box(s*1.59,.15,i*1.08,.11,.68,.84,dark);
    m.box(s*1.73,-.93,0,.81,1.05,6.19,'#16858b');
    m.glow(s*1.62,-.49,4.8,.28,.39,.49,green);
    m.box(0,1.66,s*4.76,1.5,s<0?3.77:2.12,1.8,steel,[s*.23,0,0]);
    m.cylinder(0,s<0?3.41:2.37,s*5.3,.29,1.4,dark);
    m.glow(0,1.55,5.52*s,.28,.19,.28,s<0?red:green);
    pad.glow(s*2.74,.13,0,.83,.066,7.2,green);
  }
  for(let j=0;j<3;j++)rotor.at(0,0,0,j*tau/3,()=>{
    rotor.box(3.5,0,0,7,.11,.51,dark);
    rotor.glow(6.91,0,0,.48,.09,.52,paperWhite);
  });
  const craft=m.pack(false),main=rotor.pack(false),rear=main.clone();
  main.position.set(0,3.09,5.3);rear.position.set(0,4.22,-5.3);
  craft.add(main,rear);
  for(let j=0;j<30;j++)pad.at(0,0,0,j*tau/30,()=>{
    pad.glow(7.43,.14,0,.44,.06,1.33,green);
    if(j%3===0)pad.film(7.43,2.19,0,.72,4.1,green,.31,PI/2);
  });
  pad.glow(0,.13,0,5.56,.062,.77,green);
  const ring=pad.pack(false,false);ring.position.set(lift.x,0,lift.z);
  const ropes=new Model();
  for(const a of [-1,1])for(const b of [-1,1])
    ropes.pipe([a*1.46,-1,b*3.01],[a*1.17,-7.62,b*1.98],.062,gold,6);
  const hooks=ropes.pack(false,false);craft.add(hooks);
  halo.add(craft,ring);
  return {halo,draw(g,m,state,cam){
    halo.visible=m.boat;
    if(!halo.visible)return;
    const k=ease(m.sail/.75),c=g.car;
    const approach=distance(c,lift);
    craft.position.set(lift.x,9.12+.35*Math.cos(g.t*2)*(1-k)+c.y*k,lift.z+k*(c.z-lift.z));
    craft.visible=m.sail>0||approach>22||Math.hypot(cam.position.x-lift.x,cam.position.z-lift.z)>10;
    main.rotation.y=g.t*(state.steady?6:20);rear.rotation.y=-main.rotation.y;
    hooks.scale.y=.12+.88*k;
    ring.visible=m.sail<.8;
  }};
}
const paperWhite='#f2faff';
export class StormView{
  constructor(parent,map){
    this.root=new T.Group();parent.add(this.root);
    this.dam=new Dam(this.root,map);this.blocks=this.dam.blocks;
    this.action=new T.Group();this.root.add(this.action);
    this.convoy=[truck(true),truck(false)];
    for(const t of this.convoy)this.action.add(t.root,t.shade);
    this.draft=zone(blue);this.open=zone(gold);
    const hazard=new Model();
    hazard.film(-12.2,.128,0,11.6,12,red,.49,[-PI/2,0,0]);
    hazard.glow(-18,.14,0,.29,.04,12,red);
    this.jet=hazard.pack(false,false);this.draft.add(this.jet);
    this.exit=skyCrane();this.action.add(this.exit.halo,this.draft,this.open);
    this.gates=[0,1,2].map(sluice);this.mines=[mine(),mine(),mine()];
    this.waves=[0,1].map(floodgate);
    for(const p of this.waves)this.action.add(p.root);
    for(const p of this.gates)this.action.add(p.root);
    for(const p of this.mines)this.action.add(p.obj);
  }
  draw(g,cam,state,delta,world){
    this.dam.draw(g,state,cam);
    this.action.visible=!g.preview&&!g.demolition;
    if(!this.action.visible)return;
    const m=g.mission,b=m.boss;
    this.convoy.forEach((obj,i)=>{
      obj.draw(g.vans[i],m.phase,g.t);
      const k=g.cars.indexOf(g.vans[i]);
      if(world?.cars?.[k])world.cars[k].visible=world.shadows[k].visible=false;
    });
    this.draft.visible=m.phase==='draft';this.open.visible=m.phase==='breach';
    this.jet.visible=m.progress>.75&&!m.breakaway;
    for(const p of [this.draft,this.open]){
      p.position.set(b.x,0,b.z);p.rotation.y=-b.a;
    }
    this.mines.forEach(({obj,arc},i)=>{
      const p=m.mines[i];obj.visible=!!p;
      if(p){
        obj.position.set(p.x,0,p.z);
        arc.scale.setScalar(clamp((g.t-p.at)/(p.fire-p.at)));
      }
    });
    this.gates.forEach(o=>o.draw(g,m,cam));
    this.waves.forEach(o=>o.draw(g,m,state));
    this.exit.draw(g,m,state,cam);
  }
}
