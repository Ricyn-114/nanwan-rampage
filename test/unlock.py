"""Progression checks shared with the standalone release test. No QA API needed."""
from pathlib import Path
from playwright.sync_api import sync_playwright

KEY = 'nanwan.ferry.v2'


def migrate(page, **values):
    page.evaluate("([k,p])=>localStorage.setItem(k,JSON.stringify(p))", [KEY, values])
    page.reload(timeout=40000)
    page.wait_for_selector('body[data-mode=home]')


def blank(page, mode, phone):
    # Locate an actually uncovered part of the canvas on this viewport.
    point = page.evaluate("""() => {
      for(const fy of [.5,.38,.62,.28,.72,.18,.82])
        for(const fx of [.5,.65,.35,.75,.25,.85,.15,.95,.05]){
          const x=Math.round(innerWidth*fx),y=Math.round(innerHeight*fy);
          if(document.elementFromPoint(x,y)?.id==='world')return [x,y];
        }
    }""")
    assert point, ('no exposed canvas', mode, page.viewport_size)
    (page.touchscreen.tap if phone else page.mouse.click)(*point)
    assert page.get_attribute('body','data-mode') == mode


def fresh(page, phone=False):
    click = page.tap if phone else page.click
    blank(page,'home',phone)
    click('#ticket')
    assert page.locator('#prints .print').count()==6
    assert page.locator('#prints .sealed').count()==5
    assert page.locator('#huntRun').is_hidden()
    click('#chapter-2')
    assert page.get_attribute('#chapter-2','aria-pressed')=='true'
    assert page.locator('#yesPick').is_disabled()
    assert '末班渡轮' in page.inner_text('#suggestion')
    click('#wreckRun')
    assert page.locator('#yesPick').is_disabled()
    click('#storyRun')
    if not phone:
        page.keyboard.press('ArrowLeft')
        page.keyboard.press('ArrowLeft')
        assert page.get_attribute('#chapter-6','aria-pressed')=='true'
        assert page.locator('#yesPick').is_disabled()
        # Enter on a focused button is native. Blur to exercise the selector
        # keyboard handler and its explicit lock check as well.
        page.evaluate('document.activeElement.blur()')
        page.keyboard.press('Enter')
        page.keyboard.press('Space')
        assert page.get_attribute('body','data-mode')=='picker'
    click('#cancelPick')
    assert '末班渡轮' in page.inner_text('#ticket')
    click('#shop')
    blank(page,'shop',phone)
    click('#depart')
    assert page.get_attribute('body','data-mode')=='picker'
    assert page.get_attribute('#chapter-1','aria-pressed')=='true'
    assert page.locator('#yesPick').is_enabled()
    click('#cancelPick')
    assert page.get_attribute('body','data-mode')=='shop'
    click('#homeBtn')
    assert page.get_attribute('body','data-mode')=='home'


def progression(page, phone=False):
    click = page.tap if phone else page.click
    fresh(page,phone)
    # A pre-chapters save has no cleared mask. A stale selection must not
    # jump to chapter six, even if a later chapter was selected previously.
    migrate(page, chapter=6, wins=1, runs=4, best=9910, bank=15200, guideSeen=True)
    assert '封港列车' in page.inner_text('#ticket')
    click('#shop')
    for part in ['engine','ram','armor','tires']:
        if part=='tires':
            click('#fine')
        click('#part-'+part)
        click('#buyPart')
    saved=page.evaluate("key=>JSON.parse(localStorage.getItem(key))",KEY)
    assert saved['bank']==0 and saved['cleared']==1 and saved['best1']==9910
    assert all(saved[x]==1 for x in ['engine','ram','armor','tires'])
    click('#depart')
    assert page.get_attribute('#chapter-2','aria-pressed')=='true'
    assert page.locator('#prints .sealed').count()==4
    click('#yesPick')
    page.wait_for_selector('body[data-mode=play]')
    # An isolated late completion in an old save cannot bypass a gap.
    migrate(page, chapter=6, cleared=5, smashed2=9, manhunt=True)
    click('#ticket')
    assert page.locator('#chapter-3.sealed').count()==1
    assert page.locator('#huntRun').is_hidden()
    click('#wreckRun')
    assert page.locator('#chapter-3.sealed').count()==0
    click('#storyRun')
    assert page.locator('#chapter-3.sealed').count()==1
    # A complete five-map save recommends the newly added sixth chapter,
    # irrespective of the last map the driver happened to replay.
    migrate(page, chapter=1, cleared=31, wins=5, guideSeen=True)
    click('#shop')
    click('#depart')
    assert page.get_attribute('#chapter-6','aria-pressed')=='true'
    assert page.locator('#prints .sealed').count()==0
    assert page.locator('#huntRun').is_visible()
    click('#yesPick')
    page.wait_for_selector('body[data-mode=play]')
    page.reload(timeout=40000)
    page.wait_for_selector('body[data-mode=home]')
    assert '霓虹金街' in page.inner_text('#ticket')
    raw=page.evaluate("localStorage.getItem('nanwan.ferry.v2')")
    click('#settings')
    click('#switchSave')
    assert page.locator('#save-1').is_disabled()
    assert '5/6' in page.inner_text('#save-1')
    page.screenshot(path=Path(__file__).with_name('save-tall.jpg' if phone else 'save-wide.jpg'))
    click('#save-2')
    assert '末班渡轮' in page.inner_text('#ticket')
    click('#ticket')
    assert page.locator('#prints .sealed').count()==5
    click('#yesPick')
    page.wait_for_selector('body[data-mode=guide]')
    page.reload(timeout=40000)
    page.wait_for_selector('body[data-mode=home]')
    assert '02' in page.inner_text('#record')
    click('#settings')
    click('#switchSave')
    click('#save-1')
    assert '霓虹金街' in page.inner_text('#ticket')
    assert page.evaluate("localStorage.getItem('nanwan.ferry.v2')")==raw


if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',args=['--mute-audio'])
        errors=[]
        for phone in [False,True]:
            page=browser.new_page(offline=True,has_touch=phone,is_mobile=phone,
                viewport={'width':780,'height':360} if phone else {'width':1280,'height':720})
            page.set_default_timeout(20000)
            page.on('pageerror',lambda err:errors.append(str(err)))
            page.on('request',lambda req:errors.append(req.url) if req.url.startswith('http') else None)
            page.goto(Path(__file__).with_name('instrumented.html').resolve().as_uri(),timeout=40000)
            page.wait_for_selector('body[data-mode=home]')
            progression(page, phone)
            print('PASS', 'phone' if phone else 'desktop', 'locks, blank canvas, shop, migration and stage six',flush=True)
            page.close()
        browser.close()
        assert not errors,errors
