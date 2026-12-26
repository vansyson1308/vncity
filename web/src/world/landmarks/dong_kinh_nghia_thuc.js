// Quảng trường Đông Kinh Nghĩa Thục sau chỉnh trang phân kỳ 1 (tháng 9/2025). Mặt bằng: mat_bang.js DKNT.
// Đọc được trong báo: đài phun cũ giữ nguyên và trồng thêm hoa; nền quanh đài nâng lên còn một bậc; chậu cây, ghế đá làm hàng rào di động giữa lối bộ và làn xe.
// Từ bản đồ: tâm và bán kính vòng hoa, lòng bồn. Giả định: hình bầu nước hai tầng, tia nước, vành đá lát, kiểu chậu và ghế.
import { MAT } from '../../core/geo.js';
import { hash } from '../../core/util.js';
import { DKNT as D } from './mat_bang.js';

const DA = 0x9a958b, DA_D = 0x77736b, HOA = [0xc23a4e, 0xe0a82e, 0xd8d0c4, 0xb04a86];
const vong = (r0, r1, y, n, f) => { for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI, b = ((i + 1) / n) * 2 * Math.PI, S = Math.sin, C = Math.cos; f([S(a) * r0, y, C(a) * r0], [S(a) * r1, y, C(a) * r1], [S(b) * r1, y, C(b) * r1], [S(b) * r0, y, C(b) * r0], i); } };

export function build(g) {
  g.gloss(0).glow(0).sway(0);
  // hai vành đá sẫm lát quanh đài
  g.mat(MAT.pave).color(0x6c665d); for (const [a, b] of [[6.1, 6.7], [8.6, 8.9]]) vong(a, b, 0.018, 36, (p, q, r, s) => g.quad(p, q, r, s));
  // một bậc đá, vòng hoa, thành bồn
  g.mat(MAT.stone).color(DA_D); g.lathe(0, 0, 0, [[D.hoa + 0.32, 0], [D.hoa + 0.32, 0.15], [D.hoa, 0.16], [D.hoa, 0.34], [D.hoa - 0.12, 0.35], [D.hoa - 0.12, 0.26], [D.bon + 0.3, 0.26]], 32);
  g.color(DA); g.lathe(0, 0, 0, [[D.bon + 0.3, 0.2], [D.bon + 0.3, 0.5], [D.bon + 0.36, 0.52], [D.bon + 0.36, 0.6], [D.bon - 0.08, 0.61], [D.bon - 0.1, 0.3]], 32);
  g.mat().color(0x2f5a2c); vong(D.bon + 0.28, D.hoa - 0.1, 0.3, 24, (p, q, r, s) => g.quad(p, q, r, s));
  for (let i = 0; i < 56; i++) { const a = ((i + hash(i, 5) * 0.6) / 56) * 2 * Math.PI, r = 5.03 + (hash(i, 6) - 0.5) * 0.2, h = 0.2 + hash(i, 7) * 0.12, c = hash(i, 8); g.color(c < 0.45 ? 0x3d7034 : HOA[Math.floor(hash(i, 9) * 4)]).sway(0.12); g.ball(Math.sin(a) * r, 0.36 + h / 3, Math.cos(a) * r, 0.17, 5, 3, 0.8, 0.2, i); } g.sway(0);
  // nước, bầu giữa, tia nước
  g.mat().color(0x2a5560).gloss(0.95); g.disc(0, 0.47, 0, D.bon - 0.06, 28); g.gloss(0);
  g.mat(MAT.stone).color(DA); g.lathe(0, 0, 0, [[0.55, 0.3], [0.42, 0.75], [0.36, 1.15], [0.7, 1.32], [1.75, 1.55], [1.8, 1.66], [1.6, 1.68], [1.45, 1.6]], 20); g.lathe(0, 0, 0, [[0.24, 1.55], [0.2, 2.1], [0.8, 2.36], [0.84, 2.44], [0.7, 2.46]], 14);
  g.mat().color(0x35626c).gloss(0.95); g.disc(0, 1.61, 0, 1.5, 20); g.disc(0, 2.42, 0, 0.72, 14);
  // tia nước cong theo đường ném, càng xa vòi càng mảnh, đoạn cuối đứt thành giọt
  g.color(0xb4cad1).gloss(0.7).sway(0.08); g.tube([0, 2.4, 0], [0, 3.35, 0], 0.06, 5, 0.014); for (let k = 0; k < 5; k++) { const a = k * 1.2566; g.ball(Math.sin(a) * 0.2, 3.05 - (k % 3) * 0.18, Math.cos(a) * 0.2, 0.03, 4, 2); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI, S = Math.sin(a), C = Math.cos(a), cao = 2.0 + hash(i, 12) * 0.22, D1 = (t, u = 0) => { const r = 3.7 - 1.95 * t, y = 0.47 + 1.16 * t + (cao - 1.05) * 4 * t * (1 - t); return [S * r + C * u, y, C * r - S * u]; };
    for (let k = 0; k < 4; k++) g.tube(D1(k * 0.19), D1((k + 1) * 0.19), 0.024 - k * 0.003, 3, 0.021 - k * 0.003); for (let k = 0; k < 3; k++) { const t = 0.8 + k * 0.075; g.tube(D1(t, (hash(i, 20 + k) - 0.5) * 0.08), D1(t + 0.028, (hash(i, 20 + k) - 0.5) * 0.08), 0.016, 3, 0.01); } }
  for (let i = 0; i < 10; i++) { const a = ((i + 0.5) / 10) * 2 * Math.PI, S = Math.sin(a), C = Math.cos(a); g.quad([S * 1.82 - C * 0.07, 0.48, C * 1.82 + S * 0.07], [S * 1.82 + C * 0.07, 0.48, C * 1.82 - S * 0.07], [S * 1.78 + C * 0.05, 1.62, C * 1.78 - S * 0.05], [S * 1.78 - C * 0.05, 1.62, C * 1.78 + S * 0.05]); }
  g.glow(0).gloss(0).sway(0);
  // chậu cây: hộp đá thuôn, bụi lá xén thấp dưới tầm mắt
  D.chau.forEach(([x, z, a], i) => { g.push().move(x, 0, z).rotY(a); g.mat(MAT.concrete).color(i % 2 ? 0xa39d90 : 0x8f8a80); g.box(-0.6, 0.05, -0.24, 0.6, 0.55, 0.24, 'xXzZ'); g.color(DA_D); g.box(-0.63, 0.5, -0.27, 0.63, 0.58, 0.27, 'xXYyzZ'); g.mat();
    for (let k = 0; k < 3; k++) { g.color(0x3a6a31).shade(0.8 + hash(i * 5 + k, 3) * 0.45).sway(0.1); g.ball(-0.38 + k * 0.38, 0.68 + hash(i * 5 + k, 4) * 0.08, 0, 0.27, 6, 4, 0.8, 0.22, i * 5 + k); }
    for (let k = 0; k < 5; k++) { g.color(HOA[i % 4]).shade(0.85 + hash(i * 7 + k, 5) * 0.3); g.ball(-0.48 + k * 0.24, 0.84 + hash(i * 7 + k, 6) * 0.08, (hash(i * 7 + k, 7) - 0.5) * 0.34, 0.075, 4, 3, 0.8, 0.2, k); } g.sway(0).pop(); });
  for (const [x, z, a] of D.ghe) { g.push().move(x, 0, z).rotY(a); g.mat(MAT.stone).color(DA); g.box(-0.95, 0.36, -0.24, 0.95, 0.46, 0.24); for (const s of [-1, 1]) g.color(DA_D).box(s * 0.62 - 0.12, 0, -0.19, s * 0.62 + 0.12, 0.36, 0.19, 'xXzZ'); g.pop(); }
  g.color(0xffffff).gloss(0).glow(0).sway(0).mat();
}
