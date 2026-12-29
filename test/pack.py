"""Make the same release playable directly and at any static web root."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import re
from base64 import b64decode

root=Path(__file__).resolve().parents[1]
release=(root/'dist'/'index.html').read_bytes()
game=root.parent/'南湾大破坏-V2-末班渡轮.html'
assert game.read_bytes()==release, "Run npm run release to synchronize the standalone copy"
html=release.decode('utf8')
assert 'window.nw=' not in html and 'film.bundle' not in html
assert html.count('data:image/webp;base64,')==35
photos={b64decode(encoded) for encoded in re.findall(r'data:image/webp;base64,([^"]+)"',html)}
assert len(photos)==35
assert photos=={p.read_bytes() for p in (root/'guide').glob('*.webp')}
assert html.count('data:audio/mpeg;base64,')==4
assert all('id="'+id+'"' in html for id in ('previewPart','wreckRun','driver','ticket','landscapes'))
for tag,source in [('criticalAudio','critical'), ('failedAudio','failed')]:
    data=re.search('id="'+tag+'" data-src="data:audio/mpeg;base64,([^"]+)"',html)
    assert data and b64decode(data[1])==(root/'music'/(source+'.mp3')).read_bytes()
assert not re.search(r'<(?:img|script|link|audio)\b[^>]*(?:href|src)="(?!data:)',html,re.I)
out=root/'南湾大破坏-V2-网页包.zip'
with ZipFile(out,'w',ZIP_DEFLATED,compresslevel=9) as z:
    z.writestr('index.html',release)
with ZipFile(out) as z:
    assert z.namelist()==['index.html'] and z.read('index.html')==release
    assert z.testzip() is None
print('PASS standalone HTML, 35 photos, four tracks including exact supplied edits, no test hooks, ZIP',out.stat().st_size)
