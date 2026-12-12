// 衣装ごとの立ち絵・攻撃絵を PNG として書き出す（Gemini に添付する用）。 使い方: node tools/export_outfit_refs.js <キャラID> <出力フォルダ>
const fs = require('fs'), path = require('path');
const [cid, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const rd = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const names = rd('src/data/outfits.js').match(/OUTFIT_SPECIAL = \[[\s\S]*?\n\];/)[0];
const code = rd('src/assets/char_skins.js') + '\n' + rd('src/assets/outfit_images.js') + '\n' + (rd('src/data/skins.js').match(/const TIER_NAMES[\s\S]*?\n\};/) || [''])[0] + '\n' + names + '\nreturn { CHAR_SKINS, OUTFIT_IMG, OUTFIT_SPECIAL, TIER_NAMES: typeof TIER_NAMES!=="undefined"?TIER_NAMES:{} };';
globalThis.Image = function () {}; const R = new Function(code)();
const sk = R.CHAR_SKINS.find(s => s.id === cid), list = [];
const put = (key, label, o) => { for (const k of ['img', 'atk']) { const m = /^data:image\/\w+;base64,(.*)$/.exec(o[k]); fs.writeFileSync(path.join(out, `${cid}_${key}_${k === 'img' ? 'standing' : 'attack'}.webp`), Buffer.from(m[1], 'base64')); } list.push([key, label]); };
for (const t of [3, 4, 5]) if (sk.tiers && sk.tiers[t]) put('t' + t, (R.TIER_NAMES[cid] || {})[t] || t, sk.tiers[t]);
for (const sp of R.OUTFIT_SPECIAL) if (R.OUTFIT_IMG[sp.key + '_' + cid]) put(sp.key, sp.name, R.OUTFIT_IMG[sp.key + '_' + cid]);
console.log(JSON.stringify(list));
