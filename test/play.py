"""Exercise the self-contained release through real keyboard, pointer and touch events."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import argparse

base = Path(__file__).resolve().parent
parser = argparse.ArgumentParser()
parser.add_argument('--browser', default='chrome')
parser.add_argument('--html', type=Path, default=base.parents[1]/'南湾大破坏-V2-末班渡轮.html')
args = parser.parse_args()
errors, requests = [], []
mode = lambda pg, value: pg.wait_for_selector('body[data-mode="'+value+'"]', state='attached')
def start(browser, w, h, phone=False):
    pg=browser.new_page(offline=True,viewport={'width':w,'height':h},has_touch=phone,is_mobile=phone)
    pg.set_default_timeout(18000)
    pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.on('console', lambda m:errors.append(m.text) if m.type=='error' else None)
    pg.on('request', lambda req: requests.append(req.url) if req.url.startswith('http') else None)
    pg.goto(args.html.resolve().as_uri())
    mode(pg,'home')
    assert not pg.is_visible('#book')
    pg.click('#start')
    mode(pg,'guide')
    assert pg.locator('#book img:visible').evaluate('i=>i.complete&&i.naturalWidth>0')
    if phone:
        assert '左侧' in pg.inner_text('#lesson')
        pg.tap('#next')
        pg.tap('#prev')
        pg.tap('#skip')
    else:
        for expected in ['02 / 04','03 / 04','04 / 04']:
            pg.keyboard.press('ArrowRight')
            assert pg.inner_text('#pageNum')==expected
        pg.keyboard.press('Escape')
    mode(pg,'play')
    pg.reload()
    mode(pg,'home')
    assert pg.evaluate('typeof window.nw')=='undefined'
    return pg

def press(pg, selector):
    pg.locator(selector).click()
def check(pg, selector):
    pg.locator(selector).wait_for(state='visible')

def run_desktop(browser):
    pg=start(browser,1440,900)
    pg.keyboard.down('w')
    mode(pg,'play')
    pg.keyboard.press('e')
    check(pg,'#pulse.spent')
    pg.keyboard.press('g')
    pg.keyboard.press('r')
    pg.locator('#flip.cool').wait_for(state='attached')
    pg.keyboard.up('w')
    pg.keyboard.press('p')
    mode(pg,'modal')
    assert pg.inner_text('#title')=='末班渡轮'
    press(pg,"text=驾驶设置")
    press(pg,".setting:nth-child(2) button")
    press(pg,"text=返回")
    press(pg,"text=继续开")
    pg.keyboard.press("Escape")
    press(pg,"text=放弃本趟")
    assert '丢失' in pg.inner_text('#content')
    press(pg,"text=放弃并返回")
    mode(pg,'home')
    press(pg,'#shop')
    mode(pg,'shop')
    press(pg,'#rigs')
    assert pg.locator('#part-skyhook').get_attribute('aria-pressed')=='true'
    press(pg,'#part-sweep')
    assert '回旋铁臂' in pg.inner_text('#partInfo')
    press(pg,'#equipment')
    press(pg,'#part-cell')
    press(pg,'#buyPart')
    assert '还差' in pg.inner_text('#shopnote')
    press(pg,'#tuning')
    press(pg,'#part-engine')
    press(pg,'#buyPart')
    assert '还差' in pg.inner_text('#shopnote')
    press(pg,'#paints button:nth-child(6)')
    assert '试色' in pg.inner_text('#shopnote')
    press(pg,'#paints button:nth-child(3)')
    assert '孔雀绿' in pg.inner_text('#shopnote')
    pg.reload()
    mode(pg,'home')
    data=pg.evaluate('JSON.parse(localStorage.getItem("nanwan.ferry.v2"))')
    assert data['paint']==2 and data['fixed'] and data['runs']==data['bank']==0, data
    press(pg,'#start')
    mode(pg,'play')
    pg.mouse.move(769,486)
    pg.mouse.down()
    pg.mouse.down(button='right')
    pg.wait_for_timeout(425)
    pg.mouse.up(button='right')
    pg.mouse.up()
    pg.keyboard.press('c')
    pg.keyboard.press('h')
    assert not pg.is_visible('#burst')
    pg.keyboard.press('h')
    check(pg,'#burst')
    print('PASS desktop',browser.version,'offline, keyboard, mouse, abandon, garage, saved settings and paint',flush=True)
    pg.close()

def run_mobile(browser):
    pg=start(browser,844,390,True)
    pg.tap('#start')
    mode(pg,'play')
    cdp=pg.context.new_cdp_session(pg)
    def touch(kind, *points):
        cdp.send('Input.dispatchTouchEvent',{'type':'touch'+kind,'touchPoints':[
            dict(x=x,y=y,id=i+1,radiusX=3,radiusY=3,force=.9) for i,(x,y) in enumerate(points)]})
    def pos(el):
        b=pg.locator('#'+el).bounding_box()
        assert b,el
        p=b['x']+b['width']/2,b['y']+b['height']/2
        assert pg.evaluate('([x,y])=>document.elementFromPoint(x,y).closest("button")?.id',p)==el,(el,p)
        return p
    for w,h in [(844,390),(568,320),(667,375)]:
        pg.set_viewport_size(dict(width=w,height=h))
        pg.wait_for_timeout(180)
        for action in ['winch','pulse','burst','flip','pause']:
            pos(action)
        if w==844:
            touch('Start',(85,242))
            touch('Move',(108,226))
            touch('Start',(108,226),pos('pulse'))
            check(pg,'#pulse.spent')
            touch('End')
            touch('Start',(83,250))
            touch('Start',(83,250),pos('winch'))
            touch('Start',(83,250),pos('winch'),pos('burst'))
            pg.wait_for_timeout(385)
            touch('End')
            touch('Start',pos('flip'))
            check(pg,'#flip.cool')
            touch('End')
        if w==844:
            pg.tap('#pause')
            mode(pg,'modal')
            pg.tap('text=继续开')
    pg.tap('#pause')
    pg.tap('text=放弃本趟')
    pg.tap('text=放弃并返回')
    mode(pg,'home')
    pg.tap('#shop')
    pg.tap('#paints button:nth-child(2)')
    pg.tap('#depart')
    mode(pg,'play')
    print('PASS emulated touch controls, rotation, pause, restart, offline garage',flush=True)
    pg.close()

with sync_playwright() as pw:
    b=pw.chromium.launch(channel=args.browser)
    try:
        run_desktop(b)
        run_mobile(b)
    finally:
        b.close()
        print('browser errors:',errors,'remote requests:',requests)
assert not errors and not requests
