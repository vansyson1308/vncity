// Phần vẽ của cơn mưa: hai lưới instance. "Vụn": lá, giấy, túi bóng cuốn theo gió và những giọt nhỏ từ mép hiên. "Vải": bạt che quán, nylon phủ gánh, áo mưa của hàng rong.
// Mọi con số lấy từ sim/storm.js; ở đây chỉ biến số thành hình. Tạnh ráo thì cả hai lưới tắt hẳn, không tốn lệnh vẽ nào.
import * as THREE from 'three';
import { skyU } from './sky.js';
import { litMaterial } from './fields.js';
import { hash, clamp } from '../core/util.js';

const NB = 220, NC = 64; // số mẩu vụn, số tấm vải tối đa
// lưới instance không dùng InstancedMesh để tự đặt đỉnh trong shader. head: khai báo; body: tính vec3 P (toạ độ thế giới), vec3 N từ thuộc tính
let kits = 0;
export function kit(geo, attrs, max, head, body, frag = '', opt = {}) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', geo.attributes.position); g.setAttribute('normal', geo.attributes.normal); for (const k in geo.attributes) if (!g.attributes[k]) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index);
  const A = {}; for (const [k, n] of attrs) { A[k] = new THREE.InstancedBufferAttribute(new Float32Array(max * n), n); A[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, A[k]); } g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const m = new THREE.MeshLambertMaterial({ side: opt.side ?? THREE.DoubleSide }), key = `kit${kits++}`, decl = attrs.map(([k, n]) => `attribute ${n === 1 ? 'float' : `vec${n}`} ${k};`).join(' ');
  m.customProgramCacheKey = () => key; // mỗi bộ một chương trình riêng: three gộp theo chữ của onBeforeCompile, mà chữ của litMaterial thì ai cũng giống ai
  litMaterial(m, (sh) => { Object.assign(sh.uniforms, opt.uniforms || {}); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${decl}\nuniform float uTime; uniform vec3 uWind; varying vec3 vTint; ${head}`).replace('#include <beginnormal_vertex>', `vec3 P, N; ${body}\nvec3 objectNormal = N;`).replace('#include <begin_vertex>', 'vec3 transformed = P;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vTint; ${opt.fhead || ''}`).replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb *= vTint; ${frag}`); });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.visible = false; mesh.receiveShadow = !!opt.receive; return { mesh, geo: g, a: A, max, set(n) { g.instanceCount = n; mesh.visible = n > 0; if (n) for (const k in A) { A[k].clearUpdateRanges(); A[k].addUpdateRange(0, n * A[k].itemSize); A[k].needsUpdate = true; } } };
}
// gom nhiều mảnh lưới nhỏ, mỗi mảnh một số hiệu (aKind): instance chỉ hiện mảnh trùng số của nó, mảnh khác thu về một điểm
class Parts {
  constructor() { this.p = []; this.n = []; this.k = []; this.i = []; }
  v(x, y, z, k, nx = 0, ny = 1, nz = 0) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.k.push(k); return this.k.length - 1; }
  grid(k, nu, nv, f) { const b = this.k.length; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) this.v(...f(i / nu, j / nv), k); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * (nu + 1) + i; this.i.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1); } }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3)); g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(this.k), 1)); g.setIndex(this.i); return g; }
}
const LEAF = [[0.2, 0.14, 0.03], [0.26, 0.2, 0.05], [0.12, 0.15, 0.03], [0.16, 0.08, 0.03]], PAPER = [[0.62, 0.6, 0.54], [0.5, 0.42, 0.3], [0.66, 0.66, 0.66]], BAG = [[0.62, 0.64, 0.66], [0.55, 0.12, 0.14], [0.12, 0.3, 0.5], [0.6, 0.6, 0.62]];

export class Scraps {
  constructor() { this.name = 'vun_vai'; this.drips = []; this.dx = 1e9; this.dz = 1e9; this.dripT = 0; this.level = 0; this.sig = ''; }
  start(sim) {
    const g = sim.g; if (!g.scene || !g.fields) return; this.lo = g.quality.name === 'low'; this.u = { uDrip: { value: new THREE.Vector3() } }; // quãng nhỏ giọt, phần chu kỳ dành cho lúc rơi, mức nhỏ giọt
    // ----- vụn -----
    { const P = new Parts(); P.i.push(...[P.v(-0.5, 0, 0, 0), P.v(0, 0.05, 0.24, 0), P.v(0.5, 0, 0, 0), P.v(-0.5, 0, 0, 0), P.v(0.5, 0, 0, 0), P.v(0, 0.05, -0.24, 0)]); P.grid(1, 2, 1, (u, v) => [(u - 0.5) * 1.6, 0.12 * Math.sin(u * 3.1), (v - 0.5) * 1.15]); P.grid(2, 5, 3, (u, v) => { const a = u * 6.283, r = [0.16, 0.5, 0.44, 0.05][Math.round(v * 3)] * (1 + 0.25 * Math.sin(a * 3 + v * 4)); return [Math.cos(a) * r, v * 0.9, Math.sin(a) * r]; }); P.grid(3, 1, 1, (u, v) => [u * 2 - 1, v, 0]);
      this.bits = kit(P.geo(), [['aP', 4], ['aQ', 4], ['aC', 3]], NB, 'attribute float aKind; uniform vec3 uDrip;', /* glsl */`
        float on = step(abs(aKind - aQ.x), 0.1); vTint = aC;
        if (aQ.x > 2.5) { // giọt nước: đọng ở mép một lúc rồi rơi nhanh dần. aP: chỗ đọng, aP.w: cao độ mặt đất, aQ: hai số ngẫu nhiên và ngưỡng hiện
          float ph = fract(uDrip.x * (0.7 + 0.6 * aQ.y) + aQ.z), s = max(0.0, (ph - 1.0 + uDrip.y) / uDrip.y), fall = 4.9 * 0.42 * s * s, h = aP.y - fall; on *= step(aP.w, h) * step(aQ.w, uDrip.z) * step(0.02, ph);
          float len = 0.012 + 0.1 * s, d = distance(cameraPosition, aP.xyz), wd = 0.0032 + d * 0.00045; vec3 to = normalize(cameraPosition - aP.xyz), rt = normalize(vec3(to.z, 0.0, -to.x));
          P = vec3(aP.x, h, aP.z) + rt * position.x * wd * (1.0 - 0.6 * position.y) * on + vec3(0.0, position.y * len * on, 0.0); N = vec3(0.0, 1.0, 0.0); if (on < 0.5) P = vec3(0.0, -50.0, 0.0);
        } else { float ca = cos(aP.w), sa = sin(aP.w), cb = cos(aQ.y), sb = sin(aQ.y), cc = cos(aQ.z), sc = sin(aQ.z); vec3 q = position * aQ.w * on; q = vec3(q.x, q.y * cb - q.z * sb, q.y * sb + q.z * cb); q = vec3(q.x * cc - q.y * sc, q.x * sc + q.y * cc, q.z); q = vec3(q.x * ca + q.z * sa, q.y, -q.x * sa + q.z * ca); P = aP.xyz + q; N = vec3(0.0, 1.0, 0.0); }`, '', { uniforms: this.u }); g.scene.add(this.bits.mesh); }
    // ----- vải -----
    { const P = new Parts(); P.grid(0, 8, 6, (u, v) => [u, v, 0]); for (let k = 0; k < 4; k++) P.grid(1 + k * 0.01, 4, 1, (u, v) => [Math.cos(u * 6.283) * 0.022, v, Math.sin(u * 6.283) * 0.022]);
      P.grid(2, 9, 4, (u, v) => { const a = u * 6.283, r = Math.cos(v * 1.45) * (1 + 0.1 * Math.sin(a * 5) * (1 - v)); return [Math.cos(a) * r, Math.sin(v * 1.571), Math.sin(a) * r]; }); P.grid(3, 10, 3, (u, v) => { const a = u * 6.283, r = [0.46, 0.4, 0.27, 0.1][Math.round(v * 3)] * (1 + 0.09 * Math.sin(a * 4 + 1) * (1 - v)); return [Math.cos(a) * r, [0.62, 0.95, 1.36, 1.5][Math.round(v * 3)], Math.sin(a) * r * 0.78]; });
      this.cloth = kit(P.geo(), [['aP', 4], ['aD', 4], ['aQ', 4], ['aC', 3]], NC, 'attribute float aKind; varying vec3 vUv3;', /* glsl */`
        float on = step(abs(floor(aKind + 0.001) - aQ.x), 0.1), ca = cos(aP.w), sa = sin(aP.w); vec3 q = vec3(0.0), n = vec3(0.0, 1.0, 0.0); vTint = aC; vUv3 = vec3(position.x, position.y, aQ.x < 0.5 ? aQ.w : 9.0);
        if (on > 0.5) { float k = aQ.y, wv = uWind.z;
          if (aQ.x < 0.5) { // tấm bạt: aD = rộng, dài, cao sau, cao trước; k là phần đã kéo ra. Phần chưa kéo dồn nếp ở mép trong; mép ngoài rủ một gang.
            float u = position.x, v = position.y, lap = step(0.99, v), vv = min(v * 1.2, 1.0) * k, z = vv * aD.y, w = aD.x; q = vec3((u - 0.5) * w, mix(aD.z, aD.w, vv) - lap * 0.17, z);
            float belly = sin(3.1416 * min(v * 1.2, 1.0)), sag = 0.09 + 0.05 * sin(u * 9.0 + aQ.z); q.y -= belly * sag * (0.6 + 0.6 * sin(3.1416 * u)) + (1.0 - k) * 0.1 * sin(v * 40.0); q.y -= v * 0.06 * sin(3.1416 * u);
            float fl = sin(uTime * 6.3 + u * 7.0 + aQ.z * 6.0) * 0.6 + sin(uTime * 9.7 + v * 8.0 + u * 3.0 + aQ.z) * 0.4; q.y += fl * wv * wv * 0.05 * v; q.z += fl * lap * wv * 0.07;
            n = normalize(vec3(-0.35 * cos(u * 9.0 + aQ.z) * belly - 0.1 * cos(3.1416 * u), 1.0, (aD.z - aD.w) / max(aD.y, 0.1) + 0.32 * cos(3.1416 * v) + lap * 3.0)); }
          else if (aQ.x < 1.5) { float id = floor(fract(aKind + 0.001) * 100.0 + 0.5), f = step(id, 1.5), sd = mod(id, 2.0) * 2.0 - 1.0; float show = max(f, step(aQ.w, 0.5)); // cọc: 0, 1 phía trước, 2, 3 phía sau (quán tựa tường thì không cần)
            q = vec3(sd * (aD.x * 0.5 - 0.06) + position.x, position.y * (f > 0.5 ? mix(aD.z, aD.w, k) : aD.z) * smoothstep(0.0, 0.3, k) * show, (f > 0.5 ? aD.y * k : 0.0) + position.z); n = vec3(position.x, 0.0, position.z) * 45.0; }
          else { float fl = sin(uTime * 7.0 + position.y * 5.0 + position.x * 6.0 + aQ.z) * wv * 0.035 * (aQ.x > 2.5 ? 1.6 - position.y : 1.0 - position.y); q = position * vec3(aD.x, aD.z, aD.y); q.xz += fl; q.y *= smoothstep(0.0, 0.5, k); q *= step(0.01, k); n = normalize(vec3(position.x, aQ.x > 2.5 ? 0.25 : position.y * 0.9, position.z)); } }
        P = aP.xyz + vec3(q.x * ca + q.z * sa, q.y, -q.x * sa + q.z * ca); N = vec3(n.x * ca + n.z * sa, n.y, -n.x * sa + n.z * ca);`,
      'if (vUv3.z > 0.5 && vUv3.z < 1.5) { float s = fract(vUv3.x * 3.0); diffuseColor.rgb = s < 0.3 ? vec3(0.05, 0.17, 0.5) : s < 0.46 ? vec3(0.62) : s < 0.62 ? vec3(0.5, 0.05, 0.05) : s < 0.78 ? vec3(0.62) : vec3(0.05, 0.17, 0.5); } else if (vUv3.z > 8.5) { float f = sin(vUv3.x * 17.0 + vUv3.y * 2.5) + 0.6 * sin(vUv3.x * 41.0 - vUv3.y * 5.0); diffuseColor.rgb *= 0.8 + 0.17 * f; }', { fhead: 'varying vec3 vUv3;', receive: true }); g.scene.add(this.cloth.mesh);
      // bóng che của bạt: lưới đơn giản chỉ trường che phủ nhìn thấy (lớp 1), nên mưa không rơi xuyên bạt, đất dưới bạt khô, ai trú dưới bạt là trú thật
      if (g.chunks && g.chunks.group) { const og = new THREE.BufferGeometry(); og.setAttribute('position', new THREE.BufferAttribute(new Float32Array(26 * 12), 3)); const ix = []; for (let i = 0; i < 26; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); og.setIndex(ix); og.setDrawRange(0, 0); this.occ = new THREE.Mesh(og, new THREE.MeshBasicMaterial()); this.occ.layers.set(1); this.occ.frustumCulled = false; this.occ.userData.occ = 2; this.occ.matrixAutoUpdate = false; g.chunks.group.add(this.occ); } }
  }
  update(dt, sim) {
    if (!this.bits) return; const S = sim.by.troi, W = sim.g.weather, P = sim.g.player.pos, t = sim.clock.play;
    // ----- nhỏ giọt: đang mưa thì chảy thành chuỗi, tạnh rồi thưa dần trong vài phút -----
    const wet = clamp(W.soak[0] - W.soak[1] * 0.55, 0, 1), rate = 0.35 + 2.6 * clamp(W.v.rain, 0, 1), D = this.u.uDrip.value; this.level += ((W.v.rain > 0.04 ? clamp(0.5 + W.v.rain, 0, 1) : wet * wet * 0.75) * (W.soak[0] > 0.3 ? 1 : 0) - this.level) * (1 - Math.exp(-dt / 5)); D.x = (D.x + dt * rate) % 4096; D.y = Math.min(0.95, rate * 0.65); D.z = this.level;
    if (this.level > 0.01 && ((this.dripT -= dt) <= 0 || Math.hypot(P.x - this.dx, P.z - this.dz) > 8)) { this.dripT = 3; this.dx = P.x; this.dz = P.z; this.edges(sim, S); }
    const a = this.bits.a, p = a.aP.array, q = a.aQ.array, c = a.aC.array; let n = 0;
    for (const b of S.bits) { const o = n * 4, T = b.k === 0 ? LEAF[(b.r * LEAF.length) | 0] : b.k === 1 ? PAPER[(b.r * PAPER.length) | 0] : BAG[(b.r * BAG.length) | 0], air = b.y > b.gy + 0.06 ? 1 : 0; p[o] = b.x; p[o + 1] = b.y; p[o + 2] = b.z; p[o + 3] = b.a; q[o] = b.k; q[o + 1] = air * Math.sin(b.a * 1.3 + b.i) * 1.4; q[o + 2] = air * Math.cos(b.a * 0.9 + b.i) * 1.2; q[o + 3] = b.k === 0 ? 0.085 + b.r * 0.055 : b.k === 1 ? 0.13 + b.r * 0.06 : 0.2 + b.r * 0.08; c[n * 3] = T[0]; c[n * 3 + 1] = T[1]; c[n * 3 + 2] = T[2]; n++; }
    if (this.level > 0.01) for (const d of this.drips) { if (n >= NB) break; const o = n * 4; p[o] = d[0]; p[o + 1] = d[1]; p[o + 2] = d[2]; p[o + 3] = d[3]; q[o] = 3; q[o + 1] = d[4]; q[o + 2] = d[5]; q[o + 3] = d[6]; c[n * 3] = 0.62; c[n * 3 + 1] = 0.68; c[n * 3 + 2] = 0.74; n++; }
    this.bits.set(n);
    // ----- bạt, nylon, áo mưa -----
    const A = this.cloth.a, cp = A.aP.array, cd = A.aD.array, cq = A.aQ.array, cc = A.aC.array; let m = 0, sig = ''; const put = (x, y, z, yaw, d0, d1, d2, d3, kind, k, ph, w, T) => { if (m >= NC) return; const o = m * 4; cp[o] = x; cp[o + 1] = y; cp[o + 2] = z; cp[o + 3] = yaw; cd[o] = d0; cd[o + 1] = d1; cd[o + 2] = d2; cd[o + 3] = d3; cq[o] = kind; cq[o + 1] = k; cq[o + 2] = ph; cq[o + 3] = w; cc[m * 3] = T[0]; cc[m * 3 + 1] = T[1]; cc[m * 3 + 2] = T[2]; m++; };
    for (const T of S.tarps) { const k = S.open(T.rank, t); if (k < 0.01) continue; if (k > 0.6) sig += T.id; put(T.x, 0.16, T.z, T.yaw, T.w, T.l, T.y0, T.y1, 0, k, T.rank * 20, T.rank * 97 % 1 < 0.5 ? 1 : 0, T.tint); put(T.x, 0.16, T.z, T.yaw, T.w, T.l, T.y0, T.y1, 1, k, 0, T.wall ? 1 : 0, POLE); }
    if (S.wet || t - S.at.tanh < 100) for (const v of sim.g.crowd.people) { if (!v.vendor || v.gone) continue; const s = v.scale, k = S.open(0.62 + 0.3 * hash(v.b ? v.b.s : 7, 88), t); if (k < 0.01) continue; const co = Math.cos(v.yaw), si = Math.sin(v.yaw), y = v.y ?? 0.16; for (const e of [-0.78, 0.78]) put(v.x + (0.17 * co + e * si) * s, y + 0.3 * s, v.z + (-0.17 * si + e * co) * s, v.yaw, 0.33 * s, 0.33 * s, 0.42 * s, 0, 2, k, e, 0, S.coat(v)); put(v.x, y, v.z, v.yaw, s, s, s, 0, 3, k, v.x, 0, S.coat(v)); }
    this.cloth.set(m);
    if (this.occ && sig !== this.sig) { this.sig = sig; const O = this.occ.geometry.attributes.position.array; let i = 0; for (const T of S.tarps) { if (S.open(T.rank, t) <= 0.6) continue; const co = Math.cos(T.yaw), si = Math.sin(T.yaw); for (const [lx, lz] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { const x = lx * T.w, z = lz * T.l; O[i++] = T.x + x * co + z * si; O[i++] = 2.3; O[i++] = T.z - x * si + z * co; } } this.occ.geometry.attributes.position.needsUpdate = true; this.occ.geometry.setDrawRange(0, i / 2); sim.g.fields.dirty = true; }
  }
  // mép hiên gần đây: mỗi mép vài chỗ đọng nước cố định
  edges(sim, S) {
    const P = sim.g.player.pos, L = this.drips, max = this.lo ? 40 : NB - 64; L.length = 0; const E = [];
    for (const c of sim.life.chunks.values()) { const e = c.eaves; if (!e || Math.abs(c.x - P.x) > 90 || Math.abs(c.z - P.z) > 90) continue; for (let i = 0; i < e.length; i += 5) { const d = (e[i] - P.x) ** 2 + (e[i + 1] - P.z) ** 2; if (d < 22 * 22) E.push([d, e[i], e[i + 1], e[i + 2], e[i + 3], e[i + 4]]); } }
    for (const T of S.tarps) if (S.open(T.rank) > 0.9) { const d = (T.x - P.x) ** 2 + (T.z - P.z) ** 2; if (d < 22 * 22) E.push([d, T.x + Math.sin(T.yaw) * T.l, T.z + Math.cos(T.yaw) * T.l, T.yaw, T.w, 0.16 + T.y1 - 0.2]); } E.sort((a, b) => a[0] - b[0]);
    for (const [, x, z, yaw, w, y] of E) { const co = Math.cos(yaw), si = Math.sin(yaw), s = Math.round(x * 10) ^ Math.imul(Math.round(z * 10), 7919), n = Math.max(4, Math.round(w * 4)); for (let i = 0; i < n; i++) { if (L.length >= max) return; const u = (hash(s, i) - 0.5) * w; L.push([x + co * u, y, z - si * u, sim.g.nav.groundY(x, z), hash(s, i + 40), hash(s, i + 80), hash(s, i + 120)]); } }
  }
}
const POLE = [0.22, 0.17, 0.08];
