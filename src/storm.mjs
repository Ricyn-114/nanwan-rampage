import {Mission,van,DEPARTURE_TIME} from './mission.mjs';
import {dt,PI,clamp,wrap,distance,spot,mix,ease} from './drive.mjs';
import {clear,free} from './paths.mjs';
import {handle} from './motion.mjs';

import {jobs} from './economy.mjs';
const [prize]=jobs[5],limit=175;
const bearing=(b,p)=>Math.atan2(p.z-b.z,p.x-b.x);
const lanes=[[132,104],[132,-104],[-68,-104],[-68,0],[-132,0],[-132,104]]
  .map(([x,z])=>({x,z}));
export const tail={from:4,to:30,width:6,seconds:4};
export const lift={x:0,z:114};
export const mineRadius=3.6;
function behind(b,c){
  const x=c.x-b.x,z=c.z-b.z;
  return -(x*Math.cos(b.a)+z*Math.sin(b.a));
}
function inTail(b,c){
  const f=behind(b,c);
  return f>=tail.from&&f<=tail.to&&Math.abs((c.z-b.z)*Math.cos(b.a)-(c.x-b.x)*Math.sin(b.a))<=tail.width&&clear(b,c,.22);
}
function reward(g,hp){
  g.hp=Math.min(g.maxHp,g.hp+hp);g.car.damage=1-g.hp/g.maxHp;
  g.wait=g.captured=g.shock=0;
}
function tell(g,title){g.event('notice',g.car,{title})}
function truck(job,x){
  const escort=job===1;
  const full=escort?2:1;
  return Object.assign(van(job,{x,z:104},lanes),{vx:13,full,armor:full,
    d:escort?1.9:3.95,r:escort?1.36:2.48,weight:escort?4.8:15});
}
export class StormMission extends Mission{
  constructor(g){
    super(g);
    Object.assign(g.car,{x:-112,z:104,a:0});
    this.guard=truck(1,-17);
    this.boss=truck(2,27);
    g.vans=[this.guard,this.boss];
    this.phase='escort';this.left=limit;
    this.target=this.guard;
    this.nextMine=this.turbo=0;this.mines=[];this.breakaway=false;
    this.progress=0;this.inside=false;
    this.gates=[];this.passed=0;this.clean=0;
    this.waves=[];this.crossed=0;
    this.rescue=lift;
  }
  get boat(){return this.phase==='lift'}
  toggle(){return false}
  recalc(g){
    const b=this.boss,c=g.car;
    let aim=this.target,action,hint,target,markers=[];
    if(this.phase==='escort'){
      action='撞翻护卫车';hint='先冲撞尾车，解除干扰';target='护卫 0/1';
      markers.push({body:b,name:'装甲车',tone:'red'});
    }else if(this.phase==='draft'||this.phase==='breach'){
      const follow=this.phase==='draft';
      const pct=Math.floor(100*this.progress/tail.seconds);
      action=follow?'跟车 '+pct+'%':'撞开金色尾门';
      hint=follow?'跟进蓝区累计 4 秒 · 冲撞能破雷':'绕到车尾，冲撞或挂钩拉开尾门';
      target=follow?'破解 '+Math.floor(this.progress)+'/4':'尾门 1/1';
      // Aim at the truck while behind it. When cutting in from a side
      // street, approach the wake instead of leading into its cab.
      if(behind(b,c)<4){
        const p=spot(b,-12);
        if(free(p.x,p.z,2.2)&&clear(b,p,2.2))aim=p;
      }
    }else if(this.phase==='sluice'){
      action='穿过 '+(this.passed+1)+' 号闸';
      target='过闸 '+this.passed+'/3';hint='走亮灯开口，或冲撞红闸板';
    }else if(this.phase==='surge'){
      action='穿过水墙空档';target='泄洪 '+this.crossed+'/2';
      hint='向亮口变道 · 近处放脉冲冲散水墙';
    }else{
      action='开进吊运区';hint='冲进绿圈，直升机接应';target='带钱撤离';
    }
    this.route=this.guide.route(c,{x:aim.x,z:aim.z});
    this.guideTime=g.t+.11;
    const mark={body:this.target,name:action,tone:this.boat?'green':'gold'};
    if(this.phase==='draft'){mark.hp=Math.floor(this.progress*2);mark.max=8}
    markers.unshift(mark);
    const danger=this.mines.some(p=>distance(c,p)<17&&clear(p,c));
    this.brief={action,target,hint,value:prize,markers,timer:true,timerLabel:'泄洪',
      titleHint:this.phase==='draft'&&this.inside&&!this.breakaway&&this.progress>.75?
        '车尾将反冲！拉开 18 米或用脉冲':
        danger?'水雷！冲撞、脉冲或绕开':this.phase==='draft'&&this.inside?'正在破解 · 保持在蓝区':
        this.phase==='surge'&&distance(c,this.target)<35?hint:''};
  }
  beforeStep(g){
    if(g.tick===1)g.tankAfter=Infinity;
    if(this.state==='hunt'){
      g.heat=Math.min(g.heat,this.phase==='escort'?35:39);
    }else if(this.phase==='sluice'){
      // A clean first gate buys time to line up the second. Breaking it
      // calls in armour immediately. The final leg has active interceptors.
      g.heat=Math.min(g.heat,this.passed===0?61:this.passed===1?80:98);
    }else if(this.phase==='surge'){
      g.heat=clamp(g.heat,84,101);
    }
  }
  drive(g,b){
    b.stun=Math.max(0,b.stun-dt);b.immune=Math.max(0,b.immune-dt);
    if(distance(b,lanes[b.i])<10)b.i=(b.i+1)%lanes.length;
    const goal=lanes[b.i];
    b.nav.update(goal);
    const a=wrap(bearing(b,b.nav.target(b,goal))-b.a);
    const far=distance(b,g.car)>55;
    const corner=distance(b,goal)<16||Math.abs(a)>.53;
    if(!b.stun&&Math.abs(b.speed)<1.6&&g.tow!==b)b.stuck+=dt;else b.stuck=0;
    if(b.stuck>1.13){b.reverse=.8;b.stuck=0}
    b.reverse=Math.max(0,b.reverse-dt);
    let top=far?12:this.phase==='draft'?18.5:15;
    if(b===this.guard){
      // Cohesion by throttle only. Both vehicles remain physical bodies.
      top=clamp(top+(distance(b,this.boss)-20)*.22,9,19);
    }
    const gas=b.stun?0:b.reverse?-.88:1;
    const turbo=b===this.boss&&g.t<this.turbo&&!corner&&!b.stun&&g.tow!==b;
    b.boost=turbo?1:0;
    handle(b,gas,clamp(a*2.08,-1,1),corner?9:turbo?35:top,turbo?63:22,12,2.68);
  }
  hit(g,b,force,source){
    if(g.done||!b.active||!b.alive||b.immune>0||this.state!=='hunt')return false;
    b.impact=1;b.immune=.54;
    if(b===this.guard){
      b.armor=Math.max(0,b.armor-force);
      if(b.armor){b.stun=.52;g.event('armour',b,{job:b.job,left:b.armor,source});return false}
      g.launch(b,-Math.sin(b.a),Math.cos(b.a),true);
      this.phase='draft';this.target=this.boss;
      g.heat=Math.max(23,g.heat);g.lastAct=g.t;
      this.nextMine=g.t+.25;
      reward(g,8);tell(g,'干扰解除 · 跟进装甲车尾的蓝区');
      this.recalc(g);return true;
    }
    if(b!==this.boss)return false;
    if(this.phase!=='breach'||behind(b,g.car)<2.5){
      if(this.phase==='breach')tell(g,'正面打不穿，绕到金色尾门！');
      if(this.phase==='escort')tell(g,'护卫仍在干扰！先撞翻尾车');
      if(source==='boost')g.wait=Math.min(g.wait,.82);
      return false;
    }
    b.armor=0;
    g.launch(b,Math.cos(b.a),Math.sin(b.a),true);
    this.loot=prize;this.firstAt=g.t;g.hauls++;
    g.event('blast',b);g.event('payday',b,{value:prize,job:b.job});
    this.phase='sluice';this.state='escape';this.mines=[];
    reward(g,10);this.emp=this.maxEmp;
    g.heat=43;g.lastAct=g.t;g.heli.timer=4.6;
    // Cross the island under pressure. Rotate the first lock away from
    // the theft site, then visit three distinct corners before extraction.
    const sx=g.car.x<0?1:-1,sz=g.car.z<0?1:-1;
    const first=sz>0?[[sx,1],[-sx,-1],[sx,-1]]:[[sx,-1],[-sx,1],[-sx,-1]];
    this.gates=first.map(([x,z],id)=>({
      x:x*132,z:z*91,id,side:(id%2?1:-1)*sx,at:Infinity,
    }));
    this.nextGate(g);
    return true;
  }
  nextGate(g){
    const gate=this.gates[this.passed];
    if(gate){
      this.target={x:gate.x+gate.side*5.5,z:gate.z,width:10};
    }else if(this.crossed<2){
      if(!this.waves.length){
        const side=Math.sign(this.gates[2].x);
        this.waves=[{x:side*81,z:116},{x:side*27,z:100}];
        for(const w of this.waves)Object.assign(w,{at:Infinity,clearUntil:-1,kick:-1});
      }
      this.phase='surge';this.target=this.waves[this.crossed];
      tell(g,this.crossed?'下一道在另一边，马上变道！':'南堤泄洪！看准黄色空档');
    }else{
      this.phase='lift';this.target=lift;
      g.heat=108;g.lastAct=g.t;
      tell(g,'三闸全开！进绿圈吊走');
    }
    this.recalc(g);
  }
  blockade(g,c){
    if(c!==g.car||g.done)return;
    if(this.phase==='surge'){
      const p=this.target;
      if(Math.abs(c.x-p.x)>2.2||c.z<92||c.z>125)return;
      const gap=p.z-c.z;
      if(Math.abs(gap)<=4.7||p.clearUntil>g.t||c.y>2.6){
        p.at=g.t;this.crossed++;
        if(p.clearUntil<g.t)g.addMoney(c,1800,0,'破浪');
        this.nextGate(g);
      }else if(g.t>p.kick){
        // The jet washes the car toward the gap, without steering for it.
        p.kick=g.t+.72;
        g.damage(13,'wave');g.rush=0;
        c.vx=-Math.sign(c.vx)*6;c.vz=clamp(gap*1.3,-14,14);
        g.event('blast',c,{radius:3,enemy:true});
      }
      return;
    }
    if(this.phase!=='sluice')return;
    const p=this.gates[this.passed];
    if(Math.abs(c.z-p.z)>2.25||Math.abs(c.x-p.x)>11.6)return;
    const clean=p.side*(c.x-p.x)>.52||c.y>1.7;
    const forced=g.rush>0||g.t-this.empAt<.42||g.supplies.shield>0;
    if(!clean&&!forced){
      g.damage(12,'barrier');c.vx*=.58;c.vz*=.58;
      if(g.done)return;
    }
    p.at=g.t;p.dir=Math.sign(c.vz)||1;p.crushed=!clean;
    this.passed++;
    if(clean){
      this.clean++;reward(g,5);
      g.addMoney(p,2300,0,'无损过闸');
    }else if(forced){
      g.event('barricade',p);
    }
    if(this.passed===1){
      g.heat=Math.max(g.heat,clean?56:67);g.tankAfter=g.t+(clean?6:1.85);
    }
    if(this.passed===2){
      if(!g.tank.active)g.tankAfter=Math.min(g.tankAfter,g.t+.7);
      g.heat=Math.max(g.heat,clean?72:86);
    }
    if(this.passed<3)tell(g,(clean?'亮道快修':forced?'撞开闸板':'闸板减速')+' · 过闸 '+this.passed+'/3');
    this.nextGate(g);
  }
  surge(g){
    const prior=this.emp;
    super.surge(g);
    if(prior===this.emp)return;
    if(this.phase==='surge'&&Math.abs(g.car.x-this.target.x)<16&&g.car.z>88){
      this.target.clearUntil=g.t+3.4;tell(g,'水墙散了！立即穿过');
    }
    this.mines=this.mines.filter(p=>distance(g.car,p)>16);
    if(distance(this.boss,g.car)<16)this.nextMine=g.t+4;
  }
  minefield(g){
    const b=this.boss,c=g.car;
    if(g.t>=this.nextMine&&!b.stun&&distance(b,c)<44&&clear(c,b,.18)){
      // The launcher tosses a limpet into the wake. It drifts forward,
      // so driving at the truck's speed won't leave every charge behind.
      const p=spot(b,-8);
      if(free(p.x,p.z,1)&&clear(p,b,.3)){
        this.mines.push({...p,at:g.t,fire:g.t+.96,vx:b.vx*.92,vz:b.vz*.92});
        this.nextMine=g.t+2.28;
      }
    }
    this.mines=this.mines.filter(p=>{
      const x=p.x+p.vx*dt,z=p.z+p.vz*dt;
      if(free(x,z,.67)){p.x=x;p.z=z}
      else p.vx=p.vz=0;
      const near=distance(p,c)<=mineRadius&&c.y<1.45&&clear(p,c,.05);
      if(near&&(g.rush||g.supplies.shield||g.t-this.empAt<.41)){
        g.event('blast',p,{radius:mineRadius});
        g.wait=0;g.addMoney(p,980,0,'破雷');return false;
      }
      if(g.t<p.fire)return true;
      g.event('blast',p,{radius:mineRadius,enemy:true});
      if(near){
        g.damage(12,'mine');c.vx*=.52;c.vz*=.52;
        tell(g,'水雷减速！下次冲撞破雷');
      }
      return false;
    });
  }
  tick(g){
    if(g.done)return;
    this.service(g);
    const c=g.car,b=this.boss;
    if(this.phase==='draft'||this.phase==='breach'){
      this.minefield(g);
      if(g.done)return;
      this.inside=inTail(b,c);
      if(this.phase==='draft'&&this.inside){
        this.progress=Math.min(tail.seconds,this.progress+dt);
        if(!this.breakaway&&this.progress>=2){
          this.breakaway=true;
          if(!b.stun&&g.tow!==b){
            this.turbo=g.t+5.2;this.nextMine=g.t+1.2;
            tell(g,'车尾反冲！用拖钩或脉冲压制');
            g.event('vanBurst',b,{job:b.job,duration:5.2});
            // Its tail jets push back anyone still on the bumper.
            // Hanging back in the last 12 m of the wake evades them.
            if(!g.supplies.shield&&behind(b,c)<18){
              g.event('blast',spot(b,-7),{radius:9,enemy:true});
              g.power.stop(g);
              g.rush=g.queued=0;
              c.vx=-Math.cos(b.a)*12;c.vz=-Math.sin(b.a)*12;
              c.vy=4.1;
            }
          }else tell(g,'压住了！继续跟车');
        }
        if(this.progress>=tail.seconds-1e-8){
          this.progress=tail.seconds;this.phase='breach';
          g.wait=b.immune=0;tell(g,'破解成功！冲撞金色尾门');this.recalc(g);
        }
      }
    }
    if(this.boat&&distance(c,lift)<7.6&&c.y<2.4){
      this.boardedAt=g.t;this.state='sail';g.clinched=true;
      this.start={x:c.x,z:c.z,a:c.a,y:c.y};
      g.tow=g.flick=null;g.rush=g.punch=g.queued=g.shock=0;
      g.slip=false;g.heli.mark=null;g.tank.activeShot=null;
      c.slide=c.w=c.steer=0;g.event('board');return;
    }
    this.left=Math.max(0,limit-g.t);
    if(!this.left){this.state='lost';g.finish('missed');return}
    if(this.left<=this.lastAlert-1){this.lastAlert--;g.event('tick',c,{left:this.lastAlert})}
  }
  depart(g){
    this.sail+=dt;
    const c=g.car,start=this.start,u=ease(this.sail/.87),rise=ease((this.sail-.56)/1.84);
    c.x=mix(start.x,lift.x,u);c.z=mix(start.z,lift.z,u)+rise*18;
    c.y=mix(start.y,0,u)+rise*12;c.a=start.a+wrap(PI/2-start.a)*u;
    c.speed=c.vx=c.vy=c.vz=c.w=c.pitch=c.roll=c.tilt=0;
    if(g.heli.active){g.heli.x+=dt*11;g.heli.y+=dt*6}
    if(this.sail>=DEPARTURE_TIME)g.finish('escaped');
  }
  camera(g,cam,blocks,opts){
    const c=g.car,w=innerWidth,h=innerHeight,tall=w<=h;
    if(!this.frame)this.frame={eye:cam.position.clone(),rot:cam.quaternion.clone(),fov:cam.fov};
    const {eye,rot,fov}=this.frame,k=ease(this.sail/1.66);
    const rise=ease((this.sail-.6)/1.8),swing=opts.steady||opts.fixed?0:rise*7;
    cam.position.set(mix(eye.x,c.x+24+swing,k),mix(eye.y,c.y+10,k),mix(eye.z,c.z+17-swing,k));
    cam.lookAt(c.x,c.y+5.2,c.z);cam.quaternion.slerp(rot,1-k);
    cam.fov=mix(fov,tall?63:47,k);
    cam.setViewOffset(w,h,tall?0:-w*.145*k,tall?h*.18*k:0,w,h);
    cam.updateMatrixWorld();return cam;
  }
}
