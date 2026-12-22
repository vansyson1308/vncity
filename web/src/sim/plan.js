// Một ngày của một người: mấy lần ra khỏi nhà, mỗi lần đi đâu, để làm gì. Hàm thuần của (người, ngày), nên không phải mô phỏng cả thành phố mới biết ai đang ở đâu.
// Mỗi lần ra ngoài: { h0, h1, act, to } · to: 'cua' một cửa nhà khác trong khu, tên loại quán (an, trada, caphe, bia), 'ho' chỗ thoáng, 'xa' đi khỏi khu, 'vong' đi loanh quanh
import { hash } from '../core/util.js';

const Q = {
  hocsinh: (r, we) => (we ? [[8.4, 10.6, 'choi', 'ho', 0.75], [15.6, 17.8, 'choi', 'vong', 0.7], [19.2, 20.4, 'dao', 'vong', 0.4]] : [[6.5, 7.5, 'hoc', 'xa', 1], [11.3, 12.1, 'tanhoc', 've', 0.35], [16.5, 17.6, 'tanhoc', 've', 1], [17.7, 18.8, 'choi', 'vong', 0.45], [19.2, 20.2, 'dao', 'vong', 0.25]]),
  sinhvien: () => [[7, 8.6, 'hoc', 'xa', 0.7], [11.2, 12.6, 'an', 'an', 0.7], [14, 16, 'tra', 'caphe', 0.45], [17.2, 18.6, 've', 've', 0.6], [19, 22.4, 'choi', 'trada', 0.7]],
  vanphong: (r, we) => (we ? [[7.6, 9.6, 'an', 'an', 0.6], [9.6, 11.4, 'cho', 'xa', 0.35], [16, 18.2, 'dao', 'ho', 0.5], [19, 22, 'dao', 'vong', 0.6]] : [[6.6, 7.6, 'an', 'an', 0.45], [7.5, 8.6, 'lam', 'xa', 1], [11.5, 13, 'an', 'an', 0.75], [17, 18.6, 've', 've', 1], [19.4, 21.4, 'dao', 'vong', 0.4], [17.6, 19.6, 'tra', 'bia', 0.22]]),
  buonban: () => [[5.6, 6.8, 'cho', 'xa', 0.5], [9.6, 10.6, 'viec', 'cua', 0.45], [13, 14.2, 'tra', 'trada', 0.4], [15.6, 16.8, 'viec', 'cua', 0.45], [19.8, 21.2, 'dao', 'vong', 0.4]],
  tho: () => [[6.3, 7.4, 'an', 'an', 0.6], [7.2, 8.2, 'lam', 'xa', 0.8], [11.2, 12.8, 'an', 'an', 0.8], [12.6, 14, 'tra', 'trada', 0.5], [16.8, 18.2, 've', 've', 0.9], [18, 20, 'tra', 'bia', 0.4]],
  noitro: () => [[5.9, 7.4, 'cho', 'xa', 0.9], [9.6, 10.8, 'cho', 'cua', 0.6], [16.2, 17.4, 'don', 'xa', 0.6], [19.2, 20.6, 'dao', 'vong', 0.55]],
  huutri: () => [[4.9, 6.9, 'theduc', 'ho', 0.8], [6.8, 8, 'an', 'an', 0.5], [8.6, 10.4, 'tra', 'trada', 0.6], [15, 17, 'tra', 'trada', 0.5], [16.8, 18, 'dao', 'vong', 0.5], [19, 20.2, 'dao', 'vong', 0.4]],
  hangrong: () => [[5.2, 11.4, 'ban', 'vong', 0.95], [13.6, 18.6, 'ban', 'vong', 0.9]],
  baove: () => [[5.6, 6.8, 'lam', 'xa', 0.9], [11.4, 12.4, 'an', 'an', 0.6], [17.6, 18.8, 've', 've', 0.9]],
  quetrac: () => [[0.05, 3.6, 'quet', 'vong', 0.9], [4.2, 5.4, 've', 've', 0.9], [17.2, 18.4, 'an', 'an', 0.5], [21.6, 23.9, 'quet', 'vong', 0.95]],
  bocvac: () => [[0.3, 1.8, 'lam', 'xa', 0.9], [4.6, 6.2, 've', 've', 0.9], [15.4, 17.4, 'tra', 'trada', 0.6], [22.2, 23.6, 'an', 'an', 0.5]],
  khach: () => [[7.6, 11.8, 'thamquan', 'ho', 1], [11.6, 13.6, 'an', 'an', 0.8], [14, 18.4, 'thamquan', 'vong', 1], [18.6, 23, 'choi', 'bia', 0.9]],
};
// chuyến ra ngoài trong ngày day của người b, đã nhích giờ cho mỗi ngày mỗi khác một chút; mưa rét bớt người do phía gọi quyết định
export function plan(b, day, dow) {
  const out = [], we = dow >= 5, r = (k) => hash(b.s ^ Math.imul(day + 7, 2654435761), k); let i = 0;
  for (const [h0, h1, act, to, p] of Q[b.job](r, we)) { i++; if (r(i) > p) continue; const late = (hash(b.s, 60 + i) - 0.5) * 0.7 + (r(i + 20) - 0.5) * 0.3, len = (h1 - h0) * (0.7 + 0.5 * r(i + 40)); out.push({ i, h0: h0 + late, h1: h0 + late + len, act, to }); }
  return out;
}
// người của một chỗ ngồi hôm nay có tới không, từ mấy giờ tới mấy giờ. Chủ quán nghỉ khoảng một ngày trong nửa tháng, khách ruột vắng độ một phần ba số ngày.
export function shift(b, day, role, h0, h1) { const r = (k) => hash(b.s ^ Math.imul(day + 3, 40503), k), chu = role === 1 || role === 3; if (r(1) > (chu ? 0.93 : 0.7)) return null; const j = chu ? 0.35 : 1.1; return [h0 + (r(2) - 0.4) * j, h1 + (r(3) - 0.6) * j]; }
