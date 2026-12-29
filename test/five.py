"""Quick render checks using an isolated offline save. Driving tests run separately."""
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).parent.resolve()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 pg=b.new_page(viewport={'width':1040,'height':600},offline=True)
 errors=[]
 pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.goto((base/'instrumented.html').as_uri())
 pg.wait_for_function('!!window.nw')
 js=pg.evaluate
 def shot(name):
    js("nw.draw(.04);for(const a of document.getAnimations())if(a.effect.getTiming().iterations<100)a.finish()")
    pg.screenshot(path=base/('five-'+str(name)+'.jpg'),quality=86)
 # A pre-sixth-chapter profile that finished the five original jobs.
 js("localStorage.setItem('nanwan.ferry.v2',JSON.stringify({muted:true,guideSeen:true,seed:43856,cleared:31,wins:5,bank:17100}))")
 pg.reload()
 pg.wait_for_function('window.nw?.state.mode==="home"')
 js("nw.freeze();nw.draw(0)")
 assert js("nw.profile.cleared===31 && !nw.profile.best6 && nw.profile.bank===17100")
 for stage in range(1,7):
    js("st=>{ticket.click();document.getElementById('chapter-'+st).click();nw.draw(.54);nw.draw(.2);yesPick.click();nw.advance(.74)}",stage)
    assert js("nw.g.t===0&&nw.g.stage")==stage
    shot(str(stage)+'-intro')
    js('nw.advance(2.86);nw.advance(.15,()=>({gas:1}))')
    shot(stage)
    assert js("!nw.g.flyIn&&nw.g.t>0")
    if stage>=4:
       js("pause.click()");shot('stop'+str(stage))
    js("nw.home()")
    if stage>=4:
       js("ticket.click();wreckRun.click();yesPick.click();nw.advance(.1,()=>({gas:1}))")
       assert js("nw.g.demolition && nw.g.stage") == stage
       shot('wreck'+str(stage))
       js("nw.home();ticket.click();storyRun.click();yesPick.click();nw.home()")
 js("nw.startShop();fine.click();document.getElementById('part-shockwave').click();buyPart.click();document.querySelector('#paints button:nth-child(9)').click()")
 assert js('nw.profile.shockwave===1&&nw.profile.bank===900&&nw.profile.paint===8')
 shot('garage')
 pg.set_viewport_size({'width':360,'height':760})
 js("nw.state.touch=true;document.body.classList.add('touch')")
 shot('phone')
 js("nw.home();ticket.click();document.getElementById('chapter-1').click();huntRun.click();nw.draw(.45)")
 shot('hunt')
 js("yesPick.click();nw.advance(.1,()=>({gas:1}))")
 assert js("nw.g.manhunt&&nw.g.stars>=4")
 assert js("JSON.parse(localStorage.getItem('nanwan.ferry.v2')).paint===8")
 assert not errors,errors
 print('PASS 6 intros, 3 late demolition maps, pause, workshop, livery, manhunt, local save')
 b.close()
