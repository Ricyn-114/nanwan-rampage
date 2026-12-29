"""Offline WebGL smoke checks. Bundle to memory, never touch the release files."""
from pathlib import Path
from subprocess import check_output
from playwright.sync_api import sync_playwright
import os
import base64

root = Path(__file__).resolve().parents[1]
script = check_output(['node', '-e', """
const esbuild=require('esbuild');
const contents=`
import './src/main.mjs';
import {pilot} from './test/drive.mjs';
import {recordDispatchView} from './src/dispatch.mjs';
window.driver=pilot;
window.pose=()=>{
  const {scene:s,g,profile}=nw,cam=s.rig.pose(g,1/30,profile,s.blocks);
  s.frustum.setFromProjectionMatrix(s.viewProj.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  recordDispatchView(g,s.frustum,cam,s.scene.fog?.far);
};
`;
process.stdout.write(esbuild.buildSync({stdin:{contents,resolveDir:process.cwd()},bundle:true,
 write:false,format:'iife',target:'es2021',define:{'__QA__':'true'}}).outputFiles[0].text);
"""], cwd=root).decode()
html = (root/'index.html').read_text(encoding='utf-8').split('<script type="module"')[0]+'</body></html>'

def offline(request):
    name = request.request.url.rsplit('/', 1)[-1]
    if name == 'index.html':
        request.fulfill(body=html, content_type='text/html; charset=utf-8')
    elif name in ('style.css', 'menus.css'):
        request.fulfill(path=root/name)
    else:
        request.abort()

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome', args=['--mute-audio'])
    page = browser.new_page(offline=True, viewport={'width':960,'height':540})
    page.route('**/*', offline)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto('https://offline.invalid/index.html')
    page.add_script_tag(content=script)
    page.wait_for_function('window.nw?.state.mode==="home"', timeout=25000)
    js = page.evaluate
    js("""nw.freeze();nw.profile.muted=true;nw.profile.guideSeen=true;
       window.startRun=(chapter,fixed,demolition=false)=>{
         Object.assign(nw.profile,{chapter,demolition,fixed,low:true});
         nw.home();nw.play();window.g=nw.g;window.s=nw.scene;
         s.rig.open=1;s.rig.bearing=fixed?-Math.PI/2:g.car.a;
         nw.draw(.1);
       };true""")

    def snap():
        if os.getenv('DISPATCH_FRAMES')=='1':
            print('image',base64.b64encode(page.screenshot(type='jpeg',quality=80)).decode(),flush=True)

    # Start every world in the real renderer and test live frustum injection.
    for stage in range(1,7):
        for demolition in (False,True):
            count=js("""([stage,demolition])=>{
              startRun(stage,demolition,demolition);
              g.heat=105;
              for(let i=0;i<3;i++)nw.step({gas:1});
              nw.draw(1/30);
              if(g.stage!==stage||g.demolition!==demolition||g.dispatchView.fogFar!==s.scene.fog.far)
                throw Error('wrong camera or stage');
              const arrivals=g.enemies.filter(b=>b.enteredAt!=null);
              if(!arrivals.length||arrivals.some(b=>s.inside(b,4)))throw Error('entry in view '+stage);
              return arrivals.length;
            }""",[stage,demolition])
            print('stage',stage,'demolition',demolition,'approaching',count,flush=True)

    # In low quality, a line-of-sight car must not blink out at the old
    # 48/78 m threshold. Flip the camera while it is approaching.
    js("""startRun(1,false);Object.assign(g.car,{x:-83,z:27,a:0});
       window.b=g.cops[0];Object.assign(b,{active:true,x:0,z:27,a:Math.PI,speed:18,vx:-18});
       g.stars=3;g.heat=45;g.spawnAfter=999;
       nw.draw(.1);
       if(!s.cars[1].visible)throw Error('distance culling');
       nw.profile.fixed=true;nw.draw(.25);nw.profile.fixed=false;nw.draw(.65);
       if(!s.cars[1].visible)throw Error('camera mode switch')""")
    # Additive lamp sprites must be extinguished by full fog while the
    # patrol stays alive, then recover their own red/blue flash intensity.
    page.set_viewport_size({'width':390,'height':760})
    js("""startRun(1,false);Object.assign(g.car,{x:-92,z:27,a:0});
       window.b=g.cops[0];Object.assign(b,{active:true,x:86,z:27,a:Math.PI});
       g.stars=3;g.heat=45;g.spawnAfter=999;g.t=2/2.65;
       nw.draw(.5);
       const car=s.cars[1],flare=car.getObjectByName('red glow');
       if(!car.visible||!flare||flare.material.opacity!==0)throw Error('light bar visible beyond fog');
       b.x=-62;nw.draw(1/60);
       if(!car.visible||flare.material.opacity<.5)throw Error('missing patrol light after fog')""")
    # Render the first genuine visible patrol after collecting van one.
    for w,h,fixed in [(960,540,False),(390,760,False),(844,390,True)]:
        page.set_viewport_size({'width':w,'height':h})
        result=js("""fixed=>{
          startRun(1,fixed);const move=driver(0);
          let entries=0,firstSeen=null;
          while(g.t<26&&!g.done){
            for(let tick=0;tick<3;tick++){
              const on=g.enemies.map(b=>b.active);
              nw.step(move(g));
              for(const [i,b] of g.enemies.entries())if(!on[i]&&b.active){
                if(s.inside(b,5))throw Error('spawned on camera');
                entries++;
              }
            }
            pose();
            if(!g.hauls)continue;
            const i=g.cops.findIndex(b=>b.alive&&b.active&&s.inside(b,1.3)&&
              Math.hypot(g.car.x-b.x,g.car.z-b.z)<24);
            if(i<0||g.t-g.mission.firstAt<.45)continue;
            nw.draw(1/60);
            const car=s.cars[i+1],body=g.cops[i];
            if(!car.visible||Math.abs(car.position.x-body.x)>.3)throw Error('invisible patrol');
            const lamps=[];
            car.traverse(child=>{if(child.isSprite&&['red glow','blue glow'].includes(child.name))lamps.push(child)});
            if(lamps.length!==2)throw Error('missing light bar');
            for(const lamp of lamps){
              const p=lamp.getWorldPosition(lamp.position.clone());
              const right=(p.z-body.z)*Math.cos(body.a)-(p.x-body.x)*Math.sin(body.a);
              if((lamp.name==='red glow'?1:-1)*right<.2)throw Error('light bar reversed');
            }
            firstSeen={x:body.x,z:body.z,t:g.t,age:body.age,lamps:lamps.length};
            break;
          }
          return {entries,firstSeen};
        }""",fixed)
        print(w,h,fixed,result,flush=True)
        assert result['firstSeen'] and result['entries'] and result['firstSeen']['age']>.5
        snap()
    assert not errors,errors
    browser.close()
