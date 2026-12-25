// ブラウン管モニター：わくもガラスも平らな所がない。角丸の四角の輪を何本もつないで、球の一部のような面にする
import * as THREE from 'three';
import { V, matte, mesh, group, ball, rbox, canvasTex, proj } from './geo.js';

const HW = 2.65, HH = 2.15, Z = 1.34, SY = 0.17; // わくの半分の幅・高さ、面の奥行き、画面の中心の高さ
const face = (x, y) => 0.30 * (1 - 0.5 * (x / HW) ** 2 - 0.62 * (y / HH) ** 2); // わくの表のふくらみ
const tube_ = (x, y) => 0.27 - 0.22 * (x / 2.06) ** 2 - 0.19 * ((y - SY) / 1.56) ** 2; // ガラスのふくらみ
const SEG = [14, 12, 20, 12, 14, 12, 20, 12];

// 辺が弓なりの角丸四角。kt・kb・ks は上・下・横の弓なりの強さ
function contour(hw, hh, r, kt, kb, ks, oy = 0) {
  const P = [], ax = hw - r, ay = hh - r, edge = (a, b, n) => { for (let i = 0; i < n; i++) P.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };
  const arc = (cx, cy, s, n) => { for (let i = 0; i < n; i++) { const t = s + Math.PI / 2 * i / n; P.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); } };
  edge([hw, -ay], [hw, ay], SEG[0]); arc(ax, ay, 0, SEG[1]); edge([ax, hh], [-ax, hh], SEG[2]); arc(-ax, ay, Math.PI / 2, SEG[3]);
  edge([-hw, ay], [-hw, -ay], SEG[4]); arc(-ax, -ay, Math.PI, SEG[5]); edge([-ax, -hh], [ax, -hh], SEG[6]); arc(ax, -ay, Math.PI * 1.5, SEG[7]);
  return P.map(([x, y]) => [x * (1 + ks * (1 - (y / hh) ** 2)), y * (1 + (y > 0 ? kt : kb) * (1 - (x / hw) ** 2)) + oy]);
}
// 輪（同じ点の数）を順につなぐ。1本 = [[x,y,z]…]
function rings(R, cap, flip) {
  const n = R[0].length, pos = [], idx = [];
  for (const r of R) for (const p of r) pos.push(...p);
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; idx.push(a, b, a + n, b, b + n, a + n); }
  if (cap) { const L = R[R.length - 1], c = pos.length / 3, m = [0, 0, 0]; for (const p of L) for (let k = 0; k < 3; k++) m[k] += p[k] / n; pos.push(...m); for (let i = 0; i < n; i++) idx.push((R.length - 1) * n + i, (R.length - 1) * n + (i + 1) % n, c); }
  if (flip) for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const K = [0.066, 0.036, 0.03], out = (d) => contour(HW - d, HH - d, Math.max(0.1, 0.5 - d * 0.5), ...K), open = (d) => contour(2.2 - d, 1.65 - d, 0.3 - d * 0.5, 0.062, 0.036, 0.03, SY);
const mix = (A, B, t) => A.map((p, i) => [p[0] + (B[i][0] - p[0]) * t, p[1] + (B[i][1] - p[1]) * t]), lift = (C, f) => C.map(([x, y]) => [x, y, f(x, y)]);

function bezel() { // [外がわ, 画面のふち]（分けると、輪郭線が外がわだけに出る）
  const R = [], N = [], r = 0.27; R.push(lift(out(0.03), () => -0.4), lift(out(0), () => -0.34));
  for (let i = 0; i <= 9; i++) { const a = i / 9 * Math.PI / 2; R.push(lift(out(r * (1 - Math.cos(a))), (x, y) => face(x, y) - r * 0.92 * (1 - Math.sin(a)))); }
  const A = out(r), B = open(-0.05); for (let i = 1; i <= 7; i++) R.push(lift(mix(A, B, i / 7), face));
  N.push(R[R.length - 1]); for (const [d, h] of [[-0.03, 0.006], [-0.008, 0.024], [0.004, 0.055]]) N.push(lift(open(d), (x, y) => face(x, y) - h)); // 画面のふちの細い角
  for (const t of [0.35, 0.7, 1]) N.push(lift(open(0.004 + 0.13 * t), (x, y) => (face(x, y) - 0.055) * (1 - t) + (tube_(x, y) + 0.035) * t));
  return [rings(R), rings(N)];
}
const gasket = () => rings([lift(open(0.12), (x, y) => tube_(x, y) + 0.05), lift(open(0.15), (x, y) => tube_(x, y) + 0.05), lift(open(0.185), (x, y) => tube_(x, y) - 0.02)]);
function glass() {
  const g = new THREE.PlaneGeometry(2, 2, 40, 32), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const u = P.getX(i), v = P.getY(i), x = 2.05 * u * (1 + 0.03 * (1 - v * v)), y = 1.505 * v * (1 + (v > 0 ? 0.062 : 0.036) * (1 - u * u)); P.setXYZ(i, x, y, tube_(x, y + SY)); }
  g.computeVertexNormals(); return g;
}
// うしろの殻：ブラウン管の形に、うしろへ行くほど細く丸くなる
function shell() {
  const R = [], N = 34;
  for (let j = 0; j <= N; j++) {
    const q = j < 24 ? j / 24 * 0.8 : 0.8 + 0.2 * Math.sin((j - 24) / (N - 24) * Math.PI / 2), c = q > 0.8 ? Math.sqrt(Math.max(0, 1 - ((q - 0.8) / 0.2) ** 2 * 0.86)) : 1;
    const seam = (q > 0.05 && q < 0.075) || (q > 0.155 && q < 0.18) ? 0.985 : 1, bulge = 0.085 * Math.sin(Math.PI * Math.min(1, q * 1.25)), w = (0.985 + bulge - 0.33 * q ** 2.6) * c * seam, t = (0.985 + bulge * 0.35 - 0.42 * q ** 2.1) * c * seam, b = (0.985 + bulge * 0.3 - 0.2 * q ** 2.2) * c * seam, r = 0.52 + 0.75 * q;
    const C = contour(HW * w, HH, Math.min(r, HW * w * 0.98, HH * 0.98), K[0] + 0.05 * q, K[1] + 0.03 * q, K[2] + 0.04 * q); R.push(C.map(([x, y]) => [x, y * (y > 0 ? t : b), -0.12 - q * 5.1]));
  }
  return rings(R, true, true);
}
const shine = () => canvasTex(512, 384, (c) => { // ガラスのつや：ふちの暗がりと、窓の映りこみ
  const g = c.createRadialGradient(256, 192, 150, 256, 192, 330); g.addColorStop(0, 'rgba(0,30,50,0)'); g.addColorStop(0.75, 'rgba(0,30,50,.06)'); g.addColorStop(1, 'rgba(0,20,45,.34)'); c.fillStyle = 'rgba(200,235,240,.10)'; c.fillRect(0, 0, 512, 384); c.fillStyle = g; c.fillRect(0, 0, 512, 384);
  c.filter = 'blur(3px)'; const s = c.createLinearGradient(14, 20, 90, 190); s.addColorStop(0, 'rgba(255,255,255,.62)'); s.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = s;
  c.beginPath(); c.moveTo(24, 60); c.quadraticCurveTo(26, 26, 62, 22); c.lineTo(86, 20); c.quadraticCurveTo(46, 40, 40, 190); c.lineTo(22, 190); c.closePath(); c.fill();
  c.filter = 'blur(7px)'; c.fillStyle = 'rgba(255,255,255,.20)'; c.beginPath(); c.moveTo(120, 14); c.quadraticCurveTo(300, 2, 470, 18); c.quadraticCurveTo(300, 16, 120, 26); c.fill(); c.fillStyle = 'rgba(190,240,255,.16)'; c.beginPath(); c.ellipse(478, 300, 10, 60, 0.05, 0, 7); c.fill(); c.filter = 'none';
});

export function makeCRT(screenTex, { key, led, L }) {
  const m = group(), skin = matte('#d3c4c0', { roughness: 0.24, emissive: '#c9a8b8', emissiveIntensity: 0.05, envMapIntensity: 1.7 }), cy = HH, [outer, lip] = bezel();
  m.add(mesh(shell(), proj({ f: 'pc.mon_b', s: 'pc.mon_s', b: 'pc.mon_b', t: 'pc.mon_t' }, [-2.72, -2.2, -5.2], [2.72, 2.3, -0.12], { em: 0.7 }), { p: [0, cy, Z], line: L, lw: 0.014 }));
  m.add(mesh(outer, skin, { p: [0, cy, Z], line: '#5c5068', lw: 0.012 }), mesh(lip, skin, { p: [0, cy, Z] }), mesh(gasket(), matte('#1d4a58', { roughness: 0.3, side: THREE.DoubleSide }), { p: [0, cy, Z], cast: false }));
  const g = glass(), screen = mesh(g, new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }), { p: [0, cy + SY, Z], cast: false, recv: false, tap: 'screen' });
  const shiny = mesh(g, new THREE.MeshBasicMaterial({ map: shine(), transparent: true, depthWrite: false, toneMapped: false }), { p: [0, cy + SY, Z + 0.006], cast: false, recv: false, order: 2 }); shiny.raycast = () => {}; m.add(screen, shiny);
  // ボタン：わくの丸みに沿って傾ける
  const by = 0.31, ring = matte('#8f8288'), on = (x, y, ...o) => { const d = y - cy, e = 0.01, f = face(x, d); return group({ p: [x, y, Z + f], r: [-Math.atan((face(x, d + e) - f) / e), Math.atan((face(x + e, d) - f) / e) * -1, 0] }, ...o); };
  m.add(on(-0.23, by, mesh(rbox(0.38, 0.17, 0.08, 0.085, 0.03), key), mesh(rbox(0.43, 0.215, 0.04, 0.1, 0.015), ring, { p: [0, 0, -0.01], cast: false })), on(0.4, by, mesh(ball(0.045, 12, 8), led('#8dff5a'), { p: [0, 0, 0.01] })));
  for (const [x, r] of [[0.68, 0.085], [1.01, 0.085], [1.44, 0.105]]) m.add(on(x, by, mesh(new THREE.CylinderGeometry(r, r, 0.1, 26), key, { r: [Math.PI / 2, 0, 0] }), mesh(new THREE.TorusGeometry(r + 0.012, 0.014, 6, 28), ring, { p: [0, 0, 0.02], cast: false })));
  for (const x of [-2.02, -1.9, -1.7]) m.add(on(x, by - 0.04, mesh(ball(0.03, 10, 8), x > -1.8 ? led('#6fae5a') : ring, { cast: false })));
  const pw = on(2.0, by + 0.03, mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.1, 30), key, { r: [Math.PI / 2, 0, 0] }), mesh(new THREE.TorusGeometry(0.16, 0.017, 8, 32), ring, { p: [0, 0, 0.02], cast: false }), mesh(ball(0.05, 12, 8), led('#a8ff4a'), { p: [0, 0, 0.07], s: [1, 1, 0.4] })); pw.userData.tap = 'power'; m.add(pw);
  m.userData = { screen, center: cy + SY }; return m;
}
