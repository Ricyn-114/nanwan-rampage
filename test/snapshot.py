"""Archive reproducible local source and supplied in-game audio, excluding outputs."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json

root=Path(__file__).resolve().parents[1]
major,minor,_=json.loads((root/'package.json').read_text('utf8'))['version'].split('.')
dest=root/'archive'/f'{major}.{minor}-六关版源码.zip'
dest.parent.mkdir(exist_ok=True)
masks=['src/*.mjs','vendor/*.js','vendor/*.txt','garage/*.js','guide/*.webp','music/*.mp3',
       'test/*.mjs','test/*.py','*.css','index.html','package.json','package-lock.json','build.mjs',
       '.gitignore','README.md','LICENSE','docs/*.jpg','docs/*.md']
paths={p.relative_to(root).as_posix():p for m in masks for p in root.glob(m) if p.is_file()}
assert all(name in paths for name in ['src/main.mjs','src/neon.mjs','src/saves.mjs','src/economy.mjs',
            'test/reel.mjs','garage/breakup.js','vendor/three.LICENSE.txt','guide/map-6.webp','music/critical.mp3'])
with ZipFile(dest,'w',compression=ZIP_DEFLATED,compresslevel=9) as z:
    for name,file in sorted(paths.items()):
        z.write(file,name)
with ZipFile(dest) as z:
    assert z.testzip() is None
    assert set(z.namelist())==set(paths)
    for name,p in paths.items():
        assert p.read_bytes()==z.read(name)
print('PASS',len(paths),'source and asset files',dest)
