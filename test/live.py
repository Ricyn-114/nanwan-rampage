"""Exercise the real offline controls, save migration, and a complete 25 s audio loop."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--mute-audio'])
 page=b.new_page(offline=True, viewport={'width':1280,'height':720})
 errors=[]
 page.on('pageerror',lambda e:(print(e,flush=True),errors.append(e)))
 js=page.evaluate
 def ready():
    page.wait_for_function('window.nw?.state.mode==="home"',timeout=20000)
    js('nw.freeze();nw.draw(0)')
 def snap(id):
    js("nw.draw(.04)")
    page.screenshot(path=root/('check-'+id+'.jpg'),quality=91)
 def tap(id):
    page.locator('#'+id).click(timeout=4000)
 page.goto((root/'instrumented.html').as_uri())
 ready()
 assert js("!nw.profile.guideSeen")
 tap('start')
 assert js("nw.state.mode==='guide'")
 tap('skip')
 assert js("nw.state.mode==='play' && nw.profile.guideSeen")
 page.wait_for_function("nw.audio.cues.stock.critical && nw.audio.cues.stock.failed && nw.audio.track")
 js("""()=>{
    const g=nw.g,a=g.cops[0];
    window.before={...a};
    Object.assign(a,{x:g.car.x,z:g.car.z+9,active:true,alive:true,ramUntil:3});
    nw.audio.update(g,0);
 }""")
 page.wait_for_function("nw.audio.stems[1].spatial.pan.value>.53")
 js("nw.audio.update(nw.g,Math.PI)")
 page.wait_for_function("nw.audio.stems[1].spatial.pan.value<-.53")
 js("Object.assign(nw.g.cops[0],before);nw.g.hp=nw.g.maxHp*6/14;nw.audio.update(nw.g);window.firstLoop=nw.audio.cues.song")
 print('decoded',js("firstLoop.n.buffer.duration"),'loopEnd',js('firstLoop.n.loopEnd'),flush=True)
 assert js("firstLoop.n.loop&&Math.abs(firstLoop.n.loopEnd-25)<.01&&nw.audio.mix===0")
 page.wait_for_function("nw.audio.ctx.currentTime-firstLoop.now>25.21",timeout=36000)
 assert js('firstLoop===nw.audio.cues.song')
 js("nw.audio.halt();nw.audio.update(nw.g)")
 assert js("nw.audio.cues.song.offset>.17&&nw.audio.cues.song.offset<4")
 js("nw.g.hp=80;nw.audio.update(nw.g)")
 assert js('!nw.audio.cues.song&&nw.audio.mix>0')
 js("nw.g.mission.state='escape';nw.g.mission.followSecond=true;nw.audio.update(nw.g)")
 assert js("nw.audio.cues.song.n.loop&&nw.audio.cues.reason==='branch'")
 js("nw.g.finish('caught');nw.finish()")
 assert js("nw.audio.cues.ending&&!nw.audio.cues.ending.n.loop&&!nw.audio.cues.song")
 print('low health, loop point, pause, heal, B and fail passed',flush=True)
 js("nw.finish(true);nw.profile.bank=65000;nw.home()")
 tap('driver');tap('hero-1');tap('tryPick')
 assert js('nw.g.trial.type==="hero" && nw.g.profile.hero===1 && nw.profile.bank===65000')
 tap('returnShop');tap('yesPick')
 assert js('nw.profile.hero===1 && nw.profile.bank===55200')
 tap('shop');tap('boosters');tap('part-coil');tap('previewPart')
 js('nw.step({power:true}); for(let i=0;i<35;i++)nw.step({})')
 assert js("nw.g.power.cargo.length===3&&nw.profile.bank===55200")
 snap('coil')
 js('nw.step({power:true});nw.draw(.03)')
 assert js("!nw.g.power.cargo.length")
 tap('returnShop');tap('buyPart')
 assert js('nw.profile.power===2&&nw.profile.bank===40000')
 tap('part-hammer');snap('prize');tap('previewPart')
 js('nw.step({power:true});for(let i=0;i<70;i++)nw.step({})')
 snap('hammer')
 js('for(let i=0;i<27;i++)nw.step({});nw.step({power:true});for(let i=0;i<95;i++)nw.step({})')
 assert js("nw.g.copsHit>=5&&!nw.g.power.ball")
 tap('returnShop');tap('buyPart')
 assert js("nw.state.mode==='picker'&&nw.profile.power===2&&nw.profile.kit===2")
 tap('chapter-1');tap('yesPick')
 assert js("nw.state.mode==='play' && nw.g.demolition")
 js('nw.advance(3.6)')
 snap('start')
 page.keyboard.press('Space')
 js('nw.advance(.1);for(let i=0;i<29;i++)nw.step({gas:1})')
 snap('hit')
 assert js('nw.scene.active.rubble.patches.some(o=>o.fall?.surfaces.some(s=>s.position.array.every(Number.isFinite)))')
 js('for(let i=0;i<54;i++)nw.step({gas:1})')
 snap('after')
 assert js("nw.g.mission.count>0")
 js("""()=>{const g=nw.g,m=g.mission; for(const q of m.plots){if(m.boat)break;m.damage(g,q,3,g.car)};m.toggle(g);
   for(const q of m.plots){if(m.boat)break;m.damage(g,q,3,g.car)}
   Object.assign(g.car,m.exit,{y:0});m.tick(g);m.sail=4;nw.step({});nw.draw(.01);nw.finish()}""")
 assert js("nw.g.hammerWon&&nw.profile.kit===10&&nw.profile.cleared===0")
 snap('prize-end')
 page.get_by_text('查看破城锤').click()
 tap('buyPart')
 assert js("nw.profile.power===4")
 earned=js('nw.profile.bank')
 page.reload()
 ready()
 assert js('nw.profile.power===4&&nw.profile.hero===1&&nw.profile.guideSeen&&nw.profile.demolition')
 assert js('nw.profile.bank')==earned
 # Wrecking one block opens the next demolition run, never the story.
 tap('ticket')
 assert js("!document.querySelector('#chapter-2').classList.contains('sealed')")
 tap('storyRun');tap('chapter-2')
 assert js("yesPick.disabled && nw.profile.cleared===0")
 tap('cancelPick')
 js("""()=>{const k='nanwan.ferry.v2',p=JSON.parse(localStorage.getItem(k));
             localStorage.setItem(k,JSON.stringify({...p,cleared:31,wins:5}))}""")
 page.reload()
 ready()
 assert js('nw.profile.cleared===31 && nw.profile.bank')==earned
 for chapter in [2,3,4,5,6,1]:
    tap('ticket');tap('storyRun');tap('chapter-'+str(chapter));tap('yesPick')
    assert js("!nw.g.demolition && nw.g.stage==="+str(chapter))
    snap('stage'+str(chapter))
    js("nw.advance(.03,()=>({gas:1}));for(let i=0;i<110;++i)nw.step({gas:1});nw.draw(.02);nw.home()")
 print('purchase, trial, controls, reload, stage isolation passed',flush=True)
 assert not errors
 b.close()
