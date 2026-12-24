# お知らせ: 広場のボタン・未読の点・一覧の表示・起動後の自動表示（はじめたばかりの人には出さない）
from playwright.sync_api import sync_playwright
import os
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
URL = 'file://' + os.path.join(ROOT, 'index.html') + '?notitle'
fails = []
def check(n, ok, i=''):
    print(('PASS ' if ok else 'FAIL ') + n, '' if ok else i)
    if not ok: fails.append(n)
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 390, 'height': 844}); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(800); ev = pg.evaluate
    n = ev("() => __rogue.NEWS")
    check('お知らせのデータ（id・日付・題・項目）', len(n) >= 1 and all(x.get('id') and x.get('date') and x.get('title') and len(x.get('items', [])) >= 1 for x in n), n[:1])
    check('id が重ならない', len({x['id'] for x in n}) == len(n))
    # はじめたばかり: 自動表示せず既読扱い
    ev("() => { localStorage.removeItem('rogue_news_seen'); G.p.lv = 1; G.tutorial = { done: true }; G._charSelectOpen = false; __rogue.closeModal && __rogue.closeModal(); G.modalOpen = false; __rogue.maybeAutoNews(0); }")
    check('はじめたばかりの人には自動で出さず既読扱い', not ev("() => G.modalOpen") and ev("() => __rogue.newsUnread()") is False)
    # 遊んでいる人で未読: 自動で開く
    ev("() => { localStorage.setItem('rogue_news_seen', 'old'); G.p.lv = 30; G.modalOpen = false; document.getElementById('modal').hidden = true; __rogue.maybeAutoNews(0); }")
    check('新しいお知らせを自動で1回開く', ev("() => G.modalOpen") and 'お知らせ' in pg.locator('#m-sheet').inner_text())
    check('開いたら既読', ev("() => __rogue.newsUnread()") is False)
    ev("() => document.querySelector('[data-act=newsClose]').click()"); pg.wait_for_timeout(200)
    check('閉じられる', not ev("() => G.modalOpen"))
    ev("() => __rogue.maybeAutoNews(0)")
    check('既読なら2回目は出ない', not ev("() => G.modalOpen"))
    # 広場のボタンと未読の点
    ev("() => { localStorage.setItem('rogue_news_seen', 'old'); G.view = 'town'; G.townView = 'plaza'; __rogue.renderAll(); }")
    check('広場の下にお知らせボタン・未読の点', pg.locator('#view-town .news-btn').count() == 1 and pg.locator('#view-town .news-dot').count() == 1)
    pg.locator('#view-town .news-btn').click(); pg.wait_for_timeout(200)
    check('ボタンで一覧が開く（最新の題が出る）', ev("() => G.modalOpen") and n[0]['title'] in pg.locator('#m-sheet').inner_text())
    ev("() => document.querySelector('[data-act=newsClose]').click()"); pg.wait_for_timeout(200)
    check('既読後は点が消える', pg.locator('#view-town .news-dot').count() == 0)
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT: ' + ('FAIL' if fails else 'OK'))
