// Nước trên mặt đường, phần vẽ. Một ảnh nhỏ nhìn từ trên xuống bám theo người chơi ghi địa thế lòng đường: cách mép vỉa hè bao xa (r), chỗ lún (g), vết bánh xe (b).
// Ảnh này vẽ từ đúng danh sách mà sim/surface.js dùng để tính, công thức ướt cũng chép từ đó, nên chỗ thấy vũng là chỗ bước vào sẽ ướt chân.
// Chỉ vẽ lại khi đã đi được mươi mét, không tốn gì ở các khung khác.
import * as THREE from 'three';
import { skyU } from './sky.js';
import { WET_AT, E0 } from '../sim/surface.js';

const SPAN = 150;
Object.assign(skyU, { uSoak: { value: new THREE.Vector4() }, uRoadF: { value: new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1) }, uRoadC: { value: new THREE.Vector4(0, 0, 1 / SPAN, 0) } });
skyU.uRoadF.value.needsUpdate = true;

// wetness: hàm mà world/materials.js gọi. gutterFlow: nước chảy dọc rãnh khi đang mưa. firstDrops: những chấm sẫm của mấy giọt đầu tiên.
export const WETNESS_GLSL = /* glsl */`
uniform vec4 uSoak, uRoadC; uniform sampler2D uRoadF;
${WET_AT}
vec4 roadAt(vec2 p) { vec2 q = (p - uRoadC.xy) * uRoadC.z; vec4 f = texture2D(uRoadF, q + 0.5); float on = step(max(abs(q.x), abs(q.y)), 0.49); return vec4((f.r - 0.5) * ${(E0 * 2).toFixed(1)}, f.g, f.b, on); }
vec2 wetness(vec3 p, vec4 oc, float hard, float asph, sampler2D nz) {
  if (uSoak.x < 0.004 && uSoak.z < 0.004) return vec2(0.0);
  vec4 rf = roadAt(p.xz); if (rf.w < 0.5) rf = vec4(asph > 0.5 ? 2.0 : -2.0, 0.15, 0.2, 0.0);
  float nomk = 1.0 - uNom, roof = clamp(oc.a * 1.5 + oc.b * 1.1, 0.0, 1.0) * nomk, tree = oc.g * nomk; // trời nồm thì trong hiên cũng đổ mồ hôi
  float n = texture2D(nz, p.xz * 0.045).r * 0.6 + texture2D(nz, p.xz * 0.19).g * 0.4;
  float low = texture2D(nz, p.xz * 0.023 + 0.21).r * 0.65 + texture2D(nz, p.xz * 0.11).g * 0.35;
  vec2 w = wetAt(uSoak, roof, tree, n, low, rf.x, rf.y, rf.z, hard);
  float drop = uSoak.w * (1.0 - smoothstep(0.1, 0.4, uSoak.x)); // mấy giọt đầu: chấm to bằng đồng xu, chưa thành mảng
  if (drop > 0.01) { float d = length(p - cameraPosition); if (d < 26.0) { float k = 0.0; for (int i = 0; i < 2; i++) { vec2 q = p.xz * (i == 0 ? 7.0 : 11.0) + float(i) * 3.7, id = floor(q); float h = hash12(id + float(i) * 17.0); vec2 c = 0.3 + 0.4 * vec2(fract(h * 31.0), fract(h * 57.0)); k = max(k, step(h, uSoak.x * 2.6) * smoothstep(0.26, 0.2, length(fract(q) - c))); } w.x = max(w.x, k * drop * (1.0 - roof) * (1.0 - 0.7 * tree) * smoothstep(26.0, 14.0, d) * 0.9); } }
  return w; }
vec2 gutterFlow(vec3 p, sampler2D nz) {
  if (uSoak.w < 0.05 || uSoak.x < 0.35) return vec2(0.0); vec4 f = roadAt(p.xz); float g = smoothstep(-0.05, 0.1, f.x) * (1.0 - smoothstep(0.3, 1.0, f.x)) * f.w; if (g < 0.02) return vec2(0.0);
  float s = 0.45; vec2 gr = vec2(roadAt(p.xz + vec2(s, 0.0)).x - roadAt(p.xz - vec2(s, 0.0)).x, roadAt(p.xz + vec2(0.0, s)).x - roadAt(p.xz - vec2(0.0, s)).x); float gl = length(gr); if (gl < 0.05) return vec2(0.0); gr /= gl; vec2 t = vec2(-gr.y, gr.x);
  float al = dot(p.xz, t), ac = dot(p.xz, gr); vec2 r = texture2D(nz, vec2(al * 0.22 - uTime * 0.16, ac * 1.7)).rg - 0.5, r2 = texture2D(nz, vec2(al * 0.61 - uTime * 0.37, ac * 2.9 + 0.3)).rg - 0.5;
  return (gr * (r.x + r2.x) * 0.3 + t * (r.y + r2.y) * 0.12) * g * uSoak.w; }`;

const VS = /* glsl */`attribute vec4 aSeg; attribute vec4 aRoad; uniform vec4 uC; varying vec2 vP; varying vec4 vS, vR;
  void main(){ vec2 d = aSeg.zw - aSeg.xy; float L = max(length(d), 1e-4); d /= L; float m = aRoad.x + (aRoad.w > 0.5 ? 0.0 : ${E0.toFixed(1)}); vec2 c = mix(aSeg.xy - d * m, aSeg.zw + d * m, position.x * 0.5 + 0.5) + vec2(-d.y, d.x) * m * position.y;
    vP = c; vS = aSeg; vR = aRoad; gl_Position = vec4((c - uC.xy) * uC.z * 2.0, 0.0, 1.0); }`;
// cùng công thức với track() và Ground.at()
export const FS = /* glsl */`varying vec2 vP; varying vec4 vS, vR;
  void main(){ vec2 d = vS.zw - vS.xy; float t = clamp(dot(vP - vS.xy, d) / max(dot(d, d), 1e-6), 0.0, 1.0), a = length(vS.xy + d * t - vP), h = vR.x;
    if (vR.w > 0.5) { float k = max(0.0, 1.0 - a * a / (h * h)); gl_FragColor = vec4(0.0, vR.y * k * k, 0.0, 1.0); return; }
    float e = h - a, tr = 0.0; if (e > 0.0 && vR.y > 0.0) { float lc = h > 2.4 ? max(1.05, min(h - 1.1, h * 0.5)) : 0.0, q = abs(abs(a - lc) - 0.72); tr = vR.y * max(1.0 - smoothstep(0.16, 0.5, q), 0.6 * (1.0 - smoothstep(0.1 * h, 0.34 * h, abs(a - h * 0.52)))); }
    gl_FragColor = vec4(clamp(e / ${(E0 * 2).toFixed(1)} + 0.5, 0.0, 1.0), 0.0, tr, 1.0); }`;

export class WetField {
  constructor() { this.name = 'mat_nuoc'; this.x = 1e9; this.z = 1e9; this.cpu = null; }
  start(sim) {
    const g = sim.g, F = g.fields; if (!F || !F.r) return; this.r = F.r; const lo = g.quality.name === 'low', N = this.n = lo ? 384 : 512; this.max = 1400;
    this.rt = new THREE.WebGLRenderTarget(N, N, { type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false }); this.rt.texture.colorSpace = THREE.NoColorSpace; skyU.uRoadF.value = this.rt.texture;
    const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]);
    this.aS = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 4), 4); this.aR = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 4), 4); q.setAttribute('aSeg', this.aS); q.setAttribute('aRoad', this.aR);
    this.u = { uC: { value: new THREE.Vector4() } }; const m = new THREE.Mesh(q, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader: FS, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide }));
    m.frustumCulled = false; this.q = q; this.scene = new THREE.Scene(); this.scene.add(m); this.cam = new THREE.Camera();
    F.r.domElement.addEventListener('webglcontextrestored', () => { this.x = this.z = 1e9; }); // ảnh lòng đường mất theo WebGL, khung sau vẽ lại
  }
  update(dt, sim) {
    if (!this.r || (typeof window !== 'undefined' && window.__norender)) return; const p = sim.g.player.pos, S = sim.by.surface;
    if (Math.hypot(p.x - this.x, p.z - this.z) > 14) this.draw(S.ground, p.x, p.z);
    // chép trường che phủ đã làm nhoè về CPU mỗi khi nó đổi, để sim.surface đọc đúng cái mặt đất đang đọc
    const F = sim.g.fields; if ((F.ox !== this.fx || F.oz !== this.fz || F.cpu !== this.fc) && !this.reading && F.ox < 1e8) { this.fx = F.ox; this.fz = F.oz; this.fc = F.cpu; this.reading = true; const N = F.occ.width, x = F.ox, z = F.oz, buf = this.spare || new Uint8Array(N * N * 4); this.spare = null;
      this.r.readRenderTargetPixelsAsync(F.occ, 0, 0, N, N, buf).then(() => { if (S.cover) this.spare = S.cover.d; S.cover = { d: buf, n: N, x, z, span: 1 / skyU.uFld.value.w }; }).catch(() => { /* mất ngữ cảnh GPU: dùng bản cũ */ }).finally(() => { this.reading = false; }); }
  }
  draw(ground, px, pz) {
    const s = SPAN / this.n, cx = this.x = Math.round(px / s) * s, cz = this.z = Math.round(pz / s) * s, H = SPAN / 2 + 6, A = this.aS.array, B = this.aR.array, seen = new Set(); let n = 0;
    const put = (d, a, b, w) => { if (n >= this.max || seen.has(d)) return; seen.add(d); const o = n++ * 4; A[o] = d[0]; A[o + 1] = d[1]; A[o + 2] = d[2]; A[o + 3] = d[3]; B[o] = a; B[o + 1] = b; B[o + 2] = 0; B[o + 3] = w; }, C = 32, keys = new Set();
    for (let i = Math.floor((cx - H) / C); i <= Math.floor((cx + H) / C); i++) for (let k = Math.floor((cz - H) / C); k <= Math.floor((cz + H) / C); k++) { const c = ground.cell(i, k); for (const d of c.segs) { const id = d.join(); if (keys.has(id)) continue; keys.add(id); put(d, d[4], d[5], 0); } for (const d of c.dips) put(d, d[4], d[5], 1); }
    this.count = n; this.q.instanceCount = n; this.aS.needsUpdate = this.aR.needsUpdate = true; this.u.uC.value.set(cx, cz, 1 / SPAN, 0); skyU.uRoadC.value.set(cx, cz, 1 / SPAN, 0);
    const r = this.r, old = r.getRenderTarget(), ac = r.autoClear, cc = this._cc || (this._cc = new THREE.Color()), ca = r.getClearAlpha(), sh = r.shadowMap.needsUpdate; r.getClearColor(cc); r.autoClear = true; r.setClearColor(0x000000, 0); r.shadowMap.needsUpdate = false;
    r.setRenderTarget(this.rt); r.render(this.scene, this.cam); r.setRenderTarget(old); r.autoClear = ac; r.setClearColor(cc, ca); r.shadowMap.needsUpdate = sh;
  }
}
