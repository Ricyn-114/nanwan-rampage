"""Photograph the in-engine scenes for each four-page controls booklet."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from base64 import b64decode
import sys,subprocess
base=Path(__file__).resolve().parent
dest=base.parent/'guide'
dest.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 pg=b.new_page(viewport={'width':960,'height':530},offline=True)
 pg.goto((base/'instrumented.html').as_uri())
 pg.wait_for_function('!!window.nw')
 pg.evaluate('nw.freeze();nw.profile.muted=true')
 for n in (sys.argv[1:] or range(1,27)):
    data=pg.evaluate("""num=>{
      const w=nw;
      w.profile.chapter=num>=23?6:num===22?2:num>=18?5:num>=14?4:num<=4||num===9||num===10?1:num<=6||num===11?2:3;
      if(num>=23)w.profile.cleared=31;
      w.profile.seed=4;w.profile.demolition=num===9||num===10;
      w.home();w.play();
      const s=w.scene,g=w.g,c=g.car,m=g.mission,cam=s.rig.cam;
      const pose=s.rig.pose;
      let eye,look,fov;
      g.t=3.13;
      for(let b of g.cars)if(b!==c)b.active=false;
      g.people.forEach(p=>p.z=120);
      const van=g.vans[0];
      if(num===1){
        Object.assign(c,{x:-51.6,z:27,a:0,speed:18.7});
        eye=[-60.2,4.08,31.59];look=[-48.7,1.12,26.4];fov=38;
        Object.assign(van,{active:true,x:-18,z:25,a:0});
        g.rush=.44;
        for(let k=0;k<6;k++)w.fx.dust(-54.6-k*.31,27+Math.cos(k*Math.PI),.84+k*.08,.37)
      }
      if(num===2){
        Object.assign(c,{x:40,z:27,a:-.058,speed:13.7});
        g.props.forEach(o=>{if(Math.abs(o.x-44)<12&&Math.abs(o.z-27)<6)o.broken=true});
        Object.assign(van,{active:true,x:48.6,z:25.6,a:-.09});
        g.tow=van;g.winch.hauling=true;g.winch.held=.45;g.winch.down=true;
        eye=[36,6.69,36.64];look=[43.43,1.37,26.43];fov=38;
      }
      if(num===3){
        Object.assign(c,{x:2,z:-27,a:0,speed:22});
        g.props.forEach(o=>{if(Math.abs(o.x-8)<14&&Math.abs(o.z+27)<10)o.broken=true});
        Object.assign(g.heli,{active:true,x:13.3,y:5.42,z:-27.4,a:2.32,mark:{x:9,z:-27,a:0,fx:1,fz:0,r:4.55,depth:1.7,phase:'live',left:0,ttl:1.33}});
        m.loot=5000;m.state='escape';g.hauls=1;
        eye=[-9.5,6.05,-18.36];look=[6.65,2.77,-26.45];fov=39;
      }
      if(num===4){
        Object.assign(c,{x:-100,z:-27,a:Math.PI,speed:22});
        m.loot=5000;m.state='escape';g.hauls=1;
        g.props.forEach(o=>{if(o.x<-79&&Math.abs(o.z+27)<11)o.broken=true});
        eye=[-87.6,8.43,-22.54];look=[-106,.97,-27];fov=40;
      }
      if(num===5){
        for(const b of g.vans)b.active=true;
        Object.assign(c,{x:74,z:-27,a:Math.PI,speed:14});
        Object.assign(m.real,{x:64,z:-29.8,a:Math.PI});
        Object.assign(m.decoy,{x:64,z:-24.2,a:Math.PI});
        eye=[81,5.95,-28];look=[62.8,1.55,-27];fov=32;
      }
      if(num===6||num===11){
        g.t=g.tick=0;
        for(const b of g.vans)b.active=true;
        g.step({gas:1});g.hitVan(m.real,3,'boost');
        const p=m.target;
        if(num===6){
          Object.assign(c,{x:p.x,z:p.z-12,a:Math.PI/2,speed:16});
          eye=[p.x+3,5.3,p.z-20.4];look=[p.x,1.67,p.z-2.3];fov=37;
        }else{
          for(const gate of m.gates)m.smash(g,gate);
          m.toggle(g);Object.assign(c,{x:32,z:-21,a:Math.PI/2,speed:16});m.crossing=null;
          eye=[28,7.65,-30];look=[34,1.75,-5];fov=35;
        }
      }
      if(num===7||num===8||num===13){
        m.relays.forEach(p=>p.broken=true);m.openRoad(g);
        Object.assign(m.boss,{active:true,x:35,z:0,a:0,armor:6});
        m.side=1;m.breaks=Array.from({length:2},()=>({...m.boss,t:-5}));
        Object.assign(c,{x:22,z:3,a:0,speed:15});
        if(num===7){
          m.nextMode='wave';m.arm(g);g.t+=.72;m.refresh(g);
          eye=[12,10,10];look=[28,1.6,1];fov=40;
        }else if(num===8){
          m.expose(g,true);m.refresh(g);Object.assign(c,{x:27,z:6,a:-.42});
          eye=[18,6.85,13.5];look=[31,1.67,1.4];fov=36;
        }else{
          m.boss.armor=0;m.topple(g);g.t+=1.92;m.refresh(g);
          const p=m.target;
          Object.assign(c,{x:p.x-8,z:p.z,a:0});
          eye=[p.x-16,7.7,p.z+6];look=[p.x-1,1.1,p.z];fov=40;
        }
      }
      if(num===9||num===10){
        g.t=g.tick=0;
        const frames=num===9?41:0;
        for(let i=0;i<frames;i++)w.step({gas:1,boost:!i});
        if(num===9){
          eye=[-58,7.8,34.7];look=[-53,1.2,14.5];fov=44;
        }else{
          for(let i=0;i<6;i++)m.damage(g,m.plots[i],3,m.plots[i].body);
          g.t=2;Object.assign(c,{x:m.exit.x,z:m.exit.z+11,a:-Math.PI/2});
          eye=[m.exit.x+2,8,m.exit.z+21];look=[m.exit.x,1.15,m.exit.z];fov=38;
        }
      }
      if(num===12){
        const p=m.target;
        const dx=Math.sign(p.x);
        Object.assign(c,{x:p.x-13*dx,z:p.z,a:dx===1?0:Math.PI,speed:14});
        eye=[p.x-21*dx,6.68,p.z+2.95];look=[p.x-1,2.29,p.z];fov=37;
      }
      if(num===22){
        m.hit(g,m.real,4,'ram');
        for(const gate of m.gates)m.smash(g,gate);
        c.vz=5;m.steal(g,m.train.find(b=>b.gold));
        Object.assign(c,{x:0,z:58,a:Math.PI/2,speed:0,vz:0});
        m.loading=1.94;
        eye=[6,7,46];look=[0,2.4,58];fov=42;
      }
      if(num===14||num===15){
        Object.assign(c,{x:0,z:num===14?73:53,a:-Math.PI/2,speed:20});
        if(num===15){m.plant(g,m.pillars[0]);g.t+=.8}
        eye=num===14?[4,6.8,81]:[8,18,75];look=[0,1,60];fov=43;
      }
      if(num===16){
        const b=m.trucks[0];m.phase='truck';
        Object.assign(c,{x:b.x-14,z:b.z,a:0,speed:18});
        eye=[b.x-22,7.6,b.z+4];look=[b.x-4,1.8,b.z];fov=38;
      }
      if(num===17){
        m.phase='escape';Object.assign(c,{x:0,z:96,a:Math.PI/2,speed:18});
        eye=[-3,7,86];look=[0,1,106];fov=37;
      }
      if(num===18||num===19){
        const b=m.boss;
        const x=num===18?-52:0;
        b.active=true;b.x=x+18;
        if(num===18){m.guard.active=true;m.guard.x=x+10}
        else{m.phase='draft';m.target=b}
        Object.assign(c,{x,z:104,a:0,speed:18});
        eye=[x-10,7,108];look=[x+12,1.5,104];fov=36;
      }
      if(num===20){
        m.phase='sluice';m.gates=[{x:132,z:91,id:0,side:1,at:Infinity}];m.nextGate(g);
        Object.assign(c,{x:136,z:104,a:-Math.PI/2,speed:18});
        eye=[134,6.7,114];look=[132,2,91];fov=41;
      }
      if(num===21){
        m.phase='lift';m.target=m.rescue;
        Object.assign(c,{x:0,z:99,a:Math.PI/2,speed:18});
        eye=[-6,6.1,87];look=[0,3.9,114];fov=40;
      }
      if(num>=23)g.supplies.items.forEach(o=>o.spent=true);
      if(num===23){
        Object.assign(c,{x:-99,z:103,a:0,speed:20});
        Object.assign(van,{active:true,alive:true,x:-88,z:105,a:0,speed:13});
        g.rush=.43;
        eye=[-110,4.7,110];look=[-90,2,103];fov=42;
      }
      if(num===24){
        m.phase='shop';m.target=m.store;
        Object.assign(c,{x:132,z:-63,a:-Math.PI/2,speed:20});
        g.rush=.4;
        eye=[128,6.7,-49];look=[132,1.95,-74];fov=42;
      }
      if(num===25){
        Object.assign(c,{x:-34,z:-54,a:Math.PI,speed:15});
        m.open(g);g.t=7.3;m.loaded=2;m.loot=36000;m.target=m.tables[2];
        m.tables[0].at=m.tables[1].at=1.5;
        Object.assign(m.cart,{x:-28.23,z:-51.13,a:Math.PI+.47});
        eye=[-15.8,11.85,-54];look=[-35.04,.68,-54];fov=49.32;
      }
      if(num===26){
        Object.assign(c,{x:138.6,z:83,a:0,speed:15});
        m.open(g);g.t=7.3;m.loaded=3;m.loot=48000;m.target=m.exit;m.phase='garage';
        m.tables.slice(0,3).forEach(p=>p.at=1.5);
        Object.assign(m.cart,{x:132.37,z:82.45,a:.12});
        eye=[122.5,6.5,88.7];look=[144,1.83,82.3];fov=47;
      }
      g.tank.active=false;m.recalc(g);
      s.rig.pose=function(){
        this.viewAngle=Math.atan2(look[2]-eye[2],look[0]-eye[0]);
        cam.clearViewOffset();cam.aspect=innerWidth/innerHeight;cam.fov=fov;cam.position.set(...eye);cam.lookAt(...look);
        cam.updateProjectionMatrix();cam.updateMatrixWorld();return cam;
      }
      w.draw(1/30);s.rig.pose=pose;
      const image=document.getElementById('world');
      return [image.toDataURL('image/webp',.86),image.toDataURL('image/jpeg',.90)]
    }""",int(n))
    (dest/f'page-{n}.webp').write_bytes(b64decode(data[0].split(',')[1]))
    (base/f'page-{n}.jpg').write_bytes(b64decode(data[1].split(',')[1]))
    print(n,(dest/f'page-{n}.webp').stat().st_size,flush=True)
 b.close()
