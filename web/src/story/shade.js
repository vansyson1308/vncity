// Bóng của người đứng sau máy ảnh, trải trên mặt đất. Vẽ thành một dải lưới riêng chứ không dùng bóng đổ thời gian thực,
// vì máy yếu không có bóng đổ mà câu chuyện thì cần cái bóng ở mọi máy. Dáng: 'minh' (đầu trần), 'non' (đội nón), 'xe' (đội nón, dắt xe đạp có hai sọt).
import * as THREE from 'three';
import { skyU } from '../engine/sky.js';

const N = 18, W = 2.9, H = 2.1; // số đoạn dọc, bề ngang và chiều cao (m) của dáng người trong ảnh bóng
function draw(kind) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d'), sx = 256 / W, sy = 256 / H, X = (m) => 128 + m * sx, Y = (m) => 256 - m * sy; x.fillStyle = x.strokeStyle = '#fff'; x.filter = 'blur(2px)'; x.lineCap = 'round';
  const poly = (...p) => { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(X(a), Y(b)) : x.moveTo(X(a), Y(b)))); x.closePath(); x.fill(); }, ball = (a, b, r, q = 1) => { x.beginPath(); x.ellipse(X(a), Y(b), r * sx, r * sy * q, 0, 0, 7); x.fill(); };
  const s = kind === 'minh' ? 1 : 0.93, o = kind === 'xe' ? -0.18 : 0, P = (list) => poly(...list.map(([a, b]) => [o + a * s, b * s]));
  P([[-0.16, 0], [-0.05, 0], [-0.02, 0.8], [-0.19, 0.82]]); P([[0.05, 0], [0.16, 0], [0.19, 0.82], [0.02, 0.8]]); P([[-0.19, 0.78], [0.19, 0.78], [0.23, 1.42], [0.08, 1.5], [-0.08, 1.5], [-0.23, 1.42]]);
  P([[-0.22, 1.42], [-0.4, 1.12], [-0.3, 1.06], [-0.08, 1.24]]); P([[0.22, 1.42], [0.4, 1.12], [0.3, 1.06], [0.08, 1.24]]); // hai khuỷu tay khuỳnh ra: đang nâng máy ngang ngực
  P([[-0.05, 1.45], [0.05, 1.45], [0.05, 1.58], [-0.05, 1.58]]); ball(o, 1.63 * s, 0.105, 1.2);
  if (kind !== 'minh') P([[-0.29, 1.6], [0, 1.86], [0.29, 1.6], [0, 1.57]]);
  if (kind === 'xe') { x.lineWidth = 5; for (const a of [0.5, 0.98]) { x.beginPath(); x.ellipse(X(a), Y(0.33), 0.13 * sx, 0.32 * sy, 0, 0, 7); x.stroke(); } x.beginPath(); x.moveTo(X(0.5), Y(0.33)); x.lineTo(X(0.62), Y(0.92)); x.lineTo(X(0.95), Y(0.9)); x.lineTo(X(0.98), Y(0.33)); x.moveTo(X(0.12), Y(1.04)); x.lineTo(X(0.62), Y(1.0)); x.stroke(); ball(0.62, 0.62, 0.2, 1.1); ball(1.12, 0.62, 0.2, 1.1); poly([0.42, 0.62], [0.82, 0.62], [0.74, 0.34], [0.5, 0.34]); poly([0.92, 0.62], [1.32, 0.62], [1.24, 0.34], [1.0, 0.34]); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}
export class Shade {
  constructor(scene, nav) {
    this.nav = nav; this.tex = {}; const g = new THREE.BufferGeometry(), n = (N + 1) * 2, uv = new Float32Array(n * 2), ix = []; this.pos = new Float32Array(n * 3); this.a = new Float32Array(n);
    for (let i = 0; i <= N; i++) { uv.set([0, i / N, 1, i / N], i * 4); if (i < N) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aA', new THREE.BufferAttribute(this.a, 1)); g.setIndex(ix);
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { uMap: { value: null }, uK: { value: 0 } },
      vertexShader: 'attribute float aA; varying vec2 vUv; varying float vA; void main(){ vUv = uv; vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform sampler2D uMap; uniform float uK; varying vec2 vUv; varying float vA; void main(){ float a = texture2D(uMap, vUv).r * vA * uK; if (a < 0.004) discard; gl_FragColor = vec4(0.012, 0.014, 0.024, a); }' });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 5; scene.add(this.mesh); this.t = 0;
  }
  hide() { this.mesh.visible = false; }
  // (x, z): chỗ đứng; k: độ rõ theo trời quang hay mây
  show(kind, x, z, y, k = 1) {
    const S = skyU.uSunDir.value, h = Math.hypot(S.x, S.z) || 1; if (S.y < 0.05 || k < 0.05) { this.hide(); return false; }
    if (!this.tex[kind]) this.tex[kind] = draw(kind); this.mat.uniforms.uMap.value = this.tex[kind]; this.mat.uniforms.uK.value = 0.6 * k * Math.min(1, (S.y - 0.05) * 12);
    const L = Math.min(9.5, H * (h / S.y)), dx = -S.x / h, dz = -S.z / h, lx = dz, lz = -dx; let any = 0;
    for (let i = 0; i <= N; i++) { const d = (i / N) * L, cx = x + dx * d, cz = z + dz * d, gy = this.nav.groundY(cx, cz, y), hit = this.nav.raycast(cx, cz, -dx, -dz, 45, gy + 0.3, S.y / h) < 45, a = hit ? 0 : 1; any += a; // chỗ đã nằm trong bóng nhà thì không in bóng người nữa
      for (const s of [0, 1]) { const o = (i * 2 + s) * 3, w = (s ? 1 : -1) * (W / 2) * (kind === 'minh' ? 1 : 1), px = cx + lx * w, pz = cz + lz * w; this.pos[o] = px; this.pos[o + 1] = this.nav.groundY(px, pz, y) + 0.03; this.pos[o + 2] = pz; this.a[i * 2 + s] = a; } }
    const g = this.mesh.geometry; g.attributes.position.needsUpdate = g.attributes.aA.needsUpdate = true; this.mesh.visible = any > 2; return this.mesh.visible;
  }
}
