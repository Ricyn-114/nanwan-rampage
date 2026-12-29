from playwright.sync_api import sync_playwright
from pathlib import Path
base=Path(__file__).resolve().parent
with sync_playwright() as p:
 b=p.chromium.launch(channel="chrome")
 page=b.new_page(offline=True,viewport={'width':1280,'height':720})
 errors=[]
 page.on('pageerror',lambda e:(print(str(e),flush=True),errors.append(e)))
 page.on('console',lambda m:print(m.text[:350],flush=True) if m.type=='error' else None)
 page.goto((base/'instrumented.html').as_uri())
 page.wait_for_function('!!window.nw')
 js=page.evaluate
 js('nw.freeze();Object.assign(nw.profile,{muted:true,guideSeen:true,seed:43856});nw.home();nw.draw(0)')
 def snap(n):
  js('nw.draw(.04)')
  page.screenshot(path=base/('film-'+n+'.jpg'),quality=90)
 snap('home')
 js("start.click();nw.advance(.75)")
 assert js('nw.g.t===0 && !!nw.g.flyIn')
 snap('open')
 js("nw.advance(1.57)")
 snap('near')
 js("nw.advance(1.315);nw.g.supplies.grant(nw.g,'shield');nw.step({gas:1})")
 snap('shield')
 js("pause.click()")
 snap('pause')
 page.set_viewport_size({'width':360,'height':740})
 snap('narrow')
 assert not errors
 b.close()
