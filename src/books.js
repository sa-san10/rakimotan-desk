// 本を手に取って、ひらいて、めくって読む。紙のしなりと、とじ目のふくらみは毎コマ計算する。中身は src/pages_*.js
import * as THREE from 'three';
import { V, mesh, group, rbox, matte, pic } from './geo.js';
import { Pen, PW, PH } from './pen.js';
import { BOOKS } from './library.js';
import { SID } from './spines.js';

const W = 1.5, H = 2.25, NX = 26, NY = 8, PI = Math.PI, TH = 0.014, LUM = 0.78;
const c01 = (x) => Math.min(1, Math.max(0, x)), SS = (x) => { x = c01(x); return x * x * (3 - 2 * x); }, OUT = (x) => 1 - (1 - c01(x)) ** 3;
const ARC = Array.from({ length: NX + 1 }, (_, i) => (i / NX) ** 1.4); // とじ目の近くを細かく
/* ---------- 紙の曲がり ---------- */
const si = (a) => a - a ** 3 / 18 + a ** 5 / 600;
const rest = (h, f = 0) => { // とじ目から外へ向かう面。h = 外はしの高さ、f = 1 で平ら（とじた本）。角度は区間ごと
  const a = new Float32Array(NX), k = Math.min(1, h / 0.05) * (1 - f), bulge = 0.042 * k, rise = (1 - f) * h + bulge; if (rise < 0.002) return { z: h, a };
  const b = Math.min(0.13, Math.max(0.03, rise / (W * 1.1))), q = rise / (W * b); let A = q; for (let i = 0; i < 4; i++) A -= ((si(A) - q) * A) / Math.sin(A);
  for (let i = 0; i < NX; i++) a[i] = A * Math.exp(-(ARC[i] + ARC[i + 1]) / 2 / b) - bulge / W; return { z: f * h, a };
};
const trace = ({ z, a }, X, Z) => { X[0] = 0; Z[0] = z; for (let i = 0; i < NX; i++) { const d = (ARC[i + 1] - ARC[i]) * W; X[i + 1] = X[i] + Math.cos(a[i]) * d; Z[i + 1] = Z[i] + Math.sin(a[i]) * d; } };
const lum = (nx, nz) => 0.42 + 0.58 * Math.max(0, Math.min(1.06, (-0.3 * nx + 0.9 * nz) / 0.9)); // 左上からの光
const N1 = NX + 1, NV = N1 * (NY + 1), BIG = new THREE.Sphere(V(0, 0, 0), 4);
function grid(flipU, wind, share) {
  const g = new THREE.BufferGeometry(), uv = new Float32Array(NV * 2), ix = [];
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const k = j * N1 + i; uv[k * 2] = flipU ? 1 - ARC[i] : ARC[i]; uv[k * 2 + 1] = j / NY; if (i < NX && j < NY) { const a = k, b = k + 1, c = k + N1, d = c + 1; wind > 0 ? ix.push(a, b, d, a, d, c) : ix.push(a, d, b, a, c, d); } }
  g.setAttribute('position', share || new THREE.BufferAttribute(new Float32Array(NV * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(NV * 3).fill(1), 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix); g.boundingSphere = BIG; return g;
}
// 紙のたばの横：下・上・外がわ
function edges() { const g = new THREE.BufferGeometry(), n = N1 * 4 + 4, ix = []; for (const o of [0, N1 * 2]) for (let i = 0; i < NX; i++) { const a = o + i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const e = N1 * 4; ix.push(e, e + 1, e + 2, e + 1, e + 3, e + 2); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setIndex(ix); g.boundingSphere = BIG; return g; }

export class Reader {
  constructor(S, hooks) { // hooks：sfx・say・feel・chime・toast・launch・link・… と spine（背の絵の材質と場所）
    this.S = S; this.h = hooks; this.on = false; this.phase = 'off'; this.fly = this.op = 0; this.tw = []; this.IMG = {}; this.ST = {}; this.slots = new Map(); this.time = 0; this.side = 'R'; this.single = false; this.q = matchMedia('(pointer: coarse)').matches ? 1 : 4 / 3;
    this.root = group(); this.inner = group(); this.root.add(this.inner); this.root.visible = false; S.add(this.root); this.X = new Float32Array(N1); this.Z = new Float32Array(N1);
    const page = () => new THREE.MeshBasicMaterial({ vertexColors: true, map: this.blank() }), flat = () => new THREE.MeshBasicMaterial({ map: this.blank(), color: new THREE.Color(LUM, LUM, LUM) }), M = (g, m) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o; };
    this.gL = group(); this.inner.add(this.gL);
    this.pR = M(grid(false, 1), page()); this.pL = M(grid(true, -1), page()); this.lF = M(grid(false, 1), page()); this.lB = M(grid(true, -1, this.lF.geometry.attributes.position), page()); this.inner.add(this.pR, this.lF, this.lB); this.gL.add(this.pL);
    const c = document.createElement('canvas'); c.width = 8; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#fbf3e4'; x.fillRect(0, 0, 8, 128); for (let y = 0; y < 128; y += 3) { x.fillStyle = `rgba(120,96,86,${0.16 + ((y * 7) % 5) * 0.045})`; x.fillRect(0, y, 8, 1.2); } const et = new THREE.CanvasTexture(c); et.wrapS = et.wrapT = THREE.RepeatWrapping; et.colorSpace = THREE.SRGBColorSpace; const em = new THREE.MeshBasicMaterial({ map: et, color: new THREE.Color(0.6, 0.58, 0.58), side: THREE.DoubleSide });
    this.eR = M(edges(), em); this.eL = M(edges(), em); this.inner.add(this.eR); this.gL.add(this.eL);
    this.bm = matte('#ffffff', { roughness: 0.42, emissive: '#ffffff', emissiveIntensity: 0.3 }); const art = () => matte('#ffffff', { map: this.blank(), emissiveMap: this.blank(), emissive: '#ffffff', emissiveIntensity: 0.62, roughness: 0.36, envMapIntensity: 0.8 });
    const board = () => new THREE.Mesh(rbox(W + 0.03, H + 0.07, TH * 2, 0.03, 0.006), this.bm), plane = new THREE.PlaneGeometry(1, 1);
    this.bF = board(); this.bB = board(); this.bS = new THREE.Mesh(new THREE.BoxGeometry(1, H + 0.07, TH * 1.7), this.bm); this.cF = M(plane, art()); this.cB = M(plane, art()); this.cS = M(plane, art()); this.iL = M(plane, flat()); this.iR = M(plane, flat());
    for (const b of [this.bF, this.bB]) { b.position.x = (W + 0.03) / 2; b.castShadow = true; } this.gB = group(); this.gS = group(); this.gL.add(this.bF, this.cF, this.iL); this.gB.add(this.bB, this.cB, this.iR); this.gS.add(this.bS, this.cS); this.inner.add(this.gB, this.gS);
    this.cF.position.set((W + 0.03) / 2, 0, TH + 0.002); this.cF.scale.set(W + 0.03, H + 0.07, 1); this.iL.position.set((W + 0.03) / 2, 0, -TH - 0.002); this.iL.rotation.y = PI; this.iL.scale.set(W - 0.01, H + 0.03, 1);
    this.iR.position.set((W + 0.03) / 2, 0, TH + 0.002); this.iR.scale.set(W - 0.01, H + 0.03, 1); this.cB.position.set((W + 0.03) / 2, 0, -TH - 0.002); this.cB.rotation.y = PI; this.cB.scale.set(W + 0.03, H + 0.07, 1); this.cS.position.z = TH + 0.002;
    this.rings = group(); const rg = matte('#ffe0ee', { roughness: 0.25, metalness: 0.5, emissive: '#ff9cc4', emissiveIntensity: 0.35 }); for (let i = 0; i < 11; i++) this.rings.add(mesh(new THREE.TorusGeometry(0.075, 0.011, 7, 24), rg, { p: [0, (i - 5) * 0.196, 0], r: [PI / 2, 0, 0] })); this.inner.add(this.rings);
    this.home = { p: V(-1.83, 2.02, 5.3), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.2, 0, 0)) }; this.A = { p: V(0, 0, 0), q: new THREE.Quaternion(), s: V(1, 1, 1) };
  }
  blank() { if (!this._b) { const c = document.createElement('canvas'); c.width = c.height = 4; const x = c.getContext('2d'); x.fillStyle = '#f4ecdc'; x.fillRect(0, 0, 4, 4); this._b = new THREE.CanvasTexture(c); this._b.colorSpace = THREE.SRGBColorSpace; } return this._b; }
  /* ---------- 中身 ---------- */
  get N() { return (this.book.pages.length + 2) / 2; } // 見開きの数（見返し＋1 … 最後＋見返し）
  load(id) { const b = BOOKS[id]; for (const k of b.imgs) this.IMG[k] ||= pic('book/' + k).then((i) => { this.IMG[k].img = i; if (this.on) this.dirty(); return i; }).catch(() => null); return this.IMG[b.imgs[0]]; }
  env() { const me = this, h = this.h; return { imgs: new Proxy({}, { get: (_, k) => me.IMG[k]?.img }), st: (this.ST[this.id] ||= {}), h, sfx: h.sfx, chime: h.chime, talk: h.say, now: me.time, go: (k) => me.jump(k), link: (id) => me.swap(id), redraw: () => me.dirty(), read: h.read }; }
  tex(w, h) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { cv, t }; }
  slot(f) { let s = this.slots.get(f); if (!s) { const n = this.book.pages.length, far = [...this.slots.entries()].filter(([k, q]) => k > 0 && k <= n && this.time - q.used > 0.4).sort((a, b) => a[1].used - b[1].used)[0]; if (this.slots.size >= 9 && far) { s = far[1]; this.slots.delete(far[0]); s.base = null; } else { s = this.tex(PW * this.q, PH * this.q); s.pen = new Pen(s.cv.getContext('2d'), this.q, {}); } s.need = true; s.since = this.time; this.slots.set(f, s); } s.used = this.time; if (s.need) this.draw(f, s); return s; }
  face(f) { const n = this.book.pages.length; return f <= 0 ? this.book.end : f > n ? this.book.end2 || this.book.end : this.book.pages[f - 1]; }
  draw(f, s, live) {
    const g = this.face(f), p = s.pen, c = p.c; Object.assign(p, this.env()); p.left = f % 2 === 0; p.f = f; p.T = this.time - s.since; s.need = false; s.last = this.time; s.fps = g.fps || 0;
    if (typeof g === 'function') { p.begin(); g(p); p.paper(); }
    else { if (!s.base || !live) { p.begin(); g.base?.(p); p.paper(); s.base ||= document.createElement('canvas'); s.base.width = s.cv.width; s.base.height = s.cv.height; s.base.getContext('2d').drawImage(s.cv, 0, 0); s.bh = p.hots; } p.begin(); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(s.base, 0, 0); c.restore(); g.live?.(p); p.hots = [...s.bh, ...p.hots]; }
    s.t.needsUpdate = true;
  }
  dirty() { for (const s of this.slots.values()) s.need = true; }
  put(m, f) { const t = this.slot(f).t; if (m.material.map !== t) m.material.map = t; m.face = f; }
  cover() { // 表紙・背・うら表紙
    const b = this.book, q = this.q, put = (m, k, w, h, d) => { const s = (this['c_' + k] ||= this.tex(w * q, h * q)), p = new Pen(s.cv.getContext('2d'), q, this.env()); p.begin(); d(p); s.t.needsUpdate = true; m.material.map = m.material.emissiveMap = s.t; };
    put(this.cF, 'f', PW, PH, b.cover); put(this.cB, 'b', PW, PH, b.back || ((p) => { p.bg(b.col); p.box(60, 60, PW - 120, PH - 120, null, { line: b.ink, lw: 5, r: 18 }); p.t(b.pub || 'ヌルポ出版', PW / 2, 980, 34, b.ink, { al: 'center', f: 'M' }); p.t(b.price || '定価 1,999えん', PW / 2, 1030, 24, b.ink, { al: 'center' }); }));
    this.bm.color.set(b.edge || b.col); this.bm.emissive.set(b.edge || b.col); const sp = this.h.spine(this.id); if (sp) { this.cS.visible = true; this.cS.material.map = this.cS.material.emissiveMap = sp.tex; const a = plane4(sp.uv); this.cS.geometry.dispose(); this.cS.geometry = a; } else this.cS.visible = false;
  }
  /* ---------- 動きの順番 ---------- */
  tween(k, to, dur, next, ease = SS) { this.tw = this.tw.filter((q) => q.k !== k); this.tw.push({ k, a: this[k] || 0, b: to, dur, t: 0, next, ease }); }
  setBook(id) { this.id = id; this.book = BOOKS[id]; this.slots.forEach((s) => { s.t.dispose(); }); this.slots.clear(); this.T = this.book.thick ?? 0.15; this.k = 0; this.turn = null; this.side = 'R'; this.rings.visible = !!this.book.rings; }
  async open(id, src, k = 0) { // src：{ p, q, s, open, hide }
    if (this.on) return; this.on = true; this.phase = 'load'; this.src = src; this.setBook(id); this.k = this.k0 = src.open ? k : 0; const my = (this.seq = (this.seq || 0) + 1); await Promise.race([this.load(id), new Promise((r) => setTimeout(r, 6000))]); if (my !== this.seq) return;
    this.cover(); this.A.p.copy(src.p); this.A.q.copy(src.q); this.A.s.copy(src.s); this.fly = 0; this.op = src.open ? 1 : 0; this.root.visible = true; for (const o of src.hide) o.visible = false; this.phase = 'in'; this.time = 0; this.h.sfx.lift(); this.h.opened?.(id);
    this.tween('fly', 1, 0.9, () => { if (src.open) return this.ready(); this.hold = 0; this.tween('hold', 1, 0.7, () => { this.h.sfx.page(); this.tween('op', 1, 1.0, () => this.ready()); }); });
  }
  ready() { this.phase = 'read'; this.arrive(); this.h.ready?.(this); }
  close() {
    if (this.phase !== 'read') return; if (this.turn) this.finish(); this.phase = 'out'; this.h.closing?.(this); const back = () => { this.h.sfx.lift(); this.h.leaving?.(this); this.tween('fly', 0, 0.75, () => this.done()); }; this.side = 'R';
    if (this.src.open) { this.k = this.k0; return back(); } this.h.sfx.page(); this.tween('op', 0, 0.6, () => { this.h.sfx.shut(); back(); });
  }
  done() { for (const o of this.src.hide) o.visible = true; this.root.visible = false; this.on = false; this.phase = 'off'; this.h.closed?.(this.id); }
  // 本の中のリンク：いったんとじて、べつの本になってひらく
  swap(id) { if (this.phase !== 'read' || !BOOKS[id]) return; if (this.turn) this.finish(); this.load(id); this.phase = 'swap'; this.side = 'R'; this.h.sfx.star(); this.tween('op', 0, 0.45, async () => { this.src.open = false; await this.load(id); this.spin = 0; this.setBook(id); this.cover(); this.h.opened?.(id); this.tween('spin', 1, 0.7, () => { this.spin = 0; this.h.sfx.page(); this.tween('op', 1, 0.8, () => this.ready()); }); }); }
  /* ---------- めくる ---------- */
  begin(d) { const i = d > 0 ? this.k : this.k - 1; this.turn = { i, t: d > 0 ? 0 : 1, a: d > 0 ? 0 : 1, to: d > 0 ? 1 : 0, u: 0, dur: 0.85 }; this.h.sfx.page(); }
  finish() { const q = this.turn; this.turn = null; const k = q.to ? q.i + 1 : q.i; if (k !== this.k) { this.k = k; this.arrive(); } }
  arrive() { for (const f of [this.k * 2, this.k * 2 + 1]) { const g = this.face(f), s = this.slots.get(f); if (s) { s.since = this.time; if (g.fps) s.need = true; } } this.h.page?.(this); const call = (f) => { const g = this.face(f); if (g.on && f >= 1 && f <= this.book.pages.length) { const s = this.slot(f); g.on(s.pen); } }; if (this.single) call(this.k * 2 + (this.side === 'R' ? 1 : 0)); else { call(this.k * 2); call(this.k * 2 + 1); } this.pre = 0.25; }
  pan(side) { this.side = side; this.h.sfx.click(); this.arrive(); }
  next() { if (this.phase !== 'read') return; if (this.turn) { if (this.turn.drag) return; this.finish(); } if (this.single && this.side === 'L' && this.k < this.N - 1) return this.pan('R'); if (this.k >= this.N - 1) return this.close(); if (this.single) this.side = 'L'; this.begin(1); }
  prev() { if (this.phase !== 'read') return; if (this.turn) { if (this.turn.drag) return; this.finish(); } if (this.single && this.side === 'R' && this.k > 0) return this.pan('L'); if (this.k <= 0) return this.close(); if (this.single) this.side = 'R'; this.begin(-1); }
  jump(k) { if (this.phase !== 'read' || k === this.k || k < 0 || k >= this.N) return; if (this.turn) this.finish(); const d = k > this.k ? 1 : -1; this.begin(d); this.turn.skip = k; if (this.single) this.side = d > 0 ? 'L' : 'R'; }
  grab(side) { if (this.phase !== 'read') return false; if (this.turn) this.finish(); const d = side === 'R' ? 1 : -1; if (d > 0 ? this.k >= this.N - 1 : this.k <= 0) return false; this.begin(d); this.turn.drag = true; this.turn.want = this.turn.t; return true; }
  drag(t) { if (this.turn?.drag) this.turn.want = c01(t); }
  drop(v) { const q = this.turn; if (!q?.drag) return; q.drag = false; const f = q.a === 0; q.to = v > 0.25 ? 1 : v < -0.25 ? 0 : (f ? q.t > 0.3 : q.t > 0.7) ? 1 : 0; q.a = q.t; q.u = 0; q.dur = 0.2 + 0.5 * Math.abs(q.to - q.t); q.soft = true; if (this.single) this.side = q.to === (f ? 1 : 0) ? (f ? 'L' : 'R') : f ? 'R' : 'L'; }
  /* ---------- さわる ---------- */
  hit(ray) { const L = [this.lF, this.lB, this.pR, this.pL, this.iL, this.iR, this.bF, this.bB].filter((m) => m.visible), r = ray.intersectObjects(L, false)[0]; if (!r) return null; const m = r.object; return { m, face: m.face, side: m === this.pR || m === this.iR || m === this.lF ? 'R' : 'L', x: r.uv.x * PW, y: (1 - r.uv.y) * PH, page: m !== this.bF && m !== this.bB }; }
  hot(h) { const s = h?.page && this.slots.get(h.face); if (!s) return null; for (let i = s.pen.hots.length - 1; i >= 0; i--) { const [x, y, w, H_, fn] = s.pen.hots[i]; if (h.x >= x - 6 && h.x <= x + w + 6 && h.y >= y - 6 && h.y <= y + H_ + 6) return () => { fn(h.x, h.y, s.pen); this.dirty(); }; } return null; }
  /* ---------- 毎コマ ---------- */
  update(dt) {
    if (!this.on || this.phase === 'load') return; this.time += dt;
    for (const q of [...this.tw]) { q.t = Math.min(1, q.t + dt / q.dur); this[q.k] = q.a + (q.b - q.a) * q.ease(q.t); if (q.t >= 1) { this.tw.splice(this.tw.indexOf(q), 1); q.next?.(); } } if (!this.on) return;
    const T = this.T, N = this.N, hl = (k) => (T * k) / Math.max(1, N - 1), op = this.op, th = op * PI, T2 = T + TH * 2, sn = Math.sin(th / 2), cs = Math.cos(th / 2), f = 1 - SS((op - 0.25) / 0.75), k = this.k, U = this.turn;
    if (U) { if (U.drag) U.t += (U.want - U.t) * (1 - Math.exp(-dt * 16)); else { U.u += dt / U.dur; const e = U.soft ? OUT(U.u) : SS(U.u); U.t = U.a + (U.to - U.a) * e; if (U.u >= 1) { const s = U.skip; if (s != null && s !== (U.to ? U.i + 1 : U.i)) { const d = U.to ? 1 : -1; this.turn = null; this.k += d; this.begin(d); this.turn.skip = s; this.turn.dur = 0.4; } else this.finish(); } } }
    const u = this.turn, kL = u ? u.i : this.k, kR = u ? u.i + 1 : this.k, hL = hl(kL), hR = T - hl(kR), n = this.book.pages.length;
    // 板と背
    this.gB.position.x = (T2 / 2) * sn; this.gL.position.set(-(T2 / 2) * sn, 0, T2 * cs); this.gL.rotation.y = -th; this.gS.position.set(0, 0, (T2 / 2) * cs); this.gS.rotation.y = -(PI / 2 + th / 2); this.bS.scale.x = T2; this.cS.scale.set(T2, H + 0.07, 1); const x0 = -(T2 / 2) * sn; this.rings.position.z = TH + 0.02 + (T / 2) * (1 - op);
    // 左右の面
    const showL = hL > 1e-4, showR = hR > 1e-4 && kR * 2 + 1 <= n; this.pL.visible = this.eL.visible = showL; this.pR.visible = this.eR.visible = showR; let sx = 0, sR = 0, sL = 0; if (u) { sx = this.leaf(u, hl(u.i), hl(u.i + 1), T); sR = 0.34 * (1 - u.t) + 0.04; sL = 0.34 * u.t + 0.04; }
    const X = this.X, Z = this.Z, half = (m, e, h, s, dir, off, seen) => { const r = rest(h, f); trace(r, X, Z); const P = m.geometry.attributes.position.array, C = m.geometry.attributes.color.array; for (let i = 0; i <= NX; i++) { const a = i === 0 ? r.a[0] : i === NX ? r.a[NX - 1] : (r.a[i - 1] + r.a[i]) / 2, nx = -Math.sin(a) * dir, nz = Math.cos(a), ao = 1 - 0.4 * Math.exp(-ARC[i] / 0.045) * (1 - f), wx = X[i] * dir; let q = lum(nx, nz) * ao; if (seen) { const d = dir > 0 ? sx : -sx; if (d > -0.2) q *= 1 - seen * (1 - SS((wx * dir - d + 0.12) / 0.42)); } q *= LUM; for (let j = 0; j <= NY; j++) { const v = (j * N1 + i) * 3; P[v] = off + X[i]; P[v + 1] = (j / NY - 0.5) * H; P[v + 2] = s * (TH + Z[i]); C[v] = q; C[v + 1] = q * (0.985 + 0.015 * nz); C[v + 2] = q * (0.96 + 0.04 * nz); } } m.geometry.attributes.position.needsUpdate = m.geometry.attributes.color.needsUpdate = true;
      const E = e.geometry.attributes.position.array, Q = e.geometry.attributes.uv.array, set = (v, x, y, z) => { E[v * 3] = off + x; E[v * 3 + 1] = y; E[v * 3 + 2] = s * (TH + z); Q[v * 2] = (x + y) * 2; Q[v * 2 + 1] = z * 9; }; let v = 0; for (const y of [-H / 2, H / 2]) for (let i = 0; i <= NX; i++) { set(v++, X[i], y, Z[i]); set(v++, X[i], y, 0); } set(v++, X[NX], -H / 2, Z[NX]); set(v++, X[NX], -H / 2, 0); set(v++, X[NX], H / 2, Z[NX]); set(v++, X[NX], H / 2, 0); e.geometry.attributes.position.needsUpdate = e.geometry.attributes.uv.needsUpdate = true; };
    if (showR) half(this.pR, this.eR, hR, 1, 1, 0, sR); if (showL) half(this.pL, this.eL, hL, -1, -1, x0, sL); this.lF.visible = this.lB.visible = !!u;
    // 絵
    if (op > 0.02) { this.put(this.iL, 0); this.put(this.iR, n + 1); if (showL) this.put(this.pL, kL * 2); if (showR) this.put(this.pR, kR * 2 + 1); if (u) { this.put(this.lF, u.i * 2 + 1); this.put(this.lB, u.i * 2 + 2); } for (const [f_, s] of this.slots) if (s.fps && this.time - s.used < 0.05 && !(u && !u.drag && u.t > 0.02 && u.t < 0.98) && this.time - s.last > 1 / s.fps) this.draw(f_, s, true); }
    if (this.pre > 0 && !u && (this.pre -= dt) <= 0 && this.phase === 'read') { const a = this.k * 2; for (const q of [a + 2, a + 3, a - 1, a - 2]) if (q >= 0 && q <= n + 1 && !this.slots.has(q)) { this.slot(q); this.pre = 0.06; break; } } // つぎのページを先に描いておく
    // 場所
    const fl = SS(this.fly), H_ = this.home, bob = this.phase === 'read' || this.phase === 'in' ? Math.sin(this.time * 1.1) * 0.012 : 0; this.root.position.lerpVectors(this.A.p, H_.p, fl); this.root.position.y += Math.sin(PI * fl) * 0.55 + bob * fl; this.root.position.z += Math.sin(PI * fl) * 0.35; this.root.quaternion.slerpQuaternions(this.A.q, H_.q, fl); this.root.scale.lerpVectors(this.A.s, H_.s || ONE, fl); this.inner.position.x = -(W / 2) * (1 - SS(op)) * fl; this.inner.position.z = this.spin ? Math.sin(PI * this.spin) * 0.5 : 0; this.inner.rotation.y = 0; if (this.spin) { this.inner.rotation.y = this.spin * PI * 2; }
  }
  // めくっている 1 枚。外はしが先に動いて、とじ目が後からついてくる。返すのは外はしの x
  leaf(u, h0, h1, T) {
    const a = rest(T - h0), b = rest(h1), P = this.lF.geometry.attributes.position, C = this.lF.geometry.attributes.color, D = this.lB.geometry.attributes.color, L = 0.72, tw = 0.2 * Math.sin(PI * u.t); let mid = 0;
    for (let j = 0; j <= NY; j++) { const t = c01(u.t + (0.5 - j / NY) * tw * 0.5); let x = 0, z = TH + 0.003 + a.z + (b.z - a.z) * t; for (let i = 0; i <= NX; i++) { const s = i < NX ? (ARC[i] + ARC[i + 1]) / 2 : 1, e = SS(t * (1 + L) - L * (1 - s)), ii = Math.min(i, NX - 1), g = a.a[ii] + (PI - b.a[ii] - a.a[ii]) * e, v = j * N1 + i, nx = -Math.sin(g), nz = Math.cos(g), ao = 1 - 0.4 * Math.exp(-ARC[i] / 0.045), q0 = lum(nx, nz) * ao * LUM, q1 = lum(-nx, -nz) * ao * LUM; P.setXYZ(v, x, (j / NY - 0.5) * H, z); C.setXYZ(v, q0, q0 * 0.99, q0 * 0.97); D.setXYZ(v, q1, q1 * 0.99, q1 * 0.97); if (i < NX) { const d = (ARC[i + 1] - ARC[i]) * W; x += Math.cos(g) * d; z += Math.sin(g) * d; } } if (j === NY >> 1) mid = x; }
    P.needsUpdate = C.needsUpdate = D.needsUpdate = true; return mid;
  }
}
const ONE = V(1, 1, 1);
const plane4 = ([u, v, w, h]) => { const g = new THREE.PlaneGeometry(1, 1), a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, u + a.getX(i) * w, v + a.getY(i) * h); return g; };
export { SID, W as BW, H as BH, TH as BTH };
