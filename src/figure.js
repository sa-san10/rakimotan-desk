// 取り込んだ人形（別のセッションで作ったモデル）を動かす。形・骨・表情・ポーズは tools/import_doll.py が assets/model/<名前>.* に書く
// 足の裏が y=0、正面が +z、R=画面の左がわ（本人の右）。骨はどれも、安静の姿勢のとき回転なし
import * as THREE from 'three';
import { V, toon, group, loadImage, gunzip, unfold, unfoldIndex } from './geo.js';
import { IDLE } from './acting.js';

export async function loadFigure(name, from = 'assets/') {
  const get = (p) => fetch(from + 'model/' + p).then((r) => { if (!r.ok) throw new Error('読み込めない: ' + p); return r; });
  const [e, buf, img] = await Promise.all([get(name + '.json').then((r) => r.json()), get(name + '.bin.gz').then(gunzip), loadImage(from + `img/fig_${name}.webp`)]); return { e, buf, img };
}

const Y = V(0, 1, 0), Z = V(0, 0, 1), t1 = V(0, 0, 0), t2 = V(0, 0, 0), eul = new THREE.Euler(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), DEG = 180 / Math.PI, Qt = () => new THREE.Quaternion(), m4 = new THREE.Matrix4(), turn = (out, r) => out.setFromEuler(eul.set(r[0], r[1], r[2], 'YXZ')), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// 主の向き a と、そえの向き b から「わく」を作る。aim は、わく a0・b0 を a・b へ向ける回転
const fx = V(0, 0, 0), fy = V(0, 0, 0), fz = V(0, 0, 0), ma = new THREE.Matrix4(), mb = new THREE.Matrix4(), frame = (m, a, b) => { fx.copy(a).normalize(); fz.copy(b).addScaledVector(fx, -b.dot(fx)).normalize(); return m.makeBasis(fx, fy.crossVectors(fz, fx), fz); }, aim = (out, a0, b0, a, b) => { frame(ma, a0, b0).transpose(); frame(mb, a, b); return out.setFromRotationMatrix(mb.multiply(ma)); };
// 塗り：絵の色 × 影の色（どちらも sRGB の数で計算する）。明るい所と影の境目は、光（電気スタンド）のほうを向いているかで決め、顔だけは頭の正面から当てる。
// 部屋の明るさと色は、場面の光からもらう。髪は「絵の色と影の色の、暗いほう」。底（low）より暗くはしない
export const LOOK = { gain: { value: 0.91 }, tint: { value: 0.2 }, dim: { value: 0.9 }, edge: { value: 0.035 } };
// 形が入れかわるとき：新しい形を網目で少しずつ出し、前の形はその残りだけ描く（uFade：0〜1＝出てくるほう、負＝消えていくほう）
const NET = `#ifdef FADE
 { float net = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))); if (uFade >= 0. ? net >= uFade : net < -uFade) discard; }
#endif
#include <clipping_planes_fragment>`, fades = (m, u) => { if (u.uFade) m.defines = { ...m.defines, FADE: '' }; return m; };
const paint = (tex, u) => {
  const m = fades(toon('#ffffff', { map: tex }), u); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); for (const k in LOOK) s.uniforms['u_' + k] = LOOK[k];
    s.vertexShader = 'attribute vec4 shade, low, fx; varying vec4 vSh, vFx; varying vec3 vLow; uniform float uPull;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSh = shade; vFx = fx; vLow = low.rgb;').replace('#include <project_vertex>', PULL);
    s.fragmentShader = 'uniform float u_gain, u_tint, u_dim, u_edge, uFade; uniform vec3 uSun, uSunF; varying vec4 vSh, vFx; varying vec3 vLow;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', NET)
      .replace('#include <lights_toon_fragment>', 'vec3 alb = diffuseColor.rgb; diffuseColor.rgb = vec3(1.);\n#include <lights_toon_fragment>')
      .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;', `
        vec3 E = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse; float e = max(dot(E, vec3(.2126, .7152, .0722)), 1e-4), lit = max(vFx.y, smoothstep(-u_edge, u_edge, dot(inverseTransformDirection(normal, viewMatrix), vFx.z > .5 ? uSunF : uSun) + vFx.x * 1.275 - .25));
        vec3 g = sRGBTransferOETF(vec4(alb, 1.)).rgb, c = sRGBTransferEOTF(vec4(mix(max(g * vSh.rgb, min(g, vLow)), g, lit), 1.)).rgb;
        vec3 outgoingLight = c * mix(vec3(1.), E / e, u_tint) * (1. - exp(-e * u_dim * 3.)) * u_gain;`);
  };
  m.customProgramCacheKey = () => 'figure'; return m;
};
// 奥行きだけ、手前（＋）や奥（−）にあることにする。画面での場所は変わらない
const push = (k) => `#include <project_vertex>\n { vec4 q = projectionMatrix * (mvPosition + vec4(0., 0., ${k} * length(modelMatrix[0].xyz), 0.)); gl_Position.z = q.z / q.w * gl_Position.w; }`, PULL = push('uPull');
// 輪郭線：同じ形をもう一度、線の向き（lineN）へ太らせて、裏がわだけ描く
const ink = (u) => {
  const m = fades(new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.BackSide }), u); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = 'attribute vec4 line, lineN; uniform float uW, uLw, uLz; varying vec4 vLn;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + lineN.xyz * (line.a * uLw * uW); vLn = line;').replace('#include <project_vertex>', push('-lineN.w * uLz'));
    s.fragmentShader = 'varying vec4 vLn; uniform float uLc, uFade;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', NET).replace('#include <map_fragment>', 'if (vLn.a < uLc) discard; diffuseColor.rgb = sRGBTransferEOTF(vec4(vLn.rgb, 1.)).rgb;');
  };
  m.customProgramCacheKey = () => 'figureline'; return m;
};
// 番号の列（3 バイトずつ、となりとの差）をもどす
const rise = (buf, o, n) => { const u = new Uint8Array(buf, o, n * 3), a = new Uint32Array(n); let v = 0; for (let i = 0; i < n; i++) { const z = u[i] | (u[n + i] << 8) | (u[n * 2 + i] << 16); v += (z >>> 1) ^ -(z & 1); a[i] = v; } return a; };

// まゆ：表（faces）に無い組み合わせのとき
const BROW = { smug: 'up', wide: 'up', star: 'up', heart: 'up', dizzy: 'sad', pout: 'angry', wavy: 'sad' };
// ポーズを追いかけるばねの強さ
const STIFF = (n) => (/^(uarm|farm|hand|cla)/.test(n) ? 120 : /^(head|neck)/.test(n) ? 130 : /^(foot|toe|shin|thi)/.test(n) ? 260 : 105);
// ゆれる骨：w=ゆれの速さ（小さいほど、ゆったり）, z=止まりやすさ（1 で行きすぎない）, lag=体の動きに遅れる量, g=まっすぐ下へ垂れたい強さ, max=ふれる角度
const SWAY = [[/^HairBack/, { w: 7.5, z: 0.5, lag: 0.8, g: 0.3, max: 0.5 }], [/^(Hair|SideLock)/, { w: 8.5, z: 0.5, lag: 0.7, g: 0.25, max: 0.32 }], [/^Ear/, { w: 18, z: 0.5, lag: 0.5, g: 0, max: 0.4 }], [/^Ahoge/, { w: 10, z: 0.42, lag: 0.6, g: 0.05, max: 0.5 }], [/^HeadRibbon/, { w: 6.2, z: 0.5, lag: 0.55, g: 0.35, max: 0.6 }], [/^Bell/, { w: 9, z: 0.4, lag: 0.5, g: 0.8, max: 0.5 }], [/^Tail/, { w: 6.2, z: 0.55, lag: 0.24, g: 0.05, max: 0.32 }], [/^Skirt/, { w: 7, z: 0.48, lag: 0.65, g: 0.35, max: 0.5, skirt: true }], [/^(Back)?Bow/, { w: 7.5, z: 0.5, lag: 0.7, g: 0.25, max: 0.4 }], [/./, { w: 7.5, z: 0.5, lag: 0.7, g: 0.3, max: 0.4 }]];

// ちびキャラ：はじめに決めたイメージ図（concept/B2_night_v3.png）の体型＝およそ 4 頭身に合わせる。
// 骨ごとに [のびる向きの倍率, よこの倍率]。頭につながる骨（髪・耳・リボン）は、ぜんぶ HEAD 倍
const HEAD = { raki: 1.26, nyamu: 1.33 }, CHIBI = [[/^neck/, 0.6, 1], [/^(uarm|farm|ArmTwist)/, 0.87, 1.1], [/^(hand|Index|Little|Middle|Ring|Thumb)/, 1.05, 1.05], [/^(thi|shin)/, 0.87, 1.15], [/^(foot|toe|BowAnkle)/, 1.12, 1.12], [/^(Tail|BowTail)/, 1.05, 1.05], [/^Bell/, 1.12, 1.12], [/^(BackBow|BowBack|BowArm)/, 1.08, 1.08], [/^Skirt/, 1.06, 1.04], [/./, 0.94, 0.97]];
const LIMB = { uarm: 'farm', farm: 'hand', thi: 'shin', shin: 'foot' }, grown = (q, v) => v.clone().multiplyScalar(q.c).addScaledVector(q.u, q.u.dot(v) * (q.a - q.c));

export class Figure {
  constructor(name, D, o) {
    const { e, buf, img } = D, n = e.n, k = e.k / 32767, A = (a, c, norm) => new THREE.BufferAttribute(a, c, norm), un = (T, at, c) => unfold(buf, T, at, n, c); Object.assign(this, { name, e, o });
    // ---- 形 ----
    const P = Float32Array.from(un(Int16Array, e.at.pos, 3), (x) => x * k), nn = un(Int8Array, e.at.nor, 3), mt = un(Uint8Array, e.at.mat, 1), lw = un(Uint8Array, e.at.lw, 1), l3 = un(Int8Array, e.at.ln, 3), lz = un(Uint8Array, e.at.lz, 1), N = new Int8Array(n * 4), LN = new Int8Array(n * 4), sh = new Uint8Array(n * 4), ln = new Uint8Array(n * 4), fx = new Uint8Array(n * 4), lo = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { const m = e.mats[mt[i]]; for (let c = 0; c < 3; c++) { N[i * 4 + c] = nn[i * 3 + c]; LN[i * 4 + c] = l3[i * 3 + c]; sh[i * 4 + c] = m.s[c]; ln[i * 4 + c] = m.l[c]; } sh[i * 4 + 3] = m.g; ln[i * 4 + 3] = lw[i]; LN[i * 4 + 3] = lz[i] >> 1; fx[i * 4] = Math.round(((m.h || 0) + 0.25) * 200); fx[i * 4 + 1] = m.f; fx[i * 4 + 2] = m.face ? 255 : 0; if (m.b) for (let c = 0; c < 3; c++) lo[i * 4 + c] = m.b[c]; }
    this.base = P.slice(0, e.move[1] * 3); this.S = this.base.slice(); this.nb = N.slice(0, e.move[1] * 4);
    const at = { position: A(P, 3), normal: A(N, 4, true), uv: A(un(Uint16Array, e.at.uv, 2), 2, true), skinIndex: A(un(Uint8Array, e.at.si, 4), 4), skinWeight: A(un(Uint8Array, e.at.sw, 4), 4, true), shade: A(sh, 4, true), line: A(ln, 4, true), lineN: A(LN, 4, true), fx: A(fx, 4, true), low: A(lo, 4, true) }, ix = A(unfoldIndex(buf, e.at.idx, e.i, e.big), 1);
    at.position.setUsage(THREE.DynamicDrawUsage); const geo = (p, x) => { const g = new THREE.BufferGeometry(); for (const a in at) g.setAttribute(a, x?.[a] || at[a]); g.setIndex(ix); g.setDrawRange(p[0], p[1]); return g; }; this.at = at;
    // ---- 骨（親が先に並んでいる） ----
    this.B = e.bones.map(([b, p, par]) => { const x = new THREE.Bone(); x.name = b; return { n: b, par, x, rest: V(...p), off: V(...p), lq: Qt(), W: V(...p), Q: Qt() }; }); this.ix = Object.fromEntries(this.B.map((q, i) => [q.n, i])); const kin = (q, f) => { for (let i = q.par; i >= 0; i = this.B[i].par) if (f(this.B[i])) return true; return false; };
    for (const q of this.B) { if (q.par >= 0) { q.off.sub(this.B[q.par].rest); this.B[q.par].x.add(q.x); } q.x.position.copy(q.off); }
    for (const q of this.B) { const [, a, c] = q.n === 'head' || kin(q, (p) => p.n === 'head') ? [0, HEAD[name], HEAD[name]] : CHIBI.find(([re]) => re.test(q.n)), m = q.n.match(/^(uarm|farm|thi|shin)\.([RL])$/) || (/^ArmTwist/.test(q.n) && [0, 'uarm', q.n.slice(-1)]); Object.assign(q, { ka: a, kc: c, a: 1, c: 1, o: q.off, u: m ? this.b(LIMB[m[1]] + '.' + m[2]).rest.clone().sub(this.b(m[1] + '.' + m[2]).rest).normalize() : Y, M: new THREE.Matrix4(), I: new THREE.Matrix4() }); }
    this.root = group({ tap: name }); this.rig = group(); this.root.add(this.rig); this.rig.add(this.B[0].x); this.rig.updateMatrixWorld(true); this.skel = new THREE.Skeleton(this.B.map((q) => q.x));
    // ---- 描くもの：体・髪にすけるもの・半透明・輪郭線 ----
    const tex = new THREE.Texture(img); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.needsUpdate = true; const [pb, po, pd] = e.parts, put = (p, mat, order = 0, x) => { const m = new THREE.SkinnedMesh(geo(p, x), mat); m.frustumCulled = false; m.raycast = () => {}; m.renderOrder = order; this.rig.add(m); m.bind(this.skel, new THREE.Matrix4()); return m; };
    const val = (value) => ({ value }), u = (this.u = { uSun: val(V(-0.46, 0.79, 0.41)), uSunF: val(V(0.09, 0.73, 0.67)), uW: val(1), uLw: val(e.lw), uLz: val((e.lz * 255) / 254), uLc: val((0.00012 * e.F) / e.lw), uPull: val(0) }), up = (pull) => ({ ...u, uPull: val(pull) });
    this.body = put(pb, paint(tex, u)); this.body.castShadow = true; this.lines = put(e.ink || pb, ink(u)); this.lines.layers.set(1); // 輪郭線は、机の映りこみでは描かない
    if (pd[1]) { this.decal = put(pd, paint(tex, up(e.blush[2])), 1); Object.assign(this.decal.material, { transparent: true, depthWrite: false, opacity: e.blush[0] }); }
    if (po[1]) { this.uo = up(e.over[0]); this.over = put(po, paint(tex, this.uo), 1); }
    // ---- 頭の形の入れかえ（slack のある補正）：前の形を描く写しと、網目で描く塗り ----
    this.cuts = (e.views || []).filter((r) => r.slack).map((r) => ({ m: r.m, yaw: r.yaw, pitch: /45/.test(r.m) ? [r.pitch[0], r.pitch[1], 50, 50] : r.pitch })); this.cut = this.old = this.now = null; this.fd = 0; // ななめの形は、上から見たときも使う
    if (this.cuts.length) { const x = (this.at2 = { position: A(P.slice(), 3), normal: A(N.slice(), 4, true) }); x.position.setUsage(THREE.DynamicDrawUsage); this.fin = val(1); this.fout = val(-1); const a = { ...u, uFade: this.fin }, b = { ...u, uFade: this.fout }; this.solid = [this.body, this.lines, this.decal, this.over].filter(Boolean); this.skin = [[this.body, this.body.material, paint(tex, a)], [this.lines, this.lines.material, ink(a)]]; this.ghost = [put(pb, paint(tex, b), 0, x), put(e.ink || pb, ink(b), 0, x)]; this.ghost[1].layers.set(1); }
    // ---- 表情と、角度の補正 ----
    this.M = e.morphs.map((m) => ({ n: m.n, ix: rise(buf, m.i, m.c), d: Float32Array.from(unfold(buf, Int16Array, m.d, m.c, 3), (x) => (x * m.s) / 32767), nd: m.m === undefined ? null : unfold(buf, Int8Array, m.m, m.c, 3), view: m.n.startsWith('view'), w: 0, g: 0 })); this.mi = Object.fromEntries(this.M.map((m) => [m.n, m]));
    for (const m of this.M) if (m.n.includes('@')) m.mix = m.n.split('@').map((q, i) => this.mi[i ? 'view' + q.replace('view', '') : q]); this.M = this.M.filter((m) => !m.mix || m.mix.every(Boolean)); this.want = {}; for (const r of this.cuts) if (this.mi[r.m]) this.mi[r.m].cut = true;
    // ---- タップ：見えない玉と棒 ----
    const hide = new THREE.MeshBasicMaterial(), hc = e.tap.find((q) => q.name === 'head'); this.hits = []; this.head = group({ p: V(...hc.p).sub(this.b('head').rest).toArray(), tap: name + '_head' }); this.b('head').x.add(this.head);
    for (const { bone, p, r, to, name: tn } of e.tap) { const q = this.b(bone), a = V(...p).sub(q.rest); let h; if (to) { const c = V(...to).sub(q.rest); h = new THREE.Mesh(new THREE.CapsuleGeometry(r, a.distanceTo(c), 4, 10), hide); h.position.copy(a).add(c).multiplyScalar(0.5); h.quaternion.setFromUnitVectors(Y, c.sub(a).normalize()); } else { h = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), hide); h.position.copy(a); } h.visible = false; h.userData.rank = /^be/.test(tn) ? -1 : this.hits.length; /* いちばん小さい belt と bell を、いちばん先に */ h.userData.fig = name; h.userData.tap = o.tap[tn] || o.tap[tn.replace(/_[LR]$/, '')] || name; q.x.add(h); this.hits.push(h); }
    // ---- ゆれる骨 ----
    this.sp = []; for (const c of [...e.springs].sort((a, b) => this.ix[a.bones[0]] - this.ix[b.bones[0]])) { const s = { ...SWAY.find(([re]) => re.test(c.bones[0]))[1], ...o.sway?.[c.bones[0].replace(/[_\d].*$/, '')] }; c.bones.forEach((b, i) => { const q = this.b(b), nx = c.bones[i + 1], ax = (nx ? this.b(nx).rest : V(...e.tips[b])).clone().sub(q.rest), len = ax.length(); if (len < 1e-3) return; q.sway = true; this.sp.push({ q, a0: ax.clone(), ax: ax.normalize(), len, w: s.w * (1 - 0.2 * (i / c.bones.length)), z: s.z, lag: s.lag, g: s.g, max: Math.min(s.max, c.maxDeg ? c.maxDeg / DEG : 9), out: s.skirt && V(q.rest.x - this.b('hips').rest.x, 0, q.rest.z - this.b('hips').rest.z).normalize(), part: 1 / c.bones.length, skirt: s.skirt, G: V(0, 0, 0), o: V(0, 0, 0), v: V(0, 0, 0), on: false }); }); }
    const LEG = /^(thi|shin|foot)\./; this.kids = this.B.filter((q) => !LEG.test(q.n) && kin(q, (p) => LEG.test(p.n))); this.late = this.B.filter((q) => !q.sway && kin(q, (p) => p.sway));
    this.twist = ['R', 'L'].flatMap((s) => [[1, 1], [2, 0.5]].filter(([i]) => `ArmTwist${i}_${s}` in this.ix).map(([i, k]) => ({ arm: this.b('uarm.' + s), q: this.b(`ArmTwist${i}_${s}`), k, ax: this.b('farm.' + s).rest.clone().sub(this.b('uarm.' + s).rest).normalize() })));
    this.arms = ['R', 'L'].map((s) => ({ up: this.b('uarm.' + s), fore: this.b('farm.' + s), hand: this.b('hand.' + s), tap: e.tap.find((q) => q.bone === 'hand.' + s), fingers: this.B.filter((q) => kin(q, (p) => p.n === 'hand.' + s)) })); this.headTap = hc;
    this.leg = Object.fromEntries(['R', 'L'].map((s) => { const h = this.b('thi.' + s).rest, a = this.b('shin.' + s).rest, c = this.b('foot.' + s).rest; return [s, { a: h.distanceTo(a), b: a.distanceTo(c), up: a.clone().sub(h).normalize(), lo: c.clone().sub(a).normalize(), foot: c }]; }));
    // ---- ポーズの数の列：腰の位置 3、骨の向き 4 ずつ、足 13 ずつ ----
    for (const n in o.poses) if (e.poses[n]) { const a = e.poses[n]; e.poses[n] = { ...a, ...o.poses[n], q: { ...Object.fromEntries(Object.entries(a.q).filter(([b]) => !b.startsWith('Skirt'))), ...o.poses[n].q } }; } // 足もとを直したポーズ（スカートは、新しい足に合わせてゆれる）
    this.turns = [...new Set(['hips', 'spine', 'chest', 'neck', 'head', ...Object.values(e.poses).flatMap((p) => Object.keys(p.q))])].filter((b) => b in this.ix && !LEG.test(b) && !b.startsWith('ArmTwist')); const nt = this.turns.length; this.cur = new Float64Array(3 + nt * 4 + 26); this.vel = new Float64Array(this.cur.length); this.goal = new Float64Array(this.cur.length); this.kk = this.goal.map((_, i) => (i < 3 ? 150 : i < 3 + nt * 4 ? STIFF(this.turns[(i - 3) >> 2]) : 260)); this.add = Object.fromEntries(this.turns.map((b) => [b, [0, 0, 0]])); this.extra = {}; this.aimAt('stand'); this.cur.set(this.goal);
    this.look = { x: 0, y: 0 }; this.gx = this.gy = 0; this.t = Math.random() * 9; this.blink = 2; this.exp = null; this.expT = 0; this.act = null; this.actT = 0; this.spring = { x: 0, v: 0 }; this.poseBase = 'stand'; this.idle = IDLE[name]; this.idleN = 0; this.idleT = 6 + Math.random() * 3; this.top = P.reduce((m, y, i) => (i % 3 === 1 ? Math.max(m, y) : m), 0); this.ck = this.cv = this.chibi = 0; this.grow(0); // chibi＝1 でちびキャラ（ck が、ばねで追いかける）
    this.apose = false; this.side = 0; this.mouthW = { open: 0 };
  }
  b(n) { return this.B[this.ix[n]]; }
  feel(eyes, mouth, sec = 2, pose = null) { this.exp = { eyes, mouth, pose }; this.expT = sec; }
  play(act) { this.act = act; this.actT = 0; this.spring.v += 5; }

  // ちびキャラの形にする（k：0＝ふつう、1＝ちび）。足の裏が床につくように、腰の高さも決め直す
  grow(k) {
    const B = this.B, b = (n) => this.b(n); for (const q of B) { q.a = 1 + (q.ka - 1) * k; q.c = 1 + (q.kc - 1) * k; } for (const q of B) q.o = q.par < 0 || !k ? q.off : grown(B[q.par], q.off);
    const h = b('hips'), sum = (...n) => n.reduce((y, m) => y + b(m).o.y, 0); if (k) h.o = V(h.off.x, b('foot.R').rest.y * b('foot.R').a - sum('foot.R', 'shin.R', 'thi.R'), h.off.z);
    for (const s of ['R', 'L']) { const L = this.leg[s], si = b('shin.' + s).o, ft = b('foot.' + s).o; L.a = si.length(); L.b = ft.length(); L.up = si.clone().normalize(); L.lo = ft.clone().normalize(); L.foot = h.o.clone().add(b('thi.' + s).o).add(si).add(ft); }
    this.kx = b('hips').c; this.ky = (this.leg.R.a + this.leg.R.b) / (b('shin.R').off.length() + b('foot.R').off.length()); for (const s of this.sp) { const v = grown(s.q, s.a0); s.len = v.length(); s.ax = v.normalize(); }
    const hd = b('head'), g = 1 - 0.07 * k; this.rig.scale.setScalar(g); this.crown = (this.top - this.headTap.p[1]) * hd.a * g + 0.2; this.tall = ((sum('hips', 'spine', 'chest', 'neck', 'head') + (this.top - hd.rest.y) * hd.a) / this.top) * g; // 背は少しだけ低くなる。crown＝頭の中心から、てっぺんの少し上まで（ふきだしの場所）、tall＝ふつうの背たけの何倍か
  }

  // ポーズ name と、足したい角度（add：親から見た向き）を、目標の列に書く
  aimAt(name) {
    const p = this.e.poses[name] || this.e.poses.stand, G = this.goal, C = this.cur; for (let i = 0; i < 3; i++) G[i] = p.hip[i];
    this.turns.forEach((b, i) => { const a = this.add[b], j = 3 + i * 4; p.q[b] ? q1.fromArray(p.q[b]) : q1.identity(); if (a[0] || a[1] || a[2]) q1.premultiply(turn(q2, a)); const s = q1.x * C[j] + q1.y * C[j + 1] + q1.z * C[j + 2] + q1.w * C[j + 3] < 0 ? -1 : 1; G[j] = q1.x * s; G[j + 1] = q1.y * s; G[j + 2] = q1.z * s; G[j + 3] = q1.w * s; });
    let j = 3 + this.turns.length * 4; for (const f of [p.fR, p.fL]) { for (let i = 0; i < 13; i++) G[j + i] = f[i]; const d = Math.hypot(G[j] - C[j], G[j + 2] - C[j + 2]); if (d > 0.012) G[j + 1] += Math.min(0.07, d * 0.6); j += 13; } // 足の置き場所が変わるときは、少し持ちあげて置き直す
    return G;
  }

  // 次のセリフに移るとき、前の動きを残さない（ジャンプと回転だけは、着地するまで続ける）
  settle() { if (this.act !== 'jump' && this.act !== 'spin') { this.act = null; this.jx = 0; } }
  update(dt, talk) {
    const t = (this.t += dt), k = 1 - Math.exp(-dt * 7), A = this.add; dt = Math.min(dt, 0.05); if (this.ck !== this.chibi) { this.cv += ((this.chibi - this.ck) * 170 - this.cv * 11) * dt; this.ck += this.cv * dt; if (Math.abs(this.chibi - this.ck) < 0.002 && Math.abs(this.cv) < 0.03) { this.ck = this.chibi; this.cv = 0; } this.grow(this.ck); } this.gx += (this.look.x - this.gx) * k; this.gy += (this.look.y - this.gy) * k; this.feelings(dt, talk, t); this.angles(dt); this.shape(dt); if (this.apose) return this.rest();
    /* ---- いまのポーズ＋動き ---- */
    for (const b in A) A[b].fill(0); const add = (b, i, v) => { if (A[b]) A[b][i] += v; }, br = Math.sin(t * 2.1), X = (this.extra = {}), arm = (b, x, y, z) => { X[b] = turn(Qt(), [x, y, z]); }; let y = 0, ry = 0, hy = -0.002 + br * 0.002, hx = 0, pose = this.exp?.pose || (this.poseBase === 'stand' ? this.idle[this.idleN][0] : this.poseBase), up = 0, calm = 1;
    add('chest', 0, br * 0.012); add('hips', 2, Math.sin(t * 1.05) * 0.012); add('chest', 2, -Math.sin(t * 1.05) * 0.014); add('head', 2, Math.sin(t * 0.9) * 0.025); arm('cla.R', 0, 0, br * 0.01); arm('cla.L', 0, 0, -br * 0.01);
    if (pose === 'stand') { const w = this.o.wave ? this.o.wave(t) : Math.sin(t * 2.2) * 0.07; arm('farm.R', 0, 0, w * 0.5); arm('hand.R', 0, 0, w * 1.5); }
    if (talk.on) { add('head', 0, -talk.level * 0.07); add('chest', 0, -talk.level * 0.02); }
    if (this.act) {
      const a = (this.actT += dt), act = this.act, hop = (p) => Math.max(0, Math.sin(p * Math.PI)); let len = 1;
      if (act === 'jump') { len = 1.0; const p = a / len; y = hop((p - 0.2) / 0.62) * 0.55; const c = smooth(0, 0.14, p) * (1 - smooth(0.17, 0.26, p)) + smooth(0.78, 0.86, p) * (1 - smooth(0.88, 1, p)); hy -= 0.13 * c; add('spine', 0, 0.16 * c); add('head', 0, 0.1 * c); if (p > 0.16 && p < 0.9) pose = 'cheer'; up = smooth(0.1, 0.5, y); }
      if (act === 'spin') { len = 1.15; const p = a / len; ry = smooth(0.06, 0.94, p) * Math.PI * 2; y = hop((p - 0.1) / 0.8) * 0.26; hy -= 0.1 * hop(p / 0.16); pose = 'open'; up = y; }
      if (act === 'shy') { len = 2.2; const p = a / len, w = Math.sin(a * 5) * (1 - p); add('head', 2, w * 0.1); add('hips', 2, w * 0.05); add('chest', 1, w * 0.12); pose = 'shy'; calm = 0.35; }
      if (act === 'dizzy') { len = 2.6; const p = 1 - a / len; add('head', 2, Math.sin(a * 7) * 0.26 * p); add('head', 0, Math.cos(a * 7) * 0.14 * p); add('chest', 2, Math.sin(a * 7 - 0.6) * 0.1 * p); add('hips', 2, Math.sin(a * 3.5) * 0.09 * p); hx = Math.sin(a * 3.5) * 0.06 * p; pose = 'open'; }
      if (act === 'shake') { len = 0.9; const v = Math.sin(a * 20) * (1 - a / len); add('head', 1, v * 0.34); add('chest', 1, -v * 0.06); }
      if (act === 'nod') { len = 0.85; const v = Math.abs(Math.sin(a * 7.4)); add('head', 0, v * 0.22); add('neck', 0, v * 0.06); add('spine', 0, v * 0.03); }
      if (act === 'cheer') { len = 1.6; y = Math.abs(Math.sin(a * 7.85)) * 0.17; const v = Math.sin(a * 15.7) * 0.14; pose = 'cheer'; arm('uarm.R', 0, 0, v); arm('uarm.L', 0, 0, -v); hy -= 0.05 * (1 - y / 0.17); up = y * 0.8; add('head', 2, Math.sin(a * 7.85) * 0.07); }
      if (act === 'press') { len = 0.4; const v = hop(a / len); add('chest', 0, 0.05 * v); add('head', 0, 0.09 * v); hy -= 0.03 * v; } // 腰の ▶ を、ぽちっ
      if (act === 'jolt') { len = 0.42; const v = hop(a / len); y = v * 0.16; add('head', 0, -0.1 * v); add('spine', 0, -0.05 * v); up = y * 0.5; } // はっ！
      if (act === 'bow') { len = 1.1; const v = smooth(0, 0.3, a / len) * (1 - smooth(0.62, 1, a / len)); add('spine', 0, 0.34 * v); add('chest', 0, 0.2 * v); add('head', 0, 0.22 * v); calm = 0.3; } // 礼！
      if (act === 'shiver') { len = 1.8; this.jx = Math.sin(a * 70) * 0.012; pose = 'shy'; add('spine', 0, 0.12); hy -= 0.05; calm = 0.35; }
      if (a >= len) { this.act = null; this.jx = 0; this.spring.v -= 6; }
    }
    if (y < (this.py || 0) - dt * 3.4) y = Math.max(y, this.py - dt * 3.4); // 動きが途中で変わっても、急に落ちない
    add('neck', 0, -this.gy * 0.05 * calm); add('head', 0, -this.gy * 0.11 * calm); add('neck', 1, this.gx * 0.1 * calm); add('head', 1, this.gx * 0.22 * calm); add('chest', 1, this.gx * 0.04);
    const G = this.aimAt(pose); G[0] += hx; G[1] += hy; if (up) { const j = 3 + this.turns.length * 4; for (const o of [j, j + 13]) { G[o + 1] += up * 0.16; G[o + 2] -= up * 0.1; G[o + 4] -= up * 0.6; } } // 空中では足をたたんで、つま先が下がる
    // 目標へ、ばねで追いつく（少し行きすぎて戻る）
    const n = Math.max(1, Math.ceil(dt / 0.011)), h = dt / n, C = this.cur, U = this.vel; for (let s = 0; s < n; s++) for (let i = 0; i < C.length; i++) { const K = this.kk[i]; U[i] += ((G[i] - C[i]) * K - U[i] * 1.44 * Math.sqrt(K)) * h; C[i] += U[i] * h; }
    const S = this.spring; S.v += (-S.x * 80 - S.v * 9.5) * dt + (y - (this.py || 0)) * -14; this.py = y; S.x = clamp(S.x + S.v * dt, -0.6, 0.6);
    const B = this.root.userData.base; if (B) { this.root.position.set(B.x + (this.jx || 0), B.y + y, B.z); this.root.rotation.set(0, B.ry + ry, 0); } this.solve(dt, t, S.x);
  }
  rest() { for (const q of this.B) { q.lq.identity(); q.x.quaternion.identity(); q.x.position.copy(q.off); } const B = this.root.userData.base; if (B) { this.root.position.set(B.x, B.y, B.z); this.root.rotation.set(0, B.ry, 0); } for (const s of this.sp) s.on = false; }

  /* ---------- 顔 ---------- */
  feelings(dt, talk, t) {
    if (this.exp || this.act || talk.on) { this.idleT = Math.max(this.idleT, 2.5); if (this.idleN % 2) this.idleN = (this.idleN + 1) % this.idle.length; } else if ((this.idleT -= dt) < 0) { this.idleN = (this.idleN + 1) % this.idle.length; this.idleT = this.idle[this.idleN][3] * (0.85 + Math.random() * 0.3); }
    this.blink -= dt; if (this.blink < -0.13) this.blink = Math.random() < 0.16 ? 0.12 : 1.8 + Math.random() * 3.5; if (this.expT > 0) { this.expT -= dt; if (this.expT <= 0 && !talk.on) this.exp = null; }
    const E = this.e, g = this.want, on = talk.on, rest = this.poseBase === 'stand' ? this.idle[this.idleN] : ['', 'open', 'smile'], eyes = this.exp?.eyes || rest[1], mouth = this.exp?.mouth || rest[2], put = (o, k = 1) => { for (const m in o) g[m] = (g[m] || 0) + o[m] * k; }; for (const m in g) g[m] = 0; const brow = E.faces[eyes + '/' + mouth] || BROW[eyes] || BROW[mouth]; put(E.brows?.[brow]);
    const shut = this.blink < 0 && (eyes === 'open' || eyes === 'smug' || eyes === 'wide'); if (shut) { put(E.eyes.closed); for (const m in E.eyes[eyes]) if (/brow/i.test(m)) g[m] = E.eyes[eyes][m]; } else put(E.eyes[eyes] || E.eyes.open);
    if (eyes !== 'happy' && eyes !== 'dizzy' && eyes !== 'closed' && !shut) { const x = clamp(this.gx, -1, 1), y = clamp(this.gy, -1, 1); g.look_left = Math.max(0, x) * 0.75; g.look_right = Math.max(0, -x) * 0.75; g.look_up = Math.max(0, y) * 0.6; g.look_down = Math.max(0, -y) * 0.6; } // left は本人の左＝画面の右
    // 口：しゃべっていないときは表情の口。しゃべるときは、声の大きさと音色で「あいうえお」をまぜる
    const o = this.mouthW, lv = on ? smooth(0.05, 0.42, talk.level) * (1 - 0.92 * (talk.shut || 0)) : 0; o.open += (lv - o.open) * (1 - Math.exp(-dt * (lv > o.open ? 40 : 22))); const op = o.open; if (!on && op < 0.02) put(E.mouths[mouth]); else { const v = talk.vowel || { aa: 1 }; put(E.mouths[mouth === 'laugh' ? 'smile' : mouth], 1 - op); for (const m in v) put(E.mouths[m], v[m] * op * (mouth === 'laugh' ? 0.78 : 0.94)); } // 声が小さいところは とじた形、大きいところは「あいうえお」（笑っているときは、開けた笑いを少しまぜる）
    const bl = E.blush[+(eyes === 'happy' || eyes === 'heart' || mouth === 'wavy' || this.act === 'shy')]; if (this.decal) this.decal.material.opacity += (bl - this.decal.material.opacity) * (1 - Math.exp(-dt * 6));
    for (const m of this.M) if (!m.view && !m.mix) m.g = g[m.n] || 0;
  }
  // 光の向き：体は電気スタンド（sunAt）のほう、顔は頭の正面の少し上。輪郭線は、画面での大きさに合わせて太さを変える
  light() {
    const u = this.u, S = this.root, h = this.b('head').x; h.getWorldPosition(t1); if (this.sunAt) u.uSun.value.subVectors(this.sunAt, t1).normalize(); u.uSunF.value.set(0.09, 0.73, 0.67).applyQuaternion(h.getWorldQuaternion(q1));
    const c = this.camera; if (!c) return; const H = (2 * Math.tan(c.fov / 2 / DEG) * Math.max(0.5, t2.setFromMatrixPosition(c.matrixWorld).distanceTo(t1))) / c.zoom / this.e.F / S.scale.x; u.uW.value = Math.min(0.003, Math.max(0.00082 + 0.00096 * H, (1.15 * H) / innerHeight)) / 0.0024 / (1 + 0.3 * Math.max(0, this.ck));
  }
  // カメラが、頭（体）から見てどの向きにあるか → 角度の補正
  angles() {
    this.light(); const c = this.camera; if (!c || !this.e.views?.length) return; const see = (q, eye) => { const p = t1.setFromMatrixPosition(c.matrixWorld).applyMatrix4(m4.copy(q.x.matrixWorld).invert()); if (eye) p.sub(t2.fromArray(eye)); p.normalize(); return [Math.atan2(p.x, p.z) * DEG, Math.asin(clamp(p.y, -1, 1)) * DEG]; }, at = { head: see(this.b('head'), this.e.eye), chest: see(this.b('chest')), hips: see(this.b('hips')) }; if (this.uo) this.uo.uPull.value = this.e.over[0] * (1 - smooth(this.e.over[1], this.e.over[2], Math.abs(at.head[0])));
    const part = (x, [a, b, c, d], s) => (a === b ? +(x >= a - s) : smooth(a, b, x)) * (c === d ? +(x <= c + s) : 1 - smooth(c, d, x)); // 増えて、減る。同じ数が並ぶ所は、ぱっと切りかえる（s は境目の遊び）
    this.choose(...at.head); for (const r of this.e.views) { if (r.slack) continue; const [a, e] = at[r.of], s = r.slack ? (r.on ? r.slack : -r.slack) : 0, w = (r.yaw ? part(r.abs ? Math.abs(a) : a, r.yaw, s) : 1) * (r.pitch ? part(e, r.pitch, s) : 1); r.on = w > 0.5; this.mi[r.m].g = w; }
  }
  // 頭の形は「正面・左ななめ・右ななめ・下から」のどれか 1 つ。間の形を作ると、前髪が頭の中にもぐって消えるので、まぜない。境目では、いまの形を遊びの分だけ長く使う。くるっと回る間は正面の形のまま
  choose(x, y) {
    const R = this.cuts, c = this.cut, s = 4, inn = (r, s) => x >= r.yaw[0] - s && x <= r.yaw[3] + s && y >= r.pitch[0] - s && y <= r.pitch[3] + s; if (!R.length) return; if (this.act === 'spin') this.cut = null; else if (c ? !inn(c, s) : R.some((r) => inn(r, -s))) this.cut = R.find((r) => inn(r, c ? 0 : -s)) || null;
    if (this.cut !== c) for (const r of R) if (this.mi[r.m]) this.mi[r.m].g = +(r === this.cut);
  }
  // いまの形を「前の形」にして、新しい形を書く場所と入れかえる。すぐ元の形に戻るときは、途中から巻きもどす
  swap() { const A = this.at, G = this.at2; for (const k of ['position', 'normal']) { [A[k], G[k]] = [G[k], A[k]]; for (const m of this.solid) m.geometry.setAttribute(k, A[k]); for (const m of this.ghost) m.geometry.setAttribute(k, G[k]); } this.fd = this.old === this.cut && this.fd < 1 ? 1 - this.fd : 0; this.old = this.now; this.now = this.cut; }
  fading(dt) { if (this.fd > 1 || !this.ghost) return; this.fd = this.fd === 1 ? 2 : Math.min(1, this.fd + dt / 0.24); const on = this.fd < 1; this.fin.value = this.fd; this.fout.value = -Math.max(this.fd, 1e-4); for (const [m, a, b] of this.skin) m.material = on ? b : a; for (const m of this.ghost) m.visible = on; }
  // 表情と補正を、変わった所だけ足し直す
  shape(dt) {
    let f = false, v = false, cut = false; const kf = 1 - Math.exp(-dt * 32), kv = 1 - Math.exp(-dt * 16); for (const m of this.M) { if (m.mix) { const w = m.mix[0].w * m.mix[1].w; if (w !== m.w) { m.w = w; f = true; } continue; } const d = m.g - m.w; if (!d) continue; if (m.cut) { m.w = m.g; cut = v = true; continue; } m.w = Math.abs(d) < 0.004 ? m.g : m.w + d * (m.view ? kv : kf); if (m.view) v = true; else f = true; }
    if (cut) this.swap(); this.fading(dt); if (!f && !v) return; const [a, b] = this.e.move, P = this.at.position, p = P.array, S = this.S, plus = (o, m) => { const { ix, d, w } = m; for (let i = 0, j = 0; i < ix.length; i++) { const q = ix[i] * 3; o[q] += d[j++] * w; o[q + 1] += d[j++] * w; o[q + 2] += d[j++] * w; } };
    if (v) { S.set(this.base); for (const m of this.M) if (m.view && m.w) plus(S, m); p.set(S.subarray(a * 3), a * 3); if (this.M.some((m) => m.nd)) this.bend(b); } p.set(S.subarray(0, a * 3)); for (const m of this.M) if (!m.view && m.w) plus(p, m); P.clearUpdateRanges(); P.addUpdateRange(0, (v ? b : a) * 3); P.needsUpdate = true;
  }
  bend(b) { const N = this.at.normal, n = N.array; n.set(this.nb); for (const m of this.M) if (m.nd && m.w) { const { ix, nd, w } = m; for (let i = 0; i < ix.length; i++) for (let c = 0; c < 3; c++) n[ix[i] * 4 + c] = clamp(n[ix[i] * 4 + c] + nd[i * 3 + c] * 2.016 * w, -127, 127); } N.clearUpdateRanges(); N.addUpdateRange(0, b * 4); N.needsUpdate = true; }

  /* ---------- 骨 ---------- */
  solve(dt, t, sx) {
    const c = this.cur, b = (n) => this.b(n), v = (j) => V(c[j], c[j + 1], c[j + 2]), { kx, ky, ck } = this, step = (j) => V(c[j] * kx, c[j + 1] * ky, c[j + 2] * kx), hip = step(0), S = this.root, sc = S.scale.x, rq = S.quaternion, rp = V(S.position.x / sc, S.position.y / sc, S.position.z / sc), X = this.extra, ch = b('chest');
    for (const q of this.B) q.lq.identity(); this.turns.forEach((n, i) => { const j = 3 + i * 4; b(n).lq.set(c[j], c[j + 1], c[j + 2], c[j + 3]).normalize(); }); this.o.idle?.(this, t, sx);
    const fk = (q) => { const p = this.B[q.par]; q.W.copy(q.o); if (!p) { q.Q.copy(q.lq); return; } if (q.n === 'hips') q.W.add(hip); q.W.applyQuaternion(p.Q).add(p.W); q.Q.multiplyQuaternions(p.Q, q.lq); }, setQ = (q, world) => { q.lq.copy(this.B[q.par].Q).invert().multiply(world); fk(q); };
    for (const q of this.B) { fk(q); const x = X[q.n]; if (x) setQ(q, q1.copy(ch.Q).multiply(x).multiply(q2.copy(ch.Q).invert()).multiply(q.Q)); }
    for (const { arm, q, k, ax } of this.twist) { const a = arm.lq, w = 2 * Math.atan2(a.x * ax.x + a.y * ax.y + a.z * ax.z, a.w); q.lq.setFromAxisAngle(ax, -(w > Math.PI ? w - 2 * Math.PI : w < -Math.PI ? w + 2 * Math.PI : w) * k); fk(q); } // そでがねじれないように、上腕のひねりを打ち消す
    // ちびのとき：短い腕の先が、大きな頭にめりこまないように、手首を前と外へ逃がして、ひじを曲げ直す。手のひらの向きは変えない
    if (ck > 0) {
      const hd = b('head'), hc = V(...this.headTap.p).sub(hd.rest).multiplyScalar(hd.a).applyQuaternion(hd.Q).add(hd.W), F = V(0, 0, 1).applyQuaternion(ch.Q);
      for (const { up, fore, hand, tap, fingers } of this.arms) {
        const keep = hand.Q.clone(), a = fore.o.length(), c = hand.o.length(), W = hand.W.clone().sub(up.W), C = hc.clone().sub(V(...tap.p).sub(hand.rest).multiplyScalar(hand.a).applyQuaternion(keep)).sub(up.W), R = (this.headTap.r * hd.a + tap.r * hand.a) * 0.76, over = (1 - W.distanceTo(C) / R) * Math.min(1, ck); if (over <= 0) continue;
        const k = smooth(0, 0.35, over), l = W.length() + ((a + c) * 0.96 - W.length()) * k, d = C.length(), T = W.clone().normalize().addScaledVector(F, k * 0.9).normalize(), need = Math.acos(clamp((l * l + d * d - R * R) / (2 * l * d), -1, 1)), w = need - T.angleTo(C); if (w > 0) T.applyAxisAngle(t1.crossVectors(C, T).normalize(), w * Math.min(1, ck));
        const m = (a * a - c * c + l * l) / (2 * l), E = fore.W.clone().sub(up.W); E.addScaledVector(T, -E.dot(T)); if (E.lengthSq() < 1e-6) E.set(0, -1, 0); E.normalize().multiplyScalar(Math.sqrt(Math.max(0, a * a - m * m))).addScaledVector(T, m);
        setQ(up, q1.setFromUnitVectors(fore.W.clone().sub(up.W).normalize(), E.clone().normalize()).multiply(up.Q)); fk(fore); fk(hand); setQ(fore, q1.setFromUnitVectors(hand.W.clone().sub(fore.W).normalize(), T.multiplyScalar(l).sub(E).normalize()).multiply(fore.Q)); fk(hand); setQ(hand, q1.copy(keep)); for (const q of fingers) fk(q);
      }
    }
    // あし：足首の位置から、ひざの曲がりを計算する
    const hp = b('hips'); ['R', 'L'].forEach((s, k) => {
      const j = 3 + this.turns.length * 4 + k * 13, L = this.leg[s], air = c[j + 12], th = b('thi.' + s), si = b('shin.' + s), ft = b('foot.' + s); fk(th); const g = step(j).add(L.foot), ga = g.clone().sub(hp.o).applyQuaternion(hp.Q).add(hp.W), d = g.lerp(ga, air).sub(th.W), D = Math.min(d.length(), (L.a + L.b) * 0.9995); d.normalize();
      const hq = Qt().slerp(hp.Q, clamp(air, 0, 1)), pole = v(j + 9).applyQuaternion(hq).normalize(), pp = pole.addScaledVector(d, -pole.dot(d)).normalize(), m = (L.a * L.a - L.b * L.b + D * D) / (2 * D), hh = Math.sqrt(Math.max(0, L.a * L.a - m * m)), K = th.W.clone().addScaledVector(d, m).addScaledVector(pp, hh), up = K.clone().sub(th.W).normalize(), lo = th.W.clone().addScaledVector(d, D).sub(K).normalize();
      setQ(th, aim(q1, L.up, Z, up, pp)); setQ(si, aim(q1, L.lo, Z, lo, pp)); aim(q1, Z, Y, v(j + 3).applyQuaternion(hq), v(j + 6).applyQuaternion(hq)); setQ(ft, q1);
    });
    for (const q of this.kids) fk(q); this.sway(dt, rq, rp); for (const q of this.late) fk(q);
    if (ck) for (const q of this.B) { fk(q); const { x: X, y: Y0, z: Z0 } = q.u, k = q.a - q.c, x = q.x; q.M.compose(q.W, q.Q, t1.set(1, 1, 1)).multiply(m4.set(q.c + k * X * X, k * X * Y0, k * X * Z0, 0, k * X * Y0, q.c + k * Y0 * Y0, k * Y0 * Z0, 0, k * X * Z0, k * Y0 * Z0, q.c + k * Z0 * Z0, 0, 0, 0, 0, 1)); q.I.copy(q.M).invert(); x.matrixAutoUpdate = false; q.par < 0 ? x.matrix.copy(q.M) : x.matrix.multiplyMatrices(this.B[q.par].I, q.M); x.matrixWorldNeedsUpdate = true; } // 伸び縮みは、つながる骨に伝えない（だから行列をじかに書く）
    else { for (const q of this.B) { q.x.matrixAutoUpdate = true; q.x.quaternion.copy(q.lq); } hp.x.position.copy(hp.off).add(hip); }
  }
  // ゆれる骨：先っぽは体の動きにほとんどついていき、少しだけ遅れて、ゆっくり元の場所へ戻る。o=元の場所からのずれ。骨がつながっていても、ゆれが先へ行くほど大きくならない
  sway(dt, rq, rp) {
    const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n, A = V(0, 0, 0), goal = V(0, 0, 0), G = V(0, 0, 0), D = V(0, 0, 0), dir = V(0, 0, 0), Pq = Qt(), pin = Qt(), wall = (this.e.walls || []).map(([a, c, r]) => [this.b(a).W.clone().applyQuaternion(rq).add(rp), this.b(c).W.clone().applyQuaternion(rq).add(rp), r * this.b(a).c]);
    // スカートのひろがり：くるっと回ると外へ、とんで落ちるときは下からの風でふわっと。ゆっくりしたばねで追いかける
    const F = (this.flare ||= { x: 0, v: 0, q: rq.clone(), p: rp.clone() }), dq = q2.copy(F.q).invert().premultiply(rq).clone(), a = 2 * Math.atan2(dq.y, dq.w), spin = dt > 1e-4 ? Math.abs(a - Math.round(a / 6.2832) * 6.2832) / dt : 0, fall = dt > 1e-4 ? (F.p.y - rp.y) / dt : 0, want = 0.34 * smooth(1, 8, spin) + 0.2 * clamp(fall / 2.8, -0.3, 1);
    for (let i = 0; i < n; i++) { F.v += ((want - F.x) * 60 - F.v * 8) * h; F.x += F.v * h; }
    for (const s of this.sp) {
      if (s.skirt && s.on) { s.G.sub(F.p).applyQuaternion(dq).add(F.p); s.o.applyQuaternion(dq); s.v.applyQuaternion(dq); } // 回る分は一緒に回して、ねじれないように
      const q = s.q, p = this.B[q.par]; q.W.copy(q.o).applyQuaternion(p.Q).add(p.W); Pq.copy(rq).multiply(p.Q); A.copy(q.W).applyQuaternion(rq).add(rp); goal.copy(s.ax).applyQuaternion(q.lq).applyQuaternion(Pq); dir.copy(s.ax).applyQuaternion(rq); goal.lerp(dir, s.g).normalize(); if (s.skirt) goal.addScaledVector(dir.copy(s.out).applyQuaternion(rq), F.x * s.part).normalize(); G.copy(goal).multiplyScalar(s.len).add(A);
      if (!s.on) { s.on = true; s.G.copy(G); s.o.set(0, 0, 0); s.v.set(0, 0, 0); }
      D.subVectors(s.G, G).multiplyScalar(Math.min(1, s.lag * s.len) / n); s.G.copy(G); for (let i = 0; i < n; i++) { s.o.add(D); s.v.addScaledVector(s.o, -s.w * s.w * h).multiplyScalar(Math.exp(-2 * s.z * s.w * h)); s.o.addScaledVector(s.v, h); } s.o.clampLength(0, s.len * 1.5);
      // ふれる角度は、端に近づくほどやわらかく止める
      dir.copy(goal).multiplyScalar(s.len).add(s.o).normalize(); const turn = (a) => dir.copy(goal).applyAxisAngle(t2, a), th = goal.angleTo(dir); if (th > 1e-4) { t2.crossVectors(goal, dir).normalize(); turn(s.max * Math.tanh(th / s.max)); }
      // スカート：足にめりこんだ分だけ外へ。はね返さない
      if (s.skirt) { let hit = false; const P = D.copy(dir).multiplyScalar(s.len).add(A); for (const [a, c, r] of wall) { const ac = t1.subVectors(c, a), k = clamp(t2.subVectors(P, a).dot(ac) / ac.lengthSq(), 0, 1), w = t2.subVectors(P, ac.multiplyScalar(k).add(a)), l = w.length(); if (l < r && l > 1e-4) { hit = true; w.divideScalar(l); P.addScaledVector(w, r - l); s.v.addScaledVector(w, -Math.min(0, s.v.dot(w))); } } if (hit) { dir.subVectors(P, A).normalize(); if (goal.angleTo(dir) > s.max) { t2.crossVectors(goal, dir).normalize(); turn(s.max); } s.o.copy(dir).sub(goal).multiplyScalar(s.len); } }
      pin.copy(Pq).invert(); dir.applyQuaternion(pin); goal.copy(s.ax).applyQuaternion(q.lq); q.lq.premultiply(q1.setFromUnitVectors(goal, dir)); q.Q.multiplyQuaternions(p.Q, q.lq);
    }
    F.q.copy(rq); F.p.copy(rp);
  }
}

/* ---------- にゃむるたん ---------- */
const NYAMU = {
  tap: { head: 'nyamu_head', bell: 'bell', paw: 'paw', tail: 'tail' },
  idle: (d, t, sx) => {
    const tw = Math.max(0, Math.sin(t * 0.7) - 0.96) * 6, z = (n, a) => { const q = d.ix[n] === undefined ? null : d.b(n); if (q) q.lq.multiply(q2.setFromAxisAngle(Z, a)); }; for (const s of [-1, 1]) z(s < 0 ? 'Ear_R' : 'Ear_L', -s * sx * 0.5 + Math.sin(t * 30) * tw * 0.4); z('Bell', Math.sin(t * 2.1) * 0.05 + sx * 0.8);
    for (let i = 0; i < 8; i++) { const q = d.ix['Tail' + (i + 1)] === undefined ? null : d.b('Tail' + (i + 1)); if (q) q.lq.multiply(q2.setFromEuler(eul.set(0, Math.sin(t * 1.1 - i * 0.4) * 0.045, Math.sin(t * 1.8 - i * 0.55) * 0.05))); }
  },
};
export const makeNyamu = (D) => new Figure('nyamu', D, NYAMU);

/* ---------- らきもたん ---------- */
// 床につけた足：足首をずらす量 x・z、つま先の向き、ひざの向き（度。＋は画面の右）
const plant = (x, z, toe, knee) => [x, 0, z, Math.sin(toe / DEG), 0, Math.cos(toe / DEG), 0, 1, 0, Math.sin(knee / DEG), 0, Math.cos(knee / DEG), 0];
const RAKI = {
  // 立ちポーズ：もとは片足を後ろに上げた形で、ひざが外へ折れて見えた。公式の絵と同じに、両足をつけて、本人の右足に体重をのせる
  poses: { stand: { hip: [-0.07, -0.004, 0], fR: plant(0.03, 0, -8, -3), fL: plant(0.08, 0.09, 30, 14), q: { hips: [-0.0002, -0.061, -0.0392, 0.9974], spine: [0.0, 0.0, 0.0393, 0.9993], chest: [-0.0174, 0.0003, 0.0371, 0.9992] } } },
  mouth: 'laugh', wave: (t) => Math.sin(t * 5.2) * (0.5 + 0.5 * Math.sin(t * 0.6)) * 0.2,
  tap: { head: 'raki_head', ahoge: 'raki_head', belt: 'belt' },
  idle: (d, t, sx) => { const z = (n, a) => { const q = d.ix[n] === undefined ? null : d.b(n); if (q) q.lq.multiply(q2.setFromAxisAngle(Z, a)); }; z('Ahoge1', Math.sin(t * 2.3) * 0.05 + sx * 0.8); for (const [i, n] of [[0, 'HeadRibbon1_2'], [1, 'HeadRibbon2_2'], [2, 'HeadRibbon1_3'], [3, 'HeadRibbon2_3']]) z(n, Math.sin(t * 1.7 + i * 1.3) * 0.09 - sx * 0.3); },
};
export const makeRaki = (D) => new Figure('raki', D, RAKI);
