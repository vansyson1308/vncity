// Quyết định: một việc vừa tới tai, tới mắt thì người này làm gì? Chấm điểm vài lựa chọn theo tính nết, tâm trạng, việc đang dở, thời tiết rồi lấy cái cao nhất.
// Hàm thuần: vào là hoàn cảnh, ra là tên lựa chọn; hoá thành động tác ở acts().
import { hash } from '../core/util.js';

export const LOOK = new Set(['va', 'do', 'tu_tap', 'bong', 'giup', 'tra_do', 'chuyen']); // việc đáng đứng lại xem
const SHOW = new Set(['tau', 'bong', 'tu_tap', 'chim_bay', 'giup']);              // việc đáng giơ máy lên chụp
// c: { b, e, K, p: { l, ear, saw }, d, m: tâm trạng -1..1, n: đã gặp cớ này mấy lần, lv: quen mình tới đâu, like: thiện cảm với mình, sit, walk, busy, rain, to: việc nhắm vào mình ta, gap: có đang nguội không, dong: mấy người sát bên đã quay ra rồi, ban: có ai ngồi cạnh để hỏi không }
export function choose(c) {
  const { b, e, K, p, d, m, n, dong = 0 } = c, t = b.tinh, r = (k) => hash(b.s ^ Math.imul(e.id, 40503), k), s = p.l * K.a, S = {}, minh = e.who === 'minh';
  S.lo = 0.36 + 0.32 * t.voi + 0.18 * n + (c.busy ? 0.12 : 0) - 0.35 * s - (c.to ? 0.4 : 0);
  S.liec = 0.3 + 0.32 * t.to + 0.2 * p.l - 0.05 * n;
  if (!p.saw || (p.ear && d > 5)) S.ngoai = 0.24 + 0.38 * t.to + 0.25 * s + (b.kid ? 0.25 : 0) - 0.12 * n - (c.busy ? 0.1 : 0) - 0.16 * Math.min(dong, 3); // người bên cạnh ngoái rồi thì mình khỏi ngoái, hỏi họ là được
  if (c.ban && p.l > 0.25 && !(c.walk && p.saw && LOOK.has(e.type))) S.hoi = 0.27 + 0.36 * t.coi + 0.13 * Math.min(dong, 3) - 0.08 * n;
  if ((p.ear || c.to) && K.v <= 0.05 && !c.gap) S.giat = s * 1.15 + 0.5 * t.nhat + (d < 7 ? 0.14 : 0) + (b.kid ? 0.05 : 0) - 0.28 * n - 0.1 - 0.12 * Math.min(dong, 3);
  if (K.v < 0 && !b.kid && (minh || c.to || K.v < -0.15) && K.r < 90) S.cau = 0.08 + -K.v * (minh ? 1 : 0.5) + 0.55 * t.nong + (b.old ? 0.34 : 0) - 0.45 * m - 0.25 * t.coi - 0.25 * Math.max(0, c.like) + (d < 9 ? 0.16 : 0) + (c.to ? 0.35 : 0) - (b.foreign ? 0.25 : 0) + 0.08 * Math.min(n, 2);
  if (K.v > 0.05) S.cuoi = 0.2 + 0.5 * K.v + 0.4 * t.coi + 0.3 * m;
  if ((e.type === 'suyt' || (e.type === 'va' && d < 6)) && c.walk) S.ne = 0.5 + 0.4 * t.nhat + 0.4 * s + (c.to ? 0.42 : 0);
  if (LOOK.has(e.type) && p.saw && c.walk && !c.rain) { S.dung = 0.45 + 0.35 * t.to + 0.25 * s - 0.4 * t.voi; if (d > 3 && d < 15) S.xem = 0.6 + 0.62 * t.to + 0.2 * e.mag - 0.5 * t.voi - 0.3 * t.nhat + (b.kid ? 0.1 : 0); }
  if (SHOW.has(e.type) && p.saw && !b.old && !b.kid) S.chup = (b.job === 'khach' ? 0.62 : b.age < 30 ? 0.34 : 0.1) + 0.35 * t.to;
  if (e.type === 'chup' && c.to) { S.tao = 0.1 + 0.75 * t.coi + 0.2 * m + (b.foreign ? 0.15 : 0); S.quay = 0.35 + 0.6 * t.nhat - 0.2 * c.lv; }
  if (e.type === 'chao' && c.to) { S.vay = 0.6 + 0.4 * t.coi + 0.15 * c.lv; S.gat = 0.95; }
  if (e.ngoi && !c.to && c.sit && d < 3.5) { S.lo -= 0.3; S.liec += 0.22; } // có người vừa ngồi xuống bàn bên: phần đông liếc qua một cái
  let best = 'lo', bs = -9; for (const k in S) { const v = S[k] + (r(k.length * 7 + k.charCodeAt(0)) - 0.5) * 0.22; if (v > bs) { bs = v; best = k; } } return best;
}
// Lúc mình tới gần, không có việc gì khác: tuỳ quen lạ mà gật, vẫy, cười, liếc, hay quay đi.
//   ride: mình đang phóng xe tới · so: người này còn nhớ lần bị mình phóng sát
export function meetHow({ b, lv, like, ride, so, r }) {
  if (ride) return so || b.tinh.nhat + r * 0.4 > 0.78 ? 'ne' : lv >= 2 ? 'vay' : 'liec';
  if (like < -0.3) return 'ngoanh'; if (lv >= 2) return 'vay'; if (lv >= 1) return 'gat'; if (like > 0.22) return 'cuoi';
  return b.kid ? 'liec' : b.tinh.coi + b.tinh.to * 0.5 + r * 0.5 < 0.75 ? 'lo' : b.foreign && r > 0.5 ? 'cuoi' : 'liec';
}
// Hoá thành chuỗi động tác cho a.re. look: vật sống { x, z } để nhìn theo. mat: nét mặt gợi ý cho lớp thân thể: 'cau', 'cuoi', 'giat', 'noi', null
// seat: đang ngồi, ngồi thì ít ai xoay cả người, chỉ nghiêng vai liếc sang. ban: người ngồi cạnh
export function acts(k, { b, e, look, walk, p, r, spot, seat = false, ban = null }) {
  const L = (t, o) => ({ t, look, mat: null, ...o }), v0 = walk ? { v: 0 } : null, slow = walk ? { v: 0.55 } : null;
  const turn = !seat || r(9) < (b.kid ? 0.7 : 0.12 + 0.25 * b.tinh.to) ? 1 : undefined, hoi = () => ({ t: 1.2 + 1.3 * r(6), look: ban, clip: r(7) < 0.5 ? 'chat' : seat ? 'sit' : undefined, mat: 'noi', ten: 'hoi', ...v0 });
  if (k === 'hoi') return r(5) < 0.5 ? [L(0.6 + 0.5 * r(1), { ...v0, ten: 'liec' }), hoi()] : [hoi()];
  if (k === 'liec') return [L(0.8 + 1.1 * r(1), slow)];
  if (k === 'ngoai') return [L(1 + 1.3 * r(1), { turn, ...v0 })];
  if (k === 'giat') { // giật mình xong mỗi người một nết: người làm tiếp việc đang dở, người quay sang bạn, người ngó ra, người cau mặt
    const s = [{ t: 0.4 + 0.3 * r(1), clip: 'startle', mat: 'giat', ...v0 }], u = r(3); if (u < 0.22 && !b.kid) return s; if (ban && u < 0.5) return [...s, hoi()];
    return [...s, L(0.9 + 1.4 * r(2), { turn, ...v0, ...(b.kid || e.mag < 0.5 || u < 0.74 - 0.3 * b.tinh.nong ? { ten: 'ngoai' } : { mat: 'cau', ten: 'cau' }) })];
  }
  if (k === 'cau') return [...(p && p.l > 0.5 && b.tinh.nhat + r(4) > 0.8 ? [{ t: 0.4, clip: 'startle', mat: 'giat', ...v0 }] : []), L(2 + 1.6 * r(1), { turn: seat && r(8) < 0.5 ? undefined : 1, ...v0, mat: 'cau', clip: r(2) < 0.35 ? 'point' : 'cross' })];
  if (k === 'cuoi') return [L(1.4 + r(1), { ...slow, mat: 'cuoi', clip: 'nod' })];
  if (k === 'gat') return [L(1.2 + 0.6 * r(1), { ...v0, mat: 'cuoi', clip: 'nod' })];
  if (k === 'vay') return [L(1.5 + 0.7 * r(1), { ...v0, turn: 1, mat: 'cuoi', clip: 'wave' }), L(0.8, { ...slow, mat: 'cuoi' })];
  if (k === 'tao') return [L(3 + 1.5 * r(1), { ...v0, turn: 1, mat: 'cuoi', clip: 'wave' })];
  if (k === 'ngoanh' || k === 'quay') return [{ t: 1.6 + r(1), look: { get x() { return 2 * spot.x - look.x; }, get z() { return 2 * spot.z - look.z; } }, turn: 1, mat: 'cau', ...(walk ? { v: 1.15, side: 0.5 } : null) }];
  if (k === 'ne') return [{ t: 0.55 + 0.35 * r(1), side: 1.7, v: 1.25, mat: 'giat' }, L(1.1 + r(2), { ...v0, turn: 1, mat: e.type === 'suyt' ? 'cau' : null, clip: e.type === 'suyt' && r(3) < 0.4 ? 'point' : undefined })];
  if (k === 'dung') return [L(2.2 + 3.5 * r(1), { ...v0, turn: 1 })];
  if (k === 'chup') return [L(2.6 + 2.4 * r(1), { ...v0, turn: 1, clip: 'phone' })];
  return [];
}
export const TEN = { lo: 'mặc kệ', hoi: 'quay sang hỏi bạn', liec: 'liếc', ngoai: 'ngoái nhìn', giat: 'giật mình', cau: 'cau mặt', cuoi: 'cười', gat: 'gật đầu', vay: 'vẫy tay', tao: 'tạo dáng', ngoanh: 'ngoảnh đi', quay: 'tránh ống kính', ne: 'né vào trong', dung: 'dừng lại nhìn', xem: 'lại gần xem', chup: 'giơ máy chụp', noi: 'chuyện trò', im: 'ngừng nói, nhìn sang', che: 'che đầu', nep: 'nép vào hiên' };
