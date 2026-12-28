"""Build a standalone game, or use --web for the cacheable site. Add --mobile for touch controls."""
from pathlib import Path
import argparse,base64,hashlib,json,re,shutil,subprocess
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--mobile',action='store_true',help='Build the touch edition in dist/mobile')
parser.add_argument('--web',action='store_true',help='Build the split edition in dist/web')
args=parser.parse_args()
mobile,web=args.mobile,args.web
site=Path('dist/web')
prefix='../' if mobile else './'
root=Path(__file__).resolve().parent
def read(p):return (root/p).read_text(encoding="utf-8-sig")
def data(p,mime):return "data:"+mime+";base64,"+base64.b64encode((root/p).read_bytes()).decode('ascii')
page=read('index.html')
style=read("src/style.css")
if mobile:
    # Both editions use the same world, simulation and room protocol. Only
    # the touch edition ships the on-screen controls, editor and input layer.
    def replace(before,after):
        global page
        assert page.count(before)==1,before
        page=page.replace(before,after)
    replace('<html lang="zh-CN">','<html lang="zh-CN" data-edition="mobile">')
    replace('<title>航天基地 · 核心区突围 | 单人挑战与好友联机</title>',
            '<title>核心区突围 · 手机版 | 航天基地</title>\n<meta name="mobile-web-app-capable" content="yes">')
    replace('电脑浏览器里的第一人称射击游戏','支持触控、陀螺仪瞄准和自定义键位的手机射击游戏')
    page,count=re.subn(r'(?<=id="version" class="mono">VER\. )\d+\.\d+\.\d+', '0.32.3',page)
    assert count==1
    replace('CORE ESCAPE','CORE ESCAPE · MOBILE')
    page=page.replace('use href="#keys"','use href="#padHand"')
    replace('网页版第一人称射击游戏，推荐使用键鼠。','横屏游玩，左手摇杆移动，右手滑动瞄准。')
    replace('右上角「设置」可改键位、画质和鼠标灵敏度。<span>按 <kbd>Esc</kbd> 打开对局菜单，联机时对局继续。</span>',
            '在「设置」里改键位、调灵敏度或开启陀螺仪。<span>对局中点齿轮也能修改。</span>')
    replace('<span id="roomScanKey">G</span> 扫描玩家','<span id="roomScanKey">扫描玩家</span>')
    replace('<kbd id="ruleScanKey">G</kbd>','<kbd id="ruleScanKey">扫描</kbd>')
    replace('右键按住开镜','按住开镜')
    replace('右键点击开镜','点击开镜')
    replace('<script src="src/controls.js"></script>',
            read('src/mobile.html')+'\n<script src="src/touchLayout.js"></script>\n<script src="src/touchGyro.js"></script>\n<script src="src/touchFrames.js"></script>\n<script src="src/touchSettings.js"></script>\n<script src="src/touch.js"></script>')
    style+='\n'+read('src/mobile.css')
for name in ['condensed','display']:
    style=style.replace('../vendor/'+name+'.font',data('vendor/'+name+'.font','font/woff2'))
page=page.replace('<link rel="stylesheet" href="src/style.css">','<style>'+style+'</style>')
# Small stills are available before WebGL starts. Standalone HTML also
# contains all covers, audio and scripts so it can travel as a single file.
def digest(content):return hashlib.sha256(content).hexdigest()[:16]
def media(path,mime):
    if not web:return data(path,mime)
    # Reuse the published source assets instead of storing a second copy.
    dest=root/site/'source'/path
    dest.parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(root/path,dest)
    return prefix+'source/'+path+'?v='+digest(dest.read_bytes())
for name,element in [('campus','art'),('yard','yardArt'),('duel','duelArt')]:
    path=f'assets/posters/{name}'
    page=page.replace(f'{path}-small.webp',data(path+'-small.webp','image/webp'))
    if web:
        cover=media(path+'.webp','image/webp')
        page=page.replace(f'src="{path}.webp"',f'data-cover="{cover}" fetchpriority="low"')
        continue
    page=page.replace(f'src="{path}.webp"', 'loading="lazy"')
    page=page.replace('</body>',f"""
<script type="text/plain" id="posterData">{data(path+'.webp','image/webp')}</script>
<script>
(()=>{{
 const payload=document.getElementById('posterData');
 document.getElementById('{element}').src=payload.textContent;
 payload.remove();
}})();
</script></body>""")

def inline(js):return '<script>\n'+js.replace('</script','<\\/script')+'\n</script>'
# Keep vendor, common world and mode code identical across desktop and touch.
# The edition-specific inputs and entrypoint go last. Files are LF-normalized
# so the decoded byte counts in both release manifests are reproducible.
chunks={'engine':[],'maps':[],'scene':[],'play':[],'client':[],'patrol':[]}
local_sounds={}
def script(m):
    path=m[1]
    js=read(path)
    if path=='src/navigation.js' and shutil.which('node') and (root/'tools/bake-navigation.cjs').is_file():
        baker=['node',str(root/'tools/bake-navigation.cjs')]
        js+='\n'+subprocess.check_output(baker+['--compact'],cwd=root,encoding='utf-8')
        patrol=subprocess.check_output(baker,cwd=root,encoding='utf-8')
        if web:chunks['patrol'].append(patrol)
        else:js+='\n'+patrol
    if path=='src/sound.js':
        for sound in ('voice/reveal','voice/evade','voice/spin','turbine/scatter','turbine/medal','turbine/rupture'):
            clip=f'assets/{sound}.mp3'
            assert js.count(clip)==1
            js=js.replace(clip,media(clip,'audio/mpeg'))
            if web:local_sounds[Path(sound).name]=data(clip,'audio/mpeg')
    if not web or path=='src/lobby.js':return inline(js)
    if path.startswith('vendor/'):key='engine'
    elif path.startswith('src/touch') or path in ('src/sound.js','src/controls.js','src/game.js'):key='client'
    elif path=='src/roomUI.js' or chunks['play']:key='play'
    elif path=='src/campus.js' or chunks['scene']:key='scene'
    else:key='maps'
    chunks[key].append(js)
    return ''
page=re.sub(r'<script src="(.*?)"></script>',script,page)
if web:
    files=[]
    for key,scripts in chunks.items():
        if key=='patrol' and not scripts:continue
        assert scripts
        js=('\n;\n'.join(scripts)+'\n').encode()
        path=f'static/{key}.{digest(js)}.js'
        out=root/site/path
        out.parent.mkdir(parents=True,exist_ok=True)
        out.write_bytes(js)
        files.append(dict(url=prefix+path,bytes=len(js)))
        if key=='patrol':files[-1]['deferred']=True
    # Local file URLs cannot use fetch() for MP3s in Chromium. Only the
    # downloaded folder needs this pack. A live session fetches plain clips.
    audio=('globalThis.localGameSounds='+json.dumps(local_sounds,separators=(',',':'))+';\n').encode()
    local_path=f'static/offline.{digest(audio)}.js'
    (root/site/local_path).write_bytes(audio)
    loader=read('src/webLoader.js').replace('/* release-files */',json.dumps(files,separators=(',',':')))
    loader=loader.replace('__LOCAL_AUDIO__',prefix+local_path)
    page=page.replace('<style>',inline(loader)+'\n<style>',1)
notices='\n\n'.join(read('vendor/'+f) for f in ['LICENSE.txt','display-OFL.txt','condensed-OFL.txt','netlib-LICENSE.txt'])
page=page.replace('</body>','<script type="text/plain" id="licenses">'+notices+'</script></body>')
assert not re.search(r'<script src=|<link rel="stylesheet"|src="assets/',page)
destination=root/'dist'/('mobile/index.html' if mobile else '航天基地_核心区突围.html')
if web:destination=root/site/('mobile/index.html' if mobile else 'index.html')
destination.parent.mkdir(parents=True, exist_ok=True)
# Match the Windows release files on every platform.
with destination.open('w', encoding='utf-8', newline='\r\n') as output:
    output.write(page)
print(destination, destination.stat().st_size, 'bytes')
