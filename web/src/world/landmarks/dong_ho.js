// Mặt đồng hồ bốn phía của tháp Bưu điện: vạch và số nằm trong lưới công trình, kim nằm trong lưới riêng (index.js cập nhật theo giờ trong game).
import { chu4, viet } from './mat_dung.js';

// Phút trong ngày 0..1439 ứng với giờ thực h của game, cùng cách làm tròn xuống với đồng hồ trên màn hình.
export const phut = (h) => ((Math.floor(h * 60 + 1e-6) % 1440) + 1440) % 1440;
export const goc = (p) => ({ gio: ((p % 720) / 720) * Math.PI * 2, phut: ((p % 60) / 60) * Math.PI * 2 }); // góc tính từ số 12, thuận chiều kim
const thanh = (g, a, r0, r1, w0, w1, z) => { const s = Math.sin(a), c = Math.cos(a), P = (r, w) => [s * r + c * w, c * r - s * w, z]; g.quad(P(r0, -w0), P(r0, w0), P(r1, w1), P(r1, -w1)); };
// Bốn mặt quanh trục đứng (cx, cz), tâm mặt cao y, mặt cách trục d.
export const bonMat = (g, { x, y, z, d }, ve) => { for (let k = 0; k < 4; k++) { g.push().move(x, y, z).rotY((k * Math.PI) / 2).move(0, 0, d); ve(k); g.pop(); } };
// Mặt số vuông cạnh 2R: nền đen, vạch trắng, bốn số 12 3 6 9.
export function matSo(g, R) {
  g.mat().color(0x14171a).gloss(0.25); chu4(g, -R, -R, R, R, 0); g.gloss(0).color(0xf4f2ea).glow(0.16);
  for (let i = 0; i < 12; i++) if (i % 3) { const a = (i / 12) * Math.PI * 2; thanh(g, a, R * 0.72, R * 0.94, R * 0.035, R * 0.035, 0.03); }
  const h = R * 0.26; for (const [s, a] of [['12', 0], ['3', 1], ['6', 2], ['9', 3]]) { const q = (a * Math.PI) / 2; viet(g, s, Math.sin(q) * R * 0.78, Math.cos(q) * R * 0.78 - h / 2, 0.03, h, h * 0.24); } g.glow(0);
}
export function kimDong(g, R, p) { const a = goc(p); g.mat().color(0xffffff).glow(0.2).gloss(0); thanh(g, a.gio, -R * 0.12, R * 0.5, R * 0.05, R * 0.035, 0.09); thanh(g, a.phut, -R * 0.16, R * 0.82, R * 0.035, R * 0.022, 0.12); g.glow(0); }
