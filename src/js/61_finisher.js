/* ================= トドメ演出（ボス撃破の前に出る演出）=================
   仕様: docs/spec_finisher.md ／ データ: data/finishers.js
   playFinisher(def) → 演出の長さ(ms)。出さない場合は 0。 */
// いま戦っているキャラの装備中トドメ演出（未装備＝標準）
function currentFinisher() {
  const p = G.p; if (!p) return FIN_STANDARD;
  const sk = p.skin || 'ruby', g = ensureGacha(p), f = finById(g.fin && g.fin[sk]);
  return f || finBasic(sk);
}
// 戦闘速度が上がるほど短く（x1=100% / x2=75% / x4=55%）
function finScale() { const sp = (G.opts && G.opts.speed) || 1; return sp >= 4 ? 0.55 : sp >= 2 ? 0.75 : 1; }
function finMs(def) { return Math.round((def.big ? 1150 : (def.ms || 720)) * finScale()); }
// host: 演出を重ねる要素（既定は戦闘画面 #arena）。tx,ty: 敵の位置（%）
// カットイン（ペルソナ風）の長さ(秒)。標準にはなし
const FIN_CUT_S = 0.8;
// 今の衣装のキー（★の装いは t3/t4/t5、特別衣装はそのキー、基本は 'base'）。衣装別の専用絵を引くのに使う
function finOutfitKey(sk) { const v = skinSel(sk); return typeof v === 'number' ? (v ? 't' + v : 'base') : String(v); }
function finCutHtml(def) {
  const sk = CHAR_SKINS.find(s => s.id === def.skin); if (!sk) return '';
  const col = (def.parts && def.parts[0] && def.parts[0].col) || '#fff', no = Number(String(def.id).split('_').pop()) || 1;
  const dir = def.cut || ['l', 'r', 'l', 'r', 'd'][(no - 1) % 5], art = typeof FIN_ART === 'object' && (FIN_ART[def.id + '__' + finOutfitKey(sk)] || FIN_ART[def.id]);
  let img = '';
  if (art) img = `<div class="fc-art" style="background-image:url('${art}')"></div>`;
  else { const fr = skinFrames(sk), u = fr.atk || fr.img; img = `<div class="fc-face" style="background-image:url('${u}')"></div>`; }
  return `<div class="fin-cut fc-${dir}${art ? ' fc-hasart' : ''}" style="--c:${col}"><div class="fc-rays"></div>${img}<div class="fc-txt"><small>${esc(sk.name)}</small><b>${esc(def.name)}</b></div></div>`;
}
function playFinisher(def, host, tx, ty) {
  if (!def) return 0;
  const a = host || $('#arena'); if (!a) return 0;
  const cut = !!def.skin, off = cut ? FIN_CUT_S : 0;
  const fk = finScale(), ms = finMs(def) + Math.round(off * 1000 * finScale()), X = tx == null ? 70 : tx, Y = ty == null ? 38 : ty;
  a.querySelectorAll('.fin-layer').forEach(n => n.remove());
  const L = document.createElement('div'); L.className = 'fin-layer' + (def.big ? ' fin-big' : ''); L.style.setProperty('--fk', fk);
  const add = (cls, st, txt, delay) => {
    const e = document.createElement('div'); e.className = cls; if (txt != null) e.textContent = txt;
    Object.keys(st || {}).forEach(k => k.startsWith('--') ? e.style.setProperty(k, st[k]) : (e.style[k] = st[k]));
    e.style.animationDelay = ((delay || 0) * fk + off * fk).toFixed(3) + 's';
    L.appendChild(e); return e;
  };
  if (cut) { const h = document.createElement('div'); h.innerHTML = finCutHtml(def); if (h.firstChild) L.appendChild(h.firstChild); }
  if (def.big) { const e = add('fin-dim', {}); e.style.animationDelay = '0s'; e.style.animationDuration = ((def.big ? 1.15 : 0.8) * fk + off * fk).toFixed(2) + 's'; }
  add('fin-flash', {});
  (def.parts || []).forEach((pt, pi) => {
    const col = pt.col || '#fff', n = pt.n || 1, gl = pt.glyph || '✦', base = pi * 0.12;
    if (pt.k === 'slash') {
      for (let i = 0; i < n; i++) {
        const ang = (i % 2 ? 1 : -1) * (28 + (i * 17) % 22) + (n === 1 ? -20 : 0);
        add('fin-slash', { left: X - 22 + '%', top: Y + (i - (n - 1) / 2) * 3 + '%', '--a': ang + 'deg', '--c': col }, null, base + i * 0.08);
      }
    } else if (pt.k === 'burst') {
      for (let i = 0; i < n; i++) {
        const th = (i / n) * Math.PI * 2 + pi, r = 70 + (i % 3) * 22;
        add('fin-burst', { left: X + '%', top: Y + '%', '--dx': Math.cos(th) * r + 'px', '--dy': Math.sin(th) * r * 0.8 + 'px', '--c': col, fontSize: 16 + (i % 3) * 6 + 'px' }, gl, base + 0.05);
      }
    } else if (pt.k === 'rain') {
      for (let i = 0; i < n; i++) {
        add('fin-rain', { left: X - 24 + ((i * 37) % 48) + '%', top: '-6%', '--ty': (Y + 8 + (i % 4) * 4) + '%', '--c': col, fontSize: 16 + (i % 3) * 5 + 'px' }, gl, base + i * (0.5 / n));
      }
    } else if (pt.k === 'ring') {
      for (let i = 0; i < n; i++) add('fin-ring', { left: X + '%', top: Y + '%', '--c': col }, i === 0 ? gl : '', base + i * 0.14);
    } else if (pt.k === 'pierce') {
      for (let i = 0; i < n; i++) add('fin-pierce', { left: '22%', top: Y + (i - (n - 1) / 2) * 7 + '%', '--c': col, '--len': X - 22 + '%' }, gl, base + i * 0.07);
    } else if (pt.k === 'beam') {
      if (pt.dir === 'v') add('fin-beam fin-beam-v', { left: X - 6 + '%', '--c': col }, null, base);
      else add('fin-beam fin-beam-h', { top: Y - 6 + '%', '--c': col }, null, base);
    } else if (pt.k === 'quake') {
      add('fin-crack', { left: X - 18 + '%', top: Y + 22 + '%', '--c': col }, null, base);
      setTimeout(() => { a.classList.remove('rumble'); void a.offsetWidth; a.classList.add('rumble'); setTimeout(() => a.classList.remove('rumble'), 700 * fk); }, Math.round(off * 1000 * fk));
    }
  });
  if (def.name && !cut && def.id) add('fin-name', {}, def.name, 0.05);
  a.appendChild(L);
  setTimeout(() => L.remove(), ms + 150);
  return ms;
}
// くじ画面の試し見用: 渡した要素の中に1回流す
function previewFinisher(def, host, skin) {
  if (!host || G.headless || isReducedMotion()) return 0;
  return playFinisher(def || finBasic(skin), host, 62, 46);
}
