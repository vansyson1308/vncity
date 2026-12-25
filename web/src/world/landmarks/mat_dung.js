// Bộ phận mặt đứng cho các toà nhà phố dựng tay quanh Hồ Gươm (Bưu điện, nhà hát múa rối, Tràng Tiền Plaza, Tháp Hòa Phong):
// tường có ô cửa lõm, gờ chạy theo mặt bằng, chữ nổi bằng nét thẳng. Không có build() nên không tự thành công trình.
import { hash } from '../../core/util.js';

import { archPts } from './bo_phan.js';

// Đặt hệ toạ độ lên cạnh A→B của mặt bằng: x chạy dọc cạnh, +z ra ngoài khi đi A→B mà phía ngoài ở bên phải (mặt chính +z thì đi theo +x).
export function canh(g, A, B, fn) { const dx = B[0] - A[0], dz = B[1] - A[1]; g.push().move(A[0], 0, A[1]).rotY(Math.atan2(-dz, dx)); fn(Math.hypot(dx, dz)); g.pop(); }
export const chu4 = (g, x0, y0, x1, y1, z) => g.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
// Lùi (d < 0) hay nới (d > 0) một đường gấp khúc nhìn ra ngoài theo chiều của canh(); kin: đường khép kín.
export function lui(P, d, kin = false) {
  const n = P.length, N = (i) => { const a = P[(i + n) % n], b = P[(i + 1 + n) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; };
  return P.map((p, i) => { const a = kin || i > 0 ? N(i - 1) : N(0), b = kin || i < n - 1 ? N(i) : N(n - 2), k = 1 + a[0] * b[0] + a[1] * b[1]; const m = Math.max(0.45, k); return [p[0] + ((a[0] + b[0]) * d) / m, p[1] + ((a[1] + b[1]) * d) / m]; });
}
// Gờ, phào, mái đua chạy dọc đường P theo mặt cắt [[nhô ra, cao], ...] từ dưới lên.
export function go(g, P, cat, kin = false) {
  for (let k = 0; k < cat.length - 1; k++) { const a = lui(P, cat[k][0], kin), b = lui(P, cat[k + 1][0], kin), n = P.length - (kin ? 0 : 1);
    for (let i = 0; i < n; i++) { const j = (i + 1) % P.length; g.quad([a[i][0], cat[k][1], a[i][1]], [a[j][0], cat[k][1], a[j][1]], [b[j][0], cat[k + 1][1], b[j][1]], [b[i][0], cat[k + 1][1], b[i][1]]); } }
}
// Ô kính có khung: khung là tấm nền, các tấm kính nổi lên 3 cm. sang: phần ô sáng đèn ban đêm (0..1). chia: [cột, hàng].
export function kinh(g, x0, y0, x1, y1, z, { khung = 0xe8e4da, mau = 0x2b3a42, chia = [2, 1], vien = 0.07, sang = 0, seed = 0, am = 0xffd89a, quay = false } = {}) {
  g.mat().color(khung).gloss(0.1); chu4(g, x0, y0, x1, y1, z); const [n, m] = chia, w = (x1 - x0 - vien * (n + 1)) / n, h = (y1 - y0 - vien * (m + 1)) / m, den = hash(seed, 77) < sang;
  if (den) g.color(am).shade(0.085).gloss(0.5); else g.color(mau).gloss(0.6);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = x0 + vien + i * (w + vien), b = y0 + vien + j * (h + vien); if (!den) { chu4(g, a, b, a + w, b + h, z + 0.03); continue; }
    // trong nhà sáng từ trần xuống: đỉnh trên sáng, đỉnh dưới tối dần, mỗi tấm một độ, nên đêm nhìn vào thấy có chiều sâu chứ không phải tấm giấy phát sáng
    const u = hash(seed * 13 + i, 41 + j), tren = 0.5 + 0.42 * u, duoi = Math.max(0.05, 0.3 * hash(seed, 7 + i) * (1 - j / (m + 1))), at = (y) => duoi + (tren - duoi) * ((y - y0) / (y1 - y0)) ** 1.4, d = (x, y) => { g.glow(at(y)); return g.v(x, y, z + 0.03, 0, 0, 1); }; const q = [d(a, b), d(a + w, b), d(a + w, b + h), d(a, b + h)]; g.tri(q[0], q[1], q[2]); g.tri(q[0], q[2], q[3]);
    if (quay && !j) { const k = a + w * (0.12 + 0.3 * hash(seed + i, 5)), r = w * (0.3 + 0.35 * u), c = Math.min(h * 0.42, 0.55 + 0.5 * hash(seed + i, 9)); g.glow(0.03); chu4(g, k, b, Math.min(a + w, k + r), b + c, z + 0.045); } } // quầy, kệ bày sát kính: chỉ là bóng tối, không vẽ hàng
  g.glow(0).gloss(0);
}
// Dải tường từ x0 tới x1, y0 tới y1 có một hàng ô cửa cùng cao độ: o = [[tâm, rộng], ...], ya..yb. Má cửa lõm vào d, bên trong gọi ve(tâm, rộng, chỉ số).
export function tuongO(g, x0, x1, y0, y1, o, ya, yb, d, ve) {
  if (ya > y0) chu4(g, x0, y0, x1, ya, 0); if (yb < y1) chu4(g, x0, yb, x1, y1, 0);
  let a = x0; for (const [c, w] of o) { if (c - w / 2 > a + 0.01) chu4(g, a, ya, c - w / 2, yb, 0); a = c + w / 2; } if (x1 > a + 0.01) chu4(g, a, ya, x1, yb, 0);
  const c0 = g.c.slice(), f0 = g.f.slice();
  for (const [c, w] of o) { const l = c - w / 2, r = c + w / 2; g.shade(0.72); g.quad([l, ya, 0], [l, ya, -d], [l, yb, -d], [l, yb, 0]); g.quad([r, ya, -d], [r, ya, 0], [r, yb, 0], [r, yb, -d]); g.shade(0.8); g.quad([l, yb, -d], [r, yb, -d], [r, yb, 0], [l, yb, 0]); g.c = c0.slice(); g.quad([l, ya, 0], [r, ya, 0], [r, ya, -d], [l, ya, -d]); }
  o.forEach(([c, w], i) => { ve(c, w, i); g.c = c0.slice(); g.f = f0.slice(); });
}
// Hai góc trên của ô cửa vòm rộng w, chân vòm ở ys: lấp phần tường giữa vòm và ô chữ nhật; dày d thì có cả mặt trong lòng vòm. vanh: vành đắp nổi.
export function vom(g, c, ys, w, d, vanh = 0, K = 5, z = 0) {
  const A = archPts(w / 2, false, K), top = ys + w / 2; for (let k = 0; k < A.length - 1; k++) { const p = A[k], q = A[k + 1]; g.quad([c + p[0], ys + p[1], z], [c + q[0], ys + q[1], z], [c + q[0], top, z], [c + p[0], top, z]); }
  const c0 = g.c.slice(); g.shade(0.72); for (let k = 0; k < A.length - 1; k++) { const p = A[k], q = A[k + 1]; g.quad([c + p[0], ys + p[1], z - d], [c + q[0], ys + q[1], z - d], [c + q[0], ys + q[1], z], [c + p[0], ys + p[1], z]); } g.c = c0;
}
export function vanhVom(g, c, ys, w, day, z, K = 5) {
  const A = archPts(w / 2, false, K), k = (w / 2 + day) / (w / 2); for (let i = 0; i < A.length - 1; i++) { const p = A[i], q = A[i + 1], P = [p[0] * k, p[1] * k], Q = [q[0] * k, q[1] * k];
    g.quad([c + p[0], ys + p[1], z], [c + q[0], ys + q[1], z], [c + Q[0], ys + Q[1], z], [c + P[0], ys + P[1], z]); g.quad([c + P[0], ys + P[1], z], [c + Q[0], ys + Q[1], z], [c + Q[0], ys + Q[1], z - 0.08], [c + P[0], ys + P[1], z - 0.08]); }
}

// Mặt sau, mặt hông ít người đi: tường phẳng, cửa sổ phẳng nổi 3 cm, không đục lỗ.
export function matSau(g, P, y0, H, tang, buoc, mau, cao = 3.55, chat = 3) {
  for (let k = 0; k < P.length - 1; k++) canh(g, P[k], P[k + 1], (L) => { g.mat(chat).color(mau); chu4(g, 0, 0, L, H, 0); const n = Math.floor(L / buoc); for (let i = 0; i < n; i++) for (let t = 0; t < tang; t++) { const c = ((i + 0.5) * L) / n, y = y0 + t * cao; kinh(g, c - 0.75, y, c + 0.75, y + 1.5, 0.03, { chia: [1, 1], vien: 0.1, sang: 0.2, seed: k * 57 + i * 7 + t }); } });
}

// ----- chữ nổi: mỗi chữ là vài đường gấp khúc trong ô cao 1, rộng r. Chỉ dùng cho tên nhà đã có nguồn, không vẽ biểu trưng. -----
const N = { // [rộng, nét...]; nét là dãy x,y liền nhau
  A: [0.72, [0, 0, 0.36, 1, 0.72, 0], [0.13, 0.36, 0.59, 0.36]], B: [0.6, [0, 0, 0, 1, 0.42, 1, 0.54, 0.88, 0.54, 0.64, 0.42, 0.53, 0, 0.53], [0.42, 0.53, 0.6, 0.4, 0.6, 0.13, 0.46, 0, 0, 0]], C: [0.64, [0.64, 0.8, 0.46, 1, 0.18, 1, 0, 0.8, 0, 0.2, 0.18, 0, 0.46, 0, 0.64, 0.2]],
  D: [0.64, [0, 0, 0, 1, 0.42, 1, 0.64, 0.78, 0.64, 0.22, 0.42, 0, 0, 0]], E: [0.52, [0.52, 1, 0, 1, 0, 0, 0.52, 0], [0, 0.52, 0.44, 0.52]], G: [0.68, [0.66, 0.8, 0.48, 1, 0.18, 1, 0, 0.8, 0, 0.2, 0.18, 0, 0.5, 0, 0.68, 0.18, 0.68, 0.46, 0.4, 0.46]], H: [0.64, [0, 0, 0, 1], [0.64, 0, 0.64, 1], [0, 0.52, 0.64, 0.52]],
  I: [0.02, [0.01, 0, 0.01, 1]], L: [0.5, [0, 1, 0, 0, 0.5, 0]], M: [0.8, [0, 0, 0, 1, 0.4, 0.3, 0.8, 1, 0.8, 0]], N: [0.64, [0, 0, 0, 1, 0.64, 0, 0.64, 1]], O: [0.7, [0.2, 0, 0, 0.2, 0, 0.8, 0.2, 1, 0.5, 1, 0.7, 0.8, 0.7, 0.2, 0.5, 0, 0.2, 0]],
  P: [0.58, [0, 0, 0, 1, 0.42, 1, 0.58, 0.86, 0.58, 0.6, 0.42, 0.46, 0, 0.46]], R: [0.6, [0, 0, 0, 1, 0.42, 1, 0.58, 0.86, 0.58, 0.62, 0.42, 0.48, 0, 0.48], [0.34, 0.48, 0.6, 0]], T: [0.62, [0, 1, 0.62, 1], [0.31, 1, 0.31, 0]], U: [0.64, [0, 1, 0, 0.2, 0.18, 0, 0.46, 0, 0.64, 0.2, 0.64, 1]], W: [0.86, [0, 1, 0.2, 0, 0.43, 0.72, 0.66, 0, 0.86, 1]], Z: [0.6, [0, 1, 0.6, 1, 0, 0, 0.6, 0]],
  1: [0.3, [0, 0.76, 0.24, 1, 0.24, 0]], 2: [0.56, [0, 0.8, 0.16, 1, 0.42, 1, 0.56, 0.84, 0.56, 0.62, 0, 0, 0.56, 0]], 3: [0.56, [0, 1, 0.56, 1, 0.56, 0, 0, 0], [0.12, 0.52, 0.56, 0.52]], 6: [0.56, [0.56, 1, 0, 1, 0, 0, 0.56, 0, 0.56, 0.52, 0, 0.52]], 9: [0.56, [0, 0, 0.56, 0, 0.56, 1, 0, 1, 0, 0.48, 0.56, 0.48]],
};
const DAU = { '\u0300': [[-0.16, 1.36, 0.1, 1.16]], '\u0301': [[-0.1, 1.16, 0.16, 1.36]], '\u0302': [[-0.2, 1.12, 0, 1.28, 0.2, 1.12]], '\u0306': [[-0.2, 1.28, -0.08, 1.14, 0.08, 1.14, 0.2, 1.28]], '\u0323': [[-0.05, -0.18, 0.05, -0.18]] };
function net(g, x, y, z, h, p, day) { for (let i = 0; i < p.length - 2; i += 2) { const ax = x + p[i] * h, ay = y + p[i + 1] * h, bx = x + p[i + 2] * h, by = y + p[i + 3] * h, L = Math.hypot(bx - ax, by - ay) || 1, ux = ((bx - ax) / L) * day * 0.5, uy = ((by - ay) / L) * day * 0.5; g.quad([ax - ux + uy, ay - uy - ux, z], [bx + ux + uy, by + uy - ux, z], [bx + ux - uy, by + uy + ux, z], [ax - ux - uy, ay - uy + ux, z]); } }
export function rongChu(s, h, day) { let w = 0; for (const c of s.normalize('NFD')) { if (DAU[c] || c === '\u031b') continue; w += c === ' ' ? 0.42 : (N[c === 'Đ' ? 'D' : c] || N.I)[0] + 0.24; } return (w - 0.24) * h + day; }
// Viết chuỗi s cao h, chân chữ ở y, giữa ở cx, trên mặt phẳng z. uon(x): dời [dy] theo hoành độ để chữ chạy theo vòm.
export function viet(g, s, cx, y, z, h, day = h * 0.17, uon = null) {
  let x = cx - rongChu(s, h, day) / 2 + day / 2, x0 = x, w = 0, truoc = false; const cao = () => (uon ? uon(x0 + (w * h) / 2) : 0);
  for (const c of s.normalize('NFD')) {
    if (c === '\u031b') { net(g, x0, y + cao(), z, h, [w, 1, w + 0.16, 1.08, w + 0.14, 1.24], day * 0.8); continue; }
    if (DAU[c]) { for (const p of DAU[c]) net(g, x0 + (w * h) / 2, y + cao() + (truoc && c !== '\u0323' ? h * 0.16 : 0), z, h, truoc && c !== '\u0323' ? p.map((v, i) => (i & 1 ? v : v + 0.24)) : p, day * 0.8); if (c !== '\u0323') truoc = true; continue; }
    truoc = false; if (c === ' ') { x += 0.42 * h; continue; }
    const k = c === 'Đ' ? 'D' : c, q = N[k]; if (!q) throw new Error(`chưa có nét cho chữ ${c}`); x0 = x; w = q[0]; for (let i = 1; i < q.length; i++) net(g, x, y + cao(), z, h, q[i], day); if (c === 'Đ') net(g, x, y + cao(), z, h, [-0.12, 0.5, 0.28, 0.5], day * 0.9); x += (w + 0.24) * h;
  }
}
