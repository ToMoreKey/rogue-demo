/* ================= お知らせ（更新内容の表示） =================
   街の広場の下の「📰 お知らせ」から一覧を開ける。未読があると赤い点。
   新しいお知らせがあれば、起動後に1回だけ自動で開く（はじめたばかりの人には出さず、既読扱いにする）。
   既読は端末ごと（localStorage）に、読んだ最新の id で覚える。 */
const NEWS_SEEN_KEY = 'rogue_news_seen';
function newsSeenId() { try { return localStorage.getItem(NEWS_SEEN_KEY) || ''; } catch (e) { return ''; } }
function newsMarkSeen() { try { if (NEWS.length) localStorage.setItem(NEWS_SEEN_KEY, NEWS[0].id); } catch (e) {} }
function newsUnread() { return NEWS.length > 0 && newsSeenId() !== NEWS[0].id; }
function newsHtml() {
  return `<h2 id="m-title">📰 お知らせ</h2>
    <div class="news-list" style="max-height:60vh;overflow:auto">
      ${NEWS.map((n, i) => `<section class="news-item${i === 0 ? ' latest' : ''}">
        <h3 class="news-h">${esc(n.title)}<small>${esc(n.date.replace(/-/g, '/'))}</small></h3>
        <ul>${n.items.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      </section>`).join('')}
    </div>
    <div class="act"><button class="btn primary" data-act="newsClose">閉じる</button></div>`;
}
function openNews() {
  if (G.headless || !$('#modal')) return;
  $('#m-sheet').innerHTML = newsHtml();
  $('#modal').hidden = false; G.modalOpen = true;
  newsMarkSeen();
  const dot = document.querySelector('.news-dot'); if (dot) dot.remove();
}
// 起動後の自動表示。チュートリアル中・ほかの画面が開いているときは、少し待ってやり直す（最大1分）
function maybeAutoNews(tries) {
  if (G.headless || !newsUnread()) return;
  const p = G.p;
  if (!newsSeenId() && !(p && p.lv > 1)) { newsMarkSeen(); return; }   // はじめたばかり＝更新のお知らせは不要
  const busy = G.modalOpen || G._charSelectOpen || (G.tutorial && !G.tutorial.done) || document.getElementById('title-screen');
  if (busy) { if ((tries | 0) < 12) setTimeout(() => maybeAutoNews((tries | 0) + 1), 5000); return; }
  openNews();
}
function initNews() {
  Object.assign(ACTS, {
    newsOpen() { openNews(); },
    newsClose() { closeModal(); if (G.view === 'town') renderAll(); }
  });
  if (!navigator.webdriver) setTimeout(() => maybeAutoNews(0), 3000);   // 自動テスト中は勝手に開かない（テストは maybeAutoNews を直接呼ぶ）
}
