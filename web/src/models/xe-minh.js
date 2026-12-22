// Xe của Minh: xe số đỏ kiểu Wave, Dream đã chạy nhiều năm. Vỏ nhựa cong mượt, vành nan hoa, phuộc, giảm xóc lò xo, máy nằm ngang, ống xả bên phải.
// Dựng riêng vì nó luôn ở giữa màn hình; xe của dòng xe vẫn dùng bản nhẹ trong vehicles.js. Trục: x tới trước, y lên, z sang phải; các mốc (trục bánh, yên, tay lái) giữ đúng như bản nhẹ.
// Trả về { g, joint }: joint[i] là khớp của đỉnh i (0 thân · 1 cổ, tay lái, đèn · 2 chân phuộc, chắn bùn trước · 3 bánh sau · 4 bánh trước), xem actors/bike-look.js.
import { G } from '../core/geo.js';

const FX = 0.63, RX = -0.6, R = 0.29, PI = Math.PI;
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const smooth = (P, k) => { const o = []; for (let i = 0; i < P.length - 1; i++) for (let s = 0; s < k; s++) { const p = (j) => P[Math.max(0, Math.min(P.length - 1, i + j))]; o.push(P[i].map((_, q) => cr(p(-1)[q], p(0)[q], p(1)[q], p(2)[q], s / k))); } o.push(P[P.length - 1]); return o; };

// Lưới (i, j) → điểm, pháp tuyến mượt tính từ chính mặt cong. Mặt trước quay về phía (dọc i) × (dọc j). hai: vẽ cả mặt sau.
function sheet(g, n, m, f, { two = false, flip = false } = {}) {
  const P = [], N = [], M = m + 1; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) P.push(f(i / n, j / m)); const at = (i, j) => P[i * M + j];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = at(Math.max(0, i - 1), j), c = at(Math.min(n, i + 1), j), d = at(i, Math.max(0, j - 1)), e = at(i, Math.min(m, j + 1)), u = c.map((v, q) => v - a[q]), w = e.map((v, q) => v - d[q]), v = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...v); N.push(l < 1e-10 ? null : v.map((k) => k / l)); }
  for (const i of [0, n]) if (!N[i * M]) { const o = i ? n - 1 : 1, s = [0, 0, 0]; for (let j = 0; j < m; j++) if (N[o * M + j]) for (let q = 0; q < 3; q++) s[q] += N[o * M + j][q]; const l = Math.hypot(...s) || 1; for (let j = 0; j <= m; j++) N[i * M + j] = s.map((k) => k / l); } // chỏm chụm một điểm: lấy hướng trung bình của vòng kế bên
  for (const s of two ? [1, -1] : [flip ? -1 : 1]) {
    const b = g.count; P.forEach((p, k) => { const v = N[k] || [0, 1, 0]; g.v(p[0], p[1], p[2], v[0] * s, v[1] * s, v[2] * s); });
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = b + i * M + j, c = a + M; if (s > 0) g.idx.push(a, c, c + 1, a, c + 1, a + 1); else g.idx.push(a, c + 1, c, a, a + 1, c + 1); }
  } return g;
}
// Khối vỏ chạy dọc thân xe: S = [[x, đáy, đỉnh, nửa bề ngang, độ vuông], ...]; mặt cắt là hình bầu dục vuông dần (2 tròn, 4 gần như hộp bo góc).
function shell(g, S, seg = 16, sub = 4) {
  const T = smooth(S, sub), n = T.length - 1, sg = (v, e) => Math.sign(v) * Math.abs(v) ** (2 / e), p = (k, a) => { const [x, y0, y1, w, e] = T[k]; return [x, (y0 + y1) / 2 + ((y1 - y0) / 2) * sg(Math.sin(a), e), w * sg(Math.cos(a), e)]; };
  const up = T[n][0] > T[0][0]; sheet(g, n, seg, (u, v) => p(Math.round(u * n), v * PI * 2), { flip: !up });
  for (const k of [0, n]) { const t = T[k], d = (k === n) === up ? 1 : -1, c = g.v(t[0], (t[1] + t[2]) / 2, 0, d, 0, 0), b = g.count; for (let j = 0; j <= seg; j++) { const q = p(k, (j / seg) * PI * 2); g.v(q[0], q[1], q[2], d, 0, 0); } for (let j = 0; j < seg; j++) d > 0 ? g.idx.push(c, b + j + 1, b + j) : g.idx.push(c, b + j, b + j + 1); }
}
// Ống uốn cong theo nhiều điểm
function pipe(g, P, r, seg = 6, sub = 4) {
  const T = smooth(P.map((p) => [p[0], p[1], p[2], p[3] || r]), sub), n = T.length - 1; let px = null; const F = T.map((t, i) => { const a = T[Math.max(0, i - 1)], b = T[Math.min(n, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; for (let q = 0; q < 3; q++) d[q] /= l; let u = px || (Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]); const k = u[0] * d[0] + u[1] * d[1] + u[2] * d[2]; u = u.map((v, q) => v - d[q] * k); const m = Math.hypot(...u) || 1; u = u.map((v) => v / m); px = u; return [u, [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]]; });
  return sheet(g, n, seg, (s, v) => { const i = Math.round(s * n), [u, w] = F[i], a = v * PI * 2, c = Math.cos(a) * T[i][3], q = Math.sin(a) * T[i][3]; return [T[i][0] + u[0] * c + w[0] * q, T[i][1] + u[1] * c + w[1] * q, T[i][2] + u[2] * c + w[2] * q]; });
}
// Vành xuyến quanh trục z; prof: các điểm [bán kính, z] của mặt cắt khép kín, đi ngược kim đồng hồ khi z sang phải, bán kính lên trên
const ring = (g, x, y, prof, n) => sheet(g, prof.length - 1, n, (u, v) => { const p = prof[Math.round(u * (prof.length - 1))], a = v * PI * 2; return [x + Math.cos(a) * p[0], y + Math.sin(a) * p[0], p[1]]; }, { flip: true });
const oval = (r, w, h, k) => Array.from({ length: k + 1 }, (_, i) => { const a = (i / k) * PI * 2; return [r + Math.sin(a) * h, Math.cos(a) * w]; });
const disc = (g, x, y, z, r, n, d) => { const c = g.v(x, y, z, 0, 0, d), b = g.count; for (let i = 0; i <= n; i++) { const a = (i / n) * PI * 2; g.v(x + Math.cos(a) * r, y + Math.sin(a) * r, z, 0, 0, d); } for (let i = 0; i < n; i++) d > 0 ? g.idx.push(c, b + i, b + i + 1) : g.idx.push(c, b + i + 1, b + i); };
const drum = (g, x, y, r, z0, z1, n = 14) => { ring(g, x, y, [[r, z1], [r, z0]], n); disc(g, x, y, z1, r, n, 1); disc(g, x, y, z0, r, n, -1); }; // trống tròn nằm ngang

export function xeMinh(lod = 1) {
  const g = new G(), J = [], q = lod ? 1 : 0.6, n = (v) => Math.max(5, Math.round(v * q)), sub = lod ? 4 : 2, as = (j, f) => { f(); while (J.length < g.count) J.push(j); };
  const son = () => g.color(0xe2e2e2, 1).gloss(0.62), den = () => g.rgb(0.022, 0.022, 0.025).gloss(0.12), nhua = () => g.rgb(0.05, 0.05, 0.055).gloss(0.28), inox = () => g.rgb(0.46, 0.47, 0.49).gloss(0.85), nhom = () => g.rgb(0.2, 0.205, 0.215).gloss(0.4);

  // ----- hai bánh -----
  const wheel = (x, w) => {
    g.rgb(0.02, 0.02, 0.022).gloss(0.05); ring(g, x, R, oval(R - w * 0.56, w * 0.5, w * 0.56, n(10)), n(44));
    inox(); ring(g, x, R, [[R - w * 1.02, w * 0.4], [R - w * 1.28, w * 0.3], [R - w * 1.28, -w * 0.3], [R - w * 1.02, -w * 0.4], [R - w * 1.02, w * 0.4]].reverse(), n(44));
    nhom(); drum(g, x, R, 0.052, -0.055, 0.055, n(14)); g.rgb(0.3, 0.3, 0.32).gloss(0.6); drum(g, x, R, 0.02, -0.085, 0.085, 8);
    g.rgb(0.42, 0.43, 0.45).gloss(0.7); const k = lod ? 24 : 12, ro = R - w * 1.24; for (let i = 0; i < k; i++) { const a = (i / k) * PI * 2, s = i & 1 ? 1 : -1, b = a + (i & 2 ? 0.42 : -0.42); g.tube([x + Math.cos(b) * 0.047, R + Math.sin(b) * 0.047, s * 0.036], [x + Math.cos(a) * ro, R + Math.sin(a) * ro, 0], 0.0032, 3); } // nan hoa đan chéo
  };
  as(4, () => wheel(FX, 0.078)); as(3, () => wheel(RX, 0.09));

  // ----- phuộc trước và chắn bùn trước -----
  const mud = (x, y, r, a0, a1, w, d, seg) => sheet(g, seg, 6, (u, v) => { const a = ((a0 + (a1 - a0) * u) * PI) / 180, t = v * 2 - 1, k = r - d * t * t, sw = w * (0.8 + 0.2 * Math.sin(u * PI)); return [x + Math.cos(a) * k, y + Math.sin(a) * k, t * sw]; }, { two: true });
  as(2, () => {
    const top = [0.445, 0.84], ax = [FX - 0.012, R]; for (const s of [-1, 1]) { inox(); g.tube([ax[0] - (ax[0] - top[0]) * 0.42, R + (top[1] - R) * 0.42, s * 0.068], [top[0], top[1], s * 0.064], 0.0135, n(9)); g.rgb(0.13, 0.13, 0.14).gloss(0.45).tube([ax[0], R, s * 0.07], [ax[0] - (ax[0] - top[0]) * 0.5, R + (top[1] - R) * 0.5, s * 0.068], 0.021, n(10)); }
    son(); mud(FX, R, R + 0.062, 8, 172, 0.066, 0.034, n(20)); nhua(); mud(FX, R, R + 0.05, -18, 10, 0.05, 0.02, 4);
  });

  // ----- cổ xe: chụp đèn, mặt đồng hồ, tay lái, gương, đèn báo rẽ -----
  as(1, () => {
    nhua(); shell(g, [[0.36, 0.8, 0.95, 0.05, 2.6], [0.41, 0.79, 0.95, 0.075, 2.6], [0.47, 0.8, 0.94, 0.06, 2.4]], 12, 2); // cổ che chỗ tay lái vào yếm
    son(); shell(g, [[0.335, 0.985, 1.035, 0.07, 2.6], [0.36, 0.955, 1.062, 0.118, 2.9], [0.41, 0.915, 1.082, 0.142, 3], [0.475, 0.885, 1.074, 0.136, 2.8], [0.545, 0.88, 1.046, 0.116, 2.5], [0.592, 0.895, 1.015, 0.092, 2.3], [0.606, 0.91, 0.998, 0.074, 2.2]], n(18), sub);
    for (const s of [-1, 1]) { son(); sheet(g, 6, n(10), (u, v) => { const a = v * PI * 2, r = 0.05 * (1 - 0.68 * u); return [0.43 - 0.022 * u + Math.cos(a) * r * 1.3, 1.0 + 0.027 * u + Math.sin(a) * r, s * (0.1 + 0.105 * u)]; }, { flip: s < 0 }); } // cánh chụp ôm ra hai tay lái
    const lens = (x, y, z, w, h, d, c, gl) => { g.rgb(...c).glow(gl).gloss(1); sheet(g, 4, n(14), (u, v) => { const a = v * PI * 2, k = Math.sin((u * PI) / 2); return [x + d * Math.cos((u * PI) / 2), y + Math.sin(a) * h * k, z + Math.cos(a) * w * k]; }, { flip: true }); g.glow(0); };
    inox(); shell(g, [[0.575, 0.888, 1.016, 0.1, 2.5], [0.61, 0.898, 1.004, 0.09, 2.5]], n(20), 1); lens(0.605, 0.951, 0, 0.083, 0.048, 0.02, [1, 0.95, 0.82], 0.85);
    for (const s of [-1, 1]) lens(0.549, 0.978, s * 0.104, 0.03, 0.016, 0.014, [0.9, 0.24, 0.015], 0.08);
    nhua(); sheet(g, 3, n(12), (u, v) => { const a = v * PI * 2; return [0.392 - Math.cos(a) * 0.04 * u, 1.0835 - Math.cos(a) * 0.012 * u - 0.004 * u, Math.sin(a) * 0.075 * u]; }, { flip: true }); g.rgb(0.75, 0.76, 0.72).gloss(0.5); sheet(g, 2, n(12), (u, v) => { const a = v * PI * 2; return [0.386 - Math.cos(a) * 0.026 * u, 1.0855 - Math.cos(a) * 0.008 * u, Math.sin(a) * 0.04 * u]; }, { flip: true }); // mặt đồng hồ
    for (const s of [-1, 1]) {
      inox(); pipe(g, [[0.415, 1.01, s * 0.12], [0.41, 1.026, s * 0.21], [0.392, 1.03, s * 0.3]], 0.0105, n(8), sub); den(); g.tube([0.409, 1.027, s * 0.215], [0.388, 1.031, s * 0.325], 0.0165, n(10)); g.rgb(0.35, 0.35, 0.37).gloss(0.6).tube([0.388, 1.031, s * 0.325], [0.3865, 1.0312, s * 0.333], 0.0175, n(10));
      nhua(); g.cube(0.408, 1.008, s * 0.2, 0.036, 0.04, 0.032); inox(); pipe(g, [[0.428, 1.024, s * 0.2], [0.442, 1.018, s * 0.25], [0.432, 1.012, s * 0.315]], 0.0055, 5, 3); // cụm công tắc, tay phanh
      pipe(g, [[0.41, 1.045, s * 0.195], [0.402, 1.12, s * 0.215], [0.378, 1.175, s * 0.262]], 0.0055, 5, 3); nhua(); // cần gương
      sheet(g, 4, n(14), (u, v) => { const a = v * PI * 2, k = Math.sin((u * PI) / 2); return [0.372 + 0.024 * Math.cos((u * PI) / 2), 1.197 + Math.sin(a) * 0.043 * k, s * 0.285 + Math.cos(a) * 0.063 * k]; }, { two: true }); g.rgb(0.32, 0.37, 0.42).gloss(1); sheet(g, 1, n(14), (u, v) => { const a = v * PI * 2; return [0.3695, 1.197 + Math.sin(a) * 0.041 * u, s * 0.285 + Math.cos(a) * 0.06 * u]; }, { two: true });
    }
  });

  // ----- thân -----
  as(0, () => {
    // yếm: tấm cong ôm hai ống chân, mép vuốt về sau; mặt trong nhựa xám
    const yem = (d) => (u, v) => { const t = v * 2 - 1, a = Math.abs(t), y = 0.33 + 0.55 * u, w = 0.105 + 0.095 * Math.sin(Math.min(1, 0.2 + u * 0.95) * PI * 0.62) - 0.045 * Math.max(0, (u - 0.6) / 0.4) ** 2; return [0.36 + 0.075 * u + 0.035 * Math.sin(u * PI) - 0.115 * a * a * a - d, y - 0.05 * a * a * (1 - u) - 0.075 * a ** 4 * u ** 3, t * w]; };
    son(); sheet(g, n(10), n(14), yem(0)); g.rgb(0.16, 0.16, 0.17).gloss(0.2); sheet(g, n(10), n(14), yem(0.01), { flip: true });
    nhua(); sheet(g, 6, 4, (u, v) => { const p = yem(0)(0.12 + u * 0.62, 0.5 + (v - 0.5) * (0.36 - 0.14 * u)); p[0] += 0.004; return p; }); // khe gió giữa yếm
    // sống thân: thấp ở chỗ bước chân, phình dưới yên, vuốt lên đuôi
    son(); shell(g, [[0.385, 0.52, 0.8, 0.04, 2.4], [0.33, 0.45, 0.74, 0.062, 2.6], [0.2, 0.4, 0.6, 0.075, 2.8], [0.06, 0.39, 0.57, 0.088, 2.8], [-0.08, 0.41, 0.63, 0.108, 2.8], [-0.2, 0.45, 0.72, 0.13, 2.8], [-0.4, 0.51, 0.765, 0.14, 2.7], [-0.62, 0.585, 0.775, 0.128, 2.6], [-0.8, 0.645, 0.775, 0.1, 2.4], [-0.92, 0.695, 0.77, 0.068, 2.2]], n(20), sub);
    // ốp hông xám và vạch tem bạc chạy dọc sườn
    for (const s of [-1, 1]) { const y0 = (x) => 0.41 + 0.33 * Math.max(0, -0.1 - x) + 0.04 * Math.max(0, x), W = (x) => (x > -0.1 ? 0.098 + (0.05 - x) * 0.13 : x > -0.45 ? 0.12 + (-0.1 - x) * 0.075 : 0.146 - (-0.45 - x) * 0.1);
      nhua(); sheet(g, n(10), 4, (u, v) => { const x = 0.05 - 0.6 * u, b = Math.sin(v * PI) * 0.009; return [x, y0(x) + 0.01 + v * 0.105 * (0.55 + 0.45 * Math.sin(Math.min(1, u * 1.5 + 0.2) * PI * 0.5)), s * (W(x) + b - 0.004)]; }, { flip: s > 0 });
      g.rgb(0.62, 0.62, 0.6).gloss(0.6); sheet(g, n(10), 1, (u, v) => { const x = -0.16 - 0.62 * u, w = 0.012 * (1 - u * 0.75); return [x, 0.665 + 0.1 * u * u * 0.85 + 0.02 * u + (v - 0.5) * 2 * w, s * ((x > -0.42 ? 0.1275 + (-0.16 - x) * 0.05 : 0.1405 - (-0.42 - x) * 0.112) + 0.0035)]; }, { flip: s > 0 }); }
    // yên dài hai người, hơi gờ giữa
    g.rgb(0.028, 0.027, 0.027).gloss(0.1); shell(g, [[0.02, 0.68, 0.735, 0.045, 2.4], [-0.04, 0.7, 0.79, 0.085, 2.6], [-0.16, 0.72, 0.818, 0.118, 2.8], [-0.34, 0.735, 0.832, 0.14, 2.9], [-0.46, 0.745, 0.846, 0.142, 2.9], [-0.64, 0.755, 0.852, 0.132, 2.8], [-0.8, 0.765, 0.842, 0.108, 2.6], [-0.86, 0.775, 0.815, 0.07, 2.3]], n(18), sub);
    g.rgb(0.3, 0.3, 0.3).gloss(0.2); for (const s of [-1, 1]) pipe(g, [[-0.05, 0.735, s * 0.09], [-0.34, 0.757, s * 0.1425], [-0.64, 0.776, s * 0.134], [-0.83, 0.787, s * 0.094]], 0.0032, 4, 3); // đường viền yên
    // tay dắt sau, đèn hậu, xi nhan, chắn bùn sau, biển số
    inox(); pipe(g, [[-0.62, 0.77, 0.15], [-0.84, 0.8, 0.14], [-0.965, 0.815, 0.085], [-0.985, 0.818, 0], [-0.965, 0.815, -0.085], [-0.84, 0.8, -0.14], [-0.62, 0.77, -0.15]], 0.0105, n(8), sub);
    g.rgb(0.85, 0.03, 0.02).glow(0.6).gloss(0.9); shell(g, [[-0.89, 0.69, 0.768, 0.075, 2.5], [-0.93, 0.692, 0.766, 0.071, 2.5], [-0.955, 0.7, 0.758, 0.055, 2.3]], n(16), 2); g.glow(0); for (const s of [-1, 1]) { nhua(); g.tube([-0.86, 0.71, s * 0.07], [-0.885, 0.708, s * 0.115], 0.008, 5); g.rgb(0.95, 0.3, 0.02).gloss(0.9).glow(0.1).ball(-0.892, 0.707, s * 0.125, 0.023, 8, 5, 0.85); g.glow(0); }
    nhua(); mud(RX, R, R + 0.075, 74, 190, 0.075, 0.03, n(14)); sheet(g, 4, 2, (u, v) => [-0.885 - 0.075 * u, 0.67 - 0.25 * u, (v - 0.5) * 0.15], { two: true }); g.rgb(0.82, 0.82, 0.78).gloss(0.15); sheet(g, 1, 1, (u, v) => [-0.912 - 0.044 * u, 0.605 - 0.14 * u, (v - 0.5) * 0.19], { two: true }); g.rgb(0.05, 0.05, 0.06).gloss(0); for (const [y, w, k] of [[0.575, 0.013, 4], [0.505, 0.017, 5]]) for (let i = 0; i < k; i++) { const z = (i - (k - 1) / 2) * w * 1.75, x = -0.912 - 0.044 * ((0.605 - y) / 0.14) - 0.003; g.quad([x + 0.006, y + 0.02, z - w * 0.6], [x - 0.006, y - 0.02, z - w * 0.6], [x - 0.006, y - 0.02, z + w * 0.6], [x + 0.006, y + 0.02, z + w * 0.6]); } // hai hàng chữ số chỉ là vệt đậm, không phải biển thật
    // máy nằm ngang: lốc tròn, xi-lanh có cánh tản nhiệt, hộp xích, gác chân
    nhom(); shell(g, [[-0.29, 0.25, 0.4, 0.07, 3], [-0.2, 0.19, 0.42, 0.105, 3.2], [-0.02, 0.18, 0.4, 0.108, 3.2], [0.07, 0.24, 0.38, 0.08, 3]], n(16), sub); g.rgb(0.29, 0.295, 0.31).gloss(0.55); for (const s of [-1, 1]) { drum(g, -0.1, 0.29, 0.088, s > 0 ? 0.09 : -0.126, s > 0 ? 0.126 : -0.09, n(18)); g.rgb(0.2, 0.2, 0.215); drum(g, -0.1, 0.29, 0.05, s > 0 ? 0.12 : -0.133, s > 0 ? 0.133 : -0.12, n(14)); g.rgb(0.29, 0.295, 0.31); }
    nhom(); for (let i = 0; i < (lod ? 7 : 4); i++) { const x = 0.07 + i * (lod ? 0.0165 : 0.03); shell(g, [[x, 0.262, 0.372, 0.074, 3.4], [x + 0.007, 0.262, 0.372, 0.074, 3.4]], 12, 1); } g.shade(0.8); shell(g, [[0.06, 0.28, 0.356, 0.055, 3], [0.2, 0.275, 0.36, 0.062, 3], [0.232, 0.29, 0.345, 0.045, 2.6]], 12, 2);
    g.rgb(0.09, 0.09, 0.1).gloss(0.35); g.box(-0.575, 0.305, -0.128, -0.2, 0.36, -0.092, 'xXyYzZ'); g.box(-0.575, 0.235, -0.128, -0.2, 0.262, -0.092, 'xXyYzZ'); drum(g, -0.59, R + 0.005, 0.066, -0.128, -0.092, n(14)); // hộp xích
    g.rgb(0.11, 0.11, 0.12).gloss(0.4); for (const s of [-1, 1]) g.tube([-0.2, 0.36, s * 0.088], [RX, R, s * 0.094], 0.0165, 6); // càng sau
    for (const s of [-1, 1]) { inox(); g.tube([RX + 0.005, R + 0.01, s * 0.135], [-0.505, 0.6, s * 0.142], 0.011, 7); g.rgb(0.55, 0.09, 0.05).gloss(0.5); const k = lod ? 44 : 14, C = []; for (let i = 0; i <= k; i++) { const t = i / k, a = t * PI * 2 * 6.5, bx = RX + 0.005 + 0.1 * (0.28 + t * 0.6), by = R + 0.01 + 0.3 * (0.28 + t * 0.6); C.push([bx + Math.cos(a) * 0.0235, by, s * 0.138 + Math.sin(a) * 0.0235]); } for (let i = 0; i < k; i++) g.tube(C[i], C[i + 1], 0.0045, 3); }
    nhom(); g.tube([-0.02, 0.215, -0.245], [-0.02, 0.215, 0.245], 0.0095, 6); den(); for (const s of [-1, 1]) { g.tube([-0.02, 0.217, s * 0.165], [-0.02, 0.217, s * 0.25], 0.0165, 8); g.tube([-0.41, 0.35, s * 0.12], [-0.42, 0.35, s * 0.22], 0.0145, 8); }
    inox(); pipe(g, [[0.0, 0.25, 0.115], [0.09, 0.222, 0.165], [0.125, 0.235, 0.19]], 0.006, 5, 3); pipe(g, [[-0.06, 0.27, -0.13], [0.06, 0.225, -0.165], [0.13, 0.24, -0.185]], 0.006, 5, 3); g.rgb(0.1, 0.1, 0.11).tube([-0.12, 0.2, -0.1], [-0.27, 0.115, -0.17], 0.009, 5); // cần phanh, cần số, chân chống
    // ống xả bên phải: cổ uốn từ đầu máy vòng xuống, bầu dài có ốp chắn nhiệt
    g.rgb(0.36, 0.33, 0.29).gloss(0.7); pipe(g, [[0.2, 0.285, 0.03], [0.225, 0.215, 0.075], [0.14, 0.172, 0.125], [-0.1, 0.168, 0.15], [-0.3, 0.2, 0.158]], 0.0135, n(8), sub); inox(); pipe(g, [[-0.28, 0.197, 0.158, 0.016], [-0.35, 0.21, 0.162, 0.036], [-0.55, 0.252, 0.17, 0.044], [-0.8, 0.306, 0.178, 0.044], [-0.86, 0.319, 0.179, 0.03]], 0.04, n(14), sub); g.rgb(0.012, 0.012, 0.012).gloss(0); { const c = [-0.868, 0.321, 0.179]; g.tube(c, [-0.858, 0.318, 0.179], 0.021, 8); }
    g.rgb(0.1, 0.1, 0.105).gloss(0.3); sheet(g, n(8), 5, (u, v) => { const x = -0.42 - 0.3 * u, a = -0.5 + v * 1.5; return [x - Math.sin(a) * 0.01, 0.2245 + (-0.42 - x) * 0.216 + Math.sin(a) * 0.049, 0.166 + (-0.42 - x) * 0.033 + Math.cos(a) * 0.049]; }, { flip: true });
    nhua(); shell(g, [[0.16, 0.36, 0.42, 0.045, 2.6], [-0.3, 0.38, 0.48, 0.08, 2.8], [-0.52, 0.47, 0.58, 0.08, 2.6]], 10, 2); // khoang tối sau ốp, cho khỏi nhìn xuyên
  });
  return { g, joint: Uint8Array.from(J) };
}
