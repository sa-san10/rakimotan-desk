// 音：声と BGM（録音した mp3）と、プログラムで鳴らす効果音
let ctx, master, voiceBus, sfxBus, analyser, buf8, current = null;
const cache = new Map();
export const audio = { muted: false, level: 0, speaking: null, bgm: true, volume: 0.3, dim: 1, beat: 0, mouth: { aa: 0, ih: 0, ou: 0, ee: 0, oh: 0 }, shut: 0, at: -1 }; // at＝いまのセリフの何秒目か、volume＝BGM の大きさ、dim＝デモの始めと終わりに曲を小さくする（0〜1）、beat＝BGM のいまの強さ
// 口の形：声ごとに、いつどの形か（src/mouth.json。tools/mouth.py が波形と読みから作る）。小文字＝あいうえお、大文字＝次の母音を少しせまい口で待つ、n＝前の形のまま小さく、m＝閉じる、-＝休み。数は 1/100 秒
const VOWEL = { a: 'aa', i: 'ih', u: 'ou', e: 'ee', o: 'oh' }; let shapes = {};
export const setShapes = (s) => { shapes = s; };
const track = (name) => { let t = 0; return [...(shapes[name] || '').matchAll(/([a-zA-Z-])(\d+)/g)].map(([, c, n]) => ({ c, end: (t += n / 100) })); };

export const voiceLen = (name) => { const q = track(name); return q.length ? q[q.length - 1].end : 1.8; }; // 声の長さ（秒）

export function startAudio() {
  if (ctx) { ctx.resume(); return; }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain(); master.gain.value = audio.muted ? 0 : 1;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 4; master.connect(comp); comp.connect(ctx.destination);
  voiceBus = ctx.createGain(); voiceBus.gain.value = 1.0; analyser = ctx.createAnalyser(); analyser.fftSize = 512; buf8 = new Uint8Array(512); voiceBus.connect(analyser); { const v = ctx.createGain(); v.gain.value = 0.8; analyser.connect(v); v.connect(master); } // 声の大きさ。口の動きは、小さくする前の音から読む
  sfxBus = ctx.createGain(); sfxBus.gain.value = 0.5; sfxBus.connect(master);
  ctx.resume(); openBgm();
}
export function setMuted(m) { audio.muted = m; if (master) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.02); }
export function setHidden(h) { if (!ctx) return; if (h) { ctx.suspend(); bgmEl.pause(); } else ctx.resume(); }
export function wake() { if (ctx && ctx.state !== 'running' && !document.hidden) ctx.resume(); } // 電話などで音が止まったあと、画面にさわったら また鳴らす

async function load(name) {
  if (!cache.has(name)) cache.set(name, fetch(`assets/voice/${name}.mp3?v=2`).then((r) => { if (!r.ok) throw new Error('声が無い: ' + name); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b)).catch((e) => { cache.delete(name); throw e; }));
  return cache.get(name);
}
export const preload = (names) => (ctx ? Promise.all(names.map((n) => load(n).catch(() => {}))) : Promise.resolve());

let ticket = 0;
// 1 つのセリフを流す。前のセリフは止める。終わったら（止められたら false で）返る
export async function playVoice(who, id) {
  const my = ++ticket;
  if (current) { current.onended = null; try { current.stop(); } catch {} current.done(false); current = null; audio.speaking = null; }
  if (!ctx) return false;
  let b; try { b = await load(`${who}_${id}`); } catch (e) { console.warn(e.message); return false; }
  if (my !== ticket) return false;
  return new Promise((ok) => {
    const s = ctx.createBufferSource(); s.buffer = b; s.connect(voiceBus); s.done = ok; current = s; audio.speaking = who;
    s.onended = () => { if (current === s) { current = null; audio.speaking = null; } ok(true); }; s.track = track(`${who}_${id}`); s.at = 0; s.hold = null; s.t0 = ctx.currentTime; s.start();
  });
}
export function stopVoice() { ticket++; if (current) { current.onended = null; try { current.stop(); } catch {} current.done(false); current = null; audio.speaking = null; } }
export function updateLevel(dt = 1 / 60) {
  const w = audio.mouth; if (!analyser || !audio.speaking) { audio.level = audio.shut = 0; audio.at = -1; for (const n in w) w[n] = 0; return; }
  analyser.getByteTimeDomainData(buf8); let s = 0; for (const v of buf8) s += ((v - 128) / 128) ** 2;
  audio.level = audio.level * 0.45 + Math.min(1, Math.sqrt(s / buf8.length) * 4.5) * 0.55;
  const c0 = current, t = ctx.currentTime - c0.t0 - (ctx.outputLatency || 0) + 0.045, q = c0.track; audio.at = t; while (c0.at < q.length - 1 && q[c0.at].end < t) c0.at++; // 口は、声よりほんの少し先に動く
  const c = q.length ? q[c0.at].c : 'a', v = VOWEL[c.toLowerCase()], k = 1 - Math.exp(-dt * 26); if (v) c0.hold = v; const big = v ? (c === c.toLowerCase() ? 1 : 0.7) : c === 'n' ? 0.4 : 0;
  for (const n in w) w[n] += ((n === c0.hold ? big : 0) - w[n]) * k; audio.shut += ((c === 'm' ? 1 : 0) - audio.shut) * (1 - Math.exp(-dt * 40));
}

/* ---------- 効果音 ---------- */
function tone(f, d = 0.12, { type = 'square', v = 0.12, at = 0, to, bus = sfxBus, attack = 0.004 } = {}) {
  if (!ctx) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(bus); o.start(t); o.stop(t + d + 0.02);
}
let nb; function noise(d = 0.1, { v = 0.2, at = 0, f = 2000, q = 1, type = 'bandpass' } = {}) {
  if (!ctx) return; if (!nb) { nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q;
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(g); g.connect(sfxBus); s.start(t, Math.random()); s.stop(t + d + 0.02);
}
// オルゴールの 1 音
export function chime(f, v = 0.22, at = 0) { tone(f, 1.5, { type: 'sine', v, at, attack: 0.002 }); tone(f * 3.01, 0.5, { type: 'sine', v: v * 0.22, at, attack: 0.001 }); tone(f * 5.4, 0.16, { type: 'sine', v: v * 0.12, at, attack: 0.001 }); }

export const sfx = {
  click: () => { noise(0.03, { v: 0.35, f: 3200 }); tone(1100, 0.03, { v: 0.05 }); },
  key: () => { for (let i = 0; i < 3; i++) noise(0.045, { v: 0.4, f: 1500 + Math.random() * 1200, q: 2, at: i * 0.09 }); },
  open: () => [660, 990].forEach((f, i) => tone(f, 0.09, { at: i * 0.06 })),
  close: () => [880, 550].forEach((f, i) => tone(f, 0.09, { at: i * 0.06 })),
  pop: () => tone(420, 0.12, { type: 'sine', v: 0.3, to: 980 }),
  puff: () => { noise(0.22, { v: 0.32, f: 1500, q: 0.5 }); tone(300, 0.2, { type: 'sine', v: 0.32, to: 1250 }); [1568, 2093, 2637].forEach((f, i) => chime(f, 0.07, 0.07 + i * 0.06)); },
  star: () => [988, 1319, 1760].forEach((f, i) => tone(f, 0.12, { at: i * 0.05, v: 0.1 })),
  bad: () => { tone(200, 0.3, { type: 'sawtooth', v: 0.14, to: 70 }); noise(0.2, { f: 700 }); },
  error: () => [392, 392].forEach((f, i) => tone(f, 0.13, { at: i * 0.16, v: 0.14 })),
  bell: () => { for (let i = 0; i < 4; i++) { tone(2350 + (i % 2) * 170, 0.32, { type: 'sine', v: 0.16, at: i * 0.11 }); tone(3900, 0.14, { type: 'sine', v: 0.06, at: i * 0.11 }); } },
  squish: () => tone(300, 0.16, { type: 'sine', v: 0.35, to: 620 }),
  snow: () => { [1568, 2093, 1760, 2637, 2349, 3136, 2794].forEach((f, i) => chime(f, 0.09, i * 0.12)); noise(1.4, { v: 0.05, f: 5000 }); },
  boot: () => { noise(0.05, { v: 0.5, f: 900 }); tone(60, 0.9, { type: 'sine', v: 0.2, to: 120 }); [523, 659, 784, 1047, 1319].forEach((f, i) => chime(f, 0.14, 0.9 + i * 0.13)); },
  off: () => { noise(0.06, { v: 0.5, f: 700 }); tone(900, 0.25, { type: 'sine', v: 0.15, to: 60 }); },
  lamp: () => { noise(0.025, { v: 0.6, f: 2400, q: 3 }); noise(0.03, { v: 0.4, f: 1300, q: 3, at: 0.05 }); },
  modem: () => { // ピーヒョロロ（架空の音）
    [941, 697, 1209, 852].forEach((f, i) => { tone(f, 0.09, { type: 'sine', v: 0.12, at: i * 0.11 }); tone(f * 1.45, 0.09, { type: 'sine', v: 0.1, at: i * 0.11 }); });
    tone(2100, 0.5, { type: 'sine', v: 0.1, at: 0.55 }); for (let i = 0; i < 10; i++) tone(1100 + (i % 3) * 420, 0.07, { v: 0.045, at: 1.05 + i * 0.06, to: 1900 - (i % 4) * 260 }); noise(0.75, { v: 0.13, f: 2300, q: 0.6, at: 1.6 }); },
  phone: () => { for (let k = 0; k < 2; k++) [1319, 1568, 1319, 1760].forEach((f, i) => tone(f, 0.08, { v: 0.09, at: k * 0.5 + i * 0.09 })); },
  petBeep: () => [2000, 2000, 2600].forEach((f, i) => tone(f, 0.07, { v: 0.07, at: i * 0.12 })),
  petEat: () => [700, 900, 700, 900].forEach((f, i) => tone(f, 0.05, { v: 0.08, at: i * 0.13 })),
  petHappy: () => [1319, 1568, 2093].forEach((f, i) => tone(f, 0.08, { v: 0.08, at: i * 0.08 })),
  ufo: () => { for (let i = 0; i < 5; i++) tone(500 + i * 130, 0.16, { type: 'sine', v: 0.16, at: i * 0.1, to: 900 + i * 160 }); },
  cd: () => { tone(300, 1.1, { type: 'sine', v: 0.08, to: 1500 }); noise(1.0, { v: 0.05, f: 4200 }); },
  page: () => { noise(0.16, { v: 0.16, f: 3400, q: 0.7 }); noise(0.1, { v: 0.1, f: 1800, q: 0.8, at: 0.07 }); },
  lift: () => { noise(0.32, { v: 0.07, f: 900, q: 0.6 }); tone(330, 0.26, { type: 'sine', v: 0.07, to: 660 }); },
  shut: () => { noise(0.07, { v: 0.5, f: 420, q: 0.8 }); tone(130, 0.16, { type: 'sine', v: 0.22, to: 70 }); },
  shutter: () => { noise(0.03, { v: 0.6, f: 2600, q: 2 }); noise(0.05, { v: 0.4, f: 1100, q: 2, at: 0.06 }); tone(5200, 0.5, { type: 'sine', v: 0.03, at: 0.1, to: 9000 }); for (let i = 0; i < 9; i++) noise(0.02, { v: 0.3, f: 1900, q: 4, at: 0.45 + i * 0.045 }); },
  fizz: () => { tone(500, 0.1, { type: 'sine', v: 0.2, to: 900 }); for (let i = 0; i < 12; i++) tone(1400 + Math.random() * 1800, 0.05, { type: 'sine', v: 0.05, at: 0.05 + i * 0.05 }); },
  glitch: () => { for (let i = 0; i < 9; i++) tone(150 + Math.random() * 2400, 0.045, { v: 0.08, at: i * 0.045 }); },
};

/* ---------- BGM（エンディングのオルゴール版。長い曲なので、流しながら読む） ---------- */
export const SONG = 'お兄ちゃんを待ってる（オルゴール）';
let bgmEl, bgmBus, bgmAn, bgm8, goal = -1, off = 0, wait = 0;
function openBgm() { // 「でんげんを入れる」を押したときに 1 回だけ。スマホは、ここで鳴らし始めないと あとから鳴らせない
  bgmEl = new Audio('assets/bgm/matteru_orgel.mp3'); bgmEl.loop = true; bgmBus = ctx.createGain(); bgmBus.gain.value = 0; bgmAn = ctx.createAnalyser(); bgmAn.fftSize = 512; bgm8 = new Uint8Array(512);
  ctx.createMediaElementSource(bgmEl).connect(bgmBus); bgmBus.connect(bgmAn); bgmBus.connect(master); bgmEl.play().catch(() => {});
}
// デモ用：曲の頭出しと、いま何秒目か（鳴っていないときは -1）
export function seekBgm(sec) { if (!bgmEl) return; bgmEl.currentTime = sec; goal = audio.bgm ? audio.volume * audio.dim : 0; bgmBus.gain.cancelScheduledValues(ctx.currentTime); bgmBus.gain.setValueAtTime(goal, ctx.currentTime); bgmEl.play().catch(() => {}); }
export const bgmAt = () => (bgmEl && !bgmEl.paused && !bgmEl.seeking && ctx.state === 'running' ? bgmEl.currentTime : -1);
// quiet＝ほかの曲（オルゴールのアプリ・音の出る本）が鳴る間。止めた所から、つづきを流す。ふたりがしゃべる間は少し小さくする
export function updateBgm(dt, quiet) {
  audio.beat = 0; if (!bgmEl || ctx.state !== 'running') return; const on = audio.bgm && !quiet && audio.volume > 0, v = on ? audio.volume * (audio.speaking ? 0.55 : 1) * audio.dim : 0;
  if (v !== goal) { bgmBus.gain.setTargetAtTime(v, ctx.currentTime, !on ? 0.12 : audio.speaking ? 0.1 : 0.45); goal = v; }
  wait -= dt; if (on) { off = 0; if (bgmEl.paused && wait < 0) { wait = 1; bgmEl.play().catch(() => {}); } } else if (!bgmEl.paused && (off += dt) > 0.8) bgmEl.pause();
  if (on && !bgmEl.paused) { bgmAn.getByteTimeDomainData(bgm8); let s = 0; for (const x of bgm8) s += ((x - 128) / 128) ** 2; audio.beat = Math.min(1, (Math.sqrt(s / 512) * 5) / audio.volume); }
}
