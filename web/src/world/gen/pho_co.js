// Bốn đoạn phố nối quảng trường Đông Kinh Nghĩa Thục với chợ Đồng Xuân: Hàng Đào, Hàng Ngang, Hàng Đường, Đồng Xuân.
// Tim đường lấy từ bản đồ. Kiểu mặt đứng, mái hiên, ban công, ngõ, hàng bày: phỏng dựng để mỗi đoạn có nhịp riêng, KHÔNG phải bản đo của căn nhà cụ thể nào.
// Mặt nhà nào thuộc tuyến do thuocTuyen() quyết định: phải nằm sát phố và quay ra tim đường, nên mặt nhà ở góc quay sang phố ngang không bị kéo vào.
// Mỗi mặt nhà thuộc đúng một khối nhà, mỗi khối thuộc đúng một ô: không có gờ nào bị dựng hai lần khi sang ô. Tất cả gộp vào lưới gần/xa, không thêm lệnh vẽ.
import { MAT } from '../../core/geo.js';
import { hash } from '../../core/util.js';
import { CURB, ST } from '../data.js';
import { L } from '../layers.js';
import { CELL, partUV } from '../signs.js';
import { mannequin, seal } from './wares.js';

// sau: mặt nhà cách tim đường tối đa bao nhiêu. up: lớp ảnh tầng trên được chọn (world/facades.js: 0 cửa chớp ban công sắt, 1 hai cửa sổ cánh chớp, 2 cửa kính lan can inox, 3 chuồng cọp, 4 ban công đặc).
// hien: tỉ lệ nhà có mái hiên vải (dựng ở decor.js). noc: nhà cao thấp chênh nhau bao nhiêu ở đường nóc.
export const TUYEN = [
  { k: 'dao', ten: 'Hàng Đào', up: [1, 1, 0, 1, 1, 0], hien: 0.96, noc: 0.3, p: [-90, -387, -91, -403, -92, -407, -95, -419, -105, -456, -109, -469, -154, -574, -158, -584] },
  { k: 'ngang', ten: 'Hàng Ngang', up: [4, 4, 2, 4, 4, 2], hien: 0.05, noc: 0.5, p: [-158, -584, -165, -595, -190, -643, -221, -710, -222, -712, -226, -721] },
  { k: 'duong', ten: 'Hàng Đường', up: [1, 3, 0, 2, 1], hien: 0.62, noc: 0.42, p: [-226, -721, -229, -730, -263, -830, -268, -844, -282, -885, -285, -894] },
  { k: 'cho', ten: 'Đồng Xuân', up: [3, 4, 2, 3, 4], hien: 0.3, noc: 0.55, p: [-285, -894, -290, -906, -317, -968, -319, -971, -341, -1014, -354, -1036, -358, -1042, -369, -1048] },
];
// Hai phố đầu nhìn thoáng qua dễ lẫn vì cùng bán vải lụa, nên tách bằng hình khối chứ không bằng chữ:
//   Hàng Đào: cửa chớp gỗ, một vệt mái bạt kẻ sọc sâu gần bằng nhau, từng cụm ma-nơ-canh đứng trên bục đỏ mép cửa.
//   Hàng Ngang: không bạt; ô văng bê tông sâu chạy ngang trên biển, ban công đặc, súc vải dựng và xếp nằm trước cửa, miệng ngõ tối; tối đến có vệt đèn ống dưới ô văng.
export const BAT_DAO = [[0.45, 0.02, 0.013], [0.45, 0.02, 0.013], [0.024, 0.19, 0.19]];
export const SAU = 14;
const X0T = -369 - SAU, X1T = -90 + SAU, Z0T = -1048 - SAU, Z1T = -387 + SAU;
// → { t: đoạn, d: cách tim đường } | null
export function thuocTuyen(x, z, nx, nz) {
  if (x < X0T || x > X1T || z < Z0T || z > Z1T) return null; let r = null, bd = SAU * SAU;
  for (const t of TUYEN) { const p = t.p; for (let i = 0; i < p.length - 2; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l = Math.hypot(dx, dz), u = ((x - p[i]) * dx + (z - p[i + 1]) * dz) / l; if (u >= 0 && u < l) { const px = p[i] + (dx / l) * u, pz = p[i + 1] + (dz / l) * u, d2 = (x - px) ** 2 + (z - pz) ** 2; if (d2 < bd) { bd = d2; const d = Math.sqrt(d2) || 1; r = ((px - x) * nx + (pz - z) * nz) / d > 0.86 ? { t, d } : null; } } } }
  return r;
}

// ----- quầy ô mai mua được (game/quay.js). Khung của quầy: gốc ở chân tường giữa gian, +x dọc tường, +z ra phố -----
// Chọn gian này vì là cửa hàng ô mai rộng nhất bên hè phải (4,3 m từ tường ra mép vỉa): đặt quầy và chỗ khách đứng rồi vẫn còn hơn hai mét cho người đi.
export const QUAY = { id: 'o_mai_hang_duong', x: -254.62, z: -780.13, yaw: Math.atan2(0.947, -0.322), rong: 5, tu: { x0: -2.15, x1: 0.75, z0: 0.86, z1: 1.36, y: 0.8 }, ban: [-0.7, 0.44], mua: [-0.7, 2.02], khach: [0.42, 1.98], cho: [1.72, 1.55], dong: 22, mo: 6.9 };
export const quayRa = (lx, lz) => { const c = Math.cos(QUAY.yaw), s = Math.sin(QUAY.yaw); return [QUAY.x + lx * c + lz * s, QUAY.z - lx * s + lz * c]; };
// Tiệm kem của món `kem_trang_tien`: một mặt nhà có sẵn trên hè bắc Tràng Tiền, treo biển KEM để người chơi thấy nơi mua. Chỗ chọn là giả định mỹ thuật, không phải địa chỉ của một thương hiệu nào.
export const TIEM_KEM = { id: 'kem_trang_tien', x: 181.4, z: 384.9, nx: -0.29, nz: 0.96 }, laKem = (x, z) => (x - TIEM_KEM.x) ** 2 + (z - TIEM_KEM.z) ** 2 < 0.8;
// Khoảng hè trước quầy ô mai để trống tán: máy quay đứng sau lưng người mua, cây ở đây thì lá che nửa màn hình điện thoại và che luôn mái hiên vàng khi nhìn từ xa.
export const truocQuay = (x, z) => { const c = Math.cos(QUAY.yaw), s = Math.sin(QUAY.yaw), dx = x - QUAY.x, dz = z - QUAY.z; return Math.abs(dx * c - dz * s + 0.7) < 5.2 && dx * s + dz * c > 0 && dx * s + dz * c < 7; };
export const laQuay = (x, z) => (x - QUAY.x) ** 2 + (z - QUAY.z) ** 2 < 0.8;

const MUT = [[0.5, 0.24, 0.03], [0.2, 0.035, 0.03], [0.17, 0.09, 0.03], [0.55, 0.4, 0.12], [0.36, 0.06, 0.05], [0.12, 0.11, 0.03], [0.42, 0.15, 0.1]], GO = [0.22, 0.11, 0.045];
// khay mứt: khay gỗ thấp, mứt vun ngọn, thẻ giá cắm giữa
const khay = (g, x, y, z, w, d, s) => { const c = MUT[(hash(s, 1) * 7) | 0], h = 0.05 + hash(s, 2) * 0.05; g.rgb(0.3, 0.17, 0.07).box(x - w / 2, y, z - d / 2, x + w / 2, y + 0.045, z + d / 2, 'xXYZ'); const a = w * 0.44, b = d * 0.42, Y = y + 0.05, T = y + 0.05 + h; g.rgb(...c).gloss(0.35); const q = [[-a, b], [a, b], [a, -b], [-a, -b]]; for (let i = 0; i < 4; i++) { const u = q[i], v = q[(i + 1) % 4]; g.quad([x + u[0], Y, z + u[1]], [x + v[0], Y, z + v[1]], [x + v[0] * 0.42, T, z + v[1] * 0.42], [x + u[0] * 0.42, T, z + u[1] * 0.42]); } g.shade(1.25).quad([x - a * 0.42, T, z + b * 0.42], [x + a * 0.42, T, z + b * 0.42], [x + a * 0.42, T, z - b * 0.42], [x - a * 0.42, T, z - b * 0.42]).gloss(0); };
const lo = (g, x, y, z, s, n = 5) => { const c = MUT[(hash(s, 3) * 7) | 0], h = 0.2 + hash(s, 4) * 0.05; g.rgb(...c).gloss(0.7).cyl(x, y, z, 0.075, 0.075, h, n, false).gloss(0.2).rgb(0.42, 0.04, 0.03).cyl(x, y + h, z, 0.062, 0.062, 0.035, n, true).gloss(0); };
// Tủ ô mai thấp kê ngay cửa của các nhà Hàng Đường: chân tủ dán hộp quà, mặt tủ khay mứt, hàng lọ phía sau. Thấp hơn vai nên từ hai đầu phố đều nhìn thấy mặt khay.
export const tuOMai = (g, c) => {
  const w = Math.min(2.5, c.x1 + c.e - 0.3), z1 = Math.min(c.out, 0.78), x0 = -c.e + 0.15, k = hash(c.s, 3) * 0.4; if (w < 0.8) return;
  g.rgb(...GO).box(x0, 0, 0.1, x0 + w, 0.66, z1, 'xXYZ'); const zq = z1 + 0.006; g.rgb(0.92, 0.92, 0.9).quad([x0 + 0.03, 0.1, zq], [x0 + w - 0.03, 0.1, zq], [x0 + w - 0.03, 0.62, zq], [x0 + 0.03, 0.62, zq], partUV(CELL.boxes, k, k + 0.12 * w));
  const n = Math.max(2, Math.round(w / 0.4)), d = Math.min(0.3, (z1 - 0.32) * 0.9); for (let i = 0; i < n; i++) khay(g, x0 + (i + 0.5) * (w / n), 0.66, z1 - d / 2 - 0.02, (w / n) * 0.9, d, c.s + i * 3);
  for (let i = 0; i < Math.min(5, n); i++) lo(g, x0 + 0.12 + i * ((w - 0.24) / (Math.min(5, n) - 1)), 0.66, 0.2, c.s + i * 7);
};
// Quầy mua được. Tủ gỗ là vật cản nên luôn hiện; khay, lọ, đèn thì hết giờ mới cất: hai phần tách nhau để gắn giờ đóng cửa cho riêng phần hàng.
export function quayGo(g) {
  const { x0, x1, z0, z1, y } = QUAY.tu; g.rgb(...GO).box(x0, 0.1, z0, x1, y, z1, 'xXYzZ'); g.rgb(0.1, 0.05, 0.02).box(x0 + 0.04, 0, z0 + 0.05, x1 - 0.04, 0.1, z1 - 0.05, 'xXzZ'); g.rgb(0.33, 0.18, 0.075).box(x0 - 0.04, y, z0 - 0.03, x1 + 0.04, y + 0.045, z1 + 0.05, 'xXYzZy');
  for (let i = 0; i <= 4; i++) { const x = x0 + ((x1 - x0) * i) / 4; g.rgb(0.31, 0.17, 0.07).box(Math.max(x0, x - 0.03), 0.1, z1, Math.min(x1, x + 0.03), y, z1 + 0.018, 'xXZ'); } for (let i = 0; i < 4; i++) { const x = x0 + ((x1 - x0) * (i + 0.86)) / 4; g.rgb(0.55, 0.42, 0.14).gloss(0.7).cube(x, 0.42, z1 + 0.02, 0.03, 0.09, 0.025, 'xXYZ').gloss(0); } // nẹp cánh tủ, tay nắm đồng
}
export function quayHang(g) {
  const { x0, x1, z0, z1, y } = QUAY.tu, Y = y + 0.045, w = x1 - x0, n = 6; g.rgb(0.92, 0.92, 0.9); for (let i = 0; i < 4; i++) { const a = x0 + (w * i) / 4 + 0.05, b = x0 + (w * (i + 1)) / 4 - 0.05, k = [0.02, 0.3, 0.58, 0.14][i]; g.quad([a, 0.18, z1 + 0.004], [b, 0.18, z1 + 0.004], [b, y - 0.06, z1 + 0.004], [a, y - 0.06, z1 + 0.004], partUV(CELL.boxes, k, k + 0.12)); }
  for (let i = 0; i < n - 1; i++) khay(g, x0 + 0.24 + i * 0.44, Y, z1 - 0.15, 0.4, 0.27, 311 + i * 5); // ô ngoài cùng bên phải để trống: chỗ gói hàng và trao tay
  g.rgb(...GO).box(x0, Y, z0, x1 - 0.6, Y + 0.12, z0 + 0.19, 'xXYZ'); for (let i = 0; i < 8; i++) lo(g, x0 + 0.13 + i * 0.29, Y + 0.12, z0 + 0.1, 77 + i * 3, 7);
  g.rgb(0.5, 0.04, 0.03).box(x1 - 0.5, Y, z0 + 0.02, x1 - 0.12, Y + 0.09, z0 + 0.2, 'xXYZ').rgb(0.6, 0.42, 0.1).box(x1 - 0.47, Y + 0.09, z0 + 0.03, x1 - 0.15, Y + 0.17, z0 + 0.19, 'xXYZ'); // hộp quà xếp sẵn
  for (const x of [x0 + 0.7, x1 - 0.5]) { g.rgb(0.03, 0.03, 0.03).box(x - 0.006, 2.06, 1.1, x + 0.006, 2.6, 1.112, 'xXZz'); g.rgb(0.16, 0.05, 0.03).cyl(x, 2.0, 1.106, 0.15, 0.04, 0.1, 8, false); g.rgb(1, 0.72, 0.38).glow(1).cyl(x, 1.94, 1.106, 0.035, 0.045, 0.075, 6, true, true).glow(0); }
}

// hàng dưới bóng đèn treo: tối đến thì tự hắt lại chút ánh đèn (trường đèn chỉ soi mặt đất và người, không soi được mặt khay); ban ngày hệ số này không có tác dụng
export const hatDen = (g, n0, v) => { for (let i = n0; i < g.count; i++) if (!g.fx[i * 4]) g.fx[i * 4] = v; };

const VAI = [[0.5, 0.05, 0.08], [0.06, 0.12, 0.36], [0.6, 0.42, 0.06], [0.05, 0.28, 0.2], [0.42, 0.14, 0.32], [0.58, 0.55, 0.48]];
// ----- mặt đứng -----
const toi = (g, a, b, y0, y1, z) => g.rgb(0.014, 0.015, 0.017).quad([a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z]);
// miệng ngõ: khoang tối bên hông cửa hàng, khung vữa, bậc đá, một bóng đèn vàng ở sâu trong
const ngo = (g, x, w, h, s) => { g.mat(); toi(g, x - w / 2, x + w / 2, 0, h, 0.03); g.rgb(0.05, 0.035, 0.022).quad([x - w * 0.24, 0.1, 0.034], [x + w * 0.24, 0.1, 0.034], [x + w * 0.2, h * 0.74, 0.034], [x - w * 0.2, h * 0.74, 0.034]); g.rgb(1, 0.66, 0.3).glow(0.8).box(x - 0.035, h * 0.7, 0.035, x + 0.035, h * 0.7 + 0.07, 0.05, 'Z').glow(0); g.mat(MAT.plaster).rgb(0.42, 0.37, 0.28); for (const e of [-1, 1]) g.box(x + e * (w / 2 + 0.07) - 0.07, 0, 0, x + e * (w / 2 + 0.07) + 0.07, h, 0.16, 'xXZ'); g.box(x - w / 2 - 0.2, h, 0, x + w / 2 + 0.2, h + 0.16, 0.24, 'xXYyZ').mat(MAT.stone).rgb(0.3, 0.29, 0.26).box(x - w / 2, 0, 0, x + w / 2, 0.09, 0.34, 'xXYZ').mat(MAT.plaster); if (hash(s, 239) < 0.5) g.rgb(0.05, 0.12, 0.3).box(x - 0.24, h + 0.2, 0, x + 0.24, h + 0.42, 0.05, 'xXyYZ'); };
// cánh chớp gỗ mở hé: mỗi cửa sổ hai cánh xoay ra khỏi tường
const chop = (g, x, y0, y1, w, e, mo, c) => { const a = e * w * Math.cos(mo), b = w * Math.sin(mo); g.rgb(...c); const p = [x, y0, 0.03], q = [x + a, y0, 0.03 + b]; g.quad(p, q, [q[0], y1, q[2]], [p[0], y1, p[2]]).quad(q, p, [p[0], y1, p[2]], [q[0], y1, q[2]]); g.shade(0.55); for (let k = 1; k < 3; k++) { const y = y0 + ((y1 - y0) * k) / 3, u = 0.12, v = 0.88, o = 0.012 * e; g.quad([p[0] + a * u + o, y, p[2] + b * u + 0.012], [p[0] + a * v + o, y, p[2] + b * v + 0.012], [p[0] + a * v + o, y + 0.09, p[2] + b * v + 0.012], [p[0] + a * u + o, y + 0.09, p[2] + b * u + 0.012]); } };

export function matPhoCo(env, PAL) {
  const { near, far, X0, Z0, bld } = env;
  for (const f of bld.fronts) {
    const q = f.tc; if (!q || f.w < 1.9) continue; const T = q.t, k = T.k, s = f.seed, W = f.w, hw = W / 2, fh = f.fh, H = f.h, mx = (f.x0 + f.x1) / 2, mz = (f.z0 + f.z1) / 2, phap = f.style === ST.FRENCH;
    const g0 = PAL[f.tint] || [0.5, 0.48, 0.42], lum = g0[0] * 0.3 + g0[1] * 0.59 + g0[2] * 0.11, t0 = g0.map((v, i) => (lum + (v - lum) * 0.5) * [0.92, 0.88, 0.8][i]), mau = (g, m) => g.rgb(t0[0] * m, t0[1] * m, t0[2] * m), h1 = hash(s, 231), ket = f.b.p.length === 8 && f.floors <= 4 && f.b.roof === ST.ROOF_TILE; // mái ngói dốc: không xây tường chắn mái đè lên
    for (const g of [near, far]) {
      const N = g === near; g.push().move(mx - X0, CURB, mz - Z0).rotY(Math.atan2(f.nx, f.nz)).mat(MAT.plaster);
      // đường nóc: mỗi nhà một cao độ, một kiểu tường hoa
      if (!phap) { const top = H + 0.5 + ((hash(s, 232) * 4) | 0) * T.noc; mau(g, 1.02).box(-hw, H - 0.08, -0.02, hw, H + 0.08, 0.3, N ? 'xXYyZ' : 'yZ'); if (!ket) { mau(g, 0.9).box(-hw + 0.1, H + 0.08, -0.16, hw - 0.1, top, 0.06, N ? 'xXZz' : 'xXZ'); if (k === 'dao' || h1 < 0.3) { mau(g, 1).box(-hw * 0.55, top, -0.14, hw * 0.55, top + 0.34, 0.08, 'xXZ'); if (N) g.box(-hw * 0.24, top + 0.34, -0.12, hw * 0.24, top + 0.62, 0.1, 'xXZ'); } else mau(g, 1.06).box(-hw, top, -0.2, hw, top + 0.1, 0.16, N ? 'xXyZ' : 'Z'); } }
      else mau(g, 1.1).box(-hw, H - 0.14, -0.02, hw, H + 0.05, 0.3, N ? 'xXYyZ' : 'yZ');
      // trụ và gờ tầng: Hàng Đào nhà hẹp, trụ mảnh; Đồng Xuân nhà rộng, chỉ gờ
      if (N && k !== 'cho' && h1 < 0.75) for (const e of [-1, 1]) mau(g, 0.82).box(e * hw - (e > 0 ? 0.13 : 0.02), fh, -0.02, e * hw + (e > 0 ? 0.02 : 0.13), H - 0.08, 0.12, 'xXZ');
      for (let i = 1; i < f.floors; i++) { const y = i * fh; if (N) mau(g, 0.97).box(-hw + 0.02, y - 0.07, -0.02, hw - 0.02, y + 0.05, 0.12, 'yZ');
        if (!N && (f.up === 0 || f.up === 2 || f.up === 4)) { const a = -hw + 0.22, b = hw - 0.22, yb = y + fh * 0.15; if (f.up === 4) mau(g, 0.78).box(a, yb - 0.1, 0, b, yb + 0.82, 0.8, 'xXyZ'); else g.rgb(0.42, 0.41, 0.38).box(a, yb - 0.1, 0, b, yb, 0.8, 'yZ'); } // ban công ở bản xa: bản gần decor.js đã dựng
        if (N && (f.up === 1 || f.up === L.FR_UP) && i <= 3 && hash(s, 240 + i) < 0.7) { const c = [[0.035, 0.12, 0.075], [0.15, 0.075, 0.03], [0.05, 0.1, 0.14]][(hash(s, 236) * 3) | 0], y0 = y + fh * 0.24, y1 = y + fh * 0.76, U = f.up === 1 ? [[98, 194], [318, 414]] : [[196, 316]]; g.mat(MAT.wood); for (const [u0, u1] of U) { const mo = 0.35 + hash(s + u0, 237 + i) * 1.1; chop(g, (u0 / 512) * W - hw, y0, y1, W * 0.085, -1, mo, c); chop(g, (u1 / 512) * W - hw, y0, y1, W * 0.085, 1, mo, c); } g.mat(MAT.plaster); } }
      // mái hiên bạt ở bản xa cho khớp bản gần
      if (!N && f.shop && f.sign && f.hienVai) { const o = f.hienVai.out, y1 = fh * 0.76, y0 = y1 - 0.45 - o * 0.12; g.mat().rgb(...f.hienVai.c).quad([-hw + 0.1, y0, o], [hw - 0.1, y0, o], [hw - 0.1, y1, 0.04], [-hw + 0.1, y1, 0.04]).quad([-hw + 0.1, y0 - 0.2, o], [hw - 0.1, y0 - 0.2, o], [hw - 0.1, y0, o], [-hw + 0.1, y0, o]).mat(MAT.plaster); }
      if (k === 'ngang' && f.shop && !phap) { const y = fh * 0.985, o = 1.0 + hash(s, 251) * 0.25; mau(g, 0.86).box(-hw + 0.03, y, 0, hw - 0.03, y + 0.17, o, N ? 'xXYyZ' : 'yZ'); g.mat().rgb(0.05, 0.048, 0.044).quad([hw - 0.08, y - 0.004, o - 0.05], [-hw + 0.08, y - 0.004, o - 0.05], [-hw + 0.08, y - 0.004, 0.02], [hw - 0.08, y - 0.004, 0.02]); if (f.sign) { const n0 = g.count; g.rgb(1, 0.86, 0.66).glow(0.75).box(-hw * 0.62, y - 0.07, o - 0.26, hw * 0.62, y - 0.015, o - 0.2, 'yzZ').glow(0); seal(g, n0, f.flag >> 4); } g.mat(MAT.plaster); }
      if (N) rieng(env, g, f, k, s, hw, fh);
      g.mat().pop();
    }
  }
}
// phần chỉ một đoạn mới có
function rieng(env, g, f, k, s, hw, fh) {
  const dong = f.gnd === L.SHOP + 1 || f.gnd === L.SHOP + 4 || !f.shop, mo = f.shop && f.sign && !dong, xe = env.bikeAt.has(f), mx = (f.x0 + f.x1) / 2, mz = (f.z0 + f.z1) / 2, tren = (lx, lz) => env.onRoad(mx + f.nz * lx + f.nx * lz, mz - f.nx * lx + f.nz * lz, 0.15);
  if (k === 'ngang') {
    if (dong && hw > 1.4 && hash(s, 241) < 0.9) ngo(g, (hash(s, 242) < 0.5 ? -1 : 1) * (hw - 0.75), 1.05, Math.min(2.55, fh * 0.72), s);
    if (mo && (f.flag & 15) === 4 && !xe && !tren(0, 1.1)) { // quầy vải: súc vải dựng đứng hai bên cửa, bàn vải gấp nhô ra, phía sau tối dần
      const n = 3; g.mat(); for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const c = VAI[(hash(s + i * 3 + e, 243) * 6) | 0], x = e * (hw - 0.2 - (i % 2) * 0.06), z = 0.14 + i * 0.17, h = 1.5 + hash(s + i, 244) * 0.75; if (e > 0 && hash(s, 11) >= 0.42 && z < 0.6) continue; g.rgb(...c).tube([x, 0.02, z], [x - e * 0.05, h, z - 0.05], 0.07, 5); g.shade(0.6).push().move(x - e * 0.05, h, z - 0.05).disc(0, 0, 0, 0.07, 5, 1).pop(); }
      g.mat(MAT.plaster); }
    if (mo && (f.flag & 15) !== 2 && (f.flag & 15) !== 3 && !xe && !tren(0, 1.7) && hash(s, 252) < 0.6) { // súc vải xếp nằm trên kệ thấp, đầu súc quay ra phố
      const e = hash(s, 253) < 0.5 || hash(s, 11) >= 0.42 ? -1 : 1, x0 = e * (hw - 0.95), n0 = g.count; g.mat(MAT.wood).rgb(0.2, 0.12, 0.05).box(x0 - 0.5, 0, 0.16, x0 + 0.5, 0.2, 1.02, 'xXYZ').mat(); for (let r = 0, q = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++, q++) { const c = VAI[(hash(s + q * 5, 254) * VAI.length) | 0], x = x0 - 0.36 + r * 0.12 + i * 0.24, y = 0.32 + r * 0.21; g.rgb(...c).tube([x, y, 0.2], [x, y, 1.06], 0.118, 6).push().move(x, y, 1.062).rotX(Math.PI / 2).rgb(0.6, 0.52, 0.38).disc(0, 0, 0, 0.05, 5, 1).rgb(c[0] * 0.75, c[1] * 0.75, c[2] * 0.75).move(0, -0.001, 0).disc(0, 0, 0, 0.118, 6, 1).pop(); }
      seal(g, n0, f.flag >> 4); g.mat(MAT.plaster); }
  }
  if (k === 'dao' && mo && !xe && !tren(0, 1.7) && (f.flag & 15) !== 2 && (f.flag & 15) !== 3 && hash(Math.floor((mx * -0.33 - mz * 0.94) / 27), 255) < 0.62) { // cụm ma-nơ-canh: theo từng quãng 27 m, quãng có quãng không
    const n0 = g.count, z = 1.02, L2 = hash(s, 256) < 0.45 ? 3 : 2; g.mat().rgb(0.34, 0.025, 0.02).box(-hw + 0.12, 0, z - 0.27, -hw + 0.16 + L2 * 0.52, 0.16, z + 0.27, 'xXYZ'); g.push().move(0, 0.16, 0); for (let i = 0; i < L2; i++) mannequin(g, -hw + 0.42 + i * 0.52, z, s + i * 7, hash(s + i, 257) < 0.6); g.pop(); seal(g, n0, f.flag >> 4); g.mat(MAT.plaster); }
  if (k === 'cho') {
    if (mo && !xe && !tren(0, 1.5)) { const n = 2 + ((hash(s, 245) * 3) | 0), e = hash(s, 246) < 0.5 ? -1 : 1; g.mat(MAT.weave); for (let i = 0; i < n; i++) { const x = e * (hw - 0.45 - (i % 2) * 0.62), y = i > 1 ? 0.4 : 0, c = [[0.5, 0.44, 0.3], [0.12, 0.24, 0.4], [0.46, 0.4, 0.33]][(hash(s + i, 247) * 3) | 0]; g.rgb(...c).cube(x, y, 0.72 + (i > 1 ? -0.05 : 0), 0.58, 0.4, 0.42, 'xXYZ'); g.rgb(0.05, 0.05, 0.05).cube(x, y + 0.18, 0.72 + (i > 1 ? -0.05 : 0), 0.6, 0.03, 0.44, 'Z'); } g.mat(MAT.plaster); } // kiện hàng buộc dây chờ chở
    if (f.shop && hash(s, 248) < 0.55 && !(f.hienVai)) { const o = tren(0, 1.9) ? 0.9 : 1.55, y = fh * 0.99; g.mat(MAT.tin).rgb(...[[0.05, 0.13, 0.25], [0.3, 0.29, 0.27], [0.28, 0.09, 0.05]][(hash(s, 249) * 3) | 0]).quad([-hw + 0.1, y - 0.34, o], [hw - 0.1, y - 0.34, o], [hw - 0.1, y, 0.02], [-hw + 0.1, y, 0.02]).shade(0.5).quad([hw - 0.1, y - 0.34, o], [-hw + 0.1, y - 0.34, o], [-hw + 0.1, y, 0.02], [hw - 0.1, y, 0.02]); g.mat().rgb(0.2, 0.2, 0.2); for (const e of [-1, 1]) g.tube([e * (hw - 0.2), y - 0.32, o - 0.05], [e * (hw - 0.2), y - 0.75, 0.04], 0.018, 3); g.mat(MAT.plaster); }
  }
  if (k === 'duong' && mo && hash(s, 250) < 0.4 && !f.hienVai) { const y = fh * 1.02, o = 0.7; g.mat(MAT.tile).rgb(0.2, 0.095, 0.06).quad([-hw + 0.05, y, o], [hw - 0.05, y, o], [hw - 0.05, y + 0.34, 0.02], [-hw + 0.05, y + 0.34, 0.02]); g.mat(MAT.plaster).rgb(0.1, 0.07, 0.05).box(-hw + 0.05, y - 0.06, o - 0.05, hw - 0.05, y, o, 'xXyZ').quad([hw - 0.05, y, o], [-hw + 0.05, y, o], [-hw + 0.05, y + 0.3, 0.02], [hw - 0.05, y + 0.3, 0.02]); } // mái ngói hắt nhỏ trên biển hiệu
}
