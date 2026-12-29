"""Render controlled game clips locally, preserving the in-game HUD and effects."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64, subprocess, sys, tempfile

base=Path(__file__).parent.resolve()
dest=base.parent/'preview'/'2.4'
dest.mkdir(parents=True,exist_ok=True)
check='--check' in sys.argv
with sync_playwright() as pw, tempfile.TemporaryDirectory() as folder:
    path=Path(folder)
    b=pw.chromium.launch(channel='chrome',args=['--mute-audio'])
    pg=b.new_page(viewport={'width':1152,'height':648},offline=True)
    errors=[]
    pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.goto((base/'instrumented.html').as_uri(),timeout=45000)
    pg.wait_for_function("window.nw?.state.mode==='home'")
    js=pg.evaluate
    js('nw.freeze()')
    pg.add_script_tag(path=base/'film.bundle.js')
    scenes=js("film.shots")
    if not check:
        enc=subprocess.Popen(['ffmpeg','-nostdin','-loglevel','error','-y','-f','image2pipe','-framerate','30',
            '-vcodec','mjpeg','-i','pipe:0','-vf','scale=in_range=full:out_range=tv,format=yuv420p',
            '-c:v','libx264','-preset','fast','-crf','20','-threads','4',str(path/'drive.mp4')],stdin=subprocess.PIPE)
    try:
        for name,length in scenes:
            js("s=>film.take(s)",name)
            if check:
                for i,frac in enumerate([.21,.48,.69,.9]):
                    start=round(length*([0,.21,.48,.69][i]))
                    n=round(length*frac)-start
                    js("([count,s])=>{for(let f=0;f<count;f++)film.record(s)}",[n,name])
                    pg.screenshot(path=base/('reel-'+name+str(i)+'.jpg'),quality=92)
                js("([count,s])=>{for(let f=0;f<count;f++)film.record(s)}",[length-round(length*.9),name])
            else:
                for i in range(length):
                    js("s=>film.record(s)",name)
                    enc.stdin.write(pg.screenshot(type='jpeg',quality=92))
            row=js("[nw.g.fractures, nw.g.skyDowns, nw.g.mission.count||0, nw.g.mission.loaded||0,nw.g.mission.state]")
            print(name,row,flush=True)
            if name=='ram':assert row[0]>=1
            if name=='claw':assert row[1]==1 and row[0]>=1
            if name=='rush':assert row[2]>=2
            if name=='gold':assert row[3]==3
            if name=='exit':assert row[4]=='sail'
            assert not errors,errors
    finally:
        if not check:
            enc.stdin.close()
            assert enc.wait()==0
    channels=[base64.b64decode(js("side=>film.pcm(side)",s)) for s in [-1,1]]
    assert channels[0]!=channels[1]
    assert len(channels[0])==len(channels[1])==2*800*sum(n for name,n in scenes)
    sound=bytearray(len(channels[0])*2)
    for side,data in enumerate(channels):
        sound[2*side::4]=data[::2]
        sound[2*side+1::4]=data[1::2]
    if not check:
        (path/'effects.pcm').write_bytes(sound)
        out=dest/'南湾大破坏-六关版实机.mp4'
        subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-y','-i',str(path/'drive.mp4'),'-f','s16le',
            '-ar','24000','-ac','2','-i',str(path/'effects.pcm'),'-c:v','copy','-c:a','aac','-ar','48000',
            '-b:a','160k','-movflags','+faststart',str(path/'reel.mp4')],check=True)
        out.write_bytes((path/'reel.mp4').read_bytes())
        print(out,flush=True)
    b.close()
