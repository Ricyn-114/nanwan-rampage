"""Use the exact standalone artifact and a fresh offline browser profile."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from unlock import fresh, migrate
import argparse
root=Path(__file__).resolve().parents[1]
artifact=root.parent/'南湾大破坏-V2-末班渡轮.html'
parser=argparse.ArgumentParser()
parser.add_argument('--browser',default='chrome')
errors=[]
opts=parser.parse_args()
with sync_playwright() as pw:
    b=pw.chromium.launch(channel=opts.browser,args=['--mute-audio'])
    def open_game(phone=False):
        p=b.new_page(offline=True,has_touch=phone,is_mobile=phone,viewport={'width':390,'height':844} if phone else {'width':1280,'height':720})
        p.set_default_timeout(12000)
        p.on('pageerror',lambda err:errors.append(str(err)))
        p.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
        p.on('request',lambda req:errors.append(req.url) if req.url.startswith('http') else None)
        p.goto(artifact.as_uri(),timeout=30000)
        p.wait_for_selector('body[data-mode=home]')
        assert p.evaluate('!window.nw&&[...document.images].filter(i=>i.src).every(i=>i.naturalWidth>10)')
        return p
    pg=open_game()
    fresh(pg)
    pg.click('#settings')
    pg.click('#editAudio')
    pg.click('#listen-critical')
    pg.wait_for_function("document.querySelector('#listen-critical').innerText==='停止'")
    pg.click('#listen-critical')
    pg.keyboard.press('Escape')
    pg.keyboard.press('Escape')
    pg.click('#driver')
    photo=pg.locator('#hero-1').bounding_box()
    x=photo['x']+photo['width']/2
    y=photo['y']+photo['height']/2
    pg.mouse.move(x,y)
    pg.mouse.down()
    pg.mouse.move(x-170,y,steps=6)
    pg.mouse.up()
    assert pg.locator('#hero-1').get_attribute('aria-pressed')=='true'
    pg.click('#hero-2')
    pg.click('#tryPick')
    pg.wait_for_selector('body.trial')
    pg.click('#returnShop')
    pg.click('#cancelPick')
    # The standalone app must read a five-chapter save, offer the new
    # chapter in the workshop, and still let the player revisit stage 3.
    migrate(pg, chapter=1, cleared=31, wins=5, guideSeen=False)
    pg.click('#shop')
    pg.click('#depart')
    assert pg.get_attribute('#chapter-6','aria-pressed')=='true'
    assert pg.locator('#yesPick').is_enabled()
    pg.click('#cancelPick')
    pg.click('#homeBtn')
    pg.click('#ticket')
    pg.click('#chapter-2')
    pg.wait_for_selector('#landscapes.live')
    pg.click('#chapter-3')
    pg.click('#wreckRun')
    pg.click('#yesPick')
    pg.wait_for_selector('#lesson')
    assert '拆城' in pg.inner_text('#lesson')
    pg.click('#skip')
    pg.keyboard.press('Space')
    pg.wait_for_selector('body[data-mode=play]')
    pg.keyboard.press('Escape')
    pg.wait_for_selector('#screen[data-section=pause]')
    pg.reload()
    pg.wait_for_selector('body[data-mode=home]')
    assert '九号跑道' in pg.inner_text('#ticket')
    assert pg.locator('#ticket.wreck').count()
    pg.click('#shop')
    pg.click('#depart')
    pg.click('#storyRun')
    pg.click('#chapter-1')
    pg.click('#beforePick')
    assert pg.get_attribute('#chapter-6','aria-pressed')=='true'
    pg.click('#yesPick')
    pg.wait_for_selector('body[data-mode=play]')
    pg.reload()
    pg.wait_for_selector('body[data-mode=home]')
    assert '霓虹金街' in pg.inner_text('#ticket') and not pg.locator('#ticket.wreck').count()
    pg.close()
    phone=open_game(True)
    phone.wait_for_selector('#rotateGate')
    assert phone.evaluate("document.querySelector('#game').inert")
    phone.set_viewport_size({'width':844,'height':390})
    phone.wait_for_selector('#rotateGate',state='hidden')
    fresh(phone,True)
    migrate(phone, wins=1, runs=2, best=9910, guideSeen=False)
    phone.tap('#ticket')
    sheet=phone.locator('#chapter-2').bounding_box()
    touch=phone.context.new_cdp_session(phone)
    for i in range(6):
        touch.send('Input.dispatchTouchEvent',{'type':'touchMove' if i else 'touchStart',
                    'touchPoints':[{'x':sheet['x']+sheet['width']*.5-i*26,'y':sheet['y']+20}]})
    touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    assert phone.locator('#chapter-2').get_attribute('aria-pressed')=='true'
    phone.tap('#yesPick')
    phone.wait_for_selector('#lesson')
    assert phone.locator('#back').count()==0
    assert phone.locator('#lesson h2').evaluate("el=>getComputedStyle(el).color") == 'rgb(27, 41, 37)'
    assert '金封' in phone.inner_text('#lesson'),(phone.inner_text('#lesson'),phone.get_attribute('#chapter-2','aria-pressed'),phone.evaluate("localStorage.getItem('nanwan.ferry.v2')"))
    phone.tap('#skip')
    phone.wait_for_selector("body:not(.opening)")
    phone.tap('#burst')
    phone.set_viewport_size({'width':390,'height':844})
    phone.wait_for_selector('#rotateGate')
    phone.set_viewport_size({'width':844,'height':390})
    phone.wait_for_selector('#rotateGate',state='hidden')
    phone.wait_for_selector('#screen[data-section=pause]')
    phone.tap('text=继续开')
    phone.wait_for_selector('body[data-mode=play]')
    phone.tap('#pause')
    phone.wait_for_selector('#screen[data-section=pause]')
    phone.close()
    b.close()
assert not errors,errors
print('PASS '+opts.browser+' offline release, locks, six maps, audio preview, free test, swipes, touch controls, guides and save migration')
