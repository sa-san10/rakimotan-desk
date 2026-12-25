// 仕上げ：ピントのボケ（DOF）・にじみ（ブルーム）・周りの暗さ・色の調整。three.js の追加部品は使わない
// ボケ：1) 奥行きから「ボケの大きさ」を出して半分の大きさの絵に入れる 2) うずまき状に集めて丸くぼかす 3) ピントの合った所は元の絵のまま重ねる
import * as THREE from 'three';
const VS = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export class Post {
  constructor(R, { samples = 4, taps = 60 } = {}) {
    this.R = R; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q);
    const rt = (n = 0) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: n, depthBuffer: n > 0 || n === -1 });
    this.main = rt(samples); this.main.depthBuffer = true; this.main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); this.half = rt(); this.blur = rt(); this.sharp = rt(); this.dof = { on: true, focus: 13, dead: 0.09, near: 0.65, k: 0.034, max: 0.019 }; this.down = [0, 1, 2, 3, 4].map(() => rt()); this.up = [0, 1, 2, 3].map(() => rt());
    const mat = (f, un, o = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 u;' + f, uniforms: un, depthTest: false, depthWrite: false, toneMapped: false, ...o });
    const T = 'uniform sampler2D t; uniform vec2 px; ', t = () => ({ t: { value: null }, px: { value: new THREE.Vector2() } });
    // ピントからのずれ：1 - ピントの距離 / その点の距離（奥は＋、手前は−）。dead までは くっきり
    const F = 'uniform sampler2D d; uniform vec4 fo; uniform vec4 nf; float coc(vec2 q){ float z = texture2D(d, q).r * 2. - 1.; z = 2. * nf.x * nf.y / (nf.y + nf.x - z * (nf.y - nf.x)); float c = 1. - fo.x / z; c = sign(c) * max(0., abs(c) - fo.y); return clamp(c * (c < 0. ? fo.z : 1.) * fo.w, -nf.z, nf.z); } ';
    const fu = { d: { value: this.main.depthTexture }, fo: { value: new THREE.Vector4() }, nf: { value: new THREE.Vector4() } }; this.fu = fu;
    this.cc = mat(T + F + `void main(){ vec3 c = vec3(0.); float w = 0., m = 1e3; for (int i = 0; i < 4; i++) { vec2 q = u + (vec2(float(i & 1), float(i >> 1)) - .5) * px; float k = coc(q); vec3 s = min(texture2D(t, q).rgb, vec3(14.)); float g = 1. / (1. + max(s.r, max(s.g, s.b)) * .15); c += s * g; w += g; m = min(m, k); } gl_FragColor = vec4(c / w, m * .5); }`, { ...t(), ...fu });
    this.bk = mat(T + `uniform float mr; void main(){ vec4 o = texture2D(t, u); float so = abs(o.a), tot = 1., nr = 0.; vec3 a = o.rgb; for (int i = 0; i < ${taps}; i++) { float f = float(i) + .5, r = sqrt(f / ${taps}.) * mr, g = f * 2.39996; vec4 s = texture2D(t, u + vec2(cos(g), sin(g)) * r * px); float z = abs(s.a); if (s.a > o.a) z = min(z, so * 1.6); float m = smoothstep(r - .8, r + .8, z); a += mix(a / tot, s.rgb, m); tot += 1.; if (s.a < -.6) nr += m; } gl_FragColor = vec4(a / tot, clamp(nr / ${taps}. * 3., 0., 1.)); }`, { ...t(), mr: { value: 8 } });
    this.mxd = mat(T + F + 'uniform sampler2D b; void main(){ vec4 a = vec4(0.); vec2 h = px * 2.3; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) a += texture2D(b, u + vec2(x, y) * h) * (2. - abs(float(x))) * (2. - abs(float(y))) / 16.; float k = max(smoothstep(.5, 2.2, abs(coc(u))), a.a); gl_FragColor = vec4(mix(texture2D(t, u).rgb, a.rgb, k), 1.); }', { ...t(), ...fu, b: { value: null } });
    this.pre = mat(T + 'vec3 g(vec2 o){ vec3 c = min(texture2D(t, u + o * px).rgb, vec3(6.)); float l = max(c.r, max(c.g, c.b)); return c * smoothstep(.95, 2., l); } void main(){ gl_FragColor = vec4((g(vec2(-1,-1)) + g(vec2(1,-1)) + g(vec2(-1,1)) + g(vec2(1,1))) * .25, 1.); }', t());
    this.dn = mat(T + 'void main(){ vec3 c = texture2D(t, u).rgb * .2; for (int i = 0; i < 4; i++) { float a = float(i) * 1.5708 + .785; c += texture2D(t, u + vec2(cos(a), sin(a)) * px * 1.6).rgb * .2; } gl_FragColor = vec4(c, 1.); }', t());
    this.mx = mat(T + 'uniform sampler2D b; void main(){ vec3 c = vec3(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { float w = (2. - abs(float(x))) * (2. - abs(float(y))) / 16.; c += texture2D(t, u + vec2(x, y) * px).rgb * w; } gl_FragColor = vec4(texture2D(b, u).rgb + c * .85, 1.); }', { ...t(), b: { value: null } });
    this.out = mat(`uniform sampler2D t, b; uniform float asp, sat;
      void main(){ vec3 c = texture2D(t, u).rgb + texture2D(b, u).rgb * .26; vec2 d = (u - vec2(.52, .54)) * vec2(min(asp, 1.8) / 1.78, 1.); c *= mix(1., .72, smoothstep(.36, .9, length(d)));
        c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, sat); c = mix(c * c * 1.5, c, .8); c = c * vec3(1.03, 1., .95) + vec3(.012, .008, .014);
        gl_FragColor = vec4(c, 1.); #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.; }`.replace('1.); #include', '1.);\n#include'), { t: { value: null }, b: { value: null }, asp: { value: 1 }, sat: { value: .95 } }, { toneMapped: true });
  }
  size(w, h) { this.main.setSize(w, h); this.sharp.setSize(w, h); this.half.setSize(w >> 1, h >> 1); this.blur.setSize(w >> 1, h >> 1); let a = w, b = h; this.down.forEach((r, i) => { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); r.setSize(a, b); this.up[i]?.setSize(a, b); }); this.out.uniforms.asp.value = w / h; }
  pass(m, src, dst) { if (m.uniforms.px) { m.uniforms.px.value.set(1 / src.width, 1 / src.height); } m.uniforms.t.value = src.texture; this.q.material = m; this.R.setRenderTarget(dst); this.R.render(this.s, this.cam); }
  render(S, cam) {
    const R = this.R; R.setRenderTarget(this.main); R.render(S, cam); let img = this.main; const D = this.dof;
    if (D.on) { const h = Math.min(this.main.height, this.main.width), m = D.max * h; this.fu.fo.value.set(D.focus, D.dead, D.near, D.k * h); this.fu.nf.value.set(cam.near, cam.far, m, 0); this.bk.uniforms.mr.value = m / 2; this.mxd.uniforms.b.value = this.blur.texture; this.pass(this.cc, this.main, this.half); this.pass(this.bk, this.half, this.blur); this.pass(this.mxd, this.main, this.sharp); img = this.sharp; }
    this.pass(this.pre, img, this.down[0]); for (let i = 1; i < 5; i++) this.pass(this.dn, this.down[i - 1], this.down[i]);
    let p = this.down[4]; for (let i = 3; i >= 0; i--) { this.mx.uniforms.b.value = this.down[i].texture; this.pass(this.mx, p, this.up[i]); p = this.up[i]; } this.out.uniforms.b.value = p.texture; this.pass(this.out, img, null);
  }
}
