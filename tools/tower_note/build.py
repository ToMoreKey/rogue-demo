#!/usr/bin/env python3
"""塔攻略ノート（デバッガー向けの共有HTML）を、ゲームの実データから生成する。
使い方: python3 tools/tower_note/build.py <出力HTML>   ※ index.html（本番ビルド）を読み込んでデータを取り出す"""
import json, os, sys, subprocess
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/tower_note.html'
sha = subprocess.run(['git', '-C', ROOT, 'log', '-1', '--format=%h'], capture_output=True, text=True).stdout.strip()
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page()
    pg.goto('file://' + ROOT + '/index.html?notitle'); pg.wait_for_timeout(600)
    d = pg.evaluate("""() => { const R = __rogue, c = x => JSON.parse(JSON.stringify(x));
      const bands = R.TOWER_CFG.bands.map(b => ({ maxFloor: b.maxFloor > 9999 ? null : b.maxFloor, mobs: b.dIds.map(id => { const d = R.DUNGEONS.find(x => x.id === id); return { id, name: d.name, mobs: d.mobs.map(m => ({ name: m.name, hp: m.hp, atk: m.atk, def: m.def })), boss: { name: d.boss.name, hp: d.boss.hp, atk: d.boss.atk, def: d.boss.def } }; }) }));
      const scale = Array.from({ length: 301 }, (_, i) => i ? R.scaleOf({ tower: true }, i) : 0);
      const sk = {}; for (const [k, v] of Object.entries(R.SK)) sk[k] = { id: v.id, name: v.name, mp: v.mp, ct: v.ct, type: v.type, mult: v.mult, hits: v.hits, turns: v.turns, barrier: v.barrier, hpCost: v.hpCost };
      const trees = {}; for (const id of R.CHAR_IDS) trees[id] = c(R.CHAR_TREES[id]).map(t => ({ id: t.id, base: t.base, at: t.at, name: t.name, icon: t.icon, maxSp: t.maxSp, desc: t.desc, milestones: t.milestones.map(m => ({ sp: m.sp, id: m.id, name: m.name, desc: m.desc })) }));
      const imgs = {}; for (const sk of R.CHAR_SKINS) imgs[sk.id] = sk.img;
      return { imgs, ids: R.CHAR_IDS, meta: c(R.CHAR_CLASS_META), trees, sk, tune: c(R.TUNE), scale,
        tower: { cfg: { basePow: R.TOWER_CFG.basePow, growth: R.TOWER_CFG.growth, growth2: R.TOWER_CFG.growth2, growth2From: R.TOWER_CFG.growth2From, supplyHp: R.TOWER_CFG.supplyHp, supplyMp: R.TOWER_CFG.supplyMp }, bands, bless: c(R.TOWER_BLESSINGS).map(b => ({ id: b.id, cat: b.cat, name: b.name, desc: b.desc })) },
        constants: { lvCap: R.LV_CAP, maxStar: R.MAX_STAR, weaponBase: [0, 6, 12, 20, 32, 50, 80, 125, 190, 280], armorBase: [0, 3, 6, 10, 16, 25, 40, 62, 95, 140], rarity: c(Object.fromEntries(Object.entries(R.RARITY).map(([k, v]) => [k, v.mult]))) } }; }""")
    b.close()
d['version'] = 'v' + '317' + ' ・ ' + sha
tpl = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'template.html'), encoding='utf-8').read()
html = tpl.replace('/*DATA*/', json.dumps(d, ensure_ascii=False, separators=(',', ':')))
open(out, 'w', encoding='utf-8').write(html)
print(out, len(html) // 1024, 'KB')
