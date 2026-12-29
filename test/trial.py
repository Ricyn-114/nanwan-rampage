"""Real shop controls. Four one-button car trials must never buy a part or skip the tutorial."""
from playwright.sync_api import sync_playwright
from pathlib import Path
base=Path(__file__).resolve().parent
errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 for width,height in [(1280,720),(844,390),(667,375),(568,320)]:
   mobile=width!=1280
   pg=b.new_page(viewport={'width':width,'height':height},offline=True,has_touch=mobile,is_mobile=mobile)
   pg.set_default_timeout(9000)
   pg.on('pageerror',lambda e:errors.append(str(e)))
   pg.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
   pg.goto((base/'instrumented.html').as_uri())
   pg.wait_for_function("!!window.nw")
   def run(expr,a=None):
      result=pg.evaluate(expr,a)
      if errors:raise RuntimeError(errors)
      return result
   def shot(name):
      run('nw.draw(.01)')
      pg.screenshot(path=base/('drive-'+str(width)+'-'+name+'.jpg'),quality=91)
   def press(selector):
      (pg.tap if mobile else pg.click)(selector)
   run("nw.freeze()")
   press('#shop');press('#rigs');shot('shop')
   assert run("document.querySelectorAll('#buylist .item').length===4")
   assert run("Array.from(document.querySelectorAll('.item span')).every(el=>el.scrollWidth<=el.clientWidth+1)")
   before=run('JSON.stringify(nw.profile)')
   for key,keyboard,tap,goal,frame in [('skyhook','q','winch',2,23),('sweep','r','flip',3,11),('piston','e','pulse',5,33),('train','Space','burst',4,28)]:
     press('#part-'+key);press('#previewPart')
     assert run("nw.state.mode==='play'&&!!nw.g.trial&&nw.state.waitDrive")
     run('nw.advance(3)')
     assert run('nw.g.t')<.02
     if width==1280 or width==844: shot(key+'-wait')
     if mobile:press('#'+tap)
     else:pg.keyboard.press(keyboard)
     run("n=>{for(let i=0;i<n;i++){nw.advance(1/30);nw.draw(1/30)}}",frame)
     if width==1280 or width==844:shot(key)
     run("for(let i=0;i<62;i++)nw.advance(1/30)")
     state=run("[nw.g.copsHit,nw.g.skyDowns,nw.g.t,nw.g.hp]")
     assert state[0]>=goal and (key!='skyhook' or state[1]),(width,key,state)
     if key=='piston':run("for(let i=0;i<460&&nw.state.mode==='play';i++)nw.advance(1/30)")
     else:press('#returnShop')
     assert run("nw.state.mode==='shop'&&nw.shop.shelf===2")
     assert run('JSON.stringify(nw.profile)')==before
     print('PASS',width,key,state,flush=True)
   press('#depart')
   assert run("nw.state.mode==='guide'")
   press('#skip')
   assert run("nw.state.mode==='play'&&nw.profile.guideSeen&&nw.g.accessory==='skyhook'&&!nw.g.trial")
   pg.close()
 print('errors',errors)
 b.close()
