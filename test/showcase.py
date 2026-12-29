"""Render the six demolition clips, verify no profile mutations and inspect unlock livery."""
from pathlib import Path
from playwright.sync_api import sync_playwright

base = Path(__file__).parent.resolve()
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome', args=['--mute-audio'])
    page = browser.new_page(viewport={'width':1152, 'height':648}, offline=True)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto((base/'instrumented.html').as_uri())
    page.wait_for_function("window.nw?.state.mode==='home'")
    js = page.evaluate

    def snap(name):
        js('for(const a of document.getAnimations())if(a.effect.getTiming().iterations<100)a.finish()')
        page.screenshot(path=base/('show-'+str(name)+'.jpg'),quality=91)

    js("""nw.freeze();nw.profile.muted=true;nw.home();
    window.original=JSON.stringify(nw.profile);window.save0=localStorage.getItem('nanwan.ferry.v2');
    ticket.click();wreckRun.click()""")
    for n in range(1,7):
        res=js("""i=>{
          document.getElementById('chapter-'+i).click();
          nw.draw(.49);nw.draw(.62);nw.draw(.54);
          const p=nw.mapShot.photo;
          for(let j=0;j<8;j++)nw.draw(.17);
          return [p.stage,p.demolition,p.mission.count,p.t,nw.g.t,nw.g.stage,yesPick.disabled]
        }""",n)
        print(n,res,flush=True)
        assert res[:2]==[n,True] and res[2]>=2 and res[4:]==[0,1,n>1],res
        snap(n)
        js("storyRun.click();nw.draw(.51);nw.draw(.13)")
        assert js("!nw.mapShot.photo.demolition && nw.scene.blocks.every(b=>b.obj.visible)")
        js("wreckRun.click()")
    page.set_viewport_size({'width':390,'height':844})
    page.evaluate("new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))")
    js("document.getElementById('chapter-1').click();nw.draw(.58);nw.draw(1.36)")
    snap('tall')
    js("""storyRun.click();nw.profile.steady=true;wreckRun.click();nw.draw(.016);
          window.frozenTime=nw.mapShot.photo.t;nw.draw(.69);nw.draw(.25)""")
    assert js("frozenTime>.6 && nw.mapShot.photo.t===frozenTime && nw.mapShot.photo.mission.count>=2")
    snap('still')
    js('nw.profile.steady=false;cancelPick.click();nw.draw(.03)')
    assert js("JSON.stringify(nw.profile)===original && save0===localStorage.getItem('nanwan.ferry.v2')")
    js("nw.startShop();document.querySelector('#paints button:last-child').click();nw.draw(.07)")
    assert js("nw.shop.sample===9&&nw.profile.paint===0")
    snap('locked')
    js("Object.assign(nw.profile,{fleet:7,cleared:63});document.body.classList.add('touch')")
    for i in range(3):
        if i==1:
            js("document.body.classList.remove('touch')")
            page.set_viewport_size({'width':1152,'height':648})
        js("""i=>{nw.profile.hero=i;nw.startShop();document.querySelector('#paints button:last-child').click();nw.draw(.2);nw.draw(.2)}""",i)
        assert js("nw.profile.paint===9&&nw.profile['paint'+nw.profile.hero]===9")
        snap('paint'+str(i))
    page.reload()
    page.wait_for_function("window.nw?.state.mode==='home'")
    assert js("nw.profile.hero===2 && nw.profile.paint===9 && [0,1,2].every(i=>nw.profile['paint'+i]===9)")
    browser.close()
    assert not errors, errors
    print('PASS six independent demolition previews, mode changes, locked skin, all three cars and save')
