// Hàng hoá trong sảnh trước chợ Đồng Xuân: ba gian ba nghề, không chép một quầy ba lần. Gian giữa bán vải (và chỗ kê kiện hàng chờ chở), gian u âm bán nón và đồ đan,
// gian u dương bán bát đĩa, phích nước. Dựng thành ba lưới để đổi theo giờ (sim/cho.js bật tắt): hangMo bày hàng, hangTrua tấm bạt phủ nửa quầy vải lúc nghỉ trưa, hangPhu bạt phủ kín sau giờ đóng.
// Hệ toạ độ như cho_sanh.js: x = u, z = zf − d. Loại hàng, cách bày và giờ bày là lựa chọn thiết kế cho trò chơi, không phải ghi chép hiện trạng của chợ.
import { MAT } from '../../core/geo.js';
import { hash } from '../../core/util.js';
import { DONG_XUAN as DX } from './mat_bang.js';

// Hai lưới hàng bày: hangMo thấy được từ ngoài phố; hangTrong chỉ vẽ khi máy quay ở trong hay sát cửa (sim/cho.js): kệ áp lưng tường mặt tiền, ngoài phố không nhìn tới, và chi tiết chừng vài milimét
let KY = false;

const Z = (d) => DX.zf - d, Q = DX.quay;
// màu vải thường ngày của một quầy hàng xén, vải mộc: ít màu gắt, để hai tấm vải trên quầy nổi lên
const VAI = [0x7c2f33, 0x2f4a63, 0xc9b998, 0x5b6b46, 0xb98a3e, 0x46384f, 0xd8cfc0, 0x31504a, 0x9a5a3c, 0x6d7f8c, 0xa8687a, 0x2b2f38, 0xb7a27c, 0x4f6f7a, 0x8d3f2c, 0xe0d8c8];
const mau = (k) => VAI[Math.floor(hash(k, 611) * VAI.length)];

// cuộn vải nằm, đầu cuộn quay ra lối đi: thấy mặt cắt nhiều lớp vải quanh lõi giấy
function cuonNam(g, u, y, d0, d1, r, c, day = true, seg = 7) { if (KY) { g.color(0x6b5138).push().move(u, y + r, Z(d1)).rotX(Math.PI / 2).disc(0, d1 - d0 + 0.004, 0, r * 0.3, 5).pop(); return; } /* lõi giấy: chỉ thấy khi tới gần */ // day: thấy cả thân cuộn (hàng trên cùng); còn lại chỉ dựng phần đầu nhô ra
  g.color(c).push().move(u, y + r, Z(d1)).rotX(Math.PI / 2).cyl(0, day ? 0 : d1 - d0 - 0.12, 0, r, r, day ? d1 - d0 : 0.12, seg, false); g.color(c).shade(0.72).disc(0, d1 - d0, 0, r, seg).color(c).shade(1.25).disc(0, d1 - d0 + 0.002, 0, r * 0.66, 6).pop();
}
// cuộn vải dựng, tựa nghiêng vào tường
function cuonDung(g, u, d, h, r, c, ng = 0.08) {
  g.push().move(u, 0, Z(d)).rotX(-ng).rotZ((hash(u * 31, 5) - 0.5) * 0.08); g.color(c).cyl(0, 0, 0, r, r, h, 7, false).shade(0.72).disc(0, h, 0, r, 7).color(c).shade(1.25).disc(0, h + 0.002, 0, r * 0.66, 6).color(0x6b5138).disc(0, h + 0.004, 0, r * 0.3, 4);
  if (hash(u * 17, 9) < 0.5) g.color(0xd8cfb8).cyl(0, h * 0.42, 0, r + 0.004, r + 0.004, 0.05, 7, false).color(0x8c2a22).cyl(0, h * 0.72, 0, r + 0.004, r + 0.004, 0.018, 7, false); g.pop(); // băng giấy ghi khổ vải, dây buộc
}
// chồng vải gấp: lớp dưới chỉ dựng các mặt nhìn thấy, mặt trên cùng mới có nắp. tuong: lưng áp tường
const xepGap = (g, u, y, d, w, sau, n, k, tuong = false) => { for (let i = 0; i < n; i++) { const e = 0.012 * (hash(k + i, 3) - 0.5) * 4; g.color(mau(k * 7 + i)).box(u - w / 2 + e, y + i * 0.052, Z(d + sau / 2), u + w / 2 + e, y + i * 0.052 + (i < n - 1 ? 0.052 : 0.047), Z(d - sau / 2), (i < n - 1 ? 'xXz' : 'xXYz') + (tuong ? '' : 'Z')); } };

export function hangMo(g) { g.push().move(DX.tam, 0, 0); quayVai(g); kienHang(g); gianNon(g); gianGom(g); treo(g); ngoaiCua(g); g.pop(); g.mat().color(0xffffff).gloss(0).glow(0); }

export function hangTrong(g) { g.push().move(DX.tam, 0, 0); g.mat(MAT.weave); KY = true; keVai(g); KY = false; keTuong(g); vienBat(g); g.pop(); g.mat().color(0xffffff).gloss(0).glow(0); }

function keVai(g) {
  const [u0, , , d1] = Q.vai;
  for (const [y, n] of [[0.17, 2], [1.3, 2], [2.25, 1]]) for (let j = 0; j < n; j++) for (let i = 0; i < 21 - j; i++) { const k = i * 13 + j * 71 + y * 100; if (hash(k, 2) < 0.08) continue; const r = 0.088 + 0.018 * hash(k, 4); cuonNam(g, u0 + 0.22 + (i + j * 0.5) * 0.218, y + j * 0.17, d1 - 0.42 - 0.07 * hash(k, 6), d1 - 0.06, r, mau(k), y > 2 && j === 0); }
}
function quayVai(g) {
  const [u0, d0, u1, d1, h] = Q.vai; g.mat(MAT.weave); keVai(g);
  // giá treo mẫu: vải buông từ thanh gỗ sát tường, trên đầu người bán
  for (let i = 0; i < 9; i++) { const u = u0 + 0.35 + i * 0.52, w = 0.23, L = 1.1 + 0.5 * hash(i, 21), c = mau(i * 5 + 2), z = Z(d1 - 0.07); for (let j = 0; j < 3; j++) { const a = u - w + (j * 2 * w) / 3, b = a + (2 * w) / 3, za = z + (j & 1 ? 0.05 : 0), zb = z + (j & 1 ? 0 : 0.05); g.color(c).shade(j === 1 ? 1.12 : 0.9).quad([a, 3.95 - L, za], [b, 3.95 - L, zb], [b, 3.95, zb], [a, 3.95, za]); } }
  g.mat(MAT.wood).color(0x6a4a30).box(u0, 3.94, Z(d1 - 0.02), u1, 4, Z(d1 - 0.16), 'xXyYz');
  // cuộn đứng hai bên quầy
  g.mat(MAT.weave); for (let i = 0; i < 6; i++) cuonDung(g, u1 + 0.18 + (i % 3) * 0.23, d1 - 0.35 - Math.floor(i / 3) * 0.3, 1.25 + 0.3 * hash(i, 31), 0.085, mau(i * 9 + 4), 0.05 - Math.floor(i / 3) * 0.02);
  // trên mặt quầy: chồng vải gấp, thước, kéo, hộp ghim ở đầu phải; đầu trái để hở cho hai cuộn vải mẫu và chỗ trải vải (engine/tam_vai.js)
  xepGap(g, u1 - 0.4, h, d0 + 0.5, 0.5, 0.42, 6, 3); g.mat(MAT.wood).color(0xb88a4c).push().move(u1 - 0.95, h, Z(d0 + 0.78)).rotY(0.1).box(-0.3, 0, -0.018, 0.3, 0.012, 0.018, 'xXYzZ').pop().mat();
  g.color(0x2c2c30).gloss(0.5).push().move(u1 - 0.95, h + 0.012, Z(d0 + 0.6)).rotY(0.7).box(-0.02, 0, -0.14, 0.0, 0.01, 0.12, 'xXYzZ').rotY(0.22).box(0.0, 0, -0.14, 0.02, 0.01, 0.12, 'xXYzZ').pop().gloss(0); g.color(0x8c2a22).cyl(u1 - 0.76, h, Z(d0 + 0.42), 0.045, 0.045, 0.035, 8);
}
// kiện vải bọc bao, chằng dây, và mấy cuộn dài gác bên trên: chỗ người chở hàng làm việc
function kienHang(g) {
  const [u0, d0, , d1] = Q.kien, B = [[0, 0, 1.35, 0.72, 0.95, 0xb9a988], [1.42, 0.05, 1.4, 0.66, 0.95, 0x8fa0a6], [2.9, 0, 1.45, 0.7, 0.95, 0xc7b898], [0.1, 0.72, 1.3, 0.56, 0.95, 0xa39474], [1.5, 0.7, 1.3, 0.58, 1, 0xb9a988], [2.95, 0.75, 1.35, 0.5, 0.9, 0x9aa79a], [0.75, 1.28, 1.35, 0.1, 0.92, 0xc7b898], [2.2, 1.28, 1.3, 0.1, 0.92, 0x8fa0a6]];
  for (const [x, y, w, hh, s, c] of B) { const a = u0 + x, y0 = 0.14 + y, d = d0 + 0.12 + 0.35 * hash(x * 10 + y, 8), H = y >= 1.2 ? 0.5 : hh; g.mat(MAT.weave).color(c).box(a, y0, Z(d + s), a + w, y0 + H, Z(d), 'xXYZ'); g.mat().color(0x4a3a26); for (const t of [0.28, 0.72]) g.box(a + w * t - 0.012, y0, Z(d + s) - 0.008, a + w * t + 0.012, y0 + H + 0.008, Z(d) + 0.008, 'xXYZ'); g.box(a - 0.008, y0 + H * 0.5 - 0.012, Z(d + s) - 0.008, a + w + 0.008, y0 + H * 0.5 + 0.012, Z(d) + 0.008, 'xXZ'); }
  // năm cuộn dài gác vắt ngang hai kiện trên cùng: ba cuộn sát nhau, hai cuộn nằm khe; mặt trên của kiện ở 0,14 + 1,28 + 0,5 m
  g.mat(MAT.weave); for (let i = 0; i < 5; i++) { const tren = i > 2 ? 1 : 0, r = 0.085, L = 2.45 - tren * 0.2 + 0.1 * (i % 2), c = mau(i * 3 + 90); g.push().move(u0 + 0.95 + 0.06 * (i % 3), 1.92 + r + tren * r * 1.7, Z(d0 + 0.58 + (i % 3) * r * 2.1 + tren * r)).rotZ(-Math.PI / 2); g.color(c).cyl(0, 0, 0, r, r, L, 8, false); for (const [y, k] of [[L, 1], [0, -1]]) { g.push().move(0, y, 0); if (k < 0) g.rotX(Math.PI); g.color(c).shade(0.8).disc(0, 0, 0, r, 8).color(c).shade(1.2).disc(0, 0.002, 0, r * 0.66, 6).color(0x6b5138).disc(0, 0.004, 0, r * 0.3, 4).pop(); } g.pop(); }
}
// gian nón và đồ đan
function gianNon(g) {
  const [u0, d0, u1, d1, h] = Q.non, non = (x, y, z, top, s = 1) => g.color(0xd9c9a0).lathe(x, y, z, top ? [[0.215 * s, 0], [0.11 * s, 0.077 * s], [0, 0.145 * s]] : [[0.215 * s, 0], [0.15 * s, 0.045 * s]], 8); g.mat(MAT.weave);
  for (let i = 0; i < 6; i++) { const u = u0 + 0.4 + i * 0.56, n = 3 + Math.floor(hash(i, 71) * 5); for (let j = 0; j < n; j++) non(u, h * 0.62 + j * 0.035, Z(d0 + 0.36), j === n - 1); }
  for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) { if (hash(i * 7 + j, 73) < 0.15) continue; g.push().move(u0 + 0.45 + i * 0.74, 1.75 + j * 0.72 + 0.1 * hash(i, 74), Z(d1 - 0.05)).rotX(Math.PI / 2); g.color(j ? 0xcbb98c : 0xd9c9a0).lathe(0, 0, 0, [[0.22, 0], [0.11, 0.08], [0, 0.145]], 8).pop(); }
  const ro = (u, y, d, r, hh, c, day = true) => g.color(c).lathe(u, y, Z(d), [[r * 0.72, 0], [r, hh], [r * 0.9, hh], ...(day ? [[r * 0.7, 0.03], [0, 0.03]] : [])], 8); // day: lòng rổ; rổ nằm dưới thì lòng bị rổ trên che
  for (let i = 0; i < 6; i++) { const u = u0 + 3.95 + (i % 3) * 0.95, k = Math.floor(i / 3); ro(u, k ? h : h * 0.62, d0 + 0.36 + k * 0.75, 0.33, 0.24, i & 1 ? 0xa9843f : 0xc2a25e, false); ro(u + 0.03, (k ? h : h * 0.62) + 0.13, d0 + 0.36 + k * 0.75, 0.3, 0.22, 0xb8924c); }
  for (let i = 0; i < 4; i++) { ro(u0 + 0.5 + i * 0.82, h, d0 + 1.15, 0.24 + 0.05 * (i & 1), 0.42, i & 1 ? 0x9b7436 : 0xb8924c); g.color(0x7d5a2a).tube([u0 + 0.28 + i * 0.82, h + 0.42, Z(d0 + 1.15)], [u0 + 0.5 + i * 0.82, h + 0.66, Z(d0 + 1.15)], 0.014, 4).tube([u0 + 0.5 + i * 0.82, h + 0.66, Z(d0 + 1.15)], [u0 + 0.72 + i * 0.82, h + 0.42, Z(d0 + 1.15)], 0.014, 4); }
  for (let i = 0; i < 5; i++) g.color(i & 1 ? 0xb39a5e : 0xc9b078).push().move(u1 - 0.25 - i * 0.16, 0, Z(d0 - 0.16)).cyl(0, 0, 0, 0.075, 0.075, 1.5 + 0.1 * (i % 3), 8).pop(); // chiếu cói cuộn dựng
}
// gian bát đĩa, phích nước, ấm chén
function vienBat(g) { const [u0, d0, , , h] = Q.gom; g.mat().gloss(0.45).color(0x2d4f8a); for (let i = 0; i < 14; i++) { const n = 4 + Math.floor(hash(i, 81) * 8), r = i % 3 ? 0.085 : 0.125; g.cyl(u0 + 0.28 + i * 0.29, h * 0.62 + (n - 1) * 0.022 + 0.026, Z(d0 + 0.18 + 0.32 * (i & 1)), r * 0.97, r * 0.99, 0.008, 7, false); } g.gloss(0); } // viền lam quanh miệng bát
function gianGom(g) {
  const [u0, d0, u1, d1, h] = Q.gom; g.mat().gloss(0.45);
  const MEN = [0xe9ecec, 0xdfe6ea, 0xe8e2d2, 0xcfdbe2]; for (let i = 0; i < 14; i++) { const u = u0 + 0.28 + i * 0.29, n = 4 + Math.floor(hash(i, 81) * 8), d = d0 + 0.18 + 0.32 * (i & 1), r = i % 3 ? 0.085 : 0.125; for (let j = 0; j < n - 1; j += 3) g.color(MEN[(i + j) & 3]).cyl(u, h * 0.62 + j * 0.022, Z(d), r * 0.8, r, 0.06, 7, false); g.color(MEN[i & 3]).lathe(u, h * 0.62 + (n - 1) * 0.022 - 0.02, Z(d), [[r * 0.6, 0], [r, 0.05], [0, 0.02]], 7); }
  const PH = [0xa02c2a, 0x2f6f5a, 0x35568a, 0xb0793a]; for (let i = 0; i < 8; i++) { const u = u0 + 0.35 + i * 0.4, z = Z(d0 + 1.0); g.color(PH[i & 3]).cyl(u, h, z, 0.075, 0.075, 0.3, 6, false).color(0xc8ccd0).lathe(u, h + 0.3, z, [[0.075, 0], [0.042, 0.05], [0, 0.1]], 6).tube([u + 0.075, h + 0.08, z], [u + 0.13, h + 0.17, z], 0.009, 3).tube([u + 0.13, h + 0.17, z], [u + 0.075, h + 0.26, z], 0.009, 3); }
  for (let i = 0; i < 5; i++) { const u = u0 + 4.0 + i * 0.52, z = Z(d0 + 1.05); g.color(i & 1 ? 0x6d3b26 : 0xdfe6ea).lathe(u, h, z, [[0.06, 0], [0.11, 0.05], [0.09, 0.13], [0, 0.18]], 7).tube([u + 0.09, h + 0.06, z], [u + 0.19, h + 0.13, z], 0.016, 5, 0.01); }
  g.mat(MAT.wood).gloss(0).color(0x7a5636); for (const y of [1.55, 2.1]) g.box(u0 + 0.1, y, Z(d1 - 0.02), u1 - 0.1, y + 0.035, Z(d1 - 0.3), 'xXyYZ'); g.mat().gloss(0.45);
  for (let i = 0; i < 22; i++) { const u = u0 + 0.35 + (i % 11) * 0.58, y = i < 11 ? 1.585 : 2.135, z = Z(d1 - 0.16), k = hash(i, 83); if (k < 0.3) g.push().move(u, y + 0.13, z - 0.06).rotX(Math.PI / 2 - 0.2).color(MEN[i & 3]).lathe(0, 0, 0, [[0, 0], [0.13, 0.02]], 8).color(0x2d4f8a).lathe(0, 0.001, 0, [[0.05, 0.01], [0.066, 0.012]], 8).pop(); else if (k < 0.7) g.color(i & 1 ? 0x35568a : 0xe8e2d2).lathe(u, y, z, [[0.05, 0], [0.085, 0.07], [0.03, 0.21], [0.042, 0.25]], 6); else g.color(0xd9dee0).cyl(u, y, z, 0.05, 0.06, 0.11, 6); }
  g.gloss(0);
}
// hai kệ lưng tựa tường mặt tiền, quay vào trong: ghế nhựa và chăn màn một bên, đồ khâu vá một bên
function keTuong(g) {
  const NH = [0xb8322c, 0x2f63a0, 0x2f7a55, 0xc99a2e]; { const [u0, d0, , d1] = Q.keTrai; for (let i = 0; i < 24; i++) { const y = [0.15, 0.77, 1.39][i % 3], u = u0 + 0.42 + Math.floor(i / 3) * 0.79; if (hash(i, 91) < 0.12) continue; if (i % 3 === 0) { g.mat().gloss(0.25); for (let j = 0; j < 4; j++) g.color(NH[(i / 3) & 3]).cyl(u, y + j * 0.055, Z((d0 + d1) / 2 + 0.05), 0.17, 0.12, 0.26, 7, j === 3); g.gloss(0); } else { g.mat(MAT.weave); xepGap(g, u, y, (d0 + d1) / 2 + 0.06, 0.6, 0.5, 4 + Math.floor(hash(i, 92) * 5), i * 11, true); } } }
  { const [u0, , , d1] = Q.kePhai; g.mat(); for (let i = 0; i < 75; i++) { const y = [0.15, 0.77, 1.39][i % 3], u = u0 + 0.18 + Math.floor(i / 3) * 0.25, k = hash(i, 93), hh = 0.14 + 0.3 * hash(i, 94); if (k < 0.08) continue; if (k < 0.4) g.color(mau(i * 3)).cyl(u, y, Z(d1 - 0.2), 0.05, 0.05, 0.16, 6); else g.color(k < 0.7 ? 0xc7b48c : mau(i)).box(u - 0.1, y, Z(d1 - 0.05), u + 0.1, y + hh, Z(d1 - 0.05) + 0.4, 'xXYz').color(0xe6dcc4).box(u - 0.06, y + hh * 0.3, Z(d1 - 0.045), u + 0.06, y + hh * 0.62, Z(d1 - 0.05), 'z'); } }
}
// thứ treo cao: máng đèn tuýp (chưa sáng), chao đèn quầy vải, biển tay của từng gian không có chữ để khỏi giả danh hàng thật
function treo(g) {
  g.mat(); for (const c of DX.cua.map((q) => q[0])) for (const s of [-1, 1]) { const u = c + s * 2.4, z = Z(4.4); g.color(0x9aa3a6).box(u - 0.66, 3.52, z - 0.05, u + 0.66, 3.58, z + 0.05); g.color(0xe8ecec).tube([u - 0.6, 3.49, z], [u + 0.6, 3.49, z], 0.018, 5); g.color(0x3a4245); for (const t of [-0.5, 0.5]) g.tube([u + t, 3.58, z], [u + t, 8.9, z], 0.006, 3); }
  const [u, y, d] = DX.den; g.color(0x1f2a2c).tube([u, y + 0.2, Z(d)], [u, 9.1, Z(d)], 0.008, 3).color(0x2f5a50).gloss(0.4).lathe(u, y - 0.02, Z(d), [[0.24, 0], [0.12, 0.13], [0.04, 0.2], [0, 0.22]], 14).gloss(0).color(0xf3ead2).lathe(u, y - 0.02, Z(d), [[0.232, 0.004], [0.112, 0.125], [0, 0.19]], 14);
}
// bốn cuộn vải dài dựa chân tường ngoài, cạnh cửa giữa: hàng vừa xuống xe, người chở vác vào từng cuộn
function ngoaiCua(g) { g.mat(MAT.weave); for (let i = 0; i < 4; i++) cuonDung(g, -4.55 - i * 0.24, -0.26, 1.7, 0.085, [0x8d3f2c, 0x31504a, 0xb7a27c, 0x2f4a63][i], 0.1); }

// ----- bạt phủ -----
function bat(g, u0, d0, u1, d1, h, chan, c, k) { // tấm bạt trùm: mặt trên võng, bốn mép rủ
  const n = Math.max(3, Math.round((u1 - u0) / 0.7)), y = (i, j) => h + 0.05 + 0.09 * hash(i * 3 + j * 17 + k, 5); g.mat(MAT.tin).color(c); const m = 2, P = (i, j) => [u0 + ((u1 - u0) * i) / n, y(i, j), Z(d0 + ((d1 - d0) * j) / m)];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) g.shade(1).quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1));
  for (let i = 0; i < n; i++) { const a = P(i, 0), b = P(i + 1, 0), e = (q) => 0.06 + 0.07 * hash(q + k, 7); g.quad([a[0], chan + 0.06 * hash(i + k, 8), a[2] + e(i)], [b[0], chan + 0.06 * hash(i + 1 + k, 8), b[2] + e(i + 1)], b, a); }
  for (const [i, s] of [[0, -1], [n, 1]]) for (let j = 0; j < m; j++) { const a = P(i, j), b = P(i, j + 1); g.quad([a[0] + s * 0.05, chan, a[2] + (j ? 0 : 0.06)], a, b, [b[0] + s * 0.05, chan, b[2]]); }
  g.mat().color(0xcfc4a4); const zz = Z((d0 + d1) / 2); for (let i = 1; i < n; i += 2) { const p = P(i, 1), a = P(i, 0); g.tube([p[0], p[1] + 0.02, zz], [a[0], a[1] + 0.02, a[2]], 0.009, 3).tube([a[0], a[1] + 0.02, a[2] + 0.01], [a[0], chan + 0.1, a[2] + 0.12], 0.009, 3); }
}
const vach = (g, u0, u1, d, y0, y1, c, k) => { const n = Math.round((u1 - u0) / 0.45); g.mat(MAT.tin).color(c); for (let i = 0; i < n; i++) { const p = (q) => [u0 + ((u1 - u0) * q) / n, Z(d) + 0.05 * (hash(q + k, 4) - 0.5) + (q & 1 ? 0.035 : 0)], [a, za] = p(i), [b, zb] = p(i + 1); g.shade(i & 1 ? 1.08 : 0.94).color(c).quad([a, y0, za], [b, y0, zb], [b, y1, zb], [a, y1, za]); } };
export function hangPhu(g) {
  g.push().move(DX.tam, 0, 0); const [u0, d0, u1, d1, h] = Q.vai; bat(g, u0 - 0.06, d0 - 0.07, u1 + 0.06, d0 + 0.98, h + 0.34, 0.2, 0x3d5f77, 1); vach(g, u0 - 0.02, u1 + 0.9, d1 - 0.56, 0.05, 2.75, 0x54707e, 2);
  { const q = Q.non; bat(g, q[0] - 0.05, q[1] - 0.05, q[2] + 0.05, q[3], q[4] + 0.72, 0.15, 0x5d6b4c, 3); } { const q = Q.gom; bat(g, q[0] - 0.05, q[1] - 0.05, q[2] + 0.05, q[3] - 0.3, q[4] + 0.38, 0.15, 0x6b5a4a, 4); }
  { const q = Q.keTrai; vach(g, q[0], q[2], q[3] + 0.05, 0.08, 1.95, 0x5d6b4c, 5); } { const q = Q.kePhai; vach(g, q[0], q[2], q[3] + 0.05, 0.08, 1.95, 0x3d5f77, 6); }
  { const q = Q.kien; bat(g, q[0] - 0.04, q[1] + 0.02, q[2] + 0.04, q[3], q[4] + 0.78, 0.7, 0x6b5a4a, 7); } g.pop(); g.mat().color(0xffffff);
}
// trưa: nửa quầy vải phủ một tấm vải mộc, cô bán hàng ngồi nghỉ
export function hangTrua(g) { g.push().move(DX.tam, 0, 0); const [u0, d0, u1, , h] = Q.vai; bat(g, (u0 + u1) / 2 - 0.2, d0 - 0.06, u1 + 0.05, d0 + 0.98, h + 0.33, 0.45, 0xb9a988, 11); g.pop(); g.mat().color(0xffffff); }
// phần phát sáng: hai dãy đèn tuýp và bóng đèn trong chao. dem: chỉ còn một bóng giữa sảnh
export function hangDen(g, dem) {
  g.push().move(DX.tam, 0, 0).mat(); if (dem) g.color(0xffd9a0).glow(0.9).ball(0, 3.3, Z(4.4), 0.055, 8, 5).glow(0).color(0x26292a).tube([0, 3.36, Z(4.4)], [0, 9.4, Z(4.4)], 0.007, 3);
  else { for (const c of DX.cua.map((q) => q[0])) for (const s of [-1, 1]) { const u = c + s * 2.4; g.color(0xe6f2ff).glow(0.8).tube([u - 0.6, 3.49, Z(4.4)], [u + 0.6, 3.49, Z(4.4)], 0.022, 5); } const [u, y, d] = DX.den; g.color(0xffdca6).glow(1).ball(u, y + 0.03, Z(d), 0.05, 8, 5); } g.glow(0).pop(); g.color(0xffffff);
}
