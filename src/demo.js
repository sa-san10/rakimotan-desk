// デモモード（録画用）：約 1 分、カメラとふたりが自分で動いて、かわいい所を順に見せる。
// 台本の時刻は「小節」で書く。BGM（138 BPM・4 拍子）のいちばん最初の音が 0 で、1 小節は約 1.74 秒。カットは小節か半小節の頭で切りかえる
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, RAD = Math.PI / 180;
const LEAD = 0.295, BAR = 240 / 138, T = (b) => Math.max(0, LEAD + b * BAR);

/* ---------- 台本 ---------- */
// カメラ：c＝見る点、az・el＝そこから見た よこ・たての角度（度）、w・h＝画面に入れたい広さ、k＝はなれ具合。[始め, 終わり] と書くと、そのあいだをゆっくり動く。P＝縦長の画面のときの上書き
const script = (this_, A, tall) => {
  const cuts = [], cues = [], caps = [], hands = [], runs = [], voices = [], said = [], { D, sfx, os } = A, { raki, nyamu } = D;
  const cut = (b, o) => (!o.only || o.only === (tall ? 'P' : 'L')) && cuts.push({ t: b < 0 ? 0 : T(b), ...o, ...(tall ? o.P : null) });
  const cue = (b, f, s = 0) => cues.push({ t: T(b) + s, f }), during = (a, b, f, s = 0) => runs.push({ a: T(a) + s, b: T(b), f });
  const talk = (b, who, id, list, s = 0.04) => { const n = `${who}_${id}`, t = T(b) + s; voices.push(n); said.push([n, t, t + A.voiceLen(n)]); cues.push({ t, f: () => A.say(who, id) }); for (const [at, text] of list) caps.push({ t: t + at, who, text, n }); caps.push({ t: t + A.voiceLen(n) + 0.22, end: t + A.voiceLen(n), text: '', n }); };
  const hand = (a, b, o) => hands.push({ a: T(a), b: T(b), size: 13, from: [16, 20], ...o, hits: (o.hits || []).map(([q, s]) => T(q) + s) }); // きみの手。hits＝おす時刻
  const on = (o, y = 0, x = 0, z = 0) => { const p = o.getWorldPosition(V()); return [p.x + x, p.y + y, p.z + z]; }, pose = (d, e, m, p, act, sec = 3) => { d.feel(e, m, sec, p); if (act) d.play(act); };

  // 1. 夜の机。電気、ぱちっ！
  cut(-1, { c: [-1.35, 2.35, 0.8], az: [-17, -12], el: [11, 9], w: 11.4, h: 7.2, k: [1, 0.93], P: { c: [-3.15, 3.15, 1], w: 7.2, h: 9.5, az: [-4, 0], el: [12, 10] } });
  hand(-0.05, 1.75, { at: () => A.lampHead(), hits: [[1, 0]], from: [-6, 34] });
  talk(1, 'raki', 'lamp', [[0, '電気 ぱちっ！']], -0.52); cue(1, () => { this_.night = 0; A.lamp(true); });
  // 2. ごあいさつ
  cut(2, { c: [-2.5, 2.75, 2.5], az: [15, 10], el: [1, 3], w: 4.8, h: 5.3, P: { w: 3.5 } });
  cut(3, { c: [-2.62, 3.5, 2.45], az: [-17, -12], el: 4, w: 2.7, h: 2.35, k: [1.03, 0.97], P: { w: 2.1 } });
  talk(2, 'raki', 'hello', [[0, 'らきもーーーっ！！！'], [1.72, 'ここにいるの！']]); cue(2, () => A.spark('raki', 34), 0.08);
  cut(4, { c: [-0.86, 2.3, 2.55], az: [-13, -7], el: 4, w: 4.0, h: 4.3, P: { w: 3.0 } });
  cut(5.5, { c: [-0.86, 3.24, 2.6], az: [19, 13], el: 2, w: 2.5, h: 2.1, k: [1.03, 0.96], P: { w: 2.1 } });
  talk(4, 'nyamu', 'hello', [[0, '呼ばれてないけど 手伝いに来たにゃ！'], [2.6, 'わたしがいれば 大丈夫だにゃ！']]);
  // 3. なでなで
  cut(7, { c: [-2.6, 3.84, 2.45], az: [9, 5], el: 5, w: 3.4, h: 2.95, P: { w: 2.6 } });
  cut(8.25, { c: [-2.63, 3.93, 2.45], az: [-15, -10], el: 3, w: 2.5, h: 2.3, k: [1.02, 0.95], P: { w: 2.0 } });
  hand(7, 9.48, { at: () => A.crown('raki'), pat: true, size: 21, from: [34, -24] });
  talk(7, 'raki', 'head', [[0, 'えへへ……なでなで'], [2.06, 'メモリが ぽかぽかするの～']]); cue(7, () => sfx.squish(), 0.3); cue(7, () => A.spark('raki', 12, 0.6), 0.5); cue(8.25, () => { sfx.squish(); A.spark('raki', 14, 0.6); }, 0.1);
  // 4. 肉球
  cut(9.5, { c: [-0.95, 3.05, 2.65], az: [-11, -6], el: 2, w: 2.9, h: 2.6, P: { w: 2.3 } });
  cut(10.75, { c: [-0.95, 3.4, 2.6], az: [13, 9], el: 2, w: 2.2, h: 1.85, k: [1.02, 0.96], P: { w: 2.0 } });
  hand(9.5, 10.62, { at: () => A.paw(), hits: [[9.5, 0.45], [9.5, 0.85], [9.5, 1.25]], size: 15 });
  talk(9.5, 'nyamu', 'paw', [[0, '肉球 ぷにぷにだにゃ！'], [2.06, '特別だにゃ！']]); for (const s of [0.45, 0.85, 1.25]) cue(9.5, () => { sfx.squish(); nyamu.spring.v += 2.5; }, s);
  // 5. 腰の ▶ で再起動
  cut(11.5, { c: [-2.55, 3.1, 2.55], az: [9, 6], el: 3, w: 3.0, h: 2.6, k: [1.05, 0.93], P: { w: 2.4 } });
  cut(12.5, { c: [-1.75, 2.6, 2.2], az: [-25, -19], el: 4, w: 6.4, h: 5.2, P: { c: [-2.4, 2.6, 2.4], w: 3.7 } });
  talk(11.5, 'raki', 'reboot', [[0, '再生ボタン ぽちっ！'], [2.25, '……らきもたん 再起動なのです！']]); cue(11.5, () => { sfx.click(); sfx.glitch(); A.spark('raki', 26); os.boot(); }, 0.04 + 1.42); cue(12.5, () => pose(nyamu, 'star', 'o', 'peek', 'jolt', 2.4), 0.35);
  // 6. パソコンで、おえかき
  cut(14.25, { c: on(A.screen, -0.06, -0.08), az: [-9, -5], el: [4, 3], w: 4.3, h: 3.35, k: [0.97, 1.05], P: { w: 3.8 } });
  talk(14.25, 'raki', 'paint', [[0, 'なにを 描いてくれるの？'], [1.76, 'わくわく！']]);
  { const list = picture(); let n = 0, app = null; cue(14.25, () => { os.state = 'on'; os.launch(1); app = os.app; app.g = blank(); n = 0; os.cur = [270, 230]; os.showCursor = true; }, -0.3);
    during(14.25, 15.85, (u) => { const m = Math.round(clamp(u * 1.08, 0, 1) * list.length); if (!app || os.app !== app) return; while (n < m) { const [r, c, k] = list[n++]; app.g[r][c] = app.col = k; os.cur = os.cur.map((v, i) => v + ([41 + c * 10, 65 + r * 10][i] - v) * 0.2); } os.dirty = true; });
    cue(15.85, () => { sfx.star(); os.showCursor = false; os.dirty = true; }); }
  // 7. ちびキャラに、ぽんっ！
  cut(16.25, { c: [-1.8, 2.38, 2.5], az: [-3, 1], el: 4, w: 5.0, h: 5.1, P: { w: 3.9 } });
  talk(16.25, 'raki', 'chibi', [[0, 'ぽんっ！'], [0.8, 'ちびらきもたんなのです！']], 0.36); cue(16.25, () => { sfx.puff(); raki.chibi = 1; A.spark('raki', 30); }, 0.4); cue(16.25, () => { sfx.puff(); nyamu.chibi = 1; A.spark('nyamu', 30); pose(nyamu, 'wide', 'o', 'open', 'jolt', 2); }, 0.66);
  cut(18, { c: [-0.93, 2.25, 2.58], az: [12, 7], el: 3, w: 3.7, h: 3.7, P: { w: 2.8 } });
  cut(19.25, { c: [-0.95, 2.88, 2.6], az: [-14, -9], el: 2, w: 2.5, h: 2.15, k: [1.02, 0.96], P: { w: 2.2 } });
  talk(18, 'nyamu', 'chibi', [[0, 'ちぢんだにゃ！？'], [1.38, '……でも かわいさは 二倍だにゃ！']]);
  // 8. スノードームの、四角い雪
  cut(20.25, { c: on(A.globe, 1.22), az: [-19, -11], el: 7, w: 4.0, h: 3.5, k: [1, 0.94], P: { w: 3.0 } });
  hand(20.25, 21.22, { at: () => V(...on(A.globe, 2.0, 0, 0.9)), hits: [[20.25, 0.42]], size: 15 }); cue(20.25, () => A.snow(), 0.42);
  cut(21.25, { c: [-1.95, 2.35, 2.5], az: [-22, -16], el: 1, w: 5.4, h: 4.7, P: { w: 3.8 } });
  talk(20.25, 'raki', 'snow', [[0, 'わぁ～！ ゆきだ！'], [2.1, 'しかくい ゆきなのです！']], 0.55); cue(21.25, () => pose(nyamu, 'star', 'o', 'peek', null, 2.4));
  cut(22.75, { c: [-0.98, 2.6, 2.58], az: [15, 9], el: 3, w: 3.1, h: 2.8, k: [1.03, 0.95], P: { w: 2.4 } });
  talk(22.75, 'nyamu', 'snow', [[0, 'さ 寒くないにゃ！'], [1.68, 'ふるえてるのは 仕様だにゃ！']]);
  // 9. 星のペットに、ごはん
  cut(24.75, { c: on(A.pet, 0.42, 0.06), az: [9, 3], el: [23, 19], w: 1.62, h: 1.4, k: [1, 0.94], P: { w: 1.25 } });
  hand(24.75, 25.72, { at: () => A.pet.userData.L.getWorldPosition(V()), hits: [[24.75, 0.35]], size: 15 }); cue(24.75, () => A.feed(), 0.35);
  cut(25.75, { c: [-2.62, 3.05, 2.5], az: [12, 7], el: 2, w: 2.5, h: 2.1, k: [1.02, 0.96], P: { w: 2.1 } });
  talk(24.75, 'raki', 'food', [[0, 'もぐもぐしてる～！'], [1.5, 'かわいい～！']], 0.12);
  // 10. 机の上のいろいろ（半小節ずつ）
  cut(26.5, { c: on(A.pad, 0.36), az: [-16, -11], el: 27, w: 2.6, h: 1.75, P: { w: 2.2 } }); cue(26.5, () => A.kick('pad'), 0.03);
  cut(27, { c: on(A.gd.handy, 0.12), az: [15, 19], el: 50, w: 2.4, h: 1.7, P: { w: 2.1 } }); cue(27, () => A.kick('handy'), 0.03);
  cut(27.5, { c: on(A.gd.capsule, 0.28, 0.02), az: [-20, -15], el: 25, w: 1.7, h: 1.25, P: { w: 1.4 } }); cue(27.5, () => A.kick('capsule'), 0.03);
  cut(28, { c: on(A.cds, 0.3), az: [31, 36], el: 37, w: 2.7, h: 1.95, P: { w: 2.2 } }); cue(28, () => A.kick('cd'), 0.03);
  cut(28.5, { c: [3.42, 5.95, -10], az: [-3, 1], el: 5, w: 8.2, h: 3.7, P: { c: [1.9, 5.9, -10], w: 4.2 } }); A.plush.forEach((o, i) => cue(28.5 + i * 0.25, () => A.hop(o), 0.02));
  // 11. 絵本
  cut(29.5, { c: [-1.83, 1.78, 4.2], az: [-3, 2], el: [20, 18], w: 4.9, h: 4.85, k: [1.02, 0.95], near: 0, look: (w, t) => (t > T(31) ? A.book([0, 1.35, 1.2]) : null), P: { w: 3.6 } });
  cue(29.5, () => A.openTale(), -0.75); cue(31.1, () => A.reader.next()); cue(31.72, () => A.reader.next());
  talk(29.5, 'raki', 'bk_tale', [[0, '絵本 読んであげるね！'], [2.04, 'はじまり はじまり～！']], 0.12);
  // 12. はい、ぱしゃ！（写真の中はちびのまま。もとの大きさに戻る）
  cut(32.25, { c: [-1.8, 2.3, 2.5], az: [2, -1], el: 3, w: 4.7, h: 4.6, k: [1, 0.95], P: { w: 3.8 } }); cue(32.25, () => { A.closeTale(); pose(raki, 'wink', 'laugh', 'peace', 'jolt'); pose(nyamu, 'happy', 'laugh', 'nyan', 'jolt'); }, -0.01);
  cue(33, () => A.snap(), -0.06); cue(33, () => A.chibi(false), 0.06);
  cut(33, { c: on(A.gd.photos, 0.05, 0.02, 0.24), az: [-7, -3], el: 64, w: 2.3, h: 1.75, k: [1, 0.93], near: 0, P: { w: 1.7 } });
  // 13. おわりのひとこと。パソコンの画面に題名
  cut(33.75, { c: [-1.8, 3.2, 2.5], az: [-5, -1], el: 3, w: 4.3, h: 2.9, k: [0.95, 1], P: { w: 3.4 } });
  talk(33.75, 'raki', 'bk_y2k', [[0, '2000年になっても'], [1.58, 'らきもたんは ここにいるの！']]); cue(33.75, () => pose(nyamu, 'open', 'closed', 'stand', null, 3), 0.02);
  cut(34.75, { c: [-0.18, 2.6, 1.2], az: [0, 4], el: [5, 6], w: 8.2, h: 4.75, k: [0.96, 1], P: { c: [-1.8, 2.45, 2.5], w: 3.9, az: [-6, -2] } });
  { let t0 = 0; cue(34.75, () => { t0 = 0; os.app = null; os.full = (c) => title(c, t0); }, -0.02); during(34.75, 99, (u, dt) => { t0 += dt; os.dirty = true; }); }
  cue(34.75, () => pose(nyamu, 'happy', 'laugh', 'nyan', 'nod', 4), 0.75); cue(36, () => { sfx.star(); pose(raki, 'happy', 'laugh', 'peace', 'jump', 6); pose(nyamu, 'happy', 'laugh', 'nyan', 'jump', 6); A.spark('raki', 40); A.spark('nyamu', 40); }); cue(35.5, () => A.star());
  cut(36.25, { only: 'P', c: on(A.screen, -0.06, -0.08), az: [-8, -5], el: 4, w: 3.9, h: 3.5, k: [0.98, 1.03] });
  for (const p of caps) if (p.end) { const q = cuts.find((c) => c.t > p.end - 0.12 && c.t < p.t + 0.1); if (q) p.t = q.t; }
  return { cuts, said, cues: cues.sort((a, b) => a.t - b.t), caps: caps.sort((a, b) => a.t - b.t), hands, runs, voices, end: T(tall ? 38.25 : 37.75) };
};

/* ---------- パソコンに描く絵 ---------- */
const blank = () => Array.from({ length: 34 }, () => Array(46).fill(1));
// ふたりのドット絵。[行, 列, 色] を、描く順にならべて返す（線をぐるっと引いてから、色をぬる。色は「おえかき」の 10 色）
function picture() {
  const out = [], K = { k: 0, w: 1, r: 2, o: 3, y: 4, g: 5, c: 6, b: 7, p: 8, s: 9 }, N = 23, M = 33;
  const doll = (x0, y0, draw) => { // 形を重ねて作り、まわりに線をつける。線 → 色の順に描く
    const L = Array.from({ length: M }, () => Array(N).fill('')), put = (c, r, k) => { c = Math.round(c); r = Math.round(r); if (r >= 0 && r < M && c >= 0 && c < N) L[r][c] = k === '.' ? '' : k; };
    const fill = (k, f) => { for (let r = 0; r < M; r++) for (let c = 0; c < N; c++) if (f(c, r)) L[r][c] = k === '.' ? '' : k; }, oval = (k, x, y, a, b, f) => fill(k, (c, r) => ((c - x) / a) ** 2 + ((r - y) / b) ** 2 <= 1 && (!f || f(c, r))), art = (x, y, rows) => rows.forEach((s, r) => [...s].forEach((ch, c) => ch !== '.' && put(x + c, y + r, ch)));
    draw({ put, fill, oval, art }); const line = [], body = [];
    for (let r = 0; r < M; r++) for (let c = 0; c < N; c++) { if (L[r][c]) { (L[r][c] === 'k' ? line : body).push([r, c, L[r][c]]); continue; } if ([[0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, b]) => L[r + a]?.[c + b] && L[r + a][c + b] !== 'k')) line.push([r, c, 'k']); }
    const turn = ([r, c]) => Math.atan2(c - 11, 16 - r); line.sort((a, b) => turn(a) - turn(b)); for (const [r, c, k] of [...line, ...body]) if (r + y0 < 34) out.push([r + y0, c + x0, K[k]]);
  };
  const eyes = (P, k) => { for (const x of [5, 13]) P.art(x, 15, ['.kkk', 'kwkk', 'kkkk', 'k' + k + k + 'k', '.' + k + k + '.'].map((s) => s)); P.art(4, 20, ['ss']); P.art(16, 20, ['ss']); };
  const bangs = (P, k) => P.fill(k, (c, r) => c >= 4 && c <= 18 && r >= 9 && r <= 12 + [3, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 3][c - 4] && ((c - 11) / 9) ** 2 + ((r - 15) / 9) ** 2 <= 1);
  doll(0, 0, (P) => { // らきもたん
    P.fill('b', (c, r) => r >= 25 && Math.abs(c - 11) <= 4.5 + (r - 25) * 0.8); P.fill('c', (c, r) => r >= 26 && r % 2 === 0 && Math.abs(c - 11) <= 4.5 + (r - 25) * 0.8); P.fill('w', (c, r) => r >= 26 && Math.abs(c - 11) <= 3);
    P.oval('c', 11, 2.6, 3.1, 2.7); P.oval('w', 11, 2.6, 1.6, 1.2); P.fill('c', (c, r) => c >= 11 && c <= 12 && r >= 5 && r <= 7);
    P.fill('c', (c, r) => (r <= 16 ? ((c - 11) / 9.6) ** 2 + ((r - 16) / 9.4) ** 2 <= 1 : r <= 23 && Math.abs(c - 11) <= (r < 23 ? 9.6 : 8.6)));
    P.oval('w', 11, 18, 7.2, 6.4); P.fill('w', (c, r) => r >= 22 && r <= 24 && Math.abs(c - 11) <= 4); bangs(P, 'c'); P.fill('w', (c, r) => { const d = ((c - 11) / 9.6) ** 2 + ((r - 16) / 9.4) ** 2; return d <= 1.0 && d > 0.7 && r <= 12; }); P.fill('w', (c, r) => { const d = ((c - 11) / 10.6) ** 2 + ((r - 16) / 10.4) ** 2; return c % 3 !== 0 && d <= 1 && d > 0.8 && r <= 12; });
    eyes(P, 'c'); P.art(9, 21, ['rrrrr', '.rrr.']); P.art(18, 9, ['kk.kk', 'kkkkk', '.kkk.', 'kk.kk', 'k...k']); P.art(7, 25, ['yy.k.yy', 'yyyyyyy', 'yyyoyyy', 'yy...yy']);
  });
  doll(23, 0, (P) => { // にゃむるたん
    P.fill('s', (c, r) => r >= 25 && Math.abs(c - 11) <= 4.5 + (r - 25) * 0.8); P.fill('w', (c, r) => r >= 26 && Math.abs(c - 11) <= 3);
    for (const s of [-1, 1]) { P.fill('o', (c, r) => { const x = (c - 11) * s; return r >= 2 && r <= 11 && x <= 9.6 && x >= 9.6 - (r - 1) * 0.85; }); P.fill('s', (c, r) => { const x = (c - 11) * s; return r >= 5 && r <= 9 && x <= 8.6 && x >= 8.6 - (r - 4) * 0.7; }); }
    P.fill('o', (c, r) => (r <= 16 ? ((c - 11) / 9.6) ** 2 + ((r - 16) / 9.4) ** 2 <= 1 : r <= 24 && Math.abs(c - 11) <= [9.6, 9.6, 9.6, 9.6, 10.2, 10.2, 9.6, 7][r - 17]));
    P.oval('w', 11, 18, 7.2, 6.2); bangs(P, 'o'); eyes(P, 'g'); P.art(8, 21, ['k..k..k', '.kk.kk.']); P.art(14, 10, ['kk.kk', 'k...k', 'kk.kk']); P.art(8, 25, ['kkkkkkk', '..yyy..', '.yyyyy.', '.yykyy.', '..yyy..']);
    for (const x of [3, 19]) { P.oval('k', x, 27, 4.1, 4.4, (c, r) => r > 22); P.oval('o', x, 27, 3.1, 3.4); P.art(Math.round(x - 1.5), 25, ['s.s', '...', 'sss', '.s.']); }
  });
  const spot = (x, y, rows) => rows.forEach((s, r) => [...s].forEach((ch, c) => K[ch] !== undefined && out.push([y + r, x + c, K[ch]])));
  spot(20, 2, ['rr.rr', 'rrrrr', 'rrrrr', '.rrr.', '..r..']); for (const [x, y] of [[1, 2], [0, 28], [33, 1]]) spot(x, y, ['.y.', 'yyy', '.y.']);
  return out;
}
/* ---------- おわりの題名（パソコンの画面に出す。640×480） ---------- */
function title(c, t) {
  const g = c.createLinearGradient(0, 0, 0, 480); g.addColorStop(0, '#1f1b52'); g.addColorStop(0.6, '#6a4fb0'); g.addColorStop(1, '#ff9ecb'); c.fillStyle = g; c.fillRect(0, 0, 640, 480);
  for (let i = 0; i < 44; i++) { const s = 3 + (i % 3), b = 0.45 + 0.55 * Math.abs(Math.sin(t * 2.2 + i * 1.7)); c.fillStyle = `rgba(255,${i % 4 ? 255 : 225},${i % 4 ? 255 : 120},${b.toFixed(2)})`; c.fillRect((i * 137 + 30) % 632, (i * 71 + 12) % 330, s, s); }
  c.fillStyle = '#ffe9a8'; for (const [x, y, w] of [[540, 40, 24], [532, 48, 24], [524, 56, 24], [524, 64, 24], [524, 72, 32], [532, 80, 40], [540, 88, 32]]) c.fillRect(x, y, w, 8); // ドットの三日月
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const word = (s, y, size, color, t0) => { c.font = `${size}px Mochiy, ZenMaru, sans-serif`; const W = [...s].map((ch) => c.measureText(ch).width), all = W.reduce((a, b) => a + b, 0); let x = 320 - all / 2; [...s].forEach((ch, i) => { const u = clamp((t - t0 - i * 0.055) / 0.28, 0, 1), k = u <= 0 ? 0 : 1 + 0.35 * Math.sin(u * Math.PI) * (1 - u * 0.4); if (k) { c.save(); c.translate(x + W[i] / 2, y + (1 - ease(u)) * 26); c.scale(k * Math.min(1, u * 2.4), k * Math.min(1, u * 2.4)); c.lineWidth = size * 0.26; c.strokeStyle = '#17143a'; c.strokeText(ch, 0, 0); c.fillStyle = color; c.fillText(ch, 0, 0); c.restore(); } x += W[i]; }); };
  word('らきもたんの', 146, 62, '#9ff0ff', 0.1); word('ミニチュアデスク', 236, 74, '#ffffff', 0.42);
  const a = clamp((t - 1.5) / 0.25, 0, 1); if (a) { c.globalAlpha = a; c.fillStyle = '#17143a'; c.fillRect(76, 322, 500, 84); c.fillStyle = '#ffd3e2'; c.fillRect(70, 316, 500, 84); c.fillStyle = '#fff'; c.fillRect(70, 316, 500, 5); c.fillRect(70, 316, 5, 84); c.fillStyle = '#7d7894'; c.fillRect(70, 395, 500, 5); c.fillRect(565, 316, 5, 84); c.fillStyle = '#2b2645'; c.font = '46px ZenMaru, sans-serif'; c.fillText('ブラウザで あそべるよ', 320, 359, 470); c.globalAlpha = 1; }
}

/* ---------- きみの手（ドット絵。オリジナル） ---------- */
const TAP_ = ['.....kk.........', '....kwwk........', '....kwwk........', '....kwwk........', '....kwwkkk......', '....kwwkwwkkk...', '....kwwkwwkwwk..', '.kk.kwwwwwkwwkk.', 'kwwkkwwwwwwwwwwk', 'kwwwkwwwwwwwwwwk', '.kwwwwwwwwwwwwwk', '..kwwwwwwwwwwwwk', '...kwwwwwwwwwwk.', '...kwwwwwwwwwwk.', '....kwwwwwwwwk..', '....kppppppppk..', '....kpppppppqk..', '....kkkkkkkkkk..'];
const PAT_ = ['............kkkkkk.........', '........kkkkwwwwwwkk.......', '......kkwwwwwwwwwwwwkkkkkk.', '....kkwwwwwwwwwwwwwwkpppppk', '...kwwwwwwwwwwwwwwwwkpppppk', '..kwwwwwwwwwwwwwwwwwkpppppk', '.kwwwwwwwwwwwwwwwwwwkppppqk', 'kwwwwkwwwwkwwwwwwwwwkppppqk', 'kwwwkwwwwkwwwwkwwwwwkppqqqk', 'kwwwkwwwkwwwwkwwwwwk.kkkkk.', '.kkkwwwwkwwwkwwwwkk........', '....kkkkwwwwkwwkk..........', '........kkkkkkk............'];
const sprite = (rows) => { const c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length; const x = c.getContext('2d'), P = { k: '#2b2645', w: '#ffffff', p: '#ff9ec4', q: '#ff7fb0' }; rows.forEach((r, j) => [...r].forEach((ch, i) => { if (P[ch]) { x.fillStyle = P[ch]; x.fillRect(i, j, 1, 1); } })); return c; };

/* ---------- 進行 ---------- */
export class Demo {
  constructor(A) {
    this.A = A; this.on = this.run = false; this.seq = this.t = this.night = 0; const $ = (s) => document.querySelector(s); this.el = $('#demo'); this.curtain = $('#demo .curtain'); this.cap = $('#cap'); this.num = $('#count'); this.hand = $('#hand'); this.arts = { tap: sprite(TAP_), pat: sprite(PAT_) }; this.hand.append(this.arts.tap, this.arts.pat); this.q = V(); this.w = V();
    this.el.addEventListener('pointerdown', () => { if (this.run && this.t > 0.5) this.stop(); });
  }
  shut(on, sec) { this.curtain.style.transition = `opacity ${sec}s`; void this.curtain.offsetWidth; this.curtain.style.opacity = on ? 1 : 0; }
  // スマホやタブレットでは全画面にして、撮っているあいだに画面が暗くならないようにする（できる機種だけ）
  hold(on) {
    if (on) {
      if (matchMedia('(pointer: coarse)').matches && document.fullscreenEnabled && !document.fullscreenElement) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => { this.full = true; }).catch(() => {});
      navigator.wakeLock?.request('screen').then((q) => { if (this.on) this.awake = q; else q.release(); }).catch(() => {});
    } else { if (this.full && document.fullscreenElement) document.exitFullscreen().catch(() => {}); this.awake?.release().catch(() => {}); this.full = false; this.awake = null; }
  }
  async start(count = 3) {
    if (this.on) return; const A = this.A, my = ++this.seq, live = () => my === this.seq, wait = (s) => new Promise((r) => setTimeout(r, s * 1000)); this.on = true; this.run = this.fin = false; this.t = 0; this.cuts = null; this.hold(true);
    this.el.hidden = false; this.num.textContent = ''; this.cap.className = ''; this.hand.style.opacity = 0; document.activeElement?.blur?.(); this.shut(true, 0.3); A.dim(0); await wait(0.36); if (!live()) return;
    A.begin(); document.body.classList.add('demo'); this.night = 1; Object.assign(this, script(this, A, A.cam.aspect < 0.9)); this.i = this.ci = this.pi = 0; this.warm = 0; const ready = Promise.race([A.ready(this.voices), wait(9)]); // 声と絵本を先に読んでおく
    for (let n = count; n > 0; n--) { this.num.textContent = n; await wait(0.8); if (!live()) return; }
    this.num.textContent = ''; await ready; while (live() && this.warm < this.cuts.length && !document.hidden && count) await wait(0.05); if (!live()) return;
    A.cutNow(); A.dim(1); A.song(0); this.t = 0; this.run = true; this.shut(false, 0);
  }
  async stop(sec = 0.25, hold = 0) {
    if (!this.on) return; const my = ++this.seq, wait = (s) => new Promise((r) => setTimeout(r, s * 1000)); this.shut(true, sec); this.A.dim(0); await wait(sec + 0.06 + hold); if (my !== this.seq) return;
    this.on = this.run = false; this.night = 0; document.body.classList.remove('demo'); this.num.textContent = ''; this.cap.className = ''; this.cap.textContent = ''; this.hand.style.opacity = 0; this.A.end(); this.hold(false); this.shut(false, 0.5); await wait(0.55); if (my === this.seq) this.el.hidden = true;
  }
  shotAt(t) { let i = 0; while (this.cuts[i + 1] && t >= this.cuts[i + 1].t) i++; return i; }
  // そのカットの、時刻 t でのカメラの [位置, 見る点]
  pose(i, t) {
    const q = this.cuts[i], end = this.cuts[i + 1]?.t ?? this.end, u = clamp((t - q.t) / (end - q.t), 0, 1), mix = (v) => (Array.isArray(v) ? v[0] + (v[1] - v[0]) * u : v), c = typeof q.c === 'function' ? q.c() : q.c, d = this.A.fit(q.w, q.h) * mix(q.k ?? 1), a = mix(q.az) * RAD, e = mix(q.el) * RAD;
    return [V(c[0] + Math.sin(a) * Math.cos(e) * d, c[1] + Math.sin(e) * d, c[2] + Math.cos(a) * Math.cos(e) * d), V(...c)];
  }
  aim() { const i = this.cuts ? (this.run ? this.i : this.warm % this.cuts.length) : 0; return this.pose(i, this.run ? this.t : this.cuts[i].t); }
  near() { const q = this.cuts[this.run ? this.i : 0]; return q.near ?? 0.3; } // ピントは、見る点より少し手前（顔の前のほう）に
  update(dt) {
    if (!this.cuts) return; const A = this.A; if (!this.run) { if (this.warm < this.cuts.length) this.warm++; A.cutNow(); return; } // 幕のうしろで、ぜんぶのカットを 1 コマずつ描いておく（はじめて写す物で、動きがひっかからないように）
    const m = A.songAt(); this.t += dt; if (m >= 0 && Math.abs(m - this.t) < 0.4) this.t += (m - this.t) * Math.min(1, dt * 2.5); const t = this.t; // 曲とずれたら、少しずつ合わせる
    while (this.ci < this.cues.length && t >= this.cues[this.ci].t) this.cues[this.ci++].f(); for (const r of this.runs) if (t >= r.a && t < r.b) r.f((t - r.a) / (r.b - r.a), dt);
    while (this.pi < this.caps.length && t >= this.caps[this.pi].t) { const p = this.caps[this.pi++]; if (!p.text && p.n !== this.capN) continue; this.cap.className = ''; if (p.text) { this.capN = p.n; this.cap.textContent = p.text; void this.cap.offsetWidth; this.cap.className = 'on ' + p.who; } }
    const i = this.shotAt(t); if (i !== this.i) { this.i = i; A.cutNow(); }
    const t2 = t + 0.28, j = this.shotAt(t2), eye = this.pose(j, t2)[0].toArray(); // 次のカットのカメラを、少し先に見ておく
    for (const w in A.D) { const d = A.D[w], b = d.root.userData.base, f = A.headPos(w), p = this.cuts[j].look?.(w, t2) || eye, x = p[0] - f.x, z = p[2] - f.z; d.look = { x: clamp((Math.atan2(x, z) - b.ry) / 0.62, -1, 1), y: clamp(Math.atan2(p[1] - f.y, Math.hypot(x, z)) / 0.5, -1, 1) }; }
    if (t >= this.end && !this.fin) { this.fin = true; this.stop(0.9, 1.1); }
  }
  // カメラが決まったあとに、手を重ねる
  after(cam) {
    if (!this.run) return; const t = this.t, h = this.hands.find((q) => t >= q.a && t < q.b), s = this.hand.style; if (!h) { s.opacity = 0; return; }
    cam.updateMatrixWorld(); const at = h.at(), M = Math.min(innerWidth, innerHeight) / 100, p = this.w.copy(at).project(cam), x = ((p.x + 1) / 2) * innerWidth, y = ((1 - p.y) / 2) * innerHeight, inn = ease((t - h.a) / 0.42), out = ease((h.b - t) / 0.3), go = 1 - Math.min(inn, out), art = h.pat ? this.arts.pat : this.arts.tap;
    let dx = h.from[0] * go * M, dy = h.from[1] * go * M, rot = h.pat ? 0 : -8, k = 1; if (h.pat) { const a = (t - h.a) * 9.2; dx += Math.sin(a) * 5.4 * M * inn; dy += Math.abs(Math.cos(a)) * -1.1 * M; rot = Math.sin(a) * 6; } else for (const q of h.hits) { const e = (t - q) / 0.16; if (e > -1 && e < 1.4) { k = Math.min(k, 0.82 + 0.18 * Math.min(1, Math.abs(e))); } if (t >= q && t - q < 0.05 && this.hitAt !== q) { this.hitAt = q; this.ring(x, y); } }
    for (const n in this.arts) this.arts[n].style.display = this.arts[n] === art ? '' : 'none'; const H = h.size * M, W = (H * art.width) / art.height; art.style.height = H + 'px'; s.opacity = Math.min(1, Math.min(inn, out) * 1.6);
    s.transform = h.pat ? `translate(${x + dx - W * 0.42}px, ${y + dy - H * 0.74}px) rotate(${rot}deg)` : `translate(${x + dx - W * 0.35}px, ${y + dy}px) rotate(${rot}deg) scale(${k})`; // さわる所：おす手は指の先、なでる手は手のひらの下
  }
  ring(x, y) { const e = document.createElement('i'); e.className = 'ring'; e.style.left = x + 'px'; e.style.top = y + 'px'; this.el.append(e); setTimeout(() => e.remove(), 520); }
}
