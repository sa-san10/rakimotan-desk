// パソコンの中身「らきもOS 1999」。640×480 の canvas に描いて、3D のモニターに映す
import { sfx, chime } from './audio.js';

const W = 640, H = 480, F = (s, f = 'ZenMaru') => `${s}px ${f}, "Hiragino Maru Gothic ProN", "Yu Gothic", sans-serif`;
const C = { teal: '#3fcfc8', face: '#d3cfda', hi: '#ffffff', lo: '#7d7894', ink: '#2b2645', blue: '#3a4fd0', pink: '#ff8fb6' };
const inR = (x, y, r) => x >= r[0] && y >= r[1] && x < r[0] + r[2] && y < r[1] + r[3];
const PAL = ['#2b2645', '#ffffff', '#ff5f7e', '#ffa63a', '#ffe14d', '#62d86b', '#3fc3f0', '#5a6cf0', '#c07bf0', '#ffc0d6'];

export class OS {
  constructor(img, hooks) {
    this.img = img; this.hooks = hooks; this.c = document.createElement('canvas'); this.c.width = W; this.c.height = H; this.x = this.c.getContext('2d');
    this.state = 'off'; this.t = 0; this.app = null; this.sel = -1; this.menu = false; this.dirty = true; this.cur = null; this.best = 0;
    this.scan = document.createElement('canvas'); this.scan.width = W; this.scan.height = H; const s = this.scan.getContext('2d');
    s.fillStyle = 'rgba(10,20,60,.10)'; for (let y = 0; y < H; y += 4) s.fillRect(0, y, W, 2); const g = s.createRadialGradient(320, 240, 220, 320, 240, 430); g.addColorStop(0, 'rgba(0,10,40,0)'); g.addColorStop(1, 'rgba(0,10,40,.42)'); s.fillStyle = g; s.fillRect(0, 0, W, H);
    this.apps = [
      { name: 'オルゴール', make: () => new Music(this) }, { name: 'おえかき', make: () => new Paint(this) }, { name: '星あつめ', make: () => new Game(this) },
      { name: 'おてがみ', make: () => new Mail(this) }, { name: 'おしゃべり', make: () => new Chat(this) }, { name: 'ひみつ.EXE', make: () => new Secret(this) },
    ];
  }
  /* 部品 */
  text(s, x, y, size = 18, color = C.ink, align = 'left', font) { const c = this.x; c.font = F(size, font); c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  bevel(x, y, w, h, down, fill = C.face) { const c = this.x; c.fillStyle = fill; c.fillRect(x, y, w, h); c.fillStyle = down ? C.lo : C.hi; c.fillRect(x, y, w, 3); c.fillRect(x, y, 3, h); c.fillStyle = down ? C.hi : C.lo; c.fillRect(x, y + h - 3, w, 3); c.fillRect(x + w - 3, y, 3, h); }
  button(r, label, { on, size = 18, fill } = {}) { this.bevel(...r, on, fill); this.text(label, r[0] + r[2] / 2, r[1] + r[3] / 2 + (on ? 2 : 0), size, C.ink, 'center'); }
  window(x, y, w, h, title) {
    const c = this.x; c.fillStyle = 'rgba(20,20,70,.25)'; c.fillRect(x + 7, y + 7, w, h); this.bevel(x, y, w, h); const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#4458dc'); g.addColorStop(1, '#8f7bf0'); c.fillStyle = g; c.fillRect(x + 6, y + 6, w - 12, 34);
    this.text(title, x + 16, y + 24, 19, '#fff', 'left', 'Mochiy'); this.closeR = [x + w - 42, y + 9, 32, 28]; this.button(this.closeR, '×', { size: 24 });
  }
  wrap(s, x, y, w, size, lh, color) { const c = this.x; c.font = F(size); let line = ''; for (const ch of s) { if (ch === '\n' || c.measureText(line + ch).width > w) { this.text(line, x, y, size, color); y += lh; line = ch === '\n' ? '' : ch; } else line += ch; } this.text(line, x, y, size, color); return y + lh; }
  icon(i, x, y, s) { this.x.imageSmoothingEnabled = true; this.x.drawImage(this.img.icons, i * 128, 0, 128, 128, x, y, s, s); this.x.imageSmoothingEnabled = true; }

  /* 電源 */
  boot() { this.state = 'boot'; this.t = 0; this.app = null; this.menu = false; this.dirty = true; sfx.boot(); }
  off() { this.app?.close?.(); this.app = null; this.state = 'off'; this.dirty = true; sfx.off(); }
  toggle() { this.state === 'off' ? this.boot() : this.off(); return this.state !== 'off'; }
  launch(i) { this.app?.close?.(); this.app = this.apps[i].make(); this.app.id = i; this.menu = false; this.dirty = true; sfx.open(); this.hooks.app?.(i); }
  quit() { this.app?.close?.(); this.app = null; this.dirty = true; sfx.close(); }

  /* 操作（画面の座標） */
  down(x, y) {
    this.cur = [x, y]; this.dirty = true; if (this.state !== 'on') return;
    if (this.menu) { const i = Math.floor((y - 268) / 44); this.menu = false; if (x < 236 && x > 8 && i >= 0 && i < 4) { sfx.click(); [() => this.hooks.credits?.(), () => this.hooks.hello?.(), () => this.boot(), () => this.hooks.home?.()][i](); } return; }
    if (y > 440) { sfx.click(); if (x < 140) this.menu = true; return; }
    if (this.app) { if (this.closeR && inR(x, y, this.closeR)) return this.quit(); this.app.down?.(x, y); return; }
    const i = this.iconAt(x, y); if (i >= 0) this.launch(i);
  }
  move(x, y, pressed) { this.cur = [x, y]; if (this.state !== 'on') return; if (this.app) this.app.move?.(x, y, pressed); else { const i = this.iconAt(x, y); if (i !== this.sel) { this.sel = i; } } this.dirty = true; }
  up() { this.app?.up?.(); }
  iconAt(x, y) { for (let i = 0; i < 6; i++) if (inR(x, y, [this.ix(i) - 74, this.iy(i) - 52, 148, 150])) return i; return -1; }
  ix(i) { return 142 + (i % 3) * 178; } iy(i) { return 104 + Math.floor(i / 3) * 154; }

  update(dt) {
    this.t += dt; if (this.state === 'boot') { this.dirty = true; if (this.t > 2.6) { this.state = 'on'; this.t = 0; this.hooks.ready?.(); } }
    if (this.state === 'on') this.app?.update?.(dt);
    this.clock = (this.clock || 0) + dt; if (this.clock > 1) { this.clock = 0; this.dirty = true; }
    if (!this.dirty) return false; this.dirty = false; this.draw(); return true;
  }
  draw() {
    const c = this.x;
    if (this.state === 'off') { c.fillStyle = '#16323f'; c.fillRect(0, 0, W, H); const g = c.createLinearGradient(0, 0, 260, 480); g.addColorStop(0, 'rgba(160,230,240,.22)'); g.addColorStop(0.5, 'rgba(160,230,240,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); return; }
    if (this.state === 'boot') {
      const t = this.t; c.fillStyle = t < 0.25 ? '#dffcff' : '#1b1a3a'; c.fillRect(0, 0, W, H); if (t < 0.25) return;
      const lines = ['RAKIMO BIOS v19.99', 'きおく ......... 64 きゃらっと OK', 'アホ毛 ......... OK', 'バグ ........... 仕様です']; lines.forEach((l, i) => { if (t > 0.4 + i * 0.28) this.text(l, 40, 52 + i * 34, 20, '#8dffb0'); });
      if (t > 1.5) { this.text('らきもOS 1999', 320, 268, 58, '#ffffff', 'center', 'Mochiy'); const p = Math.min(1, (t - 1.5) / 1); this.bevel(150, 330, 340, 34, true, '#2b2a52'); for (let i = 0; i < Math.floor(p * 16); i++) { c.fillStyle = ['#ff8fb6', '#ffe14d', '#7fe3ee', '#b9a2ff'][i % 4]; c.fillRect(158 + i * 20.4, 338, 16, 18); } }
      c.drawImage(this.scan, 0, 0); return;
    }
    if (this.full) { this.full(c); c.drawImage(this.scan, 0, 0); return; } // デモのおわりの題名
    // 壁紙
    c.fillStyle = C.teal; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(0,70,90,.07)'; for (let j = 0; j < H; j += 8) c.fillRect(0, j, W, 3);
    for (let i = 0; i < 6; i++) { const x = this.ix(i), y = this.iy(i); if (this.sel === i && !this.app) { c.fillStyle = 'rgba(58,79,208,.35)'; c.fillRect(x - 74, y - 52, 148, 150); } this.icon(i, x - 52, y - 52, 104); if (!this.labels && this.sel !== i) continue; c.font = F(20); const n = this.apps[i].name, w = c.measureText(n).width; c.fillStyle = 'rgba(16,70,90,.55)'; c.fillRect(x - w / 2 - 7, y + 60, w + 14, 27); this.text(n, x, y + 74, 20, '#fff', 'center'); }
    if (!this.app && !this.labels) { this.bevel(392, 346, 208, 88); c.fillStyle = '#3a4fd0'; c.fillRect(396, 350, 200, 24); this.bevel(556, 353, 17, 17); this.bevel(576, 353, 17, 17); this.bevel(401, 353, 17, 17); c.fillStyle = '#8a86a8'; for (const y of [388, 408]) { c.fillRect(410, y, 12, 10); c.fillRect(430, y + 3, 52, 4); } }
    if (this.app) { c.fillStyle = 'rgba(10,50,70,.25)'; c.fillRect(0, 0, W, 440); this.app.draw(c); }
    // タスクバー
    this.bevel(0, 440, W, 40);
    if (!this.app && !this.labels) { c.fillStyle = '#2f7f78'; c.fillRect(16, 450, 22, 21); c.strokeStyle = '#4a5a74'; c.lineWidth = 2; c.strokeRect(16, 450, 22, 21); c.fillStyle = '#f4f2f8'; c.fillRect(50, 444, 3, 33); c.drawImage(this.scan, 0, 0); return; } // 机から見るときは、すっきり
    this.button([6, 445, 130, 31], '★ らきもOS', { on: this.menu, size: 17 }); if (this.app) { this.bevel(144, 445, 190, 31, true, '#e9e6ef'); this.text(this.apps[this.app.id].name, 156, 461, 16); }
    this.bevel(546, 445, 88, 31, true); const d = new Date(); this.text(`${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`, 590, 461, 18, C.ink, 'center');
    if (this.menu) { this.bevel(6, 262, 230, 182); ['このパソコンについて', 'ふたりを呼ぶ', 'さいきどう', 'つくえにもどる'].forEach((s, i) => { if (this.cur && inR(...this.cur, [8, 268 + i * 44, 226, 44])) { c.fillStyle = '#c3c9ff'; c.fillRect(12, 270 + i * 44, 218, 40); } this.text(s, 26, 290 + i * 44, 19); }); }
    if (this.cur && this.showCursor) { const [x, y] = this.cur; c.beginPath(); [[0, 0], [0, 24], [6, 19], [10, 28], [15, 26], [11, 17], [19, 17]].forEach(([a, b], i) => (i ? c.lineTo(x + a, y + b) : c.moveTo(x + a, y + b))); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2; c.strokeStyle = C.ink; c.stroke(); }
    c.drawImage(this.scan, 0, 0);
  }
}

/* ---------- オルゴール ---------- */
const NOTES = [1046.5, 880, 783.99, 659.25, 587.33, 523.25, 440], NAME = ['ド', 'ラ', 'ソ', 'ミ', 'レ', 'ド', 'ラ'];
class Music {
  constructor(o) { this.o = o; this.g = NOTES.map(() => Array(8).fill(false)); [5, 3, 2, 3, 1, 2, 3, 4].forEach((r, c) => (this.g[r][c] = true)); this.step = -1; this.t = 0; this.on = true; this.b = { play: [40, 384, 130, 42], rnd: [184, 384, 150, 42], clr: [348, 384, 110, 42] }; }
  cell(x, y) { const c = Math.floor((x - 84) / 64), r = Math.floor((y - 74) / 43); return c >= 0 && c < 8 && r >= 0 && r < 7 ? [r, c] : null; }
  down(x, y) {
    const q = this.cell(x, y); if (q) { const v = (this.g[q[0]][q[1]] = !this.g[q[0]][q[1]]); this.paint = v; if (v) chime(NOTES[q[0]], 0.2); return; }
    if (inR(x, y, this.b.play)) { this.on = !this.on; this.step = -1; sfx.click(); } if (inR(x, y, this.b.clr)) { this.g.forEach((r) => r.fill(false)); sfx.click(); }
    if (inR(x, y, this.b.rnd)) { this.g.forEach((r) => r.fill(false)); let p = 3; for (let c = 0; c < 8; c++) { p = Math.max(0, Math.min(6, p + ((Math.random() * 5) | 0) - 2)); if (Math.random() < 0.85) this.g[p][c] = true; } sfx.click(); }
  }
  move(x, y, p) { if (!p) { this.paint = null; return; } const q = this.cell(x, y); if (q && this.paint != null && this.g[q[0]][q[1]] !== this.paint) { this.g[q[0]][q[1]] = this.paint; if (this.paint) chime(NOTES[q[0]], 0.14); } }
  up() { this.paint = null; }
  update(dt) { if (!this.on) return; this.t += dt; if (this.t < 0.3) return; this.t %= 0.3; this.step = (this.step + 1) % 8; this.g.forEach((r, i) => r[this.step] && chime(NOTES[i], 0.2)); if (this.g.some((r) => r[this.step])) this.o.hooks.beat?.(); this.o.dirty = true; }
  draw(c) {
    const o = this.o; o.window(20, 12, 600, 420, '♪ オルゴール'); for (let r = 0; r < 7; r++) { o.text(NAME[r], 58, 94 + r * 43, 19, C.ink, 'center'); for (let i = 0; i < 8; i++) { const v = this.g[r][i], X = 86 + i * 64, Y = 76 + r * 43; o.bevel(X, Y, 60, 39, v, v ? ['#ff8fb6', '#ffb36b', '#ffe14d', '#8fe39a', '#7fdcf2', '#94a4ff', '#cf9cf5'][r] : i === this.step ? '#fff6c9' : '#ebe8f2'); if (v && i === this.step) { c.fillStyle = 'rgba(255,255,255,.65)'; c.fillRect(X + 6, Y + 6, 48, 27); } } }
    o.button(this.b.play, this.on ? '■ とめる' : '▶ ならす', { on: this.on }); o.button(this.b.rnd, 'おまかせ♪'); o.button(this.b.clr, 'けす');
  }
}
/* ---------- おえかき ---------- */
let saved; export const painting = () => ({ g: saved, pal: PAL }); // 閉じても絵は残る
class Paint {
  constructor(o) { this.o = o; this.g = saved ||= Array.from({ length: 34 }, () => Array(46).fill(1)); this.col = 2; this.last = null; }
  at(x, y) { const c = Math.floor((x - 36) / 10), r = Math.floor((y - 60) / 10); return c >= 0 && c < 46 && r >= 0 && r < 34 ? [r, c] : null; }
  dot(q) { const [r, c] = q, a = this.last || q, n = Math.max(Math.abs(r - a[0]), Math.abs(c - a[1]), 1); for (let i = 0; i <= n; i++) this.g[Math.round(a[0] + ((r - a[0]) * i) / n)][Math.round(a[1] + ((c - a[1]) * i) / n)] = this.col; this.last = q; }
  down(x, y) { this.last = null; const q = this.at(x, y); if (q) { this.dot(q); this.pen = true; return; } for (let i = 0; i < 10; i++) if (inR(x, y, this.pr(i))) { this.col = i; sfx.click(); } if (inR(x, y, [508, 334, 98, 34])) { this.g.forEach((r) => r.fill(1)); sfx.close(); } if (inR(x, y, [508, 374, 98, 34])) { this.stamp(); sfx.star(); this.o.hooks.cheer?.(); } }
  stamp() { const S = ['...X...', '..XXX..', 'XXXXXXX', '.XXXXX.', '.XX.XX.'], r0 = (Math.random() * 28) | 0, c0 = (Math.random() * 38) | 0, k = 2 + ((Math.random() * 8) | 0); S.forEach((s, r) => [...s].forEach((ch, c) => ch === 'X' && (this.g[r0 + r][c0 + c] = k))); }
  move(x, y, p) { if (!p) { this.pen = false; return; } if (!this.pen) return; const q = this.at(x, y); q ? this.dot(q) : (this.last = null); } up() { this.pen = false; }
  pr(i) { return [508 + (i % 2) * 50, 62 + Math.floor(i / 2) * 52, 46, 48]; }
  draw(c) { const o = this.o; o.window(20, 12, 600, 420, 'おえかき'); o.bevel(32, 56, 468, 348, true); this.g.forEach((r, j) => r.forEach((v, i) => { c.fillStyle = PAL[v]; c.fillRect(36 + i * 10, 60 + j * 10, 10, 10); })); for (let i = 0; i < 10; i++) o.bevel(...this.pr(i), this.col === i, PAL[i]); const s = this.pr(this.col); c.lineWidth = 4; c.strokeStyle = '#ff4f86'; c.strokeRect(s[0] + 2, s[1] + 2, s[2] - 4, s[3] - 4); o.button([508, 334, 98, 34], 'ぜんぶけす', { size: 16 }); o.button([508, 374, 98, 34], '★スタンプ', { size: 16 }); }
}
/* ---------- 星あつめ ---------- */
class Game {
  constructor(o) { this.o = o; this.px = 320; this.reset(); this.mode = 'title'; }
  reset() { this.items = []; this.score = 0; this.time = 30; this.spawn = 0; this.fx = []; }
  down(x, y) { if (this.mode !== 'play') { if (y > 60 && !(this.wait > 0)) { this.reset(); this.mode = 'play'; this.o.hooks.gameStart?.(); sfx.star(); } } this.px = x; }
  move(x) { this.px = Math.max(60, Math.min(580, x)); }
  shower() { if (this.mode === 'play') for (let i = 0; i < 8; i++) this.items.push({ x: 60 + Math.random() * 520, y: 40 - Math.random() * 120, v: 120 + Math.random() * 60, k: 'star' }); }
  update(dt) {
    this.o.dirty = true; this.wait = (this.wait || 0) - dt; if (this.mode !== 'play') return; this.time -= dt; this.spawn -= dt;
    if (this.spawn < 0) { this.spawn = 0.34 + this.time * 0.008; this.items.push({ x: 60 + Math.random() * 520, y: 40, v: 130 + (30 - this.time) * 5 + Math.random() * 50, k: Math.random() < 0.24 ? 'bug' : 'star' }); }
    for (const s of this.items) { s.y += s.v * dt; if (s.y > 366 && s.y < 402 && Math.abs(s.x - this.px) < 58) { s.dead = true; if (s.k === 'star') { this.score++; sfx.star(); } else { this.score = Math.max(0, this.score - 2); sfx.bad(); } this.fx.push({ x: s.x, y: 360, t: 0, s: s.k === 'star' ? '+1' : '−2 仕様' }); } }
    this.items = this.items.filter((s) => !s.dead && s.y < 440); this.fx.forEach((f) => (f.t += dt)); this.fx = this.fx.filter((f) => f.t < 0.7);
    if (this.time <= 0) { this.mode = 'end'; this.wait = 0.8; this.o.best = Math.max(this.o.best, this.score); this.o.hooks.gameEnd?.(this.score); }
  }
  draw(c) {
    const o = this.o; o.window(20, 12, 600, 420, '★ 星あつめ'); c.save(); c.beginPath(); c.rect(28, 54, 584, 370); c.clip(); const g = c.createLinearGradient(0, 54, 0, 424); g.addColorStop(0, '#241f57'); g.addColorStop(1, '#6a4fb0'); c.fillStyle = g; c.fillRect(28, 54, 584, 370); c.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 40; i++) c.fillRect(30 + ((i * 97) % 580), 56 + ((i * 61) % 330), 3, 3); c.fillStyle = '#8f6fd6'; for (let i = 0; i < 15; i++) c.fillRect(28 + i * 40, 408 - (i % 3) * 6, 40, 30);
    for (const s of this.items) { if (s.k === 'star') o.icon(2, s.x - 22, s.y - 22, 44); else { const j = Math.sin(s.y * 0.2) * 4; c.fillStyle = '#ff3f6c'; c.fillRect(s.x - 16 + j, s.y - 16, 32, 10); c.fillStyle = '#38f0ff'; c.fillRect(s.x - 16 - j, s.y - 4, 32, 10); c.fillStyle = '#fff'; c.fillRect(s.x - 16 + j, s.y + 8, 32, 8); } }
    // かご（らきもたんのリボン色）
    c.fillStyle = '#25242c'; c.fillRect(this.px - 54, 378, 108, 12); c.fillStyle = '#4db4f2'; c.fillRect(this.px - 48, 390, 96, 22); c.fillStyle = '#ffd94a'; c.fillRect(this.px - 10, 376, 20, 20); this.fx.forEach((f) => o.text(f.s, f.x, f.y - f.t * 50, 22, '#fff', 'center', 'Mochiy'));
    if (this.mode === 'play') { o.text(`★ ${this.score}`, 46, 80, 26, '#ffe14d', 'left', 'Mochiy'); o.text(`のこり ${Math.ceil(this.time)}`, 594, 80, 22, '#fff', 'right', 'Mochiy'); }
    else { o.text(this.mode === 'end' ? `あつめた星 ${this.score}` : '星あつめ', 320, 160, 48, '#ffe14d', 'center', 'Mochiy'); if (this.mode === 'end') o.text(`いちばん多かった星 ${o.best}`, 320, 214, 22, '#fff', 'center'); else { o.text('ゆびやマウスで、かごをうごかしてね', 320, 220, 21, '#fff', 'center'); o.text('しましまのバグをとると −2', 320, 252, 19, '#ffc0d6', 'center'); } o.button([220, 292, 200, 52], this.mode === 'end' ? 'もういっかい' : 'はじめる', { size: 23, fill: '#ffd3e2' }); }
    c.restore();
  }
}
/* ---------- おてがみ ---------- */
const MAILS = [
  ['らきもたん', 'ここにいるの！', 'きみへ\n\nらきもたんは、パソコンの奥の\nわすれられたサイトに すんでるの。\n\nだれかが みつけてくれると、\nメモリが ぽかぽかするのです。\n\nみつけてくれて、ありがとなの！\n\n　　　　らきもたんより ★'],
  ['にゃむるたん', '使用上の注意だにゃ', 'あなたへ\n\n一、スノードームは やさしくふる\n一、星のペットは 毎日なでる\n一、字下げは そろえる\n\n以上、絶対座標で守るにゃ。\n\n追伸：わたしも なでていいにゃ。\n…やっぱり いまのは なしだにゃ！'],
  ['メーラー', '送信に失敗しました', 'あて先：サンタさん\n本文：あたらしいフロッピーが\n　　　ほしいのです！\n\njava.net.UnknownHostException:\n  north-pole\n\nこのエラーは 仕様です。\n　　　　　　（らきもたん）'],
];
class Mail {
  constructor(o) { this.o = o; this.i = 0; this.read = new Set([0]); }
  down(x, y) { const i = Math.floor((y - 62) / 84); if (x < 236 && i >= 0 && i < 3) { this.i = i; this.read.add(i); sfx.click(); this.o.hooks.mail?.(i); } }
  draw(c) { const o = this.o; o.window(20, 12, 600, 420, 'おてがみ'); MAILS.forEach(([f, t], i) => { o.bevel(32, 62 + i * 84, 204, 78, this.i === i, this.i === i ? '#fff1b8' : '#f3f0f8'); o.icon(3, 38, 72 + i * 84, 34); o.text(f, 78, 86 + i * 84, 17); o.text(t.length > 9 ? t.slice(0, 9) + '…' : t, 44, 118 + i * 84, 15, '#6a6488'); if (!this.read.has(i)) { c.fillStyle = '#ff4f86'; c.beginPath(); c.arc(220, 80 + i * 84, 7, 0, 7); c.fill(); } }); o.bevel(246, 62, 362, 356, true, '#fffdf4'); c.fillStyle = '#f0e2ee'; for (let i = 0; i < 11; i++) c.fillRect(260, 130 + i * 26, 334, 1.5); const [f, t, b] = MAILS[this.i]; o.text(t, 262, 88, 22, '#d8457a', 'left', 'Mochiy'); o.wrap(b, 262, 118, 336, 18, 26); }
}
/* ---------- おしゃべり ---------- */
const TALK = [
  ['バグってない？', [['raki', 'poke2'], ['nyamu', 'tsukkomi']]], ['使い方おしえて', [['nyamu', 'app'], ['raki', 'poke1']]], ['ここはどこ？', [['raki', 'pc'], ['nyamu', 'coord']]],
  ['つながってる？', [['raki', 'modem'], ['nyamu', 'secret']]], ['ねむい…', [['raki', 'idle'], ['nyamu', 'idle']]], ['なでなで', [['raki', 'head'], ['nyamu', 'head']]],
];
class Chat {
  constructor(o) { this.o = o; this.log = [['raki', 'らきも～！ なんでも聞いてなの！'], ['nyamu', 'わたしにも聞くにゃ！']]; this.n = 0; }
  down(x, y) { for (let i = 0; i < 6; i++) if (inR(x, y, this.r(i))) { const [q, a] = TALK[i], my = ++this.n; this.log.push(['you', q]); sfx.pop(); this.o.hooks.talk?.(a, (who, s) => { if (my === this.n && this.o.app === this) { this.log.push([who, s]); this.o.dirty = true; } }); } }
  r(i) { return [32 + (i % 3) * 194, 332 + Math.floor(i / 3) * 46, 188, 42]; }
  draw(c) {
    const o = this.o; o.window(20, 12, 600, 420, 'おしゃべり'); o.bevel(32, 50, 576, 274, true, '#fbf7ff'); c.save(); c.beginPath(); c.rect(35, 53, 570, 268); c.clip(); let y = 308; const col = { raki: '#bfe8ff', nyamu: '#ffe3a1', you: '#ffd0e0' }, nm = { raki: 'らきもたん', nyamu: 'にゃむるたん', you: 'あなた' };
    for (let i = this.log.length - 1; i >= 0 && y > 40; i--) { const [w, s] = this.log[i]; c.font = F(17); const rows = []; let l = ''; for (const ch of s) { if (c.measureText(l + ch).width > 372) { rows.push(l); l = ch; } else l += ch; } rows.push(l); const bw = Math.max(...rows.map((r) => c.measureText(r).width)) + 28, h = rows.length * 23 + 13, me = w === 'you', X = me ? 596 - bw : 46; y -= h; c.fillStyle = col[w]; c.beginPath(); c.roundRect(X, y, bw, h, 12); c.fill(); rows.forEach((r, k) => o.text(r, X + 14, y + 19 + k * 23, 17)); if (!me) o.text(nm[w], X + bw + 10, y + h - 14, 13, '#8a83aa'); y -= 9; } c.restore();
    TALK.forEach(([q], i) => o.button(this.r(i), q, { size: 17, fill: '#f1ecfb' }));
  }
}
/* ---------- ひみつ.EXE ---------- */
class Secret {
  constructor(o) { this.o = o; this.s = 0; this.t = 0; this.no = [352, 300, 130, 46]; this.n = 0; sfx.error(); }
  down(x, y) { if (this.s === 0) { if (inR(x, y, [158, 300, 150, 46])) { this.s = 1; this.t = 0; sfx.glitch(); this.o.hooks.secret?.(); } else if (inR(x, y, this.no)) { this.n++; sfx.pop(); this.no = [90 + Math.random() * 340, 240 + Math.random() * 120, 130, 46]; if (this.n > 3) { this.s = 1; this.t = 0; this.o.hooks.secret?.(); } } } else if (this.s === 2 && !(this.t < 1)) this.o.hooks.cheer?.(); }
  update(dt) { this.t += dt; if (this.s === 1) { this.o.dirty = true; if (this.t > 1.8) { this.s = 2; this.t = 0; sfx.star(); } } }
  draw(c) {
    const o = this.o;
    if (this.s === 0) { o.window(60, 90, 520, 280, 'ひみつ.EXE'); c.fillStyle = '#ffd83a'; c.beginPath(); c.moveTo(118, 150); c.lineTo(158, 220); c.lineTo(78, 220); c.closePath(); c.fill(); o.text('!', 118, 198, 40, C.ink, 'center', 'Mochiy'); o.text('java.lang.NullPointerException:', 178, 158, 19); o.text('らきもたんのこころ が みつかりません', 178, 188, 19); o.text('それでも ひみつを ひらきますか？', 178, 226, 19, '#d8457a'); o.button([158, 300, 150, 46], 'ひらく', { size: 20, fill: '#ffd3e2' }); o.button(this.no, 'やめとく', { size: 18 }); }
    else if (this.s === 1) { for (let i = 0; i < 26; i++) { const y = Math.random() * 440; c.fillStyle = ['#ff3f8c', '#38f0ff', '#ffe14d', '#241f57', '#fff'][(Math.random() * 5) | 0]; c.globalAlpha = 0.75; c.fillRect(Math.random() * 500 - 40, y, 80 + Math.random() * 380, 4 + Math.random() * 22); } c.globalAlpha = 1; o.text(`かいとうちゅう… ${Math.min(99, Math.floor(this.t * 55))}%`, 320, 220, 34, '#fff', 'center', 'Mochiy'); }
    else { o.window(40, 8, 560, 428, 'ひみつ：1999年のプリント写真'); c.drawImage(this.o.img.secret, 54, 54, 532, 354); o.text('ふたりの ひみつ。だれにも ないしょなの！', 320, 421, 16, C.ink, 'center'); }
  }
}
