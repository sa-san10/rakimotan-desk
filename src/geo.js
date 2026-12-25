// 形と素材の小道具。人形も小物も、ここの関数を組み合わせて作る
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export { V };

/* ---------- 素材 ---------- */
// セル画ふうの段階つきの影（人形用）
const ramp = new THREE.DataTexture(new Uint8Array(Array.from({ length: 32 }, (_, i) => { const t = Math.min(1, Math.max(0, (i / 31 - 0.36) / 0.3)); return 128 + 127 * t * t * (3 - 2 * t); })), 32, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.LinearFilter;
ramp.needsUpdate = true;

export const toon = (color, o = {}) =>
  new THREE.MeshToonMaterial({ color, gradientMap: ramp, emissive: color, emissiveIntensity: o.map ? 0 : 0.1, ...o });

export const matte = (color, o = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...o });

const outlineMats = new Map();
function outlineMat(color, w) {
  const k = color + '/' + w;
  if (!outlineMats.has(k)) {
    const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${w.toFixed(4)};`);
    };
    m.customProgramCacheKey = () => 'ol' + w;
    outlineMats.set(k, m);
  }
  return outlineMats.get(k);
}

/* ---------- メッシュ ---------- */
export function mesh(geo, mat, o = {}) {
  const m = new THREE.Mesh(geo, mat);
  if (o.p) m.position.set(...o.p);
  if (o.r) m.rotation.set(...o.r);
  if (o.s) Array.isArray(o.s) ? m.scale.set(...o.s) : m.scale.setScalar(o.s);
  m.castShadow = o.cast !== false;
  m.receiveShadow = o.recv !== false;
  if (o.line) {
    const l = new THREE.Mesh(geo, outlineMat(o.line, o.lw || 0.012));
    l.raycast = () => {}; l.userData.lw = o.lw || 0.012;
    m.add(l);
  }
  if (o.tap) m.userData.tap = o.tap;
  if (o.order) m.renderOrder = o.order;
  return m;
}
export function group(o = {}, ...kids) {
  const g = new THREE.Group();
  if (o.p) g.position.set(...o.p);
  if (o.r) g.rotation.set(...o.r);
  if (o.s) Array.isArray(o.s) ? g.scale.set(...o.s) : g.scale.setScalar(o.s);
  if (o.tap) g.userData.tap = o.tap;
  if (kids.length) g.add(...kids);
  return g;
}

/* ---------- 形 ---------- */
export const ball = (r = 1, a = 28, b = 20) => new THREE.SphereGeometry(r, a, b);

export function roundShape(w, h, r, n = 8) { // 点が重なると角が欠けるので、重ならない点だけで作る
  r = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3); const P = [];
  [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]].forEach(([sx, sy, a0]) => { for (let i = 0; i <= n; i++) { const a = ((a0 + (90 * i) / n) * Math.PI) / 180; P.push(new THREE.Vector2(sx * (w / 2 - r) + Math.cos(a) * r, sy * (h / 2 - r) + Math.sin(a) * r)); } });
  return new THREE.Shape(P);
}
// 角の丸い箱（中心が原点）
export function rbox(w, h, d, r = 0.08, bevel = Math.min(r, 0.12), seg = 4) {
  bevel = Math.min(bevel, w / 2.1, h / 2.1, d / 2.1);
  const g = new THREE.ExtrudeGeometry(roundShape(w - bevel * 2, h - bevel * 2, Math.max(0.001, r - bevel * 0.5)), {
    depth: d - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: seg, curveSegments: 8,
  });
  g.translate(0, 0, -(d - bevel * 2) / 2);
  return g;
}
export function extrude(shape, depth, bevel = 0.02, seg = 3) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: seg, curveSegments: 14 });
  g.translate(0, 0, -depth / 2);
  return g;
}
export const lathe = (pts, seg = 40) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(Math.max(x, 0.0001), y)), seg);

// (u,v) → 位置 の関数から面を作る
export function surface(fn, nu, nv) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const p = fn(i / nu, j / nv); pos.push(p.x, p.y, p.z); uv.push(i / nu, 1 - j / nv);
  }
  const w = nu + 1;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * w + i; idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// 曲線にそって、だ円の断面を動かした形（髪の房・アホ毛・しっぽ）。width(t), depth(t) は半径、out は外向きの基準
export function sweep(points, width, depth, { seg = 22, ring = 10, center = null, out = V(0, 0, 1) } = {}) {
  const c = new THREE.CatmullRomCurve3(points);
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, p = c.getPoint(t), tan = c.getTangent(t);
    let n = center ? p.clone().sub(center) : out.clone();
    n.addScaledVector(tan, -n.dot(tan)).normalize();
    const b = new THREE.Vector3().crossVectors(tan, n).normalize();
    const w = Math.max(width(t), 0.0008), d = Math.max(depth(t), 0.0008);
    for (let k = 0; k <= ring; k++) {
      const a = (k / ring) * Math.PI * 2;
      const q = p.clone().addScaledVector(b, Math.cos(a) * w).addScaledVector(n, Math.sin(a) * d);
      pos.push(q.x, q.y, q.z); uv.push(k / ring, t);
    }
  }
  const r = ring + 1;
  for (let i = 0; i < seg; i++) for (let k = 0; k < ring; k++) {
    const a = i * r + k; idx.push(a, a + r, a + 1, a + 1, a + r, a + r + 1);
  }
  // 両端のふた
  for (const [row, flip] of [[0, true], [seg, false]]) {
    const p = c.getPoint(row / seg), ci = pos.length / 3; pos.push(p.x, p.y, p.z); uv.push(0.5, row / seg);
    for (let k = 0; k < ring; k++) { const a = row * r + k; flip ? idx.push(ci, a, a + 1) : idx.push(ci, a + 1, a); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  // 継ぎ目の法線をそろえる
  const N = g.attributes.normal;
  for (let i = 0; i <= seg; i++) {
    const a = i * r, b = a + ring;
    const n = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize();
    N.setXYZ(a, n.x, n.y, n.z); N.setXYZ(b, n.x, n.y, n.z);
  }
  return g;
}

export const tube = (pts, r, seg = 40, closed = false) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : V(...p))), closed), seg, r, 8, closed);

// 先細りの手足。from→to、半径 r0→r1（両端は丸い）
export function limb(len, r0, r1, bulge = 0) {
  const pts = [];
  for (let i = 0; i <= 5; i++) { const a = (i / 5) * Math.PI / 2; pts.push([Math.sin(a) * r1, -len - Math.cos(a) * r1 * 0.6]); }
  for (let i = 1; i < 8; i++) { const t = i / 8; pts.push([r1 + (r0 - r1) * t + Math.sin(t * Math.PI) * bulge, -len + len * t]); }
  for (let i = 0; i <= 5; i++) { const a = (i / 5) * Math.PI / 2; pts.push([Math.cos(a) * r0, Math.sin(a) * r0 * 0.6]); }
  return lathe(pts, 20);
}

// フリル：曲線にそって波うつ帯。at(t) → {p:位置, d:のびる向き, n:波の向き}
export function frill(at, width, waves, amp, seg = waves * 14) {
  const g = surface((u, v) => {
    const { p, d, n } = at(u);
    const w = Math.sin(u * waves * Math.PI * 2) * amp * (0.25 + v);
    const scallop = 1 - 0.07 * Math.cos(u * waves * Math.PI * 4) * v;
    return p.clone().addScaledVector(d, v * width * scallop).addScaledVector(n, w + Math.sin(v * Math.PI) * width * 0.12);
  }, seg, 4);
  const U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setX(i, U.getX(i) * waves);
  return g;
}

// ちょうちょ結び（正面が +z）。輪は外へ広がる台形、すそは V に切る
const poly = (pts) => { const s = new THREE.Shape(); pts.forEach((p, i) => (p.length > 2 ? s.quadraticCurveTo(...p) : i ? s.lineTo(...p) : s.moveTo(...p))); return s; };
export function bow(mat, size = 1, { tails = 0.9, line, lw = 0.016 } = {}) {
  const g = new THREE.Group(), ink = new THREE.MeshBasicMaterial({ color: line || '#555' });
  for (const s of [-1, 1]) {
    const wing = group({ r: [0, s * 0.22, s * 0.1] });
    wing.add(mesh(extrude(poly([[s * 0.02, -0.06], [s * 0.26, -0.17, s * 0.47, -0.25], [s * 0.57, -0.28, s * 0.575, -0.19], [s * 0.535, 0, s * 0.585, 0.19], [s * 0.58, 0.29, s * 0.47, 0.25], [s * 0.26, 0.17, s * 0.02, 0.06]]), 0.05, 0.045, 4), mat, { line, lw }));
    for (const [y0, y1, x1] of [[0.03, 0.1, 0.34], [-0.025, -0.08, 0.3]]) wing.add(mesh(extrude(poly([[s * 0.08, y0 - 0.007], [s * 0.2, (y0 + y1) / 2 - 0.012, s * x1, y1], [s * 0.2, (y0 + y1) / 2 + 0.012, s * 0.08, y0 + 0.007]]), 0.004, 0), ink, { p: [0, 0, 0.073], cast: false }));
    g.add(wing);
    if (tails) { const L = 0.62 * tails; g.add(mesh(extrude(poly([[s * 0.0, 0], [s * 0.1, -L * 0.45, s * 0.15, -L], [s * 0.245, -L * 0.88], [s * 0.36, -L * 0.93], [s * 0.26, -L * 0.4, s * 0.11, 0.02]]), 0.012, 0.014, 2), mat, { p: [0, 0, -0.01], r: [0.1, 0, 0], line, lw })); }
  }
  g.add(mesh(rbox(0.17, 0.2, 0.15, 0.06, 0.05), mat, { p: [0, 0, 0.03], line, lw }));
  g.scale.setScalar(size); return g;
}
// 高さごとの [y, 半分の幅, 手前の z, 奥の z] をなめらかにつないだ、服や胴の形。grow で外へふくらませる
export function rowShape(rows) {
  const c = [1, 2, 3].map((k) => new THREE.CatmullRomCurve3(rows.map((r) => V(r[0], r[k], 0)))), n = rows.length - 1;
  return (a, t, grow = 0) => { const [w, f, b] = c.map((q) => q.getPoint(t).y), y = c[0].getPoint(t).x, s = Math.sin(a), k = Math.cos(a), e = 0.88; return V(Math.sign(s) * Math.abs(s) ** e * (w + grow), y, (f + b) / 2 + Math.sign(k) * Math.abs(k) ** e * ((f - b) / 2 + grow)); };
}
// 同じ点数の 2 つの輪郭のあいだをつなぐ面（くぼんだふち）
export function loft(A, za, B, zb) {
  const n = A.length; return surface((u, v) => { const i = Math.round(u * n) % n; return V(A[i].x + (B[i].x - A[i].x) * v, A[i].y + (B[i].y - A[i].y) * v, za + (zb - za) * v); }, n, 1);
}

// 三面図から作った部品（tools/build_parts.py）。形は輪郭どおり、絵は向きごとに面へ投影する
// v = {f:正面, s:横（左が手前）, b:うしろ, t:上（下が手前）}。lo・hi は絵を貼る箱の角。無い向きは正面（無ければ上）の端の色がのびる
export const PART = { geo: null, tex: null, rect: null };
export function proj(v, lo, hi, { em = 0.36, ...o } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.17, envMapIntensity: 1.0, ...o }), r = (k) => new THREE.Vector4(...(PART.rect[k] || [0, 0, 1, 1]));
  const uv = { f: 'vec2(q.x, q.y)', b: 'vec2(1. - q.x, q.y)', s: 'vec2(1. - q.z, q.y)', t: 'vec2(q.x, 1. - q.z)' }, main = v.f ? 'f' : 't', at = (k) => { const n = v[k] ? k : main; return `P(r${n.toUpperCase()}, ${uv[n]})`; };
  m.userData.solo = true;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { pT: { value: PART.tex }, rF: { value: r(v.f) }, rS: { value: r(v.s) }, rB: { value: r(v.b) }, rT: { value: r(v.t) }, bLo: { value: V(...lo) }, bSz: { value: V(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) }, pEm: { value: em } });
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vOp, vOn;\nvoid main() { vOp = position; vOn = normal;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vOp, vOn; uniform sampler2D pT; uniform vec4 rF, rS, rB, rT; uniform vec3 bLo, bSz; uniform float pEm;\nvec3 P(vec4 r, vec2 p){ return texture2D(pT, r.xy + clamp(p, .004, .996) * r.zw).rgb; }\nvoid main() {')
      .replace('#include <map_fragment>', `vec3 q = (vOp - bLo) / bSz, pw = pow(abs(normalize(vOn)), vec3(5.)); pw /= pw.x + pw.y + pw.z;
 vec3 cz = vOn.z >= 0. ? ${at('f')} : ${at('b')}, cx = ${at('s')}, cy = ${at('t')}; diffuseColor.rgb *= cz * pw.z + cx * pw.x + cy * pw.y;`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * pEm;');
  };
  m.customProgramCacheKey = () => 'proj' + Object.keys(v).sort().join(''); return m;
}

/* ---------- 素材の読みこみ ---------- */
// 公開用（docs/。tools/build_public.py が作る）では true に書きかわる：絵は AVIF、形は下の形式でたたんだものを読む。もとの素材は assets/ のまま
export const SLIM = true;
export const pic = (name, ext = 'webp') => (SLIM ? loadImage(`assets/img/${name}.avif`).catch(() => loadImage(`assets/img/${name}.webp`)) : loadImage(`assets/img/${name}.${ext}`)); // AVIF を開けない古いブラウザには WebP
export const gunzip = (r) => new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
// 小さくたたんだ数をもどす：列ごとに「となりとの差」が、下の桁・上の桁に分けて入っている（作るのは tools/pack_room.py・build_public.py）
export function unfold(buf, T, o, n, k) { const B = T.BYTES_PER_ELEMENT, u = new Uint8Array(buf, o, n * k * B), a = new T(n * k); for (let c = 0; c < k; c++) { let v = 0; const q = c * B * n; for (let i = 0; i < n; i++) { const z = B > 1 ? u[q + i] | (u[q + n + i] << 8) : u[q + i]; v += (z >>> 1) ^ -(z & 1); a[i * k + c] = v; } } return a; }
export function unfoldIndex(buf, o, n, big) { const u = new Uint8Array(buf, o, n * 3), a = new (big ? Uint32Array : Uint16Array)(n); for (let i = 0, h = 0; i < n; i++) { const c = u[i] | (u[n + i] << 8) | (u[n * 2 + i] << 16); a[i] = h - c; if (!c) h++; } return a; }

// Blender などで作った形を読みこむ
export async function loadModel(name) {
  const get = (e) => fetch(`assets/model/${name}.${e}`).then((r) => { if (!r.ok) throw new Error('読み込めない: ' + name); return r; });
  const [man, buf] = await Promise.all([get('json').then((r) => r.json()), SLIM ? get('bin.gz').then(gunzip) : get('bin').then((r) => r.arrayBuffer())]), out = {};
  if (man._info) out._info = man._info;
  for (const [id, { at, v, i, k, big }] of Object.entries(man)) {
    if (id === '_info') continue;
    let o = at; const next = (T, n) => { const a = new T(buf, o, n); o += Math.ceil(a.byteLength / 4) * 4; return a; }, slim = (T, k) => { const a = unfold(buf, T, o, v, k); o += a.byteLength; return a; };
    const g = new THREE.BufferGeometry(), f = (a, s, d = 0) => Float32Array.from(a, (x) => x * s + d), set = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(a, k));
    set('position', f(SLIM ? slim(Int16Array, 3) : next(Int16Array, v * 3), k / 32767), 3); set('normal', f(SLIM ? slim(Int16Array, 3) : next(Int16Array, v * 3), SLIM ? 1 / 2047 : 1 / 32767), 3);
    set('uv', f(SLIM ? slim(Uint16Array, 2) : next(Uint16Array, v * 2), 1 / 16384, -1), 2); g.setIndex(new THREE.BufferAttribute(SLIM ? unfoldIndex(buf, o, i, big) : next(big ? Uint32Array : Uint16Array, i).slice(), 1)); out[id] = g;
  }
  return out;
}

/* ---------- 絵のテクスチャ ---------- */
export function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.repeat); }
  if (o.pixel) { t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  return t;
}
export const loadImage = (src) => new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ng(new Error('読み込めない: ' + src)); i.src = src; });

export function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

// 光のにじみ（加算の板）
let glowTex;
export function glow(color, size, opacity = 0.6) {
  glowTex ||= canvasTex(128, 128, (x) => {
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, opacity, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  s.scale.setScalar(size); s.raycast = () => {};
  return s;
}

/* ---------- まとめ：動かない部品どうしを 1 つの形にして、描く回数を減らす ---------- */
// keep に入れた物・タップの印がある物・InstancedMesh・絵が複数ある物はそのまま残す（その中身は別にまとめる）
const sig = (m) => [m.type, m.color?.getHexString(), m.map?.uuid, m.emissive?.getHexString(), m.emissiveIntensity, m.emissiveMap?.uuid, m.roughness, m.metalness, m.opacity, m.transparent, m.side, m.depthWrite, m.toneMapped, m.blending, m.polygonOffset, m.gradientMap?.uuid, m.envMapIntensity, m.transmission, m.thickness, m.attenuationDistance, m.attenuationColor?.getHexString()].join('|');
export function bake(root, keep = []) {
  const K = new Set(keep), jobs = [root], M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new THREE.Vector3(), n = new THREE.Vector3();
  root.updateMatrixWorld(true);
  while (jobs.length) {
    const top = jobs.pop(), inv = top.matrixWorld.clone().invert(), sets = new Map(), gone = [];
    const walk = (o) => {
      for (const c of o.children) {
        if (c.material?.userData?.solo) continue;
        if (K.has(c) || c.userData.tap) { jobs.push(c); continue; }
        if (c.isMesh && !c.isInstancedMesh && !Array.isArray(c.material)) {
          const line = c.userData.lw, k = line ? 'L' + c.material.color.getHexString() : [sig(c.material), c.castShadow, c.receiveShadow, c.renderOrder, Object.hasOwn(c, 'raycast')].join('/');
          if (!sets.has(k)) sets.set(k, []); sets.get(k).push(c); gone.push(c);
        }
        walk(c);
      }
    };
    walk(top);
    const made = [];
    for (const [, list] of sets) {
      let nv = 0, ni = 0; for (const m of list) { const g = m.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
      const P = new Float32Array(nv * 3), Q = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let a = 0, b = 0;
      for (const m of list) {
        const g = m.geometry, p = g.attributes.position, q = g.attributes.normal, u = g.attributes.uv, lw = m.userData.lw || 0; M.multiplyMatrices(inv, m.matrixWorld); N.getNormalMatrix(M); const det = M.determinant(), flip = det < 0, w = lw * Math.cbrt(Math.abs(det));
        for (let i = 0; i < p.count; i++) { n.fromBufferAttribute(q, i).applyMatrix3(N).normalize(); v.fromBufferAttribute(p, i).applyMatrix4(M).addScaledVector(n, w); v.toArray(P, (a + i) * 3); n.toArray(Q, (a + i) * 3); if (u) { U[(a + i) * 2] = u.getX(i); U[(a + i) * 2 + 1] = u.getY(i); } }
        const c = g.index ? g.index.count : p.count, at = (i) => a + (g.index ? g.index.getX(i) : i);
        for (let i = 0; i < c; i += 3) { I[b + i] = at(i); I[b + i + 1] = at(i + (flip ? 2 : 1)); I[b + i + 2] = at(i + (flip ? 1 : 2)); }
        a += p.count; b += c;
      }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); G.setAttribute('uv', new THREE.BufferAttribute(U, 2)); G.setIndex(new THREE.BufferAttribute(I, 1));
      const f = list[0], line = f.userData.lw, m = new THREE.Mesh(G, line ? new THREE.MeshBasicMaterial({ color: f.material.color, side: THREE.BackSide }) : f.material);
      m.castShadow = f.castShadow; m.receiveShadow = f.receiveShadow; m.renderOrder = f.renderOrder; if (Object.hasOwn(f, 'raycast')) m.raycast = () => {}; made.push(m);
    }
    // まとめた物を外す（中に残す物があるときは、入れ物だけ残す）
    for (const m of gone) { const rest = m.children.filter((c) => !gone.includes(c)); if (rest.length) { const h = new THREE.Group(); h.position.copy(m.position); h.quaternion.copy(m.quaternion); h.scale.copy(m.scale); h.add(...rest); m.parent.add(h); } m.parent.remove(m); }
    if (made.length) top.add(...made);
  }
  return root;
}
