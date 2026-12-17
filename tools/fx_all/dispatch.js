// ---- 振り分け：型名 → どのモジュールで描くか ----
const FX_ALL_MELEE = ['slash', 'slash_multi', 'slash_cross', 'thrust', 'afterimage', 'flurry', 'smash', 'shield_bash', 'poison_cut'];
const FX_ALL_RANGED = ['bolt', 'lightning', 'pillar', 'burst', 'freeze', 'meteor', 'beam', 'arrow', 'arrow_multi', 'arrow_rain', 'arrow_pierce', 'drain'];
function fxAllModFor(arch) {
  if (FX_ALL_MELEE.includes(arch)) return FXA;
  if (FX_ALL_RANGED.includes(arch)) return FXB;
  if (FXD.ARCH[arch]) return FXD;
  return FXC.ARCH[arch] ? FXC : null;
}
const _fxAllTimers = new WeakMap();
// 全モジュールの演出と、敵の反応タイマーを止める
function fxAllStop(layer) {
  if (!layer) return;
  for (const m of [FXA, FXB, FXC, FXD]) { try { m.stop(layer); } catch (e) {} }
  const ts = _fxAllTimers.get(layer);
  if (ts) { ts.forEach(clearTimeout); _fxAllTimers.delete(layer); }
}
// 強さ（1〜5）を消費MPから決める（対応表で指定があればそちら）
function fxAllPower(id, s, fixed) {
  if (fixed) return fixed;
  const mp = (s && s.mp) || 0, ty = s && s.type;
  const th = ty === 'buff' ? [16, 22, 28, 38] : ty === 'heal' ? [12, 30, 45, 60] : [20, 36, 50, 68];
  let p = 1; for (const v of th) if (mp >= v) p++;
  return p;
}
function _fxAllCenter(lr, el) {
  const s = el && (el.querySelector('.spr') || el); if (!s) return null;
  const r = s.getBoundingClientRect(); if (!(r.width > 0)) return null;
  return { x: r.left - lr.left + r.width / 2, y: r.top - lr.top + r.height / 2 };
}
// スキルの演出を再生する。対応表にないスキルは false（従来の演出に任せる）
function fxAllPlay(t, id, hitCount) {
  const m = FX_ALL_MAP[id]; if (!m || !t || !t.layer) return false;
  const [arch, elem, fixedPow, fixedHits] = m;
  const mod = fxAllModFor(arch); if (!mod) return false;
  const s = (typeof SK !== 'undefined' && SK[id]) || null;
  const layer = t.layer;
  fxAllStop(layer);
  const lr = layer.getBoundingClientRect();
  const w = lr.width || 370, h = lr.height || 220;
  const pc = _fxAllCenter(lr, t.fp), ec = _fxAllCenter(lr, t.fe);
  const coords = { fromX: pc ? pc.x : w * 0.25, fromY: pc ? pc.y : h * 0.44, hitX: ec ? ec.x : w * 0.75, hitY: ec ? ec.y : h * 0.44 };
  const power = fxAllPower(id, s, fixedPow);
  const hits = Math.max(1, Math.min(12, fixedHits || hitCount || (s && s.hits) || 1));
  const res = mod.play(layer, t.fe, t.fp, { arch, elem, power, hits, speed: Math.max(1, t.speed || 1), coords });
  layer.style.setProperty('--fx-dur', res.totalMs + 'ms');
  // 型に合わせた効果音（当たる瞬間）と、重さの計測
  if (typeof fxSeSchedule === 'function') fxSeSchedule(fxSePlanFor(arch, elem, power), res.hitTimes, res.totalMs, typeof res.heavyIndex === 'number' ? res.heavyIndex : -1);
  if (typeof fxPerfWatch === 'function') fxPerfWatch(res.totalMs);
  layer.dataset.sig = 'v3:' + arch;
  // 攻撃は当たる瞬間ごとに敵を光らせて揺らす（回復・強化・弱体では敵を光らせない）
  const isAtk = mod !== FXC;
  const hvIdx = typeof res.heavyIndex === 'number' ? res.heavyIndex : -1;
  if (isAtk && t.fe) {
    const fe = t.fe, last = res.hitTimes.length - 1;
    const ts = res.hitTimes.map((ms, i) => setTimeout(() => {
      fe.classList.remove('fx-hit-white', 'fx-shake-sm', 'fx-shake-big'); void fe.offsetWidth;
      fe.classList.add('fx-hit-white', (res.heavy && (hvIdx >= 0 ? i === hvIdx : (i === last || res.hitTimes.length <= 3))) ? 'fx-shake-big' : 'fx-shake-sm');
    }, ms));
    _fxAllTimers.set(layer, ts);
  }
  return true;
}
