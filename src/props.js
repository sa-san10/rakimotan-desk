// 机の上の小物。どれも架空のデザイン。形と絵は三面図（tools/build_parts.py）から
import * as THREE from 'three';
import { V, toon, matte, mesh, group, ball, rbox, roundShape, extrude, lathe, tube, sweep, bow, loft, canvasTex, rng, glow, proj, PART } from './geo.js';
import { makeCRT } from './crt.js';

const BEIGE = '#cdbfbd', LINE = '#3b3560';
const beige = matte(BEIGE, { roughness: 0.5, emissive: '#c9a8b8', emissiveIntensity: 0.06 });
const dark = matte('#2a2838', { roughness: 0.6 });
const teal = matte('#27b3c9', { roughness: 0.14, emissive: '#128fa8', emissiveIntensity: 0.35, envMapIntensity: 1.3 });
const at = (g, x, y, z) => { g.translate(x, y, z); return g; };
const led = (c) => new THREE.MeshBasicMaterial({ color: c });


export function makeComputer(screenTex) {
  const g = group(), key = beige, L = '#0e5a70';
  // 本体：正面の板もボタンも、同じ絵のまま前へ出す
  const B = proj({ f: 'pc.base_f', s: 'pc.base_s', b: 'pc.base_b', t: 'pc.base_t' }, [-2.75, 0.04, -2.4], [2.75, 1.24, 1.8]), F = proj({ f: 'pc.base_f' }, [-2.75, 0.04, -2.4], [2.75, 1.24, 1.8], { em: 0.04, roughness: 0.42, color: '#d8c8cc' }), bh = 1.18;
  g.add(mesh(at(rbox(5.5, 1.2, 4.2, 0.2, 0.11, 6), 0, 0.64, -0.3), B, { line: L, lw: 0.012 }), mesh(at(rbox(3.49, 0.9, 0.16, 0.04, 0.03), 0.245, 0.63, 1.8), F), mesh(at(rbox(1.87, 0.32, 0.08, 0.04, 0.02), -0.42, 0.79, 1.88), F), mesh(at(rbox(1.0, 0.25, 0.06, 0.03, 0.015), 1.3, 0.79, 1.88), F));
  for (const [x, z] of [[-2.1, 1.3], [2.1, 1.3], [-2.1, -1.9], [2.1, -1.9]]) g.add(mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 20), teal, { p: [x, 0.04, z] }));
  const reboot = group({ p: [2.32, 0.52, 1.8], tap: 'power' }), sym = led('#9ff4ff');
  reboot.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 36), teal, { r: [Math.PI / 2, 0, 0] }), mesh(new THREE.TorusGeometry(0.215, 0.022, 8, 40), led('#8feeff'), { p: [0, 0, 0.03], cast: false }), mesh(new THREE.TorusGeometry(0.075, 0.011, 6, 28, Math.PI * 1.6), sym, { p: [0, -0.01, 0.045], r: [0, 0, Math.PI * 0.7], cast: false }), mesh(rbox(0.018, 0.085, 0.01, 0.005, 0.003), sym, { p: [0, 0.055, 0.045], cast: false }));
  g.add(reboot, mesh(rbox(0.12, 0.12, 0.03, 0.02, 0.01), led('#7dff4a'), { p: [2.32, 0.87, 1.81], cast: false }), mesh(ball(0.05, 12, 8), led('#c8ff5a'), { p: [-0.42, 0.79, 1.925], s: [1, 1, 0.4], cast: false }));
  // モニター（src/crt.js）
  g.add(mesh(new THREE.CylinderGeometry(1.55, 1.6, 0.2, 48), teal, { p: [0, bh + 0.15, -0.35] })); for (const x of [-1.85, 1.85]) g.add(mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.28, 24), teal, { p: [x, bh + 0.18, 0.75] }));
  const m = makeCRT(screenTex, { key, led, L }); m.position.set(-0.1, bh + 0.27, 0.1); m.scale.y = 1.045; m.rotation.y = -0.07; g.add(m); g.userData = { screen: m.userData.screen, mon: m };
  return g;
}
export { makeKeyboard } from './keyboard.js';
export function makeMouse(padTex) {
  const g = group();
  g.add(mesh(rbox(3.1, 1.75, 0.05, 0.16, 0.02), [matte('#ffffff', { map: padTex, emissive: '#ffe9f4', emissiveIntensity: 0.22 }), matte('#c9b8f2')], { r: [-Math.PI / 2, 0, -0.24], p: [0.5, 0.03, 0.05], cast: false }));
  const P = g.children[0].geometry.attributes, U = P.uv; for (let i = 0; i < U.count; i++) U.setXY(i, P.position.getX(i) / 3.1 + 0.5, P.position.getY(i) / 3.1 + 0.5);
  const m = group({ p: [0.05, 0.05, 0.05], r: [0, -0.5, 0], s: 0.87, tap: 'mouse' });
  m.add(mesh(PART.geo.mouse, proj({ f: 'mouse.f', s: 'mouse.s', t: 'mouse.t' }, [-0.47, 0, -0.8], [0.47, 0.6, 0.8], { em: 0.22, roughness: 0.1, envMapIntensity: 1.3 }), { line: '#0f5f78', lw: 0.009 }));
  g.add(m); // 線は src/wires.js
  g.userData.mouse = m; return g;
}
export function makeSpeaker() {
  const g = group({ tap: 'speaker' }), m = mesh(PART.geo.speaker, proj({ f: 'spk.f', s: 'spk.s', b: 'spk.b' }, [-0.85, 0, -0.86], [0.85, 2.3, 0.86], { em: 0.42 }), { line: '#7a2c08', lw: 0.012 }); g.add(m);
  for (const [x, y] of [[-0.3, 0.29], [0.28, 0.29]]) g.add(mesh(new THREE.CylinderGeometry(0.095, 0.105, 0.12, 22), matte('#a8541c', { roughness: 0.25, emissive: '#c05a10', emissiveIntensity: 0.25 }), { p: [x, y, 0.8], r: [Math.PI / 2, 0, 0] }));
  g.userData.cone = m; return g;
}
export function makeModem() {
  const g = group({ tap: 'modem' });
  g.add(mesh(PART.geo.modem, proj({ f: 'modem.f', s: 'modem.s', t: 'modem.t' }, [-1.2, 0, -0.975], [1.2, 0.9, 0.975], { em: 0.42, color: '#ffdcd8' }), { line: '#35106a', lw: 0.012 }));
  g.userData.leds = ['#7dff4a', '#7dff4a', '#b6ff4a', '#ffc04a', '#ff5a4a'].map((c, i) => { const l = mesh(rbox(0.105, 0.07, 0.03, 0.02, 0.01), led(c), { p: [[-0.34, -0.154, 0.032, 0.219, 0.413][i], 0.337, 0.965], cast: false }); l.userData.c = new THREE.Color(c); g.add(l); return l; });
  return g;
}

export function makeGlobe() {
  const g = group({ tap: 'globe' }), CY = 2.27;
  g.add(mesh(PART.geo.globe, proj({ f: 'globe.f', s: 'globe.f', b: 'globe.f' }, [-1.1, 0, -1.1], [1.1, 1.38, 1.1], { em: 0.4 }), { line: '#0d4470', lw: 0.012 }));
  const R = rng(5), cols = ['#ffb3dc', '#ffe08a', '#a6f2e4', '#ffffff', '#c7a6ff', '#8fe4ff'];
  for (const [a, y, c] of [[-0.62, 0.62, 3], [-0.3, 0.47, 0], [0.18, 0.44, 2], [0.52, 0.47, 1], [0.75, 0.68, 5], [-0.95, 0.5, 4], [1.1, 0.5, 0], [2.2, 0.55, 5], [3.1, 0.6, 1], [4.2, 0.5, 3]]) { const r = 1.035 - (y - 0.3) * 0.165; g.add(mesh(new THREE.BoxGeometry(0.115, 0.115, 0.012), led(cols[c]), { p: [Math.sin(a) * r, y, Math.cos(a) * r], r: [0, a, 0], cast: false })); }
  const b = bow(toon('#efeaf6', { side: THREE.DoubleSide }), 0.52, { tails: 1.15, line: '#6d6a94', lw: 0.01 }); b.position.set(0, 0.96, 0.97); b.rotation.x = -0.16; g.add(b);
  // 中のパソコンと、もこもこの雪
  const in_ = group({ p: [0, 1.46, 0], s: 1.03 }), white = matte('#f6f7ff', { roughness: 0.95, emissive: '#c6d2ff', emissiveIntensity: 0.22 });
  in_.add(mesh(ball(0.8, 32, 16), white, { s: [1, 0.34, 1], cast: false }));
  { const N = 420, im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), white, N), M = new THREE.Matrix4(); for (let i = 0; i < N; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * 0.86, k = 0.028 + R() * 0.042, y = 0.05 + (r > 0.55 ? (r - 0.55) * 0.55 : 0.1 * (1 - r)) + R() * 0.12; const p = V(Math.cos(a) * r, y, Math.sin(a) * r), c = p.clone().sub(V(0, 0.76, 0)); if (c.length() > 1.04 - k) p.copy(c.setLength(1.04 - k).add(V(0, 0.76, 0))); im.setMatrixAt(i, M.makeScale(k, k * 0.85, k).setPosition(p.x, p.y, p.z)); } im.raycast = () => {}; in_.add(im); }
  const face = canvasTex(96, 72, (x) => { x.fillStyle = '#25c6cf'; x.fillRect(0, 0, 96, 72); x.fillStyle = 'rgba(0,60,80,.12)'; for (let y = 0; y < 72; y += 4) x.fillRect(0, y, 96, 2); x.fillStyle = '#e9ffff'; for (const [a, c, w, h] of [[30, 18, 8, 14], [58, 18, 8, 14], [22, 40, 7, 7], [29, 47, 7, 7], [36, 53, 24, 7], [60, 47, 7, 7], [67, 40, 7, 7]]) x.fillRect(a, c, w, h); }, { pixel: true });
  const old = matte('#e3d3ba', { emissive: '#8a7454', emissiveIntensity: 0.2 }), tan = matte('#b8a78f');
  const pc = group({ p: [0.08, 0.02, 0.04], r: [0.02, -0.1, 0.06], s: 0.92 }, mesh(rbox(1.02, 0.26, 0.82, 0.04, 0.03), old, { p: [0, 0.13, 0] }), mesh(rbox(0.94, 0.76, 0.42, 0.09, 0.05), old, { p: [0, 0.69, 0.14] }), mesh(rbox(0.78, 0.62, 0.5, 0.1, 0.05), old, { p: [0, 0.69, -0.24] }), mesh(rbox(0.74, 0.55, 0.03, 0.05, 0.01), tan, { p: [0, 0.72, 0.345], cast: false }), mesh(new THREE.PlaneGeometry(0.66, 0.48), new THREE.MeshBasicMaterial({ map: face, toneMapped: false }), { p: [0, 0.72, 0.366], cast: false }), mesh(rbox(0.26, 0.05, 0.03, 0.01, 0.01), dark, { p: [0.16, 0.14, 0.415], cast: false }), mesh(rbox(0.2, 0.08, 0.02, 0.01, 0.008), tan, { p: [-0.28, 0.15, 0.415], cast: false }), mesh(ball(0.022, 8, 6), led('#8dff5a'), { p: [0.36, 0.37, 0.36], cast: false }));
  for (let i = 0; i < 6; i++) pc.add(mesh(rbox(0.012, 0.028, 0.24, 0.005, 0.004), tan, { p: [0.396, 0.54 + i * 0.055, -0.26], cast: false }));
  in_.add(pc, glow('#4ff0ff', 1.3, 0.2)); in_.children.at(-1).position.set(-0.15, 0.8, 0.6); g.add(in_);
  { const sky = canvasTex(256, 256, (x) => { const q = x.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, '#4a4a8c'); q.addColorStop(0.45, '#2a2d62'); q.addColorStop(1, '#5b64a4'); x.fillStyle = q; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 150; i++) { x.fillStyle = `rgba(255,255,255,${0.25 + R() * 0.6})`; const k = R() < 0.2 ? 2 : 1; x.fillRect(R() * 256, R() * 256, k, k); } }); const m = mesh(ball(1.13, 40, 28), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, transparent: true, opacity: 0.62, depthWrite: false }), { p: [0, CY, 0], cast: false, recv: false, order: 0 }); g.add(m); }
  // 四角い雪
  const N = 110, geo = new THREE.BoxGeometry(0.1, 0.1, 0.016), im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: '#fff' }), N), s = [];
  const C = V(0, CY, 0), RR = 1.02;
  for (let i = 0; i < N; i++) { const h = R() * 6.28, q = 0.5 + R() * 0.45, p = V(Math.cos(h) * q, -0.4 + R() * 1.3, Math.sin(h) * q); if (p.length() > RR) p.setLength(RR * (0.7 + R() * 0.3)); s.push({ p, v: V(0, 0, 0), a: R() * 6, w: R() * 2 - 1, d: 0.05 + R() * 0.3, k: i < 40 ? 0.55 + R() * 0.6 : 0.12 + R() * 0.16 }); im.setColorAt(i, new THREE.Color(R() < 0.4 ? '#eef4ff' : cols[(R() * 6) | 0])); }
  im.frustumCulled = false; im.raycast = () => {}; g.add(im);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), one = V(1, 1, 1), tmp = V(0, 0, 0);
  let stir = 0; g.userData.shake = () => { stir = 1; for (const f of s) f.v.set(Math.random() - 0.5, Math.random() * 0.9, Math.random() - 0.5).multiplyScalar(4); };
  g.userData.update = (dt, t) => {
    stir = Math.max(0, stir - dt * 0.35);
    s.forEach((f, i) => {
      f.v.x += (-f.p.z * stir * 7 - f.v.x * 1.4 + Math.sin(t + f.a) * 0.05) * dt; f.v.z += (f.p.x * stir * 7 - f.v.z * 1.4) * dt; f.v.y += ((-f.d - f.v.y) * 1.6 + stir * Math.sin(t * 5 + f.a) * 3) * dt;
      f.p.addScaledVector(f.v, dt); f.a += f.w * dt * 2; const l = f.p.length(); if (l > RR) { f.p.multiplyScalar(RR / l); f.v.multiplyScalar(0.6); }
      if (f.p.y < -0.52) { const a = Math.random() * 6.28, r = 0.45 + Math.random() * 0.45; if (stir < 0.05) f.p.set(Math.cos(a) * r, 0.55 + Math.random() * 0.3, Math.sin(a) * r); else f.p.y = -0.52; }
      im.setMatrixAt(i, M.compose(tmp.copy(f.p).add(C), Q.setFromEuler(E.set(Math.sin(f.a) * 0.5, Math.sin(f.a * 0.7) * 0.6, 0)), one.setScalar(f.k)));
    }); im.instanceMatrix.needsUpdate = true;
  };
  g.userData.update(0.001, 0);
  g.add(mesh(ball(1.15, 48, 32), new THREE.MeshStandardMaterial({ color: '#dff4ff', transparent: true, opacity: 0.1, roughness: 0.02, envMapIntensity: 3.2, depthWrite: false }), { p: [0, CY, 0], cast: false, order: 5 }));
  const hl = canvasTex(512, 512, (x) => { x.scale(4, 4); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineCap = 'round'; const rg = x.createRadialGradient(64, 64, 44, 64, 64, 61); rg.addColorStop(0, 'rgba(190,220,255,0)'); rg.addColorStop(0.85, 'rgba(190,225,255,.32)'); rg.addColorStop(1, 'rgba(190,225,255,0)'); x.fillStyle = rg; x.fillRect(0, 0, 128, 128); x.lineWidth = 5; x.beginPath(); x.arc(64, 64, 50, 3.5, 4.4); x.stroke(); x.lineWidth = 4; x.beginPath(); x.arc(64, 64, 50, 4.62, 4.78); x.stroke(); x.lineWidth = 4; x.globalAlpha = 0.6; x.beginPath(); x.arc(64, 64, 50, 0.5, 1.2); x.stroke(); });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: hl, transparent: true, opacity: 0.55, depthWrite: false })); sp.scale.setScalar(2.42); sp.position.set(0, CY, 0); sp.renderOrder = 6; sp.raycast = () => {}; g.add(sp);
  return g;
}

export function makePad() { // UFO コントローラー。つなぐ場所をだれも知らないので、プラグは差していない
  const g = group({ tap: 'pad' }), gr = matte('#93d92e', { roughness: 0.15, emissive: '#6fb80e', emissiveIntensity: 0.4, envMapIntensity: 1.3 }), LN = '#3c6410';
  g.add(mesh(PART.geo.ufo, proj({ f: 'ufo.f', s: 'ufo.s', b: 'ufo.f', t: 'ufo.t' }, [-1.16, 0, -1.16], [1.16, 0.82, 1.16], { em: 0.34, color: '#fff0c4' }), { line: LN, lw: 0.012 }), mesh(new THREE.TorusGeometry(0.44, 0.05, 12, 48), gr, { p: [0, 0.79, 0], r: [Math.PI / 2, 0, 0] }));
  const b = mesh(ball(0.41, 36, 24), matte('#ff9a38', { roughness: 0.1, emissive: '#ff7a10', emissiveIntensity: 0.22, envMapIntensity: 1.7, map: canvasTex(128, 64, (x) => { const q = x.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, '#fff'); q.addColorStop(1, '#ffe2bd'); x.fillStyle = q; x.fillRect(0, 0, 128, 64); }) }), { p: [0, 0.7, 0], line: '#8a3c08', lw: 0.008 }); g.add(b);
  g.userData.btns = [['#ff9fc0', -0.68, 0.43, 0.69], ['#7fe3ee', -0.357, 0.76, 0.665], ['#ffe27a', 0.115, 0.83, 0.66]].map(([c, x, z, y]) => {
    const q = Math.atan2(x, z), G = group({ p: [x, y, z], r: [0.32, q * 0.62, 0] }); G.rotation.order = 'YXZ'; const k = mesh(rbox(0.3, 0.17, 0.26, 0.055, 0.045), matte(c, { roughness: 0.4, emissive: c, emissiveIntensity: 0.22 }), { p: [0, 0.05, 0], line: '#5b5560', lw: 0.007 }); G.add(k, mesh(rbox(0.38, 0.08, 0.34, 0.07, 0.03), gr, { p: [0, -0.02, 0] })); g.add(G); return k; });
  const an = group({ p: [0.5, 0.7, -0.6], r: [-0.42, 0, -0.62] }, mesh(new THREE.CylinderGeometry(0.06, 0.085, 0.4, 16), gr, { p: [0, 0.16, 0] })), tip = mesh(ball(0.15, 22, 16), matte('#b4f04a', { roughness: 0.12, emissive: '#a8ff2a', emissiveIntensity: 0.6 }), { p: [0, 0.44, 0], line: LN, lw: 0.008 }), gl = glow('#c8ff4a', 0.9, 0.35); gl.position.y = 0.44; an.add(tip, gl); g.add(an);
  g.add(mesh(tube([[1.08, 0.28, 0.12], [1.38, 0.15, 0.26], [1.44, 0.055, 0.6], [1.24, 0.05, 0.98], [0.9, 0.05, 1.27], [0.62, 0.075, 1.42]], 0.045), dark), mesh(rbox(0.3, 0.16, 0.34, 0.05, 0.03), dark, { p: [0.4, 0.09, 1.51], r: [0, -1.18, 0] }), mesh(rbox(0.22, 0.1, 0.14, 0.03, 0.01), matte('#cfcad8', { roughness: 0.3, metalness: 0.6 }), { p: [0.2, 0.09, 1.59], r: [0, -1.18, 0] }));
  Object.assign(g.userData, { ball: b, tip, gl }); return g;
}

export function makePet(lcdTex) { // 星形のデジタルペット
  const g = group({ tap: 'pet' }), t = group({ r: [-0.2, 0, 0] }), [lx, ly, lw, lh] = PART.geo._info.lcd;
  t.add(mesh(PART.geo['pet.star'], proj({ f: 'pet.f', s: 'pet.s', b: 'pet.b' }, [-0.9, 0, -0.25], [0.9, 1.9, 0.25], { em: 0.4, roughness: 0.26 }), { line: '#8a2f48', lw: 0.012 }));
  t.add(mesh(PART.geo['pet.frame'], matte('#f7efe6', { emissive: '#ffffff', emissiveIntensity: 0.06 }), { p: [0, 0, 0.26], line: '#8b6a62', lw: 0.008 }), mesh(new THREE.PlaneGeometry(lw + 0.02, lh + 0.05), dark, { p: [lx, ly, 0.313], cast: false }), mesh(new THREE.PlaneGeometry(lw - 0.03, lh), new THREE.MeshBasicMaterial({ map: lcdTex, toneMapped: false }), { p: [lx, ly, 0.317], cast: false }));
  const aq = matte('#5fdde6', { roughness: 0.3, emissive: '#22bbbb', emissiveIntensity: 0.25 }), bt = (x, a, tap) => mesh(rbox(0.25, 0.16, 0.09, 0.07, 0.035), aq, { p: [x, 0.315, 0.27], r: [0, 0, a], tap, line: '#2a6a78', lw: 0.007 }), L = bt(-0.125, -0.12, 'petL'), Rr = bt(0.125, 0.12, 'petR'); t.add(L, Rr);
  const metal = matte('#d8d8e4', { metalness: 0.6, roughness: 0.3 }); t.add(mesh(new THREE.TorusGeometry(0.075, 0.018, 8, 20), metal, { p: [0.05, 1.8, 0], r: [0, 1.2, 0.3] }), mesh(new THREE.TorusGeometry(0.05, 0.015, 8, 20), metal, { p: [0.14, 1.72, 0], r: [0.6, 0.2, 0.3] })); g.add(t);
  const c = new THREE.CatmullRomCurve3([V(0.2, 1.62, -0.3), V(0.5, 1.4, -0.14), V(0.78, 1.0, 0.0), V(0.93, 0.5, 0.08), V(0.95, 0.09, 0.2), V(1.1, 0.07, 0.6), V(1.45, 0.07, 0.72), V(1.72, 0.07, 0.5), V(1.62, 0.07, 0.1), V(1.25, 0.07, -0.05), V(1.02, 0.07, -0.1)]), cols = ['#a9d6ff', '#ffe08a', '#ff9fc8', '#a8efd8', '#d3b4ff'].map((k) => matte(k, { emissive: k, emissiveIntensity: 0.18 })), bg = rbox(0.125, 0.115, 0.125, 0.03, 0.025, 2), Y = V(0, 1, 0);
  for (let i = 0; i < 35; i++) { const m = mesh(bg, cols[i % 5]); m.position.copy(c.getPointAt(i / 34)); m.quaternion.setFromUnitVectors(Y, c.getTangentAt(i / 34)); g.add(m); }
  Object.assign(g.userData, { toy: t, L, R: Rr }); return g;
}
export function makePhone(tex) {
  const g = group({ tap: 'phone' }), LN = '#0a3f42', K = [0.86, 1.24], lo = proj({ t: 'phone.low' }, [-0.43, 0.02, 0], [0.43, 0.24, 1.24], { em: 0.3 }), key = proj({ t: 'phone.low' }, [-0.43, 0.02, 0], [0.43, 0.24, 1.24], { em: 0.24, roughness: 0.4 });
  const b = rbox(0.86, 1.24, 0.22, 0.16, 0.06, 5); b.rotateX(-Math.PI / 2); b.translate(0, 0.13, 0.62); const low = group({}, mesh(b, lo, { line: LN, lw: 0.01 }));
  for (const py of [250, 276.5, 303, 329, 355.5]) for (const px of [138, 167, 196]) { const k = rbox(0.185, 0.13, 0.06, 0.05, 0.02, 3); k.rotateX(-Math.PI / 2); k.translate(((px - 167) / 110) * K[0], 0.255, ((py - 232) / 161) * K[1]); low.add(mesh(k, key)); }
  const up = group({ p: [0, 0.2, -0.03], r: [-0.62, 0, 0] }, mesh(at(rbox(0.86, 1.09, 0.17, 0.17, 0.06, 5), 0, 0.545, 0), proj({ f: 'phone.up', b: 'phone.bk' }, [-0.43, 0, -0.085], [0.43, 1.09, 0.085], { em: 0.3 }), { line: LN, lw: 0.01 }), mesh(rbox(0.6, 0.6, 0.03, 0.06, 0.012), dark, { p: [0, 0.505, 0.082], cast: false }), mesh(new THREE.PlaneGeometry(0.49, 0.47), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), { p: [0, 0.505, 0.099], cast: false }));
  up.add(mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.16, 18), dark, { p: [0.3, 1.12, -0.02] }), mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.46, 16), dark, { p: [0.3, 1.38, -0.02] }), mesh(ball(0.054, 14, 10), dark, { p: [0.3, 1.61, -0.02], s: [1, 0.7, 1] }), mesh(rbox(0.13, 0.12, 0.1, 0.04, 0.03), teal, { p: [0.08, 1.12, 0] }));
  g.add(low, up, mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.9, 20), matte('#7f8f96', { roughness: 0.3, metalness: 0.4 }), { p: [0, 0.2, -0.03], r: [0, 0, Math.PI / 2] })); g.userData.led = null; return g;
}
export const cdTex = () => canvasTex(512, 512, (x) => {
  const g = x.createConicGradient(0.4, 256, 256), c = ['#b9b4cc', '#ffcf8a', '#ff8fc8', '#a78cff', '#7fd8ff', '#a2ffc4', '#fff3b0', '#a9a4c4']; for (let i = 0; i <= 16; i++) g.addColorStop(i / 16, c[i % 8]);
  x.fillStyle = g; x.beginPath(); x.arc(256, 256, 254, 0, 7); x.fill(); x.globalAlpha = 0.12; x.strokeStyle = '#6a5a9a'; for (let r = 90; r < 250; r += 5) { x.beginPath(); x.arc(256, 256, r, 0, 7); x.stroke(); }
  x.globalAlpha = 1; x.fillStyle = '#d5d3e4'; x.beginPath(); x.arc(256, 256, 84, 0, 7); x.fill(); x.fillStyle = '#4a4660'; x.beginPath(); x.arc(256, 256, 34, 0, 7); x.fill();
});
export function makeCDs() { // ジュエルケースの山（142 x 125 x 10mm）。いちばん上だけ、中の盤まで作る
  const g = group({ tap: 'cd' }), t = cdTex(), W = 2.14, Dp = 1.88, H = 0.158, face = matte('#ffffff', { map: t, roughness: 0.16, metalness: 0.25, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.32 });
  const glass = (o, c = '#e9e2ff') => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: o, roughness: 0.05, emissive: '#8f80c0', emissiveIntensity: 0.12, envMapIntensity: 2.2, depthWrite: false }), clear = glass(0.2), edge = glass(0.6, '#ffffff'), tray = matte('#57507a', { roughness: 0.25, emissive: '#3a3260', emissiveIntensity: 0.35 }), rib = matte('#8d84b4', { roughness: 0.3 });
  const paper = ['#ffc4dc', '#bfe9ff', '#fff0b0', '#d8ccff'].map((c) => matte(c, { emissive: c, emissiveIntensity: 0.12 }));
  for (let i = 0; i < 4; i++) {
    const c = group({ p: [[0.02, -0.03, 0.03, 0][i], H * (i + 0.5) + i * 0.004, [0, 0.02, -0.02, 0][i]], r: [0, [0.03, -0.035, 0.02, 0][i], 0] });
    c.add(mesh(at(rbox(W - 0.06, Dp - 0.06, 0.03, 0.02, 0.008), 0, 0, 0), paper[i], { p: [0, -H / 2 + 0.03, 0], r: [-Math.PI / 2, 0, 0], cast: false }), mesh(rbox(W - 0.08, Dp - 0.08, 0.055, 0.03, 0.012), tray, { p: [0, -0.02, 0], r: [-Math.PI / 2, 0, 0] }));
    c.add(mesh(new THREE.BoxGeometry(W, H, Dp), clear, { cast: false, order: 4 }));
    for (const y of [-1, 1]) for (const [x, z, w, d] of [[0, 1, W, 0.03], [0, -1, W, 0.03], [1, 0, 0.03, Dp], [-1, 0, 0.03, Dp]]) c.add(mesh(new THREE.BoxGeometry(w, 0.018, d), edge, { p: [x * (W / 2 - 0.012), y * (H / 2 - 0.008), z * (Dp / 2 - 0.012)], cast: false, order: 5 }));
    for (const x of [-1, 1]) for (const z of [-1, 1]) c.add(mesh(new THREE.BoxGeometry(0.03, H, 0.03), edge, { p: [x * (W / 2 - 0.012), 0, z * (Dp / 2 - 0.012)], cast: false, order: 5 }));
    for (let j = 0; j < 18; j++) c.add(mesh(new THREE.BoxGeometry(0.1, 0.03, 0.03), rib, { p: [-W / 2 + 0.11, 0.02, -0.75 + j * 0.088], cast: false })); // 背の、すべり止めのすじ
    for (const x of [-0.45, 0.65]) for (const z of [-1, 1]) c.add(mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.012, 20, 1, false, z > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI), edge, { p: [x, H / 2 - 0.03, z * (Dp / 2 - 0.02)], cast: false, order: 5 })); // 歌詞カードを止めるつめ
    if (i === 3) {
      const d = group({ p: [0.1, 0.03, 0] }); d.add(mesh(new THREE.CylinderGeometry(0.885, 0.885, 0.02, 72), [rib, face, face], { cast: false }), mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.022, 40), matte('#c9c0e0', { roughness: 0.2, metalness: 0.3 }), { p: [0, 0.001, 0], cast: false }), mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.03, 24), tray, { p: [0, 0.004, 0], cast: false }));
      for (let j = 0; j < 8; j++) { const a = (j * Math.PI) / 4; d.add(mesh(new THREE.BoxGeometry(0.05, 0.012, 0.022), rib, { p: [Math.cos(a) * 0.075, 0.024, Math.sin(a) * 0.075], r: [0, -a, 0], cast: false })); }
      c.add(d); g.userData.top = d;
    }
    g.add(c);
  }
  return g;
}

export function makeLamp() {
  const g = group({ tap: 'lamp' }), lv = matte('#a3959f', { roughness: 0.3, metalness: 0.25, emissive: '#5a4a58', emissiveIntensity: 0.12 }), sp = matte('#8a8390', { roughness: 0.3, metalness: 0.6 });
  g.add(mesh(lathe([[0, 0], [1.05, 0], [1.08, 0.05], [1.08, 0.2], [1.0, 0.28], [0.2, 0.32], [0.16, 0.62], [0, 0.64]]), lv));
  // 2 本ずつの腕・つなぎ目の円板・ばね
  const A = [-0.12, 0.8], B = [-1.0, 3.3], C = [0.55, 5.55], tubeZ = (a, b, z, r) => mesh(tube([V(...a, z), V(...b, z)], r, 4), lv);
  const arm = (a, b) => { const d = V(b[0] - a[0], b[1] - a[1], 0).normalize(), n = [-d.y * 0.11, d.x * 0.11]; for (const k of [-1, 1]) for (const z of [-0.07, 0.07]) g.add(tubeZ([a[0] + n[0] * k, a[1] + n[1] * k], [b[0] + n[0] * k, b[1] + n[1] * k], z, 0.032)); const pts = []; for (let i = 0; i <= 150; i++) { const t = 0.08 + (i / 150) * 0.34, w = i * 0.95; pts.push(V(a[0] + (b[0] - a[0]) * t + Math.cos(w) * 0.06 * -d.y, a[1] + (b[1] - a[1]) * t + Math.cos(w) * 0.06 * d.x, 0.17 + Math.sin(w) * 0.06)); } g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 300, 0.014, 5), sp)); };
  arm(A, B); arm(B, C); for (const [x, y] of [A, B, C]) { g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.2, 24), lv, { p: [x, y, 0], r: [Math.PI / 2, 0, 0] }), mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.26, 14), sp, { p: [x, y, 0], r: [Math.PI / 2, 0, 0] })); }
  const h = group({ p: [0.85, 5.75, 0.15], r: [-0.1, 0, 0.5] });
  h.add(mesh(lathe([[1.12, -0.95], [1.16, -0.92], [1.12, -0.62], [0.96, -0.3], [0.7, -0.06], [0.42, 0.06], [0.38, 0.1], [0.4, 0.62], [0.36, 0.74], [0.2, 0.82], [0.07, 0.84], [0.07, 1.0], [0, 1.0]], 48), lv), mesh(lathe([[0, -0.02], [0.34, -0.02], [0.68, -0.2], [1.0, -0.55], [1.1, -0.94]], 44), new THREE.MeshBasicMaterial({ color: '#ffe3a8', side: THREE.DoubleSide, map: canvasTex(8, 128, (x) => { const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#d9b483'); g.addColorStop(0.3, '#f3d3a0'); g.addColorStop(0.7, '#ffffff'); g.addColorStop(1, '#ffffff'); x.fillStyle = g; x.fillRect(0, 0, 8, 128); }) }), { cast: false }));
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; h.add(mesh(rbox(0.07, 0.36, 0.03, 0.03, 0.01), dark, { p: [Math.sin(a) * 0.39, 0.36, Math.cos(a) * 0.39], r: [0, a, 0], cast: false })); }
  const bulb = mesh(ball(0.34, 24, 18), new THREE.MeshBasicMaterial({ color: '#fff6da', toneMapped: false }), { p: [0, -0.42, 0], cast: false }); const gl = glow('#ffd890', 5.0, 0.8); gl.position.set(0, -0.8, 0); h.add(bulb, gl); g.add(h);
  Object.assign(g.userData, { inner: h.children[1], bulb, gl, head: h }); h.traverse((o) => { o.castShadow = false; }); return g;
}
export function makeMug() {
  const g = group({ tap: 'mug' }), R = rng(9), cols = ['#ffb3cc', '#ffe08a', '#a9ddf8', '#b4ecd4', '#d3bdf6', '#f6a9c4'];
  const t = canvasTex(1024, 512, (x) => { x.fillStyle = '#fbeef0'; x.fillRect(0, 0, 1024, 512); for (let j = 0; j < 8; j++) for (let i = 0; i < 24; i++) { x.fillStyle = cols[(R() * 6) | 0]; x.fillRect(i * 42.67 + 5, j * 56 + 44, 32, 44); } });
  g.add(mesh(new THREE.CylinderGeometry(0.62, 0.6, 1.5, 48, 1, true), matte('#ffffff', { map: t, side: THREE.DoubleSide, roughness: 0.28 }), { p: [0, 0.76, 0] }), mesh(new THREE.TorusGeometry(0.61, 0.035, 10, 48), beige, { p: [0, 1.5, 0], r: [Math.PI / 2, 0, 0] }), mesh(new THREE.CylinderGeometry(0.59, 0.56, 0.06, 40), beige, { p: [0, 0.03, 0] }), mesh(tube([[0.58, 1.24, 0], [0.9, 1.22, 0], [1.1, 0.96, 0], [1.08, 0.6, 0], [0.86, 0.34, 0], [0.56, 0.3, 0]], 0.085, 30), beige));
  // 消しゴムつき鉛筆（六角）・ノック式ボールペン・キャップつきマーカー
  const M = (c, o = {}) => matte(c, { roughness: 0.3, ...o }), metal = M('#d9d6e2', { metalness: 0.55, emissive: '#8b88a0', emissiveIntensity: 0.3 }), gold = M('#ffd35a', { metalness: 0.5, emissive: '#b88414', emissiveIntensity: 0.35 }), cyl = (r0, r1, h, y, m, n = 20) => mesh(new THREE.CylinderGeometry(r0, r1, h, n), m, { p: [0, y, 0] });
  const pencil = [cyl(0.075, 0.075, 1.7, 0.85, M('#ffb347'), 6), cyl(0.08, 0.08, 0.16, 1.76, gold), cyl(0.084, 0.084, 0.02, 1.72, gold), cyl(0.084, 0.084, 0.02, 1.8, gold), mesh(lathe([[0.074, 0], [0.076, 0.14], [0.05, 0.19], [0, 0.2]], 18), M('#ff8fb0', { roughness: 0.7 }), { p: [0, 1.84, 0] })];
  const ball_ = [cyl(0.09, 0.085, 1.62, 0.81, M('#3f66e8', { roughness: 0.15 })), cyl(0.094, 0.094, 0.05, 1.63, gold), mesh(lathe([[0.09, 0], [0.085, 0.24], [0.05, 0.3], [0, 0.3]], 20), gold, { p: [0, 1.65, 0] }), cyl(0.035, 0.035, 0.12, 2.0, metal), mesh(rbox(0.055, 0.56, 0.02, 0.02, 0.008), gold, { p: [0, 1.62, 0.125] }), mesh(rbox(0.055, 0.05, 0.07, 0.01, 0.008), gold, { p: [0, 1.87, 0.095] }), mesh(ball(0.028, 12, 8), gold, { p: [0, 1.37, 0.115] })];
  const marker = [cyl(0.105, 0.105, 1.35, 0.68, M('#fff3f6')), cyl(0.106, 0.106, 0.1, 1.2, M('#ff86ab')), mesh(lathe([[0.116, 0], [0.116, 0.42], [0.1, 0.47], [0, 0.47]], 22), M('#ff86ab'), { p: [0, 1.36, 0] }), mesh(rbox(0.05, 0.38, 0.03, 0.015, 0.008), M('#ff86ab'), { p: [0, 1.58, 0.13] })];
  for (const [parts, x, z, r] of [[ball_, -0.2, 0.05, [0.05, -0.5, 0.1]], [pencil, 0.14, -0.12, [-0.12, 0.3, -0.13]], [marker, 0.05, 0.2, [0.12, -0.3, 0.02]]]) g.add(group({ p: [x, 0.2, z], r }, ...parts));
  return g;
}
export function makeBooks(list) { // 厚いパソコンの本。表紙・背・紙のたばを、それぞれ作る。list=[背の文字, 色, 文字の色, 厚さ]
  const g = group(), paper = matte('#f3e8d6', { roughness: 0.9, map: canvasTex(8, 64, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 8, 64); for (let y = 0; y < 64; y += 2) { x.fillStyle = `rgba(150,120,100,${0.12 + (y % 6) * 0.03})`; x.fillRect(0, y, 8, 1); } }) }); let y = 0;
  list.forEach(([title, c, ink, h], i) => {
    const W = 1.95, Dp = 1.5, b = group({ p: [i * 0.07, y, 0], r: [0, i * 0.12 - 0.05, 0] }), cover = matte(c, { roughness: 0.4 }), t = 0.035;
    for (const v of [t / 2, h - t / 2]) b.add(mesh(rbox(W, Dp, t, 0.03, 0.012), cover, { p: [0, v, 0], r: [-Math.PI / 2, 0, 0] }));
    b.add(mesh(new THREE.BoxGeometry(W - 0.12, h - t * 2, Dp - 0.1), paper, { p: [0, h / 2, -0.04] }), mesh(rbox(W, h, 0.06, 0.03, 0.02), cover, { p: [0, h / 2, Dp / 2 - 0.01] }));
    b.add(mesh(new THREE.PlaneGeometry(W * 0.94, h * 0.8), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.5, map: canvasTex(640, 84, (x) => { x.fillStyle = ink; x.font = '700 44px "Yu Gothic UI", "Hiragino Sans", "Noto Sans JP", sans-serif'; x.textBaseline = 'middle'; x.fillText(title, 40, 44); x.fillRect(0, 6, 14, 72); x.fillRect(612, 6, 14, 72); }) }), { p: [0, h / 2, Dp / 2 + 0.022], cast: false }));
    g.add(b); y += h;
  });
  g.userData.h = y; return g;
}
export function padTexture() { // パステルの方眼
  return canvasTex(512, 512, (x) => { const R = rng(23), c = ['#ffd3e6', '#d6e6ff', '#e4d8ff', '#fff3cf', '#d3f4ee']; x.fillStyle = '#f7f1fb'; x.fillRect(0, 0, 512, 512); for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) if (R() < 0.34 + (j > 10 ? 0.25 : 0)) { x.fillStyle = c[(R() * 5) | 0]; x.fillRect(i * 32, j * 32, 32, 32); } x.fillStyle = 'rgba(170,160,210,.35)'; for (let i = 0; i <= 16; i++) { x.fillRect(i * 32 - 1, 0, 2, 512); x.fillRect(0, i * 32 - 1, 512, 2); } });
}
const MATPIX = [['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'], ['...X...', '..XXX..', 'XXXXXXX', '.XXXXX.', '.XX.XX.', 'X.....X'], ['X......', 'XX.....', 'XXX....', 'XXXX...', 'XXXXX..', 'XXX....', 'X.XX...', '...X...'], ['XXXXXX.', 'X.XX.XX', 'X.XX.XX', 'XXXXXXX', 'X.....X', 'X.....X', 'X.....X'], ['.X.X.X.', '.X.X.X.', '.......', '..XXX..', '.XXXXX.', '.XX.XX.']];
export function makeDesk() { // 白っぽい木の机と、方眼もようのデスクマット（絵は机いっぱいに 1 枚。world の x・z から場所を決める）
  const W = 2048, H = 1580, U = W / 21, X = (x) => (x + 10.1) * U, Z = (z) => (z + 4.1) * U, R = rng(77), M = [-4.75, 0.15, 8.35, 9.6];
  const t = canvasTex(W, H, (x) => {
    x.fillStyle = '#fdf1ea'; x.fillRect(0, 0, W, H); const ph = H / 7;
    for (let j = 0; j < 7; j++) { x.fillStyle = `rgba(${R() < 0.5 ? '255,250,240' : '240,210,200'},${0.12 + R() * 0.2})`; x.fillRect(0, j * ph, W, ph); for (let i = 0; i < 26; i++) { const y0 = j * ph + R() * ph; x.strokeStyle = `rgba(196,142,132,${0.05 + R() * 0.1})`; x.lineWidth = 1 + R() * 2.4; x.beginPath(); x.moveTo(0, y0); for (let k = 0; k <= 16; k++) x.lineTo(k * W / 16, y0 + Math.sin(k * 0.7 + i + j) * 3 + R() * 2.4); x.stroke(); } x.fillStyle = 'rgba(150,96,110,.32)'; x.fillRect(0, j * ph - 1.5, W, 3); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(0, j * ph + 1.5, W, 2.5); }
    const [a, b, c, d] = [X(M[0]), Z(M[1]), X(M[2]), Z(M[3])], rr = (e, r) => { x.beginPath(); x.roundRect(a + e, b + e, c - a - e * 2, d - b - e * 2, r); }, g = U / 2, e = 17;
    x.save(); x.shadowColor = 'rgba(90,40,90,.55)'; x.shadowBlur = 16; x.shadowOffsetY = 5; x.fillStyle = '#ffc9df'; rr(0, 46); x.fill(); x.restore(); x.save(); rr(e, 32); x.clip(); x.fillStyle = '#faf4ff'; x.fillRect(a, b, c - a, d - b);
    x.fillStyle = 'rgba(206,190,248,.3)'; for (let j = 0; j < 20; j++) for (let i = 0; i < 28; i++) if ((i + j) % 2 === 0) x.fillRect(a + e + i * g, b + e + j * g, g, g);
    x.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 28; i++) { x.fillRect(a + e + i * g - 1, b, 2, d - b); x.fillRect(a, b + e + i * g - 1, c - a, 2); }
    const C = ['#ffcfe2', '#d0e6ff', '#e2d5ff', '#ffdcec', '#d2f0f2']; let n = 0; for (let j = 0; j < 10; j++) for (let i = 0; i < 14; i++) { if ((i + j) % 2) continue; const q = MATPIX[n % 5], k = 5, cx = a + e + (i + 0.5) * U - q[0].length * k / 2, cy = b + e + (j + 0.5) * U - q.length * k / 2; x.fillStyle = C[(n * 3 + j) % 5]; q.forEach((r, v) => [...r].forEach((h, w) => h === 'X' && x.fillRect(cx + w * k, cy + v * k, k, k))); n++; }
    x.restore(); x.setLineDash([12, 9]); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 3.5; rr(8.5, 38); x.stroke();
  });
  const g = group(), top = matte('#ffffff', { map: t, color: '#fcebe2', roughness: 0.26, envMapIntensity: 0.75 }); const q = rbox(21, 16.2, 0.6, 1.6, 0.16), P = q.attributes.position; for (let i = 0; i < P.count; i++) q.attributes.uv.setXY(i, P.getX(i) / 21 + 0.5, P.getY(i) / 16.2 + 0.5); g.add(mesh(q, top, { r: [-Math.PI / 2, 0, 0], p: [0.4, -0.3, 4.0], cast: false })); g.userData.mat = top; return g;
}
