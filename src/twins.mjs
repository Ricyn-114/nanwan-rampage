import {Mission,van,driveVan,DEPARTURE_TIME} from './mission.mjs';
import {PI,clamp,dt,distance,ease,mix,spot,wrap} from './drive.mjs';
import {clear,free} from './paths.mjs';
import {handle} from './motion.mjs';

import {initRail,moveRail,coming,intercept,hitRail,hitGate} from './port-rail.mjs';

import {jobs} from './economy.mjs';
const [CASH,EXTRA]=jobs[2],LIMIT=120;
export const DROP_RADIUS=5.5, LOAD_SECONDS=2.6;
const dock=s=>({x:0,z:s*58,width:22,name:s<0?'北岸桥':'南岸桥'});
function customs(s,x){
  return {x,z:s*54,w:14,d:.72,broken:false,bump:-5,name:(s<0?'北':'南')+'关闸'};
}

function twin(job,side,back,heading,origin){
  // Gold-sealed courier stays in the near lane. Its red escort can be rammed independently.
  const x=(-32+side*3)*heading,z=(27+side*4)*heading,turn=(side<0?-26:80)*heading;
  const route=[{x,z},{x,z:turn},{x:back,z:turn},{x:back,z}];
  return Object.assign(van(job,{x:origin+40*heading,z},route),{
    name:side<0?'金封车':'护卫车',weight:4.1,armor:3,full:3,paired:true
  });
}

function pursue(g,b){
  const c=g.car,d=distance(b,c);
  b.immune=Math.max(0,b.immune-dt);
  b.stun=Math.max(0,b.stun-dt);
  if(b.stun||g.tow===b){
    b.charge=null;b.ready=g.t+.72;
    handle(b,0,0,9,10,10,2);
    return;
  }
  const lead=clamp(d/32,.08,.72);
  const aim={x:c.x+c.vx*lead,z:c.z+c.vz*lead};
  const goal=free(aim.x,aim.z,2)&&clear(c,aim,1.4)&&clear(b,aim,1.7)?aim:g.nav.target(b,c);
  const angle=Math.atan2(goal.z-b.z,goal.x-b.x),off=wrap(angle-b.a);
  if(b.charge&&g.t>=b.charge.end)b.charge=null;
  if(!b.charge&&g.t>=b.ready&&!b.reverse&&b.speed>5&&b.y<.3&&
    d>8&&d<27&&Math.abs(off)<.36&&clear(b,c,1.12)){
    b.charge={angle,go:g.t+.53,end:g.t+1.48};
    b.ready=g.t+3.58;
    g.event('copCharge',b,{duration:1.48});
  }
  if(b.charge){
    // The red line commits to a bearing. A last-second swerve or pulse
    // beats the ram even after the interceptor has started accelerating.
    const run=g.t>=b.charge.go;
    handle(b,run?1:.51,clamp(wrap(b.charge.angle-b.a)*3,-1,1),run?41:9,run?89:25,15,3.2);
    return;
  }
  b.stuck=Math.abs(b.speed)<1.7?b.stuck+dt:0;
  if(b.stuck>1){b.reverse=.63;b.stuck=0}
  b.reverse=Math.max(0,b.reverse-dt);
  const top=Math.abs(off)>1?9:d>30?29:21;
  handle(b,b.reverse?-.84:1,clamp(off*2,-1,1),top,28,11,3.1);
}

export class TwinsMission extends Mission{
  constructor(g){
    super(g);
    const back=g.rng()<.5?-94:94;
    const heading=g.variant%2?1:-1,origin=-87*heading;
    Object.assign(g.car,{x:origin,z:27*heading,a:heading<0?PI:0});
    g.vans=[twin(1,-1,back,heading,origin),twin(2,1,-back,heading,origin)];
    [this.real,this.decoy]=g.vans;
    this.known=true;this.selected=0;this.drops=[];this.gates=[];
    Object.assign(this.decoy,{intercept:true,weight:5.2,ready:5,changeAt:-1});
    this.loading=0;this.cargo=null;this.permit=false;
    this.left=LIMIT;this.cleared=0;this.goldAt=-10;this.bullion=false;
    this.phase='hunt';
    initRail(g,this);
    this.recalc(g);
  }
  get boat(){return this.phase==='crane'}
  get risky(){return !!this.cargo&&this.phase==='train'||this.bullion}
  beforeStep(g,input){
    moveRail(g,this);
    // Releasing the throttle inside the crane's footprint engages the
    // loading brake. Holding gas or coasting past it never completes a load.
    this.braking=this.phase==='crane'&&!input.gas&&!input.boost&&!input.flip&&
      !g.flick&&!g.rush&&g.car.y<.15&&distance(g.car,this.target)<DROP_RADIUS;
    if(this.braking){
      const c=g.car;
      c.vx*=.84;c.vz*=.84;
      if(this.loading>0){
        g.captured=0;
        // Once the hoist has gripped the chassis, pursuing cars brake at
        // the perimeter. The driver is still free to cancel with throttle.
        for(const b of [...g.enemies,this.decoy]){
          if(!b.active||!b.alive||distance(b,c)>14)continue;
          b.stun=.28;b.vx*=.76;b.vz*=.76;
        }
      }
    }
  }
  recalc(g){
    const b=this.real,d=this.decoy,c=g.car;
    const brief=this.brief={value:this.loot||CASH,markers:[],timer:this.state==='escape',timerLabel:'封港'};
    if(this.phase==='hunt'){
      this.target=b;
      brief.target='夺证';brief.action='撞金封车';
      brief.hint=b.armor===1?'再撞一下，夺通行证':'冲撞金封车，夺通行证';
      brief.markers=[{body:b,name:'金封车',tone:'gold',hp:b.armor,max:b.full}];
    }else if(this.phase==='gates'){
      this.target=this.gates[this.gateIndex];
      brief.target='闸门 '+this.cleared+'/2';brief.action='撞开'+this.target.name;
      brief.hint='撞开两道闸，解锁运金专列';
      if(distance(c,this.target)<17)brief.titleHint=this.emp?'冲撞或脉冲破闸':'贴近闸门，按冲撞';
      if(!this.cleared)brief.toggle='换'+this.gates[1-this.gateIndex].name;
      for(const body of this.gates)if(!body.broken)
        brief.markers.push({body,name:body.name,tone:body===this.target?'gold':'blue'});
    }else if(this.phase==='train'){
      this.crossing??=intercept(g,this);
      const approaching=Math.abs(c.z)<23&&Math.abs(c.x-this.crossing.x)<24;
      const aim=approaching&&this.train.find(o=>o.gold&&Math.abs(c.x-o.x)<9.5);
      this.target=aim||this.crossing;
      brief.target='金厢 '+(this.cargo?'1/2':'0/1');
      brief.action=aim?'冲撞金厢':'去铁路道口';
      brief.hint='跳台飞越金厢，或冲撞断钩';
      if(approaching)brief.titleHint=aim?'现在冲撞金色车厢！':'等金厢靠近再冲撞';
      if(this.cargo)brief.toggle='放弃加抢，回岸桥';
      brief.markers=[{body:this.target,name:brief.action,tone:'gold'}];
    }else{
      this.target=this.drops[this.selected];
      brief.target='装船';brief.action='去'+this.target.name;
      brief.hint='进圈松油门，停稳装船';
      brief.progress=clamp(this.loading/LOAD_SECONDS);
      if(!this.bullion&&!this.loading)brief.toggle='再抢 +'+this.offer.delta.toLocaleString('en-US');
      const near=distance(c,this.target);
      if(near<14)brief.titleHint='进圈后松油门，停稳装船';
      if(near<DROP_RADIUS){
        brief.action=this.loading?'装船 '+Math.floor(brief.progress*100)+'%':'松开油门';
        brief.titleHint=this.loading?'停稳装船 · 还需 '+(LOAD_SECONDS-this.loading).toFixed(1)+' 秒':'松开油门，停稳 2.6 秒';
      }
      brief.markers=[{body:this.target,name:this.target.name,tone:this.selected?'gold':'green'}];
    }
    this.route=this.guide.route(c,this.target);
    this.guideTime=g.t+.1;
    if(d.charge&&d.active&&d.alive&&this.phase==='hunt'){
      brief.markers.push({body:d,name:'护卫冲撞',tone:'red'});
      brief.titleHint='护卫冲锋，避开红线';
    }
    if(this.phase!=='train'&&Math.abs(c.z)<17&&coming(this,c.x)&&c.z*c.vz<0)
      brief.titleHint='货列来了！走跳台或等车尾';
  }
  toggle(g){
    if(!this.brief.toggle||g.done||this.state!=='escape'||this.loading)return false;
    if(this.phase==='gates')this.gateIndex=1-this.gateIndex;
    else if(this.cargo&&!this.bullion){
      this.phase=this.phase==='train'?'crane':'train';
      this.crossing=null;
    }else return false;
    this.recalc(g);
    g.event('notice',this.target,{title:this.phase==='train'?'再截金厢 · 多带走 '+this.offer.delta.toLocaleString('en-US'):'改道 · '+this.target.name});
    return true;
  }
  sealPort(g){
    this.state='escape';this.phase='gates';this.firstAt=g.t;
    this.permit=true;this.selected=0;
    // Two lanes on opposite sides of the active railway. Either can be
    // breached first. Default to the nearer one.
    const side=g.rng()<.5?-64:64;
    this.blocks=this.gates=[customs(-1,side),customs(1,-side)];
    this.gateIndex=distance(g.car,this.gates[0])>distance(g.car,this.gates[1])?1:0;
    g.heat=Math.max(g.heat,26);
  }
  smash(g,p){
    if(p.broken||this.phase!=='gates'||!clear(g.car,p)&&distance(g.car,p)<16)return;
    p.broken=true;p.at=g.t;p.dir=Math.sign(g.car.vz)||1;
    this.cleared++;g.wait=0;g.captured=0;
    // Tripping the gate cuts the police dispatch link and releases its
    // repair cache. An acquired pulse can be saved for the next gate.
    g.heat=clamp(g.heat-46,9,26);g.hidden=0;g.lastAct=g.t;
    g.spawnAfter=g.t+4.2;g.heli.mark=null;g.tank.activeShot=null;
    for(const o of [...g.enemies,this.decoy])if(o.active&&o.alive&&distance(o,p)<23)o.stun=3;
    g.supplies.grant(g,'shield',p);
    g.hp=Math.min(g.maxHp,g.hp+15);g.car.damage=1-g.hp/g.maxHp;
    this.emp=Math.min(this.maxEmp,this.emp+1);
    g.event('barricade',p);
    if(this.cleared===1){
      this.gateIndex=this.gates.findIndex(o=>!o.broken);
      g.event('notice',p,{title:'护盾启动，还剩一闸'});
    }else{
      this.phase='train';this.crossing=null;
      g.event('notice',p,{title:'两闸全开！去道口抢金厢'});
    }
    this.recalc(g);
  }
  steal(g,wagon){
    if(this.phase!=='train'||!wagon.gold||!this.permit||this.cleared!==2)return;
    const extra=!!this.cargo,c=g.car;
    wagon.gold=false;wagon.openedAt=g.t;
    this.goldAt=g.t;this.bullion=extra;this.selected=+extra;
    this.cargo=wagon;this.phase='crane';this.loot=CASH+(extra?EXTRA:0);
    // Keep straight after crossing the train. A broken coupling leaves an
    // open flatbed instead of bouncing the truck back onto the wrong bank.
    const side=Math.sign(c.vz)||Math.sign(c.z)||1;
    this.drops[+extra]=dock(side);
    g.hauls++;g.wait=0;g.captured=0;
    g.heat=Math.max(g.heat,extra?72:34);g.lastAct=g.t;g.hidden=0;
    g.hp=Math.min(g.maxHp,g.hp+15);c.damage=1-g.hp/g.maxHp;
    g.supplies.grant(g,'rush',wagon);
    g.event('barricade',wagon);
    g.event('payday',wagon,{job:extra?2:1,value:extra?EXTRA:CASH});
    g.event('notice',wagon,{title:(extra?'加抢 +'+this.offer.delta.toLocaleString('en-US')+'！':'金厢到手！')+'去'+this.drops[this.selected].name});
    this.recalc(g);
  }
  drive(g,b){
    if(b.intercept&&(g.t>=4.2||this.permit||b.damage)){pursue(g,b);return}
    // Hold formation until the first junction.
    if(b.paired&&g.t<6&&distance(b,b.route[0])>7){
      b.immune=Math.max(0,b.immune-dt);b.stun=Math.max(0,b.stun-dt);
      const to=b.route[0],a=wrap(Math.atan2(to.z-b.z,to.x-b.x)-b.a);
      handle(b,b.stun?0:1,clamp(a*2,-1,1),8.65,12,12,2.72);
      return;
    }
    b.paired=false;
    driveVan(g,b);
  }
  surge(g){
    const before=this.emp;
    super.surge(g);
    if(before===this.emp)return;
    if(this.decoy.stun)this.decoy.charge=null;
    if(this.special==='rescue'&&g.t-this.salvagedAt>14){
      const o=this.train.find(b=>b.special&&distance(b,g.car)<16&&clear(g.car,b));
      if(!o)return;
      this.salvagedAt=g.t;
      g.hp=Math.min(g.maxHp,g.hp+18);g.car.damage=1-g.hp/g.maxHp;
      g.supplies.grant(g,'shield',o);
      g.event('notice',o,{title:'拿到补给！耐久 +18 · 护盾 8 秒'});
    }
  }
  hit(g,b,force,source){
    if(!b.job||!b.active||!b.alive||b.immune>0||g.done||this.state==='sail')return false;
    b.immune=.77;b.armor=Math.max(0,b.armor-force);b.impact=1;
    b.damage=.88*(1-b.armor/b.full);b.charge=null;
    g.heat=Math.max(14,g.heat+4);g.lastAct=g.t;g.hidden=0;
    const c=g.car,a=Math.atan2(b.z-c.z,b.x-c.x);
    if(b.armor){
      b.stun=Math.max(.63,b.stun);
      b.vx+=Math.cos(a)*7;b.vz+=Math.sin(a)*7;
      if(source==='ram'||source==='boost'){
        c.vx*=.54;c.vz*=.54;g.rush=0;g.wait=Math.min(g.wait,.89);
      }
      g.event('armour',b,{job:b.job,left:b.armor,source});
    }else{
      g.launch(b,Math.cos(a),Math.sin(a),true);
      g.wait=0;
      if(b.intercept)g.addMoney(b,1800,2,'掀翻拦截车');
      else{
        this.sealPort(g);
        g.event('notice',b,{title:'通行证到手！冲开两道闸'});
      }
    }
    this.recalc(g);
    return !b.armor;
  }
  blockade(g,b){
    hitRail(g,this,b);
    if(this.phase==='gates')hitGate(g,this,b);
    if(!b.job||!b.alive)return;
    // Clear the vans' path through market carts without scoring on behalf
    // of the player. Props that the driver pushed into a van still pay.
    if(!b.owned&&b.speed>2){
      const nose=spot(b,b.d);
      const span=Math.sqrt(g.bins.length),half=span/2;
      const bin=g.bins[Math.floor(nose.x/8)+half+(Math.floor(nose.z/8)+half)*span];
      for(const p of bin)if(!p.broken&&b.y<p.h-.1&&distance(p,nose)<p.r+b.r)g.breakProp(p,b);
    }
    if(!b.charge||g.t<b.charge.go||b.speed<8)return;
    const c=g.car,tip=spot(b,b.d),dx=tip.x-c.x,dz=tip.z-c.z;
    const f=clamp(dx*Math.cos(c.a)+dz*Math.sin(c.a),-c.d,c.d);
    if(Math.abs(c.y-b.y)>1.4||distance(tip,spot(c,f))>b.r+c.r+.12)return;
    b.charge=null;b.stun=.68;
    if(g.rush<=0){
      g.damage(13,'interceptor');
      c.vx+=12*Math.cos(b.a);c.vz+=12*Math.sin(b.a);
    }
  }
  tick(g){
    if(g.done)return;
    super.service(g);
    const c=g.car;
    if(this.state!=='escape')return;
    this.left=Math.max(0,LIMIT-(g.t-this.firstAt));
    if(!this.left){g.finish('missed');return}
    if(this.left<=this.lastAlert-1){this.lastAlert--;g.event('tick',c,{left:this.lastAlert})}
    if(this.phase!=='crane'||!this.cargo)return;
    const stopped=this.braking&&distance(c,this.target)<DROP_RADIUS&&c.y<.15&&Math.hypot(c.vx,c.vz)<1.1;
    if(stopped&&this.loading===0){
      g.captured=0;g.heli.mark=null;g.tank.activeShot=null;
      g.event('cable',c);
    }
    this.loading=stopped?Math.min(LOAD_SECONDS,this.loading+dt):0;
    if(this.loading||this.brief.progress)this.recalc(g);
    if(this.loading>=LOAD_SECONDS){
      this.state='sail';this.boardedAt=g.t;this.start={x:c.x,z:c.z,a:c.a};
      g.tow=g.flick=null;g.slip=false;g.rush=g.punch=g.queued=g.rig.swing=0;
      g.heli.active=false;g.heli.mark=null;g.tank.activeShot=null;this.decoy.charge=null;
      g.skyhook.phase='clear';g.skyhook.pull=g.skyhook.cast=0;g.captured=0;
      c.slide=c.impact=c.w=c.steer=0;
      this.recalc(g);
      g.event('board',this.target,{value:this.loot});
    }
  }
  depart(g){
    this.sail+=dt;
    const c=g.car;
    const lift=ease((this.sail-.61)/1.06),haul=ease((this.sail-1.19)/1.4);
    const s=Math.sign(this.target.z);
    c.vx=c.vz=c.w=c.vy=0;c.speed*=.82;
    c.y=this.sail<.61?c.y*.86:lift*8.3;
    c.x=mix(this.start.x,0,lift);
    c.z=mix(this.start.z,this.target.z,lift)+s*haul*31;
    c.roll*=.87;c.pitch*=.87;c.tilt*=.87;
    if(this.sail>=DEPARTURE_TIME)g.finish('escaped');
  }
  camera(g,cam,blocks,profile){
    const p=this.target,c=g.car,ratio=innerWidth/innerHeight;
    const k=profile.fixed||profile.steady?0:ease(this.sail/2.2);
    const portrait=ratio<=1;
    cam.position.set(5+3*k,7.31+c.y*.68,c.z-Math.sign(p.z)*(portrait?18:14.4));
    cam.lookAt(c.x,c.y+2.31,c.z);
    cam.aspect=ratio;cam.fov=portrait?58:49;
    const shift=ease((this.sail-1.46)/.94);
    cam.setViewOffset(innerWidth,innerHeight,portrait?0:-innerWidth*.161*shift,
      portrait?innerHeight*.18*shift:0,innerWidth,innerHeight);
    for(const b of blocks){
      let hidden=false;
      for(let i=0;i<=10;i++){
        const u=i/10;
        if(Math.abs(mix(cam.position.x,c.x,u)-b.x)<b.w/2+.64&&
          Math.abs(mix(cam.position.z,c.z,u)-b.z)<b.d/2+.64){hidden=true;break}
      }
      b.obj.visible=!hidden;
    }
    cam.updateMatrixWorld();return cam;
  }
}
