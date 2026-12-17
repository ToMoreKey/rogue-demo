/* ================= エフェクトに合わせた効果音（通常版のエフェクトのときだけ） =================
 * エフェクトの型ごとに音を選び、当たる瞬間（hitTimes）に鳴らす。発動の瞬間に鳴る音（ため・詠唱・弓を引く音）もある。
 * 鳴らしている間は、ダメージ数字の「攻撃音（atk）」を止めて二重にならないようにする（会心の音はそのまま）。
 * 軽量版・なし・動きを減らす設定では、従来どおりダメージ数字の音だけ。 */
const _fxSeTimers = [];
function fxSeClear() { _fxSeTimers.splice(0).forEach(clearTimeout); }
// 型・属性・強さ → { start: 発動時の音, hit: 当たる音, heavy: 最後の大きな一撃の音 }
function fxSePlanFor(arch, elem, power) {
  const strong = (power || 1) >= 4;
  const elemHit = { fire: 'sk_boom', ice: 'sk_ice', thunder: 'sk_zap', holy: 'sk_holy', dark: 'sk_dark' };
  switch (arch) {
    case 'slash': case 'slash_cross': return { hit: strong ? 'sk_slashH' : 'sk_slash' };
    case 'slash_multi': case 'afterimage': case 'flurry': case 'poison_cut': return { hit: 'sk_slash' };
    case 'thrust': return { hit: 'sk_thrust' };
    case 'smash': case 'shield_bash': return { hit: 'sk_smash' };
    case 'bolt': case 'drain': return { start: 'sk_cast', hit: elemHit[elem] === 'sk_boom' ? 'sk_pop' : (elemHit[elem] || 'sk_pop') };
    case 'lightning': return { hit: 'sk_zap' };
    case 'pillar': return { hit: elem === 'fire' ? 'sk_boom' : elem === 'dark' ? 'sk_dark' : 'sk_holy' };
    case 'burst': case 'meteor': return { hit: elem === 'holy' ? 'sk_holy' : 'sk_boom' };
    case 'freeze': return { hit: 'sk_ice' };
    case 'beam': return { start: 'sk_beam', hit: 'sk_pop' };
    case 'arrow': case 'arrow_multi': return { start: 'sk_bow', hit: 'sk_arrow' };
    case 'arrow_rain': return { hit: 'sk_arrow' };
    case 'arrow_pierce': return { start: 'sk_bow', hit: 'sk_thrust' };
    // 大技: ためで鳴らし、最後の一撃を大きく
    case 'ult_cleave': return { start: 'sk_charge', hit: 'sk_slashH', heavy: 'sk_boom' };
    case 'ult_blades': return { start: 'sk_charge', hit: 'sk_thrust', heavy: 'sk_boom' };
    case 'ult_storm': return { start: 'sk_charge', hit: 'sk_slash', heavy: 'sk_slashH' };
    case 'ult_sigil': return { start: 'sk_charge', hit: elemHit[elem] || 'sk_holy', heavy: 'sk_boom' };
    case 'ult_void': case 'ult_nova': case 'ult_meteor_swarm': return { start: 'sk_charge', hit: 'sk_boom', heavy: 'sk_boom' };
    case 'ult_genesis': return { start: 'sk_charge', hit: 'sk_holy', heavy: 'sk_boom' };
    case 'ult_arrow_storm': return { start: 'sk_charge', hit: 'sk_arrow', heavy: 'sk_boom' };
    case 'ult_giant_hammer': return { start: 'sk_charge', hit: 'sk_smash', heavy: 'sk_boom' };
    // 回復・強化は既存の音（heal / buff）に、上位のものだけ重ねる
    case 'heal_revive': case 'heal_halo': case 'buff_awaken': return { start: 'sk_awaken', noHit: true };
  }
  return null;
}
// 通常攻撃（キャラの武器）と強撃
const FX_SE_ATTACK = {
  attack_sword: { hit: 'sk_slash' }, attack_wand: { start: 'sk_cast', hit: 'sk_pop' }, attack_pray: { hit: 'sk_holy' },
  attack_dagger: { hit: 'sk_slash' }, attack_hammer: { hit: 'sk_smash' }, attack_bow: { start: 'sk_bow', hit: 'sk_arrow' },
  strike: { hit: 'sk_slashH' }
};
// 計画どおりに鳴らす。hitTimes が多いとき（乱舞など）は最大8回に間引く（最後の一撃は必ず鳴らす）
function fxSeSchedule(plan, hitTimes, totalMs, heavyIdx) {
  if (!plan || (typeof G !== 'undefined' && G.headless)) return;
  fxSeClear();
  const ts = (hitTimes || []).slice(0, 12), n = ts.length;
  if (!plan.noHit && n) G._fxSeUntil = Date.now() + (totalMs || 0) + 200;
  if (plan.start) Sound.play(plan.start);
  if (plan.noHit) return;
  const step = n > 8 ? Math.ceil(n / 8) : 1;
  ts.forEach((ms, i) => {
    if (i % step && i !== n - 1) return;
    const name = (plan.heavy && i === (heavyIdx >= 0 ? heavyIdx : n - 1)) ? plan.heavy : plan.hit;
    _fxSeTimers.push(setTimeout(() => Sound.play(name), Math.max(0, ms)));
  });
}
