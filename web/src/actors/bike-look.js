// Phần nhìn của xe Minh: phuộc nhún, tay lái bẻ, bánh lăn theo mặt đường (một lưới bốn khớp, không tốn thêm lệnh vẽ),
// nước toé khi qua vũng, ổ gà và nắp cống trên mặt đường (mỗi thứ một lệnh vẽ, tắt khi không cần).
import * as THREE from 'three';
import { clamp, hash } from '../core/util.js';
import { skyU, SKY_GLSL } from '../engine/sky.js';
import { FIELD_GLSL } from '../engine/fields.js';
import { BIKE } from './physics.js';
import { CT, WHEEL } from './bike-dyn.js';

// ----- xe bốn khớp: thân · cổ phuộc với tay lái, đèn · bánh trước với chắn bùn · bánh sau -----
const NECK = [0.42, 0.92], FX = WHEEL.f, FY = 0.29, AX = new THREE.Vector3(NECK[0] - FX, NECK[1] - FY, 0).normalize(); // trục cổ phuộc nghiêng về sau
const _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), _q = new THREE.Quaternion();
// đỉnh nào thuộc khớp nào, theo hình của models/vehicles.js motorbike('wave')
function jointOf(x, y, z) {
  const a = Math.abs(z); if (x < -0.3 && a < 0.1 && Math.hypot(x - WHEEL.r, y - FY) < 0.31) return 3;
  if (x > 0.32 && y > 0.8 && (a < 0.135 || y > 0.95)) return 1; if (x > 0.32 && a < 0.1 && (Math.hypot(x - FX, y - FY) < 0.31 || y > 0.5)) return 2; return 0;
}
export class BikeRig {
  constructor(geo, mat, joint = null) { // joint: khớp của từng đỉnh (models/xe-minh.js); không có thì đoán theo chỗ
    const P = geo.attributes.position, n = P.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = joint ? joint[i] : jointOf(P.getX(i), P.getY(i), P.getZ(i)); sw[i * 4] = 1; }
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    const mk = () => new THREE.Bone(); this.body = mk(); this.neck = mk(); this.fork = mk(); this.rear = mk(); this.front = mk(); this.body.add(this.neck); this.neck.add(this.fork); this.fork.add(this.front); // front: bánh trước quay trong phuộc
    this.mesh = new THREE.SkinnedMesh(geo, mat); this.mesh.add(this.body, this.rear); this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.mesh.rotation.order = 'YXZ';
    this.neck.position.set(NECK[0], NECK[1], 0); this.fork.position.set(FX - NECK[0], FY - NECK[1], 0); this.rear.position.set(WHEEL.r, FY, 0); this.mesh.updateMatrixWorld(true); this.mesh.bind(new THREE.Skeleton([this.body, this.neck, this.fork, this.rear, this.front]));
  }
  // t: giảm xóc (bike-dyn.js), bar: góc bẻ tay lái (rad, dương là sang phải), pax: có khách
  pose(t, bar, pax) {
    const mf = CT.msF + (pax ? 10 : 0), mr = CT.msR + (pax ? 48 : 0), x0 = FX - (BIKE.wheelbase * mr) / (mf + mr), th = clamp(t.th, -0.1, 0.1), y = clamp(t.y, -0.07, 0.07); // x0: chỗ thân xe chúc ngửa quanh
    _m.makeTranslation(x0, y, 0).multiply(_r.makeRotationZ(th)).multiply(_r.makeTranslation(-x0, 0, 0)); _m.decompose(this.body.position, this.body.quaternion, this.body.scale);
    this.neck.quaternion.setFromAxisAngle(AX, -bar); const slide = clamp(t.yf - (y + th * (FX - x0)), -0.07, 0.07) / AX.y; this.fork.position.set(FX - NECK[0] + AX.x * slide, FY - NECK[1] + AX.y * slide, 0); this.rear.position.y = FY + clamp(t.yr, -0.06, 0.06);
    this.x0 = x0; this.th = th; this.y = y;
  }
  roll(d) { this.front.rotation.z -= d / WHEEL.R; this.rear.rotation.z -= d / WHEEL.R; if (Math.abs(this.rear.rotation.z) > 628) this.front.rotation.z = this.rear.rotation.z %= Math.PI * 2; } // xe đi d mét thì bánh quay bấy nhiêu
  seat(x) { return this.y + this.th * (x - this.x0); } // yên ở hoành độ x đang cao lên bao nhiêu
}
// ----- chân người lái: tư thế ngồi là gốc, k = 0..1 duỗi một chân xuống đường. side: 1 phải, -1 trái -----
const _x = new THREE.Vector3(1, 0, 0), _y = new THREE.Vector3(0, 1, 0), _z = new THREE.Vector3(0, 0, 1);
export function footDown(bones, k, side, far) {
  if (k < 0.01) return; const s = side > 0 ? 'R' : 'L', th = bones[`Bip01_${s}_Thigh`], c = bones[`Bip01_${s}_Calf`], f = bones[`Bip01_${s}_Foot`]; if (!th || !c) return; const e = k * k * (3 - 2 * k);
  th.quaternion.multiply(_q.setFromAxisAngle(_z, -(far ? 0.45 : 0.56) * e)).multiply(_q.setFromAxisAngle(_y, -side * (far ? 0.45 : 0.28) * e)); c.quaternion.multiply(_q.setFromAxisAngle(_z, (far ? 0.85 : 0.72) * e)); if (f) f.quaternion.multiply(_q.setFromAxisAngle(_z, 0.1 * e));
}
// tay nắm ghi-đông đi theo góc bẻ: rẽ phải thì tay trái vươn ra, tay phải thu vào
export function handsOn(bones, bar) {
  const d = clamp(bar, -0.5, 0.5); for (const [s, k] of [['L', 1], ['R', -1]]) { const u = bones[`Bip01_${s}_UpperArm`], f = bones[`Bip01_${s}_Forearm`]; if (u) u.quaternion.multiply(_q.setFromAxisAngle(_z, -k * d * 0.42)); if (f) f.quaternion.multiply(_q.setFromAxisAngle(_z, k * d * 0.3)); }
}
export const twist = (bone, axis, a) => { if (bone && Math.abs(a) > 1e-3) bone.quaternion.multiply(_q.setFromAxisAngle(axis === 0 ? _x : axis === 1 ? _y : _z, a)); };

// ----- nước toé: hạt bay theo ném xiên, tính trọn trên GPU; chỉ ghi bộ đệm đúng lúc qua vũng -----
const DROPS = 260;
export class Spray {
  constructor(scene) {
    const g = new THREE.BufferGeometry(); this.p = new THREE.BufferAttribute(new Float32Array(DROPS * 3), 3); this.v = new THREE.BufferAttribute(new Float32Array(DROPS * 4), 4); g.setAttribute('position', this.p); g.setAttribute('aV', this.v); this.i = 0; this.until = 0;
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { ...skyU, uPx: { value: 600 } }, transparent: true, depthWrite: false,
      vertexShader: `attribute vec4 aV; varying vec4 vC; uniform float uPx; ${SKY_GLSL}${FIELD_GLSL}
        void main(){ float t = uTime - aV.w; vec3 p = position + aV.xyz * t - vec3(0.0, 4.9 * t * t, 0.0); float on = step(0.0, t) * step(t, 1.2) * step(0.02, p.y); vec4 mv = viewMatrix * vec4(p, 1.0);
          vC = vec4(mix(skyColor(vec3(0.0, 0.6, 0.8)), uGroundCol, 0.45) * 0.9 + fieldAt(p.xz) * uLit * 0.7, (1.0 - t * 0.7) * 0.75); gl_Position = on > 0.5 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0); float big = step(0.72, fract(aV.w * 913.7)); vC.a *= mix(1.0, 0.24, big); gl_PointSize = clamp(uPx * mix(0.022 + 0.05 * t, 0.12 + 0.5 * t, big) / -mv.z, 1.0, 70.0); }`,
      fragmentShader: `varying vec4 vC; void main(){ float r = length(gl_PointCoord * 2.0 - 1.0); if (r > 1.0) discard; gl_FragColor = vec4(vC.rgb, vC.a * (1.0 - r * r));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8; this.mesh.visible = false; scene.add(this.mesh);
  }
  // từ (x, z), xe chạy hướng (fx, fz) vận tốc v; mag 0..1
  burst(x, z, fx, fz, v, mag) {
    const now = skyU.uTime.value, n = Math.round(8 + 100 * mag), P = this.p.array, V = this.v.array; for (let k = 0; k < n; k++) { const i = this.i = (this.i + 1) % DROPS, s = k & 1 ? 1 : -1, a = Math.random(), out = (0.8 + 2.4 * a) * (0.45 + mag), up = (0.7 + 2.1 * Math.random()) * (0.4 + 0.8 * mag), fw = v * (0.12 + 0.25 * Math.random());
      P[i * 3] = x - fz * s * 0.06; P[i * 3 + 1] = 0.04; P[i * 3 + 2] = z + fx * s * 0.06; V[i * 4] = -fz * s * out + fx * fw; V[i * 4 + 1] = up; V[i * 4 + 2] = fx * s * out + fz * fw; V[i * 4 + 3] = now + Math.random() * 0.09; }
    this.p.needsUpdate = this.v.needsUpdate = true; this.until = now + 1.3; this.mesh.visible = true;
  }
  update(px) { if (this.mesh.visible && skyU.uTime.value > this.until) this.mesh.visible = false; if (px) this.mesh.material.uniforms.uPx.value = px; }
}

// ----- vết trên mặt đường. Tô kiểu nhân màu nên nắng, đèn, mưa của mặt đường bên dưới vẫn đúng -----
// Khi mặt đường đã tự dán nắp cống, song chắn rác (từ roadMarks của world/holes.js) thì bớt hai loại ấy ở đây, chỉ còn ổ gà.
export const TU_VE = ['oga'];
const MAXQ = 200, SEE = 46;
export class RoadMarks {
  constructor(scene, holes) {
    this.holes = holes; this.x = 1e9; this.z = 1e9; this.wait = []; const g = new THREE.BufferGeometry(), idx = new Uint16Array(MAXQ * 6); for (let i = 0; i < MAXQ; i++) idx.set([0, 1, 2, 0, 2, 3].map((k) => k + i * 4), i * 6);
    this.p = new THREE.BufferAttribute(new Float32Array(MAXQ * 12), 3); this.q = new THREE.BufferAttribute(new Float32Array(MAXQ * 16), 4); this.s = new THREE.BufferAttribute(new Float32Array(MAXQ * 8), 2); g.setAttribute('position', this.p); g.setAttribute('aQ', this.q); g.setAttribute('aS', this.s); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.setDrawRange(0, 0);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: skyU, transparent: true, depthWrite: false, blending: THREE.MultiplyBlending, premultipliedAlpha: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide,
      vertexShader: 'attribute vec4 aQ; attribute vec2 aS; varying vec4 vQ; varying vec2 vS; varying float vD; void main(){ vQ = aQ; vS = aS; vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: `varying vec4 vQ; varying vec2 vS; varying float vD; uniform float uWet;
        float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + 1.0), f.x), f.y); }
        void main(){ vec2 p = vQ.xy; float k = vQ.z, sd = vQ.w, a = 0.0; vec3 c = vec3(1.0); float px = fwidth(p.x) + fwidth(p.y);
          if (k < 0.5) { // ổ gà: mép lở lởm chởm, lòng trơ đá dăm, một bên mép hắt bóng
            vec2 e = p / vS; float r = length(e), an = atan(e.y, e.x), rag = 0.2 * n2(vec2(an * 1.9 + sd * 40.0, sd * 9.0)) + 0.13 * n2(p * 17.0 + sd * 30.0); float edge = 0.96 - rag; a = 1.0 - smoothstep(edge - 0.05 - px * 1.5, edge + 0.02, r);
            float grit = n2(p * 46.0 + sd * 70.0) * 0.6 + n2(p * 95.0) * 0.4, deep = smoothstep(edge, edge * 0.45, r), lip = smoothstep(0.3, 0.0, abs(r - edge + 0.07)) * (0.5 + 0.5 * sin(an + 2.4)); c = mix(vec3(0.8, 0.77, 0.73), vec3(0.5, 0.47, 0.43), deep) * (0.72 + 0.5 * grit) * (1.0 - 0.42 * lip) * (1.0 - 0.28 * uWet);
            float halo = (1.0 - smoothstep(edge, edge + 0.2, r)) * (1.0 - a); c = mix(vec3(0.86), c, a); a = max(a, halo * 0.6);
          } else if (k < 1.5) { // nắp cống gang: vành, ô vân nổi
            float r = length(p); a = 1.0 - smoothstep(0.37 - px, 0.37 + px, r); float ring = smoothstep(0.02 + px, 0.0, abs(r - 0.345)) + 0.6 * smoothstep(0.015 + px, 0.0, abs(r - 0.29)); vec2 q = abs(fract(p * 11.0) - 0.5); float stud = smoothstep(0.42, 0.3, max(q.x, q.y)) * step(r, 0.28); c = vec3(0.52, 0.5, 0.49) * (0.82 + 0.3 * mix(stud, 0.5, smoothstep(0.02, 0.07, px))) * (1.0 - 0.55 * min(ring, 1.0));
          } else { vec2 q = abs(p) / vS; a = 1.0 - smoothstep(0.96, 1.0, max(q.x, q.y)); float slot = smoothstep(0.28, 0.18, abs(fract(p.x * 14.0) - 0.5)) * step(q.y, 0.78) * step(q.x, 0.92); c = vec3(0.55, 0.53, 0.5) * (1.0 - 0.78 * mix(slot, 0.4, smoothstep(0.02, 0.06, px))); }
          a *= smoothstep(${SEE.toFixed(1)}, ${(SEE * 0.7).toFixed(1)}, vD); if (a < 0.01) discard; gl_FragColor = vec4(mix(vec3(1.0), min(c, vec3(1.0)), a), 1.0); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; this.mesh.visible = false; scene.add(this.mesh);
  }
  // Dựng lại khi đã đi được chục mét, mỗi khung chỉ tính một ô 24 m để không khung nào bị khựng
  update(x, z) {
    if (Math.abs(x - this.x) + Math.abs(z - this.z) > 11 && !this.wait.length) { this.x = x; this.z = z; this.got = new Set(); for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) this.wait.push(x + i * 24, z + k * 24); }
    if (!this.wait.length) return; for (let i = 0; i < 2 && this.wait.length; i++) { const cz = this.wait.pop(), cx = this.wait.pop(); for (const m of this.holes.cell(cx, cz)) if (TU_VE.includes(m.k) && Math.hypot(m.x - this.x, m.z - this.z) < SEE + 8) this.got.add(m); } if (this.wait.length) return;
    let n = 0; const P = this.p.array, Q = this.q.array, S = this.s.array; for (const m of this.got) { if (n >= MAXQ) break; const k = m.k === 'oga' ? 0 : m.k === 'cong' ? 1 : 2, a = k ? m.hl : m.hl * 1.12, b = k ? m.hw : m.hw * 1.2, sd = hash(Math.round(m.x * 10), Math.round(m.z * 10)); for (let i = 0; i < 4; i++) { const u = (i === 0 || i === 3 ? -1 : 1) * a, w = (i < 2 ? -1 : 1) * b, o = n * 4 + i; P[o * 3] = m.x + m.dx * u - m.dz * w; P[o * 3 + 1] = 0.022; P[o * 3 + 2] = m.z + m.dz * u + m.dx * w; Q[o * 4] = u; Q[o * 4 + 1] = w; Q[o * 4 + 2] = k; Q[o * 4 + 3] = sd; S[o * 2] = a; S[o * 2 + 1] = b; } n++; }
    this.p.needsUpdate = this.q.needsUpdate = this.s.needsUpdate = true; this.mesh.geometry.setDrawRange(0, n * 6); this.mesh.visible = n > 0; this.n = n;
  }
}
