// Tâm trạng có lịch sử. Một người không "đang giận 0,7": họ giận VÌ một việc, lúc nào, do ai; việc ấy nhạt dần theo giờ và nói lại được thành lời.
// Hàm thuần, không phụ thuộc gì ngoài lý lịch. T: phút tuyệt đối của thế giới (clock.t).
import { clamp } from '../core/util.js';

export const TAU = { so: 24, buc: 60, buon: 14 * 60, vui: 180 }; // phút game để một cảm giác chỉ còn 37%: sợ tan nhanh nhất, bực chừng một giờ, buồn thì lâu
const KEEP = 5, DAY = 1440;
// nói vì sao: dùng cho thoại và bảng soi
export const WHY = {
  coi: { vi: 'tiếng còi', en: 'the horn' }, coi_xe: { vi: 'xe cộ bấm còi', en: 'the traffic honking' }, suyt: { vi: 'xe lướt sát người', en: 'a bike cutting too close' }, va: { vi: 'xe va đánh rầm', en: 'that crash' },
  do: { vi: 'đồ đạc đổ', en: 'things getting knocked over' }, bat_nuoc: { vi: 'bị nước bắn', en: 'getting splashed' }, chup: { vi: 'bị giơ máy lên chụp', en: 'having a camera pointed at them' }, giup: { vi: 'có người giúp một tay', en: 'someone lending a hand' },
  tra_do: { vi: 'được trả lại đồ', en: 'getting something back' }, chao: { vi: 'có người chào', en: 'a hello' }, mua: { vi: 'mưa', en: 'the rain' }, sam: { vi: 'tiếng sấm', en: 'the thunder' }, het_hang: { vi: 'hết hàng', en: 'running out of stock' }, giao_hang: { vi: 'hàng vừa về', en: 'fresh stock' },
  tau: { vi: 'tàu chạy qua', en: 'the train' }, can_nhan: { vi: 'nghe cằn nhằn', en: 'someone grumbling' }, tu_tap: { vi: 'đám đông', en: 'the crowd' },
};
export const base = (b) => 0.14 + (b.tinh.coi - 0.5) * 0.3 - (b.tinh.nong - 0.5) * 0.24;
export const blank = () => ({ L: [] });
const left = (c, T) => c.v * Math.exp(-Math.max(0, T - c.t) / TAU[c.k]);
export function moodAt(M, b, T) { let v = base(b); if (M) for (const c of M.L) v += left(c, T); return clamp(v, -1, 1); }
// đã gặp đúng cớ này mấy lần trong một ngày
export const times = (M, type, who, T) => { const c = M && M.L.find((q) => q.type === type && q.who === who && T - q.t0 < DAY); return c ? c.n : 0; };
// Ghi một cảm giác. Cùng một cớ (cùng loại, cùng người gây) thì lần sau chỉ nặng bằng một nửa lần trước, nên không ai bị chọc cho giận mãi được.
// Trả về phần thật sự ngấm vào lòng.
export function feel(M, k, v, T, { type, who = null, id = 0 }) {
  let c = M.L.find((q) => q.type === type && q.who === who); if (c && T - c.t0 > DAY) { M.L.splice(M.L.indexOf(c), 1); c = null; }
  const w = v * 0.5 ** (c ? c.n : 0); if (Math.abs(w) < 0.02) { if (c) c.n++; return 0; }
  if (c) { c.v = left(c, T) + w; c.t = T; c.n++; c.id = id; return w; }
  if (M.L.length >= KEEP) { let i = 0; for (let j = 1; j < M.L.length; j++) if (Math.abs(left(M.L[j], T)) < Math.abs(left(M.L[i], T))) i = j; M.L.splice(i, 1); }
  M.L.push({ k, v: w, t: T, t0: T, type, who, n: 1, id }); return w;
}
// Cớ nặng nhất còn trong lòng: { type, who, v, ago (phút), n, vi, en } hoặc null nếu đã nguôi
export function why(M, T, min = 0.06) { let best = null, bv = min; if (M) for (const c of M.L) { const v = left(c, T); if (Math.abs(v) > bv) { bv = Math.abs(v); best = { type: c.type, who: c.who, v, ago: Math.max(0, T - c.t), n: c.n, ...(WHY[c.type] || { vi: '', en: '' }) }; } } return best; }
export const packMood = (M, T) => M.L.filter((c) => Math.abs(left(c, T)) > 0.05).map((c) => [c.k, +c.v.toFixed(3), Math.round(c.t), Math.round(c.t0), c.type, c.who, c.n]);
export const unpackMood = (a) => ({ L: a.filter((c) => TAU[c[0]]).map(([k, v, t, t0, type, who, n]) => ({ k, v, t, t0, type, who, n, id: 0 })) });
