// Kho hàng tính được chứ không phải mô phỏng: hỏi lúc nào cũng ra còn bao nhiêu, quán ở đầu kia thành phố thì không tốn gì.
//   còn(t) = đầy lúc hàng về, trừ đi khách đã mua từ lúc ấy tới t (nhịp theo giờ × trời đất × ngày trong tuần × nết riêng của quán hôm ấy).
// Phần của người chơi là một cái neo { t, s }: "lúc t còn đúng s". Hàng về lần sau thì neo hết nghĩa. Vì luôn lấy số lớn hơn 0 nên kho không bao giờ âm.
import { hash, clamp } from '../core/util.js';
import { STOCK, PROF, WX } from './shop-goods.js';

// Sổ trời: mỗi giờ của hôm nay và hôm qua nóng mức nào, mưa mức nào, ghi một lần lúc giờ ấy bắt đầu rồi không sửa, nên kho chỉ vơi đi chứ không tự đầy lên khi trời đổi.
export class Troi {
  constructor() { this.day = null; this.nay = null; this.qua = null; this.dow = 0; this.now = 4; }
  static ma(clock) { return (clock.heat > 0.7 ? 2 : clock.heat > 0.2 ? 1 : 0) * 3 + (clock.rain > 0.3 ? 2 : clock.rain > 0.05 ? 1 : 0); }
  tick(clock) {
    const d = clock.day, h = Math.min(23, Math.floor(clock.h)); this.now = Troi.ma(clock); this.dow = clock.dow;
    if (this.day !== d) { this.qua = this.day === d - 1 ? this.nay : null; this.nay = new Array(24).fill(-1); this.day = d; } if (this.nay[h] >= 0) return false;
    for (let i = 0; i <= h; i++) if (this.nay[i] < 0) this.nay[i] = this.now; return true;
  }
  at(d, h) { const a = d === this.day ? this.nay : d === this.day - 1 ? this.qua : null, v = a ? a[h] : -1; return v >= 0 ? v : this.now; }
  cuoi(d) { return ((this.dow + d - (this.day || 0)) % 7 + 7) % 7 >= 5; }
  save() { const p = (a) => (a ? a.map((v) => (v < 0 ? '-' : v)).join('') : ''); return [this.day, p(this.nay), p(this.qua)]; }
  load(v) { const u = (s) => (typeof s === 'string' && s.length === 24 ? [...s].map((c) => (c === '-' ? -1 : clamp(+c || 0, 0, 8))) : null); if (!Array.isArray(v) || typeof v[0] !== 'number') return; const a = u(v[1]); if (!a) return; this.day = v[0]; this.nay = a; this.qua = u(v[2]); }
}
const nha = (seed, day, k) => hash(seed ^ Math.imul(day + 11, 7901), k); // nết riêng của quán trong một ngày
// những giờ hàng về của một ngăn trong ngày day, mỗi hôm sớm muộn một chút (phút tuyệt đối). Chuyến đầu ngày là lúc dọn hàng, luôn trước giờ mở cửa.
const veAt = (P, seed, day, i) => day * 1440 + (P.ve[i] + (i ? (nha(seed, day, 320 + i) - 0.4) * 0.8 : 0)) * 60;
// khách mua trong khoảng [a, b] phút
export function cau(P, seed, a, b, troi) {
  let n = 0; for (let t = a; t < b - 1e-6;) { const day = Math.floor(t / 1440), h = clamp(Math.floor((t - day * 1440) / 60 + 1e-9), 0, 23), e = Math.min(b, day * 1440 + (h + 1) * 60), m = troi.at(day, h), W = WX[P.tiet]; n += ((e - t) / 60) * PROF[P.nhip][h] * W[0][(m / 3) | 0] * W[1][m % 3] * (troi.cuoi(day) ? 1.22 : 1) * (0.84 + 0.36 * nha(seed, day, 310)); t = e; }
  return n * P.ngay;
}
// { t: lúc hàng về gần nhất, sau: lúc hàng về kế tiếp }
export function chuyen(P, seed, t) { const day = Math.floor(t / 1440); let last = -1e9, next = 1e9; for (let d = day - 1; d <= day + 1; d++) for (let i = 0; i < P.ve.length; i++) { const v = veAt(P, seed, d, i); if (v <= t) last = Math.max(last, v); else next = Math.min(next, v); } return { t: last, sau: next }; }
// còn bao nhiêu (số thực, >= 0). neo: { t, s } hoặc null
export function con(P, seed, t, troi, neo = null) { const c = chuyen(P, seed, t).t, ok = neo && neo.t >= c && neo.t <= t; return Math.max(0, (ok ? neo.s : P.cap) - cau(P, seed, ok ? neo.t : c, t, troi)); }
// lúc nào thì cạn (phút tuyệt đối), null nếu trụ được tới chuyến hàng sau
export function can(P, seed, t, troi, neo = null) { let s = con(P, seed, t, troi, neo), a = t; const e = Math.min(chuyen(P, seed, t).sau, t + 1440); if (s < 1) return t; while (a < e) { const b = Math.min(e, a + 15), n = cau(P, seed, a, b, troi); if (s - n < 1) return a + ((s - 1) / Math.max(1e-6, n)) * (b - a); s -= n; a = b; } return null; }
export const ngan = (kind, k) => (STOCK[kind] && STOCK[kind][k]) || null;
