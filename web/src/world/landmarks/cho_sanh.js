// Lòng sảnh trước chợ Đồng Xuân (vòng 10): phần người chơi đi vào được, giữa ba cửa vòm và tường nhà chợ phía sau.
// Hệ toạ độ: gốc giữa mặt tiền, x = u, z = zf − d (d sâu vào trong). Kích thước khối lấy ở mat_bang.js, cùng nguồn với va chạm.
// Mặt tiền, mái và chữ do cho_dong_xuan.js dựng; tệp này thêm mặt trong của tường, nền, trần và đồ cố định. Hàng bày theo giờ: cho_hang.js.
// Cách bày quầy là lựa chọn thiết kế cho trò chơi, không phải số đo hiện trạng.
import { MAT } from '../../core/geo.js';
import { DONG_XUAN as DX } from './mat_bang.js';

const VOI = 0xe2d6b2, CHAN = 0x7d8f86, TRIM = 0xf4eedc, GACH = 0xb9b0a0, GO = 0x8a5f38, SAT = 0x4d5a5e;
const Z = (d) => DX.zf - d;

export function sanh(g, BAYS) {
  tuongTrong(g, BAYS); nen(g); tran(g, BAYS); quayCoDinh(g); cuaTrong(g);
  g.mat().color(0xffffff).gloss(0).glow(0);
}

// Mặt trong của tường mặt tiền (dày 1,2 m): nhìn từ trong ra, khoét đúng ba vòm. Chân tường sơn xanh xám cao 1,3 m.
function tuongTrong(g, BAYS) {
  const z = Z(DX.day), y1 = 8.4, n = 8, H = DX.hong; let x = -H; g.mat(MAT.plaster);
  const mang = (xa, xb, ya, yb, c, k = 1) => { g.color(c).shade(k); g.quad([xb, ya, z], [xa, ya, z], [xa, yb, z], [xb, yb, z]); };
  for (const B of BAYS) { const r = B.aw / 2, a = B.cx - r, b = B.cx + r, top = B.ah + r + 0.25;
    mang(x, a, 0, 1.3, CHAN); mang(x, a, 1.3, y1, VOI); mang(a, b, top, y1, VOI, 0.97); g.color(VOI).shade(0.97);
    for (let k = 0; k < n; k++) { const t0 = (Math.PI * k) / n, t1 = (Math.PI * (k + 1)) / n, p = (t) => [B.cx + r * Math.cos(t), B.ah + r * Math.sin(t)], [ax, ay] = p(t0), [bx, by] = p(t1); g.quad([ax, ay, z], [bx, by, z], [bx, top, z], [ax, top, z]); }
    // viền vòm phía trong
    g.color(TRIM); for (const s of [-1, 1]) g.box(B.cx + s * (r + 0.11) - 0.11, 0, z - 0.05, B.cx + s * (r + 0.11) + 0.11, B.ah, z, 'xXz');
    for (let k = 0; k < n; k++) { const t0 = (Math.PI * k) / n, t1 = (Math.PI * (k + 1)) / n, p = (t, R) => [B.cx + R * Math.cos(t), B.ah + R * Math.sin(t), z - 0.05]; g.quad(p(t0, r + 0.22), p(t0, r), p(t1, r), p(t1, r + 0.22)); }
    x = b; }
  mang(x, H, 0, 1.3, CHAN); mang(x, H, 1.3, y1, VOI); g.color(VOI).shade(1.05).quad([-H, y1, Z(0)], [H, y1, Z(0)], [H, y1, z], [-H, y1, z]);
  // tường lưng và hai vách hồi: tường đã có sẵn, chỉ thêm chân tường sơn
  g.color(CHAN); const zs = Z(DX.sau) + 0.03; g.quad([-H, 0, zs], [H, 0, zs], [H, 1.3, zs], [-H, 1.3, zs]);
  for (const s of [-1, 1]) { const u = s * (H - 0.03), p = [[u, 0, Z(DX.day)], [u, 0, Z(DX.sau)], [u, 1.3, Z(DX.sau)], [u, 1.3, Z(DX.day)]]; g.quad(...(s > 0 ? p.reverse() : p)); }
  g.mat();
}

// Nền gạch xi măng mài, ngưỡng đá ở ba cửa đã mòn bóng vì chân người.
function nen(g) {
  const H = DX.hong, y = 0.02; g.mat(MAT.concrete).gloss(0.12);
  for (let i = 0; i < 16; i++) for (let j = 0; j < 3; j++) { const a = -H + (i * H) / 8, b = a + H / 8, d0 = DX.day + (j * (DX.sau - DX.day)) / 3, d1 = d0 + (DX.sau - DX.day) / 3; g.color(GACH).shade(0.9 + 0.07 * ((i * 7 + j * 5) % 3)); g.quad([a, y, Z(d1)], [a, y, Z(d0)], [b, y, Z(d0)], [b, y, Z(d1)]); }
  g.mat(MAT.stone).gloss(0.4);
  for (const [cx, w] of DX.cua) { const a = cx - w / 2, b = cx + w / 2; g.color(0xa79f8e).quad([a, y, Z(DX.day)], [a, y, Z(0)], [b, y, Z(0)], [b, y, Z(DX.day)]); g.color(0xc9c2b0).quad([a, y + 0.006, Z(0.42)], [a, y + 0.006, Z(-0.06)], [b, y + 0.006, Z(-0.06)], [b, y + 0.006, Z(0.42)]); }
  g.gloss(0).mat();
}

// Trần là lưng mái tôn có sẵn; thêm tường thu hồi khép phía sau, vì kèo thép, đèn tuýp treo và cột.
function tran(g, BAYS) {
  const zs = Z(DX.sau) + 0.04; g.mat(MAT.plaster).color(VOI).shade(0.86);
  for (const B of BAYS) g.tri3([B.cx - B.w / 2, B.ye, zs], [B.cx + B.w / 2, B.ye, zs], [B.cx, B.ya, zs]);
  g.mat().color(SAT);
  for (const B of BAYS) { const a = B.cx - B.w / 2 + 0.1, b = B.cx + B.w / 2 - 0.1, y = B.ye - 0.2; for (const d of [2.2, 5.6]) { const z = Z(d); g.box(a, y, z - 0.06, b, y + 0.16, z + 0.06, 'xXyYzZ'); g.tube([a, y + 0.1, z], [B.cx, B.ya - 0.35, z], 0.06, 4).tube([b, y + 0.1, z], [B.cx, B.ya - 0.35, z], 0.06, 4).tube([B.cx, y, z], [B.cx, B.ya - 0.3, z], 0.045, 4); } }
  for (const [u0, d0, u1, d1] of DX.cot) { g.mat(MAT.plaster).color(TRIM).shade(0.92).box(u0, 1.3, Z(d1), u1, 10.4, Z(d0), 'xXzZ'); g.color(CHAN).box(u0 - 0.03, 0, Z(d1) - 0.03, u1 + 0.03, 1.3, Z(d0) + 0.03, 'xXzZY'); }
  g.mat();
}

const hop = (g, [u0, d0, u1, d1], y0, y1, f = 'xXYzZ') => g.box(u0, y0, Z(d1), u1, y1, Z(d0), f);
// Quầy, kệ, bục: thứ ở nguyên đêm ngày. Hàng trên đó thuộc cho_hang.js.
function quayCoDinh(g) {
  const Q = DX.quay; g.mat(MAT.wood);
  { const [u0, d0, u1, d1, h] = Q.vai; // quầy vải: mặt gỗ dài, tấm ván lật ở đầu trái, giá đứng sát tường lưng
    g.color(GO); hop(g, [u0, d0 + 0.06, u1, d0 + 0.12], 0, h - 0.05, 'Z'); hop(g, [u0, d0, u0 + 0.06, d0 + 0.95], 0, h - 0.05, 'xXzZ'); hop(g, [u1 - 0.06, d0, u1, d1], 0, h - 0.05, 'xXZ');
    g.color(0xa9794a).gloss(0.12); hop(g, [u0 - 0.04, d0 - 0.05, u1 + 0.04, d0 + 0.95], h - 0.05, h, 'xXYyzZ'); g.gloss(0).color(GO).shade(0.85); hop(g, [u0, d0 + 0.95, u0 + 0.05, d1 - 0.45], 0.55, h - 0.03, 'xXYyzZ');
    g.color(GO).shade(0.8); for (const y of [0.12, 1.25, 2.2]) hop(g, [u0, d1 - 0.45, u1, d1], y, y + 0.05, 'xXYyZ'); for (const u of [u0, (u0 + u1) / 2, u1 - 0.06]) hop(g, [u, d1 - 0.45, u + 0.06, d1], 0, 2.35, 'xXZ'); }
  { const [u0, d0, u1, d1] = Q.kien; g.color(0x7a5a3a); hop(g, [u0, d0, u1, d1], 0, 0.14); } // bục kê kiện hàng
  for (const q of [Q.non, Q.gom]) { const [u0, d0, u1, d1, h] = q; g.color(GO).shade(0.9); hop(g, [u0, d0, u1, d0 + 0.7], 0, h * 0.62); hop(g, [u0, d0 + 0.7, u1, d1], 0, h); }
  for (const q of [Q.keTrai, Q.kePhai]) { const [u0, d0, u1, d1, h] = q; g.color(GO).shade(0.75); for (const y of [0.1, 0.72, 1.34, 1.94]) hop(g, [u0, d0, u1, d1], y, y + 0.045, 'xXYyz'); for (let i = 0; i <= 4; i++) { const u = u0 + ((u1 - u0 - 0.05) * i) / 4; hop(g, [u, d0, u + 0.05, d1], 0, h, 'xXz'); } }
  g.mat();
}

// Cửa vào khu trong: cửa cuốn đang hạ, có biển. Đây là ranh giới nhìn thấy được của phần đi vào được.
function cuaTrong(g) {
  const z = Z(DX.sau) + 0.06, a = -1.9, b = 1.2; g.mat(MAT.concrete).color(TRIM).shade(0.8); g.box(a - 0.18, 0, z - 0.04, b + 0.18, 3.35, z, 'xXZY');
  g.mat(MAT.tin).color(0x8b979b); g.quad([a, 0, z + 0.03], [b, 0, z + 0.03], [b, 3.1, z + 0.03], [a, 3.1, z + 0.03]); g.mat().color(0x5f6b70); for (let i = 1; i < 16; i++) g.quad([a, i * 0.19, z + 0.045], [b, i * 0.19, z + 0.045], [b, i * 0.19 + 0.03, z + 0.045], [a, i * 0.19 + 0.03, z + 0.045]);
}
