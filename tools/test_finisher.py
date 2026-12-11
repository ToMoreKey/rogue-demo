#!/usr/bin/env python3
"""トドメ演出: データ・くじ・セーブ・発動条件・オプション"""
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1

DATA = """() => { const R = window.__rogue, fs = R.FINISHERS, sk = ['ruby','stella','silia','chloe','dain','rio'];
  const per = sk.map(s => fs.filter(f => f.skin === s).length);
  const ranks = [0,1,2,3].map(r => fs.filter(f => f.rar === r).length);
  const pool = R.GACHA_POOL.fin.map(l => l.length);
  const kinds = new Set(); fs.forEach(f => f.parts.forEach(p => kinds.add(p.k)));
  return { per, ranks, pool, uniq: new Set(fs.map(f => f.id)).size, total: fs.length, kinds: [...kinds].sort(), std: R.FIN_STANDARD.id === '' }; }"""
KILL = """([kind, tower]) => { const R = window.__rogue; G.tutorial = { done: true }; R.setHeadless(false); R.noTimer(true);
  G.p.cleared = { A: { novice: true } }; G.run = null; R.startRun('A', 'novice'); const run = G.run;
  run.tower = !!tower; run.floor = 3; R.spawnEnemy(kind === 'boss', kind === 'mini'); run.enemy.hp = 0;
  document.querySelectorAll('.fin-layer').forEach(n => n.remove()); run.introUntil = 0;
  R.onKill(); return { layer: !!document.querySelector('.fin-layer'), blockMs: run.introUntil ? run.introUntil - Date.now() : 0 }; }"""
with sync_playwright() as pw:
    b = pw.chromium.launch(); errs = []
    pg = b.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html?notitle'); pg.wait_for_timeout(500)
    d = pg.evaluate(DATA)
    check('6キャラ×5種=30', d['per'] == [5]*6 and d['total'] == 30, d)
    check('ランク内訳 N6/R12/SR6/SSR6', d['ranks'] == [6, 12, 6, 6], d['ranks'])
    check('くじのプールに全て入っている', d['pool'] == [6, 12, 6, 6], d['pool'])
    check('IDが重複しない', d['uniq'] == 30)
    check('部品の種類が想定どおり', d['kinds'] == ['beam', 'burst', 'pierce', 'quake', 'rain', 'ring', 'slash'], d['kinds'])
    check('標準は空ID', d['std'])
    # 発動条件
    r = pg.evaluate("() => { const R = window.__rogue; G.p.skin = 'chloe'; const d = R.currentFinisher(); return [d.id, d.skin, d.name]; }")
    check('何も装備していなくても基本の演出（キャラ別の技名）が使われる', r == ['', 'chloe', '影の一撃'], r)
    pg.evaluate("() => { G.p.skin = 'ruby'; }")
    r = pg.evaluate(KILL, ['boss', False]); check('ボスで発動', r['layer'] and r['blockMs'] > 1500, r)
    r = pg.evaluate(KILL, ['mini', False]); check('10階ごとのボス（ダンジョン）で発動', r['layer'], r)
    r = pg.evaluate(KILL, ['mini', True]); check('塔の中ボス(5階ごと)では出ない', not r['layer'], r)
    r = pg.evaluate(KILL, ['mob', False]); check('雑魚では出ない', not r['layer'], r)
    pg.evaluate("() => { G.opts.finisher = false; }")
    r = pg.evaluate(KILL, ['boss', False]); check('オプションOFFでは出ない', not r['layer'] and r['blockMs'] > 1500, r)
    pg.evaluate("() => { G.opts.finisher = true; }")
    # 装備中の演出が選ばれる／未所持は外れる
    r = pg.evaluate("""() => { const R = window.__rogue, p = G.p, g = R.ensureGacha(p); p.skin = 'stella';
      g.fin.stella = 'fin_stella_3'; const a = R.currentFinisher().id; g.owned['fin:fin_stella_3'] = 1; g.fin.stella = 'fin_stella_3';
      R.ensureGacha(p); const b = R.currentFinisher().id; g.fin.stella = 'fin_ruby_1'; R.ensureGacha(p); return [a, b, g.fin.stella]; }""")
    check('未所持の装備は標準に戻る', r[0] == '', r)
    check('所持していれば装備中が使われる', r[1] == 'fin_stella_3', r)
    check('他キャラの演出は装備できない', r[2] is None, r)
    # カットイン: 標準には無く、装備した演出にはある
    r = pg.evaluate("() => { const R = window.__rogue; document.querySelectorAll('.fin-layer').forEach(n => n.remove()); R.playFinisher(R.currentFinisher()); const a = !!document.querySelector('.fin-cut'); document.querySelectorAll('.fin-layer').forEach(n => n.remove()); R.playFinisher(R.finById('fin_ruby_5')); return [a, !!document.querySelector('.fin-cut'), (document.querySelector('.fc-txt') || {}).textContent]; }")
    check('基本（標準）のトドメ演出にもカットインがある', r[0] is True, r)
    check('装備した演出にはカットインがあり技名が出る', r[1] is True and '星空崩落' in (r[2] or ''), r)
    # 衣装別の専用カットイン絵（登録済みのキャラ: 10着ぶん全部が衣装ごとの絵に切り替わる）
    for cid, only in [('ruby', None), ('stella', None), ('silia', None), ('chloe', 'yukata'), ('dain', None), ('rio', None)]:  # only: まだ絵がない衣装
        r = pg.evaluate("""([cid, only]) => { const KEYS = (cid === 'dain' || cid === 'rio') ? ['t3','t4','t5','swim','gakuran','jinbei'] : ['t3','t4','t5','sailor','blazer','nurse','towel','paleo','yukata','swim']; const R = window.__rogue, def = R.finById('fin_' + cid + '_5'), out = {};
          G.p.skin = cid; const g = R.ensureGacha(G.p);
          const url = h => (/url\\('([^']*)'\\)/.exec(h) || [])[1];
          g.outfit = g.outfit || {};
          for (const k of KEYS) { if (k === only) continue;
            g.outfit[cid] = /^t\\d$/.test(k) ? Number(k[1]) : k;
            out[k] = url(R.finCutHtml(def)) === R.FIN_ART['fin_' + cid + '_5__' + k]; }
          g.outfit[cid] = 0; out.base0 = url(R.finCutHtml(def)) === R.FIN_ART['fin_' + cid + '_5'];
          return out; }""", [cid, only])
        check(cid + 'の全衣装は衣装別の絵・基本は基本の絵', all(r.values()), r)
    # くじ（図鑑の試着画面）のトドメ演出プレビューも、試着中の衣装の絵を使う（保存済みの衣装は変えない）
    r = pg.evaluate("""() => { const R = window.__rogue; G.p.skin = 'ruby'; const g = R.ensureGacha(G.p); g.outfit = { ruby: 0 }; g.owned['fin:fin_ruby_5'] = 1; g.fin.ruby = 'fin_ruby_5';
      R.openGachaCollection('fin'); G._gc.outfit = { ruby: 'yukata' }; G._gc.view = 'ruby';
      const b = document.querySelector('[data-act=gcFinPlay]'); b && b.click(); const a = document.querySelector('#m-sheet .gc-stage.big .fc-art');
      return [!!b, !!a && (a.style.backgroundImage || '').includes(R.FIN_ART['fin_ruby_5__yukata'].slice(60, 200)), g.outfit.ruby]; }""")
    check('くじの試着画面でも試着中の衣装の絵が出る・保存は変わらない', r == [True, True, 0], r)
    # 図鑑: 一度見たカットインが記録され、図鑑のCGタブから見直せる（くじの試し見は記録しない）
    pg.evaluate("() => { const R = window.__rogue; G.p.dex.cuts = {}; G.p.skin = 'ruby'; const g = R.ensureGacha(G.p); g.owned['fin:fin_ruby_5'] = 1; g.fin.ruby = 'fin_ruby_5'; g.outfit = Object.assign(g.outfit || {}, { ruby: 'yukata' }); }")
    r = pg.evaluate("() => Object.keys(G.p.dex.cuts)")
    check('くじの試し見では記録されない', r == [], r)
    pg.evaluate(KILL, ['boss', False])
    r = pg.evaluate("() => Object.keys(G.p.dex.cuts)")
    check('ボス撃破で流れたカットインが記録される（演出×衣装）', r == ['fin_ruby_5|yukata'], r)
    pg.evaluate("() => { const R = window.__rogue; G.run = null; R.openDexModal ? R.openDexModal('cg') : document.querySelector('[data-act=openDex]'); }")
    r = pg.evaluate("""() => { G.dexTab = 'cg'; window.__rogue.dispatchAct ? 0 : 0; const b = document.querySelector('[data-act=finCharView]'); return !!b; }""")
    if not r:
        pg.evaluate("() => { const t = document.querySelector('[data-act=openDex]'); t && t.click(); }")
        pg.evaluate("() => { const t = document.querySelector('[data-act=dexTab][data-tab=cg]'); t && t.click(); }")
    r = pg.evaluate("""() => { const b = document.querySelector('[data-act=finCharView]'); if (!b) return [false]; b.click();
      const v = document.querySelector('#cg-viewer'); return [true, !!v, !!(v && v.querySelector('.fin-cut')), !!(v && v.querySelector('.fc-art'))]; }""")
    r2 = pg.evaluate("""() => { const l = [...document.querySelectorAll('#cg-viewer .fcv-row.lock')];
      return [l.length >= 3, !!l[0] && l[0].textContent.includes('？？？') && l[0].textContent.includes('を装備して'), document.querySelectorAll('#cg-viewer .fcv-row').length > l.length]; }""")
    check('キャラの演出一覧に、未見のものは？？？と解放条件で並ぶ（見たものは選べる）', r2 == [True, True, True], r2)
    check('図鑑CGタブからカットインを見直せる', r == [True, True, True, True], r)
    r = pg.evaluate("""() => { const v = document.querySelector('#cg-viewer'), b = v && v.querySelector('[data-m=still]'); if (!b) return [false]; b.click();
      const bg = v.querySelector('#fcv-stage').style.background || ''; const still = bg.includes('url(') && !v.querySelector('.fin-cut');
      v.querySelector('[data-m=movie]').click(); return [true, still, !!v.querySelector('.fin-cut')]; }""")
    check('カットインの静止画とムービーを切り替えて見られる', r == [True, True, True], r)
    r = pg.evaluate("""() => { const v = document.querySelector('#cg-viewer'), n0 = v.querySelector('#fcv-ttl').textContent, ok = v.querySelectorAll('.fcv-row:not(.lock)').length;
      const g = document.querySelectorAll('.fcv-row').length; v.querySelector('[data-nav="1"]').click(); const n1 = v.querySelector('#fcv-ttl').textContent;
      return [/ruby|ルビィ/.test(n0) || n0.includes('ルビィ'), g >= 3, n1.length > 0 && !!v.querySelector('.fcv-row.on'), v.querySelectorAll('.fcv-row.on').length]; }""")
    check('一覧つきビューア（キャラ別・前へ/次へ）で切り替えられる', r[0] and r[1] and r[2] and r[3] == 1, r)
    r = pg.evaluate("""() => { const v = document.querySelector('#cg-viewer'), b = v.querySelector('[data-close]'); if (!b) return [false]; const r0 = b.getBoundingClientRect(); const vis = r0.bottom <= innerHeight + 1 && r0.top >= 0; b.click(); return [true, vis, !document.querySelector('#cg-viewer'), !document.getElementById('modal').hidden]; }""")
    check('ビューアに「閉じる」ボタンがあり、画面内に見えて、押すとビューアだけ閉じる（図鑑は残る）', r == [True, True, True, True], r)
    pg.evaluate("() => { const v = document.querySelector('#cg-viewer'); v && v.click(); }")
    # くじで引ける・保存して復元できる
    pg.evaluate("""() => { const R = window.__rogue, g = R.ensureGacha(G.p); g.drops = 99999; G.run = null; for (let i = 0; i < 80; i++) R.gachaPull(10, 'fin'); }""")
    n = pg.evaluate("() => Object.keys(window.__rogue.ensureGacha(G.p).owned).filter(k => k.startsWith('fin:')).length")
    check('トドメ演出くじで30種が引ける', n == 30, n)
    pg.evaluate("""() => { const R = window.__rogue, g = R.ensureGacha(G.p); G.p.skin = 'rio'; g.fin.rio = 'fin_rio_5'; G.opts.finisher = false; G.p.dex.cuts = { 'fin_ruby_5|yukata': 1 }; R.save(); }""")
    pg.reload(); pg.wait_for_timeout(600)
    r = pg.evaluate("() => { const g = window.__rogue.ensureGacha(G.p); return [g.fin.rio, G.opts.finisher, Object.keys(g.owned).filter(k => k.startsWith('fin:')).length]; }")
    check('保存して読み込んでも装備・オプション・所持が残る', r == ['fin_rio_5', False, 30], r)
    check('見たカットインの記録も保存・復元される', pg.evaluate("() => Object.keys(G.p.dex.cuts || {})") == ['fin_ruby_5|yukata'])
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT: OK' if F == 0 else f'RESULT: NG ({F})')
raise SystemExit(1 if F else 0)
