"""Touch hit area, neutral steering, drift and independent boost."""
from pathlib import Path
from playwright.sync_api import sync_playwright

base = Path(__file__).resolve().parent
with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome',args=['--mute-audio'])
    for w,h in [(568,320),(844,390)]:
        pg = b.new_page(offline=True,is_mobile=True,has_touch=True,viewport=dict(width=w,height=h))
        pg.goto((base/'instrumented.html').as_uri())
        pg.wait_for_function('window.nw?.state.mode==="home"')
        js = pg.evaluate
        js('nw.freeze();nw.play();nw.scene.rig.open=1;nw.draw(.02)')
        pad = js('nw.hud.pad')
        x,y,r = (pad[k] for k in ('x','y','radius'))
        assert r>=48 and y+r<pg.locator('#flip').bounding_box()['y']
        cdp = pg.context.new_cdp_session(pg)
        def touch(kind,*points):
            cdp.send('Input.dispatchTouchEvent',dict(type='touch'+kind,
                touchPoints=[dict(x=a,y=b,id=i+1) for i,(a,b) in enumerate(points)]))
            if kind=='Move':
                pg.wait_for_function('x=>Math.abs(nw.state.stick.x-x)<1',arg=points[0][0],timeout=2000)
            js('nw.advance(.045);nw.draw(.045)')
            assert js('nw.hud.pad')==pad
        touch('Start',(x+5,y))
        assert js('nw.state.stick!==null && nw.g.car.speed>0 && Math.abs(nw.g.car.steer)<.001')
        touch('Start',(x+5,y),(x+1.4*r,y))
        assert js('!nw.g.rush && Math.abs(nw.g.car.steer)<.001')
        touch('End')
        assert js('!nw.state.stick')
        touch('Start',(x+1.5*r,y))
        assert js('nw.state.stick.drifting && nw.g.car.steer<0')
        touch('Move',(x+r,y))
        assert js('nw.state.stick.drifting')
        touch('Move',(x,y))
        assert js('!nw.state.stick.drifting')
        touch('Move',(x-r,y))
        assert js('nw.g.car.steer>0 && !nw.state.stick.drifting')
        touch('Move',(w*.57,y))
        assert js('nw.state.stick.drifting')
        touch('Move',(x,y))
        touch('Start',(x,y),js('nw.hud.burst.slice(0,2)'))
        assert js('nw.g.rush>0 && nw.state.stick!==null')
        touch('End')
        js('nw.draw(.016)')
        pg.screenshot(path=base/f'pad-{w}.jpg',quality=91)
        print('PASS',w,h,pad,flush=True)
        pg.close()
    b.close()
