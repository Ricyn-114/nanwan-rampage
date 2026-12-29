"""Offline capture. Drive through normal game actions, preserve HUD, render audio from game events."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from base64 import b64decode
import argparse,json,subprocess,time,tempfile
import numpy as np

base=Path(__file__).resolve().parent
p=argparse.ArgumentParser()
p.add_argument('--name',default='末班渡轮-双车实机')
p.add_argument('--plan',type=int,default=1)
p.add_argument('--fps',type=int,default=30)
p.add_argument('--width',type=int,default=1280)
p.add_argument('--check',action='store_true')
p.add_argument('--parts',action='store_true')
p.add_argument('--showcase',action='store_true')
args=p.parse_args()
if args.showcase:args.name='四套车行特技'
subprocess.run(['node','build.mjs','--test'],cwd=base.parent,check=True)
start=time.time()
out=base.parent/'preview'/(args.name+'.mp4')
out.parent.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory(dir=base) as temp, sync_playwright() as pw:
    folder=Path(temp)
    b=pw.chromium.launch(channel='chrome')
    pg=b.new_page(offline=True,viewport={'width':args.width,'height':round(args.width*9/16)})
    problems=[]
    pg.on('pageerror',lambda e:problems.append(str(e)))
    pg.on('console',lambda e:problems.append(e.text) if e.type=='error' else None)
    pg.goto((base/'instrumented.html').as_uri())
    pg.wait_for_function('!!window.nw')
    pg.evaluate('nw.freeze()')
    pg.add_script_tag(content=(base/'film.bundle.js').read_text(encoding='utf8'))
    pg.evaluate("opt=>{film.start(opt);nw.profile.muted=false;document.querySelector('#sound').hidden=true}",
        dict(framerate=args.fps,plan=args.plan,parts=args.parts,showcase=args.showcase))
    if not args.check:
        proc=subprocess.Popen(['ffmpeg','-nostdin','-loglevel','error','-y','-f','image2pipe','-framerate',str(args.fps),'-vcodec','mjpeg','-i','pipe:0',
         '-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
         '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-threads','6','-preset','fast','-crf','19','-an',str(folder/'raw.mp4')],stdin=subprocess.PIPE)
    frame=0
    done_at=0
    while frame<(12 if args.showcase else 80)*args.fps:
        stride=1 if not args.check else max(1,args.fps//2)
        state=pg.evaluate("""k=>{
          for(let j=0;j<k;j++)film.next(j===k-1,false);
          return [nw.g.done,nw.g.hauls,nw.g.mission.left,nw.g.t,nw.g.payout]
        }""",stride)
        frame+=stride
        if problems:raise ValueError(problems)
        if state[0] and not done_at:done_at=frame
        if not args.check:
            if done_at:
                pg.evaluate("pos=>document.getAnimations().forEach(a=>{a.pause();a.currentTime=pos})",1000*(frame-done_at)/args.fps)
            buf=pg.screenshot(type='jpeg',quality=94)
            proc.stdin.write(buf)
        elif frame%args.fps==0:
            pg.screenshot(path=base/f'scout-{frame//args.fps:02}.jpg',quality=90)
        if frame%(args.fps*5)==0:
            print(frame//args.fps,'sec',state,'elapsed',round(time.time()-start,2),flush=True)
        if done_at and frame-done_at>=2*args.fps:break
    if not args.check:
        proc.stdin.close()
        assert proc.wait()==0
        fx=np.frombuffer(b64decode(pg.evaluate('film.pcm()')),dtype='<i2').astype(np.float32)/32768
        frames=pg.evaluate('film.score')
        sound=np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(base.parent/'music'/'last-ferry.mp3'),'-f','f32le','-ar','48000','-ac','2','pipe:1']),dtype='<f4').reshape(-1,2)
        ticks=np.arange(len(fx)*2)
        foley=np.interp(ticks*.5,np.arange(len(fx)),fx)
        gain=[]
        level=0
        for target in frames:
            speed=.19 if target<level else .10
            level+=speed*(target-level);gain.append(level)
        music=sound[ticks%len(sound)]*np.interp(ticks*args.fps/48000,np.arange(len(gain)),gain)[:,None]
        music*=np.minimum(1,(len(ticks)-ticks)/7200)[:,None]
        pcm=np.tanh((foley[:,None]+music)*1.17)*31000
        (folder/'sound.pcm').write_bytes(pcm.astype('<i2').tobytes())
        subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-y','-i',str(folder/'raw.mp4'),'-f','s16le','-ar','48000','-ac','2','-i',str(folder/'sound.pcm'),'-c:v','copy','-c:a','aac','-ar','48000','-b:a','128k','-movflags','+faststart',str(out)],check=True)
    (base/('trials-log.json' if args.showcase else 'capture-log.json')).write_text(json.dumps(pg.evaluate('({log:film.log,meta:film.meta})'),ensure_ascii=False),encoding='utf8')
    print('finish',frame,state,'elapsed',round(time.time()-start,2),flush=True)
    if args.showcase:
        trials=pg.evaluate("film.log.filter(e=>e[3]==='trial')")
        print(trials)
        assert len(trials)==4 and min(t[5] for t in trials)>=3
    else:
        assert state[0]=='escaped' and state[1]==(2 if args.plan else 1)
    b.close()
