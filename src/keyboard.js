// キーボード：実物の作りどおり。1u = 19.05mm の並び、台形のキートップ、指のくぼみ、段ごとの高さと角度、F と J の突起
import * as THREE from 'three';
import { mesh, group, rbox, proj, canvasTex, matte } from './geo.js';

const U = 0.288, D = 2.18, HB = 0.61, HF = 0.345, TILT = Math.atan((HB - HF) / D), surf = (z) => HB + (HF - HB) * (z / D + 0.5);
// [文字, 幅, かな]。どの段も合わせて 15u
const k = (s, kana = '') => [...s].map((c, i) => [c, 1, kana[i] || '']);
const ROWS = [
  [['Esc', 1], ...Array.from({ length: 12 }, (_, i) => ['F' + (i + 1), 1]), ['Ins', 1], ['Del', 1]],
  [['半/全', 1], ...k('1234567890-^', 'ぬふあうえおやゆよわほへ'), ['BS', 2]],
  [['Tab', 1.5], ...k('QWERTYUIOP@[', 'たていすかんなにらせ゛゜'), [']', 1.5, 'む']],
  [['Caps', 1.75], ...k('ASDFGHJKL;:', 'ちとしはきくまのりれけ'), ['Enter', 2.25]],
  [['Shift', 2.25], ...k('ZXCVBNM,./', 'つさそひこみもねるめ'), ['Shift', 1.75], ['↑', 1]],
  [['Ctrl', 1.25], ['♥', 1.25], ['Alt', 1.25], ['', 6.25], ['かな', 1], ['Fn', 1], ['←', 1], ['↓', 1], ['→', 1]],
];
const HIGH = [0.5, 0.5, 0.46, 0.43, 0.43, 0.44], LEAN = [9, 8, 3, -1, -6, -8]; // 段ごとの高さ（u）と、上の面のかたむき（度。＋は手前向き）
const N = 5, LOOP = N * 4;

const ring = (hw, hd, r) => { const o = []; [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]].forEach(([sx, sz, a0]) => { for (let i = 0; i < N; i++) { const a = ((a0 + (90 * i) / (N - 1)) * Math.PI) / 180; o.push([sx * (hw - r) + Math.cos(a) * r, sz * (hd - r) + Math.sin(a) * r]); } }); return o; };

// 1 つのキートップ（単位は u、底のまんなかが原点、z は手前）
function cap(w, row, bar) {
  const h = HIGH[row], lean = Math.tan((LEAN[row] * Math.PI) / 180), P = [], C = [], I = [], zc = -0.05, tw = w / 2 - 0.16, td = 0.365, space = w > 4;
  const top = (x, z) => h - (z - zc) * lean + (space ? 0.035 * (1 - ((z - zc) / td) ** 2) : 0.06 * (Math.min(1, Math.abs(x) / tw) ** 2 - 1));
  const add = (pts, f, c) => { const s = P.length; for (const [x, z] of pts) { P.push([x, f(x, z), z]); C.push(c); } return s; };
  const move = (pts) => pts.map(([x, z]) => [x, z + zc]);
  const join = (a, b) => { for (let i = 0; i < LOOP; i++) { const j = (i + 1) % LOOP; I.push(a + i, b + i, a + j, a + j, b + i, b + j); } };
  const base = ring(w / 2 - 0.025, 0.475, 0.07), edge = move(ring(tw + 0.035, td + 0.035, 0.11)), mid = base.map(([x, z], i) => [x * 0.42 + edge[i][0] * 0.58, z * 0.42 + edge[i][1] * 0.58]);
  const s0 = add(base, () => 0, 0.4), s1 = add(mid, () => h * 0.5, 0.78), s2 = add(edge, (x, z) => h - (z - zc) * lean - 0.045, 0.96); join(s0, s1); join(s1, s2);
  const b0 = add(edge, (x, z) => h - (z - zc) * lean - 0.045, 1.08), b1 = add(move(ring(tw + 0.012, td + 0.012, 0.1)), (x, z) => h - (z - zc) * lean - 0.012, 1.1), b2 = add(move(ring(tw, td, 0.095)), top, 1.06); join(b0, b1); join(b1, b2);
  let last = add(move(ring(tw, td, 0.095)), top, 1); for (const s of [0.75, 0.5, 0.25]) { const q = add(move(ring(tw, td, 0.095).map(([x, z]) => [x * s, z * s])), top, 1); join(last, q); last = q; }
  const c = P.length; P.push([0, top(0, zc), zc]); C.push(1); for (let i = 0; i < LOOP; i++) I.push(last + i, c, last + ((i + 1) % LOOP));
  if (bar) { const s = P.length, y = top(0, 0.2), q = [[-0.1, 0.19], [0.1, 0.19], [0.1, 0.225], [-0.1, 0.225]]; for (const [x, z] of q) { P.push([x, y - 0.01, z]); C.push(0.8); } for (const [x, z] of q) { P.push([x, y + 0.028, z]); C.push(1.15); } I.push(s + 4, s + 7, s + 5, s + 5, s + 7, s + 6); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; I.push(s + i, s + 4 + i, s + j, s + j, s + 4 + i, s + 4 + j); } }
  return { P, C, I };
}

function legends() {
  const S = 80, F = (n) => `700 ${n}px "Segoe UI", "Yu Gothic UI", "Hiragino Sans", "Noto Sans JP", sans-serif`;
  return canvasTex(15 * S, 6 * S, (x, W, H) => {
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.textBaseline = 'middle';
    ROWS.forEach((R, r) => { let u = 0; for (const [t, w, kana] of R) {
      const mod = w > 1 || r === 0 || t.length > 1 || r === 5 || t === '↑', L = u * S, T = r * S; x.fillStyle = mod && w < 6 ? '#ded3da' : '#fffaf6'; x.fillRect(L, T, w * S, S);
      x.fillStyle = '#4b4560'; const one = [...t].length === 1; x.textAlign = 'left';
      if (one) { x.font = F(r === 5 || t === '↑' ? 26 : 27); x.fillText(t, L + 19, T + 29); } else { x.font = F(t === '半/全' ? 14 : 17); x.fillText(t, L + 17, T + 28); }
      if (kana) { x.font = F(18); x.textAlign = 'right'; x.fillStyle = '#7a7290'; x.fillText(kana, L + w * S - 18, T + 50); }
      u += w;
    } });
  });
}

export function makeKeyboard() {
  const g = group({ tap: 'keys' });
  // 本体（うしろが高い、すけるプラスチック）
  const box = rbox(4.75, D, 0.6, 0.16, 0.09, 5); box.rotateX(-Math.PI / 2); box.translate(0, 0.3, 0); const Q = box.attributes.position; for (let i = 0; i < Q.count; i++) Q.setY(i, (Q.getY(i) / 0.6) * surf(Q.getZ(i))); box.computeVertexNormals();
  g.add(mesh(box, proj({ f: 'kb.f', s: 'kb.s', t: 'kb.t' }, [-2.375, 0, -D / 2], [2.375, HB, D / 2]), { line: '#0e5a70', lw: 0.011 }));
  const pl = rbox(15 * U + 0.1, 6 * U + 0.1, 0.03, 0.06, 0.012, 2); g.add(mesh(pl, matte('#0f6478', { roughness: 0.4, emissive: '#0c5a70', emissiveIntensity: 0.25 }), { p: [0, surf(0) + 0.006, 0], r: [TILT - Math.PI / 2, 0, 0], cast: false }));
  // キートップは全部で 1 つの形。押したキーの点だけ下げる
  const P = [], C = [], T = [], I = [], keys = [], c = Math.cos(TILT), s = Math.sin(TILT);
  ROWS.forEach((R, r) => { let u = 0; for (const [t, w] of R) {
    const q = cap(w, r, t === 'F' || t === 'J'), a = P.length / 3, x0 = (u + w / 2 - 7.5) * U, z0 = (r - 2.5) * U;
    q.P.forEach(([x, y, z], i) => { const Z = z0 + z * U, Y = y * U + 0.012; P.push(x0 + x * U, surf(0) + Y * c - Z * s, Y * s + Z * c); C.push(q.C[i], q.C[i], q.C[i]); T.push((u + w / 2 + Math.max(-w / 2 + 0.04, Math.min(w / 2 - 0.04, x))) / 15, 1 - (r + 0.5 + Math.max(-0.46, Math.min(0.46, z))) / 6); });
    q.I.forEach((i) => I.push(a + i)); keys.push([a, P.length / 3]); u += w;
  } });
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); G.setIndex(I); G.computeVertexNormals();
  const m = matte('#d3c4c2', { map: legends(), vertexColors: true, roughness: 0.48, emissive: '#c9a8b8', emissiveIntensity: 0.05 }); m.userData.solo = true; g.add(mesh(G, m));
  const base = Float32Array.from(P), A = G.attributes.position, down = new Map();
  const put = (i, d) => { const [a, b] = keys[i]; for (let j = a; j < b; j++) { A.array[j * 3 + 1] = base[j * 3 + 1] - d * c; A.array[j * 3 + 2] = base[j * 3 + 2] - d * s; } A.needsUpdate = true; };
  g.userData.press = (n = 3) => { for (let i = 0; i < n; i++) down.set((Math.random() * keys.length) | 0, -i * 0.09); };
  g.userData.update = (dt) => { for (const [i, t0] of down) { const t = t0 + dt; put(i, t > 0 && t < 0.16 ? Math.sin((t / 0.16) * Math.PI) * 0.06 : 0); t > 0.16 ? down.delete(i) : down.set(i, t); } };
  return g;
}
