/* ================= 重い端末に「軽量版」を案内する =================
 * 通常版のエフェクトを再生している間だけ、画面の描画間隔を測る。直近の平均が 30fps を下回ったら、
 * 一度だけ「軽量版にしますか？」と聞く（答えはセーブに残り、二度と聞かない）。
 * 戦闘中はモーダルを開くと戦闘が一時停止し、閉じると再開する。開けないときは次の機会に回す。 */
const FX_PERF = { samples: [], effects: 0, raf: 0, until: 0, last: 0, pending: false, MIN_FRAMES: 180, MAX_FRAMES: 240, FPS_LIMIT: 30, MIN_EFFECTS: 3 };
function fxPerfActive() { return !(G.headless || (G.opts && G.opts.fxLiteAsked) || !isFxEnabled() || isFxLite()); }
// 通常版のエフェクトを再生したときに呼ぶ（ms = エフェクトの長さ）
function fxPerfWatch(ms) {
  if (!fxPerfActive()) return;
  if (FX_PERF.pending) { fxPerfAsk(); return; }
  FX_PERF.effects++;
  const now = performance.now();
  FX_PERF.until = Math.max(FX_PERF.until, now + (ms || 0));
  if (!FX_PERF.raf) { FX_PERF.last = 0; FX_PERF.raf = requestAnimationFrame(fxPerfTick); }
}
function fxPerfTick(now) {
  FX_PERF.raf = 0;
  if (document.hidden) { FX_PERF.last = 0; return; }   // 裏に回っているときは測らない
  if (FX_PERF.last) fxPerfFeed(now - FX_PERF.last);
  FX_PERF.last = now;
  if (now < FX_PERF.until) FX_PERF.raf = requestAnimationFrame(fxPerfTick); else FX_PERF.last = 0;
}
// 1フレームの間隔（ms）を記録して判定する
function fxPerfFeed(dt) {
  if (!(dt > 0) || dt > 1000) return;
  const s = FX_PERF.samples; s.push(dt); if (s.length > FX_PERF.MAX_FRAMES) s.shift();
  if (s.length < FX_PERF.MIN_FRAMES || FX_PERF.effects < FX_PERF.MIN_EFFECTS || !fxPerfActive()) return;
  const avg = s.reduce((a, b) => a + b, 0) / s.length;
  if (1000 / avg < FX_PERF.FPS_LIMIT) { FX_PERF.pending = true; fxPerfAsk(); }
}
function fxPerfAsk() {
  if (!fxPerfActive()) { FX_PERF.pending = false; return; }
  if (G.modalOpen || G._charSelectOpen || G._storyUp || !document.getElementById('modal')) return;   // 次の機会に
  FX_PERF.pending = false; G.opts.fxLiteAsked = true; try { save(); } catch (e) {}
  $('#m-sheet').innerHTML = `
    <h2 id="m-title">エフェクトが重いようです</h2>
    <p class="sub" style="margin:0 0 10px">この端末では、エフェクトの表示で動きが重くなっています。「軽量版」に切り替えると、動きが軽くなります。</p>
    <p class="sub" style="margin:0 0 12px;font-size:11px">あとから「ステータス › データ › 表示」で変えられます。</p>
    <div class="act" style="gap:8px"><button class="btn primary" data-act="fxPerfLite">軽量版にする</button><button class="btn" data-act="fxPerfKeep">このまま</button></div>`;
  $('#modal').hidden = false; G.modalOpen = true;
}
Object.assign(ACTS, {
  fxPerfLite() { closeModal(); ACTS.fxMode({ v: 'lite' }); toast('戦闘エフェクトを軽量版にしました'); },
  fxPerfKeep() { closeModal(); }
});
