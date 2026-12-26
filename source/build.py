"""Bundle a standalone edition. Run python build.py or python build.py --mobile."""
from pathlib import Path
import argparse,base64,re
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--mobile',action='store_true',help='Build the touch edition in dist/mobile')
mobile=parser.parse_args().mobile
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
    page,count=re.subn(r'(?<=id="version" class="mono">VER\. )\d+\.\d+\.\d+', '0.26.10',page)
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
# Send the guide and the three small stills before the 3D engine. Each
# poster is embedded once, after the playable code so it cannot delay a round.
for name,element in [('campus','art'),('yard','yardArt'),('duel','duelArt')]:
    path=f'assets/posters/{name}'
    page=page.replace(f'{path}-small.webp',data(path+'-small.webp','image/webp'))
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
def script(m):
    js=read(m[1])
    if m[1]=='src/sound.js':
        for name in ('reveal','evade','spin'):
            path=f'assets/voice/{name}.mp3'
            assert js.count(path)==1
            js=js.replace(path,data(path,'audio/mpeg'))
        for name in ('scatter','medal','rupture'):
            path=f'assets/turbine/{name}.mp3'
            assert js.count(path)==1
            js=js.replace(path,data(path,'audio/mpeg'))
    return '<script>\n'+js.replace('</script','<\\/script')+'\n</script>'
page=re.sub(r'<script src="(.*?)"></script>',script,page)
notices='\n\n'.join(read('vendor/'+f) for f in ['LICENSE.txt','display-OFL.txt','condensed-OFL.txt','netlib-LICENSE.txt'])
page=page.replace('</body>','<script type="text/plain" id="licenses">'+notices+'</script></body>')
assert not re.search(r'<script src=|<link rel="stylesheet"|src="assets/',page)
destination=root/'dist'/('mobile/index.html' if mobile else '航天基地_核心区突围.html')
destination.parent.mkdir(parents=True, exist_ok=True)
# Match the Windows release files on every platform.
with destination.open('w', encoding='utf-8', newline='\r\n') as output:
    output.write(page)
print(destination, destination.stat().st_size, 'bytes')
