// Nhà hát Múa rối nước Thăng Long, nhìn ra quảng trường Đông Kinh Nghĩa Thục. +z ra quảng trường. Mặt bằng: mat_bang.js MUA_ROI.
// Quan sát (ba ảnh Commons, chụp từ quảng trường): thân cong màu kem, cửa sổ ô vuông, dải kính và dải phù điêu phía trên tầng trệt,
// tháp bảng hiệu vuông có ban công và lầu kính mái đỏ, cột đỏ sẫm dưới chân tháp, hàng chữ uốn cong trên mái.
// Suy ra theo người đứng cạnh: tháp cao chừng 20 m, thân chừng 14 m. Ảnh trên tháp, quảng cáo và tranh phù điêu không chép: để tấm màu trơn.
import { MAT } from '../../core/geo.js';
import { MUA_ROI as M } from './mat_bang.js';
import { roof, weather } from './bo_phan.js';
import { canh, chu4, go, kinh, matSau, tuongO, viet } from './mat_dung.js';

const KEM = 0xe2d0a8, KEM_D = 0xc9b78f, DO = 0x5e1f1a, H1 = 4.2, H = 13.6;

function thanCong(g) {
  const P = M.truoc; const n0 = g.count;
  for (let k = 0; k < P.length - 1; k++) canh(g, P[k], P[k + 1], (L) => {
    g.mat(MAT.stone).color(0x4a3a30); chu4(g, 0, 0, L, 0.5, 0); kinh(g, 0.12, 0.5, L - 0.12, 3.5, -0.25, { khung: 0x2d2622, mau: 0x1c2326, chia: [2, 1], vien: 0.09, sang: 1, quay: true, seed: k }); // quán dưới nhà: kính sẫm, đèn vàng
    g.mat(MAT.plaster).color(DO); g.box(0, 0.5, -0.3, 0.14, H1, 0.02, 'xXZ'); g.color(KEM_D); chu4(g, 0, 3.5, L, H1, 0);
    // dải phù điêu: mặt trơn chia mảng, không vẽ hình
    for (let i = 0; i < 4; i++) { g.mat(MAT.stone).color([0x7c8a6c, 0xa07a55, 0x6f8894, 0x9a6a52][(i + k) % 4]); g.box((i * L) / 4, H1, 0, ((i + 1) * L) / 4, H1 + 1.15, 0.1 + 0.06 * (i & 1), 'xXyYZ'); }
    g.mat(MAT.plaster).color(KEM); kinh(g, 0.05, H1 + 1.2, L - 0.05, H1 + 2.7, -0.1, { khung: 0x8f9a98, chia: [2, 1], sang: 0.5, seed: 9 + k }); g.mat(MAT.plaster).color(KEM); chu4(g, 0, H1 + 2.72, L, H1 + 4.2, 0);
    tuongO(g, 0, L, H1 + 4.2, H, k === 0 ? [] : [[L / 2, L - 0.5]], H1 + 4.2, H1 + 7.3, 0.35, (c, w) => kinh(g, c - w / 2, H1 + 4.2, c + w / 2, H1 + 7.3, -0.35, { khung: KEM_D, chia: [3, 4], vien: 0.13, sang: 0.35, seed: 30 + k })); if (k === 0) chu4(g, 0, H1 + 4.2, L, H1 + 7.3, 0);
  });
  g.mat(MAT.concrete).color(KEM_D); go(g, P, [[0, H1 + 1.15], [0.2, H1 + 1.17], [0.2, H1 + 1.27], [0, H1 + 1.29]]); go(g, P, [[0, H - 0.25], [0.12, H - 0.2], [0.12, H], [-0.5, H + 0.01]]); weather(g, n0, 0, H, 17, 0.2, 0.4);
}

function thap(g) {
  const { x, z, w } = M.thap, a = w / 2, y0 = 4.4, y1 = 15.4; g.push().move(x, 0, z); const n0 = g.count;
  g.mat(MAT.plaster).color(KEM); for (const s of [-1, 1]) g.box(s * (a - 0.2) - 0.2, y0, a - 0.4, s * (a - 0.2) + 0.2, y1, a, 'xXzZ'); // hai trụ đứng trước
  // hông tháp: tấm bông gió ô vuông có chiều sâu
  for (const s of [-1, 1]) { const X = s * a; g.color(0x5b5344); g.quad([X - s * 0.18, y0, -a], [X - s * 0.18, y0, a - 0.4], [X - s * 0.18, y1, a - 0.4], [X - s * 0.18, y1, -a]); g.color(KEM); for (let i = 0; i <= 4; i++) { const q = -a + (i * (w - 0.5)) / 4; g.box(X - 0.12, y0, q - 0.07, X + 0.06 * s + 0.06, y1, q + 0.07, s > 0 ? 'XzZ' : 'xzZ'); } for (let j = 0; j <= 16; j++) { const y = y0 + (j * (y1 - y0)) / 16; g.box(X - 0.12, y - 0.07, -a, X + 0.12, y + 0.07, a - 0.4, s > 0 ? 'XyY' : 'xyY'); } }
  g.color(KEM); chu4(g, -a, H1, a, y0, a); g.quad([a, y0, -a], [-a, y0, -a], [-a, y1, -a], [a, y1, -a]); weather(g, n0, y0, y1, 5, 0, 0.3);
  // mặt trước: lam gỗ sơn xanh, cột tấm bảng trơn ở giữa
  g.mat().color(0x14553a).gloss(0.15); chu4(g, -a + 0.4, y0, a - 0.4, y1, a - 0.35); g.color(0x1f8a58); for (let j = 0; j < 22; j++) { const y = y0 + 0.25 + (j * (y1 - y0 - 0.3)) / 22; g.quad([-a + 0.4, y, a - 0.16], [a - 0.4, y, a - 0.16], [a - 0.4, y + 0.26, a - 0.33], [-a + 0.4, y + 0.26, a - 0.33]); }
  for (let j = 0; j < 7; j++) { const y = 6.6 + j * 1.24; g.color(0x6fa6c4).glow(0.12); g.box(-0.48, y, a - 0.3, 0.48, y + 1.02, a - 0.06, 'xXyYZ'); } g.glow(0).gloss(0);
  // mái cửa vào dưới chân tháp, cột đỏ
  g.mat(MAT.plaster).color(0x24508c); g.box(-a - 0.35, H1 - 0.55, a - 0.2, a + 0.35, H1 + 0.45, a + 0.45, 'xXyYZ'); g.quad([-a - 0.35, H1 + 0.45, a + 0.45], [a + 0.35, H1 + 0.45, a + 0.45], [0.02, H1 + 1.15, a + 0.45], [-0.02, H1 + 1.15, a + 0.45]); g.quad([-a - 0.35, H1 + 0.45, a + 0.45], [0, H1 + 1.15, a + 0.45], [0, H1 + 1.15, a], [-a - 0.35, H1 + 0.45, a]); g.quad([0, H1 + 1.15, a + 0.45], [a + 0.35, H1 + 0.45, a + 0.45], [a + 0.35, H1 + 0.45, a], [0, H1 + 1.15, a]);
  // ban công và lầu kính
  g.mat(MAT.concrete).color(KEM); g.box(-a - 0.75, y1, -a - 0.75, a + 0.75, y1 + 0.35, a + 0.75); for (let k = 0; k < 4; k++) { g.push().rotY((k * Math.PI) / 2); const b = a + 0.75; g.mat(MAT.concrete).color(KEM); g.box(-b, y1 + 0.35, b - 0.14, b, y1 + 0.75, b, 'zZ'); g.box(-b, y1 + 1.0, b - 0.16, b, y1 + 1.2, b + 0.02, 'yYzZ'); for (let i = 0; i < 5; i++) g.box(-b + 0.1 + i * ((2 * b - 0.4) / 4), y1 + 0.75, b - 0.12, -b + 0.3 + i * ((2 * b - 0.4) / 4), y1 + 1.0, b - 0.02, 'xXzZ');
    g.box(-a + 0.02, y1 + 0.35, a - 0.3, -a + 0.3, y1 + 3.6, a - 0.02, 'xXzZ'); kinh(g, -a + 0.3, y1 + 0.35, a - 0.3, y1 + 3.6, a - 0.2, { khung: 0x3b4144, chia: [3, 2], sang: 1, seed: k }); g.pop(); }
  g.mat(MAT.concrete).color(KEM_D); g.box(-a - 1.0, y1 + 3.6, -a - 1.0, a + 1.0, y1 + 3.85, a + 1.0); g.push().move(0, y1 + 3.85, 0); roof(g, a + 0.94, a + 0.94, 0.25, 0.25, 0, 1.75, 0.02, { }); g.pop(); g.pop();
}

export function build(g) {
  g.gloss(0).glow(0).sway(0); thanCong(g); matSau(g, M.sau, 5.4, H, 2, 3.9, KEM, 4.2); g.mat(MAT.concrete).color(0x8e8a80); g.prism([...M.truoc, ...M.sau.slice(1)], H - 0.4, H - 0.35, true, false, false);
  // tường phẳng phía sau tháp và sảnh lùi
  const [a, b, zs] = M.sanh, z = 5.75; g.push().move(-8.66, 0, z); g.mat(MAT.plaster).color(KEM); chu4(g, 0, H1, 5.56, H, 0); for (const y of [6.4, 9.8]) kinh(g, 4.55, y, 5.35, y + 2.3, 0.04, { khung: 0x55504a, chia: [1, 3], sang: 0.3, seed: y | 0 }); chu4(g, 0, 0, a + 8.66, H1, 0); chu4(g, b + 8.66, 0, 5.56, H1, 0); g.pop();
  g.mat(MAT.plaster).color(0x8a5b45); g.quad([a, 0, z], [a, 0, zs], [a, H1, zs], [a, H1, z]); g.quad([b, 0, zs], [b, 0, z], [b, H1, z], [b, H1, zs]);
  g.push().move(a, 0, zs); g.mat(MAT.plaster).color(0x9c6a4c); tuongO(g, 0, b - a, 0, H1, [[1.35, 2.1], [3.75, 1.7]], 0.02, 2.9, 0.2, (c, w, i) => { kinh(g, c - w / 2, 0.02, c + w / 2, 2.9, -0.2, { khung: 0x3a1a14, mau: 0x20262a, chia: [i ? 1 : 2, i ? 2 : 1], vien: 0.1, sang: 1, seed: i }); }); g.pop();
  g.mat(MAT.pave).color(0x8d7f70); g.quad([a, 0.03, z + 2.3], [b, 0.03, z + 2.3], [b, 0.03, zs], [a, 0.03, zs]); g.mat(MAT.plaster).color(0xd8cdb4); g.quad([a, H1 - 0.02, zs], [b, H1 - 0.02, zs], [b, H1 - 0.02, z], [a, H1 - 0.02, z]); g.mat().color(0xffe6b8).glow(1); g.quad([a + 1.2, H1 - 0.05, 3.6], [b - 1.2, H1 - 0.05, 3.6], [b - 1.2, H1 - 0.05, 4.2], [a + 1.2, H1 - 0.05, 4.2]); g.glow(0);
  for (const [x, zc, r] of M.cot) { g.mat(MAT.plaster).color(DO); g.cyl(x, 0, zc, r, r, H1 - 0.5, 10, false); g.mat(MAT.stone).color(0x6e6259); g.cyl(x, 0, zc, r + 0.08, r + 0.05, 0.25, 10); }
  thap(g);
  // hàng chữ uốn vòm trên mái, có khung thép đỡ
  g.push().move(3.9, 0, 9.2).rotY(-0.03); const uon = (x) => -0.016 * x * x, day = (x) => H + 2.0 + uon(x);
  g.mat(MAT.rust).color(0x5d6164); for (let i = -4; i <= 4; i++) { const x = i * 1.72; g.box(x - 0.035, H - 0.4, -0.12, x + 0.035, day(x) + 0.7, -0.06, 'xXZ'); } for (let i = -4; i < 4; i++) { const p = i * 1.72, q = p + 1.72; for (const o of [-0.62, 0.35]) g.tube([p, day(p) + o, -0.1], [q, day(q) + o, -0.1], 0.03, 3); }
  g.mat().color(0xc2202c).glow(0.35); viet(g, 'NHÀ HÁT MÚA RỐI NƯỚC THĂNG LONG', 0, H + 2.0, 0, 0.56, 0.12, uon); g.color(0x1f63ad).glow(0.3); viet(g, 'THANG LONG WATER PUPPET THEATRE', 0, H + 1.22, 0, 0.42, 0.09, uon); g.glow(0); g.pop();
  g.color(0xffffff).gloss(0).glow(0).mat();
}
