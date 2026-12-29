"""Launch real vehicle meshes in a clear street. Check real time, cleanup and restore."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
base=Path(__file__).parent.resolve()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 pg=b.new_page(viewport={'width':1120,'height':656},offline=True)
 errors=[]
 pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.goto((base/'instrumented.html').as_uri())
 pg.wait_for_function('!!window.nw')
 js=pg.evaluate
 def shot(name):
    js("nw.draw(.04);for(const a of document.getAnimations())if(a.effect.getTiming().iterations<100)a.finish()")
    pg.screenshot(path=base/('wreck-'+str(name)+'.jpg'),quality=88)
 js("nw.freeze();Object.assign(nw.profile,{muted:true,guideSeen:true,seed:43856});nw.home()")
 shot('start')
 for kind in sys.argv[1:] or ['cop','heli','tank','car']:
    js("""kind=>{
      nw.home();nw.play();nw.advance(.13,()=>({gas:1}));
      const g=nw.g,c=g.car,s=nw.scene.rig;
      g.t=7;g.spawnAfter=g.tankAfter=999;g.heat=51;g.stars=3;
      for(const b of g.cars)if(b!==c)b.active=false;
      Object.assign(c,{x:-49,y:0,z:-27,a:0,vx:8,vy:0,vz:0,w:0});
      Object.assign(s,{open:1,bearing:0,viewAngle:0});
      nw.draw(.06);
      if(kind==='heli'){
        g.accessory='skyhook';
        Object.assign(g.heli,{active:true,x:-31,z:-22,y:7.52,a:Math.PI,mark:{phase:'live',ttl:1.5}});
        nw.step({hook:true})
      }else{
        const o=kind==='cop'?g.cops[0]:kind==='tank'?g.tank:g.civ[2];
        Object.assign(o,{x:-41,y:0,z:-27,a:2.48,active:true,alive:true,stun:10,aim:.77});
        g.launch(o,.81,.39,true);
      }
      for(let i=0;i<120&&!nw.scene.wrecks.sets.length;i++){nw.step({gas:1});if(i%8===0)nw.draw(.04)}
    }""",kind)
    row=js("""()=>nw.scene.wrecks.sets[0]?.parts.map(b=>[b.shape.name,b.shape.geo.index.count/3,...b.shape.size.toArray().map(x=>+x.toFixed(2))])""")
    print(kind,row,flush=True)
    assert row and len(row)==8 and all(k[1]>7 and min(k[2:])>0 for k in row)
    for n in [0,16,30,70,140,310]:
       js("""n=>{for(let i=0;i<n;i++)nw.step({gas:1});nw.draw(.045)}""",n)
       if n<140:shot(kind+str(n))
       assert js("""nw.scene.wrecks.sets.every(s=>s.parts.every(b=>!b.live||[...b.p.toArray(),...b.v.toArray(),...b.q.toArray()].every(Number.isFinite)))""")
    assert js("nw.scene.wrecks.sets.length===0")
    js("nw.home()")
 assert not errors,errors
 print('8 readable pieces with finite velocity, timed cleanup and a clean restart')
 b.close()
