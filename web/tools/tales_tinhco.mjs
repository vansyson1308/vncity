// Thử mười kiểu tình cờ bằng một góc phố giả: mỗi kiểu chạy bốn lối (làm theo, làm ngơ, bỏ đi giữa chừng, người trong chuyện biến mất) và bị ngắt ở mọi giây.
// Đạt khi: tìm được vai, lần nào cũng kết, đồ trên tay và trên phố được dọn, người được thả ra.
import { TINH_CO } from '../src/sim/tales/tinh-co.js';

const nguoi = (o) => ({ pid: 'd:1:1:1', x: 0, z: 8, yaw: 0, yaw0: 0, v: 1.2, lat: 4, act: 'thamquan', pause: 0, b: { age: 60, fem: true, foreign: true, old: true, job: 'khach' }, trip: { wait: 0, s: 0 }, path: { r: { w: 8 } }, ...o });
function phoGia(id) {
  const G = { t: 1000, h: 17, p: { x: 0, z: 0 }, v: 0, over: 0.6, ghi: [], tien: 50000, vat: {}, mang: null, hen: [], lai: [], no: {}, giup: 0, tra: 0 };
  const ban = { role: 1, pid: 's:1', x: 0, z: 10, yaw0: Math.PI, b: { age: 50, fem: true }, clip: 'sit' }, khach = Array.from({ length: 6 }, (_, i) => ({ role: 0, id: i, pid: `s:k${i}`, x: 1 + i * 0.6, z: 8.5, yaw0: 0, v: 1.2, b: { age: 30 }, clip: 'tea' })), ben = { role: 1, pid: 's:9', x: 12, z: 10, yaw0: Math.PI, b: { age: 40 }, clip: 'sit' };
  let P = [nguoi({ z: 14 })], F = [ban, ben, ...khach]; if (id === 'nhan_ra_pho') P = [nguoi({ z: 14, b: { age: 60, fem: true, que: 'hn', old: true, job: 'huutri' } })]; /* người từng ở đây thì là người Hà Nội, không phải khách Tây */ if (id === 'hai_loa') P = [nguoi({ vendor: true, pid: 'v:1' }), nguoi({ vendor: true, pid: 'v:2', x: 9 })]; if (id === 'xe_khong_no') { P = [nguoi({ z: 50, b: { age: 35 } })]; F = []; }
  const d = (a) => Math.hypot(a.x - G.p.x, a.z - G.p.z), tat = [...P, ...F];
  const e = { now: () => G.t, h: () => G.h, p: () => G.p, v: () => G.v, mode: () => 'walk', rain: () => 0, over: () => G.over, uot: () => 0.8, tanh: () => 20, mua_toi: () => 5, may: () => 10, people: () => P, folk: () => F, d, thay: () => false, quen: () => false, r: () => 0.05, mua: () => (G.mua || (G.mua = { t: G.t - 5, ban, xong: 0 })), nang: () => ({ x: 1, z: 0 }), tau: () => ({ d: 200 }), xaRay: () => 4, cho: (x, z) => [x, z],
    noi: (a, ai, l) => { G.ghi.push(l); if (a && a.re === undefined) a.re = null; }, bao: (l) => G.ghi.push(l), tieng() {}, vat: (k, v) => { G.vat[k] = v; }, mang: (m) => { G.mang = m; }, tien: (n) => { if (G.tien + n < 0) return false; G.tien += n; return true; }, datXe() {}, dungDay: (a) => { F.splice(F.indexOf(a), 1); a.trip = { wait: 0 }; a.di = 1; return true; },
    duong: (a, q = a) => ({ lat: q.x + (q === G.p ? G.lech || 0 : 0), w: 8 }), benKia: (a) => ({ x: -a.x, z: a.z }), docDuong: (a) => ({ x: a.x, z: a.z + 9 }), theo: (a) => (a.mate = { x: a.x, z: a.z }), thoiTheo: (a) => { a.mate = null; }, sangBen: (a) => { a.re = null; }, giup: () => { G.giup++; }, traDo: () => { G.tra++; }, quenThem() {}, no: (k, v) => { G.no[k] = v; }, hen: (a, h) => G.hen.push(h), deLai: (...a) => G.lai.push(a) };
  return { G, e, tat, ban };
}
function chay(m, lo, ngat = 1e9) {
  const W = phoGia(m.id), { G, e, tat } = W, q = m.tim(e); if (!q) return { loi: 'không tìm được vai' }; const u = { ...q, id: m.id }; if (m.id === 'sang_duong') { u.a.x = 5; G.p = { x: 5, z: 12 }; } if (m.mo(e, u) === false) return { loi: 'không mở được' };
  let t = 0, kq = null; const DT = 0.1; for (; t < 400 && !kq && t < ngat; t += DT) {
    G.t += DT; if (t > 60) G.over = 0.1; if (u.a && u.a.di) u.a.x += 0.1; if (m.id === 'xe_khong_no' && u.a && !u.a.re) u.a.z -= 0.06;
    if (lo === 'lam') { if (m.id === 'sang_duong') { if (t > 4) { G.p.x -= 0.1; G.v = 1; if (u.a.mate) u.a.x -= 0.1; G.p.z = u.a.z; } } else { const M = m.moi(e, u); if (M.length) { const c = M[0]; if (m.id === 'xe_khong_no') { G.p = { x: 1, z: u.a.z }; } if (c.d >= c.r) { const p = m.pin && m.pin(e, u), dich = p || u; if (dich && m.id !== 'xe_khong_no') G.p = { x: dich.x, z: dich.z }; if (m.id === 'tra_thua') G.p = { x: u.ban.x, z: u.ban.z }; if (m.id === 'hai_loa') G.p = { x: u.b2.x, z: u.b2.z }; } else c.act(); } if (u.cung && m.id === 'xe_khong_no') { G.p = { x: 1, z: u.a.z }; G.v = 1; } } }
    if (lo === 'di' && t > 6) { if (t < 6.2) { const M = m.moi(e, u).filter((c) => c.d < c.r); if (M[0]) M[0].act(); } G.p.x += 0.3; G.v = 3; } if (lo === 'mat' && t > 3 && u.a) u.a.gone = true; kq = m.buoc(DT, e, u); }
  if (!kq && ngat > 400) return { loi: `kẹt lối ${lo}`, G }; m.dong(e, u, kq || 'bo'); const l = []; if (G.mang) l.push(`còn ${G.mang} trên tay`); for (const k in G.vat) if (G.vat[k]) l.push(`còn ${k} trên phố`); for (const a of tat) { if (a.tc) l.push('vai chưa được thả'); if (a.re && a.re.t > 90) l.push('người đứng đờ'); if (a.mate) l.push('còn bám theo'); } return { kq, t, G, loi: l.join(', ') || null };
}
export function kiemTinhCo({ bad, chu }) {
  { const m = TINH_CO.find((q) => q.id === 'nhan_ra_pho'), W = phoGia(m.id); W.e.people = () => [nguoi({ z: 14 })]; if (m.tim(W.e)) bad('tình cờ nhan_ra_pho: khách Tây nhận đây là nhà cũ'); } // mười lần như một: khách Tây không được chọn
  const dem = { kieu: TINH_CO.length, lan: 0 }, ra = [];
  for (const m of TINH_CO) {
    chu(m.nhan, `tình cờ ${m.id}`); const kq = {}; for (const lo of ['lam', 'ngo', 'di', 'mat']) { const r = chay(m, lo); dem.lan++; if (r.loi) bad(`tình cờ ${m.id}/${lo}: ${r.loi}`); kq[lo] = r.kq; if (r.G) for (const l of r.G.ghi) { if (l.length !== 2) bad(`tình cờ ${m.id}: câu thiếu vi hoặc en`); chu(l, `tình cờ ${m.id}`); } if (lo === 'lam' && m.id !== 'hai_loa' && !r.G?.giup && !r.G?.tra && !['cho_nang', 'nhan_ra_pho'].includes(m.id)) bad(`tình cờ ${m.id}: làm xong mà không báo giup / tra_do`); if (lo === 'ngo' && r.G && (r.G.giup || r.G.tra)) bad(`tình cờ ${m.id}: không làm gì mà vẫn được ơn`); }
    for (let s = 0.5; s < 40; s += 1.5) for (const lo of ['lam', 'ngo']) { const r = chay(m, lo, s); dem.lan++; if (r.loi) { bad(`tình cờ ${m.id} ngắt ở ${s}s (${lo}): ${r.loi}`); break; } } ra.push(`${m.id} ${kq.lam}/${kq.ngo}`);
  }
  console.log(`tình cờ: ${dem.kieu} kiểu, ${dem.lan} lượt thử, kết khi làm theo/làm ngơ: ${ra.join(' · ')}`);
}
