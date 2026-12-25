// 全体：場面・カメラ・タップ・ふたりの反応
import * as THREE from 'three';
import { V, mesh, group, canvasTex, glow, pic, loadModel, bake, PART, SLIM } from './geo.js';
import { loadFigure, makeRaki, makeNyamu, LOOK } from './figure.js';
import { ACT } from './acting.js';
import * as props from './props.js';
import { OS, painting } from './os.js';
import { Post } from './post.js';
import { loadRoom, makeRoom } from './room.js';
import * as goods from './goods.js';
import { makeFD, makeMO, makeMOCase, makeStack } from './disks.js';
import { makeWires } from './wires.js';
import { makePothos, makePalm, makeCactus } from './plants.js';
import { Reader } from './books.js';
import { BOOKS } from './library.js';
import { audio, startAudio, setMuted, setHidden, playVoice, stopVoice, preload, setShapes, updateLevel, updateBgm, wake, SONG, sfx, chime, seekBgm, bgmAt, voiceLen } from './audio.js';
import { Demo } from './demo.js';

const $ = (s) => document.querySelector(s), Q = new URLSearchParams(location.search);
const json = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });

async function main() {
  let loaded = 0;
  const [lines, icons, secret, figN, figR, partGeo, partImg, goodsRect, goodsImg, roomData] = await Promise.all([
    json('src/lines.json'), pic('icons', 'png'), pic('secret'), loadFigure('nyamu'), loadFigure('raki'), loadModel('parts'), pic('parts'), json('src/goods.json'), pic('goods'), loadRoom(),
    document.fonts.load('20px ZenMaru', 'あ'), document.fonts.load('20px Mochiy', 'あ'), document.fonts.load('20px MPlus', 'あ'), json('src/mouth.json').then(setShapes),
  ].map((p, i, all) => p.then((v) => { $('#start').textContent = `よみこみちゅう… ${Math.round((++loaded / all.length) * 100)}%`; return v; })));
  const tex = (img) => { const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; t.anisotropy = 8; return t; };

  PART.geo = partGeo; PART.rect = partGeo._info.rect; PART.tex = tex(partImg); goods.initGoods(goodsRect, tex(goodsImg));

  /* ---------- 場面 ---------- */
  const R = new THREE.WebGLRenderer({ canvas: $('#view'), antialias: false, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.24; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const S = new THREE.Scene(); S.background = new THREE.Color('#17143a');
  { // つや用の、ひかりの部屋
    const e = new THREE.Scene(), add = (c, k, p, s) => e.add(mesh(new THREE.BoxGeometry(...s), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) }), { p }));
    e.background = new THREE.Color('#2a2555'); add('#ffd9a0', 7, [-6, 6, 3], [3, 1, 3]); add('#8fe9ff', 3, [2, 3, 7], [5, 3, 0.2]); add('#c9b8ff', 4, [6, 7, 2], [2, 0.3, 5]); add('#ff9fd0', 1.6, [8, 1, 0], [0.2, 4, 4]); add('#ffffff', 5, [-3, 2.5, 7], [0.5, 2.2, 0.2]); add('#ffe9d2', 5, [-7, 2, -1], [0.2, 1.4, 1]); add('#d9c8ff', 4, [5.5, 3.5, 5], [0.5, 1.6, 0.5]); add('#9fe8ff', 3, [7, 5, -3], [0.3, 0.6, 3]);
    const p = new THREE.PMREMGenerator(R); S.environment = p.fromScene(e, 0.03).texture; S.environmentIntensity = 0.55; p.dispose();
  }
  const cam = new THREE.PerspectiveCamera(26, 1, 0.5, 170); cam.layers.enable(1);
  const LAMP = 92, hemi = new THREE.HemisphereLight('#c6c1ec', '#b48c86', 0.7); S.add(hemi);
  const fill = new THREE.DirectionalLight('#fff0e0', 0.76); fill.position.set(2.5, 6, 10); S.add(fill);
  const lampL = new THREE.SpotLight('#ffcf9a', LAMP, 24, 0.82, 0.75, 2); lampL.position.set(-5.6, 7.0, 5.2); lampL.target.position.set(-1.2, 0.8, 1.6); lampL.castShadow = true; lampL.shadow.mapSize.setScalar(matchMedia('(pointer: coarse)').matches ? 1024 : 2048); lampL.shadow.camera.near = 1; lampL.shadow.camera.far = 22; lampL.shadow.bias = -0.0004; lampL.shadow.normalBias = 0.035; lampL.shadow.radius = 5; S.add(lampL, lampL.target);
  const scrL = new THREE.PointLight('#8fe6f2', 0, 9, 1.8); scrL.position.set(1.3, 2.4, 1.9); S.add(scrL);
  const rim = new THREE.PointLight('#c0b0ff', 10, 16, 1.8); rim.position.set(-2.4, 4.6, -2.6); S.add(rim);
  const room = makeRoom(roomData); S.add(room);
  const desk = props.makeDesk(); S.add(desk);
  // 机への映りこみ：机の下から見た絵を小さく描いて、机の色にうすく重ねる（スマホでは省く）
  let mirror = null, mirrorN = 0; if (!matchMedia('(pointer: coarse)').matches && !Q.has('lite')) {
    const rt = new THREE.WebGLRenderTarget(960, 540, { type: THREE.HalfFloatType, samples: 0 }), mc = new THREE.PerspectiveCamera(), u = { mT: { value: rt.texture }, mM: { value: new THREE.Matrix4() } }, dir = new THREE.Vector3();
    desk.userData.mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vW; void main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vW; uniform sampler2D mT; uniform mat4 mM; void main() {').replace('#include <opaque_fragment>', `#include <opaque_fragment>
        { vec4 q = mM * vec4(vW, 1.); vec2 a = q.xy / q.w * .5 + .5; vec3 c = vec3(0.); float w = 0.; for (int i = 0; i < 12; i++) { float f = float(i), r = sqrt((f + .5) / 12.) * .011, g = f * 2.4; vec2 o = vec2(cos(g) * r * .6, sin(g) * r * 1.5); c += min(texture2D(mT, a + o).rgb, vec3(1.6)); w += 1.; }
          float e = 1. - abs(normalize(cameraPosition - vW).y); gl_FragColor.rgb = mix(gl_FragColor.rgb, c / w, step(-.01, vW.y) * (.06 + .4 * e * e * e)); }`); };
    mirror = () => { mc.fov = cam.fov; mc.aspect = cam.aspect; mc.zoom = cam.zoom; mc.near = cam.near; mc.far = cam.far; mc.updateProjectionMatrix(); cam.getWorldDirection(dir); mc.position.set(cam.position.x, -cam.position.y, cam.position.z); mc.lookAt(mc.position.x + dir.x, mc.position.y - dir.y, mc.position.z + dir.z); mc.updateMatrixWorld(); u.mM.value.multiplyMatrices(mc.projectionMatrix, mc.matrixWorldInverse);
      desk.visible = false; const auto = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.setRenderTarget(rt); R.render(S, mc); R.setRenderTarget(null); R.shadowMap.autoUpdate = auto; desk.visible = true; };
  }

  /* ---------- 小物 ---------- */
  const put = (o, x, z, ry = 0, y = 0) => { o.position.set(x, y, z); o.rotation.y = ry; S.add(o); return o; };
  const os = new OS({ icons, secret }, {}), osTex = new THREE.CanvasTexture(os.c); osTex.colorSpace = THREE.SRGBColorSpace; osTex.anisotropy = 8; 
  const pc = put(props.makeComputer(osTex), 2.232, -1.629, -0.4), screen = pc.userData.screen;
  pc.scale.setScalar(0.818);
  const keys = props.makeKeyboard(); keys.position.set(0.763, 0.045, 1.651); keys.rotation.set(0, -0.3, 0.013, 'YXZ'); /* 右はしは、マウスパッドに少しだけ乗っている */ keys.scale.set(0.8, 0.82, 0.78); S.add(keys);
  const mouse = put(props.makeMouse(props.padTexture()), 2.993, 2.844, -0.1), spL = put(props.makeSpeaker(), -6.92, -3.46, 0.26, 0.58), spR = put(props.makeSpeaker(), 6.84, -3.44, -0.26, 0.3); mouse.scale.setScalar(0.94); spL.scale.setScalar(0.71); spR.scale.setScalar(0.71);
  const modem = put(props.makeModem(), -4.12, -1.02, 0.36), globe = put(props.makeGlobe(), 5.322, -0.146, -0.55), ufo = put(props.makePad(), -3.116, 4.139, 0.1); modem.scale.setScalar(0.71); globe.scale.setScalar(0.96);
  const lamp = put(props.makeLamp(), -6.04, -0.9, 0.1), mug = put(props.makeMug(), 5.702, 2.354, -0.5), cds = put(props.makeCDs(), 5.08, 4.64, 0.72); lamp.scale.set(0.787, 0.85, 0.787); ufo.scale.setScalar(0.68); cds.scale.setScalar(0.7374); mug.scale.setScalar(0.785);
  const petC = document.createElement('canvas'); petC.width = petC.height = 128; const petTex = new THREE.CanvasTexture(petC); petTex.colorSpace = THREE.SRGBColorSpace; petTex.magFilter = THREE.NearestFilter;
  const pet = put(props.makePet(petTex), 1.609, 3.878, 0.04); pet.scale.setScalar(0.53);
  const phoneTex = canvasTex(128, 128, (x) => { x.fillStyle = '#9dff5a'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#1f5a22'; const m = ['X.....X', 'XX...XX', 'XXXXXXX', 'X.XXX.X', 'XXXXXXX', 'XX...XX', '.XXXXX.']; m.forEach((r, j) => [...r].forEach((c, i) => c === 'X' && x.fillRect(29 + i * 10, 34 + j * 10, 10, 10))); [6, 10, 14].forEach((h, i) => x.fillRect(8 + i * 8, 24 - h, 5, h)); x.fillRect(100, 10, 20, 11); }, { pixel: true });
  const phone = put(props.makePhone(phoneTex), 3.162, 4.469, -0.619); phone.rotation.z = -0.1; phone.position.y = 0.05; phone.scale.setScalar(0.69);
  // フロッピーと MO（どれも実物の大きさ）。らきもたんが乗っている山・ちらばった数枚・ケースと中身
  const stack = put(makeStack([['moS', 0.1, 0, 0.01], ['gold', -0.08, 0.02, 0], ['moL', 0.06, -0.02, 0.01], ['green', 3.2, 0, -0.02], ['pink', -0.05, 0.03, 0.01], ['moA', 0.09, 0, 0], ['orange', 3.05, -0.02, 0.02], ['sea', 0.03, 0.02, -0.01], ['moP', -0.09, -0.01, 0], ['blue', 0.04, 0, 0]]), -2.619, 2.455, 2.74);
  const loose = [['pink', -1.4, 4.5, -0.42], ['sea', 0.38, 4.04, 0.2], ['gold', -0.1, 4.58, 0.46, 0.042, 0.045], ['grape', -4.22, 2.12, 0.34], ['moA', -4.0, 2.62, -0.2, 0.05, 0.05]].map(([k, x, z, a, y = 0, tilt = 0]) => { const mo = k.startsWith('mo'), f = put(mo ? makeMO(k) : makeFD(k), x, z, a, y + (mo ? 0.037 : 0.0215)); f.rotation.order = 'YXZ'; f.rotation.x = tilt; return f; });
  const case_ = put(group({ tap: 'floppy' }, makeMOCase(), group({ p: [0.1, 0.149, 0.06], r: [0, 0.42, 0] }, makeMO('moO'))), -1.64, -0.92, 0.3);

  const wires = makeWires(pc, modem); S.add(wires); bake(wires);
  // スピーカーの台にしている本と、電気スタンドのコード
  const bkL = props.makeBooks([['はじめてのホームページ', '#5b7fd6', '#fff6d8', 0.3], ['パソコン通信のひみつ', '#e58aa8', '#fff', 0.28]]), bkR = props.makeBooks([['ドット絵 大辞典 1999', '#8a78d0', '#fff3b8', 0.3]]); bkL.position.set(-6.92, 0, -3.42); bkL.rotation.y = 0.14; bkR.position.set(6.84, 0, -3.4); bkR.rotation.y = -0.16; bkL.userData.tap = bkR.userData.tap = 'stand'; S.add(bkL, bkR); bake(bkL); bake(bkR);
  S.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-6.55, -0.75, 0.06], [-7.05, -0.35], [-7.7, 0.35], [-8.6, 0.62], [-9.6, 0.4], [-10.12, 0.3, -0.02], [-10.32, 0.28, -0.5], [-10.35, 0.28, -2.2]].map(([x, z, y = 0.045]) => new THREE.Vector3(x, y, z))), 110, 0.036, 9), new THREE.MeshStandardMaterial({ color: '#d9c6fb', roughness: 0.4, emissive: '#b79cf0', emissiveIntensity: 0.15 })));
  { const u = (o) => o.userData; for (const [o, k] of [[pc, [screen]], [spL, [u(spL).cone]], [spR, [u(spR).cone]], [modem, u(modem).leds], [ufo, [u(ufo).ball, u(ufo).tip]], [cds, [u(cds).top]], [lamp, [u(lamp).inner, u(lamp).bulb]], [keys, []], [mouse, []], [globe, []], [pet, []], [phone, []], [mug, []], [stack, []], [case_, []], ...loose.map((f) => [f, []])]) bake(o, k); }

  /* ---------- 雑貨（1999〜2000年ごろの、架空の品） ---------- */
  const liveC = document.createElement('canvas'); liveC.width = liveC.height = 320; { const x = liveC.getContext('2d'); x.fillStyle = '#2c2a3e'; x.fillRect(0, 0, 320, 320); x.fillStyle = '#8f8ab8'; x.font = '700 30px ZenMaru, sans-serif'; x.textAlign = 'center'; x.fillText('らきカメラで', 160, 150); x.fillText('とってね', 160, 192); }
  const liveT = new THREE.CanvasTexture(liveC); liveT.colorSpace = THREE.SRGBColorSpace; liveT.anisotropy = 8;
  const down = new THREE.Raycaster(), topOf = (o, x, z) => { o.updateMatrixWorld(true); down.set(V(x, 20, z), V(0, -1, 0)); return down.intersectObject(o, true)[0]?.point.y ?? 0; }; // その物の、てっぺんの高さ
  const gd = {}, lay = (name, o, x, z, ry = 0, k = 1, y = 0) => { put(o, x, z, ry, y); o.scale.setScalar(k); gd[name] = o; return o; };
  lay('spread', goods.makeSpread(), -2.68, 6.72, 0.13, 0.84); lay('player', goods.makePlayer(), -0.06, 6.2, 0.22, 0.86); lay('mds', goods.makeMDs(), 1.34, 6.36, -0.2); lay('pens', goods.makePens(), 1.62, 5.36, 0.1, 0.92);
  lay('purikura', goods.makeStickers(), 0.62, 7.95, 0.1, 1.02); lay('photos', goods.makePhotos(liveT), 2.72, 6.75, -0.1, 0.94); lay('capsule', goods.makeCapsule(), 3.52, 5.72, -0.4, 0.86); lay('cards', goods.makeCards(), 4.62, 6.3, -0.16, 0.94); lay('candy', goods.makeCandy(), 4.35, 7.85, 0.42, 0.9);
  lay('camera', goods.makeCamera(), 4.36, 1.86, -0.16, 0.92); lay('lava', goods.makeLava(), -5.17, -2.9, 0, 1);
  // うしろの本の列・左の山・右の山
  lay('shelf', goods.makeShelf(['fd', 'os', 'html', 'coord', 'dot', 'raise', 'bug', 'tel', 'chat'], [7], [0.05, 0.03, 0.01, -0.01, 0, 0.01, 0.05, 0.06, 0.08]), -4.59, -3.05, 0.03, 1.02); lay('box2', goods.makeBox('box2', '#0f5a70'), -0.5, -3.14, 0.34, 0.96); lay('box1', goods.makeBox('box1', '#1b2f86'), 10.2, -1.2, -1.22, 1.05); lay('shelf2', goods.makeShelf(['tale', 'indent', 'y2k', 'diary', 'midi'], [4], [-0.02, 0, 0.01, 0.04, 0.06]), 8.16, -3.3, -0.1, 1);
  lay('mag1', goods.makeMag('mag1'), -6.2, 2.15, 0.24, 1.02); lay('mag3', goods.makeMag('mag2', { c: '#ff5fa0', t: 0.2 }), -6.72, 4.68, -0.2, 0.98); lay('handy', goods.makeHandy(), -4.92, 4.98, 0.3, 0.92); lay('singles', goods.makeSingles(), -5.42, 7.5, 0.18, 0.96);
  lay('mag2', goods.makeMag('mag2', { c: '#ff5fa0', t: 0.26, tap: 'mag' }), 8.0, 1.5, -0.24, 1.0); lay('spindle', goods.makeSpindle(), 7.35, -1.35, 0.2, 0.926); lay('dotHeart', goods.makeDot('heart'), 7.62, 1.0, -0.3, 1.0, 0.27); lay('dotCat', goods.makeDot('cat'), 8.36, 1.2, -0.5, 1.0, 0.27); lay('dotBerry', goods.makeDot('berry'), 6.62, 3.5, -0.35, 0.95);
  { const [x, z] = [0.86, -1.5], y = topOf(pc, x, z); lay('webcam', goods.makeWebcam(), x, z, -0.32, 0.92, y - 0.02); } { const [x, z] = [2.7, -1.75], y = topOf(pc, x, z); lay('clock', goods.makeClock(), x, z, -0.44, 0.94, y - 0.03); }
  { // モニターの上のポトス：つるは、てっぺんをはって、ふちから横へたれる
    const [x, z] = [3.82, -1.55], y = topOf(pc, x, z) - 0.03; lay('pothos', makePothos({ seed: 11, strands: 9, size: 0.34, gap: 0.21, path: (j, R) => { const a = [0.25, 1.0, -0.5, 1.75, -1.5, 2.5, 3.4, 4.2, 0.6][j], c = Math.cos(a), q = Math.sin(a), P = [V(c * 0.05, 0, q * 0.05), V(c * 0.2, 0.24 + R() * 0.12, q * 0.2)], long = j < 3 || j === 8; if (!long) { P.push(V(c * 0.42, 0.42 + R() * 0.16, q * 0.42), V(c * 0.6, 0.3 + R() * 0.2, q * 0.6)); return P; }
      let r = 0.44, h = 0; for (; r < 1.7; r += 0.14) { const t = topOf(pc, x + c * r, z + q * r); if (t < y - 0.5) break; h = t - y - 0.36 + 0.06; P.push(V(c * r, h, q * r)); } const n = 2 + Math.round(R() * 3 + (j === 0 ? 2 : 0)); for (let i = 1; i <= n; i++) P.push(V(c * (r + 0.1 + Math.sin(i + j) * 0.04), h - i * 0.3, q * (r + 0.1))); return P; } }), x, z, 0, 1, y); }
  lay('teleca', goods.makeTelecas(), 6.72, 5.62, -0.2, 0.96); lay('prof', goods.makeProf(), 8.8, 4.6, -0.26, 1.0); lay('pager', goods.makePager(), 6.8, 4.5, -0.3, 0.98); lay('phones', goods.makePhones(), -8.72, 2.0, 0.42, 0.98); lay('carts', goods.makeCarts(), -8.74, 5.05, 0.3, 0.9);
  lay('palm', makePalm(), -8.18, -1.9, 0.4, 1.05); lay('cactus', makeCactus(), 7.0, 0.55, 0.2, 0.95);
  const noteAt = (i, u, v, a, q = goods.makeNote(i)) => { const c = screen.getWorldPosition(V(0, 0, 0)), n = V(0, 0, 1).applyQuaternion(screen.getWorldQuaternion(new THREE.Quaternion())), r = V(0, 1, 0).cross(n).normalize(), o = c.clone().addScaledVector(r, u).add(V(0, v, 0)).addScaledVector(n, 4); down.set(o, n.clone().negate()); const h = down.intersectObject(pc, true)[0]; if (!h) return; q.position.copy(h.point).addScaledVector(n, 0.01); q.rotation.set(0, Math.atan2(n.x, n.z), a, 'YXZ'); S.add(q); gd['note' + i] = q; };
  pc.updateMatrixWorld(true); noteAt(0, -1.62, -1.42, 0.06); noteAt(1, -1.16, -1.47, -0.05); noteAt(2, 1.9, -1.0, -0.07); noteAt('s0', -1.85, 1.36, 0.14, goods.makeSeal(2, 0, 0.27)); noteAt('s1', -1.9, 1.02, -0.06, goods.makeSeal(4, 0, 0.25)); noteAt('s2', 1.88, 1.4, -0.1, goods.makeSeal(2, 1, 0.27));
  gd.mag1.userData.bk = gd.spread.userData.bk = 'mag'; gd.mag2.userData.bk = gd.mag3.userData.bk = 'class'; gd.prof.userData.bk = 'prof'; gd.mag1.userData.size = [1.72, 2.3, 0.12]; gd.mag2.userData.size = [1.72, 2.3, 0.26]; gd.mag3.userData.size = [1.72, 2.3, 0.2]; gd.prof.userData.size = [1.5, 2.25, 0.17]; gd.spread.userData.size = [1.98, 2.64, 0.1, true]; const shelves = [gd.shelf, gd.shelf2], stood = shelves.flatMap((g) => [...g.children]); // 立っている本
  { const u = (k) => gd[k].userData, keep = { player: [u('player').disc], photos: [u('photos').live], camera: [u('camera').lamp, u('camera').wheel], capsule: [u('capsule').roll], handy: [u('handy').wheel], webcam: [u('webcam').head, u('webcam').led] }; for (const k in gd) bake(gd[k], keep[k]); }

  /* ---------- 人形 ---------- */
  const RY = 0.55;
  const raki = makeRaki(figR), nyamu = makeNyamu(figN), D = { raki, nyamu }; const sunAt = lampL.position.clone(), MOON = V(1.8, 6.4, 9); for (const w in D) { D[w].camera = cam; D[w].sunAt = sunAt; } // 人形の影の向き：ふだんは電気スタンド、消したら正面の上から
  raki.root.userData.base = { x: -2.6, y: RY, z: 2.52, ry: 0.12 }; nyamu.root.userData.base = { x: -0.945, y: 0, z: 2.536, ry: 0.04 }; raki.root.scale.setScalar(1.033); nyamu.root.scale.setScalar(1.185);
  S.add(raki.root, nyamu.root);
  const blob = canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 6, 64, 64, 62); g.addColorStop(0, 'rgba(40,20,80,.5)'); g.addColorStop(1, 'rgba(40,20,80,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  const ao = (x, y, z, w, d) => { const m = mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false }), { p: [x, y, z], r: [-Math.PI / 2, 0, 0], cast: false, recv: false, order: 1 }); m.raycast = () => {}; S.add(m); return m; };
  const under = (o, w, d, y = 0.008) => ao(o.position.x, y, o.position.z, w, d), aoR = ao(-2.6, RY + 0.012, 2.5, 1.35, 1.05), aoN = ao(-0.95, 0.012, 2.6, 2.0, 1.4);
  for (const [o, w, d] of [[pc, 6.0, 4.6], [keys, 4.8, 2.7], [globe, 3.1, 3.0], [modem, 2.7, 2.3], [ufo, 2.3, 2.3], [pet, 1.5, 0.9], [mug, 1.6, 1.6], [cds, 2.6, 2.6], [spR, 1.7, 1.7], [phone, 1.4, 1.8], [gd.player, 1.9, 1.6], [gd.capsule, 0.9, 0.9], [gd.camera, 1.8, 1.1], [gd.lava, 1.7, 1.7], [gd.spindle, 2.0, 2.0], [gd.handy, 2.2, 1.5], [gd.candy, 1.3, 2.0], [gd.dotBerry, 0.9, 0.5], [gd.palm, 1.6, 1.6], [gd.cactus, 1.2, 1.2], [stack, 2.0, 2.0], [case_, 1.9, 1.9], [mouse, 1.5, 1.7], ...loose.map((f) => [f, 1.55, 1.55])]) under(o, w, d);
  // 半透明プラスチックを通った色の光
  [['#ff8a2a', -5.6, -1.4, 3.4], ['#9a4bff', -4.8, 0.2, 4.6], ['#9be02a', -2.9, 4.4, 3.2], ['#2fd8e8', 1.2, 2.2, 7.5], ['#ff5f95', 1.7, 4.1, 2.0], ['#3aa7ff', 5.2, 1.5, 4.4], ['#ffb040', -2.4, 3.2, 3.2], ['#ff5f95', -1.2, 4.6, 2.6], ['#ff9a5a', -4.9, -2.3, 4.6], ['#5fd3d0', 0.0, 6.4, 2.6], ['#8a5cf0', -5.5, 5.6, 2.8]].forEach(([c, x, z, s]) => { const m = mesh(new THREE.PlaneGeometry(s, s * 0.6), new THREE.MeshBasicMaterial({ map: glow('#fff', 1).material.map, color: c, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }), { p: [x, 0.016, z], r: [-Math.PI / 2, 0, 0], cast: false, recv: false, order: 1 }); m.raycast = () => {}; S.add(m); });

  /* ---------- 四角いつぶ（よろこび・雪） ---------- */
  const PN = 260, pg = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.35), new THREE.MeshBasicMaterial(), PN), ps = [], PC = ['#62e6f2', '#ff9ad8', '#ffe14d', '#b59cff', '#ffffff'].map((c) => new THREE.Color(c));
  // いつもただよっている、色つきの四角
  const drift = [[-3.75, 2.9, 1.2, 2], [-3.55, 2.72, 1.6, 0], [-3.2, 2.0, 1.9, 1], [-1.72, 1.15, 2.2, 1], [-1.62, 0.9, 1.6, 0], [-1.35, 0.78, 2.0, 3], [-0.12, 4.1, 1.4, 0], [-0.1, 3.05, 1.7, 4], [-0.15, 1.35, 2.4, 0], [-3.9, 1.5, 0.8, 3], [-2.0, 4.55, 0.6, 4], [3.55, 1.2, 2.2, 0], [4.35, 3.9, 0.4, 1], [3.85, 0.95, 1.6, 2]].map(([x, y, z, c], i) => { const m = mesh(new THREE.BoxGeometry(0.17, 0.17, 0.03), new THREE.MeshBasicMaterial({ color: ['#62dff2', '#f29af0', '#ffc24a', '#a884f4', '#5aa8ff'][c] }), { p: [x, y, z], cast: false, recv: false }); m.raycast = () => {}; m.scale.setScalar(0.8 + ((i * 7) % 5) * 0.09); S.add(m); return { m, y, x, i, s: m.scale.x }; });
  // スタンドの光の中にただよう、小さなほこり
  const MN = 110, mp = new Float32Array(MN * 3), ms = Array.from({ length: MN }, (_, i) => { const beam = i < 74; return { x: beam ? -6 + Math.random() * 6.5 : -8 + Math.random() * 17, y: 0.3 + Math.random() * 6, z: beam ? -0.5 + Math.random() * 6 : -4 + Math.random() * 11, a: Math.random() * 6.28, s: 0.5 + Math.random() }; }), mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const motes = new THREE.Points(mg, new THREE.PointsMaterial({ map: glow('#fff', 1).material.map, color: new THREE.Color('#ffd9a0').multiplyScalar(1.5), size: 0.075, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); motes.frustumCulled = false; motes.raycast = () => {}; S.add(motes);
  const dust = () => { for (let i = 0; i < MN; i++) { const q = ms[i], t = time * 0.16 * q.s + q.a; mp[i * 3] = q.x + Math.sin(t) * 0.7; mp[i * 3 + 1] = 0.2 + ((q.y + time * 0.05 * q.s) % 6.2); mp[i * 3 + 2] = q.z + Math.cos(t * 0.8) * 0.5; } mg.attributes.position.needsUpdate = true; motes.material.opacity += ((lampOn ? 0.6 : 0.16) - motes.material.opacity) * 0.05; };
  pg.frustumCulled = false; pg.raycast = () => {}; S.add(pg); for (let i = 0; i < PN; i++) { ps.push({ life: 0, max: 1, p: V(0, -9, 0), v: V(0, 0, 0), s: 0, g: 0, a: 0 }); pg.setColorAt(i, PC[i % 5]); }
  let pi = 0; const spark = (at, n = 18, k = 1) => { for (let i = 0; i < n; i++) { const q = ps[pi++ % PN]; q.p.copy(at).add(V((Math.random() - 0.5) * 0.9, (Math.random() - 0.3) * 0.8, 0.3 + Math.random() * 0.3)); q.v.set((Math.random() - 0.5) * 2.4, 0.8 + Math.random() * 2, Math.random() * 0.9).multiplyScalar(k); q.life = q.max = 0.9 + Math.random() * 0.8; q.s = 0.05 + Math.random() * 0.07; q.g = 2.4; } };
  let blizzard = 0, bz = 0; const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), eu = new THREE.Euler(), sc = V(1, 1, 1);
  const headPos = (who) => D[who].head.getWorldPosition(V(0, 0, 0));

  /* ---------- セリフ ---------- */
  const bubble = $('#bubble'); let bubbleWho = null, saySeq = 0, lastTouch = 0, started = false, time = 0;
  let cast = null; // いまの お芝居（acting.js）：声の時刻に合わせて、顔とポーズを変えていく
  const play = (dt) => { if (!cast) return; if (cast.my !== saySeq) { cast = null; return; } cast.t = demo.on ? cast.t + dt : audio.speaking === cast.who ? audio.at : cast.dumb ? cast.t + dt : cast.t; const d = D[cast.who]; while (cast.list.length && cast.t >= cast.list[0][0]) { const [, eyes, mouth, pose, act] = cast.list.shift(); if (typeof eyes === 'function') eyes(); else { d.feel(eyes, mouth, 9, pose); act ? d.play(act) : d.settle?.(); } } };
  let mine = false; // デモのあいだは、デモの台本のセリフだけを通す
  async function say(who, id, { keep, at = [] } = {}) {
    if (demo.on && !mine) return false; if (!keep) saySeq++; const my = saySeq, d = D[who], A = ACT[who][id]; if (cast && cast.who !== who) D[cast.who].expT = Math.min(D[cast.who].expT, 0.4);
    if (A) { d.feel(A[0][0], A[0][1], 9, A[0][2]); A[0][3] ? d.play(A[0][3]) : d.settle?.(); cast = { who, my, t: 0, dumb: false, list: [...A.slice(1), ...at].sort((x, y) => x[0] - y[0]) }; }
    bubbleWho = who; bubble.textContent = lines[who][id]; bubble.className = 'on ' + who; const t0 = performance.now();
    const ok = await playVoice(who, id); if (my !== saySeq) return false;
    if (!ok && cast) cast.dumb = true; if (!ok) await new Promise((r) => setTimeout(r, Math.max(0, 1800 - (performance.now() - t0)))); if (my !== saySeq) return false;
    d.expT = Math.min(d.expT, 0.5); setTimeout(() => { if (my === saySeq && !audio.speaking) { bubble.className = ''; bubbleWho = null; } }, 450); return true;
  }
  async function duet(list) { saySeq++; const my = saySeq; for (const [who, id] of list) { if (my !== saySeq) return; if (!(await say(who, id, { keep: true }))) return; await new Promise((r) => setTimeout(r, 220)); } }

  /* ---------- カメラ ---------- */
  const view = { mode: 'home', yaw: 0, pitch: 0, zoom: 1, ty: 0, tp: 0, tz: 1, px: 0, vy: 0, vp: 0, ox: 0, oy: 0, tox: 0, toy: 0, sx: 0, sy: 0, rz: 1, rx: 0, ry: 0, who: null, hy: 0 }, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, ROT = { home: [0.72, -0.12, 0.6], pc: [0.42, -0.14, 0.3], pet: [0.6, -0.12, 0.7], look: [0.5, -0.35, 0.3], read: [0.36, -0.3, 0.24] }, cp = V(0, 5, 20), ct = V(0, 2, 0); let first = true;
  // 近よったときも、見ている物のまわりを少し回れる
  const orbit = (c, p) => { const d = p.sub(c), l = d.length(), a = Math.atan2(d.x, d.z) + view.ox + view.sx * 0.5, e = Math.asin(d.y / l) + view.oy + view.sy * 0.5; return [V(c.x + Math.sin(a) * Math.cos(e) * l, c.y + Math.sin(e) * l, c.z + Math.cos(a) * Math.cos(e) * l), c]; };
  const aim = () => {
    const a = cam.aspect, h = Math.tan((cam.fov / 2) * (Math.PI / 180)), fit = (w, H) => Math.max(H / 2 / h, w / 2 / (h * a));
    if (view.mode === 'pc') { const c = screen.getWorldPosition(V(0, 0, 0)), n = V(0, 0, 1).applyQuaternion(screen.getWorldQuaternion(new THREE.Quaternion())).lerp(V(0, 0, 1), 0.7).normalize(), d = fit(3.9, 3.4); return orbit(c, c.clone().addScaledVector(n, d + 0.2).add(V(0, 0.15, 0))); }
    if (view.mode === 'pet') { const c = pet.position.clone().add(V(0.05, 0.45, 0)); return orbit(c, c.clone().add(V(0, 0.66, fit(1.5, 1.4)))); }
    if (view.mode === 'read') { // 手に取った本。ふたりが上からのぞきこめるように、本は少し下に写す
      const r = reader, c = r.home.p, n = V(0, 0, 1).applyQuaternion(r.home.q), u = V(0, 1, 0).applyQuaternion(r.home.q), low = innerHeight < 520, z = view.rz, d = (r.single ? fit(1.64, 2.95) : low ? fit(3.15, 2.62) : fit(3.3, 3.42)) / z, k = 1 - 1 / z, up = r.single ? 0.12 : low ? 0.0 : 0.2, x = (r.single && r.phase !== 'in' && r.phase !== 'out' ? (r.side === 'R' ? 0.75 : -0.75) * SMOOTH(r.op) : 0) + view.rx * k * (r.single ? 0.75 : 1.5), o = orbit(c, c.clone().addScaledVector(n, d)); u.multiplyScalar(up / z + view.ry * k * 1.12); for (const q of o) { if (q === c) continue; q.add(u); q.x += x; } return [o[0], c.clone().add(u).setX(c.x + x)]; }
    if (view.mode === 'look') { const { c, w, h: H, ry, n } = a < 0.9 && view.at_.tall ? { ...view.at_, ...view.at_.tall } : view.at_, d = view.at_.d || fit((n && a < 0.9 ? Math.min(w, H * 0.95) : w) * 1.12, H * 1.12); const o = orbit(c, c.clone().add((n || view.at_.dir ? V(...(n || (a < 0.9 && view.at_.dirT) || view.at_.dir)).normalize() : V(Math.sin(ry) * 0.42, 0.9, Math.cos(ry) * 0.42)).multiplyScalar(d))); o[0].z = Math.max(o[0].z, -6.4); return o; } // 奥の本棚やベッドにめりこまない所まで
    if (view.who) { // タップした子がまんなか。大きくするほど、顔のほうへ寄る
      const r = D[view.who].root, b = r.userData.base, k = SMOOTH(clamp((view.zoom - 1) / 1.1, 0, 1)), tl = D[view.who].tall, y0 = b.y + (TALL[view.who] * tl * r.scale.y) / 2 + (innerHeight < 520 ? 0.5 : 0.32), t = V(b.x, y0 + (view.hy - y0) * k, b.z), d = (fit(3.4, NEAR()) * (0.25 + 0.75 * tl)) / view.zoom, y = view.yaw + view.sx, p = (a < 0.9 ? 0.21 : 0.1665) + view.pitch + view.sy;
      return [V(t.x + Math.sin(y) * Math.cos(p) * d, t.y + Math.sin(p) * d, t.z + Math.cos(y) * Math.cos(p) * d), t]; }
    const tall = a < 0.9, t = V(tall ? -0.25 : 0.54, tall ? 1.9 : 1.85, 0.2), d = fit(tall ? 7.5 : 12.6, 8.8) / view.zoom, y = view.yaw + view.sx, p = (tall ? 0.34 : 0.1665) + view.pitch + view.sy;
    if (tall) t.y += started ? 1.0 : -1.5; t.x += view.px; return [V(t.x + Math.sin(y) * Math.cos(p) * d, t.y + Math.sin(p) * d, t.z + Math.cos(y) * Math.cos(p) * d), t];
  };
  // ピント：ふだんはふたりのあたり。さわった物があれば、しばらくそこに合わせる
  const SMOOTH = (x) => x * x * (3 - 2 * x);
  const fc = { at: null, t: 0, d: 13 }, fv = V(0, 0, 0); const focusOn = (o, sec = 2.8) => { fc.at = o; fc.t = sec; };
  const focus = (dt) => { fc.t -= dt; if (fc.t < 0) fc.at = null; cam.getWorldDirection(tmp); let w; if (fc.at) { fc.at.getWorldPosition(fv); fv.y += 0.5; w = fv; } else w = view.who ? fv.copy(D[view.who].root.position).setY(view.hy) : view.mode === 'home' ? fv.copy(raki.root.position).lerp(nyamu.root.position, 0.5).setY(1.7) : ct; const d = demo.cuts ? Math.max(1, ct.distanceTo(cam.position) - demo.near()) : (view.mode === 'look' && view.at_.far) || Math.max(1, w.clone().sub(cam.position).dot(tmp) + (view.mode === 'home' && !view.who && !fc.at ? 0.7 : 0)); fc.d += (d - fc.d) * (first ? 1 : 1 - Math.exp(-dt * 4.5)); post.dof.focus = fc.d; post.dof.k += ((view.mode === 'read' ? 0.012 : 0.034) - post.dof.k) * (1 - Math.exp(-dt * 4)); };
  const turnBy = (dx, dy) => { const [Y, P0, P1] = ROT[view.mode], h = view.mode === 'home', a = h ? 'ty' : 'tox', b = h ? 'tp' : 'toy', lim = (v, d, lo, hi) => { const n = v + d; return n < lo || n > hi ? clamp(v + d * 0.25, lo - 0.08, hi + 0.08) : n; }; view[a] = lim(view[a], dx, -Y, Y); view[b] = lim(view[b], dy, P0, P1); };
  // 平らな物を、上からのぞきこむ。w・h は見せたい大きさ
  const lookAt = (o, w, h, off = [0, 0]) => { const ry = o.rotation.y + (o.parent === S ? 0 : o.parent.rotation.y), c = o.getWorldPosition(V(0, 0, 0)).add(V(off[0], 0.05, off[1]).applyAxisAngle(V(0, 1, 0), ry)); if (view.mode === 'look') return go('home'); view.at_ = { c, w, h, ry }; go('look'); };
  const lookWall = ({ at, ...o }) => { if (view.mode === 'look') return go('home'); view.at_ = { c: V(...at), ...o }; go('look'); }; // かべや棚を、正面から見に行く
  let peek = null; // 本だなで、少し前に出している本
  // ふたりのどちらかをタップすると、その子を画面のまんなかに。もう一度広く見るには「もどる」か、何もない所をタップ
  const WHO = { raki: 'raki', raki_head: 'raki', belt: 'raki', nyamu: 'nyamu', nyamu_head: 'nyamu', paw: 'nyamu', bell: 'nyamu', tail: 'nyamu' }, TALL = { raki: 3.692, nyamu: 3.498 }, NEAR = () => (innerHeight < 520 ? 6.6 : 6.2);
  const center = (w) => { if (view.mode !== 'home') go('home'); if (view.who === w) return; if (!view.who) view.tz = clamp((view.tz * NEAR()) / 8.8, 1, 2.6); view.who = w; view.hy = headPos(w).y; focusOn(null); $('#back').hidden = false; $('#hint').hidden = true; };
  function go(mode) { if (view.mode === mode && !view.who) return; if (view.who) { view.who = null; view.tz = 1; } view.mode = mode; view.tox = view.toy = view.vy = view.vp = 0; focusOn(null); if (mode === 'home' || mode === 'pc') peek = null; view.rz = 1; view.rx = view.ry = 0; $('#reader').hidden = mode !== 'read'; $('#back').textContent = mode === 'read' ? '← 本をしまう' : '← もどる'; $('#back').hidden = mode === 'home'; $('#hint').hidden = true; $('#toast').classList.remove('on'); if (mode === 'home') os.sel = -1; os.labels = mode === 'pc'; os.dirty = true; }
  const post = new Post(R, matchMedia('(pointer: coarse)').matches ? { samples: 2, taps: 32 } : { samples: 4, taps: 64 }), dbs = new THREE.Vector2();
  const resize = () => { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); R.getDrawingBufferSize(dbs); post.size(dbs.x, dbs.y); cam.aspect = w / h; cam.updateProjectionMatrix(); first = true; }; addEventListener('resize', resize); resize();

  /* ---------- 星形のデジタルペット ---------- */
  const PET = { food: 3, love: 3, act: '', at: 0, t: 0, call: 60 };
  try { Object.assign(PET, JSON.parse(localStorage.getItem('rakimo-pet') || '{}'), { act: '', at: 0 }); } catch {}
  const BODY = { a: ['......XX....', '.....X..X...', '......X.....', '...XXXXXX...', '..X......X..', '.X........X.', '.X.X....X.X.', '.X........X.', '.X..XXXX..X.', '..X......X..', '...XXXXXX...'], b: ['............', '......XX....', '.....X..X...', '......X.....', '..XXXXXXXX..', '.X........X.', 'X..X....X..X', 'X..........X', 'X...XXXX...X', '.X........X.', '..XXXXXXXX..'], happy: ['.....XX.....', '....X..X....', '.....X......', '...XXXXXX...', '..X......X..', '.X.X....X.X.', '.XX.X..X.XX.', '.X........X.', '.X..XXXX..X.', '..X..XX..X..', '...XXXXXX...'], sad: ['............', '.......X....', '......X.X...', '......X.....', '..XXXXXXXX..', '.X........X.', 'X.XX....XX.X', 'X..........X', 'X....XX....X', '.X..X..X..X.', '..XXXXXXXX..'] };
  const petDraw = () => {
    const x = petC.getContext('2d'), k = '#2d4a35'; x.fillStyle = '#a9c9a0'; x.fillRect(0, 0, 128, 128); const px = (r, X, Y, s = 6) => { x.fillStyle = k; r.forEach((l, j) => [...l].forEach((c, i) => c === 'X' && x.fillRect(X + i * s, Y + j * s, s, s))); };
    const low = PET.food < 1 || PET.love < 1, f = PET.act ? 'happy' : low ? 'sad' : Math.floor(PET.t * 1.6) % 2 ? 'a' : 'b', hop = PET.act === 'love' ? Math.abs(Math.sin(PET.at * 9)) * 8 : 0; px(BODY[f], 28 + Math.round(Math.sin(PET.t * 0.5) * 2) * 4, 44 - hop);
    const H = ['.X.X.', 'XXXXX', '.XXX.', '..X..'], N = ['..X..', '.XXX.', 'XXXXX', 'XXXXX']; for (let i = 0; i < 3; i++) { if (i < Math.ceil(PET.love)) px(H, 70 + i * 18, 6, 3); if (i < Math.ceil(PET.food)) px(N, 6 + i * 18, 6, 3); }
    if (PET.act === 'food') px(N, 6 + Math.min(16, PET.at * 14), 84, 5); if (PET.act === 'love') px(H, 100, 34 - PET.at * 8, 4); if (low && Math.floor(PET.t * 3) % 2) px(['X', 'X', 'X', '.', 'X'], 110, 40, 5); petTex.needsUpdate = true;
  };

  /* ---------- パソコンから呼ばれるもの ---------- */
  Object.assign(os.hooks, {
    ready: () => { if (wantApp >= 0) { const i = wantApp; wantApp = -1; os.launch(i); } }, app: (i) => { if (demo.on) return; const m = [['raki', 'music'], ['raki', 'paint'], null, ['nyamu', 'app'], ['raki', 'poke1'], null][i]; if (m) say(...m); },
    beat: () => { raki.spring.v += 2.2; nyamu.spring.v += 2.2; }, cheer: () => { raki.play('cheer'); nyamu.play('jump'); spark(headPos('raki')); },
    gameStart: () => say('raki', 'game'), gameEnd: (n) => (n >= 12 ? duet([['raki', 'win'], ['nyamu', 'win']]) : duet([['raki', 'dizzy'], ['nyamu', 'app']])),
    mail: (i) => { if (i === 2) say('raki', 'poke2'); if (i === 1) say('nyamu', 'poke2'); }, secret: () => duet([['raki', 'secret'], ['nyamu', 'secret']]),
    talk: async (a, log) => { saySeq++; const my = saySeq; for (const [w, id] of a) { if (my !== saySeq) return; log(w, lines[w][id]); if (!(await say(w, id, { keep: true }))) return; } },
    credits: () => $('#about').showModal(), hello: () => { go('home'); hello(); }, home: () => go('home'),
  });
  let wantApp = -1; const openApp = (i) => { go('pc'); if (os.state === 'on') setTimeout(() => os.state === 'on' && os.launch(i), 700); else { wantApp = i; if (os.state === 'off') os.boot(); } };
  const hello = () => { spark(headPos('raki'), 34); return duet([['raki', 'hello'], ['nyamu', 'hello']]); };

  /* ---------- タップしたときの反応 ---------- */
  const n = {}, turn = (k, m) => (n[k] = ((n[k] ?? -1) + 1) % m); let lampOn = true, ballV = 0, cdV = 0, wob = new Map(), hits = [], phoneT = 0, modemT = 0, spkT = 0;
  const wobble = (o, k = 1) => wob.set(o, { t: 0, k }); const setLamp = (on) => { lampOn = on; const u = lamp.userData; u.inner.material.color.set(on ? '#ffd58c' : '#6a5a90'); u.bulb.material.color.set(on ? '#fffbea' : '#8d83ad'); u.gl.visible = on; };
  const reboot = async () => { sfx.pop(); say('raki', 'reboot', { at: [[1.42, () => { sfx.click(); sfx.glitch(); spark(headPos('raki'), 26); os.boot(); }]] }); };
  let pagI = 0, pagT = 0, shot = 0, dev = 1, capV = 0, camV = 0, camLed = 0, handV = 0, lavaI = 0; const hop = new Map(), bgm = () => { audio.bgm = !audio.bgm; if (audio.bgm && !audio.volume) audio.volume = 0.3; sfx.click(); spkT = 1; showVol(); toast(audio.bgm ? '♪ ' + SONG : '♪ BGM オフ'); }, showVol = () => { const v = audio.bgm ? Math.round(audio.volume * 100) : 0; $('#vol input').value = v; $('#vol output').textContent = v ? v + '%' : 'オフ'; };
  // ちびキャラ：らきもたんから順に、ぽんっ
  let chibi = false; const turnChibi = (on) => { chibi = on; $('#chibi').setAttribute('aria-pressed', String(on)); if (view.mode !== 'home') go('home'); [raki, nyamu].forEach((d, i) => setTimeout(() => { d.chibi = +chibi; sfx.puff(); spark(headPos(d.name), 30); }, i * 240)); const id = on ? 'chibi' : 'big'; duet([['raki', id], ['nyamu', id]]); };
  const TAP = {
    raki: () => { // つつきすぎると目がまわる
      hits = hits.filter((t) => time - t < 5); hits.push(time); sfx.pop(); spark(headPos('raki'), 12); if (hits.length >= 5) { hits = []; sfx.glitch(); return duet([['raki', 'dizzy'], ['raki', 'poke2'], ['nyamu', 'tsukkomi']]); }
      turn('raki', 2) ? duet([['raki', 'poke2'], ['nyamu', 'tsukkomi']]) : say('raki', 'poke1'); },
    raki_head: () => { sfx.squish(); hits.push(time); if (hits.filter((t) => time - t < 5).length >= 5) return TAP.raki(); say('raki', 'head'); spark(headPos('raki'), 10, 0.6); },
    belt: reboot, nyamu: () => { sfx.pop(); spark(headPos('nyamu'), 12); const k = turn('nyamu', 3); k === 0 ? say('nyamu', 'poke1') : k === 1 ? say('nyamu', 'poke2') : say('nyamu', 'coord'); },
    nyamu_head: () => { sfx.squish(); say('nyamu', 'head'); spark(headPos('nyamu'), 10, 0.6); }, paw: () => { sfx.squish(); say('nyamu', 'paw'); }, bell: () => { sfx.bell(); nyamu.spring.v += 6; say('nyamu', 'bell'); }, tail: () => { sfx.pop(); say('nyamu', 'tail'); },
    screen: () => { go('pc'); if (os.state === 'off') os.boot(); else sfx.click(); }, power: () => { os.toggle(); }, keys: () => { sfx.key(); keys.userData.press(6); if (turn('keys', 3) === 0) say('raki', 'pc'); },
    mouse: () => { sfx.click(); wobble(mouse.userData.mouse); go('pc'); if (os.state === 'off') os.boot(); }, globe: () => { sfx.snow(); globe.userData.shake(); wobble(globe, 1.2); blizzard = 7; duet([['raki', 'snow'], ['nyamu', 'snow']]); },
    modem: () => { sfx.modem(); modemT = 2.6; wobble(modem, 0.5); setTimeout(() => say('raki', 'modem'), 2300); }, speaker: () => { bgm(); wobble(spL); wobble(spR); },
    pad: () => { sfx.ufo(); ballV = 16; wobble(ufo, 0.7); if (os.app?.shower && os.app.mode === 'play') os.app.shower(); else say('raki', 'pad'); }, pet: () => { if (view.mode !== 'pet') { go('pet'); sfx.petHappy(); say(turn('pet', 2) ? 'nyamu' : 'raki', 'pet'); } else { wobble(pet, 0.6); petTap('love'); } }, petL: () => (view.mode === 'pet' ? petTap('food') : TAP.pet()), petR: () => (view.mode === 'pet' ? petTap('love') : TAP.pet()),
    phone: () => { sfx.phone(); phoneT = 1; wobble(phone, 0.8); setTimeout(() => say('raki', 'phone'), 850); }, cd: () => { sfx.cd(); cdV = 22; toast('きゅいーん'); }, lamp: () => { sfx.lamp(); setLamp(!lampOn); wobble(lamp, 0.25); say('raki', 'lamp'); }, spread: () => { sfx.page(); lookAt(gd.spread, 3.4, 2.3); seeBook([gd.spread]); }, mag: (o) => { sfx.page(); lookAt(o, 1.8, 2.4); seeBook([o]); }, purikura: () => { sfx.pop(); lookAt(gd.purikura, 1.8, 1.25); }, photo: () => { sfx.pop(); lookAt(gd.photos, 2.1, 1.7, [0, 0.12]); }, live: () => TAP.photo(), card: () => { sfx.star(); lookAt(gd.cards, 2.0, 1.5); if (view.mode === 'look') toast('キラカード！ かたむけると 光るよ'); }, single: () => { sfx.cd(); lookAt(gd.singles, 2.3, 2.1); if (view.mode === 'look') toast('8センチCD。まよなかチャット は 名曲'); },
    mdp: () => { bgm(); wobble(gd.player, 0.3); }, md: () => { sfx.click(); wobble(gd.mds, 0.4); toast('74分 ぜんぶ らきもたんの オルゴール'); }, pen: () => { sfx.pop(); wobble(gd.pens, 0.3); toast('ラメ入りペン。きらきらの きもち'); }, candy: () => { sfx.fizz(); wobble(gd.candy, 0.6); raki.play('cheer'); toast('しゅわっ。64つぶ ぜんぶ おなじ味'); }, capsule: () => { sfx.pop(); capV = 9; toast('ころころ…　星のおもちゃ、あたり！'); },
    camera: () => { if (shot > 0) return; sfx.shutter(); camV = 14; raki.feel('happy', 'laugh', 2.2); nyamu.feel('happy', 'laugh', 2.2); raki.play('cheer'); nyamu.play('cheer'); shot = 0.42; }, webcam: () => { sfx.click(); wobble(gd.webcam, 0.5); camLed = 2.5; toast('ウェブカメラ。30万画素で 見つめてる'); }, note: () => { sfx.page(); toast(['パスワードは ひみつ。アホ毛の むき', '23時になったら ネットに つなぐ', 'バグではない。仕様です'][turn('note', 3)]); },
    plant: (o) => { sfx.page(); wobble(o, 0.5); toast(['葉っぱ、つやつや。お水は 週に1回', 'ゼリーの つぶで そだつのです', 'とげに ちゅうい。花が さいた！'][o === gd.cactus ? 2 : turn('plant', 2)]); },
    book: (o) => { sfx.page(); peek = o; const g = o.parent, u = g.userData, R2 = g === gd.shelf2, up = V(0, 1, 0), turnY = (v) => V(...v).applyAxisAngle(up, g.rotation.y).toArray(), mid = g.localToWorld(V(u.w / 2, 1.04, 0.72)), one = g.localToWorld(V(clamp(o.position.x + o.userData.t / 2, 1, Math.max(1, u.w - 1)), 1.04, 0.72)); view.at_ = { c: mid, w: u.w + 0.5, h: 2.75, dir: turnY(R2 ? [-0.3, 0.62, 1] : [-0.2, 0.64, 1]), dirT: turnY([-0.12, 0.95, 1]), tall: { c: one, w: 2.3, h: 3 } }; go('look'); seeBook(g.children, o); if (turn('pick', 3) === 0) say('raki', 'bk_pick'); },
    stand: (o) => { sfx.page(); view.at_ = { c: o.position.clone().add(V(0, 0.55, 0.5)), w: 2.6, h: 2.1, dir: [o === bkL ? 0.25 : -0.25, 0.42, 1], dirT: [0, 0.7, 1], stand: o }; go('look'); toast('スピーカーの 台に なっている 本'); }, box1: () => { sfx.open(); openApp(2); }, box2: () => { sfx.star(); wobble(gd.box2, 0.3); toast('ドットすいぞくかん。くらげが 4色'); },
    spindle: () => { sfx.cd(); wobble(gd.spindle, 0.3); toast('CD-R 50枚入り。のこり 17枚'); }, clock: () => { sfx.petBeep(); wobble(gd.clock, 0.4); const d = new Date(); toast(`いま ${d.getHours()}時${d.getMinutes()}分`); }, lava: () => { sfx.fizz(); lavaI = (lavaI + 1) % goods.LAVA.length; gd.lava.userData.boost = 3; }, handy: () => { sfx.petHappy(); wobble(gd.handy, 0.4); handV = 12; toast('ねこが ずっと 走ってる ゲーム'); }, dot: (o) => { sfx.star(); wobble(o, 1); hop.set(o, { t: 0, y: o.position.y }); },
    teleca: () => { sfx.pop(); lookAt(gd.teleca, 2.2, 1.6); if (view.mode === 'look') toast('テレホンカード。50度ぶん まるごと あります'); }, prof: () => { sfx.page(); lookAt(gd.prof, 1.8, 2.4); seeBook([gd.prof]); }, headphone: () => { bgm(); wobble(gd.phones, 0.4); }, cart: () => { sfx.star(); wobble(gd.carts, 0.4); toast('カセットは ふーってしない。やさしく ふく'); },
    pager: () => { sfx.petBeep(); wobble(gd.pager, 0.8); pagI = (pagI + 1) % goods.PAGES.length; gd.pager.userData.draw(pagI); pagT = 3; const [a, b] = goods.PAGES[pagI]; toast(`${a} ＝ ${b}`); },
    // 奥の部屋
    plush: (o) => { sfx.squish(); hop.set(o, { t: 0, y: hop.get(o)?.y ?? o.position.y }); focusOn(o, 1.7); toast({ pl_star: 'にじの ほしくん。ねがいごと うけつけ中', pl_cat: 'とらねこの しまちゃん。おひるね 名人', pl_cloud: 'くもの もくもく。中みは わたあめ？', pl_crt: 'ブラウンかん。むかしの テレビの 子' }[o.userData.id]); const k = turn('plush', 5); if (k === 0) say('raki', 'plush'); else if (k === 2) say('nyamu', 'plush'); },
    hang: (o) => { sfx.bell(); o.userData.spin = 9; }, sky: (o) => { sfx.page(); lookWall(o.userData.view); setTimeout(() => { if (view.mode !== 'look') return; sfx.star(); room.userData.shoot(...(cam.aspect < 0.9 ? [-10.5, 7.8] : [-3])); (turn('sky', 2) ? say('nyamu', 'star') : duet([['raki', 'star'], ['nyamu', 'star']])); }, 1100); }, tree: (o) => { sfx.snow(); lookWall(o.userData.view); say('raki', 'tree'); },
    posterR: (o) => { sfx.page(); lookWall(o.userData.view); say('raki', 'poster'); }, posterN: (o) => { sfx.page(); lookWall(o.userData.view); say('nyamu', 'poster'); }, cal: (o) => { sfx.page(); lookWall(o.userData.view); toast('1999年12月。24日と 31日に まる！'); }, cork: (o) => { sfx.pop(); lookWall(o.userData.view); toast('おもいで ボード。しゃしんが いっぱい'); }, frames: (o) => { sfx.pop(); lookWall(o.userData.view); toast('ドット絵の 夕やけ。いつか 行きたい 海'); }, gift: (o) => { sfx.squish(); lookWall(o.userData.view); toast('くまさん「メリークリスマス！」'); },
    shelf: (o) => { sfx.page(); lookWall(o.userData.view); view.at_.room = true; toast('1さつ 光ってる本が あるみたい。もういちど タップしてみて'); say('nyamu', 'book'); }, bed: (o) => { sfx.squish(); lookWall(o.userData.view); turn('bed', 2) ? say('nyamu', 'bed') : say('raki', 'bed'); },
    tv: (o) => { if (view.mode !== 'look') { sfx.click(); lookWall(o.userData.view); view.at_.tv = true; toast('画面を タップで チャンネルが かわるよ'); return; } const c = room.userData.tvNext(); sfx.lamp(); if (c === 3) { sfx.fizz(); say('raki', 'tv'); } else toast(['3チャンネル　夕やけと ハート', '12チャンネル　ほうそう おわり。おやすみなさい', '8チャンネル　ねこ ずっと 走ってる'][c]); },
    mug: () => { sfx.pop(); wobble(mug); toast('えんぴつ立て。のみものは こぼすから だめ'); }, floppy: () => { sfx.click(); toast('1.44MB の ゆめが つまってる'); },
  };
  const petTap = (k) => { (k === 'food' ? pet.userData.L : pet.userData.R).userData.push = 0.15; PET.act = k; PET.at = 0; PET[k] = Math.min(3, PET[k] + 1); PET.call = 60; try { localStorage.setItem('rakimo-pet', JSON.stringify({ food: PET.food, love: PET.love })); } catch {} if (k === 'food') { sfx.petEat(); if (!audio.speaking) turn('food', 2) ? say('nyamu', 'pet') : say('raki', 'food'); } else sfx.petHappy(); };
  let toastT; function toast(s, ms = 1700) { if (demo.on) return; const e = $('#toast'); e.textContent = s.replace(/。(?=[^」）]|$)/g, '　').replace(/、/g, ' ').trim(); e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms); }

  /* ---------- 本：1 回目のタップで近づいて、もう 1 回で手に取ってひらく ---------- */
  const keep = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const done = new Set(keep('rakimo-books', []).filter((k) => BOOKS[k])), stat = keep('rakimo-stat', { n: {}, first: Date.now() }), visits = keep('rakimo-visits', 0) + 1, ALL = Object.keys(BOOKS).length; save('rakimo-visits', visits); save('rakimo-stat', stat);
  const count = (k) => { stat.n[k] = (stat.n[k] || 0) + 1; save('rakimo-stat', stat); };
  const seeBook = (list, o = list[0]) => { if (view.mode !== 'look') return; const id = o.userData.bk; view.at_.bk = new Set(list); if (!BOOKS[id]) return; toast(`「${BOOKS[id].title}」　もういちど タップで ひらくよ`, 5000); reader.load(id); };
  let aloud = false, lastK = -1, after = null, shutSoon = false, cheerAll = false; const hush = () => { saySeq++; aloud = false; stopVoice(); raki.expT = Math.min(raki.expT, 0.2); };
  const readAloud = async (id) => { if (demo.on) return; const my = ++saySeq; bubble.className = ''; bubbleWho = null; aloud = true; raki.feel('open', 'smile', 20); raki.play('nod'); await playVoice('raki', id); if (my === saySeq) { aloud = false; raki.expT = Math.min(raki.expT, 0.4); } };
  const VOICE = { tel: 'nyamu', coord: 'nyamu', chat: 'nyamu', indent: 'nyamu', class: 'nyamu' };
  const reader = new Reader(S, {
    icons, sfx, chime, say, toast, painting, stat, read: readAloud, spine: goods.spineOf, visits: () => visits, photo: () => liveC, launch: (i) => { after = () => openApp(i); reader.close(); }, reboot,
    feel: (w, e, m, t = 2.4) => D[w].feel(e, m, t), play: (w, a) => D[w].play(a), spark: (n = 40) => { for (const x of [-1.2, 0, 1.2]) spark(reader.home.p.clone().add(V(x, 0.7, 0.35)), n / 3, 1.2); }, keep, save,
    opened: (id) => { if (demo.on) return; lastK = -1; const n = done.size; done.add(id); save('rakimo-books', [...done]); cheerAll = done.size === ALL && n < ALL; $('#pg').textContent = BOOKS[id].title; if (id !== 'tale') setTimeout(() => reader.on && reader.id === id && say(VOICE[id] || 'raki', 'bk_' + id), 420); },
    ready: () => { if (shutSoon) { shutSoon = false; reader.close(); } }, leaving: () => { if (after) return go('home'); view.at_ ? go('look') : go('home'); },
    closing: () => { if (aloud) hush(); }, closed: () => { const f = after; after = null; if (f) return f(); if (cheerAll) { cheerAll = false; spark(headPos('raki'), 40); sfx.star(); say('raki', 'bk_found'); } else toast(`よんだ本　${done.size} / ${ALL}さつ`); },
    page: (r) => { if (r.k !== lastK) { if (aloud) hush(); lastK = r.k; } const n = r.single ? r.k * 2 + (r.side === 'R' ? 2 : 1) : r.k + 1, N = r.single ? r.N * 2 : r.N; $('#pg').textContent = `${n} / ${N}`; $('#next').textContent = n === N ? 'とじる' : 'つぎ ▶'; $('#prev').textContent = n === 1 ? 'とじる' : '◀ まえ'; },
  });
  const srcOf = (o) => { // 手に取る前の、場所・むき・大きさ
    o.updateMatrixWorld(true); const u = o.userData, k = o.getWorldScale(V(1, 1, 1)).x, q = o.getWorldQuaternion(new THREE.Quaternion()), turnQ = (x, y) => q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, 0))), T2 = (BOOKS[u.bk].thick ?? 0.15) + 0.028, all = T2 + 0.028, hide = [o];
    if (u.D) return { p: o.localToWorld(V(u.t / 2 - (T2 / 2) * (u.t / all), u.h / 2, u.D / 2)), q: turnQ(0, Math.PI / 2), s: V((u.D * k) / 1.53, (u.h * k) / 2.32, (u.t * k) / all), hide };
    const [w, h, t, open] = u.size; return open ? { p: o.localToWorld(V(0, 0.03, 0)), q: turnQ(-Math.PI / 2, 0), s: V((w * k) / 1.5, (h * k) / 2.25, 1), hide, open } : { p: o.localToWorld(V(-w / 2, 0.02, 0)), q: turnQ(-Math.PI / 2, 0), s: V((w * k) / 1.53, (h * k) / 2.32, (t * k) / all), hide };
  };
  const openBook = (id, o, k = 0) => { if (reader.on || !BOOKS[id]) return; after = null; shutSoon = false; reader.single = !demo.on && cam.aspect < 0.95; peek = null; reader.home.p.y = chibi ? 1.67 : 2.02; /* ちびは頭が低いので、本も低く持つ */ reader.open(id, o.isObject3D ? srcOf(o) : o, k); go('read'); };
  const lookTap = (h) => { // 近づいて見ているときの、もう 1 回のタップ
    const a = view.at_, o = h?.o, id = o?.userData.bk; if (a.tv && h?.tap === 'tv') return TAP.tv(o); if (a.stand && o === a.stand) { wobble(o === bkL ? spL : spR, 1.4); sfx.bad(); return say('nyamu', 'bk_stand'); }
    if (a.room && h?.tap === 'shelf') return openBook('tale', { p: h.at, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 1.3, 0)), s: V(0.9, 0.9, 1), hide: [] });
    if (id && BOOKS[id] && a.bk) { if (a.bk.has(o)) return openBook(id, o, 2); view.mode = 'home'; return TAP[h.tap](o); } go('home'); };
  const shut = () => (view.mode !== 'read' ? go('home') : reader.phase === 'read' || reader.phase === 'swap' ? reader.close() : (shutSoon = true));
  $('#prev').onclick = () => reader.prev(); $('#next').onclick = () => reader.next();

  /* ---------- ゆび・マウス ---------- */
  const ray = new THREE.Raycaster(), pt = new THREE.Vector2(), ptr = new Map(); let drag = null, pinch = 0, onScreen = false;
  let hov = 0; const pick = (e) => { pt.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(pt, cam); const all = ray.intersectObjects(S.children, true).filter((h) => !h.object.isSprite); for (let h of all) { for (const q of all) if (q.object.userData.fig === h.object.userData.fig && q.object.userData.rank < h.object.userData.rank && q.distance < h.distance + (chibi ? 0.65 : 0.3)) h = q; /* 人形は、小さい所（ベルトのボタンなど）を先に採る。ちびは頭が大きいので、奥まで見る */ let o = h.object; while (o && !o.userData.tap) o = o.parent; return o ? { tap: o.userData.tap, uv: h.uv, o, at: h.point } : null; } return null; };
  const DOLL = new Set(Object.keys(WHO)), pageW = () => { const a = V(0, 0, 0).copy(reader.home.p).project(cam).x, b = V(1.5, 0, 0).add(reader.home.p).project(cam).x; return ((b - a) / 2) * innerWidth; };
  const readMove = (e) => { // 本を読んでいるときの、なぞる動き：めくる・（大きくしたとき）ずらす・まわりを少し回る
    if (!drag) { if (e.pointerType === 'mouse' && e.timeStamp - hov > 60 && (hov = e.timeStamp)) { const d = pick(e), h = reader.hit(ray); view_.style.cursor = h ? (reader.hot(h) ? 'pointer' : h.side === 'R' ? 'e-resize' : 'w-resize') : d && DOLL.has(d.tap) ? 'pointer' : 'default'; } return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, X = e.clientX - drag.sx, Y = e.clientY - drag.sy, s = Math.max(1, e.timeStamp - drag.time) / 1000; drag.x = e.clientX; drag.y = e.clientY; drag.time = e.timeStamp; drag.v = (drag.v || 0) * 0.6 + (dx / s) * 0.4;
    if (!drag.moved && Math.hypot(X, Y) > 9) { drag.moved = true; if (drag.rh && view.rz < 1.15 && !reader.single && Math.abs(X) > Math.abs(Y) && (drag.rh.side === 'R') === X < 0) { drag.flip = reader.grab(drag.rh.side); drag.pw = pageW() * 1.7; } } if (!drag.moved) return;
    if (drag.flip) { const q = -X / drag.pw; reader.drag(drag.rh.side === 'R' ? q : 1 + q); } else if (view.rz > 1.15) { view.rx = clamp(view.rx - (dx / innerWidth) * 2.4, -1, 1); view.ry = clamp(view.ry + (dy / innerHeight) * 2.4, -1, 1); } else if (!reader.single) turnBy(-dx * 0.0016, dy * 0.0014);
  };
  const readTap = (d, e) => { if (d.flip) return reader.drop(-(d.v || 0) / d.pw); const X = e.clientX - d.sx, Y = e.clientY - d.sy; if (d.moved) { if (reader.single && view.rz < 1.15 && Math.abs(X) > 40 && Math.abs(X) > Math.abs(Y)) X < 0 ? reader.next() : reader.prev(); return; }
    const x = e.clientX / innerWidth; if (d.rh) { const f = reader.hot(d.rh); if (f) return f(); return (reader.single ? x > 0.42 : d.rh.side === 'R') ? reader.next() : reader.prev(); } if (d.h && DOLL.has(d.h.tap)) { count(d.h.tap); return TAP[d.h.tap](d.h.o); } if (x > 0.8) reader.next(); else if (x < 0.2) reader.prev(); };
  const uvOS = (h) => [h.uv.x * 640, (1 - h.uv.y) * 480], view_ = $('#view');
  view_.addEventListener('pointerdown', (e) => {
    lastTouch = time; view_.setPointerCapture?.(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); drag = null; return; }
    const h = pick(e); if (view.mode === 'pc' && h?.tap === 'screen') { onScreen = true; os.showCursor = e.pointerType === 'mouse'; os.down(...uvOS(h)); return; } drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, h, time: e.timeStamp }; view.vy = view.vp = 0; if (view.mode === 'read') drag.rh = reader.hit(ray);
  });
  view_.addEventListener('pointermove', (e) => {
    raki.look = nyamu.look = { x: (e.clientX / innerWidth) * 2 - 1, y: -(e.clientY / innerHeight) * 2 + 1 }; if (ptr.has(e.pointerId)) ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (view.mode === 'home') view.tz = clamp(view.tz * (d / pinch), 0.85, 2.6); if (view.mode === 'read') view.rz = clamp(view.rz * (d / pinch), 1, 2.6); pinch = d; return; }
    if (view.mode === 'read') return readMove(e);
    if (view.mode === 'pc' && !drag) { const h = pick(e); if (h?.tap === 'screen') { os.showCursor = e.pointerType === 'mouse'; os.move(...uvOS(h), onScreen); } view_.style.cursor = h?.tap === 'screen' ? 'none' : 'pointer'; return; }
    if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 9) drag.moved = true; if (drag.moved) { view_.style.cursor = 'grabbing'; const q = Math.min(1, 900 / innerWidth + 0.35); turnBy(-dx * 0.0042 * q, dy * 0.003 * q); const s = Math.max(1, e.timeStamp - drag.time) / 1000; view.vy += (-dx * 0.0042 * q / s - view.vy) * 0.4; view.vp += (dy * 0.003 * q / s - view.vp) * 0.4; if (view.mode === 'home' && !view.who) view.px_ = clamp((view.px_ || 0) - dx * (cam.aspect < 0.9 ? 0.012 : 0.0012), -3.6, 5.6); } drag.time = e.timeStamp; return; }
    if (e.pointerType === 'mouse' && e.timeStamp - hov > 90 && (hov = e.timeStamp)) view_.style.cursor = pick(e) ? 'pointer' : 'grab';
  });
  const end = (e) => { ptr.delete(e.pointerId); if (onScreen) { onScreen = false; os.up(); return; } if (!drag) return; const d = drag; drag = null; if (view.mode === 'read') return e.type === 'pointercancel' ? d.flip && reader.drop(0) : readTap(d, e); if (e.timeStamp - d.time > 90) view.vy = view.vp = 0; if (d.moved) $('#hint').hidden = true; if (d.moved || e.type === 'pointercancel') return; const w = WHO[d.h?.tap]; if (w) center(w); if (view.mode === 'pc' && !['power', 'pad', 'keys', 'mouse'].includes(d.h?.tap)) return go('home'); if (view.mode === 'pet' && !['pet', 'petL', 'petR'].includes(d.h?.tap)) return go('home'); if (view.mode === 'look') return lookTap(d.h); if (!d.h) return go('home'); { $('#hint').hidden = true; count(d.h.tap); TAP[d.h.tap]?.(d.h.o); if (view.mode === 'home' && FOCUS[d.h.tap]) focusOn(FOCUS[d.h.tap]); } };
  view_.addEventListener('pointerup', end); view_.addEventListener('pointercancel', end); view_.addEventListener('wheel', (e) => { e.preventDefault(); if (view.mode === 'read') { if (view.rz < 1.05) { view.rx = clamp((e.clientX / innerWidth) * 2.6 - 1.3, -1, 1); view.ry = clamp(1.2 - (e.clientY / innerHeight) * 2.4, -1, 1); } view.rz = clamp(view.rz * Math.exp(-e.deltaY * 0.001), 1, 2.6); } if (view.mode === 'home') view.tz = clamp(view.tz * Math.exp(-e.deltaY * 0.001), 0.85, 2.6); }, { passive: false });
  const FOCUS = { globe, modem, lamp, mug, cd: cds, phone, pad: ufo, speaker: spL, floppy: stack, mdp: gd.player, md: gd.mds, pen: gd.pens, candy: gd.candy, capsule: gd.capsule, webcam: gd.webcam, box2: gd.box2, spindle: gd.spindle, clock: gd.clock, lava: gd.lava, handy: gd.handy, pager: gd.pager, headphone: gd.phones, cart: gd.carts };
  addEventListener('keydown', (e) => { if (view.mode === 'read' && !$('#about').open) { const f = { ArrowRight: 'next', PageDown: 'next', ArrowLeft: 'prev', PageUp: 'prev' }[e.key]; if (f) { e.preventDefault(); reader[f](); } return; } const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (k && !$('#about').open && !os.app) { e.preventDefault(); turnBy(k[0] * 0.09, k[1] * 0.06); } });
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  $('#back').onclick = () => { if (view.mode !== 'read') sfx.close(); shut(); }; $('#mute').onclick = () => { setMuted(!audio.muted); $('#mute').textContent = audio.muted ? '音 オフ' : '音 オン'; $('#mute').setAttribute('aria-pressed', String(audio.muted)); }; $('#info').onclick = () => $('#about').showModal(); $('#chibi').onclick = () => turnChibi(!chibi); $('#bgm').onclick = () => { sfx.click(); volume($('#vol').hidden); }; $('#vol input').oninput = (e) => { audio.volume = e.target.value / 100; audio.bgm = audio.volume > 0; showVol(); }; addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#about').open) shut(); }); document.addEventListener('visibilitychange', () => setHidden(document.hidden));
  const volume = (on) => { $('#vol').hidden = !on; $('#bgm').setAttribute('aria-expanded', String(on)); }; view_.addEventListener('pointerdown', () => volume(false)); addEventListener('pointerdown', wake, true);
  /* ---------- デモモード（録画用。台本は src/demo.js） ---------- */
  // 机の上を、いつもの形に戻す（デモの前とあと）
  const tidy = () => {
    saySeq++; stopVoice(); cast = null; bubble.className = ''; bubbleWho = null; aloud = false; $('#toast').classList.remove('on'); closeTale(); if (view.mode !== 'home' || view.who) go('home'); Object.assign(view, { ty: 0, tp: 0, tz: 1, px_: 0, vy: 0, vp: 0 }); peek = drag = null; ptr.clear(); onScreen = false; focusOn(null); $('#hint').hidden = true; volume(false);
    chibi = false; $('#chibi').setAttribute('aria-pressed', 'false'); for (const w in D) { const d = D[w]; small(d, 0); d.exp = d.act = null; d.expT = d.idleN = 0; d.idleT = 9; d.jx = 0; }
    os.app?.close?.(); os.app = os.full = null; os.menu = os.showCursor = os.labels = false; os.sel = wantApp = -1; if (os.state !== 'on') { os.state = 'on'; os.t = 0; } os.dirty = true; blizzard = 0; for (const q of ps) q.life = 0; for (const [o, q] of hop) o.position.y = q.y; hop.clear(); hits = []; first = true;
  };
  const small = (d, k) => { d.chibi = d.ck = k; d.cv = 0; d.grow(k); }, closeTale = () => { if (reader.on) { reader.seq++; reader.tw = []; reader.turn = null; after = null; shutSoon = cheerAll = false; if (reader.phase === 'load') { reader.on = false; reader.phase = 'off'; } else reader.done(); } if (view.mode === 'read') { view.mode = 'home'; $('#reader').hidden = true; } };
  const plush = []; S.traverse((o) => { if (o.userData.tap === 'plush') plush.push(o); }); let was = null;
  const demo = new Demo({
    cam, D, S, sfx, os, reader, PET, gd, screen, globe, pet, pad: ufo, cds, plush, headPos, voiceLen, say: (w, id) => { mine = true; say(w, id); mine = false; }, spark: (w, n, k) => spark(headPos(w), n, k), cutNow: () => { first = true; }, fit: (w, H) => { const h = Math.tan((cam.fov / 2) * (Math.PI / 180)); return Math.max(H / 2 / h, w / 2 / (h * cam.aspect)); },
    begin: () => { was = { lamp: lampOn, food: PET.food, love: PET.love }; tidy(); setLamp(false); PET.act = ''; PET.food = 1.4; PET.love = 2.4; PET.call = 999; dev = 1; }, end: () => { tidy(); reader.home.s = null; demo.cuts = null; if (was) { setLamp(true); PET.food = was.food; PET.love = was.love; PET.act = ''; PET.call = 60; } audio.dim = 1; if (view.mode === 'home') $('#back').hidden = true; },
    ready: (names) => Promise.all([reader.load('tale'), preload(names)]), dim: (k) => { audio.dim = k; }, song: seekBgm, songAt: bgmAt,
    lamp: (on) => { sfx.lamp(); setLamp(on); wobble(lamp, 0.25); }, lampHead: () => lamp.userData.bulb.getWorldPosition(V(0, 0, 0)).add(V(-0.1, 0.35, 0.3)), crown: (w) => headPos(w).add(V(0, D[w].crown - 0.34, 0.5)), paw: () => { const { hand, tap } = nyamu.arms[0]; return V(...tap.p).sub(hand.rest).applyMatrix4(hand.x.matrixWorld); }, chibi: (on) => { for (const w in D) small(D[w], +on); }, hop: (o) => { sfx.squish(); hop.set(o, { t: 0, y: hop.get(o)?.y ?? o.position.y }); },
    snow: () => { sfx.snow(); globe.userData.shake(); wobble(globe, 1.2); blizzard = 7.4; }, feed: () => { pet.userData.L.userData.push = 0.15; PET.act = 'food'; PET.at = 0; PET.food = 3; sfx.petEat(); }, star: () => room.userData.shoot(-3), snap: () => { sfx.shutter(); camV = 14; shot = 1e-6; },
    kick: (k) => { if (k === 'pad') { sfx.ufo(); ballV = 16; wobble(ufo, 0.7); } if (k === 'handy') { sfx.petHappy(); wobble(gd.handy, 0.4); handV = 12; } if (k === 'capsule') { sfx.pop(); capV = 9; } if (k === 'cd') { sfx.cd(); cdV = 22; } },
    openTale: () => { openBook('tale', { p: V(-1.2, 0.3, 6.4), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.2, 0, 0.5)), s: V(0.6, 0.6, 1), hide: [] }); reader.home.p.y = 1.5; reader.home.s = V(0.84, 0.84, 0.84); }, closeTale: () => { closeTale(); reader.home.s = null; }, book: (o) => reader.home.p.clone().add(V(...o)).toArray(),
  });
  // デモのときは、顔の前に来た四角・雪・きらきらを小さくして消す（顔がかくれないように）
  let faces = null; const faceV = V(0, 0, 0), faceH = V(0, 0, 0), offFace = (p) => { if (!faces) return 1; let k = 1; const d = faceV.copy(p).sub(cam.position).length(); for (const h of faces) { const l = faceH.copy(h).sub(cam.position).length(); if (d > l + 0.2) continue; const a = faceH.dot(faceV) / d; k = Math.min(k, clamp((Math.sqrt(Math.max(0, l * l - a * a)) - 0.5) / 0.3, 0, 1)); } return k; };
  let dusk = 0; const GAIN = LOOK.gain.value; // デモの始まりは、電気がつくまで部屋をもっと暗くする（0〜1）
  addEventListener('keydown', (e) => { if (!demo.on) return; e.stopImmediatePropagation(); if (e.key === 'Escape') demo.stop(); }, true);
  const start = (show) => { if (started) return; started = true; startAudio(); $('#title').classList.add('gone'); setTimeout(() => ($('#title').hidden = true), 700); $('#ui').hidden = false; lastTouch = time; if (show) demo.start(); else { os.boot(); setTimeout(hello, 1500); } setTimeout(() => preload(['raki_poke1', 'raki_poke2', 'raki_head', 'nyamu_poke1', 'nyamu_tsukkomi', 'raki_snow', 'nyamu_snow', 'raki_reboot']), 2500); if (!show) setTimeout(() => { if (view.mode === 'home' && !view.who && !demo.on) $('#hint').hidden = false; }, 9500); };
  $('#start').onclick = () => start(); $('#start').disabled = false; $('#start').textContent = 'でんげんを入れる'; $('#start2').hidden = false; $('#start2').onclick = () => start(true); $('#show').onclick = () => demo.start(); $('#show2').onclick = () => { $('#about').close(); demo.start(); }; if (Q.has('auto')) start();

  /* ---------- 毎コマ ---------- */
  let slow = 0, dpr = Math.min(devicePixelRatio, 2); const low = Math.min(dpr, Math.max(0.85, dpr * 0.6)), adapt = (raw) => { slow += ((raw > 0.2 ? 0.016 : raw) - slow) * 0.03; if (time > 4 && slow > 0.028 && dpr > low) { dpr = Math.max(low, dpr - 0.25); R.setPixelRatio(dpr); resize(); slow = 0.016; } };
  let last = performance.now(); const tmp = V(0, 0, 0);
  function frame(now) {
    const real = clamp((now - last) / 1000, 0, 0.25), dt = Math.min(0.05, real); if (!demo.on || demo.run) adapt((now - last) / 1000); last = now; time += dt; updateLevel(dt); updateBgm(dt, !started || (os.app instanceof Object && os.app.id === 0) || (reader.on && reader.id === 'midi'));
    if (demo.on) demo.update(real); if (os.update(dt)) osTex.needsUpdate = true; scrL.intensity += ((os.state === 'off' ? 0 : 4 + Math.sin(time * 9) * 0.3) - scrL.intensity) * Math.min(1, dt * 6); lampL.intensity += ((lampOn ? LAMP : 0) - lampL.intensity) * Math.min(1, dt * 12); sunAt.lerp(lampOn ? lampL.position : MOON, Math.min(1, dt * 9)); if (demo.night || dusk) { dusk += (demo.night - dusk) * Math.min(1, dt * 14); if (dusk < 0.002) dusk = 0; hemi.intensity = 0.7 * (1 - 0.55 * dusk); S.environmentIntensity = 0.55 * (1 - 0.5 * dusk); LOOK.gain.value = GAIN * (1 - 0.36 * dusk); } fill.intensity += ((lampOn ? 0.76 : 0.62) * (1 - 0.6 * dusk) - fill.intensity) * Math.min(1, dt * 8);
    const inBook = view.mode === 'read'; for (const w in D) D[w].poseBase = inBook ? 'peek' : 'stand'; if (inBook) { if (!demo.on) { raki.look = { x: 0.24, y: -0.8 }; nyamu.look = { x: -0.2, y: -0.8 }; } if (reader.phase === 'read') reader.single = !demo.on && cam.aspect < 0.95; } reader.update(dt); for (const b of stood) b.position.z += (b.userData.z0 + (peek === b ? 0.3 : 0) - b.position.z) * Math.min(1, dt * 9);
    play(demo.on ? real : dt); for (const w of ['raki', 'nyamu']) D[w].update(dt, { on: audio.speaking === w, level: audio.level, vowel: audio.mouth, shut: audio.shut });
    aoR.material.opacity = 1 - Math.min(0.7, (raki.root.position.y - RY) * 1.6); aoN.material.opacity = 1 - Math.min(0.7, nyamu.root.position.y * 1.6);
    keys.userData.update(dt); globe.userData.update(dt, time); ballV *= Math.exp(-dt * 1.1); ufo.userData.ball.rotation.x += ballV * dt; ufo.userData.ball.rotation.z += ballV * 0.6 * dt; const ub = 0.5 + Math.sin(time * 2.4) * 0.25 + Math.min(1.4, ballV * 0.12); ufo.userData.tip.material.emissiveIntensity = ub; ufo.userData.gl.material.opacity = ub * 0.5; cdV *= Math.exp(-dt * 0.8); cds.userData.top.rotation.y += (cdV + 0.15) * dt;
    modemT -= dt; modem.userData.leds.forEach((l, i) => { const on = modemT > 0 ? Math.sin(time * (31 + i * 13)) > 0 : i < 2 || Math.sin(time * (1.1 + i) + i * 2) > 0.2; l.material.color.copy(l.userData.c).multiplyScalar(on ? 1 : 0.25); }); for (const s of [spL, spR]) s.userData.cone.scale.setScalar(1 + audio.beat * 0.03);
    for (const [o, w] of wob) { w.t += dt; o.userData.rz ??= o.rotation.z; const a = Math.exp(-w.t * 4) * w.k; o.rotation.z = o.userData.rz + Math.sin(w.t * 26) * 0.11 * a; if (a < 0.01) { o.rotation.z = o.userData.rz; wob.delete(o); } }
    for (const b of [pet.userData.L, pet.userData.R]) { b.userData.push = Math.max(0, (b.userData.push || 0) - dt); b.position.z = 0.27 - (b.userData.push > 0 ? 0.03 : 0); }
    PET.t += dt; if (PET.act && (PET.at += dt) > 1.6) PET.act = ''; PET.food = Math.max(0, PET.food - dt / 70); PET.love = Math.max(0, PET.love - dt / 90); PET.call -= dt; if (started && PET.call < 0) { PET.call = 80; if (PET.food < 1 || PET.love < 1) { sfx.petBeep(); wobble(pet, 0.7); } } if (Math.floor(PET.t * 12) !== PET.f) { PET.f = Math.floor(PET.t * 12); petDraw(); }
    room.userData.update(dt, lampOn, view.mode === 'look' && !!view.at_?.n, view.mode === 'look' && !!view.at_?.far, 1 - 0.5 * dusk);
    // 雑貨の動き
    { const u = (k) => gd[k].userData, L = u('lava'), P = u('player'); L.boost = Math.max(0, L.boost - dt); L.U.t.value += dt * (0.8 + L.boost * 1.6); ['a', 'b', 'l'].forEach((k, i) => L.U[k].value.lerp(goods.LAVA[lavaI][i], 1 - Math.exp(-dt * 1.6)));
      P.disc.rotation.y -= dt * (audio.bgm ? 5 : 0); const f = Math.floor(time * 5); if (f !== gd.f) { gd.f = f; P.draw(audio.bgm, time); u('handy').draw(f); u('clock').draw(Math.floor(time) % 2); }
      capV *= Math.exp(-dt * 1.6); u('capsule').roll.rotation.z += capV * dt; camV *= Math.exp(-dt * 3); u('camera').wheel.rotation.y += camV * dt; handV *= Math.exp(-dt * 1.4); u('handy').wheel.rotation.y += handV * dt; pagT -= dt; u('pager').led.material.color.set(pagT > 0 && Math.floor(time * 7) % 2 ? '#ff5a6a' : '#5a1020'); camLed -= dt; u('webcam').led.material.color.set(camLed > 0 ? (Math.floor(time * 8) % 2 ? '#ff4a5a' : '#5a1020') : '#5dff7a'); const m = raki.look || { x: 0, y: 0 }, h = u('webcam').head; h.rotation.y += (0.1 + m.x * 0.55 - h.rotation.y) * Math.min(1, dt * 5); h.rotation.x += (0.12 - m.y * 0.3 - h.rotation.x) * Math.min(1, dt * 5);
      for (const [o, q] of hop) { q.t += dt; o.position.y = q.y + Math.max(0, Math.sin(q.t * 9)) * 0.28 * Math.exp(-q.t * 2.2); if (q.t > 2) { o.position.y = q.y; hop.delete(o); } } dev = Math.min(1, dev + dt * (demo.on ? 0.95 : 0.4)); u('photos').live.children.forEach((c) => c.material.map === liveT && c.material.color.setScalar(0.06 + 0.8 * dev)); }
    // つぶ
    blizzard -= dt; bz -= dt; if (blizzard > 0 && bz < 0) { bz = 0.035; const q = ps[pi++ % PN]; q.p.set(-7 + Math.random() * 16, 8.5, -2 + Math.random() * 7); q.v.set(-0.6 + Math.random() * 0.4, -1.8 - Math.random(), 0); q.life = q.max = 4.4; q.s = 0.06 + Math.random() * 0.08; q.g = 0; } if (started && Math.random() < dt * 1.3) { const w = Math.random() < 0.6 ? 'raki' : 'nyamu', q = ps[pi++ % PN]; q.p.copy(headPos(w)).add(V((Math.random() - 0.5) * 2.4, -1.2 + Math.random() * 1.6, 0.2)); q.v.set(0, 0.16, 0); q.life = q.max = 2.4; q.s = 0.06 + Math.random() * 0.05; q.g = 0; }
    faces = demo.on ? [headPos('raki'), headPos('nyamu')] : null; ps.forEach((q, i) => { if (q.life > 0) { q.life -= dt; q.v.y -= q.g * dt; q.p.addScaledVector(q.v, dt); q.a += dt * 2; if (q.p.y < 0.05) { q.p.y = 0.05; q.v.set(0, 0, 0); } } const s = q.life > 0 ? q.s * Math.min(1, q.life * 3, (q.max - q.life) * 6 + 0.1) * offFace(q.p) : 0; pg.setMatrixAt(i, m4.compose(q.p, qt.setFromEuler(eu.set(0, Math.sin(q.a) * 0.6, 0)), sc.setScalar(Math.max(s, 1e-5)))); }); pg.instanceMatrix.needsUpdate = true;
    // ひまなとき
    if (demo.on) lastTouch = time; if (started && view.mode === 'home' && !audio.speaking && time - lastTouch > 45) { lastTouch = time; turn('idle', 2) ? say('nyamu', 'idle') : say('raki', 'idle'); }
    // カメラ
    if (!drag) { // 手をはなしたあとも少しすべって、行きすぎたらそっと戻る
      if (Math.abs(view.vy) + Math.abs(view.vp) > 0.02) { turnBy(clamp(view.vy, -2.5, 2.5) * dt, clamp(view.vp, -1.5, 1.5) * dt); view.vy *= Math.exp(-dt * 4.5); view.vp *= Math.exp(-dt * 5.5); }
      const [Y, P0, P1] = ROT[view.mode], h = view.mode === 'home', q = 1 - Math.exp(-dt * 6), a = h ? 'ty' : 'tox', b = h ? 'tp' : 'toy'; view[a] += (clamp(view[a], -Y, Y) - view[a]) * q; view[b] += (clamp(view[b], P0, P1) - view[b]) * q; }
    if (!calm) { const m = raki.look || { x: 0, y: 0 }, w = view.mode === 'home' ? 1 : 0.5, q = 1 - Math.exp(-dt * 2.2), on = started && !drag ? 1 : 0.3; view.sx += ((Math.sin(time * 0.21) * 0.03 + m.x * 0.045) * w * on - view.sx) * q; view.sy += ((Math.sin(time * 0.16 + 1) * 0.008 - m.y * 0.018) * w * on - view.sy) * q; }
    if (view.who) view.hy += (headPos(view.who).y - view.hy) * (1 - Math.exp(-dt * 1.6));
    const k = first ? 1 : 1 - Math.exp(-dt * 7); view.ox += (view.tox - view.ox) * k; view.oy += (view.toy - view.oy) * k; view.yaw += (view.ty - view.yaw) * k; view.pitch += (view.tp - view.pitch) * k; view.zoom += (view.tz - view.zoom) * k; view.px += ((view.px_ || 0) - view.px) * k; const [p, t] = demo.cuts ? demo.aim() : aim(), kc = demo.cuts ? 1 : k; cp.lerp(p, kc); ct.lerp(t, kc); cam.position.copy(cp); cam.lookAt(ct);
    dust();
    const clear = (view.mode === 'read' && !demo.on) || (view.mode === 'look' && !!(view.at_.bk || view.at_.stand)); for (const { m, x, y, i, s } of drift) { const k = offFace(m.position); m.visible = !clear && k > 0.01; m.scale.setScalar(s * Math.max(k, 0.01)); m.position.y = y + Math.sin(time * 0.7 + i * 1.9) * 0.09; m.position.x = x + Math.sin(time * 0.43 + i) * 0.05; m.rotation.z = Math.sin(time * 0.5 + i * 2.3) * 0.12; }
    if (bubbleWho) { tmp.copy(headPos(bubbleWho)); tmp.y += D[bubbleWho].crown ?? 1.05; tmp.project(cam); const w = bubble.offsetWidth / 2 + 10, seen = Math.abs(tmp.x) < 1.05 && tmp.y > -0.9 && tmp.y < 1.25 && view.mode === 'home'; if (view.mode === 'read') { const side = bubbleWho === 'raki' ? -1 : 1, X = ((tmp.x + 1) / 2) * innerWidth, wide = cam.aspect > 1.05; bubble.style.left = clamp(wide ? X + side * (w + innerHeight * 0.1) : X, w, innerWidth - w) + 'px'; bubble.style.top = bubble.offsetHeight + (wide ? Math.max(66, innerHeight * 0.1) : 62) + 'px'; bubble.classList.add('far'); } else { const x = clamp(seen ? ((tmp.x + 1) / 2) * innerWidth : innerWidth / 2, w, innerWidth - w), b = $('#ui .left'), free = x - w > b.offsetLeft + b.offsetWidth && x + w < $('#ui .right').offsetLeft; bubble.style.left = x + 'px'; bubble.style.top = clamp(seen ? ((1 - tmp.y) / 2) * innerHeight : 0, bubble.offsetHeight + (free ? 10 : 66), innerHeight - 16) + 'px'; /* 上のボタンとぶつからなければ、顔にかからないように上まで使う */ bubble.classList.toggle('far', !seen); } }
    if (window.app?.lock) { const [a, b] = app.lock; cam.position.set(...a); cam.lookAt(...b); }
    focus(dt); first = false; if (demo.on) demo.after(cam);
    mirrorN++; if (mirror) { if (mirrorN % 2) mirror(); } else { R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = mirrorN % 3 === 1; } post.render(S, cam);
    // らきカメラ：いま見えているふたりを、机の上のインスタント写真に写す
    if (shot > 0 && (shot -= dt) <= 0) { const c = R.domElement, q = V(-1.75, 2.35, 2.5).project(cam), D = cam.position.distanceTo(V(-1.75, 2.35, 2.5)), s = Math.min(c.width, c.height, (5.1 / (2 * D * Math.tan((cam.fov * Math.PI) / 360))) * c.height), x0 = clamp(((q.x + 1) / 2) * c.width - s / 2, 0, c.width - s), y0 = clamp(((1 - q.y) / 2) * c.height - s / 2, 0, c.height - s); liveC.getContext('2d').drawImage(c, x0, y0, s, s, 0, 0, 320, 320); liveT.needsUpdate = true; dev = 0; const f = $('#flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); toast('ぱしゃ！ 写真ができるよ'); if (!demo.on) setTimeout(() => { if (view.mode === 'home') TAP.photo(); }, 900); }
  }
  setLamp(true); petDraw(); if (Q.has('pet')) go('pet'); R.setAnimationLoop(frame);
  if (Q.has('debug')) window.app = { TAP, sfx, playVoice, setHidden, os, view, go, D, PET, audio, R, S, cam, post, lights: { hemi, fill, lampL, scrL, rim, room }, say, demo, step: (sec) => { for (let i = 0; i < sec * 60; i++) { last = 0; frame(16.7); } last = performance.now(); } , reader, BOOKS, openBook, lookTap, shelves, props: { pc, keys, mouse, spL, spR, modem, globe, ufo, lamp, mug, cds, pet, phone, stack, loose, case_, desk, wires }, gd, LOOK, o: SLIM ? {} : { ...(await import('../tools/ortho.js')), ...(await import('../tools/turn.js')) } }; // 確認用の道具は公開用データには入れない
}
main().catch((e) => { console.error(e); $('#start').textContent = '読み込みに失敗しました'; $('#err').textContent = 'ページを開き直してみてください（' + e.message + '）'; });
