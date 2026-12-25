// 本だなの本の背：[題, 地の色, 字の色, 厚さ, 高さ, かざりの色, 字]。中身は src/pages_*.js、まとめは src/library.js
export const SPINE = {
  os: ['らきもOS かんたん入門', '#fde03c', '#2b3a8c', 0.34, 2.05, '#e8485a', 'M'],
  html: ['はじめてのHTML', '#0b62ea', '#ffffff', 0.27, 2.2, '#ffd21f', 'P'],
  bug: ['バグと仕様のあいだ', '#f8f2e6', '#6a5f78', 0.3, 1.92, '#9fd4ea', 'S'],
  dot: ['ドット絵 大全集', '#fb3f9c', '#fff6c8', 0.42, 2.28, '#62e6f2', 'M'],
  tel: ['電話線と なかよくなる本', '#1f6b50', '#fff3dc', 0.26, 1.86, '#f2796f', 'P'],
  fd: ['フロッピー図鑑', '#8f76d8', '#fff8e0', 0.36, 2.12, '#ffe27a', 'S'],
  coord: ['絶対座標のすべて', '#fb8424', '#ffffff', 0.28, 2.2, '#2b2645', 'P'],
  chat: ['まよなかの チャット術', '#12287c', '#9fe8ff', 0.25, 1.95, '#ffe27a', 'M'],
  raise: ['電脳妖精の そだて方', '#8fdfe6', '#25507a', 0.33, 2.08, '#ffffff', 'Z'],
  midi: ['MIDI 作曲ノート', '#f9a9cf', '#8a2a62', 0.24, 1.9, '#ffffff', 'M'],
  indent: ['インデント道', '#33303a', '#f6e7c8', 0.3, 2.16, '#c9a24a', 'S'],
  y2k: ['カウントダウン2000', '#d6d3e2', '#c4177f', 0.36, 2.24, '#25222e', 'P'],
  tale: ['わすれられた サイトの ようせい', '#232f86', '#ffe9b0', 0.28, 2.1, '#ffc65a', 'Z'],
  diary: ['らきもたんの かんさつ日記', '#ff9ec2', '#ffffff', 0.32, 1.88, '#62cfe8', 'Z'],
};
export const SID = Object.keys(SPINE), SW = 146, SHT = 1024; // 背の絵は 1 枚の canvas に横にならべる
import { font, seed } from './pen.js';
const SIDE = 'ー〜（）「」';
export function drawSpines(x) { // 2048×1024 に 14 冊ぶん
  SID.forEach((id, i) => {
    const [name, c, k, , , a, f] = SPINE[id], x0 = i * SW, m = x0 + SW / 2, r = seed(i * 97 + 5), bar = (y, h, q = a) => { x.fillStyle = q; x.fillRect(x0, y, SW, h); }, sq = (X, Y, z, q) => { x.fillStyle = q; x.fillRect(x0 + X, Y, z, z); };
    x.save(); x.beginPath(); x.rect(x0, 0, SW, SHT); x.clip(); x.fillStyle = c; x.fillRect(x0, 0, SW, SHT);
    // 本ごとのもよう
    if (id === 'os') { bar(0, 96, '#e8485a'); for (let y = 118; y < 1000; y += 26) for (let q = 0; q < 6; q++) { x.fillStyle = 'rgba(255,255,255,.45)'; x.beginPath(); x.arc(x0 + 10 + q * 26 + (y % 52 ? 0 : 13), y, 5, 0, 7); x.fill(); } bar(884, 140, '#2b3a8c'); }
    if (id === 'html') { x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 3; for (let q = 0; q < 1024; q += 36) { x.beginPath(); x.moveTo(x0, q); x.lineTo(x0 + SW, q); x.stroke(); } for (let q = 0; q < SW; q += 36) { x.beginPath(); x.moveTo(x0 + q, 0); x.lineTo(x0 + q, 1024); x.stroke(); } for (let q = -2; q < 8; q++) { x.fillStyle = q % 2 ? '#25222e' : a; x.beginPath(); x.moveTo(x0 + q * 32, 1024); x.lineTo(x0 + q * 32 + 60, 940); x.lineTo(x0 + q * 32 + 92, 940); x.lineTo(x0 + q * 32 + 32, 1024); x.fill(); } }
    if (id === 'bug') { [[0, -1, '#f7b9cf'], [1, 0, '#a9dcf0'], [0, 1, '#c9e6a8'], [-1, 0, '#ffe08a']].forEach(([p, q, h]) => sq(60 + p * 27, 90 + q * 27, 26, h)); sq(64, 94, 18, '#ffd24a'); }
    if (id === 'dot') { for (let q = 0; q < 46; q++) sq(Math.floor(r() * 9) * 16, Math.floor((r() ** 2) * 16) * 16 + (q % 2 ? 0 : 760), 16, ['#62e6f2', '#ffe14d', '#ffffff', '#ff8fd0'][q % 4]); }
    if (id === 'tel') { bar(0, 70); bar(82, 12); x.strokeStyle = a; x.lineWidth = 9; x.beginPath(); for (let q = 0; q < 60; q++) x.lineTo(x0 + 73 + Math.sin(q * 1.1) * 40, 880 + q * 2.6); x.stroke(); }
    if (id === 'fd') { bar(28, 6); bar(42, 3); bar(980, 6); bar(970, 3); x.fillStyle = '#5f86e0'; x.fillRect(x0 + 45, 74, 56, 58); x.fillStyle = '#e6e9f4'; x.fillRect(x0 + 60, 74, 28, 20); x.fillRect(x0 + 54, 106, 38, 26); x.fillStyle = 'rgba(255,255,255,.75)'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(m + s * 46, 90, 21, 11, s * -0.6, 0, 7); x.fill(); } }
    if (id === 'coord') { x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 3; x.setLineDash([12, 10]); x.strokeRect(x0 + 16, 22, SW - 32, 980); x.setLineDash([]); for (const [X, Y] of [[16, 22], [SW - 16, 22], [16, 1002], [SW - 16, 1002]]) { x.fillStyle = '#fff'; x.fillRect(x0 + X - 9, Y - 9, 18, 18); } }
    if (id === 'chat') { for (let q = 0; q < 40; q++) sq(r() * SW, r() * 1024, 3 + r() * 6, ['#ffe27a', '#9fe8ff', '#ffffff'][q % 3]); x.fillStyle = a; x.beginPath(); x.arc(m, 78, 34, 0, 7); x.fill(); x.fillStyle = c; x.beginPath(); x.arc(m + 17, 66, 30, 0, 7); x.fill(); }
    if (id === 'raise') { for (let q = 0; q < 8; q++) { x.fillStyle = 'rgba(255,255,255,.5)'; if (q % 2) { x.fillRect(x0, q * 18, SW, 18); x.fillRect(x0, 880 + q * 18, SW, 18); } x.fillRect(x0 + q * 37, 0, 18, 144); x.fillRect(x0 + q * 37, 880, 18, 144); } }
    if (id === 'midi') { x.fillStyle = 'rgba(255,255,255,.85)'; for (let q = 0; q < 5; q++) x.fillRect(x0, 40 + q * 17, SW, 3); [[22, 90, '#4fd0f0'], [54, 72, '#ffd84a'], [88, 56, '#ff6fae'], [116, 38, '#8a7bff']].forEach(([X, Y, q]) => sq(X, Y, 20, q)); for (let q = 0; q < 10; q++) sq(r() * 124, 890 + r() * 110, 18, ['#4fd0f0', '#ffd84a', '#fff'][q % 3]); }
    if (id === 'indent') { for (let q = 0; q < 5; q++) { x.fillStyle = a; x.fillRect(x0 + 24 + q * 16, 40 + q * 18, 98 - q * 16, 8); } bar(960, 5); bar(972, 2); }
    if (id === 'y2k') { bar(0, 120, a); x.fillStyle = '#f0219a'; x.fillRect(x0, 120, SW, 10); x.fillStyle = '#c8f03c'; x.fillRect(x0, 134, SW, 5); x.font = font(66, 'P'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText('00', m, 66); bar(930, 94, a); }
    if (id === 'tale') { for (let q = 0; q < 34; q++) sq(r() * SW, r() * 1024, 4 + r() * 8, ['#ffe9a8', '#ffc65a', '#a9ecff'][q % 3]); bar(26, 5); bar(990, 5); }
    if (id === 'diary') { x.fillStyle = 'rgba(255,255,255,.35)'; for (let q = 0; q < 6; q++) x.fillRect(x0 + q * 30, 0, 14, 1024); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(x0 + 14, 150, SW - 28, 690, 18); x.fill(); x.strokeStyle = a; x.lineWidth = 5; x.stroke(); }
    // 題（たて書き）と、下のしるし
    const col = id === 'diary' ? '#e0487f' : k, q = [...name], y0 = { y2k: 158, diary: 172, raise: 172 }[id] || 128, H = { diary: 650, os: 728, raise: 690, y2k: 756 }[id] || 770, len = q.reduce((s, h) => s + (h === ' ' ? 0.45 : 1), 0), z = Math.min(86, H / len), y1 = y0 + (H - z * len) / 2; let y = y1; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font(z * 0.97, f);
    for (const h of q) { if (h === ' ') { y += z * 0.45; continue; } x.save(); x.translate(m, y + z / 2); if (SIDE.includes(h)) { x.rotate(Math.PI / 2); } if ('os tale dot'.includes(id)) { x.strokeStyle = { os: '#fff', tale: '#1b2566', dot: '#c81e78' }[id]; x.lineWidth = z * 0.2; x.lineJoin = 'round'; x.strokeText(h, 0, 0); } x.fillStyle = col; x.fillText(h, 0, 0); x.restore(); y += z; }
    x.fillStyle = { os: '#fde03c', html: '#fff', raise: k, y2k: '#c8f03c', midi: '#8a2a62' }[id] || k; x.beginPath(); x.arc(m, 950, 25, 0, 7); x.fill(); x.fillStyle = { os: '#2b3a8c', y2k: a }[id] || c; x.fillRect(m - 10, 940, 7, 11); x.fillRect(m + 4, 940, 7, 11); x.fillRect(m - 8, 958, 17, 5);
    // 背の丸みのかげ
    const g = x.createLinearGradient(x0, 0, x0 + SW, 0); g.addColorStop(0, 'rgba(30,10,60,.3)'); g.addColorStop(0.16, 'rgba(30,10,60,.05)'); g.addColorStop(0.32, 'rgba(255,255,255,.2)'); g.addColorStop(0.5, 'rgba(255,255,255,.02)'); g.addColorStop(0.86, 'rgba(30,10,60,.05)'); g.addColorStop(1, 'rgba(30,10,60,.34)'); x.fillStyle = g; x.fillRect(x0, 0, SW, SHT); x.restore();
  });
}
