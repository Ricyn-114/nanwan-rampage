"""Camera-level telegraph and Q counter, keyboard and landscape touch."""
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).parent.resolve()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 for touch in [False, True]:
    w,h=(844,390) if touch else (1160,682)
    pg=b.new_page(viewport={'width':w,'height':h},has_touch=touch,offline=True)
    errors=[]
    pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.goto((base/'instrumented.html').as_uri())
    pg.wait_for_function('!!window.nw')
    js=pg.evaluate
    def shot(name):
       js("nw.draw(.025);for(const a of document.getAnimations())if(a.effect.getTiming().iterations<100)a.finish()")
       pg.screenshot(path=base/('claw-'+str(w)+'-'+str(name)+'.jpg'),quality=88)
    js("""()=>{
      nw.freeze();Object.assign(nw.profile,{muted:true,guideSeen:true,seed:43856,special:2,chassis:3});
      nw.home();nw.play();nw.advance(.15,()=>({gas:1}));
      const g=nw.g,c=g.car,s=nw.scene.rig;
      g.tick=630;g.t=7;g.spawnAfter=g.tankAfter=999;g.heat=72;g.stars=4;
      for(const b of g.cars)if(b!==c)b.active=false;
      Object.assign(c,{x:-55,y:0,z:-27,a:0,vx:6,vy:0,vz:0,w:0});
      Object.assign(s,{open:1,bearing:0,viewAngle:0});
      Object.assign(g.heli,{active:true,x:-42,z:-25,y:7,a:Math.PI,timer:0,clawNext:true});
      nw.draw(.03);
      window.tickClaw=n=>{for(let i=0;i<n;i++){nw.step({gas:.46});if(i%9===0)nw.draw(.04)}};
      tickClaw(36);
    }""")
    shot('dive')
    js('tickClaw(56)')
    shot('yellow')
    assert js('winch.textContent.includes("反拽")')
    js('tickClaw(29)');shot('tether')
    if touch: pg.tap('#winch')
    else: pg.keyboard.down('q')
    js("nw.advance(.074)")
    if not touch: pg.keyboard.up('q')
    assert js('nw.g.skyhook.phase')=='cast',js('nw.g.skyhook')
    js('tickClaw(54)');shot('pull')
    js('tickClaw(54)');shot('break')
    assert js("nw.g.skyDowns===1&&nw.scene.wrecks.sets.some(o=>o.kind==='heli')")
    js("""()=>{
      nw.home();nw.play();
      const g=nw.g,c=g.car,s=nw.scene.rig;
      g.heat=55;g.stars=3;g.t=7;g.tick=630;
      Object.assign(c,{x:-42,y:0,z:-27,a:0,vx:6,vz:0});
      Object.assign(s,{open:1,bearing:0,viewAngle:0});
      Object.assign(g.cops[0],{active:true,alive:true,x:-58,y:0,z:-24,a:0,vx:23,vz:0});
      nw.draw(.04);
      window.lights=()=>{
        const hud=document.getElementById('hud'),pixels=hud.getContext('2d').getImageData(0,0,hud.width,hud.height).data;
        let count=0;
        for(let i=0;i<pixels.length;i+=4)if(pixels[i]===86&&pixels[i+1]===188&&pixels[i+2]===255)count++;
        return count;
      }
    }""")
    shot('rear')
    active=js('lights()')
    js('nw.g.cops[0].vx=2;nw.draw(.04)')
    assert active>js('lights()'),('approaching vs receding patrol',active)
    assert not errors,errors
    pg.close()
    print('counter',w,'passed')
 b.close()
