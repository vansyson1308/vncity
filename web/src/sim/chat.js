// Đầu óc của một cuộc trò chuyện. Thuần: không DOM, không three.js, chạy được trong Node (tools/talk_check.mjs nói thử ba nghìn cuộc).
// Nguyên tắc: người ta chỉ nói điều có thật và điều họ biết. Đang đi đâu thì lấy từ chuyến đi, mấy giờ về lấy từ lịch, con cái đang ở đâu thì hỏi lịch của đứa con,
// trời thì nhìn đồng hồ thời tiết, chuyện cũ thì lấy từ trí nhớ (và nói theo giọng nhớ rõ, mang máng, hay nghe kể). Câu nào cần một biến không có thật lúc ấy thì bị loại.
// Mỗi câu nói ra đều ghi lại căn cứ (c.src) để máy kiểm được.
import { hash, clamp } from '../core/util.js';
import { MINH as MINH0, xung, nhac, khop, diem, dien, giong, u, hoa } from './address.js';
import { REPLIES, DI } from './replies.js';
import { VENUE } from './kinds.js';
import { MON } from './names.js';
import { GOODS } from './shop-goods.js';
import { bio, kin } from './bio.js';
import { plan, shift } from './plan.js';

const QUE = { nd: ['Quê Nam Định.', 'From Nam Định.'], na: ['Quê Nghệ An.', 'From Nghệ An.'], sg: ['Người Sài Gòn ra.', 'Up from Saigon.'], hn: ['Người Hà Nội.', 'Born in Hanoi.'] };
export const MINH = { ...MINH0, who: 'minh' };
const QUAN = { an: 'hang_an', caphe: 'hang_cafe', bia: 'hang_bia', trada: 'hang_nuoc', vai: 'vai', suaxe: 'sua_xe', taphoa: 'tap_hoa', cattoc: 'cat_toc' };
const NGHE = { sinhvien: 'sv', vanphong: 'cong_so', noitro: 'noi_tro', huutri: 'huu', hangrong: 'hang_rong', baove: 'bao_ve', quetrac: 'quet_rac', bocvac: 'cuu_van', hocsinh: 'hoc_sinh', buonban: 'buon_ban', khach: 'khach' };
const VIEC = { coi: 'coi', bat_nuoc: 'nuoc', suyt: 'suyt', giup: 'giup', tra_do: 'tra', chup: 'chup', va: 'va', do: 'do' }; // loại sự kiện → nhãn của câu
const NHO = { coi: 'coi', bat_nuoc: 'nuoc', giup: 'giup', chup: 'chup' }; // điều nhớ mà ngân hàng câu có nhãn mem
// Câu trong ngân hàng khẳng định điều mô phỏng không kiểm được (đi về, có khách, cho đồ, hẹn cũ, nợ cũ): không dùng ở đây.
const CAM = new Set('chao_12 chao_22 chao_25 chao_26 chao_14 chao_17 chao_33 dap_11 dap_14 dap_17 dap_18 dap_24 viec_05 viec_31 viec_48 viec_65 bye_01 bye_04 bye_06 bye_07 bye_08 bye_09 bye_10 bye_16 bye_17 bye_20 bye_21 than_16 than_21 nho_01 nho_04 nho_10 nho_12 nho_18 nho_19 moi_04 moi_12 moi_16 moi_17 moi_22 moi_24 treu_01 treu_05 treu_07 treu_08 treu_09 treu_13 treu_17 que_01 que_07 que_18 be_05 be_09 be_13 be_18 be_22 tay_02 tay_04 tay_09 tay_12 tay_13 coi_01 coi_24 nuoc_05 nuoc_14 camon_02 camon_08 camon_09 camon_13 camon_14'.split(' '));
// câu chào có hỏi lại: Minh được một nút để đáp
const HOI = { chao_02: 'm_quanh', chao_16: 'm_quanh', chao_27: 'm_quanh', chao_28: 'm_quanh', chao_30: 'm_doikhach', chao_29: 'm_doikhach', chao_03: 'm_an', chao_13: 'm_an', chao_05: 'm_cuoc', 'bark_chao#2': 'm_quanh', 'vang_tuoi#1': 'm_quanh', 'vang_tuoi#2': 'm_quanh', 'nho_noi#1': 'm_quanh', 'chao#4': 'm_doikhach', 'chao#5': 'm_quanh', 'chao#10': 'm_quanh', 'chao#12': 'm_quanh' };
// khoe con thì phải đúng đứa con: nhãn cần thêm
const CAN = { khoe_01: 'trai_lon', khoe_03: 'gai_lon', khoe_07: 'con_xa', khoe_10: 'con_lon', khoe_11: 'trai_be', khoe_13: 'trai_be', khoe_14: 'gai_be', khoe_15: 'trai_be', khoe_16: 'con_lon', khoe_18: 'gai_lon', khoe_20: 'con_lon', khoe_12: 'gai_xa', than_10: 'vo', than_12: 'co_tien_le', than_22: 'con_nho' };
const KHOE = { khoe_01: 'trai', khoe_03: 'gai', khoe_04: 'con', khoe_05: 'con', khoe_07: 'con', khoe_10: 'con', khoe_11: 'trai', khoe_12: 'gai', khoe_13: 'trai', khoe_14: 'gai', khoe_15: 'trai', khoe_16: 'con', khoe_18: 'gai', khoe_20: 'con' };
const CON = { trai: ['con trai', 'your son', 'How’s your son'], gai: ['con gái', 'your daughter', 'How’s your daughter'], con: ['mấy đứa', 'the kids', 'How are the kids'] };
const NAU = { pho: 'bat', bun_rieu: 'bat', bun_cha: 'bat', xoi: 'an', banh_mi: 'an' }; // món chính của hàng ăn: ăn bằng bát hay cầm tay
const DANG = { hoc: ['đi học', 'on the way to school'], tanhoc: ['trên đường về', 'on the way home'], lam: ['đi làm', 'on the way to work'], ve: ['trên đường về', 'on the way home'], cho: ['đi chợ', 'at the market'], an: ['đi ăn', 'out eating'], tra: ['ngồi quán', 'at a stall somewhere'], theduc: ['đi bộ', 'out walking'], don: ['đi đón con', 'on the school run'], dao: ['đi dạo', 'out for a stroll'], choi: ['đi chơi', 'out playing'], ban: ['đi bán', 'out selling'], quet: ['quét phố', 'sweeping the streets'], viec: ['đi công việc', 'out on an errand'], truong: ['ở trường', 'at school'], cholam: ['ở chỗ làm', 'at work'], nha: ['ở nhà', 'at home'], ngu: ['ngủ', 'asleep'] };

// ----- chữ số, giờ giấc nói miệng -----
const SO = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín', 'mười'], SOE = ['midnight', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
export const soChu = (n) => (n <= 10 ? SO[n] : n < 20 ? `mười${n % 10 ? ' ' + (n % 10 === 5 ? 'lăm' : SO[n % 10]) : ''}` : `${SO[(n / 10) | 0]} mươi${n % 10 ? ' ' + (n % 10 === 1 ? 'mốt' : n % 10 === 5 ? 'lăm' : SO[n % 10]) : ''}`);
export function gio(h) { // 19.4 → bảy rưỡi tối · làm tròn nửa tiếng, người ta hẹn nhau chỉ đến thế
  const q = (((Math.round(h * 2) / 2) % 24) + 24) % 24, H = Math.floor(q), nua = q > H, k = H % 12 || 12, buoi = H === 0 ? ' đêm' : H < 4 ? ' đêm' : H < 11 ? ' sáng' : H < 13 ? ' trưa' : H < 18 ? ' chiều' : H < 22 ? ' tối' : ' đêm';
  return [nua ? `${soChu(k)} rưỡi${buoi}` : `${soChu(k)} giờ${buoi}`, H === 0 && !nua ? 'midnight' : H === 12 && !nua ? 'noon' : nua ? `half past ${SOE[k]}` : `${SOE[k]}${H < 11 && H > 0 ? ' in the morning' : ''}`];
}
const viec2 = (act) => [DI[act][0], DI[act][2]]; // việc sắp làm: tiếng Anh cần động từ nguyên thể sau "I’ll", "I’ve got to"
export const tenPho = (s) => (s ? [s.replace(/^(Phố|Đường|Ngõ|Ngách|Quốc lộ) /, (m) => m.toLowerCase()), s.replace(/^(Phố|Đường) /, '')] : null);

// ----- con người, nhìn từ phía lời nói -----
// Con cái: đứa ở cùng nhà là người thật trong mô phỏng (kin), đứa lớn ở xa thì suy tất định từ mã. Trả về [{ fem, age, b?, xa? }]
export const laDan = (b) => b.id[0] === 'd' && !b.id.endsWith(':m'); // dân ở hẳn quanh đây, có lịch và có nhà; đuôi :m là người đi cùng, chỉ có trong lúc ấy
export function conCai(b) {
  const dan = laDan(b), out = (dan ? kin(b.id) : []).filter((k) => k.la === 'con').map((k) => { const q = bio(k.id); return { fem: q.fem, age: q.age, b: q }; }), r = (k) => hash(b.s, k);
  if (dan) { if (b.age >= 50 && !b.foreign) for (let i = out.length; i < b.con; i++) out.push({ fem: r(192 + i) < 0.5, age: Math.max(19, b.age - 25 - ((r(196 + i) * 6) | 0) - i * 2), xa: true }); }
  else for (let i = 0; i < b.con; i++) { const age = b.age - 25 - ((r(196 + i) * 7) | 0) - i * 3; if (age > 0) out.push({ fem: r(192 + i) < 0.5, age, xa: age > 21 && r(200 + i) < 0.5 }); }
  return out;
}
export function nguoi(b, quan = null) {
  const t = b.tinh, trait = [], has = [], r = (k) => hash(b.s, k), K = b.kid ? [] : conCai(b), ho = b.kid || !laDan(b) ? [] : kin(b.id);
  if (t.coi > 0.6) trait.push('noi_nhieu'); if (t.coi < 0.34) trait.push('it_noi'); if (t.to > 0.6) trait.push('to_mo'); if (t.nong > 0.56) trait.push('kho_tinh'); if (t.nhat > 0.52) trait.push('hay_lo'); if (t.tot > 0.68) trait.push('hien'); if (t.tot < 0.46) trait.push('chat_che');
  if (b.old && b.que === 'hn' && r(190) < 0.45) trait.push('lich'); if (r(191) < 0.3) trait.push('hom');
  if (laDan(b) ? ho.some((k) => k.la === 'vochong') : b.vo) has.push(b.fem ? 'chong' : 'vo');
  if (K.length) has.push('con'); for (const k of K) { const lon = k.age >= 20, be = k.age <= 15; has.push(k.fem ? 'con_gai' : 'con_trai'); if (lon) has.push('con_lon', k.fem ? 'gai_lon' : 'trai_lon'); if (be) has.push(k.fem ? 'gai_be' : 'trai_be'); if (k.age <= 11) has.push('con_nho'); if (k.xa) has.push('con_xa', k.fem ? 'gai_xa' : 'trai_xa'); if (!k.fem && k.age >= 28 && k.b === undefined && r(195) < 0.5) has.push('con_dau'); }
  if (ho.some((k) => k.la === 'chau') || (!laDan(b) && b.age > 57 && has.includes('con_lon') && r(194) < 0.7)) has.push('chau');
  const job = QUAN[quan] || NGHE[b.job] || b.job; if (quan || b.job === 'hangrong') has.push('co_tien_le');
  return { id: b.id, who: b.foreign ? 'tay' : b.age < 12 ? 'be' : 'npc', age: b.age, sex: b.fem ? 'nu' : 'nam', org: b.que, name: b.name, job, trait, has, con: K };
}
// Trời lúc này gọi là gì. Nhãn chỉ có khi trời thật như thế: 'may' là xám thật chứ không phải chưa thấy nắng, 'mat' là dễ chịu thật (không nóng, rét, nồm, xám), 'suong' là sương che mắt (engine/weather.js: mù 0,012),
// 'sap' là cơn đang kéo tới, 'ngap' là nước đọng nhiều. Nhãn wx của câu khớp kiểu "một trong", nên câu cần hai điều cùng lúc thì có nhãn ghép: ret_nang, nong_nang.
export const troi = (c) => {
  const w = [], ngay = c.h > 6 && c.h < 17.8; if (c.rain > 0.12) { w.push('mua'); if (c.rain < 0.35) w.push('mua_nho'); if (c.puddle > 0.6) w.push('ngap'); return w; }
  const nang = !!c.nang && ngay, nong = c.heat > 0.6 && c.h > 8.5 && c.h < 21, ret = c.cold > 0.55, nom = c.nom > 0.5, may = ngay && !nang && c.over > 0.55;
  if (c.tanh) w.push('tanh'); if (c.sap) w.push('sap'); if (nom) w.push('nom'); if (ret) w.push('ret'); if (nong) w.push('nong'); if (nang) w.push('nang'); if (may) w.push('may'); if (c.mist > 0.006) w.push('suong');
  if (ret && nang) w.push('ret_nang'); if (nong && nang) w.push('nong_nang'); if (!nong && !ret && !nom && !may && !c.sap) w.push('mat'); if (c.wind >= 0.28 && !ret && !nom) w.push('gio_mat'); return w;
};
export const tamTrang = (m) => { const v = (m && m.v) || 0, a = (m && m.a) || 0; return v < -0.25 && a > 0.35 ? 'buc' : v < -0.3 ? 'buon' : v > 0.35 ? 'vui' : 'thuong'; };

// ----- chọn câu -----
// L: { act: [câu] }. Lọc theo nhãn, bỏ câu cần biến mà không có, bỏ câu cả phố vừa nói, rồi bốc có trọng số: câu càng đúng cảnh càng hay trúng. v: biến thêm, mỗi biến là chữ hoặc [vi, en]
export function chon(L, act, a, b, c, r) {
  const p = c.pair || xung(a, b, c), d = p.rel === 'duoi', V = { me: p.me, you: p.you, a: [d ? ' ạ' : '', ''], u: [u(p, a), 'Yes'], food: c.mon ? [c.mon.vi, c.mon.en] : null, ...c.v }, st = { ...a, ...c, to: b.who || 'npc', toAge: b.age, toJob: b.job, rel: p.rel, food: c.mon ? c.mon.loai : undefined };
  const L0 = L[act]; if (!L0) return null; let s = 0, cu = null, luc = Infinity; const ok = [], w = [];
  for (const o of L0) { if ((c.cam && c.cam.has(o.id)) || (o.can && !(a.has && a.has.includes(o.can))) || !khop(o.if, st) || o.bien.some((k) => V[k] === null || V[k] === undefined)) continue; if (c.dung && c.dung.has(o.id)) { const t = c.dung.luc(o.id); if (t < luc) { luc = t; cu = o; } continue; } const k = diem(o.if) ** 1.3 / (1 + 0.5 * (c.dung ? c.dung.dem(o.id) : 0)); ok.push(o); w.push(k); s += k; }
  if (!ok.length) { if (!cu) return null; ok.push(cu); w.push(1); s = 1; } // cạn câu mới thì lấy câu lâu chưa nghe nhất
  let t = r() * s, i = 0; while (i < ok.length - 1 && (t -= w[i]) > 0) i++; const o = ok[i], vi = {}, en = {}; for (const k in V) { const x = V[k]; if (Array.isArray(x)) { vi[k] = x[0]; en[k] = x[1]; } else vi[k] = en[k] = x; } if (c.nho) c.nho(o.id);
  return { id: o.id, act, line: [giong(dien(o.vi, vi), (c.fam || 0) >= 1 && a.who !== 'minh' ? a.org : 'hn'), dien(o.en, en)], p };
}
const BIEN = (s) => [...new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1][0].toLowerCase() + m[1].slice(1)))];
export function xepCau(list) { const L = {}; for (const o of list) (L[o.act] ||= []).push({ ...o, bien: BIEN(o.vi + o.en), can: CAN[o.id] }); return L; }
const NGHE_Q = new Set(['viec', 'moi']); // câu nghề: chỉ ai đang làm nghề ấy trước mặt mình mới nói

export class Chat {
  // env: { clock, mem, life, r?: hàm ngẫu nhiên, seat(a): ghế { h0, h1, role }, venue(a): quán đang đứng trông hoặc ngồi, guide(x, z, từ mã): địa danh, been(id): đã tới chưa, place(id), rides(), heard(pid), saw(pid, giây): sự kiện vừa thấy [{ type, who, to, play }], face(): hướng nhìn, me(): { x, z }, called: người ta bảo }
  constructor(env) { this.env = env; env.seat ||= (a) => this.cho(a).seat; env.venue ||= (a) => this.cho(a).v; this.ghe = new WeakMap(); this.clock = env.clock; this.mem = env.mem; this.life = env.life; let z = 7919; this.r = env.r || (() => { z = Math.imul(z ^ (z >>> 15), 2246822519) + 0x6d2b79f5; return (((z ^ (z >>> 13)) >>> 0) % 1000003) / 1000003; }); this.L = xepCau(REPLIES); this.so = new Map(); this.noi = new Map(); this.dung = { has: (id) => { const t = this.noi.get(id); return t !== undefined && this.clock.play - t < 600; }, luc: (id) => this.noi.get(id) ?? -1, dem: (id) => this.lan.get(id) || 0 }; this.lan = new Map(); this.nho = (id) => { this.lan.set(id, (this.lan.get(id) || 0) + 1); this.noi.delete(id); this.noi.set(id, this.clock.play); if (this.noi.size > 260) this.noi.delete(this.noi.keys().next().value); }; }
  // ngân hàng câu theo cảnh, nạp sau: [[mã, vi, en, điều kiện?]]
  bank(rows) { const more = xepCau(rows.filter(([id]) => !CAM.has(id)).map(([id, vi, en, c]) => ({ id, act: id.replace(/_\d+$/, ''), vi, en, if: { who: ['npc'], age: [16, 99], to: ['minh', 'npc'], ...c } }))); for (const k in more) this.L[k] = [...(this.L[k] || []), ...more[k]]; this.full = true; }

  // ----- những gì đang có thật -----
  // chiếc ghế và quán của một người đang ngồi (sổ địa chỉ của ô phố): { v, seat }, thiếu thì null
  cho(a) { let q = this.ghe.get(a); if (q) return q; q = { v: null, seat: null }; const near = this.life.venueAt(a.x, a.z, 6), theoCho = a.h1 !== undefined; if (near) { q.v = Math.hypot(near.x - a.x, near.z - a.z) < 3.4 ? near : null; for (const c of this.life.chunks.values()) if (c.venues) for (const v of c.venues) if (Math.abs(v.x - a.x) + Math.abs(v.z - a.z) < 9) for (const s of v.seats) if ((s.x - a.x) ** 2 + (s.z - a.z) ** 2 < 0.04) { q.v = v; if (theoCho) q.seat = s; } } this.ghe.set(a, q); return q; }
  street(x, z) { const s = this.life.walk.snap(x, z, 26); return s && s.path.r.name >= 0 ? this.life.world.names[s.path.r.name] : null; }
  noiCua(v) { if (!v || !VENUE[v.kind] || v.kind === 'cua' || v.kind === 'nha') return null; const p = tenPho(this.street(v.x, v.z)), V = VENUE[v.kind]; return p ? [`${V.vi} ${p[0]}`, `the ${V.en} on ${p[1]}`] : [V.vi, `the ${V.en}`]; }
  person(a) { const v = a.seat ? this.env.venue(a) : null, P = nguoi(a.b, a.role === 1 ? 'trada' : a.role === 3 && v ? v.kind : null); if (a.mate && a.mate.kid) { const k = a.mate.b; P.con = [{ fem: k.fem, age: k.age, b: k }]; P.has = ['con', k.fem ? 'con_gai' : 'con_trai', k.fem ? 'gai_be' : 'trai_be', ...(k.age <= 11 ? ['con_nho'] : [])]; } if (P.job === 'hang_rong' && !a.vendor) P.job = 'buon_ban'; return P; }
  // món để nhắc trong lời: hàng ăn thì lấy đúng thực đơn đang bán của quán (env.thucDon), hàng rong thì quả đang mùa. Không biết chắc thì null, câu cần {food} tự bị loại
  mon(P, a) {
    if (P.job === 'hang_an') { const T = this.env.thucDon && this.env.thucDon(a), k = T && T.find((q) => NAU[q]); return k ? { loai: NAU[k], vi: GOODS[k].n[0], en: GOODS[k].n[1] } : null; }
    if (P.job !== 'hang_rong') return null; const th = Math.floor(this.clock.month) % 12 + 1, L = MON.qua.filter(([, , [m0, m1]]) => (m0 <= m1 ? th >= m0 && th <= m1 : th >= m0 || th <= m1)), m = L[(hash(bio(P.id).s, 77) * L.length) | 0]; return { loai: 'qua', vi: m[0], en: m[1] };
  }
  // người nhà đang làm gì lúc này, theo đúng lịch của người ấy
  dang(q) { const { h, day, dow } = this.clock, L = plan(q, day, dow), cur = L.find((t) => h >= t.h0 && h < t.h1); if (cur) return DANG[cur.act] || null; const di = L.find((t) => (t.act === 'lam' || t.act === 'hoc') && h >= t.h1), ve = L.some((t) => (t.act === 've' || t.act === 'tanhoc') && h >= t.h0); if (di && !ve) return h < 18 ? DANG[di.act === 'hoc' ? 'truong' : 'cholam'] : null; return h > 22.5 || h < 5.3 ? DANG.ngu : DANG.nha; }
  // ngày mai có gặp ở đây không: { act, h } | 'nghi' | 'qua' | null
  mai(a) { const b = a.b, { day, dow } = this.clock, k = b.id[0]; if (a.mate || k === 'v') return null; if (k === 'q') return 'qua'; if (a.seat) { const s = this.env.seat(a), m = s && shift(b, day + 1, s.role, s.h0, s.h1); return s ? (m ? { h: m[0], seat: 1, h1: m[1] } : 'nghi') : null; } if (k !== 'd' || !a.trip) return null; const L = plan(b, day + 1, (dow + 1) % 7), t = L.find((q) => q.i === a.trip.i && q.act === a.trip.act); return t ? { h: t.h0, act: t.act } : 'nghi'; }
  lat(a) { if (a.b.id[0] !== 'd' || a.mate) return null; const { h, day, dow } = this.clock, t = plan(a.b, day, dow).find((q) => q.h0 > h + 0.4 && !['ve', 'tanhoc', 'an'].includes(q.act)); return t ? { h: t.h0, act: t.act } : 'ranh'; }
  // người ấy đang làm gì: [act của câu, biến]
  lam(a, P) {
    const T = a.trip, C = this.clock, cap = (h) => gio(h); if (P.who === 'tay') return [(T && T.act === 'an') ? 'tay_an' : a.act === 'choi' ? 'tay_choi' : 'tay_lam', {}, []];
    if (a.mate || (a.friend && a.kid)) { const o = a.mate || a.friend, q = o.b; if (a.kid) return ['cung_be', { ai: q.fem ? ['mẹ', 'mum'] : ['bố', 'dad'] }, []]; if (o.kid) return ['cung_con', {}, []]; const vc = q.fem !== a.b.fem && a.b.vo && (a.act === 'dao'); return ['cung', { ai: vc ? [a.b.fem ? 'chồng {me}' : 'vợ {me}', a.b.fem ? 'my husband' : 'my wife'] : ['bạn', 'a friend'] }, []]; }
    if (a.seat) {
      const s = this.env.seat(a), v = this.env.venue(a), h = s ? shift(a.b, C.day, s.role, s.h0, s.h1) : null, h1 = a.h1 && a.h1 > C.h ? a.h1 : h ? h[1] : null, V = { gio0: h && h[0] < C.h - 0.4 ? cap(h[0]) : null, gio: h1 && h1 > C.h + 0.4 ? cap(h1) : null, noi: this.noiCua(v) };
      if (a.role === 1 || a.role === 3) return ['ngoi_ban', V, ['ban']]; if (v && (v.kind === 'trada' || v.kind === 'caphe' || v.kind === 'bia')) return ['ngoi_nuoc', V, s ? ['quen'] : []]; if (v && v.kind === 'an') return ['ngoi_an', V, s ? ['quen'] : []]; return [this.dangNgoi(a) ? 'ngoi_nuoc' : 'dung', V, []];
    }
    if (!T) return ['dung', {}, []];
    const v = (T.to && T.to.venue) || null, V = { noi: this.noiCua(v), gio: T.h1 < 25 && T.h1 > C.h + 0.3 ? cap(T.h1) : null, pho: T.to && Number.isFinite(T.to.x) ? tenPho(this.street(T.to.x, T.to.z)) : null }; if (T.act === 'ban' || T.act === 'quet') { const t = a.b.id[0] === 'd' ? plan(a.b, C.day, C.dow).find((q) => q.i === T.i) : null; V.gio0 = t && t.h0 < C.h - 0.4 ? cap(t.h0) : null; return [`lam_${T.act}`, V, []]; }
    if (T.sit || (T.to && T.to.sit)) { const w = this.life.venueAt(T.to.x, T.to.z); V.noi = this.noiCua(w); return ['lam_ngoi', V, []]; }
    if (T.dir < 0) return [this.L[`ve_${T.act}`] ? `ve_${T.act}` : 've_', V, []]; if (T.wait > 1 && T.s > 3) return ['den', V, []]; return [this.L[`lam_${T.act}`] ? `lam_${T.act}` : 'lam_viec', V, T.to && T.to.cua ? ['cua'] : []];
  }
  viec(a) { const T = a.trip || (a.mate && a.mate.trip); return T && T.dir > 0 && T.wait > 1 && T.s > 3 && !['ban', 'quet'].includes(T.act) ? null : T ? (T.dir < 0 ? DI.ve : DI[T.act] || DI.viec) : null; }
  // lối đi thật tới một địa danh, tính trên đồ thị vỉa hè; hướng trái phải so với hướng Minh đang nhìn. Trả về { dir, text: [vi, en], canh, names }
  loi(from, face, to) {
    const goal = to.s ? { x: to.s[0], z: to.s[1] } : to, R = this.life.legsOf(from, goal, 1900), dx = goal.x - from.x, dz = goal.z - from.z, W = this.life.walk, wrap = (t) => Math.atan2(Math.sin(t), Math.cos(t)); let ang = Math.atan2(dx, dz); const names = this.life.world.names, o = [0, 0, 0, 0], turns = [], used = [];
    if (R) { this.life.pointAt(R, Math.min(R.len, 22), o); if (Math.hypot(o[0] - from.x, o[1] - from.z) > 6) ang = Math.atan2(o[0] - from.x, o[1] - from.z); let cur = this.street(from.x, from.z); for (let i = 1; i < R.legs.length; i++) { const l = R.legs[i], q = l.path.r.name >= 0 ? names[l.path.r.name] : null; if (!q || q === cur || Math.abs(l.s1 - l.s0) < 9) continue; const k = R.legs[i - 1]; W.at(k.path, k.s1, o); const h0 = Math.atan2(o[2] * k.dir, o[3] * k.dir); W.at(l.path, l.s0, o); const h1 = Math.atan2(o[2] * l.dir, o[3] * l.dir), t = wrap(h1 - h0); turns.push([q, Math.abs(t) < 0.6 ? 0 : t > 0 ? 1 : -1]); used.push(q); cur = q; } }
    const rel = wrap(ang - face), dir = Math.abs(rel) < 0.75 ? 'thang' : Math.abs(rel) > 2.3 ? 'sau' : rel > 0 ? 'trai' : 'phai', len = R ? R.len : Math.hypot(dx, dz), vi = [{ thang: 'cứ đi thẳng', sau: 'quay lại đằng sau', trai: 'đi về bên trái', phai: 'đi về bên phải' }[dir]], en = [{ thang: 'go straight on', sau: 'turn back the way you came', trai: 'head off to the left', phai: 'head off to the right' }[dir]];
    for (const [q, t] of turns.slice(0, 2)) { const n = tenPho(q); vi.push(t ? `${vi.length > 1 ? 'rồi rẽ' : 'gặp'} ${vi.length > 1 ? (t > 0 ? 'trái' : 'phải') + ' vào ' + n[0] : n[0] + ' thì rẽ ' + (t > 0 ? 'trái' : 'phải')}` : `${vi.length > 1 ? 'rồi ' : ''}đi tiếp sang ${n[0]}`); en.push(t ? `${en.length > 1 ? 'then ' : ''}${t > 0 ? 'left' : 'right'} onto ${n[1]}` : `${en.length > 1 ? 'then ' : ''}on into ${n[1]}`); }
    if (turns.length > 2) { vi.push('rồi hỏi tiếp'); en.push('then ask again'); } else if (!turns.length) { const m = Math.max(50, Math.round(len / 50) * 50); vi.push(m < 1000 ? `độ ${m} mét` : `độ ${soChu(Math.round(m / 1000))} cây`); en.push(m < 1000 ? `about ${m} metres` : `about ${Math.round(m / 1000)} km`); }
    return { dir, text: [vi.join(', '), en.join(', ')], canh: [...(turns.length <= 2 ? ['du'] : []), ...(dir === 'sau' ? ['nguoc'] : []), ...(len < 160 ? ['gan'] : len > 750 ? ['xa'] : [])], len, names: used };
  }
  dirOf(from, face, to) { const t = Math.atan2(to.x - from.x, to.z - from.z) - face, rel = Math.atan2(Math.sin(t), Math.cos(t)); return Math.abs(rel) < 0.75 ? 'thang' : Math.abs(rel) > 2.3 ? 'sau' : rel > 0 ? 'trai' : 'phai'; }

  // ----- quen nhau tới đâu -----
  entry(id) { return this.so.get(id) || null; }
  fam(id) { const E = this.so.get(id); return Math.max(this.mem.level(id), E && E.pair ? E.pair[0] : 0); }
  // cặp xưng hô khoá theo độ quen: đã gọi nhau thế nào thì cứ thế, chỉ đổi khi quen thêm một bậc
  // Chủ quán xưng với Minh một kiểu từ đầu tới cuối, đúng như trong thực đơn (shop-lines.js xung): chỉ hàng rong mới có lối nâng khách của người bán
  pair(P, fam, E, c) { if (c.chu) { const p = xung(P, MINH, { fam: 1 }); if (E) E.pair = [fam, p.me, p.you, p.rel, p.bac]; return p; } if (E && E.pair && E.pair[0] === fam && fam > 0) { const [, me, you, rel, t] = E.pair; return { me, you, rel, bac: t, lech: false }; } const p = xung(P, MINH, { fam, role: c.role, mood: fam ? undefined : c.mood }); if (E && c.mood !== 'buc') { if (E.pair && E.pair[0] < fam && (E.pair[1] !== p.me || E.pair[2] !== p.you)) c.doi = true; E.pair = [fam, p.me, p.you, p.rel, p.bac]; } return p; }

  // tình huống chung của một người lúc này
  base(a, P, fam) { const C = this.clock, chu = a.role === 1 || a.role === 3, role = fam === 0 && !chu && a.vendor ? 'ban' : undefined, canh = a.seat ? ['ngoi'] : ['di']; if (this.env.cay && this.env.cay(a)) canh.push('cay'); return { fam, role, chu, h: C.h, th: Math.min(12, Math.floor(C.month) + 1), wx: troi(C), mood: tamTrang(a.mood), mem: [], canh, mon: this.mon(P, a), dung: this.dung, nho: this.nho }; }
  // điều người này nhớ về Minh: [{ f, tone, tag }], đậm trước. Điều nghe kể về người khác thì không tính là chuyện của Minh
  nhoVe(id) { const r = this.mem.get(id), out = []; if (!r) return out; for (const f of r.facts) { const tone = this.mem.tone(f), who = f.x && typeof f.x === 'object' ? f.x.who : null; if (!tone || (who && who !== 'minh') || (typeof f.x === 'string' && /^[dqvs]:/.test(f.x))) continue; if (VIEC[f.k] || f.k === 'hoi_duong') out.push({ f, tone, tag: f.k === 'hoi_duong' ? 'hoi_duong' : VIEC[f.k] }); } return out.sort((p, q) => this.mem.weight(q.f) - this.mem.weight(p.f)); }

  // ----- một cuộc nói chuyện -----
  open(a) {
    const b = a.b, id = b.id, P = this.person(a), lv0 = this.fam(id), C = this.clock; let E = this.so.get(id) || null; const la = !E; if (!E) E = { id, d0: C.day, d: C.day, n: 0, nay: 0, ke: [], x: a.x, z: a.z, h: C.h }; const vang = !la && C.day - E.d >= 3, moi = E.d !== C.day; if (moi) E.nay = 0;
    const c = { a, b, P, E, fam: lv0, n: 0, used: new Set(), da: new Set(), src: [], end: false, me: null, line: null, picks: [], cho: null, hon: null, base: this.base(a, P, lv0) }; c.pair = this.pair(P, lv0, E, c.base); c.base.pair = c.pair; c.mp = xung(MINH, P, { fam: c.base.chu ? 1 : lv0 });
    c.max = clamp(Math.round(1.6 + b.tinh.coi * 2.6 + (lv0 >= 1 ? 0.8 : 0) - b.tinh.voi * 0.8), 2, 5); const T = a.trip, day = C.day; c.voi = !a.seat && T && T.dir > 0 && ((T.act === 'lam' && b.tinh.voi > 0.5) || (T.act === 'hoc' && C.h > 6.9) || (T.act === 'don' && b.tinh.voi > 0.35)) && lv0 < 3; c.uot = C.rain > 0.35 && !a.seat && !a.vendor && !(a.umbAt < 0.9);
    if (P.who === 'tay' || P.who === 'be') c.max = Math.min(c.max, 3); if (c.voi || c.uot) c.max = 1; const tl = E.nay; E.nay++; if (la || moi) E.n++;
    c.me = this.minh(c, 'm_chao'); this.open1(c, { la, moi, vang, tl }); E.d = day; E.h = C.h; E.act = a.act || (a.seat ? 'seat' : null); this.next(c); return c;
  }
  // câu mở lời: chuyện nào đáng nói nhất lúc này thì nói trước
  open1(c, { moi, vang, tl }) {
    const { a, P, E, fam } = c, C = this.clock, id = P.id;
    if (P.who === 'tay') { const g = this.env.known && this.env.known(a.x, a.z); if (g && this.r() < 0.6) { c.tim = g; if (this.say(c, 'tay', { v: { place: this.ten(g) }, only: ['tay_05'] }, ['place', g.id])) return; c.tim = null; } this.say(c, 'tay_chao'); return; }
    const vua = this.env.saw ? this.env.saw(id, 75) : [], e = vua.find((q) => VIEC[q.type] && (q.to === id || ['coi', 'suyt', 'va', 'do'].includes(q.type))) || null;
    if (e && (e.type === 'giup' || e.type === 'tra_do') && e.who === 'minh' && e.to === id) { c.hon = 'on'; if (this.say(c, 'vui_giup', {}, ['event', e.type])) return; }
    if (e && !['giup', 'tra_do', 'chup'].includes(e.type) && (c.base.mood === 'buc' || c.base.mood === 'buon' || e.to === id)) { const minh = e.who === 'minh', act = `buc_${VIEC[e.type]}${minh ? '_minh' : ''}`; if (minh) c.hon = 'loi'; if (this.L[act] && this.say(c, act, {}, ['event', e.type])) return; c.hon = null; }
    if (c.uot) { this.say(c, 'ban_mat', {}, ['troi', 'mua']); return; }
    if (c.voi) { this.say(c, 'voi', { v: { viec: this.viec(a) } }, ['trip', a.trip.act]); E.voi = C.day; return; }
    if (c.base.mood === 'buc') { this.say(c, 'buc_', {}, ['mood']); return; }
    if (tl > 0) { this.say(c, 'vua', {}, ['nay']); return; }
    if (P.who === 'be') { this.say(c, 'be', {}, ['be']); return; }
    if (c.base.doi) { this.say(c, 'doi_xung', { v: { cap: c.pair.rel === 'tren' ? `${c.pair.me} ${c.pair.you}` : `${c.pair.you} ${c.pair.me}` } }, ['pair']); return; }
    const N = this.nhoVe(id).filter((q) => q.f.d < C.day);
    for (const q of N) { // chuyện cũ
      if (E.nhac && E.nhac[q.f.k] === C.day) continue; if (q.tone !== 'ro' && this.r() < 0.4) continue; const nhac1 = () => { (E.nhac ||= {})[q.f.k] = C.day; };
      if (q.tag === 'hoi_duong') { const g = this.env.place(q.f.x); if (!g || E.toi === q.f.x) continue; if (this.say(c, 'hoi_toi', { v: { place: this.ten(g) } }, ['fact', 'hoi_duong'])) { c.cho = this.env.been(q.f.x) ? 'm_toi' : 'm_chuatoi'; c.toi = q.f.x; nhac1(); return; } }
      if (q.tone === 'ke') { const s = /^[dqvs]:/.test(q.f.src) ? bio(q.f.src) : null; if (s && this.L[`ke_${q.tag}`] && this.say(c, `ke_${q.tag}`, { v: { ai: this.goiTen(P, s) } }, ['fact', q.f.k, 'ke'])) { if (q.tag === 'giup' || q.tag === 'tra') c.hon = 'on'; nhac1(); return; } continue; }
      const bank = NHO[q.f.k] && q.tone === 'ro' && this.r() < 0.45 && this.say(c, 'nho', { mem: [NHO[q.f.k]] }, ['fact', q.f.k, 'ro']); if (bank || (this.L[`nho_${q.tag}_${q.tone}`] && this.say(c, `nho_${q.tag}_${q.tone}`, {}, ['fact', q.f.k, q.tone]))) { c.hon = q.tag === 'giup' || q.tag === 'tra' ? 'on' : q.tag === 'chup' ? null : 'loi'; nhac1(); return; }
    }
    if (moi && E.hen && E.hen[0] === C.day && Math.abs(E.hen[1] - C.h) < 2.5) { E.hen = null; this.say(c, 'hen_dung', {}, ['hen']); return; }
    if (vang && fam >= 1) { this.say(c, 'vang_tuoi', { canh: ['vang'] }, ['gap']); return; }
    if (moi && E.voi !== undefined && E.voi < C.day) { E.voi = undefined; if (this.say(c, 'nho_noi', { canh: ['voi_truoc'] }, ['gap'])) return; }
    if (this.r() < 0.55 && this.ke(c)) return; /* gieo trước rồi mới kể: kể rồi thì không để câu khác đè lên */
    const seen = this.thay(id); if (seen && this.r() < 0.6 && this.say(c, seen[0], {}, ['event', seen[1]])) return;
    if (c.base.wx.includes('mua') || this.r() < 0.2) { if (this.say(c, 'troi', {}, ['troi'])) return; }
    this.say(c, this.r() < 0.6 ? 'chao' : 'dap', {}, ['chao']) || this.say(c, 'dap', {}, ['chao']) || this.say(c, 'nghe');
  }
  // tin nghe được từ người khác (sim.by.mind.heard), chỉ kể khi biết ai kể
  ke(c) {
    const H = this.env.heard ? this.env.heard(c.P.id) : null; if (!H || !H.length) return false;
    for (const t of H) { const tag = VIEC[t.k || t.type], src = t.src || t.tu, to = t.to; if (Array.isArray(t.line)) { c.line = t.line; c.n++; c.src.push(['tin', t.k || '']); return true; } if (!src || !/^[dqvs]:/.test(src) || src === c.P.id) continue; const ai = this.goiTen(c.P, bio(src)); if (t.who === 'minh' && this.L[`ke_${tag}`]) { if (this.say(c, `ke_${tag}`, { v: { ai } }, ['tin', t.k || t.type])) return true; } else if (to && /^[dqvs]:/.test(to) && to !== c.P.id && this.say(c, 'ke_nguoi', { canh: [tag], v: { ai, ai2: this.goiTen(c.P, bio(to)) } }, ['tin', t.k || t.type])) return true; }
    return false;
  }
  thay(id) { const L = this.env.saw ? this.env.saw(id, 200) : []; for (const e of [...L.filter((q) => q.type !== 'het_hang'), ...L.filter((q) => q.type === 'het_hang')]) { /* chuyện xảy ra trước mắt đáng nói hơn chuyện hết hàng */ const k = { va: 'va', do: 'do', bat_nuoc: 'nuoc', giup: 'giup', tu_tap: 'tu_tap', tau: 'tau', het_hang: 'het_hang' }[e.type]; if (k && e.to !== id && e.who !== id && e.who !== 'minh') return [`thay_${k}`, e.type]; } return null; }
  goiTen(P, x) { return nhac(P, MINH, { age: x.age, sex: x.fem ? 'nu' : 'nam', org: x.que, name: x.name }); }
  ten(g) { // tên trên thẻ hộ chiếu nói ra miệng: bỏ ngoặc, chữ chung viết thường, món ăn thì thành "hàng", "quán"
    const cat = (s) => s.replace(/ \(.*\)| - .*/g, ''), vi = cat(g.name.vi), en = cat(g.name.en || g.name.vi), ha = (s) => s[0].toLowerCase() + s.slice(1); if (g.kind === 'food') return [`${/^(Cà phê|Bún|Phở|Chả)/.test(vi) ? 'quán' : 'hàng'} ${ha(vi)}`, `the ${ha(en)}${/ on /.test(en) ? '' : ' place'}`]; return [/^(Phố|Cầu|Chợ|Đền|Chùa|Hồ|Con|Bãi|Bảo tàng|Di tích|Quảng trường|Ga|Nhà|Bưu điện|Lăng|Phủ|Cột cờ) /.test(vi) ? ha(vi) : vi, en];
  }

  say(c, act, extra = {}, src = null) {
    const E = c.E, v = { ...(extra.v || {}) }; for (const k in v) if (Array.isArray(v[k]) && v[k][0].includes('{me}')) v[k] = [v[k][0].replaceAll('{me}', c.pair.me), v[k][1]]; if (NGHE_Q.has(act) && !(c.a.role === 1 || c.a.role === 3 || c.a.vendor || c.a.act === 'quet')) return null;
    const told = (id) => E && E.ke.includes(id), g = { ...c.base, ...extra, v, cam: c.da, dung: { has: (id) => told(id) || this.dung.has(id), luc: this.dung.luc, dem: this.dung.dem } }; let L = this.L; if (extra.only) { L = { [act]: (this.L[act] || []).filter((o) => extra.only.includes(o.id)) }; if (!L[act].length) return null; }
    const o = chon(L, act, c.P, MINH, g, this.r); if (!o) return null; c.line = o.line; c.lid = o.id; c.da.add(o.id); c.n++; c.src.push(src || [act]); if (E) { E.ke.push(o.id); if (E.ke.length > 14) E.ke.shift(); } if (HOI[o.id]) c.cho = HOI[o.id]; return o;
  }
  minh(c, act, extra = {}) { const o = chon(this.L, act, MINH, c.P, { ...c.base, mood: 'thuong', pair: c.mp, ...extra }, this.r); return o ? o.line : null; }

  // các nút của Minh: hai chuyện hợp cảnh và một câu chào về
  next(c) {
    const { a, P, E, fam } = c, C = this.clock, add = (id, w, extra) => { if (c.used.has(id) || !this.L[id]) return; const t = this.minh(c, id, extra); if (t) L.push({ id, w: w * (0.7 + this.r() * 0.6), line: t }); }, L = [], bye = () => { const t = this.minh(c, c.voi || c.uot ? 'm_bye_voi' : 'm_bye') || this.minh(c, 'm_bye'); return { id: 'm_bye', line: t, bye: true }; };
    c.picks = []; if (c.end) return; if (c.n >= 5) { c.picks = [bye()]; return; } if (c.tim) { for (const d of ['m_thang', 'm_trai', 'm_phai', 'm_sau']) add(d, 1); c.picks = L; return; }
    if (c.cho) add(c.cho, 9, c.cho === 'm_an' ? { canh: [C.h < 11 && this.r() < 0.4 ? 'doi' : 'no'] } : c.cho === 'm_cuoc' ? { canh: [this.env.rides && this.env.rides() >= 3 ? 'co' : 'chua'] } : {});
    if (c.hon === 'loi') add('m_xinloi', 8); else if (c.hon === 'on') add('m_gidau', 8);
    if (c.n < c.max || L.length) {
      if (P.who === 'tay') { add('m_tay_lam', 2); add('m_tay_khen', 1.6); } else {
        if (!a.mate || !a.mate.kid) add('m_lam', 3, { canh: [a.seat ? (a.role === 1 || a.role === 3 ? 'ban' : this.dangNgoi(a) ? 'ngoi' : 'dung') : 'di'] });
        if (P.who === 'npc' && P.age > 13 && !c.hoiduong && c.base.mood !== 'buc') { const g = c.g === undefined ? (c.g = this.env.guide ? this.env.guide(a.x, a.z) : null) : c.g; if (g) add('m_duong', 2.4, { v: { place: this.ten(g) } }); }
        if (P.who === 'npc' && fam >= 1 && !E.ten) add('m_ten', 4);
        if (fam >= 1 && E.con && E.con[1] < C.day) { const k = this.conCua(c, E.con[0]); if (k) add('m_con', 3.6, { v: { con: k.minh, hoicon: k.hoi } }); }
        if (E.noi && E.noi[1] < C.day && C.day - E.noi[1] < 5 && DI[E.noi[0]]) add('m_noi', 3, { canh: [E.noi[0]] });
        if (P.who === 'npc' && fam >= 1) add('m_chuyen', 2.4); const q = this.canKhen(a, P); add(q, 1.3); if (c.base.mood === 'buc' || c.base.mood === 'buon') { if (!/^buc_[^#]/.test(c.lid)) add('m_sao', 4); } else if (P.who === 'npc') add('m_troi', 1.1);
        if ((fam >= 1 || c.n >= 2) && P.who === 'npc') { if (this.mai(a)) add('m_mai', 2); if (this.lat(a)) add('m_lat', 1.2); }
      }
    }
    L.sort((p, q) => q.w - p.w); c.picks = [...L.slice(0, 2), bye()];
  }
  dangNgoi(a) { return /^(sit|tea)/.test(a.clip || 'sit'); }
  canKhen(a, P) { return a.role === 1 || a.role === 3 || a.vendor ? 'm_khen_hang' : a.hat && !a.kid ? 'm_khen_non' : P.age >= 65 ? 'm_khen_gia' : 'm_khen'; }
  // đứa con (hoặc người nhà) đã kể: nhãn từ phía bố mẹ và từ phía Minh
  conCua(c, ref) { if (CON[ref]) return { me: CON[ref], minh: CON[ref], hoi: ['', CON[ref][2]] }; const q = bio(ref); if (!q) return null; const ten = q.age < 13 && q.goi ? q.goi : q.name; return { b: q, me: [`${q.fem ? (q.age < 18 ? 'con bé' : 'cái') : 'thằng'} ${ten}`, ten], minh: [nhac(MINH, c.P, { age: q.age, sex: q.fem ? 'nu' : 'nam', org: q.que, name: ten }), ten], hoi: ['', `How’s ${ten}`] }; }

  // Minh chọn một nút
  choose(c, id) {
    const k = c.picks.find((q) => q.id === id); if (!k || c.end) return c; const { a, P, E, fam } = c, C = this.clock; c.me = k.line; c.used.add(id); c.cho = null; c.at = C.play; if (c.n >= 1 && !k.bye && P.id[0] !== 'v') { this.so.set(P.id, E); E.ghi = 1; }
    if (id !== 'm_bye') this.mem.meet(P.id, 0.08);
    if (id === 'm_bye') { this.bye(c); return c; }
    const S = (act, extra, src) => this.say(c, act, extra, src);
    switch (id) {
      case 'm_lam': case 'm_tay_lam': { const [act, v, canh] = this.lam(a, P); const nghe = (a.role === 1 || a.role === 3 || a.vendor || a.act === 'quet') && this.r() < 0.4 && S('viec', {}, ['nghe', P.job]); if (!nghe && !S(act, { v, canh }, ['trip', a.act || 'seat', act])) S('dung', {}, ['trip']); const T = a.trip; if (T && ['cho', 'an', 'tra'].includes(T.act)) E.noi = [T.act, C.day]; break; }
      case 'm_duong': { const g = c.g; c.hoiduong = true; if (g && !this.biet(P, g)) { S('duong_khong', {}, ['khong']); break; } const w = this.loi(this.env.me(), this.env.face(), g); c.chi = { g, ...w }; if (P.trait.includes('noi_nhieu') && !this.dung.has('duong_24') && this.r() < 0.35 && S('duong', { only: ['duong_24'], v: { place: this.ten(g) } })) c.line = [`${c.line[0]} ${hoa(w.text[0])}.`, `${c.line[1]} ${hoa(w.text[1])}.`]; else S('duong_loi', { v: { place: this.ten(g), duong: w.text }, canh: w.canh }, ['duong', g.id, w.dir]); this.mem.learn(P.id, 'hoi_duong', { w: 0.7, x: g.id }); E.toi = null; if (this.env.onGuide) this.env.onGuide(g, P); break; }
      case 'm_toi': E.toi = c.toi; S('toi_roi', {}, ['fact', 'hoi_duong']); break;
      case 'm_chuatoi': S('chua_toi', {}, ['fact', 'hoi_duong']); { const g = this.env.place(c.toi); if (g && this.env.onGuide) this.env.onGuide(g, P); } break;
      case 'm_xinloi': S('tha'); c.hon = null; this.mem.like(P.id, 0.2); { const r = this.mem.get(P.id); if (r) for (const f of r.facts) if (['coi', 'bat_nuoc', 'suyt', 'va'].includes(f.k)) f.w *= 0.45; } if (this.env.onSorry) this.env.onSorry(a); break;
      case 'm_gidau': S('cam_on_lai'); c.hon = null; break;
      case 'm_ten': S('ten', { v: { ten: P.name } }, ['ten']); E.ten = 1; c.cho = 'm_la'; c.max = Math.max(c.max, c.n + 1); break;
      case 'm_la': S('ten_nho', {}, ['ten']); E.biet = 1; break;
      case 'm_khen_hang': S('khen_hang'); this.mem.like(P.id, 0.05); break; case 'm_khen_gia': S('khen_gia'); this.mem.like(P.id, 0.05); break; case 'm_khen_non': S('khen_non'); this.mem.like(P.id, 0.05); break;
      case 'm_khen': S('khen'); this.mem.like(P.id, 0.05); break; case 'm_tay_khen': S('tay_khen'); this.mem.like(P.id, 0.1); break;
      case 'm_troi': S('troi', {}, ['troi']) || S('nghe'); break;
      case 'm_sao': { const e = (this.env.saw ? this.env.saw(P.id, 240) : []).find((q) => this.L[`buc_${VIEC[q.type]}`]); if (e) { if (e.who === 'minh') c.hon = 'loi'; S(`buc_${VIEC[e.type]}${e.who === 'minh' ? '_minh' : ''}`, {}, ['event', e.type]); } else S('buc_', {}, ['mood']); break; }
      case 'm_con': { const q = this.conCua(c, E.con[0]), d = q && q.b && this.dang(q.b); E.con[1] = C.day; if (d) S('con', { v: { con: q.me, dang: d } }, ['kin', q.b.id]); else S(!q.b && P.has.includes('con_xa') ? 'con_xa' : 'nha', {}, ['kin']); break; }
      case 'm_chuyen': { const kid = P.con.find((q) => q.b), d = kid && !E.con && this.dang(kid.b); if (d) { const q = this.conCua(c, kid.b.id); if (S('con_ke', { v: { con: q.me, con2: [q.me[0], `${kid.fem ? 'daughter' : 'son'} ${q.me[1]}`], dang: d, tuoi: [soChu(kid.age), `${kid.age}`] } }, ['kin', kid.b.id])) { E.con = [kid.b.id, C.day]; break; } } const o = (P.has.includes('con') && !E.con && this.r() < 0.6 && S('khoe', {}, ['nha'])) || (this.r() < 0.35 && P.org !== 'tay' && S('que', {}, ['que'])) || S('than', {}, ['than']) || S('troi', {}, ['troi']); if (o && o.act === 'que') E.que = 1; if (o && KHOE[o.id] && !E.con) E.con = [KHOE[o.id], C.day]; break; }
      case 'm_noi': { const k = E.noi[0]; E.noi = null; S(this.L[`noi_${k}`] ? `noi_${k}` : 'noi_', {}, ['noi', k]); break; }
      case 'm_mai': { const m = this.mai(a); if (m === 'nghi') S('mai_nghi', {}, ['mai', 'nghi']); else if (m === 'qua') S('mai_qua', {}, ['mai', 'qua']); else if (m.seat) { S('mai_co', { v: { gio: gio(m.h) } }, ['mai', m.h]); E.hen = [C.day + 1, (m.h + m.h1) / 2]; } else { S('mai_di', { v: { gio: gio(m.h), viec: DI[m.act], viec2: viec2(m.act) }, canh: Math.abs(m.h - C.h) < 0.75 ? ['gio_nay'] : [] }, ['mai', m.h]); E.hen = [C.day + 1, m.h]; } break; }
      case 'm_lat': { const m = this.lat(a); if (m === 'ranh' || !m) S('ranh', {}, ['lat']); else S('chieu', { v: { gio: gio(m.h), viec: DI[m.act], viec2: viec2(m.act) } }, ['lat', m.h]); break; }
      case 'm_an': S(/Chưa/.test(k.line[0]) ? 'nghe_doi' : 'nghe'); break; case 'm_cuoc': S(/Chưa/.test(k.line[0]) ? 'nghe_ngheo' : 'nghe'); break;
      case 'm_thang': case 'm_trai': case 'm_phai': case 'm_sau': { const dung = `m_${this.dirOf(this.env.me(), this.env.face(), c.tim)}` === id; S(dung ? 'tay_dung' : 'tay_sai', {}, ['chiduong', dung]); if (dung) this.mem.like(P.id, 0.2); c.dung = dung; c.tim = null; c.max = c.n; if (this.env.onHelp) this.env.onHelp(a, dung); break; }
      default: S('nghe');
    }
    if (fam === 0 && this.env.canh) this.env.canh(c); this.next(c); return c;
  }
  // chỗ này người ấy có biết đường không: dân phố thì biết; người tỉnh khác mới gặp thì có khi chịu
  biet(P, g) { if (P.who !== 'npc' || P.job === 'khach') return false; if (P.id[0] === 'v') return P.org === 'hn'; return P.org === 'hn' || hash(bio(P.id).s, g.x | 0) < 0.72; }
  bye(c) {
    const { a, P } = c; c.end = true; c.picks = []; if (P.who === 'tay') { this.say(c, 'tay_bye'); return; } if (P.who === 'be') { this.say(c, a.seat || a.mate ? 'bye_dung' : 'bye_di', { v: { viec: this.viec(a) } }, ['trip', a.act]); return; }
    if (a.seat) { this.say(c, this.full && this.r() < 0.4 && !this.dung.has('bye_02') ? 'bye' : 'bye_ngoi', { canh: this.dangNgoi(a) ? ['ngoi'] : [] }, ['bye']) || this.say(c, 'bye_dung'); return; } const w = this.viec(a); if (!w || !this.say(c, 'bye_di', { v: { viec: w } }, ['trip', a.act])) this.say(c, 'bye_dung');
  }

  // ----- buông lời: một câu một người nói bâng quơ, hoặc phản ứng với việc vừa xảy ra -----
  bark(a, act, extra = {}) { if (!a.b) return null; const P = this.person(a), fam = this.fam(a.b.id), E = this.so.get(a.b.id), base = this.base(a, P, fam); if (P.who === 'tay' && !['coi', 'nuoc', 'chup'].includes(extra.ev)) return null; const pair = this.pair(P, fam, E ? { pair: E.pair } : null, base); if (NGHE_Q.has(act) && !(a.role === 1 || a.role === 3 || a.vendor)) return null; const o = chon(this.L, P.who === 'tay' ? 'tay' : act, P, MINH, { ...base, pair, ...extra }, this.r); if (extra.ev && o && P.who === 'tay' && !this.L.tay.find((q) => q.id === o.id).if.ev) return null; return o && o.line; }
  // hai người nói chuyện với nhau: vài câu có thật (trời, điều cùng thấy, tin nghe được). Trả về [[ai, câu]]
  cap(A, B) {
    const P = this.person(A), Q = this.person(B); if (P.who !== 'npc' || Q.who !== 'npc') return null; const vc = A.mate === B || B.mate === A, fam = vc ? 3 : 2, out = [], w = (a, b, body, act, extra) => { const o = chon(this.L, act, a, b, { ...this.base(body, a, fam), role: undefined, canh: [this.dangNgoi(body) ? 'uong' : '', ...(this.env.cay && this.env.cay(body) ? ['cay'] : [])], ...extra }, this.r); if (o) out.push([body, o.line, o.id]); return o; };
    const t = this.thay(P.id); if (t && this.r() < 0.7) { w(P, Q, A, t[0], {}); const cung = (this.env.saw ? this.env.saw(Q.id, 200) : []).some((e) => e.type === t[1]); w(Q, P, B, cung ? 'phu_thay' : 'phu_khong', {}); return out; }
    const H = this.env.heard ? this.env.heard(P.id) : null, tin = H && H.find((q) => (q.src || q.tu) && q.to && q.to !== Q.id && q.to !== P.id && /^[dqvs]:/.test(q.src || q.tu) && /^[dqvs]:/.test(q.to) && ['giup', 'nuoc', 'tra'].includes(VIEC[q.k || q.type])); if (tin) { const nm = (id) => { const x = bio(id); return nhac(P, Q, { age: x.age, sex: x.fem ? 'nu' : 'nam', org: x.que, name: x.name }); }; if (w(P, Q, A, 'ke_nguoi', { canh: [VIEC[tin.k || tin.type]], v: { ai: nm(tin.src || tin.tu), ai2: nm(tin.to) } })) { w(Q, P, B, 'phu', {}); return out; } }
    const dap = (x, y, body) => w(x, y, body, out[out.length - 1][1][0].endsWith('?') ? 'phu_hoi' : 'phu', {}); if (this.r() < 0.6 || !w(P, Q, A, 'than', {})) w(P, Q, A, 'troi', {}); if (!out.length) return null; dap(Q, P, B); if (this.r() < 0.55) { const n = out.length; w(Q, P, B, this.r() < 0.5 ? 'than' : 'troi', {}); if (out.length > n) dap(P, Q, A); } return out;
  }

  // ----- cho sổ người quen: hay gặp lúc nào, mai có ra không, nhớ gì về nhau -----
  ai(E) { return bio(E.id, E.g || null); } // người trong sổ, dựng lại đúng cả sau khi tải lại trang (người ở ghế có lý lịch theo chỗ ngồi, giữ trong E.g)
  hay(E) {
    const b = this.ai(E), { h, day, dow } = this.clock, k = E.id[0], out = { luc: null, mai: null, gio: E.h };
    if (E.s) { const [role, h0, h1] = E.s, S = [0, 1, 2, 3, 4, 5, 6].map((i) => shift(b, day + i, role, h0, h1)).filter(Boolean), m = shift(b, day + 1, role, h0, h1), n = shift(b, day, role, h0, h1); if (S.length) { const a = S.reduce((t, q) => t + q[0], 0) / S.length, c = S.reduce((t, q) => t + q[1], 0) / S.length; out.luc = role !== 1 && role !== 3 && c - a > 7 ? ['cả ngày hay thấy ngồi đấy', 'around there most of the day'] : [`thường ngồi đấy từ ${gio(a)[0]} đến ${gio(c)[0]}`, `usually there from ${gio(a)[1]} to ${gio(c)[1]}`]; out.gio = (a + c) / 2; } out.mai = n && h < n[1] - 0.5 ? (h > n[0] ? ['đang ở đấy', 'there right now'] : [`hôm nay ra lúc ${gio(n[0])[0]}`, `in today from ${gio(n[0])[1]}`]) : m ? [`mai ra lúc ${gio(m[0])[0]}`, `in tomorrow from ${gio(m[0])[1]}`] : ['mai nghỉ', 'off tomorrow']; return out; }
    if (k === 'q') { out.luc = [`ngày nào tầm ${gio(E.h)[0]} cũng qua đấy`, `passes by every day around ${gio(E.h)[1]}`]; return out; }
    if (k === 's') { out.luc = [`hay ngồi đấy tầm ${gio(E.h)[0]}`, `often there around ${gio(E.h)[1]}`]; return out; }
    if (k !== 'd' || E.id.endsWith(':m') || !E.act || !DI[E.act]) return out; let n = 0, s = 0, mai = null, nay = null; for (let i = 0; i < 7; i++) { const t = plan(b, day + i, (dow + i) % 7).filter((q) => q.act === E.act).sort((p, q) => Math.abs(p.h0 - E.h) - Math.abs(q.h0 - E.h))[0]; if (!t) continue; n++; s += t.h0; if (i === 0) nay = t; if (i === 1) mai = t; }
    if (n) { const a = gio(s / n); out.gio = s / n; out.luc = n >= 6 ? [`ngày nào tầm ${a[0]} cũng ${DI[E.act][0]}`, `${DI[E.act][1]} around ${a[1]}, every day`] : [`hay ${DI[E.act][0]} tầm ${a[0]}, tuần độ ${soChu(n)} hôm`, `${DI[E.act][1]} around ${a[1]}, ${n} ${n > 1 ? 'days' : 'day'} a week or so`]; } out.mai = nay && nay.h0 > h + 0.2 ? [`hôm nay lúc ${gio(nay.h0)[0]}`, `today at ${gio(nay.h0)[1]}`] : mai ? [`mai lúc ${gio(mai.h0)[0]}`, `tomorrow at ${gio(mai.h0)[1]}`] : null; return out;
  }
  nhoGi(E) {
    const out = [], b = this.ai(E), T = { giup: { ro: ['Nhớ lần Minh đỡ một tay.', 'Remembers Minh lending a hand.'], mang: ['Nhớ mang máng là Minh có giúp.', 'Half remembers some help from Minh.'], ke: ['Nghe người ta kể Minh hay giúp.', 'Has heard that Minh helps people.'] }, tra: { ro: ['Nhớ Minh đã trả lại đồ.', 'Remembers Minh bringing back what was lost.'], ke: ['Nghe kể chuyện Minh trả đồ.', 'Heard about Minh returning something.'] }, nuoc: { ro: ['Chưa quên lần bị Minh té nước.', 'Hasn’t forgotten being splashed by Minh.'], mang: ['Hình như có lần bị té nước.', 'Thinks Minh may have splashed them once.'] }, coi: { ro: ['Nhớ cái còi xe của Minh.', 'Remembers Minh’s horn.'] }, suyt: { ro: ['Nhớ lần Minh lướt sát quá.', 'Remembers Minh riding too close.'] }, chup: { ro: ['Biết Minh có chụp ảnh mình.', 'Knows Minh took their picture.'] } };
    for (const q of this.nhoVe(E.id)) { if (q.tag === 'hoi_duong') { const g = !out.duong && this.env.place(q.f.x); if (g) { out.duong = 1; const n = this.ten(g); out.push([`Đã chỉ đường ra ${n[0]}.`, `Gave directions to ${n[1]}.`]); } continue; } const t = T[q.tag] && T[q.tag][q.tone]; if (t) out.push(t); }
    if (E.con) { const k = E.con[0]; if (CON[k]) out.push(k === 'con' ? ['Có kể chuyện con cái.', 'Talks about the kids.'] : [`Có ${CON[k][0]}.`, `Has a ${CON[k][1].replace('your ', '')}.`]); else { const q = bio(k), n = q.age < 13 && q.goi ? q.goi : q.name; out.push([`Có ${q.fem ? 'con gái' : 'con trai'} tên ${n}, ${soChu(q.age)} tuổi.`, `Has a ${q.fem ? 'daughter' : 'son'} called ${n}, ${q.age}.`]); } }
    if (E.que && QUE[b.que]) out.push(QUE[b.que]); if (E.biet) out.push(['Biết tên Minh.', 'Knows Minh by name.']); return out;
  }

  // ----- gọi người ấy là gì -----
  // chưa biết tên: gọi theo cái nhìn thấy được (tuổi, việc đang làm, phố). Biết rồi: vai kèm tên. Trả về [vi, en]
  label(a, P = this.person(a), pho = false) {
    const E = this.so.get(P.id), p = pho ? tenPho(this.street(a.x, a.z)) : null, tail = p ? [` ${p[0]}`, ` on ${p[1]}`] : ['', '']; if (E && E.ten) { const n = P.who === 'tay' || Math.abs(P.age - MINH.age) < 3 ? P.name : nhac(MINH, MINH, P); return [hoa(n), hoa(n)]; }
    return nhin(P, a, a.seat ? this.env.venue(a) : null).map((s, i) => s + tail[i]);
  }
}
// tả một người lạ bằng cái nhìn thấy: "bà hàng nước", "chú sửa xe", "cô gái đang đi bộ", "ông khách Tây"
export function nhin(P, a, v) {
  const nu = P.sex === 'nu', A = P.age, vai = A < 13 ? (nu ? 'cô bé' : 'cậu bé') : A < 18 ? (nu ? 'cô học trò' : 'cậu học trò') : A < 30 ? (nu ? 'cô gái' : 'cậu thanh niên') : xung(MINH, P, { fam: 1 }).you, eng = A < 13 ? (nu ? 'little girl' : 'little boy') : A < 18 ? (nu ? 'schoolgirl' : 'schoolboy') : A < 30 ? (nu ? 'young woman' : 'young man') : A < 60 ? (nu ? 'woman' : 'man') : nu ? 'old lady' : 'old man', nghe = A < 30 ? (nu ? 'cô' : 'anh') : vai;
  if (P.who === 'tay') return [`${nu ? 'chị' : 'anh'} khách Tây`, `${nu ? 'woman' : 'man'} from abroad`]; const k = v && v.kind;
  if (a.role === 1) return [`${nghe} hàng nước`, 'tea seller']; if (a.role === 3) { const T = { an: ['bán hàng ăn', 'food stall keeper'], caphe: ['hàng cà phê', 'café keeper'], bia: ['quán bia', 'bia hơi keeper'], suaxe: ['sửa xe', 'bike mender'], cattoc: ['cắt tóc', 'pavement barber'], vai: ['hàng vải', 'fabric seller'], taphoa: ['tạp hoá', 'corner shopkeeper'], long: ['hàng đèn lồng', 'lantern seller'], trada: ['hàng nước', 'tea seller'] }[k] || ['trông cửa hàng', 'shopkeeper']; return [`${nghe} ${T[0]}`, T[1]]; }
  if (a.vendor) return [`${nghe} hàng rong`, 'street vendor']; if (a.act === 'quet') return [`${nghe} quét phố`, 'street sweeper'];
  const lam = a.seat ? (/^(sit|tea)/.test(a.clip || 'sit') ? (k === 'an' ? ['ngồi ăn', 'eating here'] : ['ngồi quán', 'at the stall']) : ['đứng trước cửa', 'by the door']) : ['đi ngang', 'passing by']; return [`${vai} ${lam[0]}`, `${eng} ${lam[1]}`];
}
