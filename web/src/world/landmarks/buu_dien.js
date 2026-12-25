// Bưu điện Hà Nội (Bưu điện Bờ Hồ) trên phố Đinh Tiên Hoàng, đối diện Tháp Hòa Phong.
// Toạ độ mô hình: +z nhìn ra hồ (tây), +x về phía phố Đinh Lễ (nam). Mặt bằng và sảnh: mat_bang.js BUU_DIEN.
// Quan sát (ảnh Commons 02/09/2022 và ảnh chụp sảnh, đồng hồ): tầng trệt ốp đá vàng có cửa kính khung xanh; bốn tầng trên có trụ đứng chạy suốt,
// lô-gia lùi sâu, tầng sát mái đóng kín; ba gian giữa là vách hoa bê tông trên mái sảnh nâu; mái bê tông dày đua ra; tháp đồng hồ vuông ngay sau hàng chữ.
// Suy ra: nhịp 18 gian, cao độ từng tầng (bản đồ ghi 5 tầng). Bề rộng mặt đồng hồ 4,5 m theo đề bài. Không dựng biểu trưng doanh nghiệp, màn hình và biển quảng cáo.
import { MAT } from '../../core/geo.js';
import { BUU_DIEN as B } from './mat_bang.js';
import { weather } from './bo_phan.js';
import { canh, chu4, go, kinh, lui, tuongO, viet, vom, vanhVom } from './mat_dung.js';
import { bonMat, kimDong, matSo } from './dong_ho.js';

const DA = 0xc4a66f, BT = 0xcfcabd, BT_D = 0xa8a396, XANH = 0x2a5f9e, NAU = 0x55443a, OC = 0xc7a574;
const Y1 = 4.6, TANG = [4.6, 8.1, 11.6], Y5 = 15.1, YM = 18.3;
export const DONG_HO = { x: B.tam, y: 24.35, z: B.z - 3.1, d: 2.3, R: 1.92 };
export const kim = (g, p) => bonMat(g, DONG_HO, () => kimDong(g, DONG_HO.R, p));

function canhDai(g) {
  const b = B.b, n = B.gian, [i0, i1] = B.sanh, u = (i) => i * b, L = n * b;
  // tầng trệt: đá vàng, ô kính lớn; ba gian giữa để trống làm sảnh
  const da = (a, z) => { g.mat(MAT.stone).color(DA); const O = []; for (let i = a; i < z; i++) O.push([u(i) + b / 2, 2.7]); tuongO(g, u(a), u(z), 0, Y1 - 0.3, O, 0.95, 3.6, 0.32, (c, w, i) => kinh(g, c - w / 2, 0.95, c + w / 2, 3.6, -0.32, { khung: XANH, vien: 0.13, chia: [2, 1], mau: 0x26343c, sang: 0.45, seed: a * 31 + i })); };
  const n0 = g.count; da(0, i0); da(i1, n); weather(g, n0, 0, Y1, 21, 0.25, 0.3);
  g.mat(MAT.stone).color(NAU); for (const [a, z] of [[0, i0 - 1], [i1 + 1, n]]) go(g, [[u(a), 0], [u(z), 0]], [[0, Y1 - 0.3], [0.14, Y1 - 0.28], [0.14, Y1], [-1.4, Y1 + 0.001]]);
  // tầng 2 đến 4: tường lùi 1,4 m sau hàng trụ, cửa sổ thật, sàn lô-gia và lan can đặc
  const dz = 1.4, giua = (i) => i >= i0 && i < i1, doan = [[0, i0], [i1, n]];
  for (const [a, z] of doan) {
    TANG.forEach((y, t) => { const h = 3.5; g.push().move(0, 0, -dz); g.mat(MAT.plaster).color(OC); const O = []; for (let i = a; i < z; i++) O.push([u(i) + b / 2, 2.2]);
      tuongO(g, u(a), u(z), y, y + h, O, y + 0.95, y + 2.75, 0.12, (c, w, i) => kinh(g, c - w / 2, y + 0.95, c + w / 2, y + 2.75, -0.12, { chia: [3, 1], sang: 0.22, seed: t * 97 + a * 13 + i })); g.pop();
      g.mat(MAT.concrete).color(BT_D); if (t) g.box(u(a), y - 0.2, -dz, u(z), y, 0, 'yYZ');
      g.mat(MAT.plaster).color(BT); for (let i = a; i < z; i++) { const l = u(i) + 0.27, r = u(i + 1) - 0.27; if (t === 0) { g.box(l, y + 0.12, -0.12, r, y + 0.2, 0, 'YZy'); g.box(l, y + 0.92, -0.14, r, y + 1.02, 0.03, 'YZyz'); for (let k = 0; k < 7; k++) { const x = l + ((k + 0.5) * (r - l)) / 7; g.box(x - 0.08, y + 0.2, -0.1, x + 0.08, y + 0.92, -0.02, 'xXZ'); } } else g.box(l, y, -0.12, r, y + 0.95, -0.02, 'YzZ'); } });
    // tầng sát mái: ô nhô nhẹ, cửa sổ ngang
    g.mat(MAT.plaster).color(BT); g.push().move(0, 0, 0.1); const O = []; for (let i = a; i < z; i++) O.push([u(i) + b / 2, 2.5]); tuongO(g, u(a), u(z), Y5, YM, O, Y5 + 1.1, Y5 + 2.45, 0.2, (c, w, i) => kinh(g, c - w / 2, Y5 + 1.1, c + w / 2, Y5 + 2.45, -0.2, { chia: [4, 1], sang: 0.25, seed: 500 + a * 7 + i })); g.pop();
    g.color(BT_D); g.quad([u(a), Y5, -dz], [u(z), Y5, -dz], [u(z), Y5, 0.1], [u(a), Y5, 0.1]);
  }
  // vách hoa bê tông của ba gian giữa: lưới thanh có bề dày, sau lưng là lòng tối
  { const x0 = u(i0), x1 = u(i1), y0 = 6.1; g.mat(MAT.plaster).color(0x4a4c4a); chu4(g, x0, Y1, x1, YM, -0.55); g.mat(MAT.concrete).color(0xd9d4c8); chu4(g, x0, Y1, x1, y0, 0);
    for (let k = 0; k <= 18; k++) { const y = y0 + (k * (YM - y0)) / 18; g.box(x0, y - 0.09, -0.3, x1, y + 0.09, 0.02, 'yYZ'); }
    for (let i = i0; i < i1; i++) for (let k = 0; k < 6; k++) { const x = u(i) + 0.3 + ((k + 0.5) * (b - 0.6)) / 6; g.box(x - 0.1, y0, -0.28, x + 0.1, YM, 0.0, 'xXZ'); } }
  // trụ đứng chạy suốt
  g.mat(MAT.concrete).color(BT); for (let i = 0; i <= n; i++) { const x = i === 0 ? 0.28 : i === n ? L - 0.28 : u(i); g.box(x - 0.28, Y1, -dz, x + 0.28, YM, 0.38, 'xXZ'); }
  // mái bê tông đua
  const m0 = g.count; g.mat(MAT.concrete).color(BT); go(g, [[-0.5, 0], [L + 0.4, 0]], [[-0.2, YM], [1.35, YM], [1.45, YM + 0.12], [1.45, YM + 0.55], [-3, YM + 0.6]]); for (const x of [-0.5, L + 0.4]) g.box(x - 0.01, YM, -3, x + 0.01, YM + 0.58, 1.44, 'xX'); weather(g, m0, YM, YM + 0.6, 4, 0, 0.8);
  // mái sảnh nâu đua 3,3 m trên năm gian giữa
  { const x0 = u(i0 - 1), x1 = u(i1 + 1); g.mat(MAT.stone).color(NAU); g.box(x0, 4.95, -0.2, x1, 5.65, 3.0, 'xXYZ'); g.mat(MAT.plaster).color(0xe9e5da); g.box(x0 - 0.15, 4.62, -0.2, x1 + 0.15, 4.95, 3.3, 'xXyYZ');
    g.mat().color(0xfff0cf).glow(0.8); for (let i = i0 - 1; i <= i1; i++) g.quad([u(i) + b / 2 - 0.35, 4.612, 1.2], [u(i) + b / 2 + 0.35, 4.612, 1.2], [u(i) + b / 2 + 0.35, 4.612, 1.9], [u(i) + b / 2 - 0.35, 4.612, 1.9]); g.glow(0); }
}

// Sảnh lùi: bậc đá, cột ốp nâu, cửa gỗ kính sẫm, trần có đèn.
function sanh(g) {
  const { s0, s1, z, sau, cao, b } = B, zt = z - sau; g.mat(MAT.stone).color(0xa06a4c);
  for (let k = 1; k <= 5; k++) { const za = z - 0.3 * (k - 1); g.quad([s0, 0.15 * (k - 1), za], [s1, 0.15 * (k - 1), za], [s1, 0.15 * k, za], [s0, 0.15 * k, za]); if (k < 5) g.quad([s0, 0.15 * k, za], [s1, 0.15 * k, za], [s1, 0.15 * k, za - 0.3], [s0, 0.15 * k, za - 0.3]); }
  g.color(0x8c7a68).gloss(0.25); g.quad([s0, cao, z - 1.2], [s1, cao, z - 1.2], [s1, cao, zt], [s0, cao, zt]); g.gloss(0);
  g.mat(MAT.stone).color(DA); g.shade(0.8); g.quad([s0, 0, z], [s0, 0, zt], [s0, Y1, zt], [s0, Y1, z]); g.quad([s1, 0, zt], [s1, 0, z], [s1, Y1, z], [s1, Y1, zt]);
  g.push().move(s0, 0, zt); g.mat(MAT.stone).color(0x8f7655); tuongO(g, 0, s1 - s0, cao, Y1, [0, 1, 2].map((i) => [(i + 0.5) * b, 3.1]), cao + 0.02, 3.75, 0.3, (c, w, i) => { kinh(g, c - w / 2, cao + 0.02, c + w / 2, 3.75, -0.3, { khung: 0x3a2a20, mau: 0x1d2529, chia: [4, 1], vien: 0.1, sang: 0, seed: i }); g.mat().color(0xffd89a).glow(0.9).shade(0.16); chu4(g, c - w / 2 + 0.1, 3.0, c + w / 2 - 0.1, 3.6, -0.25); g.glow(0); }); g.pop();
  g.mat(MAT.plaster).color(0xcfc8b8); g.quad([s0, Y1 - 0.02, zt], [s1, Y1 - 0.02, zt], [s1, Y1 - 0.02, z], [s0, Y1 - 0.02, z]); g.mat().color(0xfff0cf).glow(0.9); for (let i = 0; i < 3; i++) { const x = s0 + (i + 0.5) * b; g.quad([x - 0.5, Y1 - 0.04, zt + 1.3], [x + 0.5, Y1 - 0.04, zt + 1.3], [x + 0.5, Y1 - 0.04, zt + 1.7], [x - 0.5, Y1 - 0.04, zt + 1.7]); } g.glow(0);
  for (const [x, zc, r] of B.cot) { g.mat(MAT.stone).color(NAU); g.cube(x, 0.75, zc, r * 2, Y1 - 0.77, r * 2, 'xXzZ'); g.color(0x6e594b); g.cube(x, 0.75, zc, r * 2 + 0.14, 0.18, r * 2 + 0.14, 'xXYzZ'); }
}

// Mặt sau và đầu hồi: cửa sổ phẳng, không cần khối vì chỉ thấy từ xa hoặc từ ngõ.
function matSau(g, P, y0, H, tang, buoc, mau) {
  for (let k = 0; k < P.length - 1; k++) canh(g, P[k], P[k + 1], (L) => { g.mat(MAT.plaster).color(mau); chu4(g, 0, 0, L, H, 0); const n = Math.floor(L / buoc); for (let i = 0; i < n; i++) for (let t = 0; t < tang; t++) { const c = ((i + 0.5) * L) / n, y = y0 + t * 3.55; kinh(g, c - 0.75, y, c + 0.75, y + 1.5, 0.03, { chia: [1, 1], vien: 0.1, sang: 0.2, seed: k * 57 + i * 7 + t }); } });
}

// Nhà góc Đinh Lễ: nhà bưu điện cũ hai tầng, góc vát tròn, vòm tầng trệt, cửa chớp xanh, gờ trắng, mái dốc lợp đá đen.
function nhaGoc(g) {
  const P = B.goc, KEM = 0xe6dabb, TRANG = 0xf0ece0, y1 = 4.7, y2 = 9.3, F = P.slice(0, 7), n0 = g.count;
  const chop = (c, w, a, z, d) => { g.mat(MAT.wood).color(0x1f4438); chu4(g, c - w / 2, a, c + w / 2, z, d); g.color(0x173329); for (let k = 1; k < 6; k++) { const y = a + (k * (z - a)) / 6; g.box(c - w / 2, y - 0.04, d, c + w / 2, y + 0.04, d + 0.04, 'yYZ'); } };
  for (let k = 0; k < F.length - 1; k++) canh(g, F[k], F[k + 1], (L) => {
    const n = Math.max(1, Math.round(L / 3.3)), w = L < 3.4 ? 1.1 : 1.45, O = Array.from({ length: n }, (_, i) => [((i + 0.5) * L) / n, w]), ys = 2.9, top = ys + w / 2;
    g.mat(MAT.plaster).color(KEM); tuongO(g, 0, L, 0.6, y1, O, 0.75, top, 0.3, (c, r) => { g.mat(MAT.plaster).color(KEM); vom(g, c, ys, r, 0.3, 0, 4); chop(c, r, 0.75, top, -0.3); g.mat(MAT.plaster).color(TRANG); vanhVom(g, c, ys, r, 0.2, 0.06, 4); });
    g.mat(MAT.plaster).color(KEM); tuongO(g, 0, L, y1, y2, O.map(([c]) => [c, w * 0.86]), y1 + 1.1, y2 - 0.75, 0.25, (c, r) => { chop(c, r, y1 + 1.1, y2 - 0.75, -0.25); g.mat(MAT.plaster).color(TRANG); g.box(c - r / 2 - 0.18, y2 - 0.77, 0, c + r / 2 + 0.18, y2 - 0.55, 0.14, 'xXyYZ'); });
  });
  g.mat(MAT.stone).color(0xcdbf9d); go(g, F, [[0.1, 0], [0.1, 0.5], [0, 0.6]]); g.mat(MAT.plaster).color(TRANG); go(g, F, [[0, y1 - 0.02], [0.12, y1 + 0.04], [0.12, y1 + 0.2], [0, y1 + 0.24]]); go(g, F, [[0, y2 - 0.3], [0.1, y2 - 0.26], [0.1, y2 - 0.05], [0.42, y2 + 0.1], [0.5, y2 + 0.32], [0, y2 + 0.4]]);
  weather(g, n0, 0, y2, 31, 0.2, 0.35);
  matSau(g, P.slice(6), 1.4, y2, 2, 4.2, KEM);
  // mái dốc hai đoạn
  const A = lui(P, 0.05, true), C = lui(P, -1.3, true); g.mat(MAT.tile).color(0x474c57); for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length; if (i === P.length - 1) continue; g.quad([A[i][0], y2 + 0.38, A[i][1]], [A[j][0], y2 + 0.38, A[j][1]], [C[j][0], y2 + 3.4, C[j][1]], [C[i][0], y2 + 3.4, C[i][1]]); } g.color(0x3d414a); g.prism(C, y2 + 3.4, y2 + 3.55, true);
  // cửa góc: khung trắng, trán tam giác, ô tròn
  canh(g, F[2], F[3], (L) => { const c = L / 2; g.mat(MAT.plaster).color(TRANG); g.box(c - 1.3, y2 + 0.4, -0.7, c + 1.3, y2 + 1.7, 0.15, 'xXYZ'); g.quad([c - 1.7, y2 + 1.7, 0.3], [c + 1.7, y2 + 1.7, 0.3], [c, y2 + 2.6, 0.3], [c, y2 + 2.6, 0.3]); g.quad([c - 1.7, y2 + 1.7, 0.3], [c, y2 + 2.6, 0.3], [c, y2 + 2.6, -1.2], [c - 1.7, y2 + 1.7, -1.2]); g.quad([c, y2 + 2.6, 0.3], [c + 1.7, y2 + 1.7, 0.3], [c + 1.7, y2 + 1.7, -1.2], [c, y2 + 2.6, -1.2]);
    g.push().move(c, y2 + 1.08, 0.2).rotX(Math.PI / 2); g.color(TRANG); g.disc(0, 0, 0, 0.52, 10); g.color(0x1f4438); g.disc(0, 0.03, 0, 0.36, 10); g.pop(); });
}

function thapDongHo(g) {
  const { x, y, z, d, R } = DONG_HO, y0 = y - 2.25, KL = 0xa9adab; g.push().move(x, 0, z);
  g.mat(MAT.concrete).color(BT_D); g.box(-1.9, YM + 0.4, -1.9, 1.9, y0, 1.9, 'xXzZ'); g.mat().color(KL).gloss(0.25); g.box(-2.25, y0, -2.25, 2.25, y0 + 0.02, 2.25, 'y'); g.box(-2.25, y0 + 4.5, -2.25, 2.25, y0 + 4.52, 2.25, 'Y');
  g.color(0x8b8f8d); g.box(-1.25, y0 + 4.5, -1.25, 1.25, y0 + 5.2, 1.25, 'xXYzZ'); g.color(0x5d625f); for (let k = 0; k < 4; k++) { g.push().rotY((k * Math.PI) / 2); for (let i = 0; i < 4; i++) chu4(g, -1.1 + i * 0.56, y0 + 4.62, -0.68 + i * 0.56, y0 + 5.1, 1.27); g.pop(); } g.tube([0, y0 + 5.2, 0], [0, y0 + 8.4, 0], 0.045, 5, 0.02); g.pop();
  // khung bốn mặt vát vào mặt số lùi 25 cm
  bonMat(g, DONG_HO, () => { const e = 2.25, i = R; g.mat().color(KL).gloss(0.25); const q = [[-e, -e], [e, -e], [e, e], [-e, e]], p = [[-i, -i], [i, -i], [i, i], [-i, i]]; for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; g.quad([q[k][0], q[k][1], -0.05], [q[j][0], q[j][1], -0.05], [p[j][0], p[j][1], 0.1], [p[k][0], p[k][1], 0.1]); g.quad([p[k][0], p[k][1], 0.1], [p[j][0], p[j][1], 0.1], [p[j][0], p[j][1], -0.02], [p[k][0], p[k][1], -0.02]); } matSo(g, R); });
}

export function build(g) {
  g.gloss(0).glow(0).sway(0);
  canh(g, [B.x0, B.z], [B.x1, B.z], () => canhDai(g)); sanh(g);
  matSau(g, [...B.sauLung, [B.x0, B.z - 1.4]], 1.5, YM, 5, 4.4, BT); // từ góc đông nam vòng ra sau tới đầu hồi bắc
  canh(g, [B.x1, B.z], [B.x1, -5.14], (L) => { g.mat(MAT.plaster).color(BT); chu4(g, 0, 9, L, YM, 0); chu4(g, 13.3, 0, L, 9, 0); });
  { const R = [[B.x0, B.z - 0.5], [B.x1, B.z - 0.5], ...B.sauLung]; g.mat(MAT.concrete).color(0x8d897f); g.prism(R, YM - 0.02, YM + 0.45, true, false, false); }
  nhaGoc(g);
  // hàng chữ trên mái: tên nhà, chữ thẳng tự vẽ
  g.push().move(B.tam, 0, B.z + 0.75); g.mat().color(0xeceae4).gloss(0.1); g.box(-9.6, YM + 0.6, -0.3, 9.6, YM + 2.75, -0.05, 'xXYzZ'); g.gloss(0).color(0x1f5fae).glow(0.12); viet(g, 'BƯU ĐIỆN HÀ NỘI', 0, YM + 0.95, 0.0, 1.2, 0.27); g.glow(0); g.pop();
  thapDongHo(g); g.color(0xffffff).gloss(0).glow(0).mat();
}
