// Đóng game rồi mở lại: những việc đang dở được nối tiếp, và bản lưu có hỏng chỗ nào thì chỉ mất đúng chỗ ấy.
//   lành(raw)  đọc hộ chiếu từ chuỗi đã lưu, sửa hoặc bỏ từng trường không đọc được; chuỗi JSON cắt cụt thì vớt dấu, tiền, số cuốc
//   ghiDo(g)   chụp việc đang dở vào passport.flags: trời, cuốc xe đang chở, chỗ dựng xe máy
//   noiDo(g)   dựng lại những việc ấy lúc mở game (trời thì main.js gọi weather.nap sớm hơn, trước khi phố đông người)
import { deDuoc, raKhoiGoc } from '../actors/cho_dung.js';
export const so = (v, d, lo = -1e12, hi = 1e12) => { const n = typeof v === 'string' ? parseFloat(v) : v; return typeof n === 'number' && Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
export const vatThe = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const mang = (v) => (Array.isArray(v) ? v : vatThe(v) ? Object.keys(v).filter((k) => v[k]) : []);

export function lanh(raw, tien = 50000) {
  let s = null, hong = false; try { s = vatThe(JSON.parse(raw)); } catch { /* vớt ở dưới */ }
  if (!s) { hong = true; s = {}; const t = String(raw), v = /"visited":\[([^\]]*)/.exec(t), m = /"money":(-?\d+)/.exec(t), r = /"rides":(\d+)/.exec(t); if (v) s.visited = [...v[1].matchAll(/"([^"]+)"/g)].map((q) => q[1]); if (m) s.money = +m[1]; if (r) s.rides = +r[1]; }
  const F = { ...(vatThe(s.flags) || {}) }, p = F.pos, bo = (k) => { if (k in F) { delete F[k]; hong = true; } };
  if (!Array.isArray(p) || p.length < 3 || !p.slice(0, 3).every((v) => typeof v === 'number' && Number.isFinite(v))) bo('pos');
  if (!(typeof F.hours === 'number' && F.hours >= 0 && F.hours <= 24)) bo('hours');
  if (!(Number.isInteger(F.dow) && F.dow >= 0 && F.dow < 7)) bo('dow'); if (!(Number.isInteger(F.day) && F.day >= 0 && F.day < 1e6)) bo('day');
  for (const k of ['moments', 'story']) if (!vatThe(F[k])) bo(k);
  if (!Array.isArray(s.visited) || typeof s.money !== 'number' || !vatThe(s.flags)) hong = true;
  return { visited: mang(s.visited).filter((q) => typeof q === 'string'), money: Math.round(so(s.money, tien, 0)), rides: Math.floor(so(s.rides, 0, 0)), flags: F, hong };
}
// truyện chính: thiếu ngăn nào thì ngăn ấy trống, còn lại giữ nguyên
export function truyen(S, moi) { const o = vatThe(S); if (!o) return moi; const r = { ...moi, ...o }; for (const k in moi) if (vatThe(moi[k]) && !vatThe(r[k])) r[k] = moi[k]; r.ch = Math.max(Math.floor(so(r.ch, 0, 0, 6)), r.seen && r.seen.het ? 6 : r.seen && r.seen.ba5 ? 5 : 0); return r; /* bảy chương, 0 tới 6; đã xem cảnh cuối thì không bao giờ bị kéo lùi */ }

export function ghiDo({ passport, weather, fares, player }) {
  const F = passport.flags; F.troi = weather.luu(); F.cho = fares.luu(player.mode); F.xe = player.mode === 'bike' ? null : [player.bikePos.x, player.bikePos.z, player.bikePos.yaw].map((v) => +so(v, 0).toFixed(2)); for (const k of ['troi', 'cho', 'xe']) if (!F[k]) delete F[k];
}
export function noiDo({ passport, fares, player, nav }) {
  const F = passport.flags, x = F.xe; // xe lưu trên cầu, trên nền đình hay sát mép nước (bản cũ để được) thì giữ chỗ mà teleport vừa chọn
  if (Array.isArray(x) && x.every((v) => Number.isFinite(v)) && player.mode !== 'bike' && Math.hypot(x[0] - player.pos.x, x[1] - player.pos.z) < 60 && deDuoc(nav, x[0], x[1])) { const b = player.bikePos, e = raKhoiGoc(nav, x[0], x[1], x[2], 0); b.x = e.x; b.z = e.z; b.yaw = x[2]; b.y = undefined; }
  return Array.isArray(F.cho) ? (fares.noi(F.cho, player) ? 'cho' : 'mat') : null; // còn khách, mất khách, không có khách
}
