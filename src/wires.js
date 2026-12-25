// 机の上の配線。どの線も、はしから はしまで ちゃんとつながっている（置き場所は main.js の物の位置に合わせた、机の座標）
// キーボード・マウス → パソコンの前の丸い差し口　モデム → パソコンの横　電話線 → 机の上の電話の差し口
import * as THREE from 'three';
import { V, matte, mesh, group, rbox, tube, canvasTex } from './geo.js';

const PI = Math.PI, dark = matte('#2a2838', { roughness: 0.5 }), metal = matte('#d5d1e0', { roughness: 0.26, metalness: 0.6, emissive: '#77738c', emissiveIntensity: 0.34 }), beige = matte('#e6dcd2', { roughness: 0.45, emissive: '#c9b8b0', emissiveIntensity: 0.1 });
const soft = (c, k = 0.2) => matte(c, { roughness: 0.32, emissive: c, emissiveIntensity: k });
const cyl = (a, b, h, m, o, n = 22) => mesh(new THREE.CylinderGeometry(a, b, h, n), m, o);
// 向き n の面に、まっすぐ差す物（+z が手前）
const facing = (p, n, ...kids) => { const g = group({ p }, ...kids); g.rotation.y = Math.atan2(n[0], n[1]); return g; };

export function makeWires(pc, modem) {
  const g = group(), at = (o, x, y, z) => o.localToWorld(V(x, y, z)), dir = (o, x, z) => { const a = o.rotation.y; return [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)]; };
  pc.updateMatrixWorld(true); modem.updateMatrixWorld(true);
  // 前の丸い差し口（むらさき＝キーボード、みどり＝マウス）と、差してあるプラグ
  const f = dir(pc, 0, 1), mark = [['XXXXXXX', 'X.X.X.X', 'XX.X.XX', 'X.XXX.X', 'XXXXXXX'], ['..X..', '.XXX.', 'X.X.X', 'X.X.X', 'XXXXX', 'X...X', '.XXX.']];
  [['#b196f6', 1.12, 'keys', [[1.95, 0.2, 1.14], [2.0, 0.12, 0.95], [1.84, 0.052, 0.72], [1.9, 0.046, 0.5], [2.1, 0.05, 0.56], [2.2, 0.13, 0.68]]], ['#6fdcae', 1.62, 'mouse', [[3.4, 0.15, 2.32], [3.56, 0.08, 1.98], [3.5, 0.048, 1.58], [3.2, 0.046, 1.27], [2.86, 0.06, 1.16], [2.68, 0.17, 1.0]]]].forEach(([c, x, tap, path], i) => {
    const p = at(pc, x, 0.37, 1.885), m = soft(c, 0.3), t = canvasTex(32, 32, (q) => { q.clearRect(0, 0, 32, 32); q.fillStyle = '#4a4058'; const r = mark[i], s = 4, ox = 16 - r[0].length * s / 2, oy = 16 - r.length * s / 2; r.forEach((l, j) => [...l].forEach((k, n) => k === 'X' && q.fillRect(ox + n * s, oy + j * s, s, s))); });
    const q = facing([p.x, p.y, p.z], f, mesh(new THREE.TorusGeometry(0.098, 0.018, 10, 32), m, { p: [0, 0, 0.004] }), cyl(0.09, 0.09, 0.02, dark, { p: [0, 0, 0], r: [PI / 2, 0, 0], cast: false }), cyl(0.076, 0.076, 0.05, metal, { p: [0, 0, 0.03], r: [PI / 2, 0, 0] }), cyl(0.082, 0.09, 0.17, m, { p: [0, 0, 0.135], r: [PI / 2, 0, 0] }), ...[0.09, 0.125, 0.16].map((z) => mesh(new THREE.TorusGeometry(0.089, 0.006, 6, 24), m, { p: [0, 0, z], cast: false })), cyl(0.04, 0.066, 0.13, m, { p: [0, 0, 0.28], r: [PI / 2, 0, 0] }));
    q.add(mesh(new THREE.PlaneGeometry(0.13, 0.13), new THREE.MeshBasicMaterial({ map: t, transparent: true }), { p: [0, 0.165, 0.002], cast: false })); q.userData.tap = tap; g.add(q);
    const e = [p.x + f[0] * 0.33, p.y, p.z + f[1] * 0.33], e0 = [p.x + f[0] * 0.44, p.y - 0.012, p.z + f[1] * 0.44], w = mesh(tube([...path, e0, e], 0.032, 90), i ? soft('#8fdfe8') : soft('#d9cfe2', 0.12)); w.userData.tap = tap; g.add(w);
  });
  // キーボードの線の根もと
  g.add(facing([1.95, 0.2, 1.15], [0.2955, -0.9553], cyl(0.036, 0.058, 0.14, soft('#d9cfe2', 0.12), { p: [0, 0, 0.05], r: [PI / 2, 0, 0] })));
  // モデム → パソコンの横（9 ピンの四角いプラグ）
  { const n = dir(pc, -1, 0), p = at(pc, -2.75, 0.45, 0.55), s = at(modem, 1.2, 0.3, -0.25), r = dir(modem, 1, 0);
    g.add(facing([p.x, p.y, p.z], n, mesh(rbox(0.36, 0.17, 0.05, 0.05, 0.01), metal, { p: [0, 0, 0.025] }), mesh(rbox(0.4, 0.2, 0.2, 0.05, 0.03), beige, { p: [0, 0, 0.15], line: '#8f7f78', lw: 0.005 }), cyl(0.045, 0.07, 0.14, beige, { p: [0, 0, 0.31], r: [PI / 2, 0, 0] }), ...[-1, 1].map((k) => cyl(0.026, 0.026, 0.12, metal, { p: [k * 0.155, 0, 0.26], r: [PI / 2, 0, 0] }, 12))));
    g.add(facing([s.x, s.y, s.z], r, mesh(rbox(0.3, 0.16, 0.12, 0.04, 0.02), beige, { p: [0, 0, 0.05], line: '#8f7f78', lw: 0.005 })));
    g.add(mesh(tube([[s.x + r[0] * 0.1, s.y, s.z + r[1] * 0.1], [s.x + r[0] * 0.3, s.y - 0.07, s.z + r[1] * 0.3], [-2.66, 0.052, -1.84], [-2.0, 0.048, -1.98], [-1.3, 0.048, -1.93], [-0.86, 0.07, -2.06], [p.x + n[0] * 0.6, p.y - 0.08, p.z + n[1] * 0.6], [p.x + n[0] * 0.36, p.y, p.z + n[1] * 0.36]], 0.044, 120), beige)); }
  // くるくるの電話線 → 机に置いた、電話の差し口
  { const s = at(modem, -1.2, 0.26, 0.15), n = dir(modem, -1, 0), c = new THREE.CatmullRomCurve3([V(s.x + n[0] * 0.1, 0.17, s.z + n[1] * 0.1), V(-5.08, 0.14, -0.36), V(-5.06, 0.13, 0.02), V(-5.34, 0.13, 0.36), V(-5.9, 0.13, 0.4), V(-6.42, 0.13, 0.28)]), P = [V(s.x - n[0] * 0.02, s.y, s.z - n[1] * 0.02)], N = 420;
    for (let i = 0; i <= N; i++) { const t = i / N, p = c.getPoint(t), q = c.getTangent(t), a = i * 0.56, k = Math.min(1, t * 14, (1 - t) * 14) * 0.1, m = V(-q.z, 0, q.x).normalize(); P.push(p.addScaledVector(m, Math.cos(a) * k).add(V(0, Math.sin(a) * k, 0))); } P.push(V(-6.56, 0.1, 0.24));
    g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 1000, 0.031, 7), beige), facing([-6.78, 0, 0.18], [0.95, 0.25], mesh(rbox(0.44, 0.17, 0.4, 0.05, 0.035), beige, { p: [0, 0.088, 0], line: '#8f7f78', lw: 0.006 }), mesh(rbox(0.15, 0.1, 0.03, 0.01, 0.006), dark, { p: [0, 0.09, 0.2], cast: false }), mesh(rbox(0.12, 0.075, 0.1, 0.012, 0.008), soft('#dff4ff', 0.3), { p: [0, 0.09, 0.22], cast: false }), cyl(0.028, 0.028, 0.01, metal, { p: [0, 0.176, -0.04], cast: false }, 14))); }
  return g;
}
