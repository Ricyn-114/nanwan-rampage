"""Current 2.4 preview set from the isolated game, including small reward offers."""
from pathlib import Path
from playwright.sync_api import sync_playwright

base=Path(__file__).resolve().parent
out=base.parent/'preview'/'2.4'
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',args=['--mute-audio'])
    page=browser.new_page(offline=True,viewport={'width':1366,'height':768})
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.goto((base/'instrumented.html').as_uri())
    page.wait_for_function("window.nw?.state.mode==='home'")
    js=page.evaluate
    js("""nw.freeze();Object.assign(nw.profile,{seed:43856,guideSeen:true,muted:true});nw.home()""")

    def photo(label,src=None):
        if src:js(src)
        js("""()=>{nw.draw(.03);for(const a of document.getAnimations())if(a.effect.getTiming().iterations<100)a.finish()}""")
        page.screenshot(path=out/(label+'.jpg'),quality=94)

    def width(w,h):
        page.set_viewport_size({'width':w,'height':h})
        js("""()=>{nw.state.touch=innerWidth<880;document.body.classList.toggle('touch',nw.state.touch);
                     window.dispatchEvent(new Event('resize'));nw.draw(.01)}""")
        js("new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(1))))")
    photo('首页')
    photo('选关',"""Object.assign(nw.profile,{cleared:31,medals:9,bank:28540,engine:2,ram:1,armor:1,tires:2});
          nw.home();nw.startShop();depart.click();nw.draw(.45);nw.draw(1.65)""")
    assert js("nw.mapShot.stage===6&&!yesPick.disabled")
    photo('金街开场',"yesPick.click();nw.advance(1.25)")
    photo('选座驾',"nw.home();driver.click();document.getElementById('hero-1').click();nw.draw(.55)")
    assert js("opening.hidden&&!document.body.classList.contains('opening')")
    photo('金街夜行',"""cancelPick.click();Object.assign(nw.profile,{cleared:63,fleet:7,hero:1,paint:9,paint1:9});
          nw.startShop();nw.shop.angle=.52;nw.draw(.2)""")
    photo('拆城',"""nw.home();ticket.click();wreckRun.click();
          document.getElementById('chapter-1').click();nw.draw(.67);nw.draw(1.5);nw.draw(.69)""")
    js("cancelPick.click();Object.assign(nw.profile,{hero:0,paint:0,chapter:1});nw.home()")
    for w,h in [(320,640),(390,844)]:
        width(w,h)
        for mask,label,amount in [(63,'重玩','4,800'),(0,'首枚挑战章','15,000')]:
            js("""mask=>{Object.assign(nw.profile,{cleared:63,medals:mask,chapter:1});nw.home();nw.play();
            const g=nw.g;g.hitVan(g.vans[0],2,'boost');nw.scene.rig.open=1;nw.draw(.16)}""",mask)
            assert page.locator('#target').is_visible()
            assert amount in page.inner_text('#target')
            assert js('tools.getBoundingClientRect().left>132')
            if w==320:photo('小屏'+label)
        js("""()=>{Object.assign(nw.profile,{chapter:6,cleared:63,medals:31});
            nw.home();nw.play();const g=nw.g,m=g.mission,c=g.car;
            Object.assign(c,{x:-34,z:-54,a:Math.PI,speed:14});m.open(g);
            g.t=7.3;m.loaded=2;m.loot=36000;m.target=m.tables[2];
            m.tables[0].at=m.tables[1].at=1.5;
            Object.assign(m.cart,{x:-28.23,z:-51.13,a:Math.PI+.47});m.recalc(g);
            Object.assign(nw.scene.rig,{trainBack:1,open:1,bearing:c.a,viewAngle:c.a});nw.draw(.09);
        }""")
        assert page.locator('#target').is_visible() and '40,800' in page.inner_text('#target')
        assert js('tools.getBoundingClientRect().left>132')
        photo('金街远店'+str(w))
        js('nw.home();ticket.click();nw.draw(.46);nw.draw(1.77)')
        photo('选关'+str(w))
        assert js("suggestion.getBoundingClientRect().right<innerWidth && pickTip.getBoundingClientRect().bottom<=innerHeight")
        js("cancelPick.click();settings.click();switchSave.click()")
        if w==390:photo('切换存档')
        js("document.getElementById('save-'+(innerWidth===320?2:3)).click()")
        photo('新存档'+str(w))
        assert js("nw.profile.cleared===0 && nw.profile.bank===0 && nw.profile.chapter===1 && record.textContent.includes('存档')")
    assert not errors,errors
    browser.close()
    print('PASS gallery, 320 and 390px offers, first medal, slot selection and label visibility')
