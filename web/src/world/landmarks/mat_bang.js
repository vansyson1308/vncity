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
// Nhà hát Múa rối nước Thăng Long, 57B Đinh Tiên Hoàng: thân cong nhìn ra quảng trường (+z), tháp bảng hiệu đứng bên trái, cửa vào lùi 3 m dưới chân tháp.
export const MUA_ROI = { truoc: [[-3.1, 5.72], [-1.79, 8.54], [0.41, 10.01], [3.53, 11.1], [7.42, 10.88], [10.39, 8.44]], sau: [[10.39, 8.44], [10.39, -19.53], [-4.93, -19.44], [-4.98, -10.79], [-8.69, -10.71], [-8.66, 5.78]],
  sanh: [-8.35, -3.35, 2.6], thap: { x: -5.9, z: 6.3, w: 3.3 } };
{ const M = MUA_ROI, [a, b, z] = M.sanh; M.vong = [...M.truoc, ...M.sau.slice(1), [a, 5.78], [a, z], [b, z], [b, 5.72]]; M.cot = [-1, 1].map((s) => [M.thap.x + s * 1.4, M.thap.z + 1.35, 0.24]); }
// Tràng Tiền Plaza: +z nhìn ra phố Tràng Tiền (bắc), +x ra Hàng Bài (tây); góc vát 19 m ở giữa hai phố là mặt quay ra bờ hồ.
export const TRANG_TIEN = { bac: [[-13.21, 56.66], [5.72, 57.42]], goc: [[5.72, 57.42], [19.87, 44.16]], tay: [[19.87, 44.16], [20.61, 5.95], [20.61, -48.02]], nam: [[20.61, -48.02], [11.41, -57.69], [-12.09, -59.36]],
  dong: [[-12.09, -59.36], [-12.58, -6.31], [-14.32, -3.31], [-14.13, 4.71], [-11.87, 5.79], [-13.21, 56.66]] };
{ const T = TRANG_TIEN; T.vong = [...T.bac, T.goc[1], ...T.tay.slice(1), ...T.nam.slice(1), ...T.dong.slice(1, -1)]; }
// Quảng trường Đông Kinh Nghĩa Thục, gốc ở tâm đài phun (bản đồ: luống tròn bán kính 5,3 m có lỗ 4,7 m). Toạ độ trục bắc nam, +z ra hồ.
// day: hàng chậu cây sát mép đường [ax, az, bx, bz] (chừa lối người đi bộ phía trong và chỗ vạch sang đường); ghe: [x, z, hướng].
export const DKNT = { hoa: 5.3, bon: 4.55, day: [[-1.5, 8.08, 6.9, 5.23], [9.5, 4.6, 13.5, 3.72], [19, 2.97, 29.5, 2.63], [31.5, 2.8, 36, 3.34], [-9.73, -4, -10.1, -25]],
  ghe: [[14.5, -2.2, 0], [21.5, -2.4, 0], [28.5, -2.0, 0], [-4.8, -13, -1.5708], [-4.8, -21, -1.5708], [6.4, -9.2, 2.6], [-1.5, -9.6, 3.14]] };
{ const D = DKNT, B = Math.PI / 6; D.chau = D.day.flatMap(([ax, az, bx, bz]) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 2.9)); return Array.from({ length: n + 1 }, (_, i) => [ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n, Math.atan2(-(bz - az), bx - ax)]); });
  const hop = (x, z, a, hw, hd, y) => { const c = Math.cos(a), k = Math.sin(a), P = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([u, v]) => [x + u * c + v * k, z - u * k + v * c]); return P.map((p, i) => [...p, ...P[(i + 1) % 4], y]); };
  D.vanh = Array.from({ length: 12 }, (_, i) => [Math.sin(i * B) * D.hoa, Math.cos(i * B) * D.hoa, Math.sin((i + 1) * B) * D.hoa, Math.cos((i + 1) * B) * D.hoa, 0.5]);
  D.mep = [...D.vanh, ...D.chau.flatMap(([x, z, a]) => hop(x, z, a, 0.6, 0.24, 0.6)), ...D.ghe.flatMap(([x, z, a]) => hop(x, z, a, 0.95, 0.24, 0.45))]; }

// ----- vòng 8: chợ Đồng Xuân. Đường bao chép từ bản đồ (9 đỉnh, 6.361 m²) theo hệ toạ độ mô hình khi mặt chính (+z) quay ra phố Đồng Xuân, hướng −66,1°. -----
// Nhà chợ phía sau rộng 76,6 m, sâu 76,3 m; dãy mặt tiền nhô ra 8,1 m, rộng 59,6 m, lệch tâm 3,3 m. Vòng va chạm nắn các cạnh lệch dưới 0,25 m cho vuông.
export const DONG_XUAN = { truoc: [-26.5, 33.1], zf: 32, zh: 23.5, zb: -52.85, x0: -34.5, x1: 42.1 };
{ const D = DONG_XUAN; D.tam = (D.truoc[0] + D.truoc[1]) / 2; D.nua = (D.truoc[1] - D.truoc[0]) / 2;
  // Sảnh trước (vòng 10) đi vào được: khoảng giữa mặt tiền và tường nhà chợ, sâu 8,5 m. Toạ độ (u, d): u so với giữa mặt tiền, d sâu vào trong.
  // Ba cửa vòm ở u = −13,75 / 0 / 13,75, rộng 5 / 6 / 5 m; tường mặt tiền dày 1,2 m; hai cánh ngoài cùng (|u| > 20) vẫn là nhà kín.
  // Cách bày quầy, chỗ đi lại trong sảnh là lựa chọn thiết kế cho trò chơi, KHÔNG phải số đo hiện trạng của chợ.
  D.day = 1.2; D.sau = D.zf - D.zh; D.hong = 20; D.cua = [[-13.75, 5], [0, 6], [13.75, 5]]; D.p = (u, d) => [D.tam + u, D.zf - d];
  // Một đường khép kín duy nhất: hai cánh, vai tường ngoài của cửa bên, tường lưng của sảnh và nhà chợ phía sau (vẫn đóng). Đi theo chiều kim đồng hồ nhìn từ trên.
  D.vong = [[-D.nua, 0], [-16.25, 0], [-16.25, D.day], [-D.hong, D.day], [-D.hong, D.sau], [D.hong, D.sau], [D.hong, D.day], [16.25, D.day], [16.25, 0], [D.nua, 0], [D.nua, D.sau]].map(([u, d]) => D.p(u, d))
    .concat([[D.x1, D.zh], [D.x1, D.zb], [D.x0, D.zb], [D.x0, D.zh], D.p(-D.nua, D.sau)]);
  // khối rời trong sảnh [u0, d0, u1, d1, cao]: hai mảng tường giữa các cửa, rồi quầy kệ và cột. Khối thấp thì máy quay và tia nhìn đi qua phía trên.
  D.tuong = [[-11.25, 0, -3, D.day, 8], [3, 0, 11.25, D.day, 8]];
  D.quay = { vai: [1.6, 6.2, 6.4, 8.5, 0.92], kien: [-6.6, 6.3, -2.2, 8.5, 1.5], non: [-17.2, 6.4, -10.4, 8.5, 0.8], gom: [10.4, 6.4, 17.2, 8.5, 0.8], keTrai: [-10.6, D.day, -4.2, 1.95, 2], kePhai: [4.2, D.day, 10.6, 1.95, 2] };
  D.den = [3.1, 2.55, 5.5]; // bóng đèn treo trước quầy vải: [u, cao, d]
  D.cot = [-7.95, 7.95].map((u) => [u - 0.25, 6.7, u + 0.25, 7.2, 8]);
  D.khoi = [...D.tuong, ...Object.values(D.quay), ...D.cot].map(([u0, d0, u1, d1, h]) => [D.tam + u0, D.zf - d1, D.tam + u1, D.zf - d0, h]);
  D.tru = [[-D.nua + 0.55, 12.6], [-20, 10.2], [-7.5, 10.2], [7.5, 10.2], [20, 10.2], [D.nua - 0.55, 12.6]]; // sáu trụ mặt tiền: [x so với giữa mặt tiền, cao]; chân trụ lồi 0,5 m ra hè nên cũng là khối đặc
  // mọi thứ đặc theo khung (u, d): hai mảng tường, quầy kệ, cột, chân trụ, hai hồi bên và thân nhà sau lưng (world/cho.js raKhoi)
  D.dac = [...D.tuong, ...Object.values(D.quay), ...D.cot, [-D.nua, 0, -16.25, D.day], [16.25, 0, D.nua, D.day], [-D.nua, D.day, -D.hong, D.sau], [D.hong, D.day, D.nua, D.sau], ...D.tru.map(([x]) => [x - 0.65, -0.5, x + 0.65, 0.1]), [D.x0 - D.tam, D.sau, D.x1 - D.tam, D.zf - D.zb]].map((q) => q.slice(0, 4));
  D.chan = D.tru.map(([x]) => [D.tam + x - 0.65, D.zf - 0.1, D.tam + x + 0.65, D.zf + 0.5]); }
