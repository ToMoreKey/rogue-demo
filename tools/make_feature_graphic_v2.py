import os, sys
from playwright.sync_api import sync_playwright
ROOT='/home/claude/rogue-demo'; OUT=sys.argv[1]; FONT=sys.argv[2] if len(sys.argv)>2 else ''
with sync_playwright() as pw:
    b=pw.chromium.launch(); pg=b.new_page(viewport={'width':400,'height':800})
    pg.goto('file://'+ROOT+'/index.html?notitle'); pg.wait_for_timeout(1200)
    d=pg.evaluate("""()=>{const R=__rogue; const ids=['stella','ruby','silia','chloe','dain','rio'];
      return {bg: window.__KA.SCENE_IMG.I, heroes: ids.map(id=>{const m=window.__KA.GIF_MOTION[id]; return (m&&m.idle&&m.idle[0])||R.CHAR_SKINS.find(s=>s.id===id).img;})}}""")
    ff = f"@font-face{{font-family:Dot;src:url('file://{FONT}')}}" if FONT else ''
    fam = "'Dot'," if FONT else ''
    heroes=''.join(f'<img src="{s}">' for s in d['heroes'])
    html=f'''<html><head><style>{ff}
    body{{margin:0;width:1024px;height:500px;overflow:hidden;position:relative;background:#0a0b12;font-family:{fam}'Noto Sans CJK JP',sans-serif}}
    .bg{{position:absolute;inset:0;background:url('{d['bg']}') center 38%/cover no-repeat}}
    .sh{{position:absolute;inset:0;background:linear-gradient(90deg,rgba(6,8,14,.88) 0%,rgba(6,8,14,.6) 42%,rgba(6,8,14,.15) 75%,rgba(6,8,14,.35) 100%),linear-gradient(rgba(6,8,14,0) 55%,rgba(6,8,14,.75) 100%)}}
    .logo{{position:absolute;left:58px;top:52px;display:flex;flex-direction:column;align-items:flex-start;line-height:1.04;font-weight:900}}
    .bell{{width:58px;filter:drop-shadow(0 0 14px rgba(255,200,90,.75));margin:0 0 6px 4px}}
    .l1{{font-size:34px;letter-spacing:.28em;color:#ffe9b0;text-shadow:0 2px 0 #3a2406,0 0 14px rgba(255,190,80,.6)}}
    .l2{{font-size:84px;letter-spacing:.04em;background:linear-gradient(#fff6cf,#f2c14e 55%,#c88a22);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 4px 0 #3a2406) drop-shadow(0 0 18px rgba(255,170,60,.55))}}
    .sub{{font-size:12px;letter-spacing:.42em;color:#cdbf9a;margin-top:6px}}
    .pts{{position:absolute;left:62px;top:318px;font-size:20px;line-height:1.75;color:#eef2f7;text-shadow:0 2px 6px #000}}
    .pts b{{color:#f2c14e;font-weight:700}}
    .heroes{{position:absolute;right:30px;bottom:4px;display:flex;align-items:flex-end}}
    .heroes img{{height:140px;width:auto;image-rendering:pixelated;margin:0 -21px;filter:drop-shadow(0 8px 10px rgba(0,0,0,.7))}}
    </style></head><body><div class="bg"></div><div class="sh"></div>
    <div class="logo"><svg class="bell" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a0"/><stop offset=".6" stop-color="#e9b43c"/><stop offset="1" stop-color="#a8721a"/></linearGradient></defs><path d="M32 6c-2 0-3 1-3 3v2C21 13 17 20 17 29v8c0 3-2 5-5 8h40c-3-3-5-5-5-8v-8c0-9-4-16-12-18V9c0-2-1-3-3-3z" fill="url(#g)" stroke="#5a3a0a" stroke-width="2.5" stroke-linejoin="round"/><path d="M26 49a6 6 0 0 0 12 0z" fill="#c98e26" stroke="#5a3a0a" stroke-width="2.5" stroke-linejoin="round"/></svg>
    <span class="l1">鐘鳴りの</span><span class="l2">ダンジョン</span><span class="sub">BELL-TOLLING DUNGEON</span></div>
    <div class="pts">✦ <b>自動戦闘</b>のドット絵ローグライクRPG<br>✦ <b>6人</b>の主人公と<b>15</b>のダンジョン<br>✦ どこまでも登れる<b>天蓋の塔</b></div>
    <div class="heroes">{heroes}</div></body></html>'''
    p2=b.new_page(viewport={'width':1024,'height':500}); p2.set_content(html); p2.wait_for_timeout(600)
    p2.screenshot(path=OUT); b.close()
