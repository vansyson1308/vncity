// Đình Trấn Ba, phía nam đền Ngọc Sơn trên đảo Ngọc: đình mở bốn phía, tám cột, hai tầng mái, nhìn ra hồ.
// Gốc toạ độ: trung bình bốn đỉnh khối nhà trên bản đồ; +z là mặt chính nhìn về phía nam; hướng lấy theo tứ giác thật (sites.js `fit`).
// Có mô tả: quay mặt nam, tám cột bê tông giả gỗ, nền cao 0,45 m so với sân, bó vỉa gạch, chồng diêm hai tầng tám mái, đầu đao cong mảnh.
// Từ bản đồ: mép mái 8,6 × 9,8 m và góc xoay. Ước lượng, còn phải đối chiếu ảnh: chiều cao mái, bốn cột góc ngoài + bốn cột trong, bậc cấp ở hai mặt nam bắc.
import { MAT } from '../../core/geo.js';
import { roof, cot, xa, nen, boNoc, WOOD, WOOD_D, UNDER } from './bo_phan.js';
import { DINH } from './mat_bang.js';

export function build(g) {
  const { nen: N, cao: Y, bac, cotNgoai: [cx, cz], cotTrong: [ix, iz], r } = DINH, S4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  nen(g, N, Y, bac, 11);
  for (const [a, b] of S4) { cot(g, a * cx, Y, b * cz, r[0], 2.62); cot(g, a * ix, Y, b * iz, r[1], 4.25); }
  // xà hiên quanh bốn mặt, xà nách từ cột góc vào cột trong, vành xà đỡ tầng trên
  for (let k = 0; k < 4; k++) {
    const [a, b] = S4[k], [c, d] = S4[(k + 1) % 4], O = [a * cx, b * cz], P = [c * cx, d * cz], I = [a * ix, b * iz], J = [c * ix, d * iz];
    xa(g, O, P, 2.86, 0.14, 0.2, WOOD); xa(g, O, P, 2.52, 0.07, 0.13); xa(g, O, I, 2.92, 0.12, 0.18); xa(g, I, J, 3.62, 0.12, 0.2); xa(g, I, J, 4.58, 0.12, 0.16);
    // cổ diêm: ván đố thưa giữa hai tầng mái, nhìn xuyên được khoảng hở
    const n = 7; for (let i = 1; i < n; i++) { const t = i / n, x = I[0] + (J[0] - I[0]) * t, z = I[1] + (J[1] - I[1]) * t; g.mat(MAT.wood).color(WOOD_D).cube(x, 4.2, z, 0.05, 0.4, 0.05, 'xXzZ'); }
  }
  g.mat();
  // tầng mái dưới: hiên phẳng ở giữa, vút lên ở bốn góc; tầng trên nhỏ hơn, bờ nóc chạy ngang theo mặt nam
  roof(g, 4.3, 4.88, ix + 0.16, iz + 0.16, 2.98, 1.26, 0.62, { n: 10, m: 4, under: 4, p: 1.35, seed: 21, hip: 0.07, tip: 0.85 });
  roof(g, 2.5, 2.88, 1.15, 0, 4.7, 1.62, 0.5, { n: 8, m: 4, under: 4, p: 1.4, seed: 31, hip: 0.065, tip: 0.8 });
  boNoc(g, 2.3, 6.3, 0.24, 0.17);
  // rui đỡ mái dưới: thấy khi đứng trong đình ngước lên
  for (let f = 0; f < 4; f++) {
    const a = f % 2 ? 4.88 : 4.3, e = f % 2 ? 4.3 : 4.88, ta = (f % 2 ? iz : ix) + 0.16, te = (f % 2 ? ix : iz) + 0.16;
    g.push().rotY((f * Math.PI) / 2).mat(MAT.wood).color(UNDER).shade(1.7);
    for (let i = -3; i <= 3; i++) { const s = i / 4, u = 0.8, y = (t) => 2.98 + 1.26 * Math.pow(t, 1.35) + 0.62 * Math.abs(s) ** 3 * (1 - t) ** 2 - 0.1, P = (t, k) => [s * (a + (ta - a) * t) + k, y(t) - 0.05, e + (te - e) * t];
      for (const [t0, t1] of [[0.04, 0.42], [0.42, u]]) g.quad(P(t0, 0.035), P(t0, -0.035), P(t1, -0.035), P(t1, 0.035)); }
    g.pop();
  }
  g.mat();
}
