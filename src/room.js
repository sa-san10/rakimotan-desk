// 机のうしろの部屋。中は tools/build_room.py が Blender で光まで計算して焼いたもの（頂点の色）、窓の外の夜の街と雪はここで作る。
// 色は 2 組あって、A=豆電球や月あかり（いつも） B=机のライト（消すと暗くなる）。光るものは 1 をこえる明るさなので、ピントのボケで丸い光になる
import * as THREE from 'three';
import { rng, canvasTex, pic, gunzip, unfold, unfoldIndex } from './geo.js';

const box = new THREE.BoxGeometry(1, 1, 1), quad = new THREE.PlaneGeometry(1, 1);
const get = (p) => fetch('assets/model/' + p).then((r) => { if (!r.ok) throw new Error('読み込めない: ' + p); return r; });
export async function loadRoom() {
  const [man, buf, img] = await Promise.all([get('room.json').then((r) => r.json()), get('room.bin.gz').then(gunzip), pic('room')]); return { man, buf, img };
}
/* ---------- 窓の外：雪の夜の街 ---------- */
function outside(U) {
  const R = rng(1999), P = [], K = [], I = [], v = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color(), t = new THREE.Color(), M = new THREE.Matrix4();
  const add = (g, color, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], glow = 1 } = {}) => { M.compose(v.set(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), n.set(...s)); const a = P.length / 3, A = g.attributes.position; t.set(color).multiplyScalar(glow); for (let i = 0; i < A.count; i++) { v.fromBufferAttribute(A, i).applyMatrix4(M); P.push(v.x, v.y, v.z); K.push(t.r, t.g, t.b); } for (let i = 0; i < g.index.count; i++) I.push(a + g.index.getX(i)); };
  // 空・月・星
  const sky = new THREE.PlaneGeometry(1, 1, 1, 24), top = new THREE.Color('#0c1646'), mid = new THREE.Color('#263a86'), hor = new THREE.Color('#5a5cae');
  { const a = P.length / 3, sp = sky.attributes.position; for (let i = 0; i < sp.count; i++) { const h = sp.getY(i) + 0.5; P.push(-20 + sp.getX(i) * 190, -34 + h * 90, -76); if (h < 0.5) c.lerpColors(hor, mid, Math.max(0, (h - 0.3) / 0.2)); else c.lerpColors(mid, top, Math.min(1, (h - 0.5) / 0.22)); K.push(c.r, c.g, c.b); } for (let i = 0; i < sky.index.count; i++) I.push(a + sky.index.getX(i)); }
  const moon = new THREE.Shape(), arc = (cx, cy, r, a, b, k = 30) => Array.from({ length: k + 1 }, (_, i) => { const q = a + ((b - a) * i) / k; return new THREE.Vector2(cx + Math.cos(q) * r, cy + Math.sin(q) * r); });
  moon.setFromPoints([...arc(0, 0, 1, -2.55, 1.0), ...arc(-0.34, 0.3, 0.92, 0.62, -2.18).slice(1, -1)]); add(new THREE.ShapeGeometry(moon), '#fff0c4', { p: [-17.0, 9.4, -58], s: [2.1, 2.1, 1], glow: 1.9 });
  for (let i = 0; i < 120; i++) { const s = 0.1 + R() * 0.13; add(quad, ['#ffffff', '#bcd8ff', '#ffe3f4'][i % 3], { p: [-80 + R() * 90, 5 + R() * 24, -74], s: [s, s, 1], r: [0, 0, 0.78], glow: 2 + R() * 5 }); }
  // 街：四角いビルと、窓のあかり
  const lit = ['#ffd27a', '#ffb85c', '#ffe9b0', '#8fe6ff', '#ff9ed2', '#b9a4ff'];
  for (let i = 0; i < 46; i++) {
    const far = i < 24, z = far ? -58 - R() * 10 : -36 - R() * 12, w = 2.4 + R() * 3.6, x = -62 + ((i % 24) / 24) * 76 + R() * 3, h = (far ? 1.6 : -1.2) + R() * (far ? 5.2 : 4.4), b = -22;
    add(box, far ? '#22306e' : '#131a46', { p: [x, (h + b) / 2, z], s: [w, h - b, 3], glow: 1 }); if (R() < 0.35) { add(box, '#131a46', { p: [x, h + 0.7, z], s: [0.1, 1.4, 0.1], glow: 1 }); add(quad, '#ff4a5e', { p: [x, h + 1.5, z], s: [0.24, 0.24, 1], glow: 12 }); }
    const u = far ? 0.62 : 0.52; for (let yy = h - 0.6; yy > -6; yy -= u) for (let xx = -w / 2 + 0.45; xx < w / 2 - 0.3; xx += u) if (R() < 0.34) add(quad, lit[(R() * R() * 6) | 0], { p: [x + xx, yy, z + 1.6], s: [0.26, 0.24, 1], glow: 2.2 + R() * 6 });
  }
  // 通りのあかり（ボケて大きな丸になる）
  for (let i = 0; i < 70; i++) add(quad, ['#ff6f7d', '#ffc35a', '#7fe9ff', '#ff8fd0', '#8dffb0', '#fff2c8'][i % 6], { p: [-50 + R() * 56, -5.5 + R() * 5.5, -30 - R() * 5], s: [0.3, 0.3, 1], glow: 9 + R() * 16 });

  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); const o = new THREE.Group(); o.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  // ふる雪：1 つぶずつ、時間でくり返し落ちる
  const N = 420, f = new THREE.InstancedBufferGeometry(); f.index = quad.index; f.setAttribute('position', quad.attributes.position); f.setAttribute('uv', quad.attributes.uv); const S = new Float32Array(N * 4); for (let i = 0; i < N; i++) S.set([-34 + R() * 46, R(), -13.5 - R() ** 1.6 * 26, R()], i * 4); f.setAttribute('sd', new THREE.InstancedBufferAttribute(S, 4)); f.instanceCount = N;
  const m = new THREE.ShaderMaterial({ uniforms: { t: U.t }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec4 sd; uniform float t; varying vec2 u; varying float a; void main(){ u = uv * 2. - 1.; float s = .05 + sd.w * .07, sp = .035 + sd.w * .03; vec3 p = vec3(sd.x + sin(t * .4 + sd.w * 40.) * .7 - t * .12, 0., sd.z); p.x = mod(p.x + 34., 46.) - 34.; float h = fract(sd.y - t * sp); p.y = -5. + h * 21.; a = smoothstep(0., .1, h) * (1. - smoothstep(.9, 1., h)); vec4 q = viewMatrix * vec4(p, 1.); q.xy += position.xy * s * 2.4; gl_Position = projectionMatrix * q; }', fragmentShader: 'varying vec2 u; varying float a; void main(){ float d = 1. - smoothstep(.35, 1., length(u)); gl_FragColor = vec4(vec3(.62, .72, 1.) * 1.7 * d * a, 1.); }' });
  const snow = new THREE.Mesh(f, m); snow.frustumCulled = false; snow.renderOrder = 1; o.add(snow);
  const q = new THREE.Mesh(quad, new THREE.ShaderMaterial({ uniforms: { s: U.shoot }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; uniform float s; void main(){ float h = s * 1.5, x = u.x, d = h - x, y = (u.y - .5) * 2., w = mix(.05, .34, smoothstep(.45, 0., d)); float a = step(0., d) * smoothstep(.45, 0., d) * exp(-y * y / (w * w)) + 1.6 * exp(-(d * d * 900. + y * y * 9.)); gl_FragColor = vec4(mix(vec3(.7, .8, 1.), vec3(1., .95, .8), exp(-d * 8.)) * a * 3.2 * smoothstep(1.5, 1.1, h), 1.); }' })); q.position.set(-19.5, 9.2, -57.5); q.rotation.z = Math.PI + 0.3; q.scale.set(24, 1.5, 1); q.renderOrder = 1; o.add(q); o.userData.star = q; return o;
}
/* ---------- 絵：かべ紙・レース（くり返しの模様はコードで） ---------- */
const dots = (x, rows, X, Y, s, m) => rows.forEach((r, j) => [...r].forEach((ch, i) => { if (m[ch]) { x.fillStyle = m[ch]; x.fillRect(X + i * s, Y + j * s, s + 0.4, s + 0.4); } }));
const STAR = ['...X...', '...X...', '..XXX..', 'XXXXXXX', '..XXX..', '...X...', '...X...'], HEART = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'], ARR = ['X....', 'XX...', 'XXX..', 'XXXX.', 'XXXXX', 'XXX..', 'X.XX.', '...X.'];
const wallpaper = () => canvasTex(512, 512, (x) => {
  x.fillStyle = '#cbb9f6'; x.fillRect(0, 0, 512, 512); x.fillStyle = '#d3c3fa'; for (let i = 0; i < 4; i++) x.fillRect(i * 128, 0, 64, 512);
  for (const [r, X, Y, s, c] of [[STAR, 34, 40, 8, '#ffe9a8'], [HEART, 296, 104, 7, '#ffb3d4'], [STAR, 176, 236, 5, '#ffffff'], [ARR, 420, 300, 7, '#ffffff'], [HEART, 60, 356, 6, '#a9e2ff'], [STAR, 330, 408, 8, '#ffc6e0'], [STAR, 440, 60, 4, '#bff0dc'], [STAR, 196, 452, 4, '#ffe9a8']]) dots(x, r, X, Y, s, { X: c }); x.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 26; i++) x.fillRect((i * 197) % 508, (i * 311) % 508, 5, 5);
});
const laceTex = () => { const t = canvasTex(1024, 512, (x) => { // 横がカーテンの幅、縦はくり返し。右はしがレースのふち
  x.fillStyle = 'rgba(255,255,255,.34)'; x.fillRect(0, 0, 930, 512); x.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 930; i += 8) x.fillRect(i, 0, 2, 512); for (let j = 0; j < 512; j += 8) x.fillRect(0, j, 930, 1.4);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) dots(x, (i + j) % 2 ? HEART : STAR, 40 + i * 150 + (j % 2) * 70, 22 + j * 128, 7, { X: 'rgba(255,255,255,.92)' });
  for (let k = 0; k < 8; k++) { const y = 32 + k * 64; x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.arc(940, y, 40, 0, 7); x.fill(); x.fillRect(880, y - 33, 60, 66); x.globalCompositeOperation = 'destination-out'; for (let q = 0; q < 7; q++) { const a = -1.5 + q * 0.5; x.beginPath(); x.arc(940 + Math.cos(a) * 26, y + Math.sin(a) * 26, 5.5, 0, 7); x.fill(); } dots(x, HEART, 922, y - 9, 3.2, { X: '#000' }); x.globalCompositeOperation = 'source-over'; }
}); t.wrapS = THREE.ClampToEdgeWrapping; return t; };

export function makeRoom({ man, buf, img }) {
  const U = { t: { value: 0 }, lamp: { value: 1 }, gain: { value: new THREE.Vector2(1, 1) }, tv: { value: new THREE.Vector2(0, 0) }, shoot: { value: 1 } }, room = new THREE.Group(), parts = {}, out = outside(U); room.add(out);
  const tx = new THREE.Texture(img); tx.colorSpace = THREE.SRGBColorSpace; tx.needsUpdate = true; tx.anisotropy = 4; const wp = wallpaper(); wp.wrapS = wp.wrapT = THREE.RepeatWrapping;
  // 焼いた光 × 絵。o.f はしあげの式
  const mat = (o = {}, vs = '', fs = '') => { const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, ...o }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uL: U.lamp, uG: U.gain, uT: U.t, uV: U.tv }); s.vertexShader = 'attribute vec4 cA, cB; attribute float ph; uniform float uL, uT; uniform vec2 uG; varying vec3 vL; varying vec2 vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vL = cA.rgb * cA.rgb * (1. + cA.a * 15.) * uG.x + cB.rgb * cB.rgb * uG.y * uL; ' + vs); s.fragmentShader = 'uniform float uT; uniform vec2 uV; varying vec3 vL; varying vec2 vQ;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= vL; ' + fs); }; m.customProgramCacheKey = () => 'room' + vs + fs; return m; };
  const solid = mat(), M = { wall: mat({ map: wp }), lace: mat({ map: laceTex(), transparent: true, depthWrite: false }), paper: mat({ map: tx }), glass: mat({ transparent: true, opacity: 0.2, depthWrite: false }), bulb: mat({}, 'vL = cA.rgb * cA.rgb * (3.2 + 6. * smoothstep(-.75, .5, sin(uT * (.7 + ph * .9) + ph * 40.)));'),
    // 小さなテレビ（48×36 ドット）。0=夕やけとハート 1=おやすみ画面 2=走るねこ 3=砂あらし。uV.y は切りかえのざらざら
    tv: mat({}, 'vQ = uv;', `{ vec2 g = vec2(48., 36.), p = floor(vQ * g), q = (p + .5) / g; vec3 k; float n = fract(sin(dot(p + floor(uT * 20.), vec2(12.9898, 78.233))) * 43758.5453);
      #define DOT(r, w, x, y, h) (x >= 0 && x < w && y >= 0 && y < h && ((r >> (w - 1 - x)) & 1) == 1)
      if (uV.x < .5) { k = mix(vec3(1., .42, .62), vec3(.16, .2, .72), smoothstep(.1, .85, q.y)); k = mix(k, vec3(1., .78, .4), smoothstep(9., 7.5, length(p - vec2(23.5, 10.5)))); k += step(.985, fract(sin(dot(vec2(p.x + floor(uT * 2.), p.y), vec2(12.9898, 78.233))) * 43758.5453)) * step(14., p.y) * vec3(.9, .9, .7); float h = 6. + 2.5 * sin(p.x * .21 + uT * .8) + 1.5 * sin(p.x * .47 - uT * .5); k = mix(k, vec3(.12, .1, .36), step(p.y, h));
        const int H[6] = int[6](54, 127, 127, 62, 28, 8); ivec2 b = ivec2(p) - ivec2(floor(vec2(abs(mod(uT * 7., 82.) - 41.), 13. + abs(mod(uT * 5.3 + 9., 34.) - 17.)))); if (b.y >= 0 && b.y < 6 && DOT(H[5 - b.y], 7, b.x, b.y, 6)) k = vec3(1., .3, .55); }
      else if (uV.x < 1.5) { const vec3 B[7] = vec3[7](vec3(1., .96, .9), vec3(1., .86, .45), vec3(.5, .86, 1.), vec3(.55, .95, .68), vec3(1., .62, .82), vec3(1., .5, .5), vec3(.55, .52, 1.)); int i = int(p.x / 6.9); k = B[clamp(p.y < 8. ? 6 - i : i, 0, 6)] * (p.y < 8. ? .55 : .85); vec2 c = p - vec2(23.5, 19.5); if (length(c) < 11.) { k = vec3(1., .99, .95); vec2 a = abs(c); if (a.x > 3. && a.x < 6. && c.y > 0. && c.y < 1. || a.x > 6. && a.x < 7. && c.y > 1. && c.y < 2. || a.x > 2. && a.x < 3. && c.y > 1. && c.y < 2.) k = vec3(.3, .22, .45); if (a.x < 1. && c.y > -4. && c.y < -3. || a.x > 1. && a.x < 2. && c.y > -3. && c.y < -2.) k = vec3(.3, .22, .45); if (a.x > 6. && a.x < 9. && c.y > -3. && c.y < -1.) k = vec3(1., .66, .74); } float z = mod(uT * .6, 3.); vec2 e = p - vec2(35. + z * 2., 25. + z * 2.); if (e.x >= 0. && e.x < 4. && e.y >= 0. && e.y < 4. && (e.y < 1. || e.y > 2. || abs(e.x - e.y) < 1.)) k = vec3(.35, .3, .7); }
      else if (uV.x < 2.5) { k = mix(vec3(.42, .3, .78), vec3(.1, .1, .36), smoothstep(.2, .9, q.y)); if (length(p - vec2(38., 27.)) < 5. && length(p - vec2(40., 29.)) > 4.4) k = vec3(1., .92, .6); k += step(.98, fract(sin(dot(vec2(p.x + floor(uT * 3.), p.y), vec2(12.9898, 78.233))) * 43758.5453)) * step(12., p.y) * .8; float x = p.x + floor(uT * 16.); if (p.y < 6.) k = p.y > 4. ? vec3(.5, .9, .62) : mix(vec3(.3, .66, .5), vec3(.24, .56, .46), step(.5, fract(x / 6. + floor(p.y / 2.) * .5)));
        float ox = 50. - mod(floor(uT * 16.), 64.), u = (ox - 15.) / 12.; ivec2 b = ivec2(p) - ivec2(11, 6 + int(abs(u) < 1. ? 10. * (1. - u * u) : 0.)); bool r = fract(uT * 4.) < .5 && abs(u) >= 1.; int C[8] = int[8](5, 2055, 2055, 2047, 1022, 1022, r ? 650 : 396, r ? 1105 : 260); if (b.y >= 0 && b.y < 8 && DOT(C[7 - b.y], 12, b.x, b.y, 8)) k = b.x == 10 && b.y == 5 ? vec3(.2, .12, .3) : vec3(1., .74, .3);
        ivec2 f = ivec2(p) - ivec2(int(ox), 6); if (f.x >= 0 && f.x < 6 && f.y >= 0 && f.y < 6) k = f.y > 3 && f.x > 0 && f.x < 5 ? vec3(.85, .88, .95) : f.y < 3 && f.x > 0 && f.x < 5 ? vec3(1.) : vec3(.4, .75, 1.); }
      else k = vec3(n) * vec3(.9, .95, 1.1);
      k = mix(k, vec3(n), uV.y); diffuseColor.rgb = k * (1.2 + .22 * sin(vQ.y * 226.)); }`) };
  for (const [k, e] of Object.entries(man)) {
    const g = new THREE.BufferGeometry(), set = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(a, k, true)), p = unfold(buf, Uint16Array, e.pos, e.n, 3), P = new Uint16Array(e.n * 4), h = e.ph === undefined ? null : new Uint8Array(buf, e.ph, e.n);
    for (let i = 0; i < e.n; i++) { P[i * 4] = p[i * 3]; P[i * 4 + 1] = p[i * 3 + 1]; P[i * 4 + 2] = p[i * 3 + 2]; P[i * 4 + 3] = h ? h[i] * 257 : 0; } const pos = new THREE.InterleavedBuffer(P, 4); g.setAttribute('position', new THREE.InterleavedBufferAttribute(pos, 3, 0, true)); g.setAttribute('ph', new THREE.InterleavedBufferAttribute(pos, 1, 3, true));
    set('cA', unfold(buf, Uint8Array, e.A, e.n, 4), 4); const b = unfold(buf, Uint8Array, e.B, e.n, 3), B = new Uint8Array(e.n * 4); for (let i = 0; i < e.n; i++) { B[i * 4] = b[i * 3]; B[i * 4 + 1] = b[i * 3 + 1]; B[i * 4 + 2] = b[i * 3 + 2]; } set('cB', B, 4); g.setIndex(new THREE.BufferAttribute(unfoldIndex(buf, e.idx, e.i, e.big), 1));
    if (e.uv !== undefined) { const q = unfold(buf, Uint16Array, e.uv, e.n, 2), f = new Float32Array(e.n * 2); for (let i = 0; i < e.n * 2; i++) f[i] = e.ul[i & 1] + (q[i] / 65535) * e.ur[i & 1]; g.setAttribute('uv', new THREE.BufferAttribute(f, 2)); }
    { const v = new THREE.Vector3(), c = new THREE.Box3(); for (let i = 0; i < e.n; i++) c.expandByPoint(v.set(P[i * 4], P[i * 4 + 1], P[i * 4 + 2])); c.min.divideScalar(65535); c.max.divideScalar(65535); g.boundingBox = c; g.boundingSphere = c.getBoundingSphere(new THREE.Sphere()); } const m = new THREE.Mesh(g, M[k] || solid); m.scale.setScalar(e.rg); m.position.set(...e.lo); if (k === 'lace' || k === 'glass') m.renderOrder = 2;
    if (e.piv) { const o = new THREE.Group(); o.position.set(...e.piv); m.position.sub(o.position); o.add(m); room.add(o); parts[k] = o; o.userData.tap = k.startsWith('pl_') ? 'plush' : 'hang'; o.userData.id = k; } else { if (k === 'tv') m.userData.tap = 'tv'; else m.raycast = () => {}; m.matrixAutoUpdate = false; m.updateMatrix(); room.add(m); parts[k] = m; }
  }
  if (parts.lace) { const u = parts.lace.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, u.getY(i) * 3); }
  // さわれる場所：見えない板。at=見る中心 w・h=見せたい大きさ n=どちらから見るか
  const zone = (tap, p, size, view, ry = 0) => { const m = new THREE.Mesh(box, solid); m.visible = false; m.position.set(...p); m.scale.set(...size); m.rotation.y = ry; m.userData = { tap, view }; room.add(m); return m; };
  const wall = (tap, x, y, w, h, o = {}) => zone(tap, [x, y, -10.9], [w, h, 0.1], { at: [x, y, -10.9], w: w * 1.1, h: h * 1.1, n: [-0.06, 0.03, 1], ...o });
  const sky = wall('sky', -7.7, 4.8, 9.4, 9, { at: [-8.3, 6.3, -10.9], d: 9.1, n: [0.06, -0.12, 1], far: 46, tall: { c: new THREE.Vector3(-8.94, 6.3, -10.9), n: [0.126, -0.119, 1] } }); wall('posterR', 7.95, 4.75, 2.75, 4.12); wall('posterN', 11.05, 4.85, 2.65, 3.98); wall('cal', 22.75, 5.25, 2.9, 4.2, { n: [-0.25, 0.02, 1] }); wall('cork', -18.6, 4.75, 5.2, 3.8, { n: [0.15, 0, 1] });
  zone('shelf', [16.7, 1.7, -9.9], [8.2, 11, 1.9], { at: [16.75, 2.9, -9.6], w: 8.8, h: 8.4, n: [-0.28, 0.06, 1] }); zone('bed', [-20, -0.4, -7.3], [13.4, 4.6, 7.6], { at: [-19.6, 0.5, -8.4], w: 11.5, h: 5.8, n: [0.24, 0.2, 1] });
  zone('frames', [24.85, 4.15, -5.4], [0.1, 4.2, 3.4], { at: [24.8, 4.15, -5.4], w: 3.7, h: 4.6, n: [-1, 0.03, 0.25] }); const tree = zone('tree', [-6.55, 2.0, -9.95], [2.3, 3.4, 1.6], { at: [-6.75, 2.0, -9.9], d: 8.4, n: [0.06, 0.3, 1] }); const tvz = { at: [21.8, 1.02, -7.78], w: 5.4, h: 4.3, n: [-0.9, 0.1, 0.42] }; parts.tv.userData.view = tvz; zone('tv', [23.1, 0.75, -8.05], [3.4, 2.9, 2.2], tvz, -1.15); zone('gift', [22.8, 1.2, -4.6], [2.4, 3.6, 3.4], { at: [22.6, 1.0, -5.0], w: 5, h: 4.2, n: [-1, 0.12, 0.35] });
  let wait = 26, hum = 0, gain = 1; const hang = [0, 1, 2, 3].map((i) => parts['hang' + i]).filter(Boolean);
  room.userData = { U, parts, sky, tree, shoot(x = -19.5, y = 9.2) { out.userData.star.position.set(x, y, -57.5); U.shoot.value = 0; wait = 45 + Math.random() * 45; }, tvNext() { U.tv.value.x = [2, 3, 1, 0][U.tv.value.x]; hum = 0.35; return U.tv.value.x; },
    update(dt, lampOn, near = false, atSky = false, k = 1) {
      M.lace.depthWrite = atSky; // 夜空を見るときは、カーテンごしの街もカーテンといっしょにぼかす（ふだんは街の丸いボケを生かす）
      gain += ((near ? 1.32 : 1.06) - gain) * Math.min(1, dt * 3); U.gain.value.x = gain * k; // 近くで見るときは、目がなれたように少し明るく
      U.t.value += dt; U.lamp.value += ((lampOn ? 1 : 0) - U.lamp.value) * Math.min(1, dt * 12); U.shoot.value = Math.min(1, U.shoot.value + dt / 1.5); if ((wait -= dt) < 0) this.shoot(); hum = Math.max(0, hum - dt); U.tv.value.y = hum > 0 ? 1 : 0;
      hang.forEach((h, i) => { const s = h.userData; s.spin = (s.spin || 0) * Math.exp(-dt * 0.9); s.turn = (s.turn || 0) + s.spin * dt; h.rotation.y = Math.sin(U.t.value * (0.22 + i * 0.05) + i * 1.7) * 0.9 + s.turn; });
    } };
  return room;
}
