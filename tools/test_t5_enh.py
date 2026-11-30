import sys
from playwright.sync_api import sync_playwright
F=0
def check(n,c,x=''):
    global F
    print(('PASS ' if c else 'FAIL ')+n, '' if c else x)
    if not c: F+=1
with sync_playwright() as pw:
    b=pw.chromium.launch(); pg=b.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/rogue-demo/index.html?story=1'); pg.wait_for_timeout(1500)
    R="window.__rogue"
    r=pg.evaluate(f"""()=>{{ const R={R}, G=window.G, p=G.p; G.tutorial=null; p.gold=1e9; for(const k in p.stones) p.stones[k]=999; R.SMITH_RULE.on=false;
      const it=R.genItem(R.DIFFS[4],false,'weapon',3,3); p.weapon=it; const n0=R.itemName(it), ic0=R.itemIcon?0:0;
      R.smithUpgrade(it.id); R.smithUpgrade(it.id); R.smithUpgrade(it.id);
      return {{n0, n1:R.itemName(it), star:it.star, tier:it.tier, tierOf:R.tierOf(it), power:R.gearPower(it)}}; }}""")
    check('強化しても母体の名前のまま「+n」が付く', r['n1']==r['n0']+' +3' and r['star']==6 and r['tier']==3, r)
    r=pg.evaluate(f"""()=>{{ const p=window.G.p; return [!!(p.dex.items.weapon_3||p.dex.items.weapon_m3), !!p.dex.items.weapon_6, !!(p.dex.gear&&p.dex.gear.weapon_6)]; }}""")
    check('強化だけでは図鑑・装いは★6を解放しない', r[1]==False and r[2]==False, r)
    r=pg.evaluate(f"""()=>{{ const R={R}, G=window.G, p=G.p; const a=R.genItem(R.DIFFS[4],false,'weapon',6,6); a.roll=p.weapon.roll; a.rarity=p.weapon.rarity; a.prop=p.weapon.prop; a.props=[...(p.weapon.props||[])]; return [R.gearPower(p.weapon), R.gearPower(a)]; }}""")
    check('強化後の数値は同じ★のドロップ装備と同じ', r[0]==r[1], r)
    # 失敗時の下限（母体★より下がらない）
    r=pg.evaluate(f"""()=>{{ const R={R}, G=window.G, p=G.p; R.SMITH_RULE.on=true; R.SMITH_RULE.rate[3]=0; R.SMITH_RULE.rate[4]=0; R.SMITH_RULE.rate[5]=0; R.SMITH_RULE.keep[5]=0;
      const it=R.genItem(R.DIFFS[4],false,'weapon',5,5); p.weapon=it; it.star=6; G.useCharm=false; // 母体5・現在6
      R.setRng(()=>0.99); R.smithUpgrade(it.id); const a=it.star; R.smithUpgrade(it.id); const b2=it.star; R.smithUpgrade(it.id); return [a,b2,it.star]; }}""")
    check('失敗で★が下がっても母体★（5）で止まる', r==[5,5,5] or (r[0]==5 and r[2]==5), r)
    # 旧セーブ（tierなし）: 現在の★が母体になる
    r=pg.evaluate(f"""()=>{{ const R={R}, p=R.G.p; const it=R.genItem(R.DIFFS[4],false,'weapon',4,4); delete it.tier; it.star=6; return R.tierOf(it); }}""")
    check('tierなしの旧装備は現在の★が母体', r==6, r)
    # セーブ往復
    r=pg.evaluate(f"""()=>{{ const R={R}, p=R.G.p; const it=R.genItem(R.DIFFS[4],false,'armor',4,4); p.armor=it; it.star=6; R.save(); const raw=JSON.parse(localStorage.getItem(R.SAVE_KEY)); return [raw.p.armor.star, raw.p.armor.tier]; }}""")
    check('tier がセーブに残る', r==[6,4], r)
    # 画面
    pg.evaluate(f"()=>{{ const G=window.G, R={R}; R.SMITH_RULE.rate[3]=0.97; G.view='town'; G.townView='smith'; R.renderAll(); }}"); pg.wait_for_timeout(300)
    check('鍛冶屋の一覧に「+2」付きの名前が出る', ' +2' in pg.locator('#smith-items').inner_text(), pg.locator('#smith-items').inner_text()[:150])
    check('エラーなし', not errs, errs)
    b.close()
print('RESULT:', 'OK' if F==0 else 'NG'); sys.exit(1 if F else 0)
