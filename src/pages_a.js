// 本の中身 1：らきもOS かんたん入門／わすれられた サイトの ようせい
import { PW, PH, seed } from './pen.js';
const C = PW / 2;

/* ---------- 1. らきもOS かんたん入門 ---------- */
const Y = '#fde03c', N = '#2b3a8c', R = '#e8485a', A = '#36bccb', IK = '#2b2645';
const osPage = (p, no, t) => { p.bg('#fffdf2'); p.box(0, 0, PW, 150, Y); p.dots('rgba(255,255,255,.75)', 26, 5, [0, 0, PW, 150]); p.box(0, 150, PW, 8, N); p.dot(94, 80, 48, R, '#fff', 7); p.t(String(no), 94, 84, 58, '#fff', { f: 'M', al: 'center' }); p.t(t, 164, 84, 50, N, { f: 'M', o: '#fff', ow: 12, w: 570 }); };
const step = (p, n, s, y, x = 60, w = PW - 170) => { p.dot(x + 24, y + 28, 27, A); p.t(String(n), x + 24, y + 30, 32, '#fff', { f: 'M', al: 'center' }); return p.para(s, x + 68, y, w, 32, 1.7, IK) + 12; };
const APP = [['オルゴール', 'ますめを おすと 音が なるの。「おまかせ♪」は らきもたんの さっきょく！', 'ひらく'], ['おえかき', '10色の ドット絵。かいた絵は「ドット絵 大全集」の ギャラリーに かざられるよ', 'ひらく'], ['星あつめ', '30びょうで 星を あつめるの。しましまは バグ。とると へるよ', 'ひらく'], ['おてがみ', 'ふたりからの メールが とどくにゃ。サンタさんあては エラーに なるにゃ', 'ひらく'], ['おしゃべり', 'ふたりに しつもん できるよ。こたえが ずれても 仕様です', 'ひらく'], ['ひみつ.EXE', 'よい子は ひらかないでね。ほんとに ほんとに だめなの', 'ひらかない']];
const appPage = (from) => (p) => {
  osPage(p, 3, from ? 'アプリを つかおう ②' : 'アプリを つかおう ①');
  for (let k = 0; k < 3; k++) { const i = from + k, [n, s, b] = APP[i], y = 196 + k * 292; p.box(44, y, PW - 88, 268, ['#e3f7fa', '#fff0f4', '#fff7d6'][k], { r: 24, line: N, lw: 5, sh: [7, 8] }); p.box(68, y + 30, 164, 164, A, { r: 12 }); p.icon(i, 76, y + 38, 148); p.t(n, 256, y + 50, 40, N, { f: 'M' }); p.para(s, 256, y + 82, PW - 328, 28, 1.5, IK); p.btn(68, y + 206, 164, 46, b, () => p.h.launch(i), { size: 25, fill: i === 5 ? '#ffd3e2' : '#fff' }); }
  p.no(from ? 5 : 4, N);
};
export const os = {
  title: 'らきもOS かんたん入門', col: Y, ink: N, edge: '#f2c91f', thick: 0.16, imgs: ['c_os', 'os_power', 'os_dizzy', 'faces'], price: '定価 1,999えん（消費税 5%）',
  cover(p) {
    p.im('c_os', 0, 0, PW, PH); { const w = p.wid('らきもOS', 142, 'M'), x = C - w / 2; p.t('らきもOS', x, 128, 142, N, { f: 'M', o: '#fff', ow: 34, sh: [9, 10, 'rgba(43,58,140,.28)'] }); p.t('らきも', x, 128, 142, R, { f: 'M' }); }
    p.at(300, 256, -0.045, () => { p.box(-262, -42, 524, 84, R, { r: 10 }); p.t('かんたん入門', 0, 2, 62, '#fff', { f: 'M', al: 'center' }); });
    p.at(652, 288, 0.14, () => { p.star(0, 0, 98, '#fff', { n: 14, k: 0.82, line: N, lw: 5 }); p.t('はじめて', 0, -30, 29, N, { f: 'M', al: 'center' }); p.t('でも', 0, 4, 25, N, { f: 'M', al: 'center' }); p.t('OK！', 0, 40, 40, R, { f: 'M', al: 'center' }); });
    p.box(0, PH - 58, PW, 58, N); p.t('著・らきもたん　監修・にゃむるたん（よばれてないけど）', 28, PH - 28, 21, '#fff'); p.t('ヌルポ出版', PW - 28, PH - 28, 25, Y, { f: 'M', al: 'right' });
  },
  end(p) { p.bg(Y); p.dots('rgba(255,255,255,.55)', 48, 9); for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) if ((i + j) % 2) p.alpha(0.88, () => p.icon((i + j * 3) % 6, 40 + i * 146, 40 + j * 156, 104)); },
  pages: [
    (p) => { // はじめに
      p.bg('#fffdf2'); p.dots('rgba(253,224,60,.35)', 40, 6); p.t('はじめに', C, 96, 64, N, { f: 'M', al: 'center', o: Y, ow: 22 }); p.face(0, 132, 264, 86, { bg: '#d9f6fb', line: N });
      p.say('ひらいてくれて ありがとうなの！ らきもOSは、きみと なかよくなる パソコンなの。わからなくても だいじょうぶ。だいたい 仕様です！', 244, 156, 480, 210, 268, { size: 28, lh: 1.45, al: 'left', line: N });
      const y0 = 500; p.box(56, y0, PW - 112, 540, '#fff', { r: 26, line: N, lw: 6, sh: [8, 9] }); p.box(C - 130, y0 - 36, 260, 72, R, { r: 36 }); p.t('もくじ', C, y0 + 2, 42, '#fff', { f: 'M', al: 'center' });
      [['1', 'でんげんを いれよう', 2, 1], ['2', 'マウスと なかよくなろう', 3, 1], ['3', 'アプリを つかおう', 4, 2], ['4', 'こまったときは', 6, 3], ['5', 'ショートカット', 7, 3], ['☆', 'おくづけ', 8, 4]].forEach(([n, s, g, k], i) => { const y = y0 + 88 + i * 74; p.dot(112, y, 25, A); p.t(n, 112, y + 2, 29, '#fff', { f: 'M', al: 'center' }); p.t(s, 154, y, 34, IK); const w = p.wid(s, 34); p.line([[172 + w, y + 6], [612, y + 6]], '#b7b3cc', 4, { dash: [1, 13] }); p.t(String(g), 652, y, 34, N, { f: 'M', al: 'right' }); p.hot(80, y - 34, 600, 68, () => p.go(k)); });
      p.t('（もくじは タップで とべるよ）', C, 1090, 24, '#8d87a8', { al: 'center' });
    },
    (p) => { // でんげん
      osPage(p, 1, 'でんげんを いれよう'); p.im('os_power', 0, 178, PW, 512); let y = 716; y = step(p, 1, 'パソコンの まるい ボタンを ぽちっ', y); y = step(p, 2, '「アホ毛…OK」と でたら せいこう！', y); y = step(p, 3, '「バグ…仕様です」と でても せいこう！', y);
      p.box(56, 944, PW - 112, 138, '#fff1b8', { r: 22, line: N, lw: 5 }); p.face(5, 130, 1012, 56, { bg: '#fff' }); p.para('ボタンは 1回で いいにゃ。れんだすると びっくりするにゃ！', 208, 962, 480, 29, 1.6, IK); p.no(2, N);
    },
    (p) => { // マウス
      osPage(p, 2, 'マウスと なかよくなろう'); const mouse = (x, y, l, w) => { p.path(x - 58, y - 84, 116, 168, 58); p.c.fillStyle = '#dff6fa'; p.c.fill(); if (l) { p.c.save(); p.c.clip(); p.box(x - 58, y - 84, 58, 72, R); p.c.restore(); p.path(x - 58, y - 84, 116, 168, 58); } p.c.strokeStyle = N; p.c.lineWidth = 6; p.c.stroke(); p.line([[x - 56, y - 12], [x + 56, y - 12]], N, 5); p.line([[x, y - 82], [x, y - 12]], N, 5); p.box(x - 10, y - 62, 20, 36, w ? R : '#fff', { r: 10, line: N, lw: 5 }); };
      [['かちっ（タップ）', 'えらぶ・ひらく・なでる。つくえの上のものは だいたい へんじを するよ'], ['ずず〜（ドラッグ）', 'つくえのまわりを ぐるっと まわれるの。すこし すべるよ'], ['ころころ（ホイール）', 'ちかづく・はなれる。スマホなら 2本の ゆびで むにっ']].forEach(([t, s], i) => { const y = 192 + i * 226; p.box(44, y, PW - 88, 206, ['#fff', '#eefafc', '#fff'][i], { r: 24, line: N, lw: 5 }); mouse(138, y + 103, i === 0, i === 2); if (i === 1) { p.line([[44 + 40, y + 188], [206, y + 188]], R, 7, { arrow: true }); } if (i === 0) p.star(214, y + 40, 24, Y, { line: N, lw: 4 }); if (i === 2) p.curve([[214, y + 66], [240, y + 102], [214, y + 138]], R, 7, { arrow: true }); p.t(t, 262, y + 48, 37, R, { f: 'M' }); p.para(s, 262, y + 76, 446, 27, 1.5, IK); });
      p.box(56, 884, PW - 112, 190, '#ffe3ea', { r: 22, line: R, lw: 5, dash: [16, 12] }); p.t('ちゅうい', 92, 920, 34, R, { f: 'M' }); p.para('マウスは「ねずみ」という いみです。にゃむるたんが じーっと 見ていたら、そっと かくしましょう。', 92, 942, PW - 184, 28, 1.5, IK); p.no(3, N);
    },
    appPage(0), appPage(3),
    (p) => { // こまったとき
      osPage(p, 4, 'こまったときは'); p.im('os_dizzy', 420, 170, 330, 330); p.para('あわてない。\nさわがない。\nまず おやつ。', 60, 208, 380, 44, 1.75, R, { f: 'M' });
      [['がめんが かたまった', 'すこし まつ。らきもたんも かたまっていたら、こしの ▶ を ぽちっ'], ['へんな 音が する', 'それは モデムです。うたっています'], ['ねこが ずっと 走っている', 'とめると さみしがるので そのままで'], ['「仕様です」と でた', '仕様です']].forEach(([q, a], i) => { const y = 520 + [0, 164, 288, 412][i]; p.dot(84, y + 30, 28, N); p.t('Q', 84, y + 32, 34, '#fff', { f: 'M', al: 'center' }); p.t(q, 126, y + 30, 35, N, { f: 'M' }); p.dot(84, y + 86, 28, R); p.t('A', 84, y + 88, 34, '#fff', { f: 'M', al: 'center' }); p.para(a, 126, y + 60, 586, 31, 1.6, IK); });
      p.no(6, N);
    },
    (p) => { // ショートカット
      osPage(p, 5, 'ショートカット'); const L = [[['←', '→'], 'ページを めくる', 1], [['Esc'], '本を しまう', 1], [['Ctrl', 'なで'], 'らきもたんが よろこぶ'], [['Alt', 'F4'], 'にゃむるたんが おこる'], [['▶'], 'らきもたん さいきどう', 2], [['Shift', 'おやつ'], 'ぜんぶ なおる']];
      L.forEach(([k, s, ok], i) => { const y = 204 + i * 126; p.box(44, y, PW - 88, 108, i % 2 ? '#fff' : '#eefafc', { r: 20 }); let x = 66; k.forEach((q, j) => { if (j && !(i === 0)) { p.t('＋', x + 17, y + 52, 30, N, { al: 'center' }); x += 34; } const w = Math.max(74, p.wid(q, 28) + 34); p.key(q, x, y + 20, w); x += w + (i === 0 ? 10 : 4); }); p.t(s, 330, y + 54, 31, IK, { w: ok ? 290 : 380 }); if (ok) p.at(680, y + 46, 0.12, () => { p.star(0, 0, 40, Y, { n: 11, k: 0.8, line: R, lw: 4 }); p.t('ほんと', 0, 2, 19, R, { f: 'M', al: 'center' }); }); if (ok === 2) p.hot(44, y, PW - 88, 108, () => p.h.reboot()); });
      p.t('★の しるしは ほんとうに つかえるよ', C, 988, 30, R, { f: 'M', al: 'center' }); p.t('（▶は ここを タップ。スマホの人は ゆびで どうぞ）', C, 1034, 25, '#8d87a8', { al: 'center' }); p.no(7, N);
    },
    (p) => { // おくづけ
      p.bg('#fffdf2'); p.dots('rgba(253,224,60,.35)', 40, 6); p.face(2, C, 190, 108, { bg: '#d9f6fb', line: N }); p.t('らきもOS かんたん入門', C, 356, 44, N, { f: 'M', al: 'center' }); p.colophon([['1999年12月 1日', '初版 はっこう'], ['12月 2日', '2刷（字の まちがいを 直した）'], ['12月 3日', '3刷（まちがいも 仕様だった）'], ['著者', 'らきもたん'], ['監修', 'にゃむるたん'], ['発行所', 'ヌルポ出版']], 410, IK, { size: 28 });
      p.box(110, 756, PW - 220, 124, '#fff', { r: 18, line: R, lw: 5 }); p.t('落丁・乱丁は 仕様です', C, 800, 38, R, { f: 'M', al: 'center' }); p.t('（おとりかえ しません。だいじに してね）', C, 848, 25, IK, { al: 'center' });
      p.t('つぎに よむなら…', C, 936, 29, IK, { al: 'center' }); p.btn(134, 964, 500, 70, '▶ はじめてのHTML', () => p.link('html'), { fill: '#0b62ea', col: '#fff', size: 33, f: 'M', r: 35 }); p.no(8, N);
    },
  ],
};

/* ---------- 2. わすれられた サイトの ようせい（えほん） ---------- */
const GO = '#ffe2a0', NV = '#1b2566', TOP = 922, LAMP = ['#ffe9a8', '#fff6d8', '#ffc9ec', '#a9ecff'];
const lights = (p, n, s, f = () => 1) => { const r = seed(s); for (let i = 0; i < n; i++) { const x = r() * PW, v = 14 + r() * 26, q = r(), y = TOP - ((r() * TOP + p.T * v) % TOP), z = 5 + q * 9, a = (0.35 + 0.65 * Math.abs(Math.sin(p.T * (0.7 + q) + i * 2.1))) * f(x, y) * Math.min(1, (TOP - y) / 90, y / 60); if (a <= 0.02) continue; p.alpha(a * 0.3, () => p.box(x - z * 1.2, y - z * 1.2, z * 2.4, z * 2.4, LAMP[i % 4], { r: z })); p.alpha(a, () => p.box(x - z / 2, y - z / 2, z, z, LAMP[i % 4])); } };
const sign = (p, s, x, y, rot, size) => p.at(x, y, rot, () => { p.t(s, 0, 0, size, '#ffd76a', { f: 'C', al: 'center', ls: size * 0.12, o: 'rgba(255,180,60,.35)', ow: size * 0.3 }); });
const trail = (p, n, k, y0) => { const r = seed(n); for (let i = 0; i < 46; i++) { const t = (i / 46 + p.T * 0.13) % 1, x = -40 + t * 940, y = y0 + Math.sin(t * 3.4) * 190 * k + (r() - 0.5) * 70; p.alpha(Math.sin(Math.PI * t) * 0.9, () => p.box(x, y, 8 + r() * 12, 8 + r() * 12, LAMP[i % 4])); } }; // 電話線をわたってくる光
const scene = (k, tl, tr, { v = 0.05, big, live, on, pic } = {}) => ['L', 'R'].map((sd, h) => ({
  fps: 10, base(p) { p.bg('#fdf4e0'); const [K, U, V, Z] = pic?.[h] || [k, h * 0.5, v, 0.5]; p.im(K, 0, 0, PW, TOP, { src: [U, V, Z, (Z / 0.5) * (TOP / 1024)] }); p.box(0, TOP, PW, 7, '#d9a94e'); p.box(0, TOP + 12, PW, 2, '#e8c98a'); const s = h ? tr : tl, L = s.split('\n'), z = big?.[h] || 39, lh = z * 1.62, y0 = TOP + 18 + (PH - TOP - 18) / 2 - ((L.length - 1) * lh) / 2 - 6; L.forEach((l, i) => p.t(l, h ? 62 : PW - 62 - Math.max(...L.map((q) => p.wid(q, z))), y0 + i * lh, z, '#3a2f5c', { w: PW - 90 })); },
  live(p) { live?.(p, h); }, on: h ? undefined : (p) => { p.read(k); on?.(p); },
}));
export const tale = {
  title: 'わすれられた サイトの ようせい', col: '#232f86', ink: GO, edge: '#1b2566', thick: 0.12, imgs: ['c_tale', 'tale1', 'tale2', 'tale3', 'tale4', 'tale5', 'tale6', 'tale7'], pub: 'ヌルポ えほん館', price: '4さいから 404さいまで',
  cover(p) {
    p.im('c_tale', 0, 0, PW, PH); p.box(30, 30, PW - 60, PH - 60, null, { line: 'rgba(255,214,130,.85)', lw: 4, r: 26 }); p.t('でんのう えほん ①', C, 86, 28, GO, { al: 'center', ls: 5 });
    p.t('わすれられた', C, 176, 82, '#fff3cf', { al: 'center', o: 'rgba(20,24,90,.9)', ow: 22 }); p.t('サイトの ようせい', C, 288, 76, '#fff3cf', { al: 'center', o: 'rgba(20,24,90,.9)', ow: 22 }); p.t('え と ぶん　らきもたん', C, 374, 29, GO, { al: 'center', o: 'rgba(20,24,90,.8)', ow: 10 });
  },
  end(p) { p.bg('#1f2a78', '#3b2f7e'); const r = seed(5); for (let i = 0; i < 90; i++) { const z = 4 + r() * 12, x = r() * PW, y = r() * PH; p.alpha(0.25 + r() * 0.6, () => p.box(x, y, z, z, LAMP[i % 4])); } },
  pages: [
    { fps: 8, base(p) { p.bg('#fdf4e0'); p.box(40, 40, PW - 80, PH - 80, null, { line: '#d9a94e', lw: 4, r: 24 }); p.box(54, 54, PW - 108, PH - 108, null, { line: '#e8c98a', lw: 2, r: 18 }); p.im('c_tale', 134, 420, 500, 500, { r: 250, src: [0.1, 0.42, 0.8, 0.54], line: '#d9a94e', lw: 8 }); p.t('わすれられた', C, 190, 72, NV, { al: 'center' }); p.t('サイトの ようせい', C, 296, 66, NV, { al: 'center' }); p.t('え と ぶん　らきもたん', C, 1000, 32, '#7a5a2a', { al: 'center' }); p.t('（ページを ひらくと よんであげるの）', C, 1054, 25, '#a08a62', { al: 'center' }); }, live(p) { p.c.save(); p.c.beginPath(); p.c.arc(C, 670, 246, 0, 7); p.c.clip(); lights(p, 22, 3); p.c.restore(); }, on: (p) => p.talk('raki', 'bk_tale') },
    ...scene('tale1', 'むかしむかし。\nインターネットの おくのおくに', 'だれも 来なくなった\nホームページが ありました。', { v: 0.07, live: (p, h) => lights(p, 16, 11 + h) }),
    ...scene('tale2', 'そこには ちいさな 妖精が\nすんでいました。', '妖精は まいばん とびらの前で\nだれかを 待っていました。', { v: 0.06, live: (p, h) => lights(p, 15, 21 + h) }),
    ...scene('tale3', 'カウンターは ずーっと ゼロのまま。\n「あしたは きっと 来るの！」', '妖精は あかりを ともして\nほこりを はらいました。', { v: 0.05, live(p, h) { lights(p, 12, 31 + h); if (!h) sign(p, '000000', 306, 565, 0.012, 66); } }),
    ...scene('tale4', 'ある夜 とおくから\nふしぎな音が 聞こえてきました。', 'ピー… ヒョロロロ〜！', { v: 0.03, big: [39, 62], live(p, h) { lights(p, 14, 41 + h); if (!h) trail(p, 9, 1, 60); } }),
    ...scene('tale5', 'それは……', 'きみでした！', { big: [58, 78], pic: [['tale1', 0.02, 0.08, 0.44], ['tale5', 0.285, 0.05, 0.46]], live(p, h) { lights(p, 14, 51 + h); if (!h) trail(p, 13, 0.55, 380); } }),
    ...scene('tale6', 'カチッ！ カウンターが\nはじめて「1」に なりました。', '「らきも〜〜！\nここにいるの！」', { v: 0.02, big: [39, 46], on(p) { setTimeout(() => { p.sfx.click(); p.h.spark(); }, 500); }, live(p, h) { lights(p, 30, 61 + h); if (!h) sign(p, p.T > 0.5 ? '000001' : '000000', 351, 526, 0.12, 50 + (p.T > 0.5 ? Math.max(0, 14 - (p.T - 0.5) * 30) : 0)); } }),
    ...scene('tale7', 'それから このホームページには\nまいばん あかりが ついています。', 'きみが いつ来ても いいように。\n　　　　　　　　　おしまい', { v: 0.06, live: (p, h) => lights(p, 18, 71 + h) }),
    (p) => {
      p.bg('#fdf4e0'); p.box(40, 40, PW - 80, PH - 80, null, { line: '#d9a94e', lw: 4, r: 24 }); p.t('このおはなしは', C, 190, 36, '#3a2f5c', { al: 'center' }); p.t('ほんとうに あったことです。', C, 250, 36, '#3a2f5c', { al: 'center' });
      p.box(154, 330, PW - 308, 190, '#241c2c', { r: 20, line: '#8a6238', lw: 14 }); p.t('きみが 来てくれた 回数', C, 376, 27, '#ffd76a', { al: 'center' }); p.t(String(p.h.visits()).padStart(6, '0'), C, 454, 78, '#ffd76a', { f: 'C', al: 'center', ls: 9, o: 'rgba(255,180,60,.3)', ow: 18 }); p.t('（ほんとうの 数だよ）', C, 566, 26, '#a08a62', { al: 'center' });
      p.colophon([['え・ぶん', 'らきもたん'], ['よみきかせ', 'らきもたん'], ['インデント', 'にゃむるたん'], ['はっこう', '1999年 12月 24日'], ['はっこう所', 'ヌルポ えほん館']], 660, '#3a2f5c', { line: '#d9a94e' }); p.t('みつけてくれて ありがとう。', C, 1034, 34, '#c2852a', { al: 'center' });
    },
  ],
};
