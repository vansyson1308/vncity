// Kiểm chuyện phố bằng Node, không mở trình duyệt: node tools/tales_check.mjs (V=1 để in từng nhánh)
// 1. chữ: đủ hai tiếng, ngắn, không gạch dài, không chữ sến · 2. đi hết mọi nhánh, cờ nào cũng có chỗ đọc, kết nào cũng còn dấu về sau · 3. ngắt ở mọi bước theo bốn kiểu vẫn khép
// 4. dàn cảnh khớp thoại · 5. cả vòng mười bốn nhà theo từng lựa chọn · 6. nhịp điệu · 7. các tình cờ (máy trạng thái giả lập)
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { TALES, VAI, DON, MACH } from '../src/sim/tales/chuyen-pho.js';
import { MUOI_BON, VAI14, DON14, TREN_XE, thaiDo } from '../src/sim/tales/muoi-bon-nha.js';
import { ChuyenPho } from '../src/sim/tales/chay.js';
import { Nhip } from '../src/sim/tales/nhip.js';
import { CANH, SAU, NGUOI, VIEC } from '../src/sim/tales/canh.js';
import { MON, MANG, CHOAN } from '../src/sim/tales/mon.js';
const t00 = performance.now(); let loi = 0; const bad = (...a) => { loi++; console.log('LỖI', ...a); };
const DS = [...TALES, ...MUOI_BON], AI = { ...VAI, ...VAI14 };
// ---- 1. chữ và bản đồ
const W = JSON.parse(fs.readFileSync(fileURLToPath(new URL('../public/world/hanoi.json', import.meta.url)))), segs = [];
for (const r of W.roads) { const q = r[5]; let x = q[0] / 10, z = q[1] / 10; for (let i = 2; i < q.length; i += 2) { const a = x + q[i] / 10, b = z + q[i + 1] / 10; segs.push([x, z, a, b, r[3] >= 0 ? W.names[r[3]] : '']); x = a; z = b; } }
const gan = (x, z, ten) => { let m = 1e9; for (const s of segs) { if (ten && s[4] !== ten) continue; const dx = s[2] - s[0], dz = s[3] - s[1], L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / L)); m = Math.min(m, Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t)); } return m; };
const STALL = [162.05, -412.15], CAM = /ký ức|lời hứa|mãi mãi|Hà Nội xưa|bài học|khóc|thương hại|tử tế|ấm lòng/i, all = [];
const cau = (s) => (s.replace(/“[^”]*”/g, 'x').match(/[.!?…]+(\s|$)/g) || []).length;
const chu = (l, o) => { all.push(l); if (!l[0] || !l[1]) return bad(o, 'thiếu ngữ', l); if (l[0].length > 90 || l[1].length > 110) bad(o, 'dài', l[0].length, l[1].length, l[0]); if (cau(l[0]) > 3 || (cau(l[0]) > 2 && l[0].length > 60)) bad(o, 'nhiều câu', l[0]); if (CAM.test(l[0])) bad(o, 'chữ cấm', l[0]); if (/—|–/.test(l[0] + l[1])) bad(o, 'gạch dài', l[0]); };
const dong = (l, o) => { if (!AI[l[0]]) bad(o, 'vai lạ', l[0]); chu([l[1], l[2]], o); };
const doc = new Set(); // mọi cờ có chỗ đọc
for (const t of DS) { for (const B of Object.values(t.buoc)) for (const l of B.say || []) if (l[3]) for (const f of [l[3].neu, l[3].khong]) if (f) doc.add(f.includes(':') ? f : `${t.id}.${f}`); for (const l of t.loi) if (l.neu) doc.add(`${t.id}.${l.neu}`); }
const tk = [];
for (const t of DS) {
  if (!t.nhan || !t.giup === undefined) bad(t.id, 'thiếu nguyên nhân'); chu(t.nhan, t.id); chu(t.name, t.id); if (t.nhan_tin) chu(t.nhan_tin, t.id);
  for (const [k, [ten, x, z]] of Object.entries(t.cho_dien)) { const d = ten === 'bờ hồ' ? 0 : ten.startsWith('dam') ? gan(x, z, 'Phố Đinh Tiên Hoàng') : gan(x, z, ten); if (d > 6) bad(t.id, k, 'xa phố', ten, d.toFixed(1)); if (Math.hypot(x - STALL[0], z - STALL[1]) < 80) bad(t.id, k, 'gần quán bà'); }
  const toi = new Set(), ends = new Set(), co = new Set(), di = (b) => { if (toi.has(b)) return; toi.add(b); const B = t.buoc[b]; if (!B) return bad(t.id, 'bước lạ', b); if (B.xa) di(B.xa); if (B.end) ends.add(B.end); else if (B.cho) B.cho.forEach((q) => { di(q[2]); for (const f in q[3] || {}) if (f !== 'tien') co.add(f); }); else if (B.next) di(B.next); else bad(t.id, b, 'cụt'); };
  di(t.bat); Object.values(t.cat).forEach(di); for (const b in t.buoc) if (!toi.has(b)) bad(t.id, b, 'không tới được');
  for (const e of ends) { if (!t.ket[e]) bad(t.id, 'kết không tên', e); if (!t.loi.some((l) => l.ket.includes(e) && !l.neu)) bad(t.id, 'kết không có dấu', e); } for (const e in t.ket) if (!ends.has(e)) bad(t.id, 'kết thừa', e);
  for (const f of co) if (!doc.has(`${t.id}.${f}`)) bad(t.id, 'cờ không ai đọc', f); for (const e of t.giup || []) if (!t.ket[e]) bad(t.id, 'giup lạ', e);
  let n = 0; for (const [b, B] of Object.entries(t.buoc)) { (B.say || []).forEach((l) => { dong(l, t.id + '.' + b); n++; }); (B.cho || []).forEach((q) => chu([q[0], q[1]], t.id + '.' + b)); if ((B.cho || []).length > 4) bad(t.id, b, 'quá 4 nút'); if (B.nhac) chu(B.nhac, t.id); if (B.doc) dong(B.doc, t.id); if (B.viec && !VIEC[B.kieu]) bad(t.id, b, 'việc lạ', B.kieu); if (B.mang && !MANG[B.mang]) bad(t.id, b, 'món mang lạ', B.mang); }
  t.loi.forEach((l) => l.say.forEach((x) => { dong(x, t.id + '.loi'); n++; })); if (DON[t.id]) chu(DON[t.id], t.id); else if (!DON14[t.id] && t.nhom !== 'm14') bad(t.id, 'phố không đồn'); if (t.nhom !== 'm14' && !(MACH[t.id])) bad(t.id, 'không có câu mách trước');
  tk.push({ id: t.id, dong: n, ket: ends.size, dau: t.loi.length });
  // ---- 4. dàn cảnh: ai nói ở chỗ nào thì phải có mặt ở đó
  const C = CANH[t.id]; if (!C) { bad(t.id, 'chưa dàn cảnh'); continue; } let oCu = 'a'; for (const [b, B] of Object.entries(t.buoc)) { const o = B.o || (B.den ? null : oCu); void b; if (B.o) oCu = o; }
  for (const k in t.cho_dien) if (!C[k]) bad(t.id, 'chỗ chưa bày', k);
  const coMat = new Set(['minh', 'to14']); for (const k in t.cho_dien) if (C[k]) { for (const r in C[k].nguoi) { coMat.add(r); if (!NGUOI[r]) bad(t.id, 'vai không có vóc dáng', r); for (const b of C[k].nguoi[r][4] || []) if (typeof b === 'string' && Array.isArray(C[k].nguoi[r][4]) && !t.buoc[b]) bad(t.id, r, 'bước lạ', b); } for (const d of C[k].do) { if (!MON[d[0]]) bad(t.id, 'món lạ', d[0]); for (const b of [...((d[4] || {}).khi || []), ...((d[4] || {}).tru || [])]) if (!t.buoc[b]) bad(t.id, d[0], 'bước lạ', b); } } for (const r in C.co || {}) for (const b of C.co[r]) if (!t.buoc[b]) bad(t.id, 'co', r, b);
  for (const [b, B] of Object.entries(t.buoc)) for (const l of B.say || []) if (!coMat.has(l[0])) bad(t.id, b, 'nói mà không có mặt', l[0]); // người qua đường gọi với thì vẫn phải dàn
  if (!SAU[t.id] || SAU[t.id].length !== t.loi.length) bad(t.id, 'dấu còn lại chưa bày đủ', SAU[t.id] && SAU[t.id].length, t.loi.length);
  else SAU[t.id].forEach((s, i) => { for (const l of t.loi[i].say) if (!s.nguoi[l[0]] && l[0] !== 'minh') bad(t.id, 'loi', i, 'nói mà không có mặt', l[0]); for (const r in s.nguoi) if (!NGUOI[r]) bad(t.id, 'loi', i, 'vai lạ', r); for (const d of s.do) if (!MON[d[0]]) bad(t.id, 'loi', i, 'món lạ', d[0]); });
}
for (const id in DON14) for (const k in DON14[id]) chu(DON14[id][k], id); for (const l of TREN_XE) dong(l.slice(1), 'trên xe'); for (const k in MACH) chu(MACH[k], k); for (const k in CHOAN) if (!MON[k]) bad('choán chỗ', k);
console.table(tk); console.log('dòng chữ:', all.length, '| dài nhất vi', Math.max(...all.map((a) => a[0].length)), 'en', Math.max(...all.map((a) => a[1].length)));
// ---- 2. đi hết mọi nhánh
const ctx = (t, o = {}) => ({ day: 10, h: (t.khi.hours[0] + t.khi.hours[1]) / 2, dow: (t.khi.dow || [2])[0], month: (t.khi.months || [9])[0], rain: 0, over: 0.7, wx: (t.khi.weather || ['clear'])[0], story: { ch: 1, busy: false }, x: t.cho_dien.a[1], z: t.cho_dien.a[2], flags: new Set(), events: new Set(['ho']), tien: 80000, ...o });
// chuyện của vòng mười bốn nhà cần chuyện trước: dọn sẵn trí nhớ
const truoc = (t, i = 0) => { const S = { v: 1, xong: {}, loi: {}, dang: null }; if (t.khi.mot) { const [id, s, k] = t.khi.mot[i % t.khi.mot.length]; S.xong[id] = [k[0], 10 - s - 1]; } return S; };
const chay = (E, t, tay, v, c) => { if (!t.tay && !E.mo(c).includes(t)) bad(t.id, 'không mở được', JSON.stringify(E.S.xong)); let q = E.batdau(t.id, c), s = 0, i = 0, n = 0, tien = 0; const nut = []; while (!q.het && n++ < 300) { tien += q.tien || 0; q.tien = 0; if (q.den) { const [, x, z] = q.cho_dien, d = Math.hypot(c.x - x, c.z - z) * 1.25; s += d / Math.min(v, q.toc || 9); c.x = x; c.z = z; q = E.nhip(0.5, c); if (!q) { bad(t.id, 'đến nơi mà không qua'); break; } continue; } if (q.viec) { s += q.viec; let r = null; for (let k = 0; k < 400 && !r; k++) r = E.nhip(0.5, c); q = r; continue; } if (q.noi) s += q.noi[1].length / 14 + 1.2; if (q.cho) { const k = tay[i] ?? 0; nut.push(q.cho.length); i++; s += 2.5; q = E.chon(k, c); } else q = E.tiep(c); } if (!q.het) bad(t.id, 'kẹt'); tien += q.tien || 0; return { ket: q.het, s, nut, tien, c }; };
let nhanh = 0; const tg = {};
for (const t of DS) { const ds = [], di = (p) => { const E = new ChuyenPho(DS, truoc(t)), c = ctx(t), a = chay(E, t, p, 4, c); if (a.nut.length > p.length) { for (let k = 0; k < a.nut[p.length]; k++) di([...p, k]); return; } nhanh++; ds.push(a); if (process.env.V) console.log(t.id, p.join(), a.ket, Math.round(a.s) + 's', a.tien);
  let co = 0; for (const day of [13, 20]) for (let h = 0; h < 24; h += 0.5) for (const P of Object.values(t.cho_dien)) co = Math.max(co, E.vong({ ...c, day, h, x: P[1], z: P[2] }).filter((l) => l.say).length); if (!co) bad(t.id, 'kết không thấy lại', a.ket); if (a.tien < -200000) bad(t.id, 'trả quá tiền', a.tien); }; di([]); tg[t.id] = { nhanh: ds.length, ket: new Set(ds.map((d) => d.ket)).size, giay: Math.round(Math.min(...ds.map((d) => d.s))) + ' tới ' + Math.round(Math.max(...ds.map((d) => d.s))), tien: [...new Set(ds.map((d) => d.tien / 1000))].join(' ') }; }
console.table(tg); console.log('nhánh đã đi:', nhanh);
{ const t = DS.find((q) => q.id === 'tra_tien'), S = truoc(t), E = new ChuyenPho(DS, S), c = ctx(t, { tien: 50000 }); let q = E.batdau('tra_tien', c); while (!q.cho) q = E.tiep(c); q = E.chon(0, c); if (q.tien !== -50000 || !E.co.has('thieu')) bad('thiếu tiền phải trả hết những gì có', q.tien, [...E.co]); if (!/trừ/.test(q.noi[1])) bad('thiếu tiền mà không nhắc', q.noi); }
// ---- 3. ngắt ở mọi bước: bỏ đi, tua giờ, mưa, tắt máy
let ngat = 0; for (const t of DS) for (const b in t.buoc) for (const kieu of ['xa', 'gio', 'mua', 'thoat', 'bo']) { const E = new ChuyenPho(DS, truoc(t)), c = ctx(t); E.batdau(t.id, c); E.vao(b, c); if (!E.T) continue; ngat++;
  if (kieu === 'thoat') { const E2 = new ChuyenPho(DS, JSON.parse(JSON.stringify(E.S))); if (!E2.S.xong[t.id] || E2.S.dang) bad(t.id, b, 'tắt máy bị treo'); continue; } if (kieu === 'bo') { const r = E.bo(c); if (!r.het || E.T) bad(t.id, b, 'bỏ ngang không khép'); continue; }
  if (kieu === 'xa') c.x += 5000; if (kieu === 'gio') c.h += 4; if (kieu === 'mua') c.rain = 0.8; for (let i = 0; i < 40 && E.T; i++) { const q = E.nhip(0.5, c); if (q && !q.het) { let r = q; for (let n = 0; n < 60 && !r.het && !r.den && !r.viec; n++) r = r.cho ? E.chon(0, c) : E.tiep(c); } } if (kieu !== 'mua' && E.T) bad(t.id, b, kieu, 'không khép'); }
console.log('lần ngắt đã thử:', ngat);
// ---- 5. vòng mười bốn nhà: chơi cả tuần theo từng lựa chọn đầu
const dem = (E, c) => new Set(E.ds.filter((t) => t.nhom === 'm14' && E.duoc(t, c)).map((t) => t.id));
const TUAN14 = [ // [lựa chọn trong danh_sach, chuỗi [ngày, chuyện, các lựa chọn, kết], thái độ của Tuấn trước và sau]
  ['nhan rồi hàn gắn', [0, 0], [[11, 'tuan_nhan', [1], 'lanh'], [12, 'tuan_nhan', [0], 'di_tra'], [12, 'tra_tien', [1], 'chua_tra'], [13, 'tra_tien', [0], 'tra_ca'], [14, 'tuan_lanh', [0], 'chung'], [15, 'chay_chung', [0], 'xong'], [16, 'chay_chung', [1], 'thoi']], 'lanh', 'am'],
  ['nhan rồi mặc kệ', [0, 0], [[11, 'tuan_nhan', [1], 'lanh'], [12, 'tuan_nhan', [2, 1], 'lanh']], 'lanh', 'lanh'],
  ['tu', [0, 1], [[11, 'tuan_tu', [0, 0], 'chung'], [12, 'chay_chung', [0], 'xong']], 'thuong', 'am'],
  ['bao', [1, 2], [[11, 'tuan_bao', [0, 0], 'chung'], [12, 'chay_chung', [0], 'xong']], 'am', 'am'],
];
for (const [ten, dau, chuoi, td0, td1] of TUAN14) { const E = new ChuyenPho(DS), T0 = E.by.danh_sach; chay(E, T0, dau, 4, ctx(T0)); if (thaiDo(E.S.xong) !== td0) bad(ten, 'thái độ đầu', thaiDo(E.S.xong)); if (dem(E, { ...ctx(T0), day: 10, h: 13 }).size) bad(ten, 'Tuấn biết chuyện quá sớm'); let h = 0, cu = 0;
  for (const [day, id, tay, ket] of chuoi) { const t = E.by[id]; h = day === cu ? h + 0.6 : 12; cu = day; const c = ctx(t, { day, h: day === 12 && id === 'tra_tien' ? 14 : h, tien: 280000 }), a = chay(E, t, tay, 4, c); h = c.h; if (a.ket !== ket) bad(ten, id, 'ra kết', a.ket, 'thay vì', ket); }
  if (thaiDo(E.S.xong) !== td1) bad(ten, 'thái độ cuối', thaiDo(E.S.xong)); const L = new ChuyenPho(DS, JSON.parse(JSON.stringify(E.S))); if (JSON.stringify(L.S) !== JSON.stringify(E.S)) bad(ten, 'lưu rồi mở lại khác nhau'); console.log('vòng', ten, '→', chuoi.map((q) => q[1] + ':' + q[3]).join(' '), '| Tuấn', td0, '→', td1); }
{ const nghe = (k) => { const E = new ChuyenPho(DS), T = E.by.danh_sach; chay(E, T, k, 4, ctx(T)); const id = { nhan: 'tuan_nhan', tu: 'tuan_tu', bao: 'tuan_bao', lang: 'tuan_tu' }[E.S.xong.danh_sach[0]], c = ctx(E.by[id], { day: 11 }); let q = E.batdau(id, c); const o = []; while (!q.cho) { o.push(q.noi[1]); q = E.tiep(c); } o.push(q.noi[1]); return o.join(' '); }; const A = nghe([0, 0]), B = nghe([0, 1]), C = nghe([0, 2]); if (!/Em nhận\. Em đang cần tiền/.test(A)) bad('Tuấn không nhắc câu nhận'); if (!/chở khách thôi, không dò nhà ai/.test(B)) bad('Tuấn không nhắc câu từ chối'); if (!/mười bốn số nhà/.test(C)) bad('Tuấn không nhắc chuyện đọc số'); if (A === B || B === C) bad('Tuấn nói giống nhau'); }
// ---- hiệu năng và dung lượng lưu
{ const E = new ChuyenPho(DS); for (const t of DS) { E.S.xong[t.id] = [Object.keys(t.ket)[0], 9]; t.loi.forEach((_, i) => (E.S.loi[t.id + i] = 1)); } const c = ctx(DS[0]), t0 = performance.now(); for (let i = 0; i < 20000; i++) { E.vong(c); E.nhip(0.5, c); E.mo(c); } console.log('lưu khi xong hết:', JSON.stringify(E.S).length, 'byte | một lượt vong+nhip+mo:', (((performance.now() - t0) / 20000) * 1000).toFixed(1), 'µs'); }
// ---- 6. nhịp: 300 buổi chơi 40 phút, bối cảnh giả định (không phải số đo người chơi thật)
let seed = 7; const R = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
for (const [ten, mat] of [['vắng', 1 / 240], ['vừa', 1 / 90], ['đông', 1 / 35]]) { const dem2 = [], cp = [], kc = []; for (let b = 0; b < 300; b++) { const N1 = new Nhip(), ds = []; let n = 0, m = 0, last = 0, tToi = -1, kToi = -1; const seen = {}; for (let t = 0; t < 2400; t += 2) { N1.t = t; if (R() < 2 / 700 && t > tToi) tToi = t + 60; if (R() < 2 / 500 && t > kToi) kToi = t + 110; if (Math.abs(tToi - t) < 2) N1.bao('truyen'); if (R() < 2 / 150) N1.bao('anh'); if (R() < 2 * mat) ds.push({ id: 't' + ((R() * 10) | 0), loai: 'tinh_co', t0: t, d: R() * 60, thay: R() < 0.5, quen: R() < 0.15, r: R() }); if (R() < (2 * mat) / 6) ds.push({ id: 'c' + ((R() * 8) | 0), loai: 'chuyen', t0: t, d: R() * 40, thay: R() < 0.6, quen: false, r: R() });
  const song = ds.filter((u) => t - u.t0 < (u.loai === 'chuyen' ? 240 : 60)); song.forEach((u) => (u.moi = t - u.t0)); const u = N1.chon(song.filter((q) => !seen[q.id] || q.loai !== 'chuyen'), { v: kToi > t ? 8 : R() < 0.7 ? 1.4 : 5, truyen: t < tToi, khach: t < kToi }); if (u) { n++; seen[u.id] = 1; if (u.loai === 'chuyen') { m++; N1.cam = Math.max(N1.cam, t + 150); } if (n > 1) kc.push(t - last); last = t; } } dem2.push(n); cp.push(m); }
  const md = (a, p = 0.5) => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * p)]; if (Math.min(...kc) < 75) bad('hai việc sát nhau', Math.min(...kc)); if (Math.max(...dem2) > 12) bad('quá dày', Math.max(...dem2)); console.log('nhịp', ten.padEnd(5), 'việc mỗi 40 phút p10/p50/p90:', md(dem2, 0.1), md(dem2), md(dem2, 0.9), '| chuyện phố:', md(cp), '| cách nhau p10/p50 (s):', md(kc, 0.1), md(kc)); }
// ---- 7. tình cờ
if (fs.existsSync(fileURLToPath(new URL('../src/sim/tales/tinh-co.js', import.meta.url)))) { const { kiemTinhCo } = await import('./tales_tinhco.mjs'); kiemTinhCo({ bad, chu }); }
console.log(`${loi ? `CÒN ${loi} LỖI` : 'KHÔNG LỖI'} · ${((performance.now() - t00) / 1000).toFixed(1)} s`); process.exit(loi ? 1 : 0);
