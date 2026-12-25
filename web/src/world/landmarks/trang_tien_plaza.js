// Tràng Tiền Plaza ở góc Hàng Bài – Tràng Tiền, đầu Hàng Khay. +z ra Tràng Tiền (bắc), +x ra Hàng Bài (tây). Mặt bằng: mat_bang.js TRANG_TIEN.
// Quan sát (hai ảnh Commons 02/09/2022, từ Hàng Khay nhìn sang): góc vát có khối nhô, ban công con tiện, cửa kính lớn, trán vòm mang tên nhà và mái vòm ngói sẫm;
// hai cánh dài chia nhịp bằng cột trắng, gờ mái trắng, mái đua kính quấn quanh tầng trệt. Suy ra: nhịp 3 m, cao độ tầng (bản đồ ghi 6 tầng, 19 m).
// Màn hình lớn ở góc để tấm tối, không chép nội dung; không có biển thương hiệu của gian hàng.
import { MAT } from '../../core/geo.js';
import { TRANG_TIEN as T } from './mat_bang.js';
import { weather } from './bo_phan.js';
import { canh, chu4, go, kinh, matSau, tuongO, viet } from './mat_dung.js';

const BE = 0xd3c09a, TRANG = 0xeeeae0, DA = 0x9f8c70, NGOI = 0x4a3f3c, Y1 = 5.4, YG = 14.6, YM = 17.6;

// Một cánh: tầng trệt đá có tủ kính, phía trên cột trắng đôi một, ô kính cao suốt ba tầng.
function mat(g, L, seed) {
  const n = Math.max(1, Math.round(L / 3.1)), b = L / n, O = Array.from({ length: n }, (_, i) => [(i + 0.5) * b, 1.5]), O1 = O.map(([c]) => [c, 2.2]);
  g.mat(MAT.stone).color(DA); tuongO(g, 0, L, 0, Y1, O1, 0.6, 3.6, 0.35, (c, w, i) => kinh(g, c - w / 2, 0.6, c + w / 2, 3.6, -0.35, { khung: 0x3a2f27, mau: 0x232a2e, chia: [1, 1], vien: 0.1, sang: 0.85, quay: true, seed: seed + i }));
  g.mat(MAT.plaster).color(BE); tuongO(g, 0, L, Y1, YG, O, 6.4, 13.6, 0.22, (c, w, i) => { kinh(g, c - w / 2, 6.4, c + w / 2, 13.6, -0.22, { chia: [2, 3], vien: 0.1, sang: 0.35, seed: seed * 3 + i }); g.mat(MAT.plaster).color(TRANG); for (const y of [8.6, 11.1]) g.box(c - w / 2, y, -0.2, c + w / 2, y + 0.35, -0.02, 'yYZ'); });
  g.mat(MAT.plaster).color(TRANG); for (let i = 0; i <= n; i++) for (const s of i === 0 ? [1] : i === n ? [-1] : [-1, 1]) { const x = i * b + s * 0.34; g.box(x - 0.2, 6.0, 0, x + 0.2, YG - 0.45, 0.32, 'xXZ'); g.box(x - 0.27, YG - 0.45, 0, x + 0.27, YG, 0.4, 'xXyZ'); }
}

function gocVat(g, L) {
  const c = L / 2; g.mat(MAT.stone).color(DA); chu4(g, 0, 0, L, Y1, 0); g.mat(MAT.plaster).color(BE); chu4(g, 0, Y1, L, 16.2, 0);
  // sảnh góc: ba cửa lớn lùi trong khung đá, hai cột tròn đỡ mái
  for (let i = -1; i <= 1; i++) { const x = c + i * 3.6; g.mat(MAT.stone).color(0x6f5f4c); g.box(x - 1.55, 0, 0, x + 1.55, 3.9, 0.3, 'xXYZ'); kinh(g, x - 1.3, 0.05, x + 1.3, 3.6, 0.32, { khung: 0x2e2621, mau: 0x1f2629, chia: [2, 1], vien: 0.1, sang: 1, quay: true, seed: i + 5 }); }
  // khối nhô hai tầng, tấm màn hình tắt, cửa sổ hai bên
  g.mat(MAT.plaster).color(BE); g.box(c - 6.2, Y1, 0, c + 6.2, 11.4, 1.3, 'xXZ'); g.mat(MAT.plaster).color(TRANG); g.box(c - 3.95, 5.9, 1.3, c + 3.95, 11.0, 1.42, 'xXyYZ'); g.mat().color(0x1c2530).gloss(0.45); chu4(g, c - 3.75, 6.1, c + 3.75, 10.8, 1.45); g.gloss(0);
  for (const s of [-1, 1]) for (const y of [6.1, 8.6]) kinh(g, c + s * 5.1 - 0.6, y, c + s * 5.1 + 0.6, y + 2.0, 1.34, { chia: [2, 1], vien: 0.1, sang: 0.5, seed: y * 7 + s });
  // ban công con tiện
  g.mat(MAT.plaster).color(TRANG); g.box(c - 6.45, 11.4, 0, c + 6.45, 11.7, 1.6, 'xXyYZ'); g.box(c - 6.35, 12.45, 1.2, c + 6.35, 12.62, 1.5, 'xXyYzZ'); for (let i = 0; i <= 30; i++) { const x = c - 6.2 + (i * 12.4) / 30, w = i % 6 ? 0.07 : 0.2; g.box(x - w, 11.7, 1.35 - w, x + w, 12.45, 1.35 + w, i % 6 ? 'xXZ' : 'xXzZ'); }
  // cửa kính lớn trên ban công, khung trắng nổi
  g.box(c - 3.3, 12.2, 0, c + 3.3, 15.7, 0.18, 'xXYZ'); kinh(g, c - 3.0, 12.4, c + 3.0, 15.4, 0.2, { chia: [3, 1], sang: 1, seed: 3, vien: 0.12 });
  // cột tròn lớn hai bên, chạy từ mái sảnh lên gờ mái
  for (const s of [-1, 1]) for (const [d, y0, y1] of [[8.1, Y1, 13.4], [4.3, 12.0, 15.9]]) { const x = c + s * d; g.mat(MAT.plaster).color(0xc9c1b0); g.cyl(x, y0 + 0.3, 0.45, 0.42, 0.37, y1 - y0 - 0.7, 10, false); g.color(TRANG); g.cube(x, y0, 0.45, 1.05, 0.3, 1.05, 'xXYZ'); g.cube(x, y1 - 0.4, 0.45, 1.0, 0.4, 1.0, 'xXyYZ'); }
  for (const s of [-1, 1]) { g.box(c + s * 8.1 - 1.6, 13.4, 0, c + s * 8.1 + 1.6, 14.1, 1.1, 'xXyYZ'); }
  // gờ mái và trán vòm mang tên nhà
  g.box(c - 6.4, 15.9, -0.4, c + 6.4, 16.5, 1.15, 'xXyYZ'); const K = 12, R = 5.6, cao = 2.35, D = (t, k = 1) => [c - Math.cos(t) * R * k, 16.5 + Math.sin(t) * cao * k]; for (let i = 0; i < K; i++) { const p = D((i / K) * Math.PI), q = D(((i + 1) / K) * Math.PI), a = D((i / K) * Math.PI, 0.88), b = D(((i + 1) / K) * Math.PI, 0.88);
    g.color(TRANG); g.quad([a[0], a[1], 0.95], [b[0], b[1], 0.95], [q[0], q[1], 0.95], [p[0], p[1], 0.95]); g.quad([p[0], p[1], 0.95], [q[0], q[1], 0.95], [q[0], q[1], -0.6], [p[0], p[1], -0.6]); g.color(0xf4f1ea); g.tri3([c, 16.5, 0.85], [b[0], b[1], 0.85], [a[0], a[1], 0.85]); g.color(TRANG); g.tri3([c, 16.5, -0.6], [p[0], p[1], -0.6], [q[0], q[1], -0.6]); }
  g.mat().color(0x6e1f2c).glow(0.15); viet(g, 'TRANG TIEN', c, 17.3, 0.9, 0.78, 0.16); viet(g, 'PLAZA', c, 16.72, 0.9, 0.38, 0.09); g.glow(0);
}

export function build(g) {
  g.gloss(0).glow(0).sway(0); const n0 = g.count; let k = 0; for (const P of [T.bac, T.tay, T.nam]) for (let i = 0; i < P.length - 1; i++) canh(g, P[i], P[i + 1], (L) => mat(g, L, 40 * ++k));
  canh(g, T.goc[0], T.goc[1], (L) => gocVat(g, L)); weather(g, n0, 0, YG, 13, 0.1, 0.3); matSau(g, T.dong, 6.2, YG, 3, 4.6, BE, 2.9);
  // gờ mái trắng, tầng áp mái lùi vào có mái đua vàng nhạt
  const F1 = T.bac, F2 = [...T.tay, ...T.nam.slice(1)]; g.mat(MAT.plaster).color(TRANG); for (const P of [F1, F2]) { go(g, P, [[0, YG - 0.02], [0.45, YG + 0.05], [0.55, YG + 0.3], [0.8, YG + 0.42], [0.8, YG + 0.65], [-0.1, YG + 0.72]]); go(g, P, [[0.25, YG + 0.7], [0.25, YG + 1.15], [0.05, YG + 1.16]]); }
  const V = T.vong.map(([x, z]) => [x * 0.88 + (x > 0 ? -0.3 : 0.6), z * 0.955 - 0.3]); g.mat(MAT.plaster).color(0xbfae8b); g.prism(V, YG, YM, false); g.mat(MAT.tin).color(0xb79a5a); go(g, V, [[0, YM - 0.35], [1.1, YM - 0.05], [1.1, YM + 0.08], [0, YM + 0.3]], true); g.mat(MAT.concrete).color(0x8b867b); g.prism(V, YM + 0.2, YM + 0.28, true, false, false); g.prism(T.vong, YG - 0.1, YG + 0.6, true, false, false);
  // mái đua quấn quanh tầng trệt, chìa ra hè 3,2 m
  const Q = [...T.bac, T.goc[1], ...T.tay.slice(1)]; g.mat(MAT.plaster).color(TRANG); go(g, Q, [[0, 4.35], [3.1, 4.55], [3.25, 4.6], [3.25, 5.0], [3.05, 5.15], [0.02, 5.75]]); for (const p of [Q[0], Q[Q.length - 1]]) { g.box(p[0] - 0.05, 4.4, p[1] - 0.05, p[0] + 0.05, 5.7, p[1] + 0.05, 'xXzZ'); }
  g.mat().color(0xfff0cf).glow(0.9); for (const P of [T.bac, T.goc, T.tay.slice(0, 2), T.tay.slice(1)]) canh(g, P[0], P[1], (L) => { const n = Math.round(L / 6); for (let i = 0; i < n; i++) { const x = ((i + 0.5) * L) / n; g.quad([x - 0.4, 4.42, 1.3], [x + 0.4, 4.42, 1.3], [x + 0.4, 4.46, 1.9], [x - 0.4, 4.46, 1.9]); } }); g.glow(0);
  // mái vòm ngói sẫm sau trán góc
  const [p, q] = T.goc, mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, nx = 0.684, nz = 0.73, dx = mx - nx * 7.2, dz = mz - nz * 7.2, m0 = g.count; g.mat(MAT.plaster).color(0xc9b78f); g.cyl(dx, YG, dz, 6.6, 6.6, 3.2, 20, false); g.mat(MAT.tile).color(NGOI); g.lathe(dx, 17.8, dz, [[7.0, -0.05], [6.7, 0.1], [6.35, 1.5], [5.5, 2.9], [4.1, 4.0], [2.2, 4.75], [0.5, 5.0]], 20); g.color(TRANG).mat(MAT.plaster); g.cyl(dx, 22.7, dz, 0.55, 0.4, 0.5, 8); g.mat(MAT.rust).color(0x4a4d50); g.tube([dx, 23.2, dz], [dx, 25.8, dz], 0.06, 5, 0.02); weather(g, m0, 14, 23, 3, 0, 0.4);
  g.color(0xffffff).gloss(0).glow(0).mat();
}
