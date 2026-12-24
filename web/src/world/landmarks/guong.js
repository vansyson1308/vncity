// Bóng công trình quanh Hồ Gươm trên mặt nước. Trường độ cao (engine/fields.js) chỉ biết nhà và cây trong lưới ô phố, công trình dựng tay
// không có mặt ở đó, nên cầu, mái đền và tháp được soi bằng vài hình thay thế tính thẳng trong shader nước (world/materials.js):
//   - cầu Thê Húc: hai mặt lan can dựng đứng, uốn đúng theo deckY; gầm cầu để hở, chỉ có hàng cột nên không thành bức tường đỏ;
//   - tháp, đình, lầu, đền: mặt cắt đứng quay về phía tia nhìn, bề ngang đổi theo độ cao (thân, eo, diềm mái, nóc).
// Bóng ăn theo ánh sáng trong ngày và đèn trang trí uLit · uLake như chính công trình, tắt đèn là tắt cả bóng đỏ.
// Chỉ dùng cho mặt nước: không ghi vào trường che mưa, che nắng hay trường đèn. Tắt riêng để so: ?guong=0.
import { LENGTH, SPANS } from './cau_the_huc.js';
import { CURB } from '../data.js';

export const N_BONG = 5;
// [nửa rộng thân, cao thân, nửa rộng diềm, cao nóc], [đáy, độ hở của thân 0..1, sắc 0 đá, 1 vôi, 2 ngói gỗ]
const HINH = {
  thap_rua: { a: [3.4, 6.2, 3.7, 10.4], b: [0.9, 0.35, 0] },
  dinh_tran_ba: { a: [3.1, 3.7, 4.9, 7.2], b: [0.5, 0.85, 2] },
  den_ngoc_son_dien: { a: [11.6, 3.5, 12.8, 7.6], b: [0, 0, 2] },
};
export function bongHo(sites) {
  const S = (id) => sites.find((s) => s.id === id && !s.why), th = S('cau_the_huc'), out = { cau: [0, 0, 0, 0], a: [], b: [], c: [] };
  if (th) out.cau = [th.x, th.z, Math.sin(th.yaw), Math.cos(th.yaw)];
  const add = (x, z, h) => { out.a.push(h.a); out.b.push([x, z]); out.c.push(h.b); };
  for (const id of Object.keys(HINH)) { const s = S(id); if (s) add(s.x, s.z, HINH[id]); }
  if (th) add(th.x + Math.sin(th.yaw) * 47.9, th.z + Math.cos(th.yaw) * 47.9, { a: [2.8, 4.3, 3.9, 8.6], b: [0, 0.1, 1] }); // lầu Đắc Nguyệt
  const g = S('ngoc_son_gate'); if (g) { const c = Math.cos(g.yaw), s = Math.sin(g.yaw); add(g.x - 6 * c - 8 * s, g.z + 6 * s - 8 * c, { a: [1.0, 8.6, 1.1, 13], b: [2.6, 0, 0] }); } // Tháp Bút
  while (out.a.length < N_BONG) { out.a.push([0, 0, 0, 0]); out.b.push([1e6, 1e6]); out.c.push([0, 0, 0]); }
  return out;
}

// Màu trả về đã nhân độ đặc: màu và độ đặc của bóng gần nhất; tHit là khoảng cách tới vật đã trúng trong trường độ cao (nhà, cây), vật ở sau nó thì khuất.
export const GUONG_GLSL = (hinh) => /* glsl */`
uniform vec4 uCau; uniform float uGuong, uLake; ${hinh ? `uniform vec4 uBongA[${N_BONG}]; uniform vec2 uBongB[${N_BONG}]; uniform vec3 uBongC[${N_BONG}];` : ''}
vec4 bongCau(vec3 p, vec3 rd, float tHit, float dist) {
  vec2 d = p.xz - uCau.xy; vec3 o = vec3(d.x * uCau.w - d.y * uCau.z, p.y - ${CURB.toFixed(2)}, d.x * uCau.z + d.y * uCau.w), r = vec3(rd.x * uCau.w - rd.z * uCau.z, rd.y, rd.x * uCau.z + rd.z * uCau.w);
  if (abs(r.x) < 1e-3) return vec4(0.0);
  vec4 acc = vec4(0.0); float s = r.x > 0.0 ? -1.0 : 1.0, xa = smoothstep(95.0, 45.0, dist); // xa quá thì hàng trụ mảnh hoà vào nhau, khỏi nhấp nháy
  for (int i = 0; i < 2; i++) { // mặt lan can gần rồi mặt xa
    float t = ((i == 0 ? s : -s) * 1.21 - o.x) / r.x; if (t < 0.05 || t > tHit) continue;
    float z = o.z + r.z * t, y = o.y + r.y * t; if (z < 0.0 || z > ${LENGTH.toFixed(1)}) continue;
    float dk = 0.35 + 1.25 * sin(3.14159 * z / ${LENGTH.toFixed(1)}), h = y - dk, sp = abs(fract(z / ${(LENGTH / SPANS).toFixed(3)} + 0.5) - 0.5) * ${(LENGTH / SPANS).toFixed(3)};
    float tru = mix(0.09, 1.0 - smoothstep(0.06, 0.18, sp), xa), a = 0.0;
    if (h > 1.26) a = 0.0; else if (h > 1.09) a = tru; else if (h > 0.98) a = 1.0; else if (h > 0.02) a = max(tru, 0.36); else if (h > -0.42) a = 1.0; else a = tru; // con tiện, tay vịn, dầm, cột
    vec3 c = vec3(0.52, 0.035, 0.02) * (h > 0.98 ? 1.1 : h > 0.02 ? 0.8 : h > -0.42 ? 0.62 : 0.4);
    acc.rgb += (1.0 - acc.a) * a * c; acc.a += (1.0 - acc.a) * a; }
  return acc; }
${hinh ? `vec4 bongNha(vec3 p, vec3 rd, float tHit) {
  vec4 best = vec4(0.0); float bt = tHit, hl = length(rd.xz); vec2 dir = rd.xz / hl;
  for (int i = 0; i < ${N_BONG}; i++) { vec2 q = uBongB[i] - p.xz; float al = dot(q, dir), t = al / hl; if (al < 1.0 || t > bt) continue;
    vec4 A = uBongA[i]; vec3 C = uBongC[i]; float u = abs(q.x * dir.y - q.y * dir.x), y = p.y + rd.y * t - ${CURB.toFixed(2)}; if (y > A.w || u > A.z || y < C.x) continue;
    float mai = smoothstep(A.y - 0.05, A.y, y), k = clamp((y - A.y) / (A.w - A.y), 0.0, 1.0), w = mix(A.x, A.z * (1.0 - 0.8 * k) * (k > 0.42 && k < 0.5 ? 0.7 : 1.0), mai); if (u > w) continue;
    float a = mix(1.0 - C.y * 0.8, 1.0, mai);
    vec3 da = vec3(0.3, 0.27, 0.2), c = C.z < 0.5 ? da : mix(C.z < 1.5 ? vec3(0.46, 0.42, 0.32) : vec3(0.2, 0.06, 0.035), vec3(0.15, 0.065, 0.035), mai); best = vec4(c * a, a); bt = t; }
  return best; }` : ''}`;
