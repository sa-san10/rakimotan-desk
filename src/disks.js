// 3.5 インチのフロッピーと MO。実物の寸法（mm）から作る。この机は 1 = 90mm
import * as THREE from 'three';
import { matte, mesh, group, rbox, canvasTex } from './geo.js';

const MM = 1 / 90, PX = 4, CW = 96, CH = 100, COLS = 5;
export const FD = [90 * MM, 94 * MM, 3.3 * MM], MO = [90 * MM, 94 * MM, 6 * MM];
// 名前: [本体の色, 濃い色, ラベルの帯, 題, そえ書き, しるし]
const KIND = {
  blue: ['#4f86ff', '#1c3aa8', '#3f63e0', 'きどう ディスク', 'らきもOS 1999　1まいめ', 'star'], pink: ['#ff6f9f', '#a31c52', '#ff5f95', 'ひみつ', 'みちゃ だめなの！', 'heart'], gold: ['#ffb43a', '#a85a08', '#ff9a2a', 'おえかき', 'ドットの ねこ ほか', 'cat'],
  green: ['#4fce82', '#14663c', '#2fae66', '星あつめ', 'セーブデータ', 'star'], sea: ['#3fb6e8', '#0f4f86', '#2a93d6', 'さくぶん', 'らきもたんの いちにち', 'note'], grape: ['#a47bff', '#4a2496', '#8458f0', 'MIDI', 'オルゴールの がくふ', 'note'], orange: ['#ff8a4c', '#9c3a0c', '#f0702a', 'おてがみ', 'だいじ', 'heart'], snow: ['#e6e4f6', '#8a84b0', '#8f88c0', 'バックアップ', '3つ とるにゃ', 'cat'],
  moA: ['#7fe3ee', '#1f7f94', '#1fa6ba', 'おもいで', 'なつ〜ふゆ', 'star'], moP: ['#ffa3c6', '#a83468', '#f2588f', 'らきもたん', 'ぜんぶ入り', 'heart'], moS: ['#9a96c4', '#3f3a70', '#5a52a0', 'YAML 大全', 'にゃむるたん用', 'cat'], moL: ['#c2ea5e', '#5f8a14', '#7fb41f', 'ゲーム', '', 'star'], moO: ['#ffc27a', '#b0621a', '#ef8f2a', 'しゃしん', '', 'cat'],
};
const NAMES = Object.keys(KIND), DOT = { star: ['...X...', '...X...', 'XXXXXXX', '.XXXXX.', '.XX.XX.', '.X...X.'], heart: ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'], cat: ['X.....X', 'XX...XX', 'XXXXXXX', 'X.XXX.X', 'XXXXXXX', '.XXXXX.'], note: ['..XXXXX', '..X...X', '..X...X', '..X...X', 'XXX.XXX', 'XX..XX.'] };
const F = (s, f = 'Mochiy') => `${s}px ${f}, "Yu Gothic UI", sans-serif`;
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };

let S; // 絵は全部 1 枚にまとめて、1 回だけ描く
function stuff() {
  if (S) return S; const rows = Math.ceil((NAMES.length + 1) / COLS), W = COLS * CW, H = rows * CH;
  const tex = canvasTex(W * PX, H * PX, (x) => {
    x.scale(PX, PX); x.textBaseline = 'middle';
    [...NAMES, 'shutter'].forEach((k, i) => {
      x.save(); x.beginPath(); x.rect((i % COLS) * CW, Math.floor(i / COLS) * CH, CW, CH); x.clip(); x.translate((i % COLS) * CW + CW / 2, Math.floor(i / COLS) * CH + CH / 2);
      if (k === 'shutter') { const g = x.createLinearGradient(-24, 0, 24, 0); [[0, '#bcb8cc'], [0.3, '#efedf6'], [0.55, '#cfccdc'], [0.8, '#f4f2fa'], [1, '#b4b0c6']].forEach(([a, c]) => g.addColorStop(a, c)); x.fillStyle = g; x.fillRect(-48, -50, 96, 100); x.strokeStyle = 'rgba(70,60,110,.35)'; x.lineWidth = 0.7; rr(x, -19, -16, 38, 32, 2.5); x.stroke(); x.fillStyle = 'rgba(70,60,110,.62)'; x.textAlign = 'center'; x.font = F(11); x.fillText('MO', 0, -2); x.font = F(4.6); x.fillText('640MB', 0, 8.5); x.restore(); return; }
      const [c, dk, band, t, sub, m] = KIND[k], mo = k.startsWith('mo'); x.fillStyle = c; x.fillRect(-48, -50, 96, 100);
      const g = x.createLinearGradient(-45, -47, 45, 47); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(20,0,60,.2)'); x.fillStyle = g; x.fillRect(-48, -50, 96, 100);
      // すけて見える中の円ばん
      x.save(); rr(x, -43.5, -45.5, 87, 91, 3); x.clip(); x.globalAlpha = mo ? 0.42 : 0.3; x.fillStyle = dk; x.beginPath(); x.arc(0, 2, 42.5, 0, 7); x.fill(); x.globalAlpha = 0.3; x.strokeStyle = '#fff'; x.lineWidth = 0.5; for (const r of mo ? [41, 36, 31, 26, 21] : [41, 22]) { x.beginPath(); x.arc(0, 2, r, 0, 7); x.stroke(); }
      if (mo) { const q = x.createConicGradient(0.6, 0, 2); ['rgba(255,120,200,.5)', 'rgba(255,240,140,.12)', 'rgba(120,255,220,.5)', 'rgba(140,160,255,.12)', 'rgba(255,120,200,.5)', 'rgba(255,240,140,.12)', 'rgba(120,255,220,.5)', 'rgba(140,160,255,.12)', 'rgba(255,120,200,.5)'].forEach((s, j) => q.addColorStop(j / 8, s)); x.globalAlpha = 0.8; x.fillStyle = q; x.beginPath(); x.arc(0, 2, 41, 0, 7); x.arc(0, 2, 15, 0, 7, true); x.fill(); } x.restore();
      // 段・すじ
      x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 0.6; rr(x, -43, -45, 86, 90, 2.5); x.stroke(); x.fillStyle = 'rgba(20,0,60,.2)'; x.fillRect(-31, -50, 62, mo ? 42 : 35); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(-31, mo ? -8 : -15, 62, 0.6);
      x.fillStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.moveTo(-38, -42); x.lineTo(-34.5, -36); x.lineTo(-41.5, -36); x.fill(); x.font = F(5.4); x.textAlign = 'center'; if (!mo) { x.save(); x.translate(38.2, -24); x.fillText('HD', 0, 0); x.restore(); } else for (const s of [-1, 1]) for (let j = 0; j < 4; j++) { x.fillStyle = 'rgba(20,0,60,.28)'; x.fillRect(s * 40 - 2.5, -5 + j * 3.4, 5, 1.4); }
      // ラベル
      const [ly, lh] = mo ? [-2, 45] : [-7, 51.5]; x.fillStyle = 'rgba(20,0,60,.22)'; rr(x, -34.6, ly - 0.2, 69.2, lh + 0.9, 2.6); x.fill(); x.fillStyle = '#fffdf6'; rr(x, -34, ly, 68, lh, 2.2); x.fill(); x.save(); x.clip(); x.fillStyle = band; x.fillRect(-34, ly, 68, 11); x.fillStyle = 'rgba(60,50,110,.16)'; for (let y = ly + 27; y < ly + lh - 3; y += 7.4) x.fillRect(-29, y, 58, 0.5); x.restore();
      x.fillStyle = '#fff'; x.textAlign = 'left'; x.font = F(5.6); x.fillText(mo ? 'MO DISK　640MB' : 'FLOPPY　1.44MB', -30, ly + 5.8); x.fillStyle = '#3a3166'; const z = Math.min(11.5, 47 / [...t].length); x.font = F(z); x.fillText(t, -29.5, ly + 19.8); x.fillStyle = '#6f68a0'; x.font = F(5, 'ZenMaru'); x.fillText(sub, -29, ly + 31.2);
      x.fillStyle = band; DOT[m].forEach((r, j) => [...r].forEach((q, n) => q === 'X' && x.fillRect(19 + n * 1.5, ly + lh - 12.5 + j * 1.5, 1.55, 1.55))); x.restore();
    });
  });
  const print = matte('#ffffff', { map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.34, roughness: 0.2, envMapIntensity: 1.2 }), metal = matte('#d5d1e0', { roughness: 0.26, metalness: 0.6, emissive: '#77738c', emissiveIntensity: 0.34 });
  // 本体：かどを 1 つ落として、下の両はしに四角い穴
  const shape = (hd) => { const s = new THREE.Shape(), w = 45 - 0.35, h = 47 - 0.35, r = 2, c = 4.2; s.moveTo(-w + r, -h).lineTo(w - r, -h).quadraticCurveTo(w, -h, w, -h + r).lineTo(w, h - c).lineTo(w - c, h).lineTo(-w + r, h).quadraticCurveTo(-w, h, -w, h - r).lineTo(-w, -h + r).quadraticCurveTo(-w, -h, -w + r, -h); for (const [a, b] of hd) { const q = new THREE.Path(); q.moveTo(a - 2, b - 2.2).lineTo(a - 2, b + 2.2).lineTo(a + 2, b + 2.2).lineTo(a + 2, b - 2.2).lineTo(a - 2, b - 2.2); s.holes.push(q); } return s; };
  const slab = (sh, d, z0, bv = 0.35) => { const g = new THREE.ExtrudeGeometry(sh, { depth: d - bv * 2, bevelEnabled: true, bevelSize: bv, bevelThickness: bv, bevelSegments: 2, curveSegments: 5 }); g.translate(0, 0, z0 + bv); return g; };
  const plate = (x0, x1, y0, y1, d, z0, win) => { const s = new THREE.Shape(); s.moveTo(x0, y0).lineTo(x1, y0).lineTo(x1, y1).lineTo(x0, y1).lineTo(x0, y0); if (win) { const q = new THREE.Path(), [a, b, e, f] = win; q.moveTo(a, e).lineTo(a, f).lineTo(b, f).lineTo(b, e).lineTo(a, e); s.holes.push(q); } const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, z0); return g; };
  const mm = (g) => { g.scale(MM, MM, MM); return g; };
  return (S = { print, metal, W, H, fd: mm(slab(shape([[-39.5, -40.5], [39.5, -40.5]]), 3.3, -1.65)), fs: [mm(plate(-26, 22, 15.6, 47.25, 0.28, 1.65, [6.5, 15.5, 18, 43])), mm(plate(-26, 22, 15.6, 47.25, 0.28, -1.93, [6.5, 15.5, 18, 43])), mm(plate(-26, 22, 47, 47.3, 3.86, -1.93))],
    mo: [mm(slab(shape([[-39.5, -41]]), 2.82, -3)), mm(slab(shape([[-39.5, -41]]), 2.82, 0.18))], mc: mm(plate(-44, 40, -46, 46, 0.5, -0.25)), ms: [mm(plate(-24, 20, 8.6, 47.25, 0.3, 3)), mm(plate(-24, 20, 8.6, 47.25, 0.3, -3.3)), mm(plate(-24, 20, 47, 47.35, 6.6, -3.3))] });
}
// 正面から見た位置を、そのまま絵の位置にする
const put = (g, k, sx = 0, sy = 0) => { const i = k === 'shutter' ? NAMES.length : NAMES.indexOf(k), q = g.clone(), P = q.attributes.position, U = q.attributes.uv, cx = (i % COLS) * CW + CW / 2, cy = Math.floor(i / COLS) * CH + CH / 2; for (let n = 0; n < P.count; n++) U.setXY(n, (cx + P.getX(n) / MM - sx) / S.W, 1 - (cy - P.getY(n) / MM + sy) / S.H); return q; };
const lay = (g) => { g.rotation.x = -Math.PI / 2; return group({ tap: 'floppy' }, g); }; // ラベルを上にして寝かせる。シャッターは奥
export function makeFD(k) { const s = stuff(), g = group({}, mesh(put(s.fd, k), s.print, { line: KIND[k][1], lw: 0.0055 }), ...s.fs.map((q) => mesh(q, s.metal))); return lay(g); }
export function makeMO(k) { const s = stuff(), g = group({}, ...s.mo.map((q) => mesh(put(q, k), s.print, { line: KIND[k][1], lw: 0.0055 })), mesh(s.mc, matte(KIND[k][1], { roughness: 0.5 }), { cast: false }), mesh(put(s.ms[0], 'shutter', -2, 28), s.print), ...s.ms.slice(1).map((q) => mesh(q, s.metal))); return lay(g); }
export function makeMOCase() { // すける、かための入れもの（98 x 103 x 10mm）
  const g = group({ tap: 'floppy' }), W = 98 * MM, D = 103 * MM, H = 10 * MM, m = new THREE.MeshStandardMaterial({ color: '#dff4ff', transparent: true, opacity: 0.22, roughness: 0.05, emissive: '#8fc4e0', emissiveIntensity: 0.16, envMapIntensity: 2.2, depthWrite: false }), e = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, roughness: 0.05, emissive: '#8fc4e0', emissiveIntensity: 0.2, envMapIntensity: 2.2, depthWrite: false });
  g.add(mesh(rbox(W, D, H, 0.035, 0.012), m, { p: [0, H / 2, 0], r: [-Math.PI / 2, 0, 0], order: 4 })); for (const y of [0.006, H - 0.006]) for (const [x, z, w, d] of [[0, 1, W - 0.05, 0.012], [0, -1, W - 0.05, 0.012], [1, 0, 0.012, D - 0.05], [-1, 0, 0.012, D - 0.05]]) g.add(mesh(new THREE.BoxGeometry(w, 0.009, d), e, { p: [x * (W / 2 - 0.006), y, z * (D / 2 - 0.006)], cast: false, order: 5 })); g.userData.h = H; return g;
}
// 重ねた山。いちばん上の高さを userData.h に入れる
export function makeStack(list) { const g = group({ tap: 'floppy' }); let y = 0; list.forEach(([k, a, x, z]) => { const mo = k.startsWith('mo'), t = (mo ? MO : FD)[2] + (mo ? 0.6 : 0.56) * MM, d = mo ? makeMO(k) : makeFD(k); d.position.set(x, y + t / 2, z); d.rotation.y = a; g.add(d); y += t; }); g.userData.h = y; return g; }
