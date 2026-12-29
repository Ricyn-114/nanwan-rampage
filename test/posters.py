"""Photograph the playable maps and actual vehicle models in the offline build."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from base64 import b64decode
import sys
base=Path(__file__).resolve().parent
dest=base.parent/'guide'
dest.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 pg=b.new_page(viewport={'width':1280,'height':768},offline=True)
 pg.on('pageerror',lambda err:print('Browser',err,flush=True))
 pg.on('console',lambda msg:print(msg.text[:200],flush=True) if msg.type=='error' else None)
 pg.goto((base/'instrumented.html').as_uri())
 pg.wait_for_function('!!window.nw',timeout=20000)
 pg.evaluate('nw.freeze();nw.profile.muted=true')
 for key in (sys.argv[1:] or ['map-1','map-2','map-3','map-4','map-5','map-6','ride-0','ride-1','ride-2']):
    if key.startswith('ride'):pg.set_viewport_size({'width':690,'height':414})
    data=pg.evaluate("""key=>{
      const w=nw,index=+key.split('-')[1],hero=key.startsWith('ride');
      Object.assign(w.profile,{chapter:hero?1:index,seed:43856,hero:hero?index:0,paint:hero?[0,1,4][index]:0});
      w.home();
      const s=w.scene,g=w.g,c=g.car,m=g.mission;
      if(hero){
        w.startShop();w.shop.angle=.11;
        const a=w.shop.camera;
        w.draw(0);
        a.clearViewOffset();a.aspect=innerWidth/innerHeight;a.fov=24.25;
        a.position.set(7.32,4.32,7.4);a.lookAt(0,1.13,0);
        a.updateProjectionMatrix();a.updateMatrixWorld();
        w.renderer.render(w.shop.scene,a);
      }else{
        const shot=w.postcard(w.profile,index);
        s.reset(shot);
        s.render(shot,w.profile,.034,w.fx);
      }
      const canvas=document.getElementById('world');
      return [canvas.toDataURL('image/webp',.89),canvas.toDataURL('image/jpeg',.9)]
    }""",key)
    (dest/(key+'.webp')).write_bytes(b64decode(data[0].split(',')[1]))
    (base/(key+'.jpg')).write_bytes(b64decode(data[1].split(',')[1]))
    print(key,(dest/(key+'.webp')).stat().st_size,flush=True)
 b.close()
