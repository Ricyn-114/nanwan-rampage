import {Mission,DEPARTURE_TIME,van,driveVan} from './mission.mjs';
import {dt,distance,wrap,clamp,mix,spot,PI,ease} from './drive.mjs';
import {clear,free} from './paths.mjs';
import {jeweller,garage,counters} from './neon-layout.mjs';
import {weight,attach,trail} from './neon-cart.mjs';
import {route} from './neon-route.mjs';

import {jobs} from './economy.mjs';
const [targetValue,bonus]=jobs[6],limit=190;
const course=[[132,106],[132,0],[-76,0],[-76,106]].map(([x,z])=>({x,z}));
const notice=(g,title)=>g.event('notice',g.car,{title});
const exposure=[23,43,66,86];
function respite(g,hp){
  g.hp=Math.min(g.maxHp,g.hp+hp);
  g.car.damage=1-g.hp/g.maxHp;
  g.wait=g.shock=g.captured=0;
}
function standing(b,p,radius){
  return b.y<2.45&&distance(b,p)<=radius&&clear(b,p,.06);
}
function sweep(m,p){
  return standing(m.cart,p,p.radius);
}

export class NeonMission extends Mission{
  constructor(g){
    super(g);
    Object.assign(g.car,{x:-132,z:106,a:0});
    this.guard=van(1,{x:-58,z:106},course);
    this.guard.vx=12;
    g.vans[0]=this.guard;
    g.vans[1].active=false;
    this.left=limit;this.phase='key';this.target=this.guard;
    this.store={...jeweller,at:Infinity};
    this.tables=counters.map(p=>({...p,width:p.radius*2,at:Infinity,glass:Infinity}));
    this.exit=garage;this.cart=null;
    this.loaded=0;this.risky=false;this.extra=0;this.swept=0;
    this.alert=-10;this.lastReel=-10;
  }
  get boat(){return this.phase==='garage'}
  get branch(){return this.phase==='sweep'&&this.loaded===2}
  get value(){return targetValue+(this.risky?bonus:0)}
  recalc(g){
    const c=g.car;
    let action,target,hint,titleHint='',toggle='';
    const markers=[];
    let to={x:this.target.x,z:this.target.z};
    if(this.phase==='key'){
      action='抢金行钥匙';target='钥匙 0/1';hint='追上押运车，冲撞拿钥匙';
    }else if(this.phase==='shop'){
      action='撞开卷闸';target='挂柜 0/1';hint='冲撞金行卷闸 · 自动挂上金柜';
      if(distance(c,jeweller)<19)titleHint='对准卷闸冲撞！';
    }else if(this.phase==='sweep'){
      const p=this.target;
      action='扫过'+p.name+'展台';target='装金 '+this.loaded+'/3';
      hint='直冲穿过黄框 · 甩柜先撞有奖';
      if(this.branch){
        toggle=this.risky?'改回近店':'远店 +'+this.offer.delta.toLocaleString('en-US');
        hint=this.risky?'万利金钻 · 六星追兵':'选远店多拿 '+this.offer.delta.toLocaleString('en-US');
      }
      // A driver has to pull through, not stop on the display. Leave
      // the illuminated marker on the case until the rear axle arrives.
      if(distance(c,p)<p.radius+3&&clear(c,p)){
        const straight=spot(c,10.3);
        if(free(straight.x,straight.z,2)&&clear(c,straight,1.77))to=straight;
        titleHint='继续往前开，让金柜扫过黄框';
      }
    }else{
      action='进东升车房';target='装金 3/3';hint='冲进绿灯车库，带金柜撤离';
    }
    this.route=this.phase==='key'?this.guide.route(c,to):route(this.guide,c,to);
    this.guideTime=g.t+.13;
    markers.unshift({body:this.target,name:action,tone:this.boat?'green':'gold'});
    if(this.branch)markers.push({body:this.tables[this.risky?2:3],name:this.risky?'近店':'远店 +'+this.offer.delta.toLocaleString('en-US'),tone:'blue'});
    this.brief={action,target,hint,titleHint,markers,toggle,value:this.value,net:this.risky?this.offer.optional:this.offer.normal,timer:true,timerLabel:'封街'};
  }
  toggle(g){
    if(!this.branch||g.done)return false;
    this.risky=!this.risky;
    this.target=this.tables[this.risky?3:2];
    this.recalc(g);
    notice(g,this.risky?'万利金钻 · 六星加码 '+this.offer.delta.toLocaleString('en-US'):'改回福满金铺');
    return true;
  }
  beforeStep(g){
    if(g.manhunt)return;
    if(this.phase==='key')g.heat=Math.min(14,g.heat);
    if(this.phase==='shop')g.heat=Math.min(37,g.heat);
    if(this.phase==='sweep'){
      g.heat=Math.min(g.heat,[39,60,80][this.loaded]);
      if(this.risky&&distance(g.car,this.target)<100)g.heat=Math.max(g.heat,106);
    }
    if(this.boat)g.heat=Math.max(g.heat,this.extra?106:84);
  }
  impact(g,b){
    if(b===g.car&&this.cart)weight(g,this.cart,this.loaded);
  }
  drive(g,b){driveVan(g,b)}
  hit(g,b,force,source){
    if(g.done||this.phase!=='key'||b!==this.guard||!b.active||!b.alive||b.immune>0)return false;
    b.immune=.59;b.impact=1;b.armor=Math.max(0,b.armor-force);
    if(b.armor){
      b.stun=.43;g.wait=Math.min(.57,g.wait);
      g.event('armour',b,{job:b.job,left:b.armor,source});
      return false;
    }
    g.launch(b,-Math.sin(b.a),Math.cos(b.a),true);
    this.phase='shop';this.target=this.store;
    g.heat=17;g.lastAct=g.t;g.wait=0;
    notice(g,'钥匙到手！冲进永昌金行');
    this.recalc(g);return true;
  }
  open(g){
    const c=g.car;
    this.phase='sweep';this.state='escape';this.firstAt=g.t;
    this.store.at=g.t;this.store.dir=Math.sign(c.vz)||-1;
    this.cart=attach(g);
    this.target=this.tables[0];this.loot=targetValue/4;
    g.heat=exposure[0];g.lastAct=g.t;
    respite(g,10);
    g.event('barricade',this.store);
    notice(g,'金柜已挂好！拖过黄框装金');
    this.recalc(g);
  }
  blockade(g,b){
    if(b!==g.car||g.done)return;
    if(this.phase==='shop'&&Math.abs(b.x-jeweller.x)<10.65&&Math.abs(b.z-jeweller.z)<3.95&&b.y<2.8){
      if(g.rush>0||Math.hypot(b.vx,b.vz)>14.4){
        this.open(g);return;
      }
      if(this.alert+.55<g.t){
        this.alert=g.t;g.wait=0;
        g.event('bump',b);notice(g,'卷闸锁住了，冲撞破门');
      }
      b.z=jeweller.z+4.08*Math.sign(b.z-jeweller.z||1);b.vz*=-.14;
    }
    if(!this.cart||b.y>1.34)return;
    for(const p of this.blocks)if(!p.broken&&g.t>=p.up&&standing(b,p,2.82)){
      const force=g.rush>0||g.t-this.empAt<.32;
      this.smash(g,p);
      if(!force){
        b.vx*=.67;b.vz*=.67;g.damage(9,'barrier');
      }
    }
  }
  // Dispatch a row on the actual approach street. The narrow centre is
  // a clean lane for the truck; the swinging cabinet can take out a wing.
  intercept(g){
    const p=this.target;
    if(p.armed||distance(p,g.car)>80)return;
    const turn=p.a,dir=turn===0||turn===PI?1:-1;
    const side=dir===1?Math.sign(g.car.x-p.x)||1:Math.sign(g.car.z-p.z)||1;
    const centre=dir===1?{x:p.x+side*37,z:Math.round(p.z/53)*53}:{x:-132,z:p.z+side*37};
    if(distance(centre,g.car)<24)return;
    p.armed=true;
    let count=0;
    for(const s of [-1,1]){
      const q=dir===1?{x:centre.x,z:centre.z+5.26*s}:{x:centre.x+5.26*s,z:centre.z};
      if(!free(q.x,q.z,2.16)||distance(q,g.car)<24)continue;
      this.blocks.push({...q,a:dir===1?PI/2:0,w:dir===1?1:4,d:dir===1?4:1,up:g.t+.38,broken:false,brokenAt:Infinity});count++;
    }
    if(count)notice(g,'中间留了缝 · 甩柜能扫掉路障');
  }
  collect(g,p){
    const clean=!Number.isFinite(p.glass);
    this.loaded++;g.hauls++;
    if(this.loaded===3&&this.risky)this.extra=bonus;
    this.loot+=targetValue/4+this.extra;
    p.at=g.t;p.dir=Math.atan2(this.cart.vz,this.cart.vx);
    if(clean){
      this.swept++;
      g.addMoney(p,28000,0,'甩柜夺金');
      g.event('hammerHit',p);
    }
    if(!Number.isFinite(p.glass)){p.glass=g.t;g.event('barricade',p)}
    this.cart.contactAt=g.t;
    g.heat=Math.max(this.extra?108:exposure[this.loaded],g.heat);
    g.lastAct=g.t;g.hidden=0;
    respite(g,clean?12:5);
    if(this.loaded===3){
      this.phase='garage';this.target=this.exit;
      g.event('payday',p,{job:2,value:this.loot});
    }else{
      this.target=this.tables[this.loaded];
      if(this.loaded===2)this.emp=this.maxEmp;
      notice(g,(clean?'甩柜得手！':'装金 '+this.loaded+'/3')+(this.loaded===2?' · 可改抢远店':' · 去锦华金饰'));
    }
    this.recalc(g);
  }
  tick(g){
    if(g.done)return;
    this.service(g);
    const c=g.car,t=this.cart;
    if(t){
      const connected=trail(g,t);
      if(!connected&&g.t-this.lastReel>6){
        this.lastReel=g.t;g.event('cable',t);
      }
      if(connected)for(const p of this.blocks)if(!p.broken&&g.t>=p.up&&standing(t,p,3.3)){
        this.smash(g,p);g.addMoney(p,1500,0,'扫障');this.cart.contactAt=g.t;
      }
      if(this.phase==='sweep'){
        const p=this.target;
        this.intercept(g);
        if(!Number.isFinite(p.glass)&&standing(c,p,p.radius-.95)){
          p.glass=g.t;g.event('barricade',p);
        }
        if(connected&&sweep(this,p))this.collect(g,p);
      }
      if(this.boat&&c.x>141&&Math.abs(c.z-garage.z)<8.25&&c.y<2.7&&distance(c,t)<10.2){
        this.boardedAt=g.t;this.state='sail';g.clinched=true;
        this.start={x:c.x,z:c.z,a:c.a,y:c.y,cart:{x:t.x,z:t.z,a:t.a,y:t.y}};
        g.tow=g.flick=null;g.rush=g.punch=g.queued=g.shock=0;
        g.slip=false;g.heli.mark=null;g.tank.activeShot=null;
        c.slide=c.w=c.steer=0;
        g.event('board');return;
      }
    }
    this.left=Math.max(0,limit-g.t);
    if(!this.left){this.state='lost';g.finish('missed');return}
    if(this.left<=this.lastAlert-1){this.lastAlert--;g.event('tick',c,{left:this.lastAlert})}
  }
  depart(g){
    this.sail+=dt;
    const c=g.car,p=this.cart,start=this.start;
    const k=ease(this.sail/1.78),s=ease(this.sail/.73);
    for(const [b,o,x] of [[c,start,170],[p,start.cart,163.8]]){
      b.x=mix(o.x,x,k);b.z=mix(o.z,garage.z,s);b.y=mix(o.y,0,s);
      b.a=o.a+wrap(-o.a)*s;b.vx=b.vy=b.vz=b.w=b.pitch=b.roll=b.tilt=0;
      b.speed=(1-k)*14;
    }
    if(g.heli.active){g.heli.x-=dt*10;g.heli.y+=dt*5}
    if(this.sail>=DEPARTURE_TIME)g.finish('escaped');
  }
  camera(g,cam,blocks,opts){
    const c=g.car,w=innerWidth,h=innerHeight,tall=w<=h;
    if(!this.frame)this.frame={eye:cam.position.clone(),rot:cam.quaternion.clone(),fov:cam.fov};
    const {eye,rot,fov}=this.frame,k=ease(this.sail/1.35);
    const swing=opts.steady||opts.fixed?0:ease(this.sail/1.8)*5;
    cam.position.set(mix(eye.x,138,k),mix(eye.y,5.82,k),mix(eye.z,garage.z+swing,k));
    cam.lookAt(c.x,2.06,garage.z);
    cam.quaternion.slerp(rot,1-k);cam.fov=mix(fov,tall?64:47,k);
    cam.setViewOffset(w,h,tall?0:-w*.126*k,tall?h*.18*k:0,w,h);
    cam.updateMatrixWorld();return cam;
  }
}
