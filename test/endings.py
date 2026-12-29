"""Stage each loss and verify the real animation, skip, replay, accounting and rig reset."""
from playwright.sync_api import sync_playwright
from pathlib import Path
base=Path(__file__).resolve().parent
errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 pg=b.new_page(viewport={'width':1120,'height':630},offline=True)
 pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
 pg.goto((base/'instrumented.html').as_uri())
 pg.wait_for_function("!!window.nw")
 pg.evaluate("nw.freeze();nw.profile.muted=true;nw.profile.guideSeen=true;")
 def run(expr,a=None):
    r=pg.evaluate(expr,a)
    if errors:raise RuntimeError(errors)
    return r
 def grab(label):
    pg.screenshot(path=base/(label+'.jpg'),quality=93)
 for width,height in [(1120,630),(390,844)]:
    pg.set_viewport_size({'width':width,'height':height})
    for reason in ['caught','wrecked','missed']:
       result=run("""reason=>{
         nw.home();nw.play();let g=nw.g,m=g.mission,c=g.car;
         g.t=16;g.tick=1440;
         Object.assign(c,{x:-33,z:27,a:-1.42});g.ramps[0].foldedAt=10;
         Object.assign(nw.scene.rig,{open:1,bearing:c.a});
         for(let b of g.cars)if(b!==c)b.active=false;
         for(let [i,p] of [[0,[-32,21.63,1.33]],[1,[-37,27.6,-.38]],[2,[-29,29.6,-2.5]],[3,[-33.58,32.3,-1.54]]]){
            Object.assign(g.cops[i],{x:p[0],z:p[1],a:p[2],active:true});
         }
         g.addMoney(c,3300,5);m.loot=8000;m.state='escape';m.firstAt=3;g.hauls=1;
         g.stars=4;g.heat=67;g.tankAfter=80;
         m.recalc(g);nw.draw(.04);
         if(reason==='wrecked')g.damage(110,'tank');
         if(reason==='missed'){m.left=.001;m.tick(g)}
         if(reason==='caught'){g.captured=.9998;g.wanted()}
         const before=nw.profile.bank;
         nw.finish();
         return [g.done,nw.state.mode,before,g.payout,nw.profile.bank]
       }""",reason)
       assert result[0]==reason and result[1]=='outro' and result[2]+result[3]==result[4],result
       for j in range(3):
          run("for(let i=0;i<13;i++)nw.advance(1/30);nw.draw(1/30)")
          if j!=1:grab('out-'+str(width)+'-'+reason+'-'+str(j))
       if width==390:pg.keyboard.press('Space')
       else:run("for(let i=0;i<32;++i)nw.advance(1/30)")
       assert run("nw.state.mode==='modal'") and run('nw.profile.bank')==result[4]
       assert '8,000' in pg.inner_text('#content')
       pg.locator('#choices').get_by_text('再来一趟').click()
       run("nw.draw(.016)")
       assert run("nw.state.mode==='play'&&!nw.g.ending&&!nw.scene.looseWheel.mesh.visible&&nw.g.hauls===0")
       print('PASS',width,reason,'pay',result[3],flush=True)
 run("nw.home();nw.play();nw.g.heat=72;nw.g.lastAct=1;for(let i=0;i<2700&&!nw.g.done;i++)nw.step({});")
 print('No input during pursuit',run("[nw.g.done,nw.g.hp,nw.g.t]"))
 assert run("['caught','wrecked'].includes(nw.g.done)")
 print('js errors',errors)
 b.close()
