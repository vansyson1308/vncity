// Mặt bằng của hai công trình trên đảo Ngọc: một nguồn số duy nhất cho mô hình (dinh_tran_ba.js, den_ngoc_son_dien.js),
// cho va chạm và mặt nền đi được (sites.js). Toạ độ mô hình, mét; +x bên phải khi đứng trong công trình nhìn ra mặt chính (+z, phía nam).
export const DINH = {
  ring: [[-4.3, -4.88], [4.3, -4.88], [4.3, 4.88], [-4.3, 4.88]], // mép mái (tứ giác bản đồ), không phải tim cột
  nen: [-3.35, -3.9, 3.35, 3.9], cao: 0.45,
  bac: [{ side: 'z', x: 0, w: 2.2, n: 2 }, { side: 'Z', x: 0, w: 2.2, n: 2 }],
  cotNgoai: [2.95, 3.5], cotTrong: [1.55, 1.85], r: [0.15, 0.175],
};
// Đền Ngọc Sơn: 12 đỉnh ngoài của bản đồ trong hệ này là thân 24,1 × 18,9 m, một khối nhô 7,7 × 3,8 m ở bắc, một khối nhô 12,6 × 2,8 m ở nam.
// Cách chia nhà trong thân là ước lượng theo mô tả thứ tự tiền tế, trung đường, hậu cung và hai dãy tả hữu vu.
export const DEN = {
  taVu: [6.5, -9.0, 12.17, 9.5], huuVu: [-11.9, -9.35, -6.35, 9.6],   // hai dãy bên; tả vu quay ra cầu (đông), hữu vu quay ra hồ (tây)
  tienTe: [-6.32, 5.2, 6.32, 12.35], cua: 10.1,                       // nền tiền tế; cửa bức bàn lùi vào z = 10,1 thành hiên
  trungDuong: [-6.35, -0.9, 6.5, 5.2], cau: [-2.5, -4.9, 2.5, -0.9], hauCung: [-3.97, -13.15, 3.69, -4.9],
  hien: 0.3, bac: [{ side: 'Z', x: 0, w: 2.6, n: 1 }], cotHien: [[2.05, 11.95, 0.17]], truHien: [[6.0, 11.95, 0.27]],
};
// Mặt nền đi lên được ứng với nen(): [x0, z0, x1, z1, cao] cho từng bậc và mặt nền (sites.js `floor`).
export function nenFloors([x0, z0, x1, z1], y, steps = []) {
  const out = [[x0, z0, x1, z1, y]];
  for (const s of steps) { const d = s.side === 'z' ? -1 : 1, e = s.side === 'z' ? z0 : z1, n = s.n || 2; for (let k = 1; k <= n; k++) { const za = e + d * 0.3 * (n - k), zb = e + d * 0.3 * (n - k + 1); out.push([s.x - s.w / 2, Math.min(za, zb), s.x + s.w / 2, Math.max(za, zb), (y * k) / (n + 1)]); } }
  return out;
}

// ----- vòng 7: bờ đông và góc Tràng Tiền. Vòng ngoài (ring) chép từ bản đồ theo hệ toạ độ mô hình; chỗ nào khác bản đồ thì ghi rõ. -----
// Tháp Hòa Phong: bản đồ vẽ ô 4,9 × 4,45 m. So với người đứng cạnh trong ảnh chụp thẳng (Commons, 02/09/2022) thân tháp chỉ rộng cỡ 3 m,
// cao cỡ 7 m. Mô hình lấy 3,6 m và giữ đúng tỉ lệ cao trên rộng của ảnh; ô 4,9 m còn lại là khoảnh lát đá quanh chân tháp.
export const HOA_PHONG = { ring: [[-2.46, -2.22], [2.49, -2.22], [2.41, 2.23], [-2.44, 2.22]], w: 3.6, cua: 1.36, day: 0.78 };
{ const a = HOA_PHONG.w / 2, c = HOA_PHONG.cua / 2; HOA_PHONG.tru = [-1, 1].flatMap((s) => [-1, 1].map((t) => [Math.min(s * a, s * c), Math.min(t * a, t * c), Math.max(s * a, s * c), Math.max(t * a, t * c)])); }
// Bưu điện Hà Nội: cánh dài năm tầng dọc Đinh Tiên Hoàng (x −71,8 tới 10,2, mặt chính z = 13,08) và nhà góc Đinh Lễ hai tầng mái dốc.
// Sảnh lùi 4 m ở ba gian giữa, đi vào được; bậc cấp lùi hẳn trong chỉ giới nên không lấn hè.
export const BUU_DIEN = { x0: -71.76, x1: 10.19, z: 13.08, gian: 18, sanh: [8, 11], sau: 4, cao: 0.75,
  sauLung: [[10.51, -5.14], [-22.45, -5.1], [-22.41, -2.58], [-46.03, -2.61], [-46.01, -5.44], [-71.65, -5.5]],
  goc: [[10.22, 11.87], [20.04, 12.05], [25.34, 11.74], [27.45, 10.95], [29.24, 9.19], [30.27, 6.43], [37.38, -27.54], [28.85, -29.41], [23.41, -4.75], [16.77, -0.12], [10.51, -0.18]] };
{ const B = BUU_DIEN, b = (B.x1 - B.x0) / B.gian; B.b = b; B.s0 = B.x0 + B.sanh[0] * b; B.s1 = B.x0 + B.sanh[1] * b; B.tam = (B.s0 + B.s1) / 2;
  B.vong = [[B.x0, B.z], [B.s0, B.z], [B.s0, B.z - B.sau], [B.s1, B.z - B.sau], [B.s1, B.z], [B.x1, B.z], ...B.goc, ...B.sauLung];
  B.cot = [0, 1, 2, 3].map((i) => [B.s0 + (i === 0 ? 0.5 : i === 3 ? -0.5 : 0) + i * b, B.z - 1.75, 0.36]);
  B.nen = [[B.s0, B.z - B.sau, B.s1, B.z - 1.2, B.cao], ...[1, 2, 3, 4].map((k) => [B.s0, B.z - 0.3 * k, B.s1, B.z - 0.3 * (k - 1), 0.15 * k])]; }
