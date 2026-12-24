// Cụm nhà đền Ngọc Sơn (phần ngoài): tiền tế, trung đường, nhà cầu, hậu cung và hai dãy tả hữu vu, chia khối theo 12 đỉnh của bản đồ.
// Gốc: trung bình 12 đỉnh; +z về phía nam (nhìn sang đình Trấn Ba), +x về phía đông (cầu Thê Húc). Tên tệp khác điểm hộ chiếu `den_ngoc_son`
// vì tâm nhà, vùng đóng dấu và chỗ đứng là ba thứ riêng.
// Có mô tả: tiền tế ba gian, bít đốc, ngói ta, hai tầng bốn mái, nền cao 0,3 m; trung đường ba gian bít đốc, nền cao hơn tiền tế 0,4 m; nhà cầu hai tầng mái
// nối sang hậu cung ba gian; tả vu nhìn ra cổng Đắc Nguyệt, hữu vu mở ra hồ. Ước lượng: bề sâu từng nếp nhà, cao độ mái, số gian tả hữu vu, cửa sổ.
// Không dựng nội thất, không bịa chữ: mọi biển, câu đối để trống.
import { MAT } from '../../core/geo.js';
import { roof, cot, xa, nen, boNoc, maiDoc, tuongHoi, cuaBucBan, wallBox, weather, bud, slab, LIME, LIME_D, STONE, STONE_L, RED, WOOD } from './bo_phan.js';
import { DEN } from './mat_bang.js';

// chân tường đá và tường vôi dọc x trên z = const (mặt nhìn về phía s·z)
function tuong(g, x0, x1, z, H, th, seed, y0 = 0) {
  const from = g.count; g.mat(MAT.stone).color(STONE).box(x0, y0, z - th / 2 - 0.05, x1, y0 + 0.42, z + th / 2 + 0.05, 'xXYzZ');
  g.mat(MAT.plaster).color(LIME).shade(0.97); wallBox(g, x0, y0 + 0.42, z - th / 2, x1, H, z + th / 2, 'xXzZY'); weather(g, from, y0, H, seed, 0.65, 0.5); g.mat();
}
// cửa sổ tròn chắn song trên mặt +z
function cuaTron(g, x, y, z, r) {
  g.push().move(x, y, z).rotX(Math.PI / 2); g.mat(MAT.plaster).color(STONE_L).lathe(0, 0, 0, [[r * 1.25, 0], [r * 1.2, 0.07], [r * 1.02, 0.07], [r, 0.02]], 14);
  g.mat().color(0x191512).disc(0, 0.02, 0, r, 14, 1); g.mat(MAT.lacquer).color(0x7b2a1e); for (const k of [-0.5, 0, 0.5]) { const h = r * Math.sqrt(1 - k * k); g.box(k * r - 0.025, 0.02, -h, k * r + 0.025, 0.06, h, 'xXY'); } g.mat().pop();
}
// phần đắp trên mặt hồi nhìn về +z cục bộ: chân đá, gờ chỉ ngang và ô hoa tròn để thông gió; cx tâm, w rộng, y0 cao gờ, yc cao ô tròn
function dapHoi(g, x0, x1, y0, cx, yc, r) {
  const f = g.count; g.mat(MAT.stone).color(STONE).shade(0.95).box(x0, 0, 0, x1, 0.46, 0.06, 'xXYZ'); g.mat(MAT.plaster).color(LIME_D).box(x0, y0, 0, x1, y0 + 0.07, 0.05, 'xXyYZ'); weather(g, f, 0, 3, 9, 0.6, 0.4); if (r) cuaTron(g, cx, yc, 0, r);
}
// dãy tả/hữu vu: nóc dọc trục z, mặt hiên nhìn về +x; toạ độ riêng: x từ 0 (lưng) tới W (mép nền), z từ -L/2 tới L/2
function dayVu(g, W, L, seed) {
  const n = 5, xc = W - 0.32, xd = W - 1.5, h0 = 0.3, eave = 2.95, top = 5.15, xr = W * 0.47, hl = L / 2;
  g.push().rotY(Math.PI / 2); nen(g, [-hl + 0.04, 0.1, hl - 0.04, W], h0, [{ side: 'Z', x: 0, w: 2.4, n: 1 }], seed); // khung quay: +z cục bộ = +x của dãy
  const bay = (L - 0.7) / n;
  for (let i = 0; i <= n; i++) cot(g, -hl + 0.35 + i * bay, h0, xc, 0.13, eave - h0 + 0.02, 7);
  xa(g, [-hl + 0.1, xc], [hl - 0.1, xc], eave - 0.22, 0.12, 0.2, WOOD);
  g.push().move(0, 0, xd); for (let i = 0; i < n; i++) cuaBucBan(g, -hl + 0.35 + (i + 0.5) * bay, h0, bay - 0.24, 2.35, 4);
  for (let i = 0; i <= n; i++) { g.mat(MAT.wood).color(WOOD).cube(-hl + 0.35 + i * bay, h0, 0, 0.24, 2.5, 0.2, 'xXzZ'); }
  { const f = g.count; g.mat(MAT.plaster).color(LIME_D).shade(0.9).box(-hl + 0.2, h0 + 2.35, -0.05, hl - 0.2, eave + 0.55, 0.05, 'zZ'); weather(g, f, 2.4, 3.6, seed, 0.1, 0.5); } g.pop();
  tuong(g, -hl + 0.2, hl - 0.2, 0.24, 3.1, 0.3, seed + 1);
  // hai mái, dốc hơi võng; hiên trước vươn quá mép nền
  maiDoc(g, -hl + 0.05, hl - 0.05, [[W + 0.55, eave], [W - 0.7, 3.42], [(W + xr) / 2 - 0.2, 4.22], [xr, top]], seed); maiDoc(g, -hl + 0.05, hl - 0.05, [[0, 3.2], [xr * 0.5, 4.08], [xr, top]], seed + 5, false);
  g.push().move(0, 0, xr); boNoc(g, L - 0.3, top, 0.24, 0.2); g.pop(); g.pop();
  for (const s of [-1, 1]) { // tường hồi bít đốc, sống tường nhô khỏi mái; toạ độ [ngang nhà, cao]
    g.push().rotY(Math.PI / 2); tuongHoi(g, s * (hl - 0.12), 0.24, [[xd + 0.1, 0], [0.05, 0], [0.05, 3.35], [xr - 0.55, 5.0], [xr - 0.55, 5.5], [xr + 0.55, 5.5], [xr + 0.55, 5.0], [xd + 0.1, 3.95]].reverse(), seed + 7 + s, [0, 6]); g.pop();
    g.push(); if (s > 0) g.move(0, 0, hl); else g.move(0, 0, -hl).rotY(Math.PI); if (s > 0) dapHoi(g, 0.07, xd + 0.08, 3.3, xr, 4.2, 0.34); else dapHoi(g, -xd - 0.08, -0.07, 3.3, -xr, 4.2, 0.34); g.pop();
  }
}

export function build(g) {
  const { taVu: E, huuVu: Wt, tienTe: T, trungDuong: M, cau: C, hauCung: K, hien, cua } = DEN;
  // ----- hai dãy bên -----
  g.push().move(E[0], 0, (E[1] + E[3]) / 2); dayVu(g, E[2] - E[0], E[3] - E[1], 100); g.pop();
  g.push().move(Wt[2], 0, (Wt[1] + Wt[3]) / 2).rotY(Math.PI); dayVu(g, Wt[2] - Wt[0], Wt[3] - Wt[1], 140); g.pop();

  // ----- tiền tế: hiên bốn cột, ba gian cửa, hai tầng mái trước sau, hồi bít đốc -----
  nen(g, T, hien, DEN.bac, 200);
  for (const s of [-1, 1]) {
    for (const [x, z, r] of DEN.cotHien) cot(g, s * x, hien, z, r, 2.78, 9);
    for (const [x, z, h] of DEN.truHien) { // trụ vuông góc hiên, vươn quá mái thành trụ biểu nhỏ
      const f = g.count; g.push().move(s * x, 0, z); g.mat(MAT.stone).color(STONE_L).cube(0, hien, 0, h * 2 + 0.14, 0.3, h * 2 + 0.14, 'xXYzZ'); g.mat(MAT.plaster).color(LIME); wallBox(g, -h, hien + 0.3, -h, h, 3.95, h, 'xXzZ');
      weather(g, f, 0.3, 3.95, 210 + s, 0.5, 0.5); g.color(LIME_D).cube(0, 3.95, 0, h * 2 + 0.2, 0.12, h * 2 + 0.2); bud(g, 4.07, 0.17);
      g.mat(MAT.lacquer).color(RED).shade(0.8); for (const k of [-1, 1]) g.box(k * h * 0.72 - 0.015, 0.95, h, k * h * 0.72 + 0.015, 3.5, h + 0.03, 'xXZ'); g.mat().pop(); }
    const z2 = T[3] - 1.0; // tường hồi đóng kín hai bên, mở phần hiên
    tuongHoi(g, s * (T[2] - 0.24), 0.28, [[5.24, 0], [cua + 0.25, 0], [cua + 0.25, 3.25], [z2 - 0.25, 3.72], [cua + 0.55, 4.05], [cua + 0.75, 4.55], [8.75, 6.12], [8.75, 6.62], [7.45, 6.62], [7.45, 6.12], [5.24, 4.74]], 220 + s, [2, 10]);
    g.push().move(s * (T[2] - 0.1), 0, 0).rotY((s * Math.PI) / 2); { const a = s > 0 ? -cua - 0.2 : 9.7, b = s > 0 ? -9.7 : cua + 0.2; dapHoi(g, Math.min(a, b), Math.max(a, b), 3.2, 0, 0, 0); } g.pop();
  }
  xa(g, [-6.0, 11.95], [6.0, 11.95], 2.94, 0.15, 0.22, WOOD); xa(g, [-6.0, 11.95], [6.0, 11.95], 2.55, 0.08, 0.15);
  for (const x of [-2.05, 2.05]) xa(g, [x, 11.95], [x, cua], 2.96, 0.12, 0.18);
  g.push().move(0, 0, cua); for (const x of [-4.05, 0, 4.05]) cuaBucBan(g, x, hien, x ? 3.6 : 3.7, 2.55, x ? 4 : 6);
  g.mat(MAT.wood).color(WOOD); for (const x of [-6.0, -2.05, 2.05, 6.0]) g.cube(x, hien, 0, 0.32, 2.9, 0.22, 'xXzZ');
  g.mat(MAT.plaster).color(LIME_D).box(-6.1, hien + 2.55, -0.05, 6.1, 3.95, 0.05, 'zZ'); g.mat(MAT.lacquer).color(0x3a2a22).gloss(0.2); slab(g, -0.95, 3.0, 0.95, 3.5, 0.06, 0.05); g.gloss(0).mat().pop();
  maiDoc(g, -6.55, 6.55, [[13.0, 3.06], [11.9, 3.46], [10.75, 4.08]], 230);
  { const f = g.count; g.mat(MAT.wood).color(WOOD).box(-6.1, 4.0, 10.72, 6.1, 4.62, 10.78, 'zZ'); weather(g, f, 4, 4.6, 5, 0, 0.5); for (let i = 0; i < 9; i++) { const x = -5.6 + i * 1.4; g.mat().color(0x16110d).quad([x - 0.42, 4.14, 10.8], [x + 0.42, 4.14, 10.8], [x + 0.42, 4.46, 10.8], [x - 0.42, 4.46, 10.8]); } } // cổ diêm
  maiDoc(g, -6.2, 6.2, [[11.55, 4.5], [10.4, 4.98], [9.2, 5.62], [8.1, 6.34]], 240); maiDoc(g, -6.2, 6.2, [[5.1, 4.5], [6.6, 5.3], [8.1, 6.34]], 245, false);
  g.push().move(0, 0, 8.1); boNoc(g, 12.1, 6.34, 0.28, 0.22); g.pop();

  // ----- trung đường: cao hơn, nóc vươn trên hai dãy bên -----
  for (const s of [-1, 1]) tuongHoi(g, s > 0 ? M[2] - 0.14 : M[0] + 0.14, 0.28, [[M[1], 0], [M[3], 0], [M[3], 4.55], [2.85, 6.95], [2.85, 7.5], [1.45, 7.5], [1.45, 6.95], [M[1], 4.55]], 260 + s, [2, 7]);
  tuong(g, M[0] + 0.25, M[2] - 0.25, M[1] + 0.18, 4.5, 0.3, 270); { const f = g.count; g.mat(MAT.wood).color(WOOD).box(-6.1, 4.2, M[3] - 0.1, 6.2, 4.75, M[3], 'Z'); weather(g, f, 4, 5, 6, 0, 0.4); }
  maiDoc(g, -6.2, 6.35, [[5.75, 4.42], [4.4, 5.12], [3.2, 5.98], [2.15, 7.0]], 280, false); maiDoc(g, -6.2, 6.35, [[-1.5, 4.4], [-0.1, 5.12], [1.1, 5.98], [2.15, 7.0]], 285, false);
  g.push().move(0.07, 0, 2.15); boNoc(g, 12.5, 7.0, 0.32, 0.24); g.pop();

  // ----- nhà cầu (ống muống): hai tầng mái cong, nóc dọc trục đền -----
  const cz = (C[1] + C[3]) / 2, cd = (C[3] - C[1]) / 2; g.push().move(0, 0, cz);
  wallBox(g.mat(MAT.plaster).color(LIME), C[0], 0, -cd, C[2], 3.7, cd, 'xX'); roof(g, 3.2, cd + 0.35, 1.75, cd - 0.55, 3.62, 1.1, 0.34, { n: 6, m: 3, under: 1, seed: 290, hip: 0.07, tip: 0.6 });
  g.mat(MAT.wood).color(WOOD).box(-1.65, 4.6, -cd + 0.65, 1.65, 5.25, cd - 0.65, 'xXzZ'); roof(g, 2.35, cd + 0.1, 0, cd - 0.7, 5.1, 1.55, 0.36, { n: 6, m: 3, under: 1, seed: 295, hip: 0.065, tip: 0.7 }); g.rotY(Math.PI / 2); boNoc(g, 2 * (cd - 0.7), 6.62, 0.24, 0.18); g.pop();

  // ----- hậu cung: kín, nhô về bắc -----
  const kx = (K[0] + K[2]) / 2, kw = K[2] - K[0], kz = (K[1] + K[3]) / 2; g.push().move(kx, 0, 0);
  tuong(g, -kw / 2 + 0.25, kw / 2 - 0.25, K[1] + 0.2, 3.75, 0.34, 300); tuong(g, -kw / 2 + 0.25, kw / 2 - 0.25, K[3] - 0.19, 3.75, 0.3, 301);
  for (const s of [-1, 1]) tuongHoi(g, s * (kw / 2 - 0.15), 0.3, [[K[1], 0], [K[3], 0], [K[3], 3.95], [kz + 0.65, 6.3], [kz + 0.65, 6.82], [kz - 0.65, 6.82], [kz - 0.65, 6.3], [K[1], 3.95]], 310 + s, [2, 7]);
  maiDoc(g, -kw / 2 + 0.2, kw / 2 - 0.2, [[K[1] - 0.6, 3.72], [K[1] + 1.0, 4.5], [K[1] + 2.6, 5.38], [kz, 6.38]], 320); maiDoc(g, -kw / 2 + 0.2, kw / 2 - 0.2, [[K[3] + 0.4, 3.85], [kz + 2, 5.1], [kz, 6.38]], 325, false);
  g.push().move(0, 0, kz); boNoc(g, kw - 0.1, 6.38, 0.3, 0.22); g.pop();
  for (const s of [-1, 1]) { g.push().move(s * kw / 2, 0, 0).rotY((s * Math.PI) / 2); const a = -s * -9.4, b = -s * K[1]; dapHoi(g, Math.min(-a, b), Math.max(-a, b), 3.7, -s * kz, 5.1, 0.36); g.pop(); }
  g.push().rotY(Math.PI); for (const x of [-2.2, 2.2]) cuaTron(g, x, 2.1, -K[1] + 0.01, 0.48); g.pop(); g.pop();
  // tường nối hậu cung với hai dãy bên, khép sân trong; sân trong lát gạch, chỉ thấy từ trên cao
  tuong(g, K[2] - 0.05, E[0] + 0.35, E[1] + 0.25, 2.7, 0.3, 330); tuong(g, Wt[2] - 0.35, K[0] + 0.05, Wt[1] + 0.55, 2.7, 0.3, 331);
  // tường nối đầu nam hai dãy vào hồi tiền tế
  g.mat();
}
