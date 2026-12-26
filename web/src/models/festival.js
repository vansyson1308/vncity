// Đồ của phố theo giờ: rào phố đi bộ, sạp chợ đêm, xe đạp hoa, đào quất ngày Tết, chùm bóng bay, bộ loa của người hát rong, thùng hoa quả chợ đầu mối.
// Mỗi món quay mặt về +z, đặt trên mặt đất y = 0. Đỉnh có mặt nạ 1 đổi màu theo từng món (màu hoa, màu bạt).
import { hash } from '../core/util.js';

const fence = (g) => { // rào sắt sơn đỏ trắng, dài 2,1 m
  for (let i = 0; i < 6; i++) g.color(i & 1 ? 0xf0efe8 : 0xc3202a).gloss(0.3).box(-1.05 + i * 0.35, 0.92, -0.025, -0.7 + i * 0.35, 1.0, 0.025).box(-1.05 + i * 0.35, 0.3, -0.02, -0.7 + i * 0.35, 0.36, 0.02);
  g.color(0xe8e6de); for (let i = 0; i <= 7; i++) g.box(-1.03 + i * 0.29, 0.34, -0.012, -1.0 + i * 0.29, 0.94, 0.012, 'xXzZ');
  g.color(0x555a5e).gloss(0.2); for (const x of [-0.95, 0.95]) g.box(x - 0.025, 0, -0.28, x + 0.025, 0.05, 0.28).box(x - 0.02, 0.05, -0.02, x + 0.02, 1.02, 0.02); g.gloss(0);
};
const sign = (g) => { // biển tròn xanh có hình người đi bộ, cắm ở mép rào
  g.color(0x555a5e).cyl(0, 0, 0, 0.2, 0.17, 0.08, 10, true).cyl(0, 0.08, 0, 0.022, 0.022, 1.75, 6, false).push().move(0, 2.05, 0).rotX(Math.PI / 2);
  g.color(0xf2f2ee).cyl(0, -0.01, 0, 0.33, 0.33, 0.02, 20, true, true).color(0x1a56b0).gloss(0.3).cyl(0, 0.005, 0, 0.3, 0.3, 0.012, 20, true, false).gloss(0).pop();
  g.color(0xffffff).glow(0.12).ball(0, 2.2, 0.03, 0.04, 8, 5, 1).tube([0, 2.14, 0.03], [0, 1.99, 0.03], 0.026, 5).tube([0, 1.99, 0.03], [-0.08, 1.84, 0.03], 0.018, 4).tube([0, 1.99, 0.03], [0.07, 1.85, 0.03], 0.018, 4).tube([0, 2.12, 0.03], [0.09, 2.03, 0.03], 0.014, 4).tube([0, 2.12, 0.03], [-0.09, 2.04, 0.03], 0.014, 4).glow(0);
};
// Sạp chợ đêm: một khung, ba nhóm hàng. Mặt nạ 1 là màu bạt của từng sạp, mặt nạ 0.5 là độ sáng dây đèn của từng sạp.
const HANG = [0xc6362c, 0xe8b23a, 0x2f7d5b, 0x2d5f9e, 0xd9738f, 0xe9e2d2, 0x7a4a9a, 0x3b3b40];
const sang = (g, n0, v) => { for (let i = n0; i < g.count; i++) if (!g.fx[i * 4]) g.fx[i * 4] = v; }; // hàng nằm ngay dưới dây đèn thì tối đến tự hắt lại ánh đèn; ban ngày không có tác dụng
const khung = (g, khan) => {
  g.color(0x8b8f92).gloss(0.4); for (const x of [-1.05, 1.05]) for (const z of [-0.7, 0.7]) g.box(x - 0.018, 0, z - 0.018, x + 0.018, z > 0 ? 2.15 : 2.35, z + 0.018, 'xXzZ'); g.gloss(0);
  g.color(0xffffff, 1).quad([-1.2, 2.12, 0.95], [1.2, 2.12, 0.95], [1.2, 2.4, -0.8], [-1.2, 2.4, -0.8]).quad([1.2, 2.115, 0.95], [-1.2, 2.115, 0.95], [-1.2, 2.395, -0.8], [1.2, 2.395, -0.8]).box(-1.2, 1.95, 0.94, 1.2, 2.13, 0.955, 'zZ');
  const n = g.count; g.color(khan).box(-1.0, 0.05, -0.35, 1.0, 0.74, 0.5, 'xXzZ').color(0xe6e0cf).box(-1.05, 0.74, -0.4, 1.05, 0.78, 0.55); sang(g, n, 0.016);
  g.color(0xfff0c8, 0.5).glow(1).box(-0.85, 2.05, 0.1, 0.85, 2.09, 0.15).glow(0);
};
const stall = (g) => { // quần áo: chồng áo gấp trên bàn, hai hàng áo treo sau lưng và đầu sạp
  khung(g, 0xb7b2a4); const n0 = g.count; for (let i = 0; i < 18; i++) { const h = hash(i, 3), x = -0.92 + (i % 6) * 0.36, z = -0.24 + ((i / 6) | 0) * 0.29; g.color(HANG[(h * 8) | 0]).cube(x, 0.78, z, 0.2 + h * 0.08, 0.05 + hash(i, 5) * 0.12, 0.18); }
  // áo treo móc: thân, hai tay áo xuôi xuống, cổ khoét; hai mặt vì đi vòng ra sau sạp vẫn thấy
  const ao = (x, z, r, c, i) => { const y0 = 1.32 + hash(i, 7) * 0.12, w = 0.1 + hash(i, 8) * 0.02; g.push().move(x, 0, z).rotY(r); for (const m of [1, -1]) { const q = (a, b, d, e) => (m > 0 ? g.quad(a, b, d, e) : g.quad(b, a, e, d)), k = 0.012 * m; g.color(c); q([-w, y0, k], [w, y0, k], [w * 0.8, 1.9, k], [-w * 0.8, 1.9, k]); for (const e of [1, -1]) { const A = [w * 0.8 * e, 1.9, k], B = [w * 0.9 * e, 1.74, k], C = [w * 1.75 * e, 1.58, k], D = [w * 2.05 * e, 1.66, k]; if (e > 0) q(B, C, D, A); else q(C, B, A, D); } } g.color(0x2a2320).quad([-0.035, 1.86, 0.016], [0.035, 1.86, 0.016], [0.045, 1.905, 0.016], [-0.045, 1.905, 0.016]).pop(); };
  for (let i = 0; i < 6; i++) ao(-0.85 + i * 0.34, -0.69, 0, HANG[(i * 3) % 8], i); for (const x of [-1.07, 1.07]) for (let i = 0; i < 2; i++) ao(x, -0.32 + i * 0.44, x > 0 ? 1.571 : -1.571, HANG[(i * 5 + (x > 0 ? 2 : 4)) % 8], i + (x > 0 ? 9 : 12));
  sang(g, n0, 0.04);
};
const sapTui = (g) => { // túi, giày: giá bậc thang bày giày từng đôi, túi treo dây
  khung(g, 0x4b3a44); const n0 = g.count; for (let b = 0; b < 3; b++) { const y = 0.78 + b * 0.16, z = 0.36 - b * 0.27; g.color(0x5b4632).box(-1.0, 0.78, z - 0.12, 1.0, y + 0.02, z + 0.14, 'xXYZ'); for (let i = 0; i < 6; i++) { const x = -0.84 + i * 0.335, c = HANG[(i * 3 + b * 2 + 1) % 8]; for (const e of [-0.052, 0.052]) g.color(c).box(x + e - 0.04, y + 0.02, z - 0.1, x + e + 0.04, y + 0.075, z + 0.12, 'YZ'); } }
  for (let i = 0; i < 6; i++) { const x = -0.85 + i * 0.34, y = 1.3 + (i & 1) * 0.1, c = HANG[(i * 5 + 3) % 8]; g.color(c).gloss(0.25).box(x - 0.13, y, -0.72, x + 0.13, y + 0.26, -0.6, 'xXYZ').gloss(0).color(0x2a2320).box(x - 0.08, y + 0.26, -0.67, x - 0.06, 2.2, -0.655, 'Z').box(x + 0.06, y + 0.26, -0.67, x + 0.08, 2.2, -0.655, 'Z'); }
  sang(g, n0, 0.04);
};
const sapAn = (g) => { // ô mai, ăn vặt, đồ chơi: khay chia ô, hàng lọ, chong chóng, bóng nhỏ cắm đầu sạp
  const M = [0x5a2413, 0x9c5a1c, 0x7d1f1a, 0xb98a2f, 0x4d5a20, 0x8a3b52]; khung(g, 0x8f2a22); const n0 = g.count;
  for (let i = 0; i < 8; i++) { const x = -0.78 + (i % 4) * 0.52, z = 0.34 - ((i / 4) | 0) * 0.33; g.color(0xd8c7a0).box(x - 0.18, 0.78, z - 0.14, x + 0.18, 0.82, z + 0.14, 'YZ').color(M[(i * 5) % 6]).gloss(0.3).quad([x - 0.15, 0.825, z + 0.11], [x + 0.15, 0.825, z + 0.11], [x + 0.06, 0.9, z], [x - 0.06, 0.9, z]).quad([x + 0.15, 0.825, z - 0.11], [x - 0.15, 0.825, z - 0.11], [x - 0.06, 0.9, z], [x + 0.06, 0.9, z]).gloss(0); }
  for (let i = 0; i < 7; i++) g.color(M[(i * 7 + 2) % 6]).gloss(0.5).cyl(-0.86 + i * 0.285, 0.78, -0.29, 0.08, 0.08, 0.24, 5, false).gloss(0).color(0xb3261e).cyl(-0.86 + i * 0.285, 1.02, -0.29, 0.085, 0.03, 0.04, 5, false);
  for (let i = 0; i < 5; i++) { const x = -0.9 + i * 0.45, y = 1.5 + (i % 3) * 0.13, c = HANG[(i * 3 + 1) % 8]; g.color(0xd9d3c4).box(x - 0.006, 0.78, -0.66, x + 0.006, y, -0.648, 'Z').color(c); for (let k = 0; k < 4; k++) { const a = k * 1.571 + i; g.quad([x, y, -0.64], [x + Math.cos(a) * 0.13, y + Math.sin(a) * 0.13, -0.64], [x + Math.cos(a + 0.45) * 0.13, y + Math.sin(a + 0.45) * 0.13, -0.63], [x + Math.cos(a + 0.9) * 0.08, y + Math.sin(a + 0.9) * 0.08, -0.62]); } }
  sang(g, n0, 0.045);
};
const phuBat = (g) => { // tấm ni lông phủ hàng khi mưa: trùm kín mặt bàn, buông mép trước và mép sau
  g.color(0xb9d2dc).gloss(0.8).glow(0.02); const P = [[0.42, 0.66], [1.0, 0.6], [1.1, 0.1], [1.12, -0.42], [0.6, -0.5]]; for (let i = 0; i < 4; i++) { const a = -1.12 + i * 0.56, b = a + 0.56, u = i & 1 ? 0.03 : -0.03; for (let k = 0; k < 4; k++) { const [y0, z0] = P[k], [y1, z1] = P[k + 1]; g.quad([a, y0 - u, z0], [b, y0 + u, z0], [b, y1 + u, z1], [a, y1 - u, z1]); } }
  for (const e of [1, -1]) for (const q of [[[0.5, 0.63], [0.5, -0.46], [1.12, -0.42], [1.0, 0.6]], [[1.0, 0.6], [1.12, -0.42], [1.12, -0.4], [1.1, 0.1]]]) { const R = q.map(([y, z]) => [1.12 * e, y, z]); if (e > 0) g.quad(...R); else g.quad(R[1], R[0], R[3], R[2]); } // hai đầu bàn cũng buông kín
  g.glow(0).gloss(0);
};
const bouquet = (g, x, y, z, r, seed, leafy = true) => {
  if (leafy) for (let i = 0; i < 6; i++) { const a = i * 1.05 + seed; g.rgb(0.05, 0.16, 0.04).sway(0.05).tube([x, y - r * 0.9, z], [x + Math.cos(a) * r * 0.8, y + r * 0.1, z + Math.sin(a) * r * 0.8], 0.016, 3, 0.006); }
  for (let i = 0; i < 16; i++) { const a = i * 2.4 + seed, d = Math.sqrt((i + 0.5) / 16) * r, h = hash(i + seed * 17, 9); g.color(h < 0.2 ? 0xe9dd9a : 0xffffff, h < 0.2 ? 0 : 1).ball(x + Math.cos(a) * d, y + r * 0.45 - d * d * 0.7 / r + h * 0.05, z + Math.sin(a) * d, 0.045 + h * 0.03, 5, 3, 0.75); }
  g.sway(0);
};
const flowerbike = (g) => { // xe đạp cũ chở hai sọt hoa đầy phía sau
  g.color(0x1c1c1e); for (const x of [-0.52, 0.52]) { let p = null; for (let i = 0; i <= 14; i++) { const a = (i / 14) * 6.2832, q = [x + Math.cos(a) * 0.32, 0.33 + Math.sin(a) * 0.32, 0]; if (p) g.tube(p, q, 0.016, 4); p = q; } g.color(0x9aa0a4); for (let i = 0; i < 5; i++) { const a = i * 0.628; g.tube([x - Math.cos(a) * 0.3, 0.33 - Math.sin(a) * 0.3, 0], [x + Math.cos(a) * 0.3, 0.33 + Math.sin(a) * 0.3, 0], 0.004, 3); } g.color(0x1c1c1e); }
  g.color(0x2b4a3a).gloss(0.3).tube([-0.52, 0.33, 0], [-0.18, 0.78, 0], 0.016, 5).tube([-0.52, 0.33, 0], [-0.05, 0.3, 0], 0.014, 5).tube([-0.18, 0.78, 0], [-0.05, 0.3, 0], 0.018, 5).tube([-0.05, 0.3, 0], [0.36, 0.8, 0], 0.02, 5).tube([-0.18, 0.72, 0], [0.36, 0.76, 0], 0.018, 5).tube([0.52, 0.33, 0], [0.34, 0.98, 0], 0.018, 5).tube([0.34, 0.98, -0.25], [0.34, 0.98, 0.25], 0.013, 5).gloss(0);
  g.color(0x231a14).cube(-0.2, 0.8, 0, 0.24, 0.05, 0.15).color(0x777b7e).tube([-0.2, 0.3, 0.08], [-0.32, 0.02, 0.2], 0.012, 4);
  g.color(0x8a6a3c); for (const z of [-0.36, 0.36]) g.lathe(-0.58, 0.3, z, [[0.17, 0], [0.24, 0.2], [0.27, 0.42]], 9); g.color(0x6f5530).box(-0.86, 0.68, -0.4, -0.28, 0.71, 0.4);
  bouquet(g, -0.58, 0.92, -0.36, 0.36, 1); bouquet(g, -0.58, 0.92, 0.36, 0.36, 2); bouquet(g, -0.62, 1.12, 0, 0.34, 3); bouquet(g, 0.5, 0.98, 0, 0.2, 4);
};
const peach = (g) => { // cành đào thế trong chậu
  g.color(0x8c4a2f).lathe(0, 0, 0, [[0.2, 0], [0.27, 0.16], [0.3, 0.36], [0.26, 0.36]], 10).color(0x3a2a1e); const br = (a, b, r, d, s) => { g.color(0x3d2c22).tube(a, b, r, 5, r * 0.6); if (d) for (let i = 0; i < 3; i++) { const h = hash(s, i), t = h * 6.28, l = 0.42 * Math.pow(0.78, 3 - d); br(b, [b[0] + Math.cos(t) * l, b[1] + l * (0.5 + 0.5 * hash(s, i + 7)), b[2] + Math.sin(t) * l], r * 0.6, d - 1, s * 3 + i + 1); }
    if (d < 2) for (let i = 0; i < 3; i++) { const h = hash(s + 5, i), k = hash(s + 9, i); g.color(h < 0.8 ? 0xffffff : 0x4f7f35, h < 0.8 ? 1 : 0).sway(0.08).ball(a[0] + (b[0] - a[0]) * h + (k - 0.5) * 0.1, a[1] + (b[1] - a[1]) * h + 0.03, a[2] + (b[2] - a[2]) * h + (h - 0.5) * 0.12, 0.042 + k * 0.022, 4, 2, 0.8).sway(0); } };
  br([0, 0.34, 0], [0.06, 0.85, 0.03], 0.045, 3, 4);
};
const kumquat = (g) => { // chậu quất tán tròn sai quả
  g.color(0x2f5f8a).gloss(0.4).lathe(0, 0, 0, [[0.18, 0], [0.26, 0.2], [0.28, 0.34], [0.24, 0.34]], 10).gloss(0).color(0x4a3520).tube([0, 0.3, 0], [0, 0.6, 0], 0.035, 5);
  g.rgb(0.045, 0.15, 0.03).sway(0.06); for (let i = 0; i < 4; i++) g.ball(0, 0.62 + i * 0.24, 0, 0.42 - i * 0.075, 8, 5, 0.62, 0.12, i + 2); for (let i = 0; i < 34; i++) { const t = hash(i, 1), a = i * 2.4, y = 0.55 + t * 0.95, r = 0.43 - (y - 0.55) * 0.27; g.color(0xf09a1a).ball(Math.cos(a) * r, y, Math.sin(a) * r, 0.034, 5, 3, 1); } g.sway(0);
};
const balloons = (g) => { // chùm bóng bay
  const C = [0xe23b3b, 0xf2c12e, 0x3a8fd9, 0xee7fae, 0x55b85a, 0xf07f2c, 0x9a62c4]; for (let i = 0; i < 17; i++) { const a = i * 2.4, d = Math.sqrt((i + 0.5) / 17) * 0.62, y = 2.55 + (0.62 - d) * 0.75 + hash(i, 2) * 0.25, x = Math.cos(a) * d, z = Math.sin(a) * d; g.color(C[i % 7]).gloss(0.6).sway(0.3).ball(x, y, z, 0.17, 7, 5, 1.15).gloss(0).color(0xdddddd).sway(0.1).tube([x, y - 0.18, z], [0.02, 1.15, 0.02], 0.004, 3); } g.sway(0);
};
const busker = (g) => { // loa kéo, chân micro, hộp đàn mở
  g.color(0x1d1d20).cube(-0.75, 0.08, -0.1, 0.42, 0.75, 0.36).color(0x3d3d42).push().move(-0.75, 0.35, 0.085).rotX(Math.PI / 2).cyl(0, 0, 0, 0.14, 0.14, 0.01, 14, true).move(0, 0, -0.33).cyl(0, 0, 0, 0.08, 0.08, 0.01, 12, true).pop().color(0x36d07a).glow(0.8).box(-0.88, 0.76, 0.081, -0.62, 0.78, 0.085, 'Z').glow(0);
  g.color(0x222226).gloss(0.4).cyl(0, 0, 0.42, 0.14, 0.12, 0.03, 10, true).tube([0, 0.03, 0.42], [0, 1.38, 0.42], 0.012, 5).tube([0, 1.38, 0.42], [0, 1.46, 0.3], 0.016, 5).ball(0, 1.47, 0.28, 0.035, 7, 5, 1).gloss(0);
  g.color(0x3a2418).box(0.35, 0, 0.75, 1.25, 0.08, 1.1, 'xXzZ').color(0x7a1f2b).box(0.37, 0.02, 0.77, 1.23, 0.03, 1.08, 'Y'); for (let i = 0; i < 5; i++) g.color([0x7fa66a, 0xc9a24a, 0x6f8fb0][i % 3]).push().move(0.5 + i * 0.15, 0.035 + i * 0.002, 0.86 + (i % 2) * 0.1).rotY(i).box(-0.07, 0, -0.03, 0.07, 0.004, 0.03, 'Y').pop();
};
const tohe = (g) => { // hộp gỗ của người nặn tò he, que cắm đầy con giống
  g.color(0x7b5230).cube(0, 0, 0, 0.6, 0.42, 0.34).color(0xc9b48a).cube(0, 0.42, 0, 0.64, 0.05, 0.38); const C = [0xd8352c, 0xe9b92f, 0x3d8f4e, 0x2f6fb0, 0xe57fa5, 0xf2efe4];
  for (let i = 0; i < 14; i++) { const x = -0.28 + (i % 7) * 0.093, z = -0.1 + ((i / 7) | 0) * 0.18, h = 0.72 + hash(i, 4) * 0.1; g.color(0xcdb07a).tube([x, 0.46, z], [x, h, z], 0.004, 3).color(C[i % 6]).ball(x, h + 0.03, z, 0.036, 6, 4, 1.25).color(C[(i * 5 + 2) % 6]).ball(x, h + 0.085, z, 0.023, 5, 3, 1); }
};
const chalk = (g) => { // ô ăn quan vẽ phấn trên mặt đường, sỏi trong ô
  g.color(0xf3f1e8); const L = (x0, z0, x1, z1) => g.box(Math.min(x0, x1) - 0.012, 0.004, Math.min(z0, z1) - 0.012, Math.max(x0, x1) + 0.012, 0.012, Math.max(z0, z1) + 0.012, 'Y'); for (const z of [-0.36, 0, 0.36]) L(-0.9, z, 0.9, z); for (let i = 0; i <= 5; i++) L(-0.9 + i * 0.36, -0.36, -0.9 + i * 0.36, 0.36);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = -1.571 + i * 0.5236, b = a + 0.5236; g.tube([s * (0.9 + Math.cos(a) * 0.36), 0.008, Math.sin(a) * 0.36], [s * (0.9 + Math.cos(b) * 0.36), 0.008, Math.sin(b) * 0.36], 0.011, 3); }
  for (const [x, z] of [[-0.55, 0.85], [0.5, 0.85], [-0.4, -0.85], [0.65, -0.85]]) g.rgb(0.04, 0.14, 0.46).gloss(0.25).cyl(x, 0, z, 0.17, 0.13, 0.27, 6, true).gloss(0);
  for (let i = 0; i < 50; i++) g.color([0x6e6a62, 0x9a958a, 0x4a4742][i % 3]).ball(-0.72 + ((i % 10) % 5) * 0.36 + (hash(i, 1) - 0.5) * 0.2, 0.018, (i % 10 < 5 ? -0.18 : 0.18) + (hash(i, 2) - 0.5) * 0.18, 0.02, 4, 2, 0.6);
};
const crates = (g) => { // sọt hoa quả chợ đầu mối
  const C = [0xe08a1e, 0xc62f2f, 0x7fae3a, 0xe9c33a]; for (let i = 0; i < 9; i++) { const x = -0.62 + (i % 3) * 0.62, y = i < 6 ? 0 : 0.36, z = i < 6 ? ((i / 3) | 0) * 0.46 - 0.23 : 0; if (i === 8) continue; g.color(i & 1 ? 0x2f6f9a : 0xa8332e).box(x - 0.28, y, z - 0.2, x + 0.28, y + 0.3, z + 0.2, 'xXzZ'); for (let k = 0; k < 11; k++) g.color(C[i % 4]).ball(x - 0.2 + (k % 4) * 0.135, y + 0.29 + hash(k, i) * 0.03, z - 0.12 + ((k / 4) | 0) * 0.12, 0.068, 5, 3, 0.9); }
};
export const FESTIVAL = { fence, sign, stall, sapTui, sapAn, phuBat, flowerbike, peach, kumquat, balloons, busker, tohe, chalk, crates };
