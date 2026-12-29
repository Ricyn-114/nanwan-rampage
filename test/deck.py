"""Fast captures of the selector, play controls and workshop with no external requests."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
base=Path(__file__).resolve().parent
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 pg=b.new_page(offline=True)
 errors=[]
 pg.on('pageerror',lambda err:(print('Browser',err,flush=True),errors.append(err)))
 pg.on('console',lambda e:print(e.text[:180],flush=True) if e.type=='error' else None)
 pg.goto((base/'instrumented.html').as_uri())
 pg.wait_for_function('!!window.nw',timeout=19000)
 js=pg.evaluate
 js("nw.freeze();Object.assign(nw.profile,{muted:true,guideSeen:true,bank:37000,seed:43856})")
 for format in (sys.argv[1:] or ['1280x720','390x844']):
    w,h=map(int,format.split('x'))
    pg.set_viewport_size({'width':w,'height':h})
    def shot(name):
        js("""()=>{nw.draw(.04);for(const a of document.getAnimations())if(a.effect.getTiming().iterations<100)a.finish()}""")
        pg.screenshot(path=base/('deck-'+str(w)+'-'+name+'.jpg'),quality=88)
    js("nw.state.touch=innerWidth<880;document.body.classList.toggle('touch',nw.state.touch);Object.assign(nw.profile,{chapter:1,hero:0,paint:0});nw.home()")
    shot('home')
    js("ticket.click();document.getElementById('chapter-2').click()")
    shot('map')
    js('nw.draw(.48);nw.draw(1.76)')
    shot('map-live')
    js("cancelPick.click();driver.click();document.getElementById('hero-1').click()")
    shot('ride')
    js("cancelPick.click();nw.startShop()")
    shot('shop')
    js("boosters.click();document.getElementById('part-coil').click();nw.shop.angle=1.85;")
    shot('parts')
    js("previewPart.click()")
    shot('trial')
    js("returnShop.click();homeBtn.click()")
    print(w,'done',flush=True)
 assert not errors,errors
 b.close()
