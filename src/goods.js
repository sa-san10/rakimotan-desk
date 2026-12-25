// 1999〜2000年ごろの、机の上の雑貨。どれも架空の品。印刷物の絵は tools/build_goods.py が 1 枚にまとめたもの（assets/img/goods.webp）
import * as THREE from 'three';
import { V, matte, mesh, group, ball, rbox, lathe, tube, surface, canvasTex, rng } from './geo.js';
import { SPINE, SID, SW, SHT, drawSpines } from './spines.js';
import { cdTex } from './props.js';
import { SONG } from './audio.js';

const at = (g, x, y, z) => { g.translate(x, y, z); return g; }, flat = [-Math.PI / 2, 0, 0], PI = Math.PI;
const FONT = (w, s, f = 'ZenMaru') => `${w} ${s}px ${f}, "Yu Gothic UI", sans-serif`;
const plastic = (c, o = {}) => matte(c, { roughness: 0.2, emissive: c, emissiveIntensity: 0.16, envMapIntensity: 1.2, ...o });
const clear = (c, op = 0.32, o = {}) => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: op, roughness: 0.05, emissive: c, emissiveIntensity: 0.16, envMapIntensity: 2.4, depthWrite: false, ...o });
const metal = (c = '#d5d1e0', o = {}) => matte(c, { roughness: 0.28, metalness: 0.55, emissive: '#77738c', emissiveIntensity: 0.3, ...o });
const cyl = (r0, r1, h, m, o = {}, n = 26) => mesh(new THREE.CylinderGeometry(r0, r1, h, n), m, o);
const lit = (map, k = 1, o = {}) => new THREE.MeshBasicMaterial({ map, color: new THREE.Color(k, k, k), toneMapped: false, ...o });
const white = () => S.white ||= matte('#fbf8ff', { roughness: 0.5, emissive: '#c8c0e0', emissiveIntensity: 0.12 });
const ink = () => S.ink ||= matte('#2a2838', { roughness: 0.45 });
const discMat = () => { if (!S.disc) { const t = cdTex(); S.disc = matte('#ffffff', { map: t, roughness: 0.16, metalness: 0.25, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.32 }); } return S.disc; };
const paper = () => S.paper ||= matte('#f6ecdc', { roughness: 0.9, map: canvasTex(8, 64, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 8, 64); for (let y = 0; y < 64; y += 2) { x.fillStyle = `rgba(150,120,100,${0.14 + (y % 6) * 0.03})`; x.fillRect(0, y, 8, 1); } }) });
const S = {};

/* ---------- 印刷物 ---------- */
let RECT, print, foil;
export function initGoods(rect, tex) {
  RECT = rect; print = matte('#ffffff', { map: tex, roughness: 0.42, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.15 });
  // 見る向きで色が動く、キラキラのカード
  foil = matte('#ffffff', { map: tex, roughness: 0.18, metalness: 0.1, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.2, envMapIntensity: 1.6 }); foil.userData.solo = true;
  foil.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vFw; void main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFw = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vFw; void main() {').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 e = normalize(cameraPosition - vFw); vec2 c = floor(vMapUv * vec2(520., 600.)); float r = fract(sin(dot(c, vec2(12.99, 78.23))) * 43758.5), a = dot(e, vec3(3.1, 1.7, 2.3)) + vFw.x * .9 + vFw.z * .7 + r * .5, hi = pow(.5 + .5 * sin(a * 9. + r * 6.3), 6.);
        totalEmissiveRadiance += (.5 + .5 * cos(6.283 * (vec3(0., .33, .67) + a))) * (.1 + .5 * hi) * (.35 + diffuseColor.rgb * .65); }`);
  };
}
const uv = (g, k) => { const [u, v, w, h] = Array.isArray(k) ? k : RECT[k], a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, u + a.getX(i) * w, v + a.getY(i) * h); return g; };
const sheet = (k, w, h, o = {}) => mesh(uv(new THREE.PlaneGeometry(w, h), k), o.mat || print, { r: flat, cast: false, ...o }); // 上向きに寝かせた 1 枚
// すこし反った紙。c = 四すみの浮き [左奥, 右奥, 左手前, 右手前]
const curl = (k, w, h, c, m) => { const g = uv(new THREE.PlaneGeometry(w, h, 16, 16), k); g.rotateX(-PI / 2); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) / w * 2, z = P.getZ(i) / h * 2, q = (sx, sz) => Math.max(0, (x * sx + z * sz) / 2) ** 3; P.setY(i, 0.012 + c[0] * q(-1, -1) + c[1] * q(1, -1) + c[2] * q(-1, 1) + c[3] * q(1, 1)); } g.computeVertexNormals(); return mesh(g, m || print); };

// ひらいた雑誌：とじ目でくぼんで、外へなだらかに下がる
export function makeSpread() {
  const g = group({ tap: 'spread' }), W = 1.98, H = 2.64, y = (x) => { const u = Math.min(1, Math.abs(x) / W); return 0.03 + 0.2 * (1 - Math.exp(-u * 10)) * (1 - 0.66 * u * u); };
  const top = uv(new THREE.PlaneGeometry(W * 2, H, 72, 1), 'spread'); top.rotateX(-PI / 2); const P = top.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, y(P.getX(i))); top.computeVertexNormals(); g.add(mesh(top, print));
  const side = matte('#f3e8d8', { roughness: 0.9, map: paper().map, side: THREE.DoubleSide });
  for (const z of [-1, 1]) g.add(mesh(surface((u, v) => { const x = (u * 2 - 1) * W; return V(x, y(x) * v, (z * H) / 2); }, 72, 1), side, { cast: false })); for (const x of [-W, W]) g.add(mesh(surface((u, v) => V(x, y(x) * v, (u - 0.5) * H), 2, 1), side, { cast: false }));
  g.add(mesh(rbox(W * 2 + 0.06, H + 0.05, 0.022, 0.03, 0.006), plastic('#3b57c4'), { p: [0, 0.011, 0], r: flat })); return g;
}
// とじた雑誌・本（左とじ）
export function makeMag(k, { w = 1.72, h = 2.3, t = 0.12, c = '#3f6be0', tap = 'mag' } = {}) {
  const g = group({ tap }), cv = plastic(c, { roughness: 0.35 });
  g.add(mesh(new THREE.BoxGeometry(w - 0.05, t - 0.03, h - 0.05), paper(), { p: [0.005, t / 2, 0] }), mesh(rbox(w, h, 0.018, 0.02, 0.006), cv, { p: [0, 0.01, 0], r: flat }), mesh(rbox(w, h, 0.018, 0.02, 0.006), cv, { p: [0, t - 0.01, 0], r: flat }), mesh(rbox(0.04, h, t, 0.015, 0.008), cv, { p: [-w / 2 + 0.018, t / 2, 0], r: flat }), sheet(k, w - 0.015, h - 0.015, { p: [0.004, t + 0.002, 0] })); return g;
}
export function makeStickers() { const g = group({ tap: 'purikura' }); g.add(curl('purikura', 1.72, 1.147, [0, 0.03, 0, 0.2], S.stick ||= Object.assign(print.clone(), { side: THREE.DoubleSide, roughness: 0.2 }))); return g; }
export function makeSingles() { // 8cm CD の、たて長の紙ケース
  const g = group({ tap: 'single' }); ['cd3', 'cd2', 'cd1'].forEach((k, i) => { const c = group({ p: [(i - 1) * 0.42, 0.03 + i * 0.052, (i - 1) * 0.1], r: [0, 0.32 - i * 0.3, 0.012] }), h = 0.86 * RECT[k][4]; c.add(mesh(rbox(0.86, h, 0.046, 0.02, 0.008), plastic(['#4a2f94', '#e0358c', '#1f6fe0'][i]), { r: flat }), sheet(k, 0.845, h - 0.015, { p: [0, 0.0245, 0] })); g.add(c); }); return g;
}
export function makePhotos(live) { // 四角いインスタント写真。live は「らきカメラ」で写した絵が入る
  const g = group({ tap: 'photo' }), one = (m, x, z, a, y) => { const p = group({ p: [x, y, z], r: [0, a, 0] }, mesh(rbox(0.82, 0.98, 0.018, 0.02, 0.005), white(), { r: flat, line: '#8f86a8', lw: 0.005 })); m.position.set(0, 0.0115, -0.065); p.add(m); g.add(p); return p; }, pic = (k) => { const [u, v, w, h] = RECT[k], q = w * 2048 / (h * RECT._h), c = q < 1 ? [u, v + (h * (1 - q)) * 0.6, w, h * q] : [u, v, w, h]; return sheet(c, 0.71, 0.71); };
  one(pic('photo2'), -0.5, -0.1, 0.3, 0.012); one(pic('photo1'), 0.02, -0.26, 0.03, 0.034); one(pic('photo3'), 0.56, -0.04, -0.26, 0.056);
  const l = one(mesh(new THREE.PlaneGeometry(0.71, 0.71), lit(live, 0.62), { r: flat, cast: false }), 0.16, 0.42, 0.1, 0.078); l.userData.tap = 'live'; g.userData.live = l; return g;
}
export function makeCards() {
  const g = group({ tap: 'card' }), back = matte('#5a48b8', { emissive: '#5a48b8', emissiveIntensity: 0.3, roughness: 0.2, map: canvasTex(128, 180, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 180); x.fillStyle = '#8f7cf0'; x.fillRect(8, 8, 112, 164); x.fillStyle = '#ffe27a'; for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) if ((i + j) % 2) x.fillRect(16 + i * 20, 20 + j * 21, 14, 14); }) });
  [['b', -0.52, 0.02, 0.34, 0.012], ['card2', -0.06, -0.05, 0.1, 0.026], ['card1', 0.44, 0.05, -0.2, 0.04]].forEach(([k, x, z, a, y]) => { const h = k === 'b' ? 1.12 : 0.66 * RECT[k][4], c = group({ p: [x, y, z], r: [0, a, 0] }); c.add(mesh(rbox(0.68, h + 0.02, 0.012, 0.05, 0.003), white(), { r: flat })); c.add(k === 'b' ? mesh(new THREE.PlaneGeometry(0.64, h - 0.02), back, { p: [0, 0.008, 0], r: flat, cast: false }) : sheet(k, 0.66, h, { mat: foil, p: [0, 0.008, 0] })); g.add(c); }); return g;
}
export function makeCandy() { // ふくらんだ袋と、こぼれたラムネ
  const g = group({ tap: 'candy' }), w = 0.92, h = w * RECT.candy[4], f = (s) => { const q = uv(new THREE.PlaneGeometry(w, h, 24, 32), 'candy'); q.rotateX(-PI / 2); const P = q.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) / w * 2, z = P.getZ(i) / h * 2, e = Math.max(0, 1 - Math.abs(z / 0.9) ** 5), b = Math.max(0, 1 - Math.abs(x) ** 2.6) ** 0.7 * e; P.setY(i, 0.09 + s * 0.13 * b + 0.012 * Math.sin(x * 9 + z * 4) * e * (1 - Math.abs(x)) + (e < 0.02 ? 0.01 * Math.sin(P.getX(i) * 70) : 0)); P.setX(i, P.getX(i) * (1 - 0.05 * e)); } q.computeVertexNormals(); return q; };
  const m = S.bag ||= Object.assign(print.clone(), { roughness: 0.16, envMapIntensity: 1.8, side: THREE.DoubleSide }); g.add(mesh(f(1), m), mesh(f(-0.6), plastic('#7fe0ea', { side: THREE.DoubleSide })));
  const c = ['#ffb3cc', '#fff0a8', '#bfe9ff', '#c9f5d8', '#e0d0ff']; [[-0.62, 0.5], [-0.8, 0.22], [-0.66, 0.82], [0.62, 0.72], [-0.95, 0.62]].forEach(([x, z], i) => g.add(mesh(rbox(0.15, 0.15, 0.09, 0.035, 0.025), plastic(c[i], { roughness: 0.7 }), { p: [x, 0.05, z], r: [-PI / 2, 0, i * 0.8] }))); return g;
}

export function makeTelecas() { // テレホンカード 4 枚。うらは銀色、使った分だけ小さな穴があく
  const g = group({ tap: 'teleca' }), w = 0.95, h = 0.585; [['tel3', -0.42, 0.3, 0.42, 0.008], ['tel4', 0.4, 0.34, -0.3, 0.02], ['tel1', -0.2, -0.2, 0.12, 0.034], ['tel2', 0.52, -0.22, -0.16, 0.048]].forEach(([k, x, z, a, y], i) => {
    const c = group({ p: [x, y, z], r: [0, a, 0] }); c.add(mesh(rbox(w, h, 0.01, 0.045, 0.002), metal('#cfd2e6'), { r: flat }), mesh(uv(unit(new THREE.ShapeGeometry(card(w - 0.012, h - 0.012, 0.042), 5), w - 0.012, h - 0.012), k), print, { p: [0, 0.0065, 0], r: flat, cast: false })); for (let j = 0; j < i; j++) c.add(cyl(0.011, 0.011, 0.004, ink(), { p: [w / 2 - 0.05, 0.008, h / 2 - 0.07 - j * 0.07], cast: false }, 12)); g.add(c); }); return g;
}
const unit = (g, w, h) => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) / w + 0.5, a.getY(i) / h + 0.5); return g; };
const card = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b).lineTo(a - r, -b).quadraticCurveTo(a, -b, a, -b + r).lineTo(a, b - r).quadraticCurveTo(a, b, a - r, b).lineTo(-a + r, b).quadraticCurveTo(-a, b, -a, b - r).lineTo(-a, -b + r).quadraticCurveTo(-a, -b, -a + r, -b); return s; };
export function makeProf() { // リングでとじたプロフィール帳
  const g = makeMag('prof', { w: 1.5, h: 2.25, t: 0.17, c: '#ff9cc4', tap: 'prof' }), rg = metal('#ffd6e8', { emissive: '#ff9cc4' }); for (let i = 0; i < 13; i++) g.add(mesh(new THREE.TorusGeometry(0.105, 0.016, 7, 22), rg, { p: [-0.76, 0.09, -0.98 + i * 0.163], r: [0, 0, 0] })); ['#ffe27a', '#8fdcff', '#b8f0c8', '#cdb4ff'].forEach((c, i) => g.add(mesh(rbox(0.13, 0.3, 0.012, 0.04, 0.003), plastic(c), { p: [0.79, 0.055 + i * 0.026, -0.75 + i * 0.36], r: flat }))); return g;
}

/* ---------- ヘッドホン・ポケベル・カセット ---------- */
export function makePhones() { // 横に寝かせたヘッドホン。耳あてに星
  const g = group({ tap: 'headphone' }), b = plastic('#6db4ff'), w = white(), k = plastic('#ff9cc4'), u = group({ p: [0, 0.38, 0], r: [-1.83, 0, 0] }), R = 0.76, st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 + PI / 2, q = i % 2 ? 0.1 : 0.19; i ? st.lineTo(Math.cos(a) * q, Math.sin(a) * q) : st.moveTo(Math.cos(a) * q, Math.sin(a) * q); }
  const arc = (r, y) => Array.from({ length: 23 }, (_, i) => { const a = PI * (i / 22); return [Math.cos(a) * r, y + Math.sin(a) * r * 1.06, 0]; }), band = (r, wd, t, m) => { const P = arc(r, 0.34), gm = new THREE.BufferGeometry(), v = [], ix = [], n = 12; P.forEach(([x, y], i) => { const a = PI * (i / 22), e = 0.62 + 0.38 * Math.sin(a) ** 0.6; for (let j = 0; j <= n; j++) { const q = (j / n) * PI * 2, c = Math.cos(q), s = Math.sin(q), z = Math.sign(c) * Math.abs(c) ** 0.6 * wd * e, h = Math.sign(s) * Math.abs(s) ** 0.6 * t; v.push(x + Math.cos(a) * h, y + Math.sin(a) * h, z); } }); for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, c = a + n + 1; ix.push(a, a + 1, c, a + 1, c + 1, c); } gm.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); gm.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(v.length / 3 * 2), 2)); gm.setIndex(ix); gm.computeVertexNormals(); return mesh(gm, m); };
  u.add(band(R, 0.13, 0.045, b), band(R - 0.075, 0.11, 0.04, w));
  for (const s of [-1, 1]) { const c = group({ p: [s * (R - 0.02), 0.1, 0], r: [0, s * PI / 2, 0] }), rz = [PI / 2, 0, 0]; c.add(mesh(lathe([[0, 0.17], [0.2, 0.165], [0.31, 0.12], [0.35, 0.04], [0.345, -0.03], [0.3, -0.05]], 36), b, { r: rz }), mesh(new THREE.TorusGeometry(0.25, 0.105, 14, 34), w, { p: [0, 0, -0.12], s: [1, 1, 0.85] }), cyl(0.2, 0.2, 0.02, ink(), { p: [0, 0, -0.12], r: rz, cast: false }), mesh(new THREE.TorusGeometry(0.29, 0.014, 8, 36), k, { p: [0, 0, 0.135], cast: false }), mesh(new THREE.ExtrudeGeometry(st, { depth: 0.02, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.012, bevelSegments: 2 }), plastic('#ffe27a', { emissiveIntensity: 0.4 }), { p: [0, 0, 0.165], cast: false }), mesh(rbox(0.16, 0.36, 0.05, 0.05, 0.018), w, { p: [0, 0.26, 0.05] })); u.add(c); }
  g.add(u, mesh(tube([[-0.76, 0.1, 0.12], [-0.86, 0.03, 0.34], [-0.62, 0.022, 0.78], [-0.1, 0.022, 0.98], [0.42, 0.022, 0.8], [0.5, 0.03, 0.42], [0.16, 0.05, 0.34], [-0.08, 0.026, 0.66], [0.3, 0.022, 1.12], [0.78, 0.022, 1.2]], 0.02, 110), w), cyl(0.032, 0.032, 0.2, k, { p: [0.86, 0.034, 1.2], r: [0, 0, PI / 2] }, 14), cyl(0.014, 0.014, 0.16, metal('#ffe0a0'), { p: [1.02, 0.034, 1.2], r: [0, 0, PI / 2], cast: false }, 10)); return g;
}
export const PAGES = [['0840', 'おはよう'], ['14106', 'あいしてる'], ['39', 'サンキュー'], ['4649', 'よろしく'], ['0906', 'おくれる'], ['88951', 'はやく こい']];
export function makePager() { // 数字だけがとどくポケベル
  const g = group({ tap: 'pager' }), W = 0.74, D = 0.5, c = document.createElement('canvas'); c.width = 192; c.height = 64; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const draw = (i, on = 1) => { const x = c.getContext('2d'); x.fillStyle = on > 0.5 ? '#c8ff9a' : '#a8c48c'; x.fillRect(0, 0, 192, 64); x.fillStyle = '#21402a'; x.font = FONT(700, 15); x.textBaseline = 'middle'; x.fillText('✉ とどいた', 9, 13); x.font = '700 38px "Courier New", monospace'; x.fillText(PAGES[i][0], 9, 42); t.needsUpdate = true; }; draw(0);
  g.add(mesh(rbox(W, D, 0.15, 0.1, 0.045), plastic('#ff86b4', { emissiveIntensity: 0.22 }), { p: [0, 0.085, 0], r: flat, line: '#8f2f5c', lw: 0.007 }), mesh(rbox(0.56, 0.24, 0.03, 0.04, 0.01), ink(), { p: [-0.02, 0.163, -0.07], r: flat, cast: false }), mesh(new THREE.PlaneGeometry(0.5, 0.167), lit(t, 1.05), { p: [-0.02, 0.181, -0.07], r: flat, cast: false })); [['#ffe27a', -0.2], ['#fff6fb', 0], ['#8fdcff', 0.2]].forEach(([q, x]) => g.add(mesh(rbox(0.15, 0.075, 0.04, 0.035, 0.014), plastic(q), { p: [x, 0.165, 0.155], r: flat, cast: false }))); const led = mesh(ball(0.022, 10, 8), new THREE.MeshBasicMaterial({ color: '#5a1020' }), { p: [0.315, 0.166, -0.17], cast: false }); g.add(led);
  const q = tube([[-W / 2, 0.09, -0.12], [-0.52, 0.05, -0.06], [-0.6, 0.03, 0.12], [-0.5, 0.03, 0.32], [-0.62, 0.03, 0.5]], 0.012, 40); g.add(mesh(q, metal('#ffe0a0'))); ['#ffb3cc', '#fff0a8', '#bfe9ff', '#c9f5d8'].forEach((k, i) => g.add(mesh(ball(0.045, 12, 9), plastic(k), { p: [[-0.585, 0.045, 0.03], [-0.6, 0.045, 0.14], [-0.555, 0.045, 0.24], [-0.51, 0.045, 0.34]][i] }))); Object.assign(g.userData, { draw, led }); return g;
}
export function makeCarts() { // ゲームのカセット：上がまるい、すける色のプラスチック
  const g = group({ tap: 'cart' }), sh = new THREE.Shape(); sh.moveTo(-0.3, -0.36).lineTo(0.3, -0.36).lineTo(0.3, 0.14).quadraticCurveTo(0.3, 0.36, 0, 0.38).quadraticCurveTo(-0.3, 0.36, -0.3, 0.14).lineTo(-0.3, -0.36);
  const t = canvasTex(768, 256, (x) => { const P = [['#3b3fb0', 'ほしあつめ', ['...X...', '...X...', '..XXX..', 'XXXXXXX', '.XXXXX.', '.XX.XX.', '.X...X.'], '#ffe27a'], ['#ff8a5c', 'ねこダッシュ', ['X...X......', 'XXXXX.....X', 'X.X.X.....X', 'XXXXXXXXXX.', '.XXXXXXXXX.', '.X.X...X.X.'], '#fff3d6'], ['#2fa58c', 'フロッピーの森', ['XXXXXXX.', 'X.XXX.XX', 'X.XXX.XX', 'XXXXXXXX', 'X......X', 'X......X', 'X......X'], '#d6fff0']]; P.forEach(([b, n, m, c], i) => { x.fillStyle = b; x.fillRect(i * 256, 0, 256, 256); x.fillStyle = 'rgba(255,255,255,.16)'; for (let k = 0; k < 14; k++) x.fillRect(i * 256 + (k * 61) % 248, (k * 97) % 170, 8, 8); const s = Math.min(17, 200 / m[0].length); x.fillStyle = c; m.forEach((r, j) => [...r].forEach((q, k) => q === 'X' && x.fillRect(i * 256 + 128 + (k - m[0].length / 2) * s, 96 + (j - m.length / 2) * s, s + 0.5, s + 0.5))); x.fillStyle = 'rgba(255,255,255,.94)'; x.fillRect(i * 256, 188, 256, 68); x.fillStyle = b; x.font = FONT(400, 34, 'Mochiy'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, i * 256 + 128, 224); }); }), m = matte('#ffffff', { map: t, roughness: 0.35, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.18 });
  const e = new THREE.ExtrudeGeometry(sh, { depth: 0.09, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.022, bevelSegments: 3, curveSegments: 10 }); [['#7f7bff', -0.6, 0.34, 0.3, 0.03], ['#ffb03c', 0.56, 0.3, -0.26, 0.03], ['#4fd0b0', -0.02, -0.34, 0.05, 0.03]].forEach(([c, x, z, a, y], i) => { const o = group({ p: [x, y, z], r: [0, a, 0] }); o.add(mesh(e, plastic(c, { emissiveIntensity: 0.26 }), { r: flat }), mesh(uv(new THREE.PlaneGeometry(0.47, 0.47), [i / 3, 0, 1 / 3, 1]), m, { p: [0, 0.115, 0.05], r: flat, cast: false })); for (let k = 0; k < 5; k++) o.add(mesh(rbox(0.3 - Math.abs(k - 2) * 0.05, 0.016, 0.01, 0.006, 0.002), ink(), { p: [0, 0.113, -0.32 + k * 0.032], r: flat, cast: false })); g.add(o); }); return g;
}

/* ---------- 立てた本とゲームの箱（背の文字は 1 枚の絵にまとめる） ---------- */
const spines = () => { const t = canvasTex(2048, SHT, (x) => drawSpines(x)); return matte('#ffffff', { map: t, roughness: 0.4, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.16 }); };
export const spineOf = (id) => { const i = SID.indexOf(id); return i < 0 ? null : { tex: (S.sp ||= spines()).map, uv: [(i * SW) / 2048, 0, SW / 2048, 1] }; };
export function makeShelf(ids, lean = [], out = []) { // 背をこちらに向けて立てた本。1 冊ずつタップできる。lean の本は左どなりにもたれる（左下の角が床につく）。out は手前への出っぱり（見る向きの手前の本が、となりの題名をかくさないように決める）
  const g = group(), m = S.sp ||= spines(), D = 1.45, gap = 0.014; let x = 0, prev = 0;
  ids.forEach((id, j) => {
    const [, c, , t, h] = SPINE[id], i = SID.indexOf(id), L = lean.includes(j), a = L ? 0.15 : 0, bm = matte(c, { roughness: 0.42, emissive: c, emissiveIntensity: 0.16 }); if (L) x += Math.min(h * Math.sin(a), prev * Math.tan(a)) + gap;
    const b = group({ tap: 'book', p: [x, 0, out[j] || 0], r: [0, 0, a] }); Object.assign(b.userData, { bk: id, t, h, D, z0: b.position.z });
    for (const q of [0.018, t - 0.018]) b.add(mesh(rbox(D, h, 0.035, 0.02, 0.01), bm, { p: [q, h / 2, 0], r: [0, PI / 2, 0] }));
    b.add(mesh(rbox(t, h, 0.05, 0.03, 0.02), bm, { p: [t / 2, h / 2, D / 2 - 0.02] }), mesh(uv(new THREE.PlaneGeometry(t - 0.024, h - 0.03), [(i * SW) / 2048, 0, SW / 2048, 1]), m, { p: [t / 2, h / 2, D / 2 + 0.0065], cast: false }), mesh(new THREE.BoxGeometry(D - 0.08, h - 0.08, t - 0.07), paper(), { p: [t / 2, h / 2 - 0.005, -0.03], r: [0, PI / 2, 0] })); g.add(b); x += t * Math.cos(a) + gap; prev = h;
  }); g.userData.w = x - gap; return g;
}
export function makeBox(k, c, w = 1.62, t = 0.4) { // パソコンゲームの箱
  const h = w * RECT[k][4], g = group({ tap: k }); g.add(mesh(rbox(w, h, t, 0.03, 0.015), plastic(c, { roughness: 0.3 }), { p: [0, h / 2, 0], line: '#2a2450', lw: 0.008 }), mesh(uv(new THREE.PlaneGeometry(w - 0.02, h - 0.02), k), print, { p: [0, h / 2, t / 2 + 0.003], cast: false })); g.userData.h = h; return g;
}

/* ---------- MD ---------- */
const MDC = { aqua: '#38c6d6', pink: '#ff7fae', lime: '#a6de3a', grape: '#9a6cf0' };
function md(c, name) { // 72 x 68 x 5mm。右に金属のシャッター、左にラベル
  const g = group(), b = plastic(MDC[c], { roughness: 0.12 }); g.add(mesh(rbox(0.86, 0.8, 0.075, 0.035, 0.016), b, { r: flat, line: '#4a3f78', lw: 0.006 }), cyl(0.37, 0.37, 0.006, discMat(), { p: [-0.03, 0.039, 0], cast: false }, 44), cyl(0.12, 0.12, 0.01, metal(), { p: [-0.03, 0.041, 0], cast: false }));
  g.add(mesh(rbox(0.28, 0.44, 0.09, 0.015, 0.006), metal(), { p: [0.3, 0, -0.02], r: flat }), mesh(new THREE.PlaneGeometry(0.34, 0.62), matte('#fff', { roughness: 0.5, emissive: '#fff', emissiveIntensity: 0.05, map: canvasTex(128, 232, (x) => { x.fillStyle = '#fffaf2'; x.fillRect(0, 0, 128, 232); x.fillStyle = MDC[c]; x.fillRect(0, 0, 128, 34); x.save(); x.translate(76, 52); x.rotate(PI / 2); x.fillStyle = '#4a3f78'; x.font = FONT(700, 27, 'Mochiy'); x.textBaseline = 'middle'; x.fillText(name, 0, 0, 168); x.restore(); x.fillStyle = 'rgba(80,60,130,.3)'; for (const q of [30, 108]) x.fillRect(q, 50, 2, 170); }) }), { p: [-0.235, 0.0475, 0], r: flat, cast: false })); g.scale.set(0.93, 0.74, 0.93); return g; // ここで 72 x 68 x 5mm（1 = 90mm）になる
}
export function makeMDs() { const g = group({ tap: 'md' }), l = [['grape', 'オルゴール集', 0, 0, 0.3], ['lime', 'なつの録音', 0.1, 0.03, 0.12], ['pink', 'ひみつ', -0.13, 0.07, 0.5]]; l.forEach(([c, n, x, z, a], i) => { const m = md(c, n); m.position.set(x, 0.034 + i * 0.068, z); m.rotation.y = a; g.add(m); }); return g; }
export function makePlayer() { // 透けるふたのポータブル MD プレーヤーと、リモコンつきのイヤホン
  const g = group({ tap: 'mdp' }), W = 1.3, D = 1.02, tl = plastic('#5fd3d0'), pk = plastic('#ff8fb6'), cv = clear('#a9f4ee', 0.3);
  g.add(mesh(rbox(W, D, 0.13, 0.11, 0.04), tl, { p: [0, 0.07, 0], r: flat, line: '#1c5a68', lw: 0.008 }), mesh(rbox(W + 0.015, D + 0.015, 0.045, 0.115, 0.012), pk, { p: [0, 0.145, 0], r: flat }), mesh(rbox(W - 0.1, D - 0.1, 0.03, 0.08, 0.008), plastic('#2c6f7c'), { p: [0, 0.165, 0], r: flat, cast: false }));
  const d = group({ p: [-0.18, 0.192, 0] }, cyl(0.413, 0.413, 0.012, discMat(), { cast: false }, 48), cyl(0.12, 0.12, 0.02, metal(), { cast: false }), mesh(rbox(0.12, 0.02, 0.012, 0.005, 0.002), ink(), { p: [0, 0.013, 0], r: flat, cast: false })); g.add(d, mesh(rbox(W, D, 0.115, 0.11, 0.045), cv, { p: [0, 0.222, 0], r: flat, cast: false, order: 4 }));
  const lc = document.createElement('canvas'); lc.width = 128; lc.height = 64; const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace; const draw = (on, k = 0) => { const x = lc.getContext('2d'); x.fillStyle = on ? '#b6ffd8' : '#8fb8a8'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#16463e'; x.font = FONT(700, 26); x.textBaseline = 'middle'; if (on) { const T = `♪ ${SONG}　　`, w = x.measureText(T).width, q = (k * 24) % w; x.fillText(T, 8 - q, 22); x.fillText(T, 8 - q + w, 22); } else x.fillText('とまる', 8, 22); for (let i = 0; i < 9; i++) { const h = on ? 4 + Math.abs(Math.sin(k * 3 + i * 1.7)) * 16 : 3; x.fillRect(8 + i * 13, 60 - h, 9, h); } lt.needsUpdate = true; }; draw(true);
  const panel = (w, h) => group({}, mesh(rbox(w + 0.07, h + 0.07, 0.03, 0.04, 0.01), ink(), { r: flat, cast: false }), mesh(new THREE.PlaneGeometry(w, h), lit(lt, 1), { p: [0, 0.0165, 0], r: flat, cast: false })); const p = panel(0.3, 0.17); p.position.set(0.41, 0.285, -0.24); g.add(p);
  for (let i = 0; i < 3; i++) g.add(mesh(rbox(0.13, 0.13, 0.03, 0.06, 0.012), i ? white() : pk, { p: [0.41, 0.287, 0.02 + i * 0.165], r: flat, cast: false })); for (let i = 0; i < 4; i++) g.add(mesh(rbox(0.16, 0.055, 0.03, 0.025, 0.01), white(), { p: [-0.42 + i * 0.22, 0.075, D / 2 + 0.004], cast: false }));
  const cord = (pts, r = 0.017) => mesh(tube(pts, r, 90), white()), y = 0.022, bud = (x, z, a) => { const b = group({ p: [x, 0.085, z], r: [0, a, 0] }); b.add(mesh(lathe([[0, 0], [0.05, 0], [0.09, 0.03], [0.095, 0.07], [0.07, 0.1], [0, 0.11]], 22), white(), { r: [0, 0, -PI / 2] }), cyl(0.066, 0.066, 0.012, ink(), { p: [0.107, 0, 0], r: [0, 0, PI / 2], cast: false }), cyl(0.026, 0.034, 0.22, white(), { p: [0.03, -0.03, 0.1], r: [PI / 2, 0, 0] })); g.add(b); };
  g.add(cord([[-0.62, 0.08, 0.3], [-0.78, 0.05, 0.34], [-1.0, y, 0.5], [-1.12, y, 0.84], [-0.86, y, 1.12], [-0.5, y, 1.02], [-0.42, y, 0.8], [-0.66, y + 0.03, 0.66], [-0.92, y + 0.03, 0.92], [-0.72, y, 1.3], [-0.3, y, 1.38]]), cyl(0.03, 0.03, 0.12, white(), { p: [-0.68, 0.08, 0.31], r: [0, 0, PI / 2] }, 14));
  const rm = panel(0.36, 0.13); rm.position.set(-0.1, 0.085, 1.4); rm.rotation.y = -0.08; rm.add(mesh(rbox(0.56, 0.2, 0.09, 0.06, 0.03), tl, { p: [0, -0.03, 0], r: flat })); g.add(rm);
  g.add(cord([[0.16, y, 1.42], [0.36, y, 1.46], [0.56, y, 1.4], [0.7, y, 1.22], [0.86, y + 0.02, 1.13]]), cord([[0.36, y, 1.46], [0.6, y, 1.56], [0.88, y, 1.56], [1.1, y + 0.02, 1.52]])); bud(0.88, 1.0, -0.3); bud(1.14, 1.4, 0.25); Object.assign(g.userData, { disc: d, draw }); return g;
}

/* ---------- 文具・カメラ・カプセル ---------- */
export function makePens() { // ラメ入りのゲルインキボールペン
  const g = group({ tap: 'pen' }); [['#ff9cc2', -0.32, 0.18, 0.24], ['#ffe48a', 0.02, 0, 0.5], ['#9fd8ff', 0.36, -0.12, 0.72], ['#c9b0ff', 0.1, 0.42, 0.06]].forEach(([c, x, z, a]) => {
    const p = group({ p: [x, 0.062, z], r: [0, -a, 0] }), k = plastic(c), cl = clear('#f2ecff', 0.34), rx = { r: [0, 0, PI / 2] }, X = (px, o = {}) => ({ p: [px, 0, 0], ...rx, ...o });
    p.add(cyl(0.028, 0.028, 1.02, plastic(c, { emissiveIntensity: 0.4 }), X(0.2, { cast: false }), 12), cyl(0.055, 0.055, 1.05, cl, X(0.2, { order: 4 }), 20), cyl(0.058, 0.055, 0.05, k, X(0.745), 20), cyl(0.064, 0.064, 0.56, k, X(-0.58), 20), cyl(0.045, 0.064, 0.05, k, X(-0.885), 20), cyl(0.066, 0.066, 0.03, metal(), X(-0.31), 20), mesh(rbox(0.46, 0.035, 0.018, 0.012, 0.006), k, { p: [-0.62, 0.085, 0], r: [PI / 2, 0, 0] }), mesh(rbox(0.04, 0.05, 0.035, 0.01, 0.006), k, { p: [-0.83, 0.066, 0] })); g.add(p);
  }); return g;
}
export function makeCamera() { // 紙の巻いてある、使い捨てカメラ
  const g = group({ tap: 'camera' }), W = 1.38, H = 0.86, D = 0.4, bk = plastic('#34323f', { roughness: 0.4 }), ye = plastic('#ffd92e', { roughness: 0.4 });
  g.add(mesh(rbox(W, H, D, 0.1, 0.04), bk, { p: [0, H / 2, 0], line: '#1d1a2c', lw: 0.008 }), mesh(rbox(W - 0.1, H - 0.1, D + 0.035, 0.03, 0.012), ye, { p: [0, H / 2, 0] }), mesh(uv(new THREE.PlaneGeometry(W - 0.12, H - 0.12), 'camera'), print, { p: [0, H / 2, D / 2 + 0.019], cast: false }));
  const f = D / 2 + 0.02, cy = H / 2 + 0.03, rz = [PI / 2, 0, 0]; g.add(cyl(0.165, 0.185, 0.07, bk, { p: [0, cy, f + 0.03], r: rz }, 36), cyl(0.11, 0.13, 0.05, ink(), { p: [0, cy, f + 0.075], r: rz }, 30), mesh(new THREE.TorusGeometry(0.14, 0.012, 8, 36), metal(), { p: [0, cy, f + 0.068], cast: false }), mesh(ball(0.085, 20, 12), plastic('#6a7fe0', { roughness: 0.04, envMapIntensity: 3 }), { p: [0, cy, f + 0.07], s: [1, 1, 0.5], cast: false }));
  const fl = plastic('#f4f1ff', { emissiveIntensity: 0.45 }); g.add(mesh(rbox(0.32, 0.17, 0.05, 0.03, 0.012), bk, { p: [0.47, 0.69, f] })); const lamp = mesh(rbox(0.27, 0.12, 0.05, 0.02, 0.01), fl, { p: [0.47, 0.69, f + 0.012], cast: false }); g.add(lamp); for (let i = 0; i < 6; i++) g.add(mesh(new THREE.BoxGeometry(0.008, 0.115, 0.01), metal(), { p: [0.365 + i * 0.042, 0.69, f + 0.036], cast: false }));
  g.add(mesh(rbox(0.21, 0.13, 0.05, 0.02, 0.01), bk, { p: [0, 0.74, f] }), mesh(rbox(0.15, 0.08, 0.05, 0.01, 0.005), plastic('#7f8fd8', { roughness: 0.05, envMapIntensity: 2.5 }), { p: [0, 0.74, f + 0.006], cast: false }), cyl(0.085, 0.085, 0.05, metal('#e4e0ec'), { p: [-0.42, H + 0.012, 0.02] }), cyl(0.06, 0.06, 0.03, plastic('#ff5f95'), { p: [-0.42, H + 0.045, 0.02] }), mesh(rbox(0.2, 0.12, 0.02, 0.03, 0.008), ink(), { p: [0.05, H + 0.004, 0], r: flat }));
  const wh = group({ p: [0.5, H - 0.03, -0.13] }); wh.add(cyl(0.15, 0.15, 0.07, bk, {}, 30)); for (let i = 0; i < 24; i++) wh.add(mesh(new THREE.BoxGeometry(0.014, 0.07, 0.02), ink(), { p: [Math.cos(i * PI / 12) * 0.15, 0, Math.sin(i * PI / 12) * 0.15], r: [0, -i * PI / 12, 0], cast: false })); g.add(wh); Object.assign(g.userData, { lamp, wheel: wh }); return g;
}
export function makeCapsule() { // ガチャガチャのカプセル。中は小さな星のおもちゃ
  const g = group({ tap: 'capsule' }), r = 0.42, sh = new THREE.Shape(); for (let i = 0; i < 40; i++) { const a = (i / 40) * PI * 2 + PI / 2, q = 0.17 + 0.05 * Math.cos(a * 5 - PI / 2 * 5); i ? sh.lineTo(Math.cos(a) * q, Math.sin(a) * q) : sh.moveTo(Math.cos(a) * q, Math.sin(a) * q); }
  const st = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 4 }), toy = group({ p: [0, -0.06, 0], r: [-0.2, 0.3, 0.12] }, mesh(st, plastic('#ffd84a', { emissiveIntensity: 0.4 }), { p: [0, 0, -0.04] })); for (const x of [-0.06, 0.06]) toy.add(mesh(ball(0.02, 10, 8), ink(), { p: [x, 0.03, 0.075], cast: false })); toy.add(mesh(ball(0.03, 10, 8), plastic('#ff8fb0'), { p: [0, -0.02, 0.07], s: [1, 0.6, 0.5], cast: false }), mesh(tube([[0, 0.2, 0], [0.02, 0.27, 0], [0.08, 0.29, 0], [0.09, 0.24, 0]], 0.014, 16), plastic('#4fb4f0')));
  const roll = group({ p: [0, r, 0], r: [0.32, 0, 0.24] }, toy, mesh(new THREE.SphereGeometry(r, 36, 14, 0, PI * 2, PI / 2, PI / 2), clear('#ff7fae', 0.72, { side: THREE.DoubleSide }), { order: 3 }), mesh(new THREE.SphereGeometry(r, 36, 14, 0, PI * 2, 0, PI / 2), clear('#f4f0ff', 0.2, { emissiveIntensity: 0.3 }), { cast: false, order: 4 }), mesh(new THREE.TorusGeometry(r, 0.02, 8, 44), plastic('#ff9cc0'), { r: [PI / 2, 0, 0] })); g.add(roll); g.userData.roll = roll; return g;
}

/* ---------- 光るもの ---------- */
export function makeLava() { // ラバライト：中の玉は、しずくの形（距離の式）をその場で追って描く
  const g = group({ tap: 'lava' }), m = metal('#b7acd0'), Y0 = 0.98, Y1 = 2.62, R0 = 0.45, R1 = 0.235;
  g.add(mesh(lathe([[0, 0], [0.5, 0], [0.53, 0.03], [0.53, 0.09], [0.47, 0.16], [0.25, 0.56], [0.25, 0.6], [0.46, 0.96], [0.48, 1.0], [0.44, 1.02]], 48), m), mesh(lathe([[0.25, 2.58], [0.265, 2.6], [0.255, 2.68], [0.15, 3.02], [0.12, 3.06], [0, 3.07]], 40), m));
  const U = { t: { value: 0 }, a: { value: new THREE.Color('#ff5a3c') }, b: { value: new THREE.Color('#ffc23c') }, l: { value: new THREE.Color('#c23a86') } };
  const liq = mesh(lathe([[0, Y0], [R0, Y0], [R1, Y1], [0, Y1]], 40), new THREE.ShaderMaterial({ uniforms: U, toneMapped: false, vertexShader: 'varying vec3 p, c; void main(){ p = position; c = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 p, c; uniform float t; uniform vec3 a, b, l;
      float sm(float x, float y, float k){ float h = clamp(.5 + .5 * (y - x) / k, 0., 1.); return mix(y, x, h) - k * h * (1. - h); }
      float D(vec3 q){ float d = q.y - 1.06 - .05 * sin(q.x * 7. + t * .6) * cos(q.z * 6.), e = 2.56 - q.y; d = sm(d, e, .12); for (int i = 0; i < 6; i++) { float f = float(i), h = .5 + .5 * sin(t * (.21 + f * .037) + f * 2.4), y = mix(1.04, 2.5, h), w = mix(.2, .07, h); d = sm(d, length((q - vec3(cos(f * 2.1 + t * .13) * w, y, sin(f * 3.7 + t * .11) * w)) * vec3(1., .86 + .1 * sin(t * .7 + f), 1.)) - mix(.17, .085, fract(f * .37 + .2)), .11); } return d; }
      void main(){ vec3 r = normalize(p - c), q = p; float s = 0., k = 0.; for (int i = 0; i < 28; i++) { float d = D(q); if (d < .006) { k = 1.; break; } s += max(d * .8, .012); if (s > 1.1) break; q = p + r * s; float R = mix(.45, .235, clamp((q.y - .98) / 1.64, 0., 1.)); if (length(q.xz) > R + .01 && s > .03) break; }
        float h = clamp((p.y - .98) / 1.64, 0., 1.); vec3 o = mix(l * .85, l * .2, h) + b * .42 * exp(-h * 6.);
        if (k > .5) { vec2 e = vec2(.012, 0.); vec3 n = normalize(vec3(D(q + e.xyy) - D(q - e.xyy), D(q + e.yxy) - D(q - e.yxy), D(q + e.yyx) - D(q - e.yyx))); float y = clamp((q.y - 1.) / 1.6, 0., 1.), u = .5 - .5 * n.y; o = mix(b * 1.75, a * 1.15, clamp(y * .75 + (1. - u) * .45, 0., 1.)) + b * .5 * pow(1. - max(0., dot(n, -r)), 2.5); }
        gl_FragColor = vec4(o, 1.); }` }), { cast: false, recv: false }); liq.material.userData.solo = true; g.add(liq);
  g.add(mesh(lathe([[R0 + 0.012, Y0], [R1 + 0.014, Y1]], 40), clear('#ffffff', 0.05, { emissiveIntensity: 0, envMapIntensity: 1.6 }), { cast: false, order: 4 })); Object.assign(g.userData, { U, boost: 0, hue: 0 }); return g;
}
export const LAVA = [['#ff5a3c', '#ffc23c', '#c23a86'], ['#3fd06a', '#e6ff5a', '#1f6f9a'], ['#ff5fb0', '#ffb0e0', '#5a3ac0'], ['#4a9cff', '#8ff6ff', '#4a2f9c']].map((a) => a.map((c) => new THREE.Color(c)));
const SEG = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcfgd'];
export function makeClock() { // 透ける目ざまし時計。いまの時刻を出す
  const g = group({ tap: 'clock' }), c = document.createElement('canvas'); c.width = 256; c.height = 96; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; let was = '';
  const draw = (blink) => { const d = new Date(), h = d.getHours(), k = `${h}:${d.getMinutes()}:${blink}`; if (k === was) return; was = k; const x = c.getContext('2d'); x.fillStyle = '#07120f'; x.fillRect(0, 0, 256, 96); x.lineCap = 'round'; x.lineWidth = 8; const dig = (n, ox) => { const w = 32, a = [ox, 16], P = { a: [0, 0, 1, 0], b: [1, 0, 1, 1], c: [1, 1, 1, 2], d: [0, 2, 1, 2], e: [0, 1, 0, 2], f: [0, 0, 0, 1], g: [0, 1, 1, 1] }; for (const s in P) { x.strokeStyle = n >= 0 && SEG[n].includes(s) ? '#8dffb0' : '#0e2a20'; const q = P[s], e = 6, vt = q[0] === q[2]; x.beginPath(); x.moveTo(a[0] + q[0] * w + (vt ? 0 : e), a[1] + q[1] * w + (vt ? e : 0)); x.lineTo(a[0] + q[2] * w - (vt ? 0 : e), a[1] + q[3] * w - (vt ? e : 0)); x.stroke(); } };
    const H = h % 12 || 12, M = d.getMinutes(); dig(H > 9 ? 1 : -1, 26); dig(H % 10, 76); dig((M / 10) | 0, 144); dig(M % 10, 194); x.fillStyle = blink ? '#8dffb0' : '#0e2a20'; x.fillRect(122, 34, 8, 8); x.fillRect(122, 58, 8, 8); x.fillStyle = '#ffb84a'; x.font = '700 15px sans-serif'; x.fillText(h < 12 ? 'AM' : 'PM', 4, h < 12 ? 24 : 86); t.needsUpdate = true; }; draw(1);
  const W = 1.7, H = 0.82, D = 0.62, b = rbox(W, H, D, 0.2, 0.1, 5), pcb = plastic('#3f9a72', { roughness: 0.5 }); g.add(mesh(b, clear('#dff2ff', 0.24), { p: [0, H / 2 + 0.05, 0], order: 4 }), mesh(rbox(W - 0.2, H - 0.22, 0.04, 0.05, 0.01), pcb, { p: [0, H / 2 + 0.05, 0.02] }), mesh(rbox(W - 0.28, 0.42, 0.06, 0.05, 0.015), ink(), { p: [0, 0.54, 0.235], cast: false }), mesh(new THREE.PlaneGeometry(W - 0.34, 0.36 * (W - 0.34) / 0.96 * 0.72), lit(t, 1.25), { p: [0, 0.54, 0.267], cast: false }));
  for (let i = 0; i < 9; i++) g.add(mesh(rbox(0.1 + (i % 3) * 0.05, 0.08, 0.1, 0.02, 0.008), [ink(), metal(), plastic('#ffb84a')][i % 3], { p: [-0.62 + i * 0.155, 0.25 + (i % 2) * 0.09, -0.07], cast: false })); ['#ff8fb6', '#ffd45a', '#7fd8ee', '#fff'].forEach((q, i) => g.add(mesh(rbox(0.22, 0.09, 0.05, 0.04, 0.015), plastic(q), { p: [-0.48 + i * 0.32, 0.2, D / 2 - 0.005], cast: false })));
  g.add(mesh(rbox(0.8, 0.26, 0.08, 0.1, 0.03), plastic('#7fd8ee'), { p: [0, H + 0.07, 0], r: flat })); for (const x of [-0.6, 0.6]) g.add(mesh(rbox(0.16, 0.4, 0.06, 0.03, 0.015), plastic('#7fd8ee'), { p: [x, 0.03, 0], r: flat })); g.userData.draw = draw; return g;
}

/* ---------- パソコンのまわり ---------- */
export function makeSpindle() { // CD-R の筒
  const g = group({ tap: 'spindle' }), bk = plastic('#2f2c3c', { roughness: 0.35 }), rim = matte('#8d86ad', { roughness: 0.25, metalness: 0.3 }); g.add(cyl(0.82, 0.86, 0.09, bk, { p: [0, 0.045, 0] }, 56), cyl(0.09, 0.09, 1.1, bk, { p: [0, 0.6, 0] })); for (let i = 0; i < 17; i++) g.add(mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.026, 56), rim, { p: [Math.sin(i * 7) * 0.006, 0.112 + i * 0.034, Math.cos(i * 5) * 0.006], cast: false })); g.add(cyl(0.72, 0.72, 0.012, discMat(), { p: [0, 0.71, 0], cast: false }, 56));
  g.add(mesh(lathe([[0.8, 0.09], [0.8, 1.18], [0.76, 1.25], [0.2, 1.27], [0.17, 1.32], [0.17, 1.38], [0, 1.39]], 56), clear('#efeaff', 0.17, { side: THREE.DoubleSide }), { order: 4 }), mesh(new THREE.TorusGeometry(0.8, 0.012, 6, 60), clear('#ffffff', 0.7), { p: [0, 1.19, 0], r: [PI / 2, 0, 0], cast: false, order: 5 })); return g;
}
export function makeWebcam() { // まるいカメラ。モニターのふちに、足をかけて乗せる
  const g = group({ tap: 'webcam' }), w = plastic('#e9e2ee', { roughness: 0.25 }); const h = group({ p: [0, 0.48, 0.02], r: [0.12, 0.1, 0] }); h.add(mesh(ball(0.32, 36, 26), w, { line: '#4b4468', lw: 0.008 }), mesh(new THREE.TorusGeometry(0.319, 0.008, 6, 48), ink(), { r: [0, PI / 2, 0], cast: false }), cyl(0.17, 0.2, 0.1, ink(), { p: [0, 0, 0.27], r: [PI / 2, 0, 0] }, 34), mesh(new THREE.TorusGeometry(0.17, 0.018, 8, 36), metal(), { p: [0, 0, 0.32], cast: false }), mesh(ball(0.1, 20, 12), plastic('#40508f', { roughness: 0.03, envMapIntensity: 3.2 }), { p: [0, 0, 0.3], s: [1, 1, 0.5], cast: false }));
  const led = mesh(ball(0.022, 10, 8), new THREE.MeshBasicMaterial({ color: '#5dff7a' }), { p: [0.13, 0.2, 0.225], cast: false }); h.add(led); g.add(h, cyl(0.06, 0.09, 0.14, w, { p: [0, 0.13, 0] }), mesh(rbox(0.58, 0.44, 0.07, 0.12, 0.03), w, { p: [0, 0.045, -0.02], r: flat, line: '#4b4468', lw: 0.006 })); g.add(mesh(tube([[0.05, 0.42, -0.28], [0.2, 0.46, -0.5], [0.38, 0.2, -0.72], [0.4, 0.05, -1.1], [0.7, 0.03, -1.8]], 0.024, 40), ink())); Object.assign(g.userData, { head: h, led }); return g;
}
export const NOTES = [['#fff08a', ['パスワード', 'ひみつ！'], '★'], ['#ffb3d1', ['23じから', 'ネット'], '♪'], ['#a9ecff', ['バグ＝仕様'], '◎']];
export function makeNote(i) { // ふせん。上だけ貼りついて、下がすこし浮く
  const [c, l, k] = NOTES[i], t = canvasTex(192, 192, (x) => { x.fillStyle = c; x.fillRect(0, 0, 192, 192); x.fillStyle = 'rgba(80,40,100,.08)'; x.fillRect(0, 0, 192, 34); x.fillStyle = '#4a3a86'; x.textAlign = 'center'; x.font = FONT(700, 32); l.forEach((s, j) => x.fillText(s, 96, 78 + j * 40, 176)); x.fillText(k, 150, 176); });
  const g = new THREE.PlaneGeometry(0.4, 0.4, 1, 10), P = g.attributes.position; for (let j = 0; j < P.count; j++) { const y = P.getY(j) - 0.2; P.setY(j, y); P.setZ(j, 0.012 + 0.1 * Math.max(0, -y / 0.4) ** 2.2); } g.computeVertexNormals(); return group({ tap: 'note' }, mesh(g, matte('#fff', { map: t, side: THREE.DoubleSide, roughness: 0.8, emissive: '#fff', emissiveMap: t, emissiveIntensity: 0.14 })));
}
export function makeSeal(i, j, s = 0.3) { // プリクラを 1 枚だけはがして、貼ったもの（i=横 j=縦）
  const [u, v, w, h] = RECT.purikura, X = [0.017, 0.211, 0.402, 0.608, 0.802][i], Y = [0.021, 0.35, 0.664][j], cw = 0.182, ch = [0.312, 0.298, 0.312][j];
  return group({ tap: 'purikura' }, mesh(rbox(s, s * 1.12, 0.006, 0.02, 0.002), white(), { cast: false }), mesh(uv(new THREE.PlaneGeometry(s * 0.93, s * 1.05), [u + X * w, v + (1 - Y - ch) * h, cw * w, ch * h]), S.seal ||= matte('#ffffff', { map: print.map, roughness: 0.2, emissive: '#ffffff', emissiveMap: print.map, emissiveIntensity: 0.22 }), { p: [0, 0, 0.005], cast: false }));
}
export function makeHandy() { // ぶどう色の携帯ゲーム機。左は まわる円ばん、右は 3 つの長丸ボタン
  const g = group({ tap: 'handy' }), c = document.createElement('canvas'); c.width = 96; c.height = 64; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; const CAT = ['X...X......', 'XXXXX.....X', 'X.X.X.....X', 'XXXXXXXXXX.', '.XXXXXXXXX.'], LEG = [['.X.X...X.X.'], ['..X.X.X.X..']];
  const draw = (f) => { const x = c.getContext('2d'); x.fillStyle = '#232a72'; x.fillRect(0, 0, 96, 64); x.fillStyle = '#ffe98a'; for (let i = 0; i < 9; i++) x.fillRect((i * 37 + 200 - f * (1 + (i % 2))) % 96, (i * 23) % 36, 2, 2); x.fillStyle = '#46c0a0'; x.fillRect(0, 52, 96, 12); x.fillStyle = '#2f8f86'; for (let i = 0; i < 8; i++) x.fillRect(((i * 14 - f * 3) % 112 + 112) % 112 - 8, 55, 7, 3); x.fillStyle = '#ffb23c'; [...CAT, ...LEG[f % 2]].forEach((r, j) => [...r].forEach((q, i) => q === 'X' && x.fillRect(30 + i * 3, 34 + j * 3 + (f % 8 > 5 ? -3 : 0), 3, 3))); t.needsUpdate = true; }; draw(0);
  const b = plastic('#8a5cf0', { roughness: 0.12, emissiveIntensity: 0.22 }), y = 0.13; g.add(mesh(rbox(1.92, 1.02, 0.22, 0.42, 0.08, 5), b, { p: [0, 0.12, 0], r: flat, line: '#38207a', lw: 0.009 }), mesh(rbox(0.94, 0.74, 0.03, 0.08, 0.01), ink(), { p: [0, y + 0.105, -0.02], r: flat, cast: false }), mesh(new THREE.PlaneGeometry(0.8, 0.533), lit(t, 0.95), { p: [0, y + 0.122, -0.05], r: flat, cast: false }));
  const w = group({ p: [-0.7, y + 0.105, -0.02] }, cyl(0.17, 0.19, 0.05, plastic('#ffe27a'), {}, 36), cyl(0.05, 0.05, 0.06, plastic('#ff7fae'))); for (let i = 0; i < 12; i++) w.add(mesh(ball(0.016, 8, 6), metal(), { p: [Math.cos(i * PI / 6) * 0.125, 0.026, Math.sin(i * PI / 6) * 0.125], cast: false })); g.add(w); ['#ff7fae', '#5fe0d0', '#ffe27a'].forEach((q, i) => g.add(mesh(rbox(0.22, 0.095, 0.06, 0.045, 0.02), plastic(q), { p: [0.62 + i * 0.075, y + 0.105, -0.2 + i * 0.17], r: [-PI / 2, 0, 0.45] }))); for (let i = 0; i < 5; i++) g.add(mesh(rbox(0.16, 0.018, 0.02, 0.008, 0.004), ink(), { p: [0.68, y + 0.1, 0.3 + i * 0.036], r: flat, cast: false })); g.add(mesh(ball(0.02, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff4a5a' }), { p: [-0.56, y + 0.11, -0.3], cast: false }));
  Object.assign(g.userData, { draw, wheel: w }); return g;
}
// ドット絵を立体にした、小さな置き物
const DOT = { berry: ['...GG.G...', '..GGGGGG..', '.RRGGGGRR.', 'RRRRGGRRRR', 'RYRRRRRYRR', 'RRRRYRRRRR', '.RRRRRRYR.', '.RYRRRRRR.', '..RRRYRR..', '...RRRR...', '....RR....'], cat: ['O.......O', 'OO.....OO', 'OPOOOOOPO', 'OOOOOOOOO', 'OKOOOOOKO', 'OOOOKOOOO', 'OPOKOKOPO', '.OOOOOOO.', '..OOOOO..', '.OOOOOOO.', '.OO...OO.'], heart: ['.RR...RR.', 'RWWR.RRRR', 'RWRRRRRRR', 'RRRRRRRRR', '.RRRRRRR.', '..RRRRR..', '...RRR...', '....R....'] }, DC = { R: '#ff5f86', G: '#4fc46a', Y: '#fff0a0', O: '#ffb23c', K: '#4a2f4a', P: '#ff9cc0', W: '#ffffff' };
export function makeDot(name, s = 0.056) {
  const g = group({ tap: 'dot' }), m = DOT[name], n = m[0].length; const b = new THREE.BoxGeometry(s, s, s * 3), mt = {}; m.forEach((r, j) => [...r].forEach((q, i) => { if (q === '.') return; mt[q] ||= S['d' + q] ||= plastic(DC[q], { roughness: 0.35, emissiveIntensity: 0.24 }); g.add(mesh(b, mt[q], { p: [(i - (n - 1) / 2) * s, (m.length - j - 0.5) * s, 0] })); })); return g;
}
