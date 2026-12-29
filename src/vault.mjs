import {dt,clamp,mix,wrap,ease,distance,spot,PI} from './drive.mjs';
import {free,clear,nearest} from './paths.mjs';
import {handle,vehicle} from './motion.mjs';
import {Mission,van,DEPARTURE_TIME} from './mission.mjs';

import {jobs,quoteJob} from './economy.mjs';
const [prize,extra]=jobs[3],limit=180;
const bearing=(a,b)=>Math.atan2(b.z-a.z,b.x-a.x);
const routes=[
  [[94,0],[94,-80],[0,-80],[0,0],[-94,0],[-94,80],[0,80],[0,0]],
  [[94,0],[94,80],[-32,80],[-32,-80],[-94,-80],[-94,0]],
  [[0,80],[94,80],[94,-27],[-94,-27],[-94,-80],[0,-80]],
  [[0,-80],[94,-80],[94,0],[-94,0],[-94,80],[0,80]]
].map(loop=>loop.map(([x,z])=>({x,z})));
function steer(b,goal,speed,force,turn){
  const d=wrap(bearing(b,goal)-b.a);
  if(!b.stun&&Math.abs(b.speed)<1.6&&speed>4)b.stuck+=dt;
  else b.stuck=0;
  if(b.stuck>1.14){b.reverse=.62;b.stuck=0}
  b.reverse=Math.max(0,b.reverse-dt);
  const gas=b.stun?0:b.reverse?-.78:1;
  handle(b,gas,clamp(d*2.18,-1,1),Math.abs(d)>.75?Math.min(speed,7.6):speed,force,12,turn);
}

// Commit to a strip or to fixed mortar impacts at the start of the warning.
// The same world-space measurements drive both damage and painted warnings.
function prepare(g,b,mode,fork){
  const c=g.car,final=b.armor<=3;
  const duration=(mode==='wave'?1.63:1.84)-(final?.18:0);
  const shot={mode,start:g.t,end:g.t+duration,x:b.x,z:b.z,a:bearing(b,c),targets:[]};
  if(mode==='wave'){
    shot.length=clamp(distance(c,b)+7,18,34);
    shot.width=final?9.8:8;
    if(fork){
      shot.width=5.5;
      const turn=g.rng()<.5?.49:-.49;
      const branch={...shot,a:shot.a+turn};
      if(!clear(b,spot(branch,14),1))branch.a=shot.a-turn;
      shot.fork=branch;
    }
  }else{
    for(const lead of final?[.28,.86,1.34]:[.96]){
      let p={x:c.x,z:c.z};
      for(let t=lead;t>0;t-=.18){
        const q={x:c.x+c.vx*t,z:c.z+c.vz*t};
        if(free(q.x,q.z,.7)&&clear(c,q,.24)){p=q;break}
      }
      if(!shot.targets.some(q=>distance(q,p)<5))shot.targets.push({...p,r:6.2});
    }
  }
  return shot;
}
function danger(shot,c){
  if(shot.mode==='wave'){
    const x=c.x-shot.x,z=c.z-shot.z,dx=Math.cos(shot.a),dz=Math.sin(shot.a);
    const along=x*dx+z*dz;
    return along>=0&&along<=shot.length&&Math.abs(x*dz-z*dx)<=shot.width*.5&&
      clear(shot,c,.18)?shot:shot.fork?danger(shot.fork,c):null;
  }
  return shot.targets.find(p=>distance(c,p)<=p.r&&clear(p,c,.18));
}

// Three different problems: reach two radar dishes under fire, strike the
// exposed side of the carrier, then extract the bullion through a checkpoint.
export class VaultMission extends Mission{
  constructor(g){
    super(g);
    const variant=g.variant%routes.length;
    const route=routes[variant],north=variant%2?1:-1;
    Object.assign(g.car,{x:-92,z:0,a:0});
    this.side=g.rng()<.5?1:-1;
    this.phase='defense';
    this.relays=[{x:95,z:north*80,id:0},{x:-95,z:-north*80,id:1}];
    this.target=this.relays[0];
    this.boss=Object.assign(van(1,route[0],route,1),{
      active:false,d:3.28,r:1.94,weight:10.8,full:10,armor:10
    });
    this.guard=Object.assign(van(2,{x:-49,z:this.side*2.8},route),{
      a:PI,vx:-6,vz:0,d:1.63,r:1.28,weight:3.8,full:2,armor:2
    });
    g.vans=[this.boss,this.guard];
    this.left=limit;
    this.nextShot=3.12;this.nextMode=variant%2?'wave':'mortar';
    this.shot=null;this.fired=null;this.openUntil=0;this.sprint=0;
    this.breaks=[];this.bursts=0;this.caches=[];this.loaded=0;
    this.rematch=g.profile.cleared&4?(g.rng()<.5?'gold':'fork'):'';
    // Return raids move one transmitter onto a taxiway. Keep the other
    // on the perimeter so both options demand a cross-base approach.
    if(this.rematch){
      const moved=this.relays[variant%2];
      if(variant<2)moved.x=Math.sign(moved.x)*32;
      else moved.z=Math.sign(moved.z)*27;
    }
    this.bonus=0;this.relayAt=Infinity;this.intercept=null;
    this.refresh(g);
  }
  get boat(){return false}
  toggle(g){
    if(this.phase!=='defense'||this.relays.some(p=>p.broken))return false;
    this.target=this.relays.find(p=>p!==this.target);
    this.recalc(g);this.refresh(g);return true;
  }
  recalc(g){
    const c=g.car;
    if(this.phase==='loot'&&(this.target.taken||!this.caches.includes(this.target))){
      this.target=nearest(this.caches.filter(p=>!p.taken),c);
    }
    const dest=this.phase==='boss'&&g.t<this.openUntil&&this.boss.armor<=6?this.weakPoint():this.target;
    this.route=this.guide.route(c,{x:dest.x,z:dest.z});
    this.guideTime=g.t+.1;
  }
  weakPoint(){return spot(this.boss,-.92,this.side*3.78)}
  postInit(g){
    // Outriders are part of the opening shot. Never insert a new pair of
    // headlights on the visible runway when the player first accelerates.
    for(const s of [-1,1]){
      const b=g.cops[s===1?0:1];
      Object.assign(b,vehicle('cop',-32,s*6,PI,b.id),{vx:-12,ramReady:3,ramUntil:0,ramBoost:0});
    }
  }
  beforeStep(g){
    if(g.tick===1){g.heat=17;g.lastAct=0;g.tankAfter=Infinity}
    // The base dispatches its heavy reserve once the trucks are loaded.
    // Before that the radars/carrier supply the artillery threat.
    if(this.state==='hunt'){
      const cap=this.phase==='defense'?45:72;
      g.heat=Math.min(g.heat,cap);
    }
  }
  reward(g,p,hp,title){
    g.hp=Math.min(g.maxHp,g.hp+hp);g.car.damage=1-g.hp/g.maxHp;
    if(this.phase!=='boss'||this.boss.armor===this.boss.full){
      this.emp=this.maxEmp;this.nextPulse=0;
    }
    g.wait=g.captured=g.shock=0;
    for(const o of g.enemies){
      if(!o.active||!o.alive||distance(p,o)>(hp===0?8:15)||!clear(o,p))continue;
      const a=bearing(p,o);g.launch(o,Math.cos(a),Math.sin(a),true);
    }
    g.event('notice',p,{title});
  }
  openRoad(g){
    const b=this.boss;
    // Start the convoy on a remote stretch with a clear approach and no
    // overlap with the car, even when the player chooses radar B first.
    let best=-Infinity;
    for(let i=0;i<b.route.length;i++){
      const p=b.route[i],q=b.route[(i+1)%b.route.length];
      const score=-Math.abs(distance(g.car,p)-156)+distance(p,q)*.14+g.rng()*15;
      if(score<=best||g.cars.some(o=>o!==b&&o.active&&distance(o,p)<8))continue;
      Object.assign(b,{x:p.x,z:p.z,i:(i+1)%b.route.length,a:bearing(p,q)});best=score;
    }
    b.vx=Math.cos(b.a)*8;b.vz=Math.sin(b.a)*8;b.active=true;
    this.phase='boss';this.target=b;this.nextShot=g.t+1;
    if(this.rematch==='gold'&&!this.guard.alive)this.relayAt=g.t+.4;
    this.recalc(g);
  }
  crush(g,p){
    if(p.broken)return;
    p.broken=true;p.at=g.t;
    g.event('blast',p);g.event('barricade',p);
    if(p===this.gate){
      this.phase='runway';this.target=this.exit;
      this.reward(g,p,0,'闸门炸开！冲出跑道');
      g.heat=110;g.lastAct=g.t;g.supplies.grant(g,'rush');
    }else{
      this.shot=null;this.nextShot=g.t+2.5;
      const next=this.relays.find(r=>!r.broken);
      if(next)this.target=next;else this.openRoad(g);
      g.addMoney(p,2400,0,'炸毁雷达');
      this.reward(g,p,10,next?'雷达炸毁 1/2 · 追下一座':'防线已破！金库车出动');
      g.supplies.grant(g,next?'rush':'shield',p,next?7:4);
    }
    this.recalc(g);this.refresh(g);
  }
  blockade(g,o){
    if(g.done||o.y>2.2||o!==g.car&&o.owned<=0)return;
    const points=this.phase==='defense'?this.relays:this.phase==='gate'?[this.gate]:[];
    for(const p of points){
      if(p.broken||distance(p,o)>5.14||!clear(o,p))continue;
      if(o!==g.car||g.rush>0||Math.hypot(o.vx,o.vz)>8.2||g.t-this.empAt<.4){
        this.crush(g,p);return;
      }
      if(distance(p,o)<4.4){
        const a=bearing(p,o);o.x=p.x+4.4*Math.cos(a);o.z=p.z+4.4*Math.sin(a);
        this.blockedUntil=g.t+1;
      }
    }
  }
  award(g,bonus,title){
    if(this.bonus)return;
    const prior=this.offer.normal;
    this.bonus=bonus;this.bonusAt=g.t;
    this.offer=quoteJob(g,bonus);this.bonusPay=this.offer.normal-prior;
    g.event('notice',g.car,{title:title+'  +'+this.bonusPay});
  }
  reinforce(g){
    const b=this.guard,c=g.car,screen=this.boss;
    if(this.shot||g.tow===b||b.active&&distance(c,b)<16)return;
    // Reuse the escort slot only after its wreck has cleared the player.
    // The charge stays on one visible lane even if the player turns away.
    for(const d of [24,16,9])for(const s of [this.side,-this.side]){
      const point=spot(screen,d,s*3.9);
      if(!free(point.x,point.z,2.5)||distance(c,point)<19||!clear(point,c,.5)||
        g.cars.some(o=>o.active&&o!==b&&distance(o,point)<6))continue;
      const a=bearing(point,c);
      Object.assign(b,van(2,point,screen.route,screen.i),{
        gold:true,a,vx:0,vz:0,d:1.63,r:1.28,weight:3.8,armor:2,full:2
      });
      this.relayAt=Infinity;
      this.intercept={...point,a,mode:'wave',width:3.8,length:30,start:g.t,end:g.t+1.22};
      g.event('lock',b);return;
    }
  }
  drive(g,b){
    b.immune=Math.max(0,b.immune-dt);b.stun=Math.max(0,b.stun-dt);
    const c=g.car,gap=distance(c,b);
    if(b===this.guard){
      // Hang back in the lane until the player commits. If bypassed the
      // wedge cuts across the next turn to pin the player's flank.
      if(this.intercept&&(g.tow===b||b.stun||g.t>this.intercept.end+1.06))this.intercept=null;
      const screen=this.boss,pursue=this.phase!=='boss'||b.gold||gap<13||distance(c,screen)<distance(b,screen)+8;
      const point=pursue?{x:c.x+c.vx*.53,z:c.z+c.vz*.53}:spot(screen,-12,this.side*2.65);
      const goal=free(point.x,point.z,1.8)?point:pursue?c:screen;
      b.nav.update(goal);
      const speed=pursue?(gap>16?24:16):clamp(screen.speed+(distance(b,screen)-12)*1.7,5,17);
      if(this.intercept){
        const turn=clamp(wrap(this.intercept.a-b.a)*2,-1,1);
        handle(b,g.t>=this.intercept.end?1:0,turn,33,73,13,3);
      }else steer(b,b.nav.target(b,goal),speed,23,3);
      if(pursue&&!b.stun&&b.speed>6.5&&gap<5.38&&!g.rush&&g.t>b.recent+2.3&&
        Math.abs(wrap(bearing(b,c)-b.a))<.64&&Math.abs(c.y-b.y)<1.1&&clear(b,c)){
        b.recent=g.t;b.stun=.65;
        c.vx+=9*Math.cos(b.a);c.vz+=9*Math.sin(b.a);
        g.damage(this.intercept?13:8,'guard');g.event('bump',b);
      }
      return;
    }
    if(distance(b,b.route[b.i])<8)b.i=(b.i+1)%b.route.length;
    const goal=b.route[b.i];
    b.nav.update(goal);
    const sprint=g.t<this.sprint,open=g.t<this.openUntil;
    const speed=this.shot?3.6:open?3.35:sprint?28:gap>48?8.3:gap>26?10.5:b.armor<=6?15.3:12.8;
    steer(b,b.nav.target(b,goal),speed,sprint?41:22,2.36);
  }
  arm(g){
    const b=this.boss;
    const fork=this.rematch==='fork'&&!this.bonus&&b.armor<=6;
    this.shot=prepare(g,b,fork?'wave':this.nextMode,fork);
    this.nextMode=this.shot.mode==='wave'?'mortar':'wave';
    g.event('lock',b);
  }
  expose(g,interrupted){
    const fork=this.shot?.fork,b=this.boss;
    this.shot=null;this.openUntil=g.t+(interrupted?5.2:4.1);
    this.nextShot=this.openUntil+.29;
    b.stun=Math.max(b.stun,interrupted?4.0:3.2);
    b.immune=0;
    if(!free(this.weakPoint().x,this.weakPoint().z,2.8))this.side*=-1;
    g.wait=0;this.blockedUntil=0;
    if(interrupted){
      g.addMoney(b,1450,0,'打断蓄力');
      if(fork)this.award(g,2500,'打断双线震荡');
      else g.event('notice',b,{title:b.armor<=6?'打断成功！撞金色侧锁':'打断成功！继续撞外甲'});
    }
    this.recalc(g);
  }
  discharge(g){
    const shot=this.fired=this.shot,c=g.car;
    this.shot=null;
    const wave=shot.mode==='wave',evaded=c.y>(wave?1.43:2.42)||!danger(shot,c);
    if(shot.fork&&evaded)this.award(g,5000,'闪开双线震荡');
    if(wave)g.event('blast',spot(shot,4.6),{enemy:true});
    else for(const p of shot.targets)g.event('blast',p,{enemy:true});
    // A blind boost through the blast cannot open a lock. An actual dodge,
    // a shield, a cable interrupt or a pulse leaves the carrier exposed.
    if(this.phase==='boss'&&(evaded||g.supplies.shield>0)){
      this.expose(g,false);
      if(evaded)g.addMoney(c,830,0,'闪避反击');
    }else this.nextShot=g.t+(this.phase==='boss'?1.25:3.6);
    for(const o of g.cars){
      if(o.job||!o.active||!o.alive||o.y>(wave?1.43:2.42))continue;
      const p=danger(shot,o);
      if(!p||o===c&&g.supplies.shield>0)continue;
      if(o===c){
        g.damage(this.phase==='boss'?15:10,'vault');
        g.rush=0;g.wait=Math.min(g.wait,.38);
      }
      const a=wave?p.a:bearing(p,o),push=o===c?15:20;
      o.vx+=Math.cos(a)*push;o.vz+=Math.sin(a)*push;o.vy=wave?3.62:5.24;
    }
  }
  surge(g){
    const before=this.emp,b=this.boss;
    super.surge(g);
    if(this.emp===before)return;
    if(this.phase==='boss'&&distance(g.car,b)<=16&&clear(g.car,b))this.expose(g,!!this.shot);
    else if(this.shot&&danger(this.shot,g.car)){this.shot=null;this.nextShot=g.t+3}
    this.refresh(g);
  }
  glance(g,b){
    const c=g.car;
    b.immune=.26;
    g.event('bump',spot(b,-3));g.wait=Math.min(g.wait,.56);
    this.blockedUntil=g.t+1.2;
    if(distance(c,b)<9){
      const a=bearing(b,c);
      c.vx=9*Math.cos(a);c.vz=9*Math.sin(a);
      g.rush=0;
    }
  }
  hit(g,b,force,source){
    if(!b.active||!b.alive||b.immune>0||g.done||this.state==='sail'||force<=0)return false;
    const c=g.car,boss=b===this.boss,lock=boss&&b.armor<=6;
    if(boss&&this.phase!=='boss')return false;
    if(lock){
      const dx=c.x-b.x,dz=c.z-b.z;
      const side=(dz*Math.cos(b.a)-dx*Math.sin(b.a))*this.side;
      if(g.t>=this.openUntil){
        if(source==='hook'&&this.shot){
          this.expose(g,true);this.refresh(g);return false;
        }
        if(!this.shot&&g.t>=this.sprint)this.arm(g);
        this.glance(g,b);return false;
      }
      // A thrown car is a valid improvised projectile. Otherwise the nose
      // or winch must meet the lit flank rather than the rear bumper.
      if(source!=='chain'&&(side<1.8||distance(c,b)>9)){
        this.glance(g,b);return false;
      }
    }else if(boss&&this.shot&&(source==='hook'||force>=2))this.expose(g,true);
    const before=b.armor;
    const floor=!boss?0:lock?(before>3?3:0):6;
    b.armor=Math.max(floor,b.armor-(lock?force+1:force));
    b.immune=.76;b.impact=1;b.damage=1-b.armor/b.full;
    g.heat=Math.max(17,g.heat+3.8);g.lastAct=g.t;g.hidden=0;
    if(source==='ram'||source==='boost'){
      c.vx*=.46;c.vz*=.46;g.rush=0;g.wait=Math.min(g.wait,1.02);
    }
    if(!boss){
      if(b.armor===0){
        const a=bearing(c,b);
        g.launch(b,Math.cos(a),Math.sin(a),true);
        g.addMoney(b,1700,1,'击飞护卫');g.supplies.grant(g,'rush',b);
        if(b.gold){
          this.intercept=null;this.award(g,5000,'击破金牌护卫');
        }else if(this.rematch==='gold')this.relayAt=g.t+1.22;
      }else{
        b.stun=.64;g.event('armour',b,{job:2,left:b.armor,source});
      }
      this.refresh(g);return !b.armor;
    }
    if(!b.armor){this.topple(g);return true}
    g.event('armour',b,{job:1,left:b.armor,source});
    if(before>8&&b.armor<=8||before>6&&b.armor<=6||before>3&&b.armor<=3){
      const layer=this.breaks.length;
      this.breaks.push({x:b.x,z:b.z,a:b.a,y:b.y,t:g.t,side:this.side});
      g.addMoney(b,layer===2?2600:1250,0,layer===2?'崩开第一道锁':'掀飞外甲');
      g.event('blast',spot(b,-3.4));
      if(b.armor<=6){
        this.shot=null;this.openUntil=0;this.sprint=g.t+1.95;
        this.nextShot=this.sprint+.1+g.rng()*.49;
        b.vx=Math.cos(b.a)*23;b.vz=Math.sin(b.a)*23;
        if(distance(c,b)<10){
          const a=bearing(b,c);
          c.vx=5*Math.cos(a);c.vz=5*Math.sin(a);
        }
        if(layer===2)this.side*=-1;
        this.reward(g,c,0,layer===2?'第一道锁已开，另一侧还有一道！':'躲开红区！等侧锁亮金再撞');
        b.stun=0;g.heat=Math.max(g.heat,b.armor<=3?52:29);
        g.event('vanBurst',b,{job:1,duration:this.sprint-g.t});
      }
    }
    if(g.t>=this.sprint)b.stun=Math.max(.33,b.stun);
    this.refresh(g);return false;
  }
  topple(g){
    const b=this.boss;
    this.phase='loot';this.breach={x:b.x,y:b.y,z:b.z,a:b.a,t:g.t};
    this.shot=this.intercept=this.fired=null;this.openUntil=0;this.nextShot=Infinity;
    g.launch(b,Math.cos(b.a),Math.sin(b.a),true);
    b.vx=Math.cos(b.a)*6;b.vz=Math.sin(b.a)*6;
    b.vy=10.7;b.rot=this.side*2.72;b.w=this.side*.74;
    this.reward(g,b,13,'金库炸开！开车收两箱黄金');
    g.event('blast',spot(b,-3.2));
    // Scatter into connected open tarmac only. An edge impact must never
    // put the required loot inside a hangar or beyond the perimeter wall.
    const options=[];
    for(let z=-86;z<=86;z+=4)for(let x=-102;x<=102;x+=4){
      const point={x,z},d=distance(b,point);
      if(d<11||d>32||!free(x,z,3.2)||!clear(b,point,.6)||distance(g.car,point)<8)continue;
      options.push({...point,d});
    }
    for(let i=0;i<3;i++){
      let best=null,score=-Infinity;
      for(const p of options){
        const spread=Math.min(23,...this.caches.map(q=>distance(q,p)));
        const n=spread*.81-Math.abs(p.d-(i===0?14:22))+.45*g.rng();
        if(spread>8&&n>score){score=n;best=p}
      }
      if(best)this.caches.push(best);
    }
    if(this.caches.length<2){
      for(const p of this.relays)if(!this.caches.some(o=>distance(o,p)<8))this.caches.push({x:p.x,z:p.z});
    }
    this.target=nearest(this.caches,g.car);
    this.recalc(g);this.refresh(g);
  }
  collect(g){
    for(const p of this.caches){
      if(p.taken||g.car.y>2.4||distance(g.car,p)>4.6)continue;
      p.taken=true;this.loaded++;
      g.wait=0;g.addMoney(p,760,0,'黄金上车');
      if(this.loaded===1){
        g.event('notice',p,{title:'黄金上车 1/2 · 再捡一箱'});
        this.recalc(g);
      }else if(this.loaded===2){
        this.state='escape';this.phase='gate';this.firstAt=g.t;
        this.loot=prize+this.bonus;g.hauls=1;
        const s=g.car.x>=0?-1:1;
        this.gate={x:95*s,z:g.car.z>=0?-80:80};
        this.gate.a=bearing(this.gate,g.car);
        this.exit={x:-100*s,z:0,a:s>0?PI:0};
        this.target=this.gate;this.nextShot=g.t+3.7;
        this.reward(g,p,9,'军方全境围捕！冲破封锁闸');
        g.supplies.grant(g,'shield',p,3.2);
        g.heat=87;g.tankAfter=0;g.lastAct=g.t;
        this.recalc(g);
      }else{
        this.loot+=extra;
        g.event('notice',p,{title:'多抢一箱！加收 '+this.offer.delta.toLocaleString('en-US')});
      }
    }
  }
  refresh(g){
    const b=this.boss,shot=this.shot,guard=this.guard.alive;
    const open=g.t<this.openUntil,lock=b.armor<=6;
    let hint='',titleHint,target,toggle;
    const markers=[];
    if(this.phase==='defense'){
      const left=this.relays.filter(p=>!p.broken);
      target='雷达 '+(2-left.length)+'/2';
      hint=g.t<this.blockedUntil?'加速撞雷达，或贴近放脉冲':'冲撞两座雷达，切断防线';
      if(left.length===2)toggle='换雷达';
      for(const p of left)markers.push({body:p,name:p.id?'雷达乙':'雷达甲',tone:p===this.target?'gold':'blue'});
    }else if(this.phase==='boss'){
      target=lock?(b.armor<=3?'最后一锁':'金库双锁'):'撞碎外甲';
      hint=lock?'躲红区或钩住松手，再撞金色侧锁':'冲撞金库车，掀掉两层外甲';
      markers.push({body:b,name:shot?'蓄力':lock?'金库':'重甲',tone:shot?'red':'gold',hp:b.armor,max:b.full});
      if(open&&lock){
        const side=this.side>0?'右':'左';
        markers.push({body:this.weakPoint(),name:side+'侧锁',tone:'gold'});
        titleHint='撞金库车'+side+'侧金锁  '+(this.openUntil-g.t).toFixed(1)+' 秒';
        hint='绕到金圈一侧，朝车身冲撞';
      }else if(g.t<this.blockedUntil&&lock)hint='锁没开！先躲红区或脉冲打断';
      else if(this.rematch==='fork'&&!this.bonus&&lock)hint='双线震荡 · 侧闪比打断多赚一倍';
    }else if(this.phase==='loot'){
      target='黄金 '+this.loaded+'/2';hint='开车压过金箱，收两箱撤离';
    }else if(this.phase==='gate'){
      target='破封锁闸';hint=g.t<this.blockedUntil?'加速撞门或放脉冲':'撞破封锁闸，打开跑道出口';
      markers.push({body:this.gate,name:'封锁闸',tone:'gold'});
    }else if(this.phase==='runway'){
      target='冲出基地';hint='冲进绿色出口，甩开围捕';
      markers.push({body:this.exit,name:'出口',tone:'green'});
    }
    if(guard&&(this.phase==='defense'||this.phase==='boss')){
      markers.push({body:this.guard,name:this.guard.gold?'金牌护卫':'护卫',tone:this.guard.gold?'gold':'blue',hp:this.guard.armor,max:2});
    }
    for(const p of this.caches)if(!p.taken){
      markers.push({body:p,name:this.loaded>=2?'+'+this.offer.delta.toLocaleString('en-US'):'金箱',tone:this.loaded>=2?'blue':'gold'});
    }
    if(this.intercept)titleHint='金牌护卫迎面冲锋！撞翻拿赏金';
    if(shot){
      titleHint=shot.fork?'双线震荡！侧闪双倍，拖钩可打断':
        shot.mode==='wave'?'震荡波！转向躲红线':'迫击炮！驶离红圈';
      if(lock&&this.phase==='boss')hint='近身脉冲或拉钩松手也能打断';
    }
    if(this.bonus&&g.t-this.bonusAt<2.4)hint='追加赏金 +'+this.bonusPay+'，撤离结算';
    this.brief={target,value:this.loot||prize+this.bonus,timer:true,timerLabel:'剩余',hint,titleHint,toggle,markers};
  }
  tick(g){
    if(g.done||this.state==='sail')return;
    this.service(g);
    this.left=Math.max(0,limit-g.t);
    if(!this.left){g.finish('missed');return}
    if(this.left<=this.lastAlert-1){this.lastAlert--;g.event('tick',g.car,{left:this.lastAlert})}
    const b=this.boss,c=g.car;
    if(this.phase==='boss'&&g.t>=this.relayAt)this.reinforce(g);
    if(this.breach){
      if(this.bursts<3&&g.t-this.breach.t>=[.31,.77,1.24][this.bursts]){
        g.event('blast',spot(b,[0,2.8,-3.5][this.bursts++]));
      }
      this.collect(g);
    }
    if(this.phase==='runway'&&Math.abs(c.z)<8.5&&Math.sign(this.exit.x)*c.x>=96){
      this.leave(g);return;
    }
    if(this.shot){
      if(g.t>=this.shot.end)this.discharge(g);
    }else if(g.t>=this.nextShot){
      if(this.phase==='boss'&&!b.stun&&distance(c,b)<33&&clear(c,b,.24))this.arm(g);
      else if(this.phase==='defense'||this.phase==='gate'||this.phase==='runway'){
        const source=this.phase==='defense'?this.relays.find(p=>!p.broken&&distance(p,c)<53):this.target;
        if(source){this.shot=prepare(g,source,'mortar',false);g.event('lock',source)}
      }
    }
    this.refresh(g);
  }
  leave(g){
    const c=g.car;
    this.state='sail';this.phase='out';this.boardedAt=g.t;this.start={x:c.x,z:c.z,a:c.a};
    this.shot=this.intercept=this.fired=null;
    g.clinched=true;g.tow=g.flick=g.heli.mark=g.tank.activeShot=null;
    g.captured=g.punch=g.queued=g.rush=0;g.slip=false;
    g.heli.active=false;g.skyhook.phase='clear';g.skyhook.pull=g.skyhook.cast=0;
    this.brief={target:'黄金到手',value:this.loot,hint:'',markers:[]};
    for(const o of g.enemies)if(o.active&&o.alive&&distance(o,c)<19){
      const a=bearing(c,o);g.launch(o,Math.cos(a),Math.sin(a),true,true);
    }
    g.event('blast',spot(this.exit,0,6.4));
    g.event('payday',c,{job:1,value:this.loot});
  }
  depart(g){
    this.sail+=dt;
    const c=g.car,s=Math.sign(this.exit.x),u=ease(this.sail/.64);
    c.vx=c.vz=c.w=c.vy=c.slide=c.steer=0;c.speed=19;
    c.x=this.start.x+this.sail*s*17;c.z=mix(this.start.z,0,ease(this.sail/1.3));
    c.a=wrap(this.start.a+wrap((s<0?PI:0)-this.start.a)*u);
    c.y*=.88;c.tilt*=.89;c.pitch*=.88;c.roll*=.84;
    if(this.sail>=DEPARTURE_TIME)g.finish('escaped');
  }
  camera(g,cam,blocks,profile){
    const b=g.car,eye=cam.position;
    const aspect=cam.aspect=innerWidth/innerHeight,still=profile.steady||profile.fixed;
    if(!this.shotStart){
      const aim=cam.getWorldDirection(eye.clone());
      aim.multiplyScalar(clamp((eye.y-1.3)/Math.max(.12,-aim.y),5,48)).add(eye);
      this.shotStart={eye:eye.clone(),a:bearing(eye,b),aim,fov:cam.fov};
    }
    const start=this.shotStart,k=ease(this.sail/(still?.76:.62));
    const turn=still?0:this.side*1.15*ease(this.sail/DEPARTURE_TIME);
    const a=start.a+turn,dist=(aspect<1?23:14.8)+(still?0:3*ease(this.sail/2.4));
    eye.set(b.x-Math.cos(a)*dist,still?14:8.5+b.y*.48,b.z-Math.sin(a)*dist).lerp(start.eye,1-k);
    const aim=start.aim.clone().lerp(eye.clone().set(b.x,1.85+b.y*.66,b.z),k);
    cam.lookAt(aim);
    for(const wall of blocks){
      wall.obj.visible=true;
      for(let j=0;j<16;j++){
        if(Math.abs(mix(eye.x,b.x,j/16)-wall.x)<wall.w/2+1.5&&
           Math.abs(mix(eye.z,b.z,j/16)-wall.z)<wall.d/2+1.5&&mix(eye.y,b.y,j/16)<wall.h+1.2){
          wall.obj.visible=false;break;
        }
      }
    }
    cam.fov=mix(start.fov,aspect<1?66:49,k);
    const shift=ease((this.sail-1.06)/1.3);
    cam.setViewOffset(innerWidth,innerHeight,aspect<1?0:-innerWidth*.123*shift,aspect<1?innerHeight*.159*shift:0,innerWidth,innerHeight);
    cam.updateMatrixWorld();
    return cam;
  }
}
