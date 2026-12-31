// Hoạt hình của đám đông, phần thuần số (không three.js, thử được bằng Node: tools/body_check.mjs).
// Một dáng người là 22 khúc xương và hai điểm cầm đồ (PropR, PropL: đồ trong tay phải, tay trái, mặc định đứng thẳng theo trọng lực), mỗi khúc một góc xoay so với dáng gốc (Q) và chỗ khớp (J), cả hai trong hệ của người ấy: x sang trái, y lên, z ra trước.
// Mọi cử chỉ dựng bằng vài phép: xoay một khúc kéo theo cả nhánh (turn), đưa bàn tay hay bàn chân tới một chỗ (reach, step), rồi nướng thành hàng số cho GPU.
//   đi, chạy lấy từ hoạt hình gốc; còn lại là dáng đứng, dáng ngồi, dáng đi cộng thêm tay, lưng, đầu, nên một cử chỉ dùng được cho cả ba.
import { clamp } from '../core/util.js';

export const BONES = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'L_Clavicle', 'L_UpperArm', 'L_Forearm', 'L_Hand', 'R_Clavicle', 'R_UpperArm', 'R_Forearm', 'R_Hand', 'L_Thigh', 'L_Calf', 'L_Foot', 'L_Toe0', 'R_Thigh', 'R_Calf', 'R_Foot', 'R_Toe0', 'PropR', 'PropL'];
export const NB = BONES.length, B = Object.fromEntries(BONES.map((n, i) => [n, i]));
const END = [22, 14, 14, 14, 6, 6, 10, 10, 10, 10, 14, 14, 14, 14, 18, 18, 18, 18, 22, 22, 22, 22, 23, 24]; // nhánh của xương i là i..END[i]-1
// phần cong lưng, quay đầu mỗi khúc nhận: [gù của khúc này, gù của chỗ khớp, quay ngang, gật]
export const BEND = [[0, 0, 0, 0], [0.35, 0, 0, 0], [0.7, 0.35, 0, 0], [1, 0.7, 0, 0], [0.9, 1, 0.42, 0.4], [0.4, 1, 1, 1], ...Array(8).fill([1, 1, 0, 0]), ...Array(8).fill([0, 0, 0, 0]), [1, 1, 0, 0], [1, 1, 0, 0]];

const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
const _a = [0, 0, 0, 1], _v = [0, 0, 0];
const mul = (o, k, a, bx, by, bz, bw) => { const ax = a[0], ay = a[1], az = a[2], aw = a[3]; o[k] = aw * bx + ax * bw + ay * bz - az * by; o[k + 1] = aw * by - ax * bz + ay * bw + az * bx; o[k + 2] = aw * bz + ax * by - ay * bx + az * bw; o[k + 3] = aw * bw - ax * bx - ay * by - az * bz; };
export const qrot = (q, x, y, z, o = [0, 0, 0], k = 0) => { const tx = 2 * (q[k + 1] * z - q[k + 2] * y), ty = 2 * (q[k + 2] * x - q[k] * z), tz = 2 * (q[k] * y - q[k + 1] * x), w = q[k + 3]; o[0] = x + w * tx + q[k + 1] * tz - q[k + 2] * ty; o[1] = y + w * ty + q[k + 2] * tx - q[k] * tz; o[2] = z + w * tz + q[k] * ty - q[k + 1] * tx; return o; };
const axis = (ax, ang, o = _a) => { const s = sin(ang / 2); o[0] = ax[0] * s; o[1] = ax[1] * s; o[2] = ax[2] * s; o[3] = cos(ang / 2); return o; };
const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; return v; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const between = (a, b, o = _a) => { const c = cross(a, b), w = 1 + dot(a, b); const l = Math.hypot(c[0], c[1], c[2], w) || 1; o[0] = c[0] / l; o[1] = c[1] / l; o[2] = c[2] / l; o[3] = w / l; return o; };
export const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];

const GRIP = [norm([0.171, -0.184, 0.1]), norm([-0.171, -0.184, 0.1])]; // hướng cẳng tay ở dáng gốc: lòng bàn tay nằm trên hướng ấy, cách cổ tay 8 cm
export class Pose {
  constructor() { this.Q = new Float64Array(NB * 4); this.J = new Float64Array(NB * 3); this.pr = null; this.pl = null; }
  from(p) { this.Q.set(p.Q); this.J.set(p.J); this.pr = this.pl = null; return this; }
  // đồ trong tay nghiêng thế nào: [góc quanh x, quanh z, quanh y]
  hold(s, ax = 0, az = 0, ay = 0) { const q = new Pose(); q.Q.set([0, 0, 0, 1], 0); q.J.fill(0); q.turn(0, Z, az).turn(0, X, ax).turn(0, Y, ay); const v = Array.from(q.Q.subarray(0, 4)); if (s > 0) this.pl = v; else this.pr = v; return this; }
  // chốt hai điểm cầm đồ vào lòng bàn tay (gọi sau cùng)
  props() { for (const [b, h, g, q] of [[B.PropR, B.R_Hand, GRIP[1], this.pr], [B.PropL, B.L_Hand, GRIP[0], this.pl]]) { qrot(this.Q, g[0], g[1], g[2], _v, h * 4); for (let k = 0; k < 3; k++) this.J[b * 3 + k] = this.J[h * 3 + k] + _v[k] * 0.08; this.Q.set(q || [0, 0, 0, 1], b * 4); } return this; }
  j(b) { return [this.J[b * 3], this.J[b * 3 + 1], this.J[b * 3 + 2]]; }
  // xoay khúc b và cả nhánh quanh khớp của nó bằng quaternion q (trục theo hệ người)
  spin(b, q) { const J = this.J, x = J[b * 3], y = J[b * 3 + 1], z = J[b * 3 + 2], Q = this.Q, r = [q[0], q[1], q[2], q[3]]; for (let i = b; i < END[b]; i++) { mul(Q, i * 4, r, Q[i * 4], Q[i * 4 + 1], Q[i * 4 + 2], Q[i * 4 + 3]); if (i > b) { qrot(r, J[i * 3] - x, J[i * 3 + 1] - y, J[i * 3 + 2] - z, _v); J[i * 3] = x + _v[0]; J[i * 3 + 1] = y + _v[1]; J[i * 3 + 2] = z + _v[2]; } } return this; }
  turn(b, ax, ang) { return this.spin(b, axis(ax, ang)); }
  move(x, y, z) { for (let i = 0; i < NB; i++) { this.J[i * 3] += x; this.J[i * 3 + 1] += y; this.J[i * 3 + 2] += z; } return this; }
  // cúi lưng (dương: ra trước), chia đều ba đốt; gật đầu; quay thân
  bow(a) { return this.turn(B.Spine, X, a * 0.35).turn(B.Spine1, X, a * 0.35).turn(B.Spine2, X, a * 0.3); }
  nod(a) { return this.turn(B.Neck, X, a * 0.35).turn(B.Head, X, a * 0.65); }
  twist(a) { return this.turn(B.Spine, Y, a * 0.4).turn(B.Spine2, Y, a * 0.6); }
  // hai khúc (cánh tay, cẳng tay hoặc đùi, cẳng chân) đưa khớp cuối tới T, khuỷu hướng về phía pole
  ik(b, T, pole) {
    const S = this.j(b), E = this.j(b + 1), W = this.j(b + 2), a = Math.hypot(...sub(E, S)), c = Math.hypot(...sub(W, E)); let d = sub(T, S), L = Math.hypot(...d); const m = (a + c) * 0.995; if (L > m) { d = d.map((v) => v * m / L); L = m; } const u = norm(d.slice()), k = clamp((a * a + L * L - c * c) / (2 * L), -a, a), h = Math.sqrt(Math.max(0, a * a - k * k)); let n = sub(pole, S); const t = dot(n, u); n = norm([n[0] - u[0] * t, n[1] - u[1] * t, n[2] - u[2] * t]);
    const E1 = [u[0] * k + n[0] * h, u[1] * k + n[1] * h, u[2] * k + n[2] * h]; this.spin(b, between(norm(sub(E, S)), norm(E1.slice())));
    const E2 = this.j(b + 1), W2 = this.j(b + 2), G = [S[0] + d[0], S[1] + d[1], S[2] + d[2]]; return this.spin(b + 1, between(norm(sub(W2, E2)), norm(sub(G, E2))));
  }
  // bàn tay s (1 trái, -1 phải) tới chỗ (x tính ra phía ngoài của tay ấy, y, z); khuỷu mặc định xuôi xuống và hơi ra ngoài; roll: lật cổ tay
  hand(s, x, y, z, roll = 0, ex = 0.35, ey = 0.7, ez = -0.3) { const b = s > 0 ? B.L_UpperArm : B.R_UpperArm, S = this.j(b); this.ik(b, [x * s, y, z], [S[0] + ex * s, S[1] - ey, S[2] + ez]); if (roll) { const e = this.j(b + 1), w = this.j(b + 2); this.turn(b + 1, norm(sub(w, e)), roll * s); } return this; }
  wrist(s, ax, a) { return this.turn(s > 0 ? B.L_Hand : B.R_Hand, ax, a); }
  // cổ chân s tới chỗ (x, y, z), đầu gối ra trước, bàn chân giữ phẳng như dáng gốc rồi xoay ngang yaw và gót nhấc pitch
  foot(s, x, y, z, ref, yaw = 0, pitch = 0, kx = 0.12) { const b = s > 0 ? B.L_Thigh : B.R_Thigh, S = this.j(b); this.ik(b, [x * s, y, z], [S[0] + kx * s, S[1] + 0.2, S[2] + 1]); const f = b + 2, F = this.j(f); this.Q.set(ref.Q.subarray(f * 4, f * 4 + 8), f * 4); const d = sub(ref.j(f + 1), ref.j(f)); this.J[f * 3 + 3] = F[0] + d[0]; this.J[f * 3 + 4] = F[1] + d[1]; this.J[f * 3 + 5] = F[2] + d[2]; if (yaw) this.turn(f, Y, yaw * s); if (pitch) this.turn(f, X, pitch); return this; }
  // trộn dáng p vào dáng này theo k, trên các xương từ i0 tới i1
  mix(p, k, i0 = 0, i1 = NB) { const Q = this.Q, P = p.Q; for (let i = i0; i < i1; i++) { const o = i * 4; let d = 0; for (let c = 0; c < 4; c++) d += Q[o + c] * P[o + c]; const s = d < 0 ? -1 : 1; let l = 0; for (let c = 0; c < 4; c++) { Q[o + c] = Q[o + c] * (1 - k) + P[o + c] * s * k; l += Q[o + c] ** 2; } l = Math.sqrt(l); for (let c = 0; c < 4; c++) Q[o + c] /= l; for (let c = 0; c < 3; c++) this.J[i * 3 + c] += (p.J[i * 3 + c] - this.J[i * 3 + c]) * k; } return this; }
}

// ----- kho cử chỉ -----
// R (rig): { stand: Pose, walk: [Pose], jog: [Pose] | null, seat: chiều cao hông khi ngồi ghế thấp }
// Mỗi đoạn: [tên, số khung, giây một vòng, cờ, hàm (p, t, R) đặt dáng, t 0..1]. cờ: '' lặp, '1' diễn một lần rồi giữ khung cuối, 'd' đi (t là pha bước chân)
const wave = (t, k = 1, ph = 0) => sin((t * k + ph) * TAU), ease = (t) => t * t * (3 - 2 * t), hump = (t, a, b, c, d) => ease(clamp((t - a) / (b - a), 0, 1)) * (1 - ease(clamp((t - c) / (d - c), 0, 1)));
const stand = (p, t, R) => { p.from(R.stand); const b = wave(t); p.turn(B.Spine1, X, b * 0.008).turn(B.L_Clavicle, Z, b * 0.012).turn(B.R_Clavicle, Z, -b * 0.012); };
const frame = (L, t) => { const f = (((t % 1) + 1) % 1) * L.length, i = Math.floor(f) % L.length; return [L[i], L[(i + 1) % L.length], f - Math.floor(f)]; };
const walk = (p, t, R) => { const [a, b, k] = frame(R.walk, t); p.from(a).mix(b, k); };
const jog = (p, t, R) => { if (!R.jog) return walk(p, t, R); const [a, b, k] = frame(R.jog, t); p.from(a).mix(b, k); };
// bước ngắn của người già, người thong thả: nửa đường giữa đang đi và đứng yên
const slow = (p, t, R) => { walk(p, t, R); p.mix(R.stand, 0.42); };
// ngồi ghế nhựa thấp: hông hạ xuống R.seat, gối cao gần bằng hông, bàn chân phẳng trên đất
const sit = (p, t, R, bow = 0.16) => { stand(p, t, R); p.move(0, R.seat - R.stand.J[1], -0.04); p.foot(1, 0.15, R.stand.J[B.L_Foot * 3 + 1], 0.35, R.stand, 0.18).foot(-1, 0.17, R.stand.J[B.R_Foot * 3 + 1], 0.33, R.stand, 0.24); p.bow(bow).nod(-bow * 0.6); };
const squat = (p, t, R) => { stand(p, t, R); p.move(0, 0.27 - R.stand.J[1], -0.08); const y = R.stand.J[B.L_Foot * 3 + 1]; p.foot(1, 0.13, y, 0.13, R.stand, 0.25, 0, 0.3).foot(-1, 0.13, y, 0.11, R.stand, 0.25, 0, 0.3); p.bow(0.55).nod(-0.35); };
const lap = (p, t) => { const b = wave(t) * 0.004; p.hand(1, 0.15, 0.575 + b, 0.27, 0.9).hand(-1, 0.13, 0.58 + b, 0.29, 0.9); };
// phần tay, thân, đầu: dùng chung cho đứng, đi, ngồi. o: [dx, dy, dz] chỗ vai của dáng nền lệch so với lúc đứng, để tay luôn theo thân
const U = {
  phone: (p, t, o) => { p.hold(-1, -0.95).nod(0.42).hand(-1, 0.045, 1.2 + o[1], 0.29 + o[2], 0.5).hand(1, 0.03, 1.13 + o[1], 0.24 + o[2] + 0.006 * wave(t, 3), 0.9); },
  o: (p, t, o) => { p.hold(-1, 0.1, 0.07).hand(-1, 0.13, 1.23 + o[1], 0.24 + o[2], 0.3); },
  be: (p, t, o) => { p.bow(-0.07).hand(1, 0.17, 0.98 + o[1], 0.33 + o[2], 0.7).hand(-1, 0.17, 0.98 + o[1], 0.33 + o[2], 0.7); },
  ganh: (p, t, o) => { p.turn(B.Spine2, Z, -0.05).hand(1, 0.17, 1.36 + o[1], 0.36 + o[2], 0.2, 0.5, 0.6, 0.1); },
  chaptay: (p, t, o) => { p.bow(0.06).hand(1, 0.02, 0.93 + o[1], -0.17 + o[2], -0.7, 0.6, 0.5, -0.4).hand(-1, 0.05, 0.98 + o[1], -0.2 + o[2], -0.7, 0.6, 0.5, -0.4); },
  // chống gậy: nửa vòng đầu gậy đứng yên trên đất còn người đi tới, nửa vòng sau nhấc gậy đưa lên trước
  gay: (p, t, o) => { gay(p, 0.2, 0.012 * wave(t), o); }, di_gay: (p, t, o) => { const u = t < 0.5 ? 0 : (t - 0.5) * 2; gay(p, t < 0.5 ? 0.26 - 0.7 * t : -0.09 + 0.35 * (u * u * (3 - 2 * u)), 0.05 * Math.sin(u * Math.PI), o); },
  xach: (p, t, o) => { p.hold(1, 0.09 * wave(t)).hand(1, 0.29, 0.87 + o[1], 0.02 + o[2] + 0.012 * wave(t, 2)); },
  dat_t: (p, t, o) => { p.hand(1, 0.3, 0.85 + o[1], 0.03 + o[2]); }, dat_p: (p, t, o) => { p.hand(-1, 0.3, 0.85 + o[1], 0.03 + o[2]); },
  con_t: (p, t, o) => { p.hand(1, 0.5, 1.24 + o[1], 0.05 + o[2], 0, 0.4, 0.8, -0.2); }, con_p: (p, t, o) => { p.hand(-1, 0.5, 1.24 + o[1], 0.05 + o[2], 0, 0.4, 0.8, -0.2); },
  khoatay: (p, t, o) => { const a = hump(t, 0.02, 0.14, 0.4, 0.55), b = hump(t, 0.3, 0.42, 0.62, 0.78), c = hump(t, 0.74, 0.82, 0.88, 0.98), y = 1.05 + o[1]; p.twist(0.05 * wave(t)).nod(0.07 * wave(t, 2)); p.hand(-1, 0.18 + 0.12 * a - 0.06 * b, y - 0.16 + 0.26 * a + 0.12 * b + 0.1 * c + 0.03 * wave(t, 5), 0.2 + 0.16 * a + 0.12 * b + 0.05 * c + o[2], 0.6 + 0.7 * a); if (o[3] !== 1) p.hand(1, 0.2 + 0.1 * b, y - 0.2 + 0.3 * b + 0.08 * c + 0.03 * wave(t, 4), 0.16 + 0.18 * b + o[2], 0.6 + 0.8 * b); },
  vay: (p, t, o) => { p.bow(-0.03).hand(-1, 0.34 + 0.11 * wave(t, 2), 1.72 + o[1] - 0.02 * Math.abs(wave(t, 2)), 0.14 + o[2], 0.4, 0.8, 0.1, 0.1); },
  chi: (p, t, o) => { p.twist(0.12).hand(-1, 0.16, 1.42 + o[1] + 0.012 * wave(t, 2), 0.66 + o[2], 0.2); },
  chupanh: (p, t, o) => { p.hold(-1, 0); p.bow(-0.04).hand(1, 0.06, 1.47 + o[1], 0.34 + o[2], 0.9, 0.5, 0.6, 0).hand(-1, 0.06, 1.47 + o[1], 0.34 + o[2], 0.9, 0.5, 0.6, 0); },
  chedau: (p, t, o) => { p.bow(0.12).nod(0.18).hand(-1, 0.04, 1.79 + o[1], 0.14 + o[2], 0.5, 0.9, -0.2, 0.3); },
  quat: (p, t, o) => { p.hold(-1, 0.25, 0.5, 0.5 * wave(t, 2)); p.hand(-1, 0.05 + 0.07 * wave(t, 2), 1.2 + o[1], 0.29 + o[2], 0.5 + 0.35 * wave(t, 2)); },
  rot: (p, t, o) => { const k = hump(t, 0.1, 0.3, 0.7, 0.9); p.hold(-1, 0, -0.95 * k); p.nod(0.3).hand(1, 0.02, 0.98 + o[1], 0.36 + o[2], 1).hand(-1, 0.1 - 0.02 * k, 1.12 + 0.08 * k + o[1], 0.33 + o[2], 0.3 + 0.75 * k); },
  work: (p, t, o) => { p.bow(0.16).nod(0.26).hand(1, 0.1 + 0.02 * wave(t, 2), 1.06 + o[1] + 0.02 * wave(t, 3), 0.38 + o[2], 0.8).hand(-1, 0.1 + 0.05 * wave(t, 2, 0.2), 1.09 + o[1] + 0.03 * wave(t, 4), 0.36 + o[2] + 0.03 * wave(t, 2), 0.6); },
  chong: (p, t, o) => { p.hand(1, 0.23, 0.98 + o[1], 0.02 + o[2], -0.4, 1, 0.2, -0.5).hand(-1, 0.23, 0.98 + o[1], 0.02 + o[2], -0.4, 1, 0.2, -0.5); },
  lean: (p, t, o) => { const b = 0.006 * wave(t); p.bow(-0.03).hand(1, -0.1, 1.17 + b + o[1], 0.22 + o[2], 0.9, 0.7, 0.6, 0.1).hand(-1, -0.12, 1.13 + b + o[1], 0.25 + o[2], 0.9, 0.7, 0.6, 0.1); },
  baba: (p, t, o) => { p.nod(0.3).hand(1, 0.15, 1.12 + o[1], 0.33 + o[2], 0.7).hand(-1, 0.15, 1.12 + o[1], 0.33 + o[2], 0.7); }, // cầm tờ báo
  tea: (p, t, o) => { const k = hump(t, 0.55, 0.68, 0.76, 0.9); p.hold(-1, -0.7 * k).nod(-0.1 * k); p.hand(-1, 0.12 - 0.07 * k, 1.0 + 0.46 * k + o[1], 0.33 - 0.12 * k + o[2], 0.7, 0.5, 0.6, -0.1).hand(1, 0.15, 0.98 + o[1], 0.24 + o[2], 0.9); },
  // hàng vải trong chợ (sim/cho.js): hai tay giữ một đầu tấm vải; đặt thước mà vuốt; gấp đôi rồi vuốt; vác cuộn vải dài trên vai trái
  giuvai: (p, t, o) => { const b = 0.008 * wave(t); p.bow(0.05).nod(0.16).hand(1, 0.25, 1.1 + b + o[1], 0.4 + o[2], 0.85).hand(-1, 0.25, 1.1 + b + o[1], 0.4 + o[2], 0.85); },
  dovai: (p, t, o) => { const x = 0.24 * wave(t); p.hold(-1, 0, 1.5).bow(0.2).nod(0.3).twist(-0.12 * wave(t)).hand(1, 0.3 - 0.06 * wave(t, 2), 1.04 + o[1], 0.4 + o[2], 0.8).hand(-1, 0.1 + x, 1.06 + o[1], 0.42 + o[2] - 0.05 * Math.abs(wave(t)), 0.75); },
  gapvai: (p, t, o) => { const k = hump(t, 0.06, 0.3, 0.42, 0.6), v = hump(t, 0.62, 0.7, 0.86, 0.96); p.bow(0.17 + 0.05 * v).nod(0.28).hand(1, 0.36 - 0.3 * k, 1.05 + 0.2 * k + o[1], 0.4 + o[2], 0.8).hand(-1, 0.3 - 0.24 * v + 0.05 * k, 1.05 + 0.02 * v + o[1], 0.4 + o[2], 0.8); },
  duavai: (p, t, o) => { p.bow(0.1).nod(0.05).hand(1, 0.12, 1.14 + o[1], 0.5 + o[2], 0.8).hand(-1, 0.1, 1.15 + 0.008 * wave(t) + o[1], 0.52 + o[2], 0.8); },
  xemvai: (p, t, o) => { const k = hump(t, 0.1, 0.25, 0.7, 0.88); p.bow(0.1 + 0.14 * k).nod(0.24 + 0.1 * k).hand(-1, 0.16 - 0.05 * wave(t, 2) * k, 0.95 + 0.12 * k + o[1], 0.18 + 0.24 * k + o[2], 0.7).hand(1, 0.2, 0.96 + o[1], 0.16 + o[2], 0.6); },
  vac: (p, t, o) => { p.turn(B.Spine2, Z, -0.07).nod(-0.05).hand(1, 0.2, 1.5 + o[1], 0.3 + o[2], 0.2, 0.7, 0.5, 0.1); },
  giat: (p, t, o) => { const k = ease(clamp(t / 0.16, 0, 1)) * (1 - 0.75 * ease(clamp((t - 0.35) / 0.65, 0, 1))); p.bow(-0.2 * k).nod(-0.06 * k).turn(B.L_Clavicle, Z, 0.26 * k).turn(B.R_Clavicle, Z, -0.26 * k); p.hand(1, 0.24 - 0.1 * k, 0.9 + 0.44 * k + o[1], 0.03 + 0.19 * k + o[2], 0.9 * k).hand(-1, 0.24 - 0.1 * k, 0.9 + 0.5 * k + o[1], 0.03 + 0.19 * k + o[2], 0.9 * k); },
};
const off = (p, R, c = 0) => [0, p.J[B.Neck * 3 + 1] - R.stand.J[B.Neck * 3 + 1], p.J[B.Neck * 3 + 2] - R.stand.J[B.Neck * 3 + 2], c]; // vai đã dời đi đâu so với lúc đứng
const on = (base, u, c) => (p, t, R) => { base(p, t, R); u(p, t, off(p, R, c)); };
const D = (n, s, u, f = '') => [n, s, f, on(stand, u)], W = (u, base = walk, c = 1) => [24, 1, 'd', on(base, u, c)], S = (n, s, u, f = '', bow) => [n, s, f, on((p, t, R) => sit(p, t, R, bow), u)];
const knees = (p, R, dy, dx = 0, dz = 0) => { p.move(dx, dy, dz); for (const s of [1, -1]) { const f = R.stand.j(s > 0 ? B.L_Foot : B.R_Foot); p.foot(s, f[0] * s, f[1], f[2], R.stand); } }; // hạ người, hai bàn chân ở yên chỗ cũ

const DEF = {
  // đi, chạy
  walk: [24, 1, 'd', walk], cham: [24, 1, 'd', slow], chay: [20, 1, 'd', jog], chay_chedau: [20, 1, 'd', on(jog, U.chedau)],
  di_phone: W(U.phone), di_o: W(U.o), di_be: W(U.be), di_ganh: W(U.ganh), di_chaptay: W(U.chaptay, slow), di_xach: W(U.xach), di_gay: W(U.di_gay, slow), di_dat_t: W(U.dat_t), di_dat_p: W(U.dat_p), di_con_t: W(U.con_t), di_con_p: W(U.con_p), di_khoatay: W(U.khoatay), di_vay: W(U.vay), di_vac: W(U.vac), di_lui: [24, 1, 'd', (p, t, R) => { walk(p, 1 - t, R); U.vac(p, t, off(p, R, 1)); }],
  di_quet: [24, 1, 'd', (p, t, R) => { slow(p, t, R); sweep(p, t, R); }],
  // đứng
  stand: [8, 4.5, '', stand], phone: D(12, 5, U.phone), o: D(6, 4, U.o), be: D(6, 4, U.be), ganh: D(6, 4, U.ganh), chaptay: D(8, 5, U.chaptay), xach: D(6, 4, U.xach), gay: D(6, 4, U.gay), dat_t: D(4, 4, U.dat_t), dat_p: D(4, 4, U.dat_p), con_t: D(4, 4, U.con_t), con_p: D(4, 4, U.con_p),
  talk: D(36, 5.2, U.khoatay), khoatay: D(36, 4.2, U.khoatay), work: D(20, 3.2, U.work), chong: D(8, 5, U.chong), lean: D(8, 5, U.lean), vay: D(16, 1.5, U.vay), chi: D(8, 2, U.chi), chupanh: D(8, 4, U.chupanh), chedau: D(6, 3, U.chedau), rot: D(20, 4, U.rot), giatminh: D(12, 1.3, U.giat, '1'),
  giuvai: D(8, 4, U.giuvai), dovai: D(20, 3.4, U.dovai), gapvai: D(24, 2.9, U.gapvai), duavai: D(6, 3, U.duavai), xemvai: D(20, 4.4, U.xemvai), vac: D(6, 4, U.vac),
  // đứng nghỉ một chân: hông lệch, gối kia chùng
  dung: [10, 6, '', (p, t, R) => { stand(p, t, R); knees(p, R, -0.012, 0.035 + 0.006 * wave(t)); p.turn(B.Spine, Z, -0.05).turn(B.Spine2, Z, 0.045); p.hand(-1, 0.25, 0.9, 0.07); }],
  // tập dưỡng sinh: hai tay nâng lên ngang vai theo hơi thở, ấn xuống, dồn trọng tâm sang trái rồi sang phải
  duongsinh: [40, 9, '', (p, t, R) => { const u = 0.5 - 0.5 * cos(t * TAU * 2), s = sin(t * TAU), wd = 0.21; stand(p, t, R); p.move(0.09 * s, -0.09 - 0.05 * (1 - u), 0); const y = R.stand.J[B.L_Foot * 3 + 1]; p.foot(1, wd, y, 0, R.stand, 0.25).foot(-1, wd, y, 0, R.stand, 0.25); p.twist(0.35 * s); const o = p.J[0], a = 0.35 * s, c = cos(a), n = sin(a), H = (sd, x, yy, z) => { const X0 = x * sd; p.hand(sd, (o + X0 * c + z * n) * sd, yy, -X0 * n + z * c, 0.9, 0.7, 0.7, 0); }; H(1, 0.2, 0.92 + 0.44 * u, 0.3 + 0.18 * u); H(-1, 0.2, 0.92 + 0.44 * u, 0.3 + 0.18 * u); }],
  vuonvai: [30, 7, '', (p, t, R) => { const u = hump(t, 0.05, 0.35, 0.6, 0.95); stand(p, t, R); p.bow(-0.12 * u); for (const s of [1, -1]) p.hand(s, 0.24 + 0.16 * sin(u * Math.PI), 0.88 + 1.0 * u, 0.04 + 0.03 * u, 0, 1, 0.1, 0.1); }], // vươn vai
  quet: [20, 1.7, '', (p, t, R) => { stand(p, t, R); knees(p, R, -0.03); sweep(p, t, R); }],
  nhat: [24, 2.2, '1', (p, t, R) => { const k = hump(t, 0.04, 0.42, 0.52, 0.96); stand(p, t, R); knees(p, R, -0.42 * k, 0, -0.16 * k); p.bow(1.2 * k).nod(-0.25 * k); const n = p.j(B.Neck); p.hand(-1, 0.14 + 0.1 * (1 - k), 0.9 - 0.82 * k, 0.03 + 0.38 * k); p.hand(1, 0.24 - 0.08 * k, 0.9 - 0.32 * k, 0.04 + (n[2] - 0.05) * 0.55 * k, 0.5 * k); }],
  // ngồi
  sit: [8, 4.5, '', (p, t, R) => { sit(p, t, R); lap(p, t); }], tea: S(36, 7, U.tea), sitphone: S(12, 5, U.phone, '', 0.34), sitwork: S(20, 3.2, U.work, '', 0.24), ngoi_khoatay: S(36, 4.6, U.khoatay), ngoi_vay: S(16, 1.5, U.vay), ngoi_chi: S(8, 2, U.chi), ngoi_rot: S(20, 4, U.rot, '', 0.24), ngoi_giatminh: S(12, 1.3, U.giat, '1'), quat: S(16, 1.6, U.quat), ngoi_baba: S(8, 5, U.baba), xom: [8, 4.5, '', (p, t, R) => { squat(p, t, R); p.hand(1, 0.05, 0.5, 0.36, 0.6, 0.6, 0.4, 0).hand(-1, 0.03, 0.54, 0.38, 0.6, 0.6, 0.4, 0); }],
  // ngồi xuống: chạy xuôi là ngồi, chạy ngược là đứng dậy. Người chúi ra trước rồi hông mới hạ
  ngoixuong: [16, 0.95, '1', (p, t, R) => { const k = ease(t), l = Math.sin(t * Math.PI), a = R._a || (R._a = new Pose()), y = R.stand.J[B.L_Foot * 3 + 1]; sit(a, 0, R); lap(a, 0); stand(p, 0, R); p.move(0, (R.seat - R.stand.J[1]) * k, -0.04 * k - 0.06 * l); const f = R.stand.j(B.L_Foot), g = R.stand.j(B.R_Foot), st = ease(clamp((t - 0.45) / 0.55, 0, 1)); p.foot(1, f[0] + (0.15 - f[0]) * st, y, f[2] + (0.35 - f[2]) * st, R.stand, 0.18 * st).foot(-1, -g[0] + (0.17 + g[0]) * st, y, g[2] + (0.33 - g[2]) * st, R.stand, 0.24 * st); p.bow(0.16 * k + 0.5 * l).nod(-0.1 * k - 0.25 * l); const h = R.stand.j(B.L_Hand), n = p.j(B.Neck), z = h[2] + (0.27 - h[2]) * k + 0.1 * l, w = Math.min(h[1] + (0.575 - h[1]) * k, n[1] - 0.1); p.hand(1, h[0] + (0.15 - h[0]) * k, w, z, 0.9 * k).hand(-1, h[0] + (0.13 - h[0]) * k, w, z + 0.02 * k, 0.9 * k); }],
};
// chổi cán dài: hai tay một cán, thân xoay qua lại
function sweep(p, t) { const s = wave(t), c = cos(t * TAU); p.bow(0.26).nod(0.12).twist(0.22 * s); p.hand(-1, 0.06 - 0.12 * s, 0.98 + 0.02 * c, 0.42 + 0.03 * c, 0.4).hand(1, -0.02 + 0.06 * s, 1.18, 0.3, 0.6); p.hold(-1, -0.56, 0.35 * s, 0); } // cán chổi chúc ra trước, đầu chổi quét ngang mặt đất

function gay(p, tz, up, o) { const hz = 0.12 + 0.35 * (tz - 0.12); p.hand(-1, 0.27, 0.86 + up + o[1] * 0.3, hz + o[2], 0.2); p.hold(-1, -Math.atan2(tz - hz, 0.84)); } // tz: đầu gậy ở đâu so với người, up: nhấc cao bao nhiêu

export const CLIPS = Object.entries(DEF).map(([name, [n, dur, flag]]) => ({ name, n, dur, once: flag === '1', loco: flag === 'd' }));
export const SITTING = new Set(['sit', 'tea', 'sitphone', 'sitwork', 'quat', 'xom', ...Object.keys(DEF).filter((k) => k.startsWith('ngoi_'))]);

// Nướng cả kho thành một mảng số: mỗi hàng một khung, mỗi xương hai ô RGBA (góc xoay; chỗ khớp). Đoạn lặp có thêm một hàng cuối trùng khung đầu cho mượt.
export function bakeClips(R) {
  let rows = 0; const ranges = {}; for (const c of CLIPS) { ranges[c.name] = [rows, c.n]; rows += c.n + 1; }
  const data = new Float32Array(rows * NB * 8), p = new Pose(); let row = 0;
  for (const c of CLIPS) { const fn = DEF[c.name][3]; for (let f = 0; f <= c.n; f++, row++) { fn(p, c.once ? f / c.n : (f % c.n) / c.n, R); p.props(); for (let b = 0; b < NB; b++) { const o = (row * NB + b) * 8, q = b * 4; const s = data[o - NB * 8] * p.Q[q] + data[o - NB * 8 + 1] * p.Q[q + 1] + data[o - NB * 8 + 2] * p.Q[q + 2] + data[o - NB * 8 + 3] * p.Q[q + 3] < 0 ? -1 : 1; for (let k = 0; k < 4; k++) data[o + k] = p.Q[q + k] * s; for (let k = 0; k < 3; k++) data[o + 4 + k] = p.J[b * 3 + k]; } } }
  const cyc = (fn) => stride(Array.from({ length: 24 }, (_, i) => { const q = new Pose(); fn(q, i / 24, R); return q; }));
  return { data, rows, ranges, stride: { walk: cyc(walk), cham: cyc(slow), chay: cyc(jog) } };
}
// Bước chân khớp mặt đất: bàn chân nào đang tì thì đất phải trôi ngược lại đúng bằng nó. steps: mỗi khung đất trôi bao nhiêu mét
const TI = [B.L_Foot, B.R_Foot, B.L_Toe0, B.R_Toe0], high = (p, b) => p.J[b * 3 + 1] - (b === B.L_Toe0 || b === B.R_Toe0 ? 0.004 : 0.103); // chỗ tì: cổ chân lúc đặt gót, mũi chân lúc đẩy đi
export function steps(L) { const n = L.length, D = [], got = []; for (let i = 0; i < n; i++) { let best = 0, by = 1e9; const a = L[i], c = L[(i + 1) % n]; for (const b of TI) { const y = Math.max(high(a, b), high(c, b)); if (y < by) { by = y; best = b; } } const d = a.J[best * 3 + 2] - c.J[best * 3 + 2]; D.push(by < 0.03 && d > 0 ? d : null); if (D[i] !== null) got.push(d); } const mean = got.reduce((s, v) => s + v, 0) / (got.length || 1); return D.map((d) => (d === null ? mean : d)); } // lúc cả hai chân rời đất (chạy): lấy trung bình
export const stride = (L) => steps(L).reduce((s, v) => s + v, 0);
// Lấy lại khung theo quãng đường thay vì theo giờ: người đi đều thì bàn chân đang tì đứng yên tuyệt đối trên đất
export function evenSteps(L) {
  const n = L.length, D = steps(L), sum = D.reduce((s, v) => s + v, 0), out = []; let i = 0, acc = 0;
  for (let f = 0; f < n; f++) { const w = (f / n) * sum; while (acc + D[i] < w) acc += D[i++]; out.push(new Pose().from(L[i]).mix(L[(i + 1) % n], (w - acc) / D[i])); }
  return out;
}
