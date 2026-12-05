#!/usr/bin/env python3
"""プライバシーポリシーのリンク: タイトル・オプション・データ・設定の3か所から、公開ページを開く（アプリ版は外部ブラウザ）"""
import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'https://tomorekey.github.io/rogue-demo/privacy.html'
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
STUB = "() => { window.__opens = []; window.open = (u, t) => { window.__opens.push([u, t]); return {}; }; }"
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844})
    pg.goto('file://' + ROOT + '/index.html'); pg.wait_for_timeout(500)
    pg.evaluate("() => { localStorage.setItem('rogue_tut_done_v1','1'); G.p.lv = 5; __rogue.save(); }")
    pg.goto('file://' + ROOT + '/index.html'); pg.wait_for_timeout(800)
    pg.evaluate("() => { G.view = 'town'; G.townView = 'plaza'; __rogue.renderAll(); }")
    pg.locator('[data-act="toTitle"]').click(); pg.wait_for_timeout(1500)
    pg.evaluate(STUB)
    # タイトル（初回起動で出ている）
    has = pg.evaluate("() => !!document.getElementById('ttl-privacy')")
    check('タイトルにプライバシーポリシーのボタンがある', has)
    if has:
        box = pg.evaluate("() => { const a = document.getElementById('ttl-credit').getBoundingClientRect(), c = document.getElementById('ttl-privacy').getBoundingClientRect(); return { aR: a.right, cL: c.left, cR: c.right, w: innerWidth }; }")
        check('クレジットと重ならず、画面内に収まる', box['cL'] >= box['aR'] - 1 and box['cR'] <= box['w'], box)
        pg.screenshot(path='/tmp/claude-0/title_privacy.png')
        pg.click('#ttl-privacy'); pg.wait_for_timeout(200)
        o = pg.evaluate("() => window.__opens")
        check('タイトル: 公開URLを新しいタブで開く（ゲームは始まらない）', o == [[URL, '_blank']] and pg.evaluate("() => !!document.getElementById('title-screen') || G._titleUp"), o)
    # はじめるを押した後（鐘が鳴っている間）は、クレジット・ポリシーを押せない
    pg.goto('file://' + ROOT + '/index.html?bellwait=1'); pg.wait_for_timeout(800)
    pg.evaluate("() => { G.view = 'town'; G.townView = 'plaza'; __rogue.renderAll(); }")
    pg.locator('[data-act="toTitle"]').click(); pg.wait_for_timeout(1500)
    pg.evaluate(STUB)
    pg.click('#ttl-start'); pg.wait_for_timeout(300)
    check('はじめる後は、クレジット・ポリシー・オプションのボタンが無効', pg.evaluate("() => document.getElementById('ttl-credit').disabled && document.getElementById('ttl-privacy').disabled && document.getElementById('ttl-gear').disabled"))
    pg.evaluate("() => { document.getElementById('ttl-credit').dispatchEvent(new MouseEvent('click', { bubbles: true })); document.getElementById('ttl-privacy').dispatchEvent(new MouseEvent('click', { bubbles: true })); document.getElementById('ttl-gear').dispatchEvent(new MouseEvent('click', { bubbles: true })); }"); pg.wait_for_timeout(200)
    check('押しても、クレジット・ポリシー・オプションは開かない', pg.evaluate("() => window.__opens.length === 0 && !document.getElementById('credits-screen') && !document.getElementById('options-screen')"))
    pg.goto('file://' + ROOT + '/index.html'); pg.wait_for_timeout(500)
    pg.evaluate("() => { G.view = 'town'; G.townView = 'plaza'; __rogue.renderAll(); }")
    pg.locator('[data-act="toTitle"]').click(); pg.wait_for_timeout(1500)
    pg.evaluate(STUB)
    # オプション（歯車）
    pg.evaluate("() => { window.__opens = []; document.getElementById('ttl-gear').click(); }"); pg.wait_for_timeout(200)
    check('オプションにボタンがある', pg.evaluate("() => !!document.getElementById('opt-privacy')"))
    pg.evaluate("() => document.getElementById('opt-privacy').click()")
    check('オプション: 公開URLを開く', pg.evaluate("() => window.__opens") == [[URL, '_blank']])
    # データ・設定
    pg.evaluate("() => { const el = document.getElementById('options-screen'); if (el) el.remove(); const t = document.getElementById('title-screen'); if (t) t.remove(); G._titleUp = false; G.tutorial = { done: true }; G.view = 'status'; G.statusTab = 'data'; __rogue.renderAll(); window.__opens = []; }")
    pg.wait_for_timeout(200)
    check('データ・設定にボタンがある', pg.evaluate("() => !!document.querySelector('[data-act=\"openPrivacy\"]')"))
    pg.evaluate("() => document.querySelector('[data-act=\"openPrivacy\"]').click()")
    check('データ・設定: 公開URLを開く', pg.evaluate("() => window.__opens") == [[URL, '_blank']])
    # アプリ版は外部ブラウザ（_system）
    pg.evaluate("() => { window.Capacitor = { isNativePlatform: () => true }; window.__opens = []; }")
    pg.evaluate("() => document.querySelector('[data-act=\"openPrivacy\"]').click()")
    check('アプリ版: 外部ブラウザ（_system）で開く', pg.evaluate("() => window.__opens") == [[URL, '_system']])
    b.close()
print('ALL PASS' if not F else 'FAILED'); sys.exit(1 if F else 0)
