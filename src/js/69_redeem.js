/* ================= 解除コード（テスターへのお礼：4倍速） =================
   形式 XXXXX-XXXXX（32種の文字）。前5文字＝通し番号(25bit)、後5文字＝検査値＝SHA-256(秘密 + ':' + 番号の5文字) の先頭25bit。
   秘密はリポジトリに入れない（Android ビルド時に GitHub シークレット UNLOCK_CODE_SECRET を埋め込む）。未置換のまま・ウェブ版では機能しない。
   テスト版（dev）は固定のテスト用秘密を使う（tools/make_codes.py --dev で作るコードで確認できる）。 */
const REDEEM_CFG = {
  secret: IS_DEV_BUILD ? 'dev-test-secret' : '__UNLOCK_CODE_SECRET__',
  alphabet: '23456789ABCDEFGHJKLMNPQRSTUVWXYZ',
  maxFail: 5, lockSec: 60, failKey: 'rogue_redeem_fail_v1'
};
function sha256Bytes(str) {   // 純JSのSHA-256（ASCII文字列用）。戻り値: 32バイトの配列
  const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  const H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const b = []; for (let i = 0; i < str.length; i++) b.push(str.charCodeAt(i) & 0xff);
  const bitLen = b.length * 8; b.push(0x80); while (b.length % 64 !== 56) b.push(0);
  for (let i = 7; i >= 0; i--) b.push(i >= 4 ? 0 : (bitLen >>> (i * 8)) & 0xff);
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < b.length; off += 64) {
    const w = new Array(64);
    for (let i = 0; i < 16; i++) w[i] = (b[off + i * 4] << 24) | (b[off + i * 4 + 1] << 16) | (b[off + i * 4 + 2] << 8) | b[off + i * 4 + 3];
    for (let i = 16; i < 64; i++) { const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10); w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0; }
    let [a, bb, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25), ch = (e & f) ^ (~e & g), t1 = (h + S1 + ch + K[i] + w[i]) | 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22), mj = (a & bb) ^ (a & c) ^ (bb & c), t2 = (S0 + mj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + bb) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0; H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  const out = []; for (const x of H) out.push((x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255); return out;
}
function redeemTag(idStr) {   // 番号の5文字 → 検査値の5文字
  const d = sha256Bytes(REDEEM_CFG.secret + ':' + idStr), v = (((d[0] << 24) | (d[1] << 16) | (d[2] << 8) | d[3]) >>> 7);   // 先頭25bit
  let s = ''; for (let i = 4; i >= 0; i--) s += REDEEM_CFG.alphabet[(v >>> (i * 5)) & 31]; return s;
}
function redeemNormalize(input) { return String(input || '').toUpperCase().split('').filter(ch => REDEEM_CFG.alphabet.includes(ch)).join(''); }
function redeemVerify(input) {
  if (String(REDEEM_CFG.secret).startsWith('__')) return false;   // 秘密が未設定のビルドでは常に拒否
  const s = redeemNormalize(input); if (s.length !== 10) return false;
  return redeemTag(s.slice(0, 5)) === s.slice(5);
}
function redeemEnabled() { return monetMode() !== 'free' && !String(REDEEM_CFG.secret).startsWith('__'); }
// 連続失敗のロック（再起動しても残る）
function redeemFailState() { try { const o = JSON.parse(localStorage.getItem(REDEEM_CFG.failKey) || '{}'); return { n: Math.max(0, Math.floor(o.n) || 0), until: Number(o.until) || 0 }; } catch (e) { return { n: 0, until: 0 }; } }
function redeemFailSave(o) { try { localStorage.setItem(REDEEM_CFG.failKey, JSON.stringify(o)); } catch (e) {} }
function redeemLockLeft(now) { const f = redeemFailState(); return f.until > (now || Date.now()) ? Math.ceil((f.until - (now || Date.now())) / 1000) : 0; }
// 入力されたコードを試す。戻り値: 'ok' | 'owned' | 'bad' | 'locked' | 'off'
function redeemTry(input, now) {
  now = now || Date.now();
  if (!redeemEnabled() || !G.p) return 'off';
  if (redeemLockLeft(now) > 0) return 'locked';
  if (!redeemVerify(input)) {
    const f = redeemFailState(); f.n++;
    if (f.n >= REDEEM_CFG.maxFail) { f.n = 0; f.until = now + REDEEM_CFG.lockSec * 1000; }
    redeemFailSave(f); return redeemLockLeft(now) > 0 ? 'locked' : 'bad';
  }
  redeemFailSave({ n: 0, until: 0 });
  if (ownsIap('speed4')) return 'owned';
  ensureIap(G.p).iap.speed4 = true; save(); return 'ok';
}
function redeemPanelHtml() {
  if (!redeemEnabled()) return '';
  return `<div style="margin-top:12px;padding-top:10px;border-top:1px solid #2b3245">
        <h3 class="set-h">🎁 コード入力</h3>
        <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
          <input id="redeem-input" type="text" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="14" placeholder="XXXXX-XXXXX" style="flex:1;min-width:140px;padding:8px;border-radius:8px;border:1px solid #2b3245;background:#0d1220;color:inherit;font-size:15px;letter-spacing:1px">
          <button class="btn small" data-act="redeemSubmit">使う</button>
        </div>
        <p class="sub" style="margin:6px 0 0;font-size:11px">テスターの方にお送りした「4倍速の解除コード」を入力します。${ownsIap('speed4') ? '（4倍速は解除済みです）' : ''}</p>
      </div>`;
}
