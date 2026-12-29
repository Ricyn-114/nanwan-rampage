import {T,Model,v,sign,PI,tau} from './kit.mjs';
import {distance,ease,spot} from './drive.mjs';
import {clear} from './paths.mjs';
import {exhaust} from './mods-view.mjs';
import {makeCivilian} from '../garage/traffic.js';
import {DROP_RADIUS,LOAD_SECONDS} from './twins.mjs';

const ink='#252935',gold='#ffbd33',paper='#ffe69c',scarlet='#d53526';
const sides=[-1,1];

function twin(){
  const car=makeCivilian(8),jet=exhaust(car,true);
  // Gold straps run over the roof so they're readable in overhead view,
  // and continue down the rear doors for the chase camera.
  const seal=new Model(),plate=new Model();
  seal.box(-1.01,2.45,0,2.54,.11,1.94,gold);
  seal.box(-2.27,1.6,0,.09,1.75,1.93,gold);
  seal.decal(-1.01,2.535,0,1.92,1.09,sign('通行证','#332318','#ffe282'),[-PI/2,-PI/2,0]);
  seal.decal(-2.455,1.91,0,1.93,.79,sign('通行证','#332318','#ffe282'),-PI/2);
  for(const s of sides){
    seal.box(-.92,1.53,s*1.04,2.59,1.69,.093,gold);
    seal.decal(-.92,1.55,s*1.093,2.42,1.17,sign('通行证','#332318','#ffe282'),s>0?0:PI);
    const z=.48*s;
    seal.box(-1.01,2.43,z,2.51,.065,.35,ink);
    seal.glow(-1.01,2.47,z,2.51,.045,.26,gold);
    seal.glow(-1.01,2.5,z+.067,2.51,.012,.033,paper);
    seal.box(-2.28,1.63,z,.079,1.67,.35,ink);
    seal.glow(-2.33,1.63,z,.052,1.67,.25,gold);
    seal.glow(-2.36,1.63,z+.064,.015,1.65,.036,paper);
    seal.cylinder(-2.39,1.47,z,.196,.079,scarlet,8,[0,0,PI/2]);
    seal.glow(-2.438,1.47,z,.023,.145,.145,paper,[PI/4,0,0]);
    // Raised cheek plates, chevrons, roof bar and plough distinguish a
    // deployed interceptor even if its red marker is offscreen.
    plate.box(-.92,1.47,s,2.63,1.38,.104,ink);
    plate.box(-.92,1.44,s*1.072,2.47,1.29,.07,scarlet);
    for(const x of [-1.64,-1.11,-.58]){
      for(const j of sides)plate.box(x,1.48+j*.186,s*1.13,.18,.519,.06,paper,[0,0,j*.62]);
    }
    plate.box(2.42,.73,s*.573,.22,.89,1.199,ink,s*.28);
    plate.box(2.53,.72,s*.573,.104,.61,1.181,scarlet,s*.28);
    for(let j=0;j<3;j++){
      plate.box(2.765-.105*j,.68,s*(.202+.347*j),.105,.66,.114,gold,[.0,s*.28,-.19]);
    }
    plate.pipe([2.08,1.32,s*.77],[1.82,1.93,s*.77],.072,ink);
    plate.glow(1.08,2.225,s*.43,.31,.233,.54,'#ff3820');
    plate.glow(-2.32,1.57,s*.49,.08,.208,.82,'#ff3526');
    plate.glow(-1,2.448,s*.47,2.49,.069,.34,'#ff3820');
  }
  for(let i=0;i<3;i++)plate.box(2.13-.078*i,1.4+.2*i,0,.095,.078,1.72,ink);
  const straps=seal.pack(),armour=plate.pack();
  car.add(straps,armour);
  return {car,jet,straps,armour};
}

function warning(){
  const m=new Model();
  for(const s of sides){
    m.glow(.5,.115,s*1.56,1,.018,.16,'#ff3a28');
    m.film(.5,.109,s*.77,1,1.54,'#ff3013',.26,[-PI/2,0,0]);
  }
  return m.pack(false,false);
}

// The spreader hoists the vehicle, including any recovered gold. All
// four lifting lines run to the trolley under the quayside crane.
function rigging(){
  const root=new T.Group(),spreader=new Model(),cart=new Model();
  const lines=[];
  for(const s of sides){
    spreader.box(0,0,1.46*s,5.7,.36,.32,gold);
    spreader.box(2.51*s,0,0,.37,.36,3.27,gold);
    for(let j=-4;j<=4;j++)spreader.box(.584*j,0,s*1.64,.23,.364,.036,ink,[0,0,.32]);
    cart.box(s*4.19,0,0,.95,.89,5.61,ink);
    for(const t of sides){
      spreader.box(s*1.73,-.97,1.55*t,.22,2.33,.174,ink);
      spreader.box(s*1.73,-2.14,1.27*t,.32,.247,.74,'#dc5424');
      spreader.glow(s*2.54,.114,t*1.48,.3,.3,.36,'#fff4ab');
      const cable=new Model();
      cable.cylinder(0,.5,0,.052,1,ink,7);
      const obj=cable.pack(false);
      root.add(obj);lines.push({obj,x:s*2.16,z:t*1.29});
    }
  }
  cart.box(0,-.42,0,8.31,.49,4.72,gold);
  const trolley=cart.pack(),fork=spreader.pack();
  root.add(trolley,fork);
  return {root,trolley,fork,lines};
}

function loadingZone(far){
  const color=far?gold:'#36ffb6',m=new Model();
  for(let i=0;i<40;i++){
    const a=i*tau/40;
    m.at(0,0,0,a,()=>{
      m.glow(DROP_RADIUS,.064,0,.49,.043,.78,ink);
      m.glow(DROP_RADIUS,.095,0,.34,.031,.741,color);
      if(i%5===0)m.glow(DROP_RADIUS-.62,.091,0,.51,.029,.44,color);
    });
  }
  for(const s of sides){
    for(const t of sides){
      m.glow(s*2.45,.081,t*1.75,.33,.033,1.39,color);
      m.glow(s*1.95,.084,t*2.29,1.33,.034,.31,color);
    }
  }
  m.decal(0,.107,0,4.28,1.77,sign('装船区','#222d38',color,'',{ratio:2.4}),[-PI/2,0,0]);
  return m.pack(false,false);
}

const up=v(0,1,0),ropeVector=v();
function liftCar(hoist,g){
  const {fork,trolley,lines}=hoist;
  const m=g.mission,c=g.car,d=m.target;
  const lowered=ease(m.loading/LOAD_SECONDS);
  fork.position.set(c.x,10.78+(c.y+3.06-10.78)*lowered,c.z);
  fork.rotation.y=-c.a;
  trolley.position.set(0,16.48,fork.position.z);
  for(const {obj,x,z} of lines){
    obj.position.set(x,0,z).applyQuaternion(fork.quaternion).add(fork.position);
    ropeVector.set(x,0,z).applyQuaternion(fork.quaternion).add(trolley.position).sub(obj.position);
    obj.scale.y=ropeVector.length();obj.quaternion.setFromUnitVectors(up,ropeVector.normalize());
  }
}

export class TwinsView{
  constructor(scene){
    this.root=new T.Group();scene.add(this.root);
    this.cars=[twin(),twin()];
    this.drop=[loadingZone(false),loadingZone(true)];
    this.warning=warning();this.lift=rigging();
    const segment=new Model();
    for(let i=0;i<32;i++)segment.at(0,0,0,i*tau/32,()=>{
      segment.glow(DROP_RADIUS-.48,.134,0,.52,.04,.85,'#fff6a1');
    });
    this.progress=segment.pack(false,false).children[0];
    this.root.add(this.progress);
    this.root.add(...this.cars.map(p=>p.car),...this.drop,this.warning,this.lift.root);
    this.root.visible=false;
  }
  draw(g,cam,state,delta,world){
    const m=g.mission,t=g.t;
    this.root.visible=true;
    for(let i=0;i<2;i++){
      const b=g.vans[i],old=world.cars[world.cars.length-2+i];
      const {car,straps,armour,jet}=this.cars[i];
      car.visible=old.visible;old.visible=false;
      if(!car.visible)continue;
      car.position.copy(old.position);car.quaternion.copy(old.quaternion);car.scale.copy(old.scale);
      car.userData.update({time:t,speed:b.speed,steer:b.steer,roll:b.roll,pitch:b.pitch,damage:b.damage*.81});
      straps.visible=b===m.real;
      armour.visible=!!b.intercept;
      if(armour.visible)armour.scale.setScalar(.91+.09*ease((t-b.changeAt)/.23));
      jet(b,t);
    }
    const d=m.decoy,line=this.warning;
    line.visible=!!d.charge&&d.alive&&d.active&&!g.done;
    if(line.visible){
      const a=d.charge.angle;
      let length=30;
      while(length>2&&!clear(d,spot({x:d.x,z:d.z,a},length),1.24))length-=2;
      line.position.set(d.x,0,d.z);line.rotation.y=-a;
      line.scale.set(length,1,1);
    }
    const finish=m.state==='sail';
    this.drop.forEach((root,i)=>{
      root.visible=m.phase==='crane'&&i===m.selected&&(!finish||m.sail<.65);
      if(root.visible){
        root.position.set(m.target.x,0,m.target.z);
        root.rotation.y=cam.position.z<m.target.z?PI:0;
      }
    });
    this.progress.visible=m.loading>0&&!finish;
    if(this.progress.visible){
      this.progress.position.set(m.target.x,0,m.target.z);
      this.progress.geometry.setDrawRange(0,36*Math.ceil(32*m.loading/LOAD_SECONDS));
    }
    this.lift.root.visible=finish||this.progress.visible;
    if(this.lift.root.visible)liftCar(this.lift,g);
    if(finish){
      // The close-up looks directly down a live traffic lane. Cull only
      // foreground obstructions for this shot, preserving simulation state.
      for(let i=0;i<g.people.length;i++)if(distance(g.people[i],g.car)<4.7)
        world.peds[i].visible=world.feet[i].visible=false;
      for(let i=1;i<g.cars.length;i++){
        const b=g.cars[i],p=m.target;
        if(!b.active||distance(b,p)>19)continue;
        const along=(b.x-p.x)*(cam.position.x-p.x)+(b.z-p.z)*(cam.position.z-p.z);
        if(along<0&&distance(b,g.car)>5)continue;
        world.cars[i].visible=world.shadows[i].visible=false;
        if(b.job)this.cars[b.job-1].car.visible=false;
      }
    }
  }
}
