from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,subprocess,time
root=Path(__file__).resolve().parent
subprocess.run(['node','build.mjs','--test'],check=True)
bugs=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(channel="chrome")
 pg=b.new_page(offline=True,viewport={"width":1280,"height":720})
 pg.on("pageerror",lambda e:bugs.append(str(e)))
 pg.on("console",lambda m: print(m.text[:220],flush=True) if m.type=='error' else None)
 pg.goto((root/'instrumented.html').as_uri())
 pg.wait_for_function("!!window.nw",timeout=20000)
 pg.evaluate("nw.freeze();nw.profile.muted=true")
 def check(name):
    pg.evaluate("nw.draw(.01)")
    pg.screenshot(path=root/(name+'.jpg'),quality=93)
    if bugs:raise Exception(bugs)
 def tick(n,cmd='{gas:1}'):
    pg.evaluate("n=>{for(let k=0;k<n&&!nw.g.done;k++){let g=nw.g;nw.step("+cmd+");if(k%9===0)nw.draw(.1)}}",n)
 for v in sys.argv[1:] or ['1280,720','390,844','844,390']:
    w,h=map(int,v.split(','))
    pg.set_viewport_size({'width':w,'height':h})
    pg.evaluate("document.body.classList.toggle('touch',innerWidth<920);nw.state.touch=innerWidth<920;window.dispatchEvent(new Event('resize'));nw.profile.runs=0;nw.profile.seed=43856;nw.profile.firstJump=false;nw.home()")
    def snap(n):check(str(w)+'-'+n)
    snap('home')
    pg.evaluate('nw.play(true)')
    tick(80);pg.evaluate("nw.state.waitDrive=false");snap('start')
    tick(270);snap('landing')
    tick(234);snap('lock')
    tick(39,'{gas:1,hook:true}');snap('grab')
    tick(41,'{gas:1,hook:true,boost:k==0}');snap('money')
    tick(185);snap('choose')
    pg.keyboard.press("g");pg.evaluate("nw.advance(.22);nw.draw(.22)")
    snap('toggle')
    pg.evaluate("Object.assign(nw.g.car,{x:-55,z:-27,a:Math.PI,vx:-19,vz:0,w:0});nw.g.mission.followSecond=false;nw.g.mission.recalc(nw.g);nw.scene.rig.bearing=Math.PI;nw.scene.rig.sway=nw.scene.rig.drift=0")
    tick(49);snap('road')
    tick(116,'{gas:1,boost:k===51}');snap('dock')
    tick(93);snap('deck')
    tick(163);snap('sail')
    print(v,pg.evaluate("nw.stats"),flush=True)
    tick(230)
    pg.evaluate("nw.finish()");pg.wait_for_timeout(310);snap('end')
    pg.evaluate("nw.startShop()");snap('shop')
 b.close()
