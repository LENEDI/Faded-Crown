"""Build a portable HTML and a root-level GitHub Pages archive from local sources."""
import base64,json,re,sys,zipfile
from pathlib import Path
root=Path(__file__).resolve().parent.parent
out=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else root/'dist'
out.mkdir(parents=True,exist_ok=True)
def data(p,typ):
    return 'data:'+typ+';base64,'+base64.b64encode(p.read_bytes()).decode()
def src(name):return (root/name).read_text(encoding='utf-8')
css=src('style.css')
for p in sorted((root/'assets/art').glob('*.png')):
    css=css.replace(p.relative_to(root).as_posix(),data(p,'image/png'))
audio={p.name:data(p,'audio/mpeg') for p in sorted((root/'assets/audio').glob('*.mp3'))}
def inline(m):
    js=src(m[1])
    if m[1]=='src/game.js':
        js='const AUDIO_FILES='+json.dumps(audio,separators=(',',':'))+';\n'+js.replace("new Audio('assets/audio/'+f)","new Audio(AUDIO_FILES[f])")
    return '<script>\n'+js+'\n</script>\n'
html=src('index.html').replace('<link rel="stylesheet" href="style.css">','<style>\n'+css+'\n</style>')
html=re.sub(r'<script src="([^"]+)"></script>',inline,html)
assert '<script src=' not in html and 'assets/audio/' not in html and 'assets/art/' not in html
assert html.count('data:image/png')==3 and html.count('data:audio/mpeg')==5
html_file=out/'The-Faded-Crown-v0.4.html'
html_file.write_text(html,encoding='utf-8')
arc=out/'The-Faded-Crown-WebGL-v0.4.zip'
with zipfile.ZipFile(arc,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=7) as z:
    for p in sorted(root.rglob('*')):
        n=p.relative_to(root)
        if p.is_file() and n.parts[0] in ('assets','src','tools','docs','tests','style.css','README.md','index.html','.nojekyll') and '__pycache__' not in n.parts:
            z.write(p,n.as_posix())
with zipfile.ZipFile(arc) as z:
    assert z.testzip() is None
    assert sum(p.endswith('.glb') for p in z.namelist())==43
    assert 'index.html' in z.namelist()
print(html_file,html_file.stat().st_size,arc,arc.stat().st_size)
