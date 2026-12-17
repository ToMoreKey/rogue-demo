#!/usr/bin/env python3
"""エフェクトに合わせた効果音（61_fx_se.js）と、重い端末への軽量版の案内（61_fx_perf.js）"""
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html'); pg.wait_for_timeout(400); ev = pg.evaluate
    ev("() => { G.tutorial={done:true}; G._charSelectOpen=false; G.p.skin='ruby'; G.p.lv=30; G.p.hp=__rogue.maxHp(G.p); __rogue.startRun('A','novice'); G.view='dungeon'; __rogue.renderAll(); G.opts.fx=true; delete G.opts.fxLite; delete G.opts.fxLiteAsked; G.opts.se=true; G._forceReducedMotion=false; __rogue.noTimer(true); }")
    for _ in range(3): ev("() => __rogue.tick()")
    ev("() => { G.run.introUntil=Date.now()+600000; G.run.enemy.hp=G.run.enemy.maxHp=999999; __rogue.renderAll(); }")
    calls = lambda: ev("() => __rogue.Sound.calls.slice()")
    reset = lambda: ev("() => { __rogue.Sound.calls.length = 0; }")
    def play(js, wait):
        reset(); ev("() => { " + js + " }"); pg.wait_for_timeout(wait); return calls()
    c = play("__rogue.playSkillFx('thunder', 2);", 700)
    check('雷撃: 当たる瞬間に雷の音', 'sk_zap' in c, c)
    c = play("__rogue.playSkillFx('fireball', 1);", 700)
    check('ファイアボール: 詠唱の音と、当たる音', 'sk_cast' in c and 'sk_pop' in c and c.index('sk_cast') < c.index('sk_pop'), c)
    c = play("__rogue.playSkillFx('ultima', 1);", 1300)
    check('アルテマ: ための音と爆発の音', c[:1] == ['sk_charge'] and 'sk_boom' in c, c)
    c = play("__rogue.playSkillFx('nightParade', 12);", 1300)
    check('百鬼夜行（12回）: 最大8回に間引き＋最後は大きな音', 1 <= c.count('sk_slash') <= 8 and c[-1] == 'sk_slashH', c)
    c = play("__rogue.playSkillFx('heroAdvent', 1);", 400)
    check('降臨系の強化: 覚醒の音', 'sk_awaken' in c, c)
    c = play("__rogue.playSkillFx('strike', 1);", 500)
    check('強撃: 重い斬撃の音', 'sk_slashH' in c, c)
    for skin, want in [('ruby', 'sk_pop'), ('stella', 'sk_slash'), ('dain', 'sk_smash'), ('rio', 'sk_arrow'), ('silia', 'sk_holy')]:
        c = play(f"G.p.skin='{skin}'; __rogue.playAttackFx();", 450)
        check(f'通常攻撃（{skin}）: {want}', want in c, c)
    # ダメージ数字の攻撃音と二重にならない
    c = play("__rogue.playSkillFx('meteor', 1); __rogue.popDamage('enemy', '10', '');", 50)
    check('エフェクトの音を鳴らしている間は、ダメージ数字の攻撃音を出さない', 'atk' not in c, c)
    c = play("__rogue.popDamage('enemy', '10', 'crit');", 30)
    check('会心の音はそのまま', 'crit' in c, c)
    pg.wait_for_timeout(1300)
    c = play("__rogue.popDamage('enemy', '10', '');", 30)
    check('エフェクトが終われば、ダメージ数字の攻撃音に戻る', 'atk' in c, c)
    # 軽量版・なし: 従来どおり
    c = play("__rogue.ACTS.fxMode({ v: 'lite' }); __rogue.playSkillFx('thunder', 2); G.p.skin='ruby'; __rogue.playAttackFx();", 700)
    check('軽量版: エフェクト用の音は鳴らさない', not [x for x in c if x.startswith('sk_')], c)
    c = play("__rogue.popDamage('enemy', '10', '');", 30)
    check('軽量版: ダメージ数字の攻撃音は鳴る', 'atk' in c, c)
    ev("() => __rogue.ACTS.fxMode({ v: 'full' })")
    # 重さの判定: 速い端末では聞かない
    ev("() => { const P = __rogue.FX_PERF; P.samples.length = 0; P.effects = 3; for (let i = 0; i < 240; i++) __rogue.fxPerfFeed(17); }")
    check('60fps では軽量版を案内しない', ev("() => !G.modalOpen && !G.opts.fxLiteAsked"))
    ev("() => { const P = __rogue.FX_PERF; P.samples.length = 0; P.effects = 2; for (let i = 0; i < 240; i++) __rogue.fxPerfFeed(50); }")
    check('エフェクトを3回見るまでは聞かない', ev("() => !G.modalOpen"))
    ev("() => { const P = __rogue.FX_PERF; P.samples.length = 0; P.effects = 3; for (let i = 0; i < 240; i++) __rogue.fxPerfFeed(50); }")
    check('20fps が続くと「軽量版にしますか？」を出す', ev("() => G.modalOpen && !!document.querySelector('[data-act=fxPerfLite]')"))
    check('聞いたことがセーブに残る', ev("() => JSON.parse(localStorage.getItem(__rogue.SAVE_KEY)).opts.fxLiteAsked") is True)
    pg.click('[data-act=fxPerfLite]'); pg.wait_for_timeout(100)
    check('「軽量版にする」で軽量版になり、戦闘が再開できる', ev("() => __rogue.fxModeOf()") == 'lite' and ev("() => !G.modalOpen"))
    ev("() => { __rogue.ACTS.fxMode({ v: 'full' }); const P = __rogue.FX_PERF; P.samples.length = 0; P.effects = 3; for (let i = 0; i < 240; i++) __rogue.fxPerfFeed(50); }")
    check('一度聞いたら、もう聞かない', ev("() => !G.modalOpen"))
    # 「このまま」
    ev("() => { delete G.opts.fxLiteAsked; const P = __rogue.FX_PERF; P.samples.length = 0; P.effects = 3; for (let i = 0; i < 240; i++) __rogue.fxPerfFeed(50); }")
    pg.click('[data-act=fxPerfKeep]'); pg.wait_for_timeout(100)
    check('「このまま」で通常版のまま', ev("() => __rogue.fxModeOf()") == 'full' and ev("() => !G.modalOpen && G.opts.fxLiteAsked === true"))
    # モーダルが開いているときは後回し
    ev("() => { delete G.opts.fxLiteAsked; G.modalOpen = true; const P = __rogue.FX_PERF; P.samples.length = 0; P.effects = 3; for (let i = 0; i < 240; i++) __rogue.fxPerfFeed(50); }")
    check('ほかの画面が開いているときは後回し', ev("() => __rogue.FX_PERF.pending && document.getElementById('modal').hidden"))
    ev("() => { G.modalOpen = false; __rogue.playSkillFx('meteor', 1); }"); pg.wait_for_timeout(50)
    check('次のエフェクトのときに聞く', ev("() => !document.getElementById('modal').hidden && !!document.querySelector('[data-act=fxPerfLite]')"))
    ev("() => __rogue.ACTS.fxPerfKeep()")
    check('エラーなし', not errs, errs[:3])
    b.close()
print('RESULT: OK' if F == 0 else f'RESULT: NG ({F})')
