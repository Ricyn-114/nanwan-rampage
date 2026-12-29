"""Real browser scene checks. Only the separate test bundle exposes the simulation clock."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess
base=Path(__file__).resolve().parent
subprocess.run(['node','build.mjs','--test'],cwd=base.parent,check=True)
bugs=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 pg=b.new_page(offline=True,viewport={'width':1280,'height':720})
 pg.on("pageerror",lambda e:bugs.append(str(e)))
 pg.on("console",lambda m:bugs.append(m.text[:260]) if m.type=='error' else None)
 pg.goto((base/'instrumented.html').as_uri())
 pg.wait_for_function("!!window.nw",timeout=25000)
 pg.evaluate("nw.freeze();nw.profile.muted=true")
 pg.add_script_tag(content=(base/'film.bundle.js').read_text(encoding='utf8'))
 def run(expr,params=None):
    r=pg.evaluate(expr,params)
    assert not bugs,bugs
    return r
 def shot(label):
    pg.wait_for_timeout(325)
    pg.screenshot(path=base/(label+'.jpg'),quality=94)
    assert not bugs, bugs
 def play(plan,grab=True):
    data=run("""plan=>{
     nw.play();const cmd=pilot(plan),points=[],trace=[];
     let board=false;
     for(let i=0;i<5200&&!nw.g.done;i++){
       nw.advance(1/30,cmd);
       const g=nw.g;
       if(i%8===0||g.mission.state==='sail'){
          nw.draw(g.mission.state==='sail'?1/30:8/30);
          if(g.mission.state==='sail'){
            const {rig}=nw.scene;points.push(rig.cam.position.toArray());
            if(!board){board=true;trace.push([g.mission.loot,g.mission.left,g.hp]);}
          }
       }
     }
     const g=nw.g;
     nw.draw(0);nw.finish();
     const value=nw.profile.bank;
     nw.finish();
     return {done:g.done,hauls:g.hauls,value,now:nw.profile.bank,pay:g.payout,trace,peak:g.peak,
       receipt:document.querySelector('.earn strong').textContent,
       largest:Math.max(...points.slice(1).map((p,i)=>Math.hypot(...p.map((q,j)=>q-points[i][j])))),
       skid:nw.fx.trails.count};
    }""",plan)
    print('Route',plan,data,flush=True)
    assert data['done']=='escaped' and data['hauls']==(2 if plan else 1)
    assert data['receipt']=='¥'+f"{data['pay']:,}"
    assert data['value']==data['now'] and 0 < data['largest'] < 2.5 and data['skid']==0
    if grab: shot('result-'+str(plan))
    return data
 first=play(0)
 pg.click('#receipt summary')
 assert f"{first['value']:,}" in pg.inner_text('#receipt')
 shot('receipt-0')
 pg.click('#receipt summary')
 pg.locator('#choices').get_by_text('改装车行').click()
 pg.click('#part-ram')
 assert run("nw.profile.ram===1")
 assert run("nw.profile.bank")==first['value']-1800
 pg.click('#paints button:nth-child(2)')
 pg.click('#homeBtn')
 second=play(1)
 assert second['value']==first['value']-1800+second['pay']
 pg.reload()
 pg.wait_for_function('!!window.nw')
 run("nw.freeze();nw.profile.muted=true")
 assert run("nw.profile.bank")==second['value']
 assert run("nw.profile.ram===1&&nw.profile.paint===1&&nw.profile.doubles===1&&nw.profile.wins===2&&nw.profile.bestDouble>0")
 # The first-run tutorial lane is intentionally different on the third job.
 # Use a fresh profile so keyboard timing matches the published starting seed.
 run('localStorage.removeItem("nanwan.ferry.v2")')
 pg.reload()
 pg.wait_for_function('!!window.nw')
 run("nw.freeze();nw.profile.muted=true")
 # Unassisted input edges, G and R, no state writes in this route.
 run("nw.play()")
 pg.keyboard.down('w')
 run("""()=>{for(let i=0;i<1550&&!nw.g.hauls;i++){
   const g=nw.g; if(g.t>=6.36&&!window.qheld){window.qheld=true;window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyQ'}))}
   if(g.t>=6.8&&!window.rushed){window.rushed=true;window.dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}))}
   nw.advance(1/60);if(i%6===0)nw.draw(.1)
 }}""")
 pg.keyboard.up('w');pg.keyboard.up('q');pg.keyboard.up('Space')
 assert run("nw.g.hauls===1&&!nw.g.done")
 pg.keyboard.press('g')
 run("nw.advance(.28);nw.draw(.28)")
 assert run("nw.g.mission.followSecond&&nw.state.mode==='play'&&document.querySelector('#target b').textContent==='去码头'")
 pg.click('#target')
 run("nw.advance(.15);nw.draw(.15)")
 assert run("nw.g.mission.boat")
 pg.keyboard.press('r')
 run('nw.advance(.12);nw.draw(.12)')
 assert run("nw.g.flick!==null")
 pg.keyboard.press('Escape');pg.click('text=放弃本趟');pg.click('text=放弃并返回')
 assert run("nw.profile.bank")==0
 print('PASS keyboard chase, G, tap route, handbrake turn, abandon, re-entry, independent money and paint',flush=True)
 # Stage rear approaches at various speeds. Check both the actual ramp mesh and the physics.
 for side in ['forward','reverse','side']:
    run("""side=>{
      nw.home();nw.play();const g=nw.g,b=g.car,r=g.ramps[0];
      for(const c of g.cars)if(c!==b)c.active=false;
      g.props.forEach(o=>o.broken=true);
      const a={forward:0,reverse:Math.PI,side:Math.PI/2}[side];
      Object.assign(b,{x:r.x-14*Math.cos(a),z:r.z-14*Math.sin(a),a,vx:18*Math.cos(a),vz:18*Math.sin(a),speed:18});
      Object.assign(nw.scene.rig,{bearing:a,open:1});
      nw.draw(.04);
    }""",side)
    shot('plate-'+side+'-before')
    out=run("""()=>{
      const r=nw.g.ramps[0];
      for(let i=0;i<135&&r.foldedAt===null;i++)nw.step({gas:1});
      for(let i=0;i<3;i++)nw.step({gas:1});
      nw.draw(.1);const mesh=nw.scene.street.ramps[0];
      return {folded:r.foldedAt!==null,crushed:r.crushed,y:mesh.scale.y,car:nw.g.car.y};
    }""")
    assert out['folded'] and out['crushed']==(side!='forward') and out['y']<1,out
    shot('plate-'+side+'-impact')
    run('for(let i=0;i<42;i++)nw.step({gas:1});nw.draw(.23)')
    assert run('!nw.scene.street.ramps[0].visible')
    shot('plate-'+side+'-after')
    print(side,out,flush=True)
 run('nw.home();nw.draw(0)')
 assert run('nw.scene.street.ramps.every(r=>r.visible&&r.scale.y===1)')
 # Simulate diagonal arrivals at stable and normal settings; compare frame positions.
 angles=run("""()=>{
    let results=[];
    for(let steady of [false,true])for(const angle of [45,90,105,129,178,225,270,305]){
      nw.profile.steady=steady;nw.home();nw.play();const g=nw.g,m=g.mission,rig=nw.scene.rig;
      Object.assign(g.car,{x:-113.4,z:-27,a:angle*Math.PI/180,slide:6,impact:.8});
      g.t=11;g.tick=990;g.slip=true;m.state='escape';m.loot=8000;g.hauls=1;
      rig.open=1;rig.bearing=g.car.a;
      rig.pose(g,1/30,nw.profile,nw.scene.blocks);const prev=rig.cam.position.clone();
      m.tick(g);
      let max=0;
      for(let n=0;n<85&&!g.done;n++){
        for(let j=0;j<3;j++)g.step({});
        rig.pose(g,1/30,nw.profile,nw.scene.blocks);
        max=Math.max(prev.distanceTo(rig.cam.position),max);prev.copy(rig.cam.position);
      }
      results.push([angle,steady,max,g.done]);
    }
    return results;
 }""")
 print('PASS boarding camera checks',len(angles),'max m/frame',max(a[2] for a in angles),flush=True)
 assert all(a[2]<2.5 and a[3]=='escaped' for a in angles),angles
 pg.set_viewport_size({'width':390,'height':844})
 run("nw.home();nw.play();nw.profile.steady=false;nw.g.hitVan(nw.g.vans[0],2,'boost');nw.g.mission.left=.006;nw.step({});nw.draw(.1);nw.finish()")
 assert run("nw.state.mode==='outro'")
 run("for(let i=0;i<72;i++)nw.advance(1/30)")
 assert pg.inner_text('#title')=='错过末班船' and '8,000' in pg.inner_text('#content')
 shot('missed')
 pg.click('text=再来一趟')
 assert run('nw.g.hauls===0&&nw.g.mission.state==="hunt"&&nw.g.ramps.every(r=>r.foldedAt===null)')
 print('PASS lost payout, retry and reset, JS errors:',bugs,flush=True)
 b.close()
