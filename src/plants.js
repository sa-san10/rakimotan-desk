// 観葉植物。葉は 1 枚ずつ、葉脈の折れ・そり・ふちの形・斑（ふ）まで作り、1 つの形（頂点の色つき）にまとめる
import * as THREE from 'three';
import { V, matte, mesh, group, lathe, rng } from './geo.js';

const C = (h) => new THREE.Color(h), UP = V(0, 1, 0), PI = Math.PI;
/* ---------- 葉の形：根もとが原点、先は +z、表は +y ---------- */
// w(t)=半分の幅、lobe=根もとの耳、fold=葉脈での折れ、droop=先のたれ、wave=ふちの波、col(u,t)=色
function leaf({ w, lobe = 0, fold = 0.25, droop = 0.25, wave = 0, nu = 6, nv = 8, col }) {
  const P = [], K = [], I = [], c = C('#fff');
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const t = j / nv, u = (i / nu) * 2 - 1, a = Math.abs(u), x = u * w(t); P.push(x, a * w(t) * fold - droop * t * t + wave * Math.sin(t * 17 + u * 2) * a * a * w(t), t - lobe * a * (1.05 - a) * 2.4 * (1 - t) ** 2); col(c, u, t); K.push(c.r, c.g, c.b); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  return pack(P, K, I);
}
function pack(P, K, I) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
// モンステラ：ふちから葉脈へ向かう切れこみと、穴
function monsteraLeaf() {
  const n = 6, us = [-1, -0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8, 1], P = [], K = [], I = [], c = C('#fff'), W = (t) => 0.5 * Math.sin(PI * (0.17 + 0.83 * t)) ** 0.75, base = C('#3f9a5c'), vein = C('#8fd088'), rows = [];
  for (let k = 0; k < n; k++) for (const e of [0, 0.5, 1]) rows.push([k, e]); const w1 = us.length;
  for (const [k, e] of rows) us.forEach((u) => { const a = Math.abs(u), cut = Math.max(0, a - 0.36) * 0.2, tk = (k + 0.5) / n, h = Math.max(0.02, 0.5 / n * (1 - cut * 2.6 * (k ? 1 : 0.6))), t0 = Math.min(1, Math.max(0, tk + (e * 2 - 1) * h)), tip = (1 - (2 * e - 1) ** 2) * 0.05 * a, t = Math.min(1, t0 + 0.1 * a * t0 * (1 - t0) * 2), x = Math.sign(u) * a * (W(t0) + tip * (a > 0.7 ? 1 : 0)); P.push(x, a * 0.12 * W(t) - 0.34 * t * t, t - 0.17 * a * (1.05 - a) * 2.4 * (1 - t) ** 2); c.copy(base).lerp(vein, a < 0.05 ? 0.8 : e === 0.5 ? 0.3 : 0).multiplyScalar(0.85 + 0.3 * (1 - a)); K.push(c.r, c.g, c.b); });
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < w1 - 1; i++) { const gap = rows[j][0] !== rows[j + 1][0], o = Math.min(Math.abs(us[i]), Math.abs(us[i + 1])); if (gap && o > 0.35) continue; const a = j * w1 + i, b = a + w1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  return pack(P, K, I);
}
const LEAF = {}; function leaves() {
  if (LEAF.pothos) return LEAF; const g0 = C('#3f9c52'), g1 = C('#79c95c'), cream = C('#f1f2b4'), mid = C('#bfe08a');
  const heart = (t) => 0.47 * Math.sin(PI * (0.19 + 0.81 * t)) ** 0.85 * (1 - 0.28 * t * t * t);
  const pothos = (nu, nv) => [1, 2, 3, 4].map((s) => leaf({ w: heart, lobe: 0.2, fold: 0.22, droop: 0.2, wave: 0.03, nu, nv, col: (c, u, t) => { const a = Math.abs(u), v = Math.sin(u * 5.3 * s + t * 7.1 + s * 2.2) * Math.sin(t * 9 - a * 6 + s * 1.3); c.copy(g0).lerp(g1, 0.35 + 0.4 * t); if (v > 0.2) c.lerp(cream, Math.min(0.85, (v - 0.2) * 1.7)); if (a < 0.1) c.lerp(mid, 0.8); } })); LEAF.pothos = pothos(8, 9); LEAF.far = pothos(4, 6); // far は遠くの部屋用（形は同じで、分け方が少ない）
  LEAF.monstera = monsteraLeaf();
  const oval = (t) => 0.27 * Math.sin(PI * Math.min(1, 0.04 + 0.96 * t ** 0.86)) ** 0.8 * (1 + 0.1 * Math.sin(t * 13)), petal = (h0, h1, h2) => leaf({ w: oval, fold: 0.3, droop: 0.24, nu: 4, nv: 8, col: (c, u, t) => { c.set(h0).lerp(C(h1), t * 0.8); if (Math.abs(u) < 0.1) c.lerp(C(h2), 0.6); } });
  LEAF.bract = petal('#ff4f6c', '#ff7f8c', '#ffc2b8'); LEAF.white = petal('#fff3d6', '#fffdf4', '#e9f0b8'); LEAF.green = petal('#2f8a50', '#4aa860', '#a8d98a');
  LEAF.sword = [0, 1].map((s) => leaf({ w: (t) => 0.055 * Math.min(1, (1 - t) * 5) ** 0.7 * (0.75 + 0.5 * Math.sin(PI * Math.min(1, t + 0.15))), fold: 0.7, droop: -0.03 + s * 0.08, nu: 6, nv: 22, col: (c, u, t) => { const a = Math.abs(u), z = Math.sin(t * 58 + Math.sin(u * 4 + t * 9) * 1.4); c.set('#3f8f5e').lerp(C('#8fc79a'), z > 0.1 ? 0.75 : 0); if (a > 0.7) c.set('#f0e27a'); } }));
  LEAF.frond = leaf({ w: (t) => 0.09 * Math.sin(PI * Math.min(1, 0.1 + 0.9 * t)) ** 0.7, fold: 0.5, droop: 0.32, nu: 2, nv: 6, col: (c, u, t) => { c.set('#4aa758').lerp(C('#9fdc78'), t * 0.6); } });
  LEAF.petal = leaf({ w: (t) => 0.2 * Math.sin(PI * (0.1 + 0.8 * t)), fold: 0.3, droop: -0.2, nu: 2, nv: 4, col: (c, u, t) => { c.set('#ffd0e2').lerp(C('#ff6fa8'), t); } }); return LEAF;
}
/* ---------- まとめ役 ---------- */
const STEM = C('#7fb86a');
class Bush {
  constructor() { this.P = []; this.N = []; this.K = []; this.I = []; this.m = new THREE.Matrix4(); this.n3 = new THREE.Matrix3(); }
  add(g, m, k = 1, tint) { const a = this.P.length / 3, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, v = V(0, 0, 0); this.n3.getNormalMatrix(m); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); this.P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(this.n3).normalize(); this.N.push(v.x, v.y, v.z); const q = tint || { r: 1, g: 1, b: 1 }; this.K.push((c ? c.getX(i) : 1) * q.r * k, (c ? c.getY(i) : 1) * q.g * k, (c ? c.getZ(i) : 1) * q.b * k); } const ix = g.index; for (let i = 0; i < ix.count; i++) this.I.push(a + ix.getX(i)); }
  leaf(g, at, dir, s, up = UP, k = 1) { const z = dir.clone().normalize(), x = up.clone().cross(z); if (x.lengthSq() < 1e-4) x.set(1, 0, 0); x.normalize(); const y = z.clone().cross(x); this.m.makeBasis(x, y, z).scale(V(s, s, s)).setPosition(at); this.add(g, this.m, k); }
  stem(pts, r, seg = 10, col = STEM) { this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 5), new THREE.Matrix4(), 1, col); }
  bead(p, r, col) { this.add(BEAD, this.m.makeScale(r, r, r).setPosition(p), 1, col); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.K, 3)); g.setIndex(this.I); return g; }
}
const BEAD = new THREE.SphereGeometry(1, 10, 8);

/* ---------- 種類ごとの育ち方（どれも、土の上が原点） ---------- */
// ポトス：つるの節ごとに、左右交互に葉が出る。path(j) は つるの通り道
export function pothosGeo({ seed = 5, strands, path, size = 0.3, gap = 0.24, r = 0.012, far = false }) {
  const R = rng(seed), L = leaves(), b = new Bush();
  for (let j = 0; j < strands; j++) {
    const pts = path(j, R), c = new THREE.CatmullRomCurve3(pts), len = c.getLength(), n = Math.max(2, Math.round(len / gap)); b.stem(pts, r, Math.min(48, Math.round(n * (far ? 1.5 : 3))));
    for (let i = 1; i <= n; i++) { const t = i / n, p = c.getPointAt(t), d = c.getTangentAt(t), out = V(p.x, 0, p.z).normalize(), sd = d.clone().cross(out).normalize(), s = i % 2 ? 1 : -1, f = i === n ? d.clone() : out.clone().multiplyScalar(0.75 + R() * 0.4).addScaledVector(sd, s * (0.7 + R() * 0.4)).addScaledVector(d, 0.35).add(V(0, -0.15 - R() * 0.35, 0)), q = p.clone().addScaledVector(f.clone().normalize(), size * 0.28).add(V(0, size * 0.1, 0)); b.stem([p, p.clone().lerp(q, 0.5).add(V(0, size * 0.09, 0)), q], r * 0.7, far ? 1 : 3); b.leaf(L[far ? 'far' : 'pothos'][(R() * 4) | 0], q, f, size * (0.8 + R() * 0.45) * (1 - 0.3 * t), out.clone().multiplyScalar(0.8).add(UP), 0.85 + R() * 0.3); }
  } return b.geo();
}
export function monsteraGeo({ seed = 8, n = 9, h = 1.5, size = 0.95 } = {}) {
  const R = rng(seed), L = leaves(), b = new Bush(); for (let i = 0; i < n; i++) { const a = i * 2.4 + R() * 0.5, q = 0.35 + (i / n) * 0.65, o = V(Math.cos(a), 0, Math.sin(a)), y = h * (1.15 - q * 0.62), e = o.clone().multiplyScalar(q * h * 0.55).add(V(0, y, 0)); b.stem([V(0, 0, 0), o.clone().multiplyScalar(q * 0.16 * h).add(V(0, y * 0.62, 0)), e], 0.028, 10); b.leaf(L.monstera, e, o.clone().add(V(0, -0.35 - q * 0.5, 0)), size * (0.75 + R() * 0.4), UP.clone().addScaledVector(o, 0.5), 0.85 + R() * 0.35); } return b.geo();
}
export function swordGeo({ seed = 4, n = 11, h = 2.3 } = {}) { const R = rng(seed), L = leaves(), b = new Bush(); for (let i = 0; i < n; i++) { const a = i * 2.4, q = 0.05 + (i / n) * 0.3, o = V(Math.cos(a), 0, Math.sin(a)); b.leaf(L.sword[i % 2], o.clone().multiplyScalar(q), o.clone().multiplyScalar(0.12 + q * 0.5).add(V(0, 1, 0)), h * (1.05 - q * 1.1) * (0.85 + R() * 0.3), o.clone().applyAxisAngle(UP, R() * 1.4 - 0.7), 0.9 + R() * 0.25); } return b.geo(); }
export function poinsettiaGeo({ seed = 6, heads = 5, size = 0.62, kind = 'bract' } = {}) {
  const R = rng(seed), L = leaves(), b = new Bush(); for (let i = 0; i < heads; i++) { const a = i * 2.51 + 0.4, q = i ? 0.5 * size * 1.35 : 0, o = V(Math.cos(a) * q, 0, Math.sin(a) * q), top = o.clone().add(V(0, 0.95 * size * (i ? 1.05 + R() * 0.25 : 1.5), 0)), ax = o.clone().multiplyScalar(0.9).add(UP).normalize(), X = V(1, 0, 0).cross(ax).normalize(), Y = ax.clone().cross(X); b.stem([V(0, 0, 0), o.clone().multiplyScalar(0.6).add(V(0, top.y * 0.5, 0)), top], 0.03 * size, 6);
    const ring = (g, n, s, lift, off, dy) => { for (let k = 0; k < n; k++) { const f = (k / n) * PI * 2 + off, d = X.clone().multiplyScalar(Math.cos(f)).addScaledVector(Y, Math.sin(f)); b.leaf(g, top.clone().addScaledVector(ax, dy * size).addScaledVector(d, 0.03 * size), d.clone().addScaledVector(ax, lift), s * size * (0.88 + R() * 0.24), ax, 0.88 + R() * 0.24); } };
    ring(L.green, 6, 1.0, -0.18, 0.2, -0.16); ring(L[kind], 7, 0.92, 0.05, 0.5, -0.02); ring(L[kind], 5, 0.62, 0.35, 0.1, 0.03); for (let k = 0; k < 6; k++) b.bead(top.clone().addScaledVector(ax, 0.07 * size).addScaledVector(X, Math.cos(k) * 0.05 * size).addScaledVector(Y, Math.sin(k) * 0.05 * size), 0.035 * size, C(k % 2 ? '#ffe04a' : '#a8d94a')); } return b.geo();
}
export function palmGeo({ seed = 9, n = 9, h = 1.7 } = {}) { // テーブルヤシ
  const R = rng(seed), L = leaves(), b = new Bush(); for (let i = 0; i < n; i++) { const a = i * 2.4 + R(), q = 0.35 + 0.6 * (i / n), o = V(Math.cos(a), 0, Math.sin(a)), H = h * (1.12 - q * 0.45), pts = [V(0, 0, 0), o.clone().multiplyScalar(q * 0.22 * h).add(V(0, H * 0.55, 0)), o.clone().multiplyScalar(q * 0.55 * h).add(V(0, H * 0.92, 0)), o.clone().multiplyScalar(q * 0.98 * h).add(V(0, H * 0.86, 0))], c = new THREE.CatmullRomCurve3(pts); b.stem(pts, 0.014, 12); for (let k = 0; k < 13; k++) { const t = 0.36 + (k / 12) * 0.64, p = c.getPointAt(t), d = c.getTangentAt(t), sd = d.clone().cross(UP).normalize(), s = 0.5 * h / 1.7 * Math.sin(PI * (0.22 + 0.68 * (k / 12))); for (const m of k === 12 ? [0] : [-1, 1]) b.leaf(L.frond, p, sd.clone().multiplyScalar(m * 1.1).addScaledVector(d, m ? 0.75 : 1).add(V(0, m ? 0.22 : 0, 0)), s, UP, 0.85 + R() * 0.3); } } return b.geo();
}
function cactusGeo() { // 丸サボテン：ひだ・とげ・てっぺんの花
  const b = new Bush(), r = 0.4, N = 11, f = (a, v) => { const w = 1 + 0.13 * Math.cos(a * N), s = Math.sin(v * PI) ** 0.8 * w; return V(Math.cos(a) * r * s, r * (0.92 - 1.0 * Math.cos((1 - v) * PI) * -1) * 1.08, Math.sin(a) * r * s); }, P = [], K = [], I = [], nu = N * 6, nv = 14, c = C('#fff');
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = (i / nu) * PI * 2, v = j / nv, p = f(a, 0.06 + v * 0.93); P.push(p.x, p.y, p.z); c.set('#3f9560').lerp(C('#8fd48a'), 0.5 + 0.5 * Math.cos(a * N)); K.push(c.r, c.g, c.b); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, q = a + nu + 1; I.push(a, q, a + 1, a + 1, q, q + 1); } b.add(pack(P, K, I), new THREE.Matrix4());
  const sp = new THREE.ConeGeometry(0.004, 0.09, 4); sp.translate(0, 0.045, 0); const Q = new THREE.Quaternion(), W = C('#fff6dc'); for (let i = 0; i < N; i++) for (let j = 0; j < 7; j++) { const a = (i / N) * PI * 2, p = f(a, 0.2 + j * 0.105), o = V(Math.cos(a), (j - 2.4) * 0.28, Math.sin(a)).normalize(); for (const [x, y] of [[0, 0], [0.5, 0.2], [-0.5, 0.2], [0, -0.6]]) { const d = o.clone().add(V(-Math.sin(a) * x, y, Math.cos(a) * x)).normalize(); b.add(sp, new THREE.Matrix4().compose(p, Q.setFromUnitVectors(UP, d), V(1, 1, 1)), 1, W); } }
  const L = leaves(), t = V(0, 0.85, 0); for (const [n, l, s, o] of [[9, 0.5, 0.26, 0], [7, 1.3, 0.2, 0.3]]) for (let k = 0; k < n; k++) { const a = (k / n) * PI * 2 + o; b.leaf(L.petal, t, V(Math.cos(a), l, Math.sin(a)), s, UP); } b.bead(t.clone().add(V(0, 0.05, 0)), 0.045, C('#ffe04a')); return b.geo();
}

/* ---------- 机の上に置く鉢 ---------- */
let mat; const leafMat = () => { if (!mat) { mat = matte('#ffffff', { vertexColors: true, side: THREE.DoubleSide, roughness: 0.42, envMapIntensity: 0.7 }); mat.userData.solo = true; mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * .16;'); }; } return mat; };
const jelly = (r0, r1, h, seed = 3) => { const b = new Bush(), R = rng(seed), k = ['#ff8fc0', '#7fe0f0', '#ffe27a', '#b99cff', '#a4ecb0'].map(C); for (let y = 0.05; y < h; y += 0.085) { const r = r0 + (r1 - r0) * (y / h) - 0.05; for (let i = 0, n = Math.round(r * 44); i < n; i++) { const a = (i / n) * PI * 2 + y * 9; b.bead(V(Math.cos(a) * r, y + (R() - 0.5) * 0.03, Math.sin(a) * r), 0.052 + R() * 0.012, k[(R() * 5) | 0]); } } for (let i = 0; i < 26; i++) { const a = R() * 6.3, q = Math.sqrt(R()) * (r1 - 0.05); b.bead(V(Math.cos(a) * q, h - 0.02 + R() * 0.03, Math.sin(a) * q), 0.055, k[(R() * 5) | 0]); } return b.geo(); };
const glassPot = (r0, r1, h) => mesh(lathe([[0, 0], [r0, 0], [r0 + 0.02, 0.02], [r1 + 0.02, h + 0.1], [r1, h + 0.11], [r1 - 0.015, h + 0.1]], 40), new THREE.MeshStandardMaterial({ color: '#eaf6ff', transparent: true, opacity: 0.22, roughness: 0.04, emissive: '#a9c8f0', emissiveIntensity: 0.1, envMapIntensity: 2.6, depthWrite: false, side: THREE.DoubleSide }), { cast: false, order: 4 });
export function makePothos(o) { const g = group({ tap: 'plant' }), h = 0.36; g.add(mesh(jelly(0.26, 0.33, h), leafMat()), glassPot(0.27, 0.34, h)); const q = pothosGeo(o); q.translate(0, h, 0); g.add(mesh(q, leafMat())); return g; }
export function makePalm() { const g = group({ tap: 'plant' }), h = 0.62; g.add(mesh(jelly(0.42, 0.52, h, 12), leafMat()), glassPot(0.43, 0.53, h)); const q = palmGeo({ h: 1.9 }); q.translate(0, h, 0); g.add(mesh(q, leafMat())); return g; }
export function makeCactus() { const g = group({ tap: 'plant' }), p = matte('#ff9fbe', { roughness: 0.3, emissive: '#ff9fbe', emissiveIntensity: 0.14 }); g.add(mesh(lathe([[0, 0], [0.27, 0], [0.29, 0.02], [0.35, 0.36], [0.39, 0.37], [0.4, 0.4], [0.4, 0.48], [0.385, 0.5], [0.35, 0.49], [0.34, 0.42]], 40), p), mesh(new THREE.CylinderGeometry(0.345, 0.345, 0.04, 30), matte('#8a6a5c', { roughness: 0.95 }), { p: [0, 0.42, 0], cast: false })); const q = cactusGeo(); q.translate(0, 0.4, 0); g.add(mesh(q, leafMat())); return g; }
