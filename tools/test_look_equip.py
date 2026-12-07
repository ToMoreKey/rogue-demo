#!/usr/bin/env python3
"""装備欄の「見た目」: 入手済みの衣装・おまけ装備をその場で切り替える（未入手は選べない）"""
import os, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
_dev = os.path.join(tempfile.mkdtemp(), 'index.html')
subprocess.check_call([sys.executable, ROOT + '/tools/build.py', _dev, '--variant', 'dev'], stdout=subprocess.DEVNULL)
BASE = 'file://' + _dev
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--disable-dev-shm-usage']); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE); pg.wait_for_timeout(400)
    pg.evaluate("() => { localStorage.setItem('rogue_tut_done_v1','1'); __rogue.save(); }")
    pg.goto(BASE); pg.wait_for_timeout(700)
    pg.evaluate("""() => { G._titleUp = false; G.run = null; G.tutorial = { done: true }; G._charSelectOpen = false; __rogue.closeModal(); const p = G.p; p.skin = 'ruby'; const g = __rogue.ensureGacha(p);
      g.owned['outfit:o_ruby_swim'] = true; g.owned['outfit:o_ruby_3'] = true; g.owned['cos:c_back_wing'] = true;
      g.outfit.ruby = 0; g.eq.back = null; G.view = 'status'; G.statusTab = 'gear'; G.gearSlot = 'weapon'; __rogue.renderAll(); }""")
    check('見た目のタブがある', pg.locator('[data-act="gearSlot"][data-slot="look"]').count() == 1)
    pg.click('[data-act="gearSlot"][data-slot="look"]'); pg.wait_for_timeout(100)
    check('入手済みの衣装だけ並ぶ', pg.locator('[data-act="lookOutfit"]').count() == 3, pg.locator('[data-act="lookOutfit"]').count())
    check('未入手の衣装は並ばない', pg.locator('[data-act="lookOutfit"][data-tier="nurse"]').count() == 0)
    check('入手済みのおまけ装備が並ぶ', pg.locator('[data-act="lookCos"][data-id="c_back_wing"]').count() == 1)
    pg.click('[data-act="lookOutfit"][data-tier="swim"]'); pg.wait_for_timeout(100)
    r = pg.evaluate("() => ({ o: G.p.gacha.outfit.ruby, tab: G.gearSlot, on: !!document.querySelector('[data-act=lookOutfit][data-tier=swim].on') })")
    check('水着に着替わる（見た目のタブのまま）', r['o'] == 'swim' and r['tab'] == 'look' and r['on'], r)
    pg.click('[data-act="lookOutfit"][data-tier="3"]'); pg.wait_for_timeout(100)
    check('★3の装いに着替わる', pg.evaluate("() => G.p.gacha.outfit.ruby") == 3)
    pg.click('[data-act="lookOutfit"][data-tier="0"]'); pg.wait_for_timeout(100)
    check('基本の装いに戻る', pg.evaluate("() => G.p.gacha.outfit.ruby") == 0)
    pg.click('[data-act="lookCos"][data-id="c_back_wing"]'); pg.wait_for_timeout(100)
    check('おまけ装備（背中）を着る', pg.evaluate("() => G.p.gacha.eq.back") == 'c_back_wing')
    pg.click('[data-act="lookCos"][data-slot="back"][data-id=""]'); pg.wait_for_timeout(100)
    check('おまけ装備を外す', pg.evaluate("() => G.p.gacha.eq.back") is None)
    # 未入手は直接呼んでも反映されない
    pg.evaluate("() => { const d = document.createElement('button'); d.dataset.act = 'lookOutfit'; d.dataset.tier = 'nurse'; document.body.appendChild(d); d.click(); d.remove(); }"); pg.wait_for_timeout(100)
    check('未入手の衣装は反映されない', pg.evaluate("() => G.p.gacha.outfit.ruby") == 0)
    # セーブして読み込み直しても残る
    pg.click('[data-act="lookOutfit"][data-tier="swim"]'); pg.wait_for_timeout(100)
    pg.evaluate("() => __rogue.save()"); pg.goto(BASE); pg.wait_for_timeout(700)
    pg.evaluate("() => { G.tutorial = { done: true }; G._charSelectOpen = false; __rogue.closeModal(); }")
    check('保存後も着替えたまま', pg.evaluate("() => G.p.gacha.outfit.ruby") == 'swim')
    # ほかのタブ（武器）にも戻れる
    pg.evaluate("() => { G.view = 'status'; G.statusTab = 'gear'; G.gearSlot = 'look'; __rogue.renderAll(); }")
    pg.click('[data-act="gearSlot"][data-slot="weapon"]'); pg.wait_for_timeout(100)
    check('武器のタブに戻れる', pg.evaluate("() => G.gearSlot") == 'weapon' and pg.locator('[data-act="equip"]').count() >= 0)
    check('ページエラーなし', not errs, errs[:2])
    b.close()
print('ALL PASS' if F == 0 else 'FAILED'); sys.exit(1 if F else 0)
