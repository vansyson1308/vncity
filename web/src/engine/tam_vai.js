// Tấm vải mềm trong chợ Đồng Xuân: một lưới nhỏ 20 × 6 ô, tính bằng hạt và dây (Verlet), nối cuộn vải trên quầy với hai bàn tay của Minh. Không dính vào máy quay, không kéo giãn:
// vải nhả ra khỏi cuộn theo bước chân, chùng thì võng và gấp nếp, căng thì phẳng ra. Hai mẫu vải: 1 kẻ sọc nhỏ (nền sáng, sọc sẫm), 2 hoa vuông xếp lệch (nền sẫm, hoa sáng): bỏ màu vẫn phân biệt được.
// Hoa văn tự sinh bằng số, không lấy ảnh ở đâu. Trên nền vải có thêm lớp hoa dệt chìm chỉ nổi lên khi vải căng và có ánh sáng; màu ngả theo góc nhìn như vải dệt hai màu chỉ.
import * as THREE from 'three';
import { litMaterial } from './fields.js';
import { clamp } from '../core/util.js';

const NU = 20, NV = 6, W = NV + 1, N = (NU + 1) * W, S = 64;
export const RONG = 0.8, DAI = 3.4; // khổ vải, chiều dài nhả ra nhiều nhất (m)

// hai lớp ảnh 64 × 64: đỏ là hoa văn thấy ngay, lục là hoa dệt chìm, lam là thớ chỉ
function hoaVan() {
  const d = new Uint8Array(S * S * 4 * 2); for (let l = 0; l < 2; l++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const o = (l * S * S + y * S + x) * 4; let m = 0, c = 0; if (l === 0) { const k = x % 16; m = k < 4 ? 1 : k === 8 ? 0.55 : 0; const gx = ((x + 6) % 16) - 8, gy = ((y + (x >> 4) * 16) % 32) - 16; c = Math.abs(gx) * 1.6 + Math.abs(gy) < 8 ? 1 : 0; } // sọc nhỏ dọc khổ, quả trám chìm giữa hai sọc
    else { const lech = x < S / 2 ? 0 : S / 2, u = (x % (S / 2)) - S / 4 + 0.5, v = ((y + lech) % S) - S / 2 + 0.5, a = Math.max(Math.abs(u), Math.abs(v)), b = Math.abs(u) + Math.abs(v); m = (a < 11 && a > 7.5) || (b < 7 && b > 2.6) ? 1 : 0; const w = ((y + lech + S / 2) % S) - S / 2 + 0.5, e = Math.max(Math.abs(u), Math.abs(w)); c = e < 9 && (Math.abs(u) < 1.6 || Math.abs(w) < 1.6 || Math.abs(Math.abs(u) - Math.abs(w)) < 1.4) ? 1 : 0; }
    d[o] = m * 255; d[o + 1] = c * 255; d[o + 2] = 118 + ((x ^ y) & 1) * 20 + ((x * 7 + y * 13) % 5) * 4; d[o + 3] = 255; }
  const t = new THREE.DataArrayTexture(d, S, S, 2); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
let vl = null;
export function chatVai() {
  if (vl) return vl; const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), uni = { uHoa: { value: hoaVan() }, uCang: { value: 0 } }; mat.customProgramCacheKey = () => 'tam-vai';
  litMaterial(mat, (sh) => {
    Object.assign(sh.uniforms, uni); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aVai; varying vec3 vVai; varying vec2 vMet;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvVai = aVai; vMet = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vVai; varying vec2 vMet; uniform highp sampler2DArray uHoa; uniform float uCang;')
      .replace('#include <map_fragment>', `{ if (vVai.x < 0.5) diffuseColor.rgb = vec3(0.42, 0.24, 0.1) * (0.8 + 0.4 * fract(vMet.x * 7.0 + sin(vMet.y * 9.0) * 0.1)); // lõi giấy, thanh gỗ
        else if (vVai.x > 2.5) diffuseColor.rgb = vec3(0.50, 0.53, 0.50) * (0.75 + 0.5 * texture(uHoa, vec3(vMet * 6.0, 0.0)).b); // vải lót trơn: việc bán hàng thường ngày
        else { bool soc = vVai.x < 1.5; vec4 t = texture(uHoa, vec3(vMet * (soc ? vec2(7.0, 5.0) : vec2(3.6, 3.6)), soc ? 0.0 : 1.0)); float ngu = abs(dot(normalize(vWN), normalize(cameraPosition - vWPos))), cang = max(vVai.y, vVai.z * uCang);
          vec3 a = soc ? mix(vec3(0.66, 0.60, 0.47), vec3(0.60, 0.64, 0.55), ngu) : mix(vec3(0.30, 0.035, 0.05), vec3(0.15, 0.035, 0.10), ngu), b = soc ? vec3(0.035, 0.075, 0.16) : vec3(0.74, 0.62, 0.38);
          a *= 1.0 + (t.g - 0.25) * (soc ? -0.42 : 1.5) * (0.12 + 0.88 * cang); diffuseColor.rgb = mix(a, b, t.r * 0.92) * (0.62 + 0.8 * t.b); } }`);
  });
  mat.userData.uni = uni; return (vl = mat);
}

// lưới tĩnh thêm vào cùng một lệnh vẽ: cuộn, tà vải rủ trước quầy, miếng mẫu, thanh gỗ
export class Khau {
  constructor() { this.p = []; this.n = []; this.u = []; this.a = []; this.i = []; }
  v(x, y, z, nx, ny, nz, s, t, lop, nen, dong = 0) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(s, t); this.a.push(lop, nen, dong); return this.p.length / 3 - 1; }
  // dải vải theo đường gấp khúc (z, y) chạy dọc, khổ ngang theo x. song: nếp lượn ở mép dưới
  dai(x0, x1, duong, lop, nen, t0 = 0, song = 0) {
    const m = duong.length, nx = 6, b = this.p.length / 3; let t = t0; for (let j = 0; j < m; j++) { const q = duong[Math.min(j + 1, m - 1)], r = duong[Math.max(j - 1, 0)], l = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1; if (j) t += Math.hypot(duong[j][0] - duong[j - 1][0], duong[j][1] - duong[j - 1][1]); for (let i = 0; i <= nx; i++) { const w = song * (j / (m - 1)) * Math.sin(i * 2.1 + x0 * 9), k = song * (j / (m - 1)) * Math.cos(i * 2.1 + x0 * 9) * 6; const L = Math.hypot(1, k); this.v(x0 + ((x1 - x0) * i) / nx, duong[j][1], duong[j][0] + w, -k / L, -(q[0] - r[0]) / l / L, (r[1] - q[1]) / l / L * -1 * -1, (i / nx) * (x1 - x0), t, lop, nen); } }
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < nx; i++) { const a = b + j * (nx + 1) + i, c = a + nx + 1; this.i.push(a, c, a + 1, a + 1, c, c + 1); } return this;
  }
  cuon(x0, x1, y, z, r, lop, nen, seg = 12) { const b = this.p.length / 3; for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); for (const x of [x0, x1]) this.v(x, y + s * r, z + c * r, 0, s, c, x - x0, a * r, lop, nen); } for (let i = 0; i < seg; i++) { const a = b + i * 2; this.i.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    for (const [x, d] of [[x0 - 0.03, -1], [x1 + 0.03, 1]]) for (const [R, L, dx] of [[r, lop, 0.03], [r * 0.34, 0, 0]]) { const o = this.v(x - d * dx, y, z, d, 0, 0, 0, 0, L, nen); for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2; this.v(x - d * dx, y + Math.sin(a) * R, z + Math.cos(a) * R, d, 0, 0, i * 0.03, R, L, nen); } for (let i = 0; i < seg; i++) d > 0 ? this.i.push(o, o + 2 + i, o + 1 + i) : this.i.push(o, o + 1 + i, o + 2 + i); } return this; }
  hop(x0, y0, z0, x1, y1, z1, lop = 0) { const F = [[[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0]], [[x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0], [-1, 0, 0]], [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]], [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]], [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]]]; for (const [a, b, c, d, m] of F) { const q = [a, b, c, d].map((P) => this.v(...P, ...m, P[0] + P[2], P[1], lop, 0)); this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); } return this; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('aVai', new THREE.Float32BufferAttribute(this.a, 3)); g.setIndex(this.i); return g; }
}

// Khung cục bộ: x = u, y cao tính từ nền sảnh, z = −d. Cuộn 1 và 2 nằm trên quầy, tà rủ qua mép trước.
export class TamVai {
  constructor(o) { // o: { cuon: [[u, d], [u, d]], y: mặt quầy, mep: d mép trước quầy }
    this.o = o; this.lop = 0; this.che = 'nghi'; this.P = new Float32Array(N * 3); this.Q = new Float32Array(N * 3); this.dai = 0.6; this.du = 0; this.tayA = [0, 0, 0, 0, 0, 0]; this.cang = 0;
    const K = new Khau(); for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) K.v(0, -9, 0, 0, 1, 0, 0, 0, 1, 0, 1); for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * W + j; K.i.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
    this.ta = []; o.cuon.forEach(([u, d], k) => { const y = o.y, r = 0.09, z = -d; K.cuon(u - RONG / 2, u + RONG / 2, y + r, z, r, k + 1, 0.25); const a = K.p.length / 3; K.dai(u - RONG / 2, u + RONG / 2, [[z + 0.05, y + r * 1.8], [z + 0.14, y + 0.03], [-o.mep - 0.06, y + 0.012], [-o.mep + 0.035, y - 0.02], [-o.mep + 0.05, y - 0.22], [-o.mep + 0.045, y - 0.46]], k + 1, 0.25, 0, 0.016); this.ta.push([a, K.p.length / 3]); });
    { const a = K.p.length / 3; K.hop(o.don[0] - 0.12, o.y + 0.002, -o.don[1] - 0.16, o.don[0] + 0.12, o.y + 0.012, -o.don[1] + 0.16); K.dai(o.don[0] - 0.08, o.don[0] + 0.08, [[-o.don[1] - 0.09, o.y + 0.016], [-o.don[1] + 0.02, o.y + 0.02], [-o.don[1] + 0.12, o.y + 0.015]], 1, 1); this.mau = [a, K.p.length / 3]; }
    this.geo = K.geo(); this.goc = this.geo.attributes.position.array.slice(); this.mesh = new THREE.Mesh(this.geo, chatVai()); this.mesh.frustumCulled = false; this.mesh.name = 'tam_vai'; this.mesh.castShadow = true; for (const k of ['position', 'normal', 'uv', 'aVai']) this.geo.attributes[k].setUsage(THREE.DynamicDrawUsage); this.hien(0, true); this.kepMau(0); this.an();
  }
  // tà rủ của cuộn đang dùng thì giấu đi, vì chính nó đang ở trên tay
  hien(tru, het = false) { const p = this.geo.attributes.position; this.ta.forEach(([a, b], k) => { for (let i = a; i < b; i++) p.array[i * 3 + 1] = het || k + 1 !== tru ? this.goc[i * 3 + 1] : -9; }); p.needsUpdate = true; }
  kepMau(m) { const p = this.geo.attributes.position, A = this.geo.attributes.aVai, [a, b] = this.mau; for (let i = a; i < b; i++) { p.array[i * 3 + 1] = m ? this.goc[i * 3 + 1] : -9; if (i - a >= 24) A.array[i * 3] = m || 1; } p.needsUpdate = A.needsUpdate = true; }
  an() { const p = this.geo.attributes.position; for (let i = 0; i < N; i++) p.array[i * 3 + 1] = -9; p.needsUpdate = true; this.che = 'nghi'; }
  datLop(l) { const A = this.geo.attributes.aVai; for (let i = 0; i < N; i++) A.array[i * 3] = l; A.needsUpdate = true; this.lop = l; }
  // bắt đầu: vải đang rủ trước quầy, hai góc đầu tấm đi theo tay
  cam(l) { const [u] = this.o.cuon[l - 1], m = this.o.mep, y = this.o.y; this.datLop(l); this.hien(l); this.che = 'tay'; this.tha = 0; this.t = 0; for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const s = i / NU, o = (i * W + j) * 3, z = -this.o.cuon[l - 1][1] + 0.05 + s * 0.8; this.P[o] = u + (j / NV - 0.5) * RONG; this.P[o + 1] = z < -m ? y + 0.03 : y - (z + m) * 1.6; this.P[o + 2] = Math.min(z, -m + 0.05); } this.Q.set(this.P); this.dai = 1.2; this.tayA = this.neoRu(l); }
  neoRu(l) { const [u] = this.o.cuon[l - 1], z = -this.o.mep + 0.05, y = this.o.y - 0.4; return [u - 0.26, y, z, u + 0.26, y, z]; }
  // T: hai bàn tay [xa, ya, za, xb, yb, zb] trong khung cục bộ (null: đã buông, vải tự thu về quầy). Trả về độ căng 0..1+
  buoc(dt, T, gio = 0) {
    if (this.che !== 'tay') return 0; const [u, d] = this.o.cuon[this.lop - 1], P = this.P, Q = this.Q, y0 = this.o.y, m = this.o.mep, A = this.tayA; this.t += dt;
    if (T) { const k = 1 - Math.exp(-dt * (4 + 26 * clamp(this.t / 0.5, 0, 1))); for (let i = 0; i < 6; i++) A[i] += (T[i] - A[i]) * k; } else { this.tha += dt; const R = this.neoRu(this.lop), k = 1 - Math.exp(-dt * 5.5 * clamp(this.tha / 0.35, 0.15, 1)); for (let i = 0; i < 6; i++) A[i] += (R[i] - A[i]) * k; const roi = Math.max(0, 0.18 * Math.sin(clamp(this.tha / 0.7, 0, 1) * Math.PI)) * dt * 3; A[1] -= roi; A[4] -= roi; if (this.tha > 1.15) { this.an(); this.hien(0, true); return 0; } }
    const mx = (A[0] + A[3]) / 2, my = (A[1] + A[4]) / 2, mz = (A[2] + A[5]) / 2, z0 = -d + 0.04, yc = y0 + 0.165, xa = Math.hypot(mx - u, my - yc, mz - z0), k = clamp((xa - 0.9) / (DAI - 0.9), 0, 1); this.cang = xa / DAI; this.dai = Math.min(Math.max(DAI, xa * 0.999), xa * (1 + 0.24 * (1 - k) ** 1.6) + 0.002); // càng đứng gần, vải càng chùng
    const seg = this.dai / NU, ngang = RONG / NV, n = Math.max(1, Math.min(4, Math.round(dt * 60))), h = Math.min(dt / n, 1 / 40);
    for (let s = 0; s < n; s++) {
      for (let i = W; i < N; i++) { const o = i * 3, vx = (P[o] - Q[o]) * 0.972, vy = (P[o + 1] - Q[o + 1]) * 0.972, vz = (P[o + 2] - Q[o + 2]) * 0.972; Q[o] = P[o]; Q[o + 1] = P[o + 1]; Q[o + 2] = P[o + 2]; P[o] += clamp(vx, -0.06, 0.06) + gio * h * h * Math.sin(this.t * 1.7 + P[o + 2] * 2); P[o + 1] += clamp(vy, -0.06, 0.06) - 9.8 * h * h; P[o + 2] += clamp(vz, -0.06, 0.06); }
      for (let it = 0; it < 14; it++) { if (it > 7) this.dayMep(y0, m); if (it > 9) for (let i = W; i < N - W; i++) { const o = i * 3, e = P[o + 2] + m; if (e < 0.09 && e > -0.3 && P[o + 1] < y0 + 0.024 - Math.max(0, e) * 0.7) P[o + 1] = y0 + 0.024 - Math.max(0, e) * 0.7; }
        for (let j = 0; j <= NV; j++) { const o = j * 3; P[o] = u + (j / NV - 0.5) * RONG; P[o + 1] = yc; P[o + 2] = z0; } // hàng đầu nằm trên cuộn
        for (const [j, t] of [[1, 0], [NV - 1, 3]]) { const o = (NU * W + j) * 3; P[o] = A[t]; P[o + 1] = A[t + 1]; P[o + 2] = A[t + 2]; }
        for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const a = i * W + j; if (i < NU) this.day(a, a + W, seg); if (j < NV) this.day(a, a + 1, ngang); if (i < NU && j < NV && it & 1) this.day(a, a + W + 1, Math.hypot(seg, ngang), 0.35); if (i < NU - 1 && it === 0) this.day(a, a + 2 * W, seg * 2, 0.12); }
      }
      for (let i = W; i < N; i++) { const o = i * 3; const mep = P[o + 2] + m, cao = y0 + 0.024 - Math.max(0, mep) * (mep < 0.09 ? 0.7 : 9); if (mep < 0.12 && P[o + 1] < cao && P[o + 1] > y0 - 0.3) { P[o + 1] = cao; Q[o] += (P[o] - Q[o]) * 0.5; } else if (P[o + 2] < -m + 0.04 && P[o + 1] < y0) P[o + 2] = -m + 0.04; if (P[o + 1] < 0.04) P[o + 1] = 0.04; } // tựa lên mặt quầy, mép quầy, nền
    }
    this.dayMep(y0, m); this.chep((i) => (NU - i) * seg); return this.cang;
  }
  // mép quầy nằm giữa hai hàng hạt: chỗ dây vắt qua mép phải cao hơn mặt gỗ, thấp hơn thì nâng cả hai đầu
  dayMep(y0, m) { const P = this.P; for (let i = 0; i < NU; i++) for (let j = 0; j <= NV; j++) { const a = (i * W + j) * 3, b = a + W * 3, za = P[a + 2] + m, zb = P[b + 2] + m; if ((za < 0) === (zb < 0) || Math.abs(zb - za) < 1e-4) continue; const t = -za / (zb - za), y = P[a + 1] + (P[b + 1] - P[a + 1]) * t, e = y0 + 0.03 - y; if (e > 0 && e < 0.4) { if (i) P[a + 1] += e; P[b + 1] += e; } } }
  day(a, b, L, cung = 1) { const P = this.P, i = a * 3, j = b * 3, x = P[j] - P[i], y = P[j + 1] - P[i + 1], z = P[j + 2] - P[i + 2], l = Math.sqrt(x * x + y * y + z * z) || 1e-6; if (l < L && cung === 1 && l > L * 0.6 && b - a === W) return; const e = ((l - L) / l) * 0.5 * cung; P[i] += x * e; P[i + 1] += y * e; P[i + 2] += z * e; P[j] -= x * e; P[j + 1] -= y * e; P[j + 2] -= z * e; }
  // vải trải trên mặt quầy: mo 0..1 nhả ra, gap 0..1 gấp đôi rồi gấp tư. Cô bán hàng làm một mình
  trai(l, u, d, mo, gap, t) {
    if (this.che === 'tay') return; if (mo <= 0.01) { if (this.che === 'quay') this.an(); return; } if (this.lop !== l) this.datLop(l); this.che = 'quay'; const g1 = clamp(gap * 2, 0, 1), g2 = clamp(gap * 2 - 1, 0, 1), L = 1.15 * mo, P = this.P;
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const o = (i * W + j) * 3; let x = (i / NU) * L, y = 0.012 + 0.006 * Math.sin(i * 1.3 + j) * (1 - gap), z = (j / NV) * 0.62; for (const [g, n] of [[g1, L], [g2, L / 2]]) if (g > 0 && x > n / 2) { const a = Math.PI * g, r = x - n / 2; x = n / 2 + Math.cos(a) * r; y += Math.sin(a) * r + 0.012 * g; } P[o] = u + x; P[o + 1] = this.o.y + y + 0.004 * Math.sin(t * 3 + i); P[o + 2] = -d - 0.31 + z; }
    this.chep((i) => (i / NU) * 1.15);
  }
  chep(dai) { const g = this.geo, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, P = this.P; p.array.set(P);
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const a = i * W + j, o = a * 3, l = (j ? a - 1 : a) * 3, r = (j < NV ? a + 1 : a) * 3, t = (i ? a - W : a) * 3, b = (i < NU ? a + W : a) * 3, ax = P[r] - P[l], ay = P[r + 1] - P[l + 1], az = P[r + 2] - P[l + 2], bx = P[b] - P[t], by = P[b + 1] - P[t + 1], bz = P[b + 2] - P[t + 2]; let x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax; const L = Math.sqrt(x * x + y * y + z * z) || 1; n.array[o] = x / L; n.array[o + 1] = y / L; n.array[o + 2] = z / L; u.array[a * 2] = (j / NV) * RONG; u.array[a * 2 + 1] = dai(i); }
    p.needsUpdate = n.needsUpdate = u.needsUpdate = true; }
}

// tấm vải treo ở tiệm Hàng Ngang: thanh gỗ có dấu bàn tay chàm, hai nút buộc dây đỏ; lop 0 thì chỉ có thanh gỗ trống
export function vaiTreo(lop) {
  const K = new Khau(); K.hop(-0.62, 0, -0.02, 0.62, 0.055, 0.02); for (const x of [-0.5, 0.5]) K.hop(x - 0.012, 0.05, -0.006, x + 0.012, 0.42, 0.006);
  if (lop) { const D = [[-0.03, 0.02], [-0.02, 0.066], [0.02, 0.07], [0.034, 0.03]]; for (let i = 1; i <= 9; i++) D.push([0.036 + 0.012 * Math.sin(i * 0.9), 0.03 - i * 0.185]); K.dai(-0.48, 0.48, D, lop, 1, 0, 0.022); K.dai(0.46, -0.46, [[-0.03, 0.02], [-0.04, -0.7], [-0.036, -1.25]], lop, 0.6, 0.3, 0.02); }
  return K.geo();
}
