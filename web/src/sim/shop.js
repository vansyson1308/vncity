// Quán xá. Mỗi quán là một chỗ làm ăn: có chủ (hôm nay có tới không là do lịch của chính người ấy), có thực đơn, có kho vơi theo giờ (shop-stock.js), có khách ra vào (shop-khach.js),
// biết mình đã uống gì, còn thiếu bao nhiêu, đã giúp việc gì (shop-viec.js). Quán ở xa không tốn gì: mọi thứ đều tính lại được từ giờ đồng hồ.
//   sim.by.shop.at(x, z)      quán ở chỗ ấy ("so" của quán) hoặc null · near(x, z, r) → [{ q, d }]
//   sim.by.shop.stock(q)      { mo, vi, chu, mon: [{ k, ten, gia, con, het }], da, ve } · buy(q, món) mua trả tiền ngay
import { hash, clamp } from '../core/util.js';
import { CS } from '../world/data.js';
import { STALL } from '../story/frames.js';
import { T, lang, money } from '../ui/i18n.js';
import { EV, VENUE } from './kinds.js';
import { GOODS, KIND, OPT, menu } from './shop-goods.js';
import { Troi, con, can, chuyen, ngan } from './shop-stock.js';
import { noi, nghin, xung } from './shop-lines.js';
import { Viec } from './shop-viec.js';
import { Khach } from './shop-khach.js';
import { Do } from './shop-do.js';
import { Menu } from './shop-ui.js';

for (const [k, v] of Object.entries({ mua_hang: { r: 6, v: 0.08, a: 0.05, nho: 0.1 }, nghi_ban: { r: 0, v: 0, a: 0, nho: 0.2 }, tra_tien: { r: 0, v: 0, a: 0, nho: 0 } })) if (!EV[k]) EV[k] = v; // mua_hang: mình vừa gọi món ở một quán · nghi_ban: quán dọn hàng, nghỉ · tra_tien: mình vừa trả tiền lúc đứng dậy, chủ quán đưa đúng (tales.js nghe để kể chuyện trả thừa, trả thiếu)
const pick = (q) => q[lang() === 'en' ? 1 : 0];
export const FACE = { ba: '👵', ong: '👴', bac: '🧓', co: '👩‍🦱', chu: '👨‍🦳', chi: '👩', anh: '👨' };
const MOI = { trada: ['Ngồi uống nước', 'Sit down for tea'], an: ['Ngồi ăn', 'Sit down to eat'], caphe: ['Ngồi uống cà phê', 'Sit down for coffee'], bia: ['Ngồi uống bia, uống nước', 'Sit down for a drink'], taphoa: ['Ghé tạp hoá', 'Corner shop'], vai: ['Xem hàng vải', 'Look at the fabrics'], long: ['Xem đèn lồng', 'Look at the lanterns'], hang: ['Xem hàng', 'Browse the shop'], suaxe: ['Nhờ sửa xe', 'Bike repair'], cattoc: ['Cắt tóc', 'Get a haircut'] };
const DONG = { nghi: ['Hôm nay quán nghỉ', 'Closed today'], som: ['Quán chưa mở', 'Not open yet'], muon: ['Quán đóng cửa rồi', 'Closed for the night'], mua: ['Mưa, quán dọn rồi', 'Packed up for the rain'] };
const KE = { nghi: ['Bàn ghế còn đấy mà không thấy ai. Chắc hôm nay nghỉ, mai quay lại xem.', 'The stools are here but nobody is. Must be a day off. Try tomorrow.'], muon: ['Muộn rồi, quán đã dọn.', 'Too late, they’ve packed up.'], mua: ['Mưa thế này thì chẳng ai ngồi. Tạnh là lại bày ra thôi.', 'Nobody sits out in this. They’ll set up again once it stops.'] };
const RONG = 78, NGOI = [[-0.95, 0.1, 1.5], [-0.42, 0.72, 2.7], [0.38, 0.75, -2.8], [0.98, 0.42, -1.9]]; // bốn ghế quanh hàng nước, như world/gen/life.js bày
const hh = (t) => { const m = ((Math.round(t / 5) * 5) % 1440 + 1440) % 1440; return `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`; };

export class Shop {
  constructor() { this.name = 'shop'; this.sim = null; this.troi = new Troi(); this.ghi = new Map(); this.so = new WeakMap(); this.gan = []; this.t = 0; this.ses = null; this.tui = { o: 0, ao_mua: 0, qua: [] }; this.xe = {}; this.uot = 0; this.toc = -99; this.say = 0; this.offer = []; this.thua = null; this.ui = null; this.dv = null; this.viec = new Viec(this); this.khach = new Khach(this); this.do = new Do(this); this.dan = {}; }
  start(sim) {
    this.sim = sim; const g = sim.g; if (!g.player || !g.player.sit) return; // chạy trong Node thì chỉ có phần tính
    const cu = g.player.onStand; g.player.onStand = () => { if (cu) cu(); this.dungDay(); };
    const tim = g.crowd.freeSeat.bind(g.crowd); g.crowd.freeSeat = (v, a) => { const s = this.ses && this.ses.ghe.s; if (!s || !v.seats.includes(s)) return tim(v, a); const r = s.role; s.role = 9; const o = tim(v, a); s.role = r; return o; }; // ghế mình đang ngồi thì khách mới tới không chọn
    if (g.story && g.story.pins) { const pins = g.story.pins.bind(g.story); g.story.pins = () => { const o = pins(); for (const p of this.viec.pins()) o.unshift(p); return o; }; } // la bàn chỉ chỗ đang nhờ mang đồ tới
    g.crowd.cua = (x, z) => { for (const e of this.gan) { const s = e.q.ghe; if (s && !e.q.K.ngoai && Math.abs(s.x - x) + Math.abs(s.z - z) < 0.1) return e.q.cua; } return null; }; // chủ quán có nhà ngay sau lưng thì ra từ cửa ấy
    this.do.start(sim);
  }
  // ----- sổ của một quán: phần đứng yên, tính một lần -----
  q(v) {
    if (!v) return null; if (v.v && v.id) return v; let q = this.so.get(v); if (q) return q; const K = KIND[v.kind]; if (!K) return null; const c = Math.cos(v.yaw), s = Math.sin(v.yaw), out = (lx, lz) => [v.x + lx * c + lz * s, v.z - lx * s + lz * c];
    q = { v, id: `${v.kind}:${Math.round(v.x * 10)}:${Math.round(v.z * 10)}`, kind: v.kind, K, seed: v.seed | 0, x: v.x, z: v.z, yaw: v.yaw, out }; q.truyen = Math.hypot(v.x - STALL.x, v.z - STALL.z) < 5; // quán bà ở Hàng Bè thuộc về truyện, không đụng vào
    q.ghe = v.seats.find((e) => e.role === 1 || (e.role === 3)) || null; q.cu = q.ghe ? null : K.ngoi ? null : v.seats.find((e) => e.role === 2) || null; // chủ có chỗ ngồi riêng; không thì cụ trong nhà ngồi trông hàng
    // quán không ghi chỗ của chủ: chủ đứng ngay cửa, chọn khe trống giữa hai bàn, tránh cả hàng nước bày sát bên
    { let bx = 0, bd = -1; const ghe = v.seats.concat(this.ben(v)); for (const lx of [0, 0.72, -0.72, 1.45, -1.45]) { let d = 9; for (const e of ghe) { const ax = (e.x - v.x) * c - (e.z - v.z) * s, az = (e.x - v.x) * s + (e.z - v.z) * c; d = Math.min(d, Math.hypot(ax - lx, az - 0.3)); } if (d - Math.abs(lx) * 0.08 > bd) { bd = d - Math.abs(lx) * 0.08; bx = lx; } } const [x, z] = out(bx, 0.32); q.cua = { x, z, yaw: v.yaw, role: 3, h0: K.h[0], h1: K.h[1] }; }
    this.so.set(v, q); return q;
  }
  ben(v) { const C = this.sim && this.sim.life && this.sim.life.chunks, out = []; if (!C) return out; const b = this.sim.g.world.bounds, cx = Math.floor((v.x - b.x0) / CS), cz = Math.floor((v.z - b.z0) / CS); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const c = C.get((cx + i) * 1000 + cz + j); if (c && c.venues) for (const o of c.venues) if (o !== v && Math.hypot(o.x - v.x, o.z - v.z) < 6) out.push(o, ...o.seats); } return out; }
  cuaAi(a, chac = false) { const W = this.cuaCu || (this.cuaCu = new WeakMap()); let q = W.get(a); if (q === undefined) { q = null; if (a.role === 1 || a.role === 3) for (const e of this.near(a.x, a.z, 5)) if (this.mo(e.q).pid === a.pid) { q = e.q; break; } W.set(a, q); } return q || (chac ? null : this.at(a.x, a.z)); } // hai quán sát vách thì người bán thuộc về quán mình trông, không phải quán gần chỗ đứng nhất
  at(x, z, r = 3.4) { const v = this.sim.life.venueAt(x, z, r), q = v && this.q(v); return q && !q.truyen ? q : null; }
  near(x, z, r = 40) { const out = [], b = this.sim.g.world.bounds, cx = Math.floor((x - b.x0) / CS), cz = Math.floor((z - b.z0) / CS), n = Math.ceil(r / CS), C = this.sim.life.chunks; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const c = C && C.get((cx + i) * 1000 + cz + j); if (c && c.venues) for (const v of c.venues) { const d = Math.hypot(v.x - x, v.z - z); if (d > r) continue; const q = this.q(v); if (q && !q.truyen) out.push({ q, d }); } } return out.sort((p, o) => p.d - o.d); }
  // ----- mở cửa chưa? vì sao chưa? ai đứng bán? -----
  mo(q) {
    q = this.q(q); const C = this.sim.clock, L = this.sim.life, h = C.h < 4 ? C.h + 24 : C.h, hoi = (e) => { const S = L.sitter(e.x, e.z, e.role, e.h0, e.h1); return S && { b: S.b, pid: S.b.id, h0: S.h0, h1: S.h1, at: e }; };
    let S = q.ghe ? hoi(q.ghe) : (q.cu && hoi(q.cu)) || hoi(q.cua); if (q.cu && S && S.at === q.cu && (h < S.h0 || h > S.h1)) S = hoi(q.cua) || S; if (!S) return { mo: false, vi: 'nghi', b: null };
    S.mo = h >= S.h0 && h <= S.h1; S.vi = S.mo ? null : h < S.h0 ? 'som' : 'muon'; if (S.mo && q.K.ngoai && C.rain > 0.2 && this.hoMai(S.at)) { S.mo = false; S.vi = 'mua'; } if (S.mo && S.at !== q.cua && !q.K.ngoai && C.rain > 0.2 && this.hoMai(S.at)) S.at = q.cua; /* mưa hắt thì chủ quán lùi vào cửa đứng bán */ return S;
  }
  hoMai(p) { const F = this.sim.g.fields; return !!F && F.shelter(p.x, p.z) < 0.9; }
  chuQuan(q, S = null) { S = S || this.mo(q); return S.b ? this.sim.g.crowd.folk.find((f) => f.pid === S.pid) || null : null; } // người bằng xương bằng thịt, nếu đang ở đây
  // ----- kho và giá -----
  r(q, tao = false) { let r = this.ghi.get(q.id); if (!r && tao) { r = { d: -1, n: 0, mon: null, no: 0, moi: 0, giup: 0, thua: -99, xin: -99, noD: -1, a: {} }; this.ghi.set(q.id, r); if (this.ghi.size > 70) this.tia(); } return r || null; }
  tia() { let w = null, ws = 1e9; for (const [id, r] of this.ghi) { const s = r.n + r.giup * 4 + (r.no ? 6 : 0) + (r.d - this.sim.clock.day) * 0.2; if (s < ws && !(this.ses && this.ses.q.id === id)) { ws = s; w = id; } } if (w) this.ghi.delete(w); }
  con1(q, k) { const P = ngan(q.kind, k); if (!P) return Infinity; const r = this.r(q); return con(P, q.seed ^ Math.round(q.x * 10), this.sim.clock.t, this.troi, r && r.a[k]); }
  het1(q, k) { const P = ngan(q.kind, k), r = this.r(q); return P ? can(P, q.seed ^ Math.round(q.x * 10), this.sim.clock.t, this.troi, r && r.a[k]) : null; }
  ve1(q, k) { const P = ngan(q.kind, k); return P ? chuyen(P, q.seed ^ Math.round(q.x * 10), this.sim.clock.t) : null; }
  // lấy ra (n > 0) hoặc thêm vào (n < 0). Lấy quá số còn thì không lấy gì, trả về false: kho không bao giờ âm
  lay(q, k, n = 1) { const P = ngan(q.kind, k); if (!P) return true; const s = this.con1(q, k); if (n > 0 && s < n) return false; this.r(q, true).a[k] = { t: this.sim.clock.t, s: clamp(s - n, 0, P.cap) }; return true; }
  gia(q, k) {
    const g = GOODS[k], r = this.r(q); let p = g.p; if (p >= 20000) p += Math.round(((hash(q.seed, 400) - 0.5) * 0.2 * p) / 1000) * 1000; if ((k === 'o' || k === 'ao_mua') && this.sim.clock.rain > 0.2) p = Math.round((p * 1.2) / 1000) * 1000; // mưa thì ô với áo mưa đắt lên một chút
    if (r && p >= 20000 && (r.giup > 0 || r.n >= 6)) p -= Math.max(1000, Math.round((p * 0.08) / 1000) * 1000); return p;
  }
  thucDon(q) { const C = this.sim.clock, daHet = q.kind === 'trada' && this.con1(q, 'da') < 1; return menu(q.kind, q.seed, C.h, C.cold > 0.45, { da: daHet }); }
  stock(q) {
    q = this.q(q); if (!q) return null; const S = this.mo(q), P = ngan(q.kind, 'da'), V = this.ve1(q, 'da');
    return { q, mo: S.mo, vi: S.vi || null, chu: S.b || null, gio: S.b ? [S.h0, S.h1] : null, mon: this.thucDon(q).map((k) => { const G = GOODS[k], n = G.kho ? this.con1(q, G.kho) : Infinity; return { k, ten: G.n, gia: this.gia(q, k), con: n === Infinity ? null : Math.floor(n), het: n < 1 }; }), da: P ? { con: this.con1(q, 'da'), cap: P.cap, can: this.het1(q, 'da'), ve: V.sau } : null };
  }
  // mua đứng: trả tiền ngay, hàng ra khỏi kho thật. { ok, gia, vi: 'dong' | 'khong' | 'het' | 'tien' }
  buy(q, k) { q = this.q(q); const G = GOODS[k]; if (!q || !this.mo(q).mo) return { ok: false, vi: 'dong' }; if (!G || !this.thucDon(q).includes(k)) return { ok: false, vi: 'khong' }; if (G.kho && this.con1(q, G.kho) < 1) return { ok: false, vi: 'het' }; const p = this.gia(q, k); if (!this.sim.pay(-p)) return { ok: false, vi: 'tien', gia: p }; if (G.kho) this.lay(q, G.kho); return { ok: true, gia: p }; }

  // ----- lời -----
  ten(S) { return S && S.b ? pick([xung(S.b).vi, xung(S.b).en]) : ''; }
  ai(q, S) { const quen = S.b && this.sim.memory.level(S.pid) >= 2, X = S.b ? xung(S.b) : null; return !X ? pick([VENUE[q.kind].vi, VENUE[q.kind].en]) : quen ? `${this.ten(S)} ${S.b.name.split(' ').pop()}` : pick([X.vi, X.en]) + (lang() === 'en' ? '' : ` ${VENUE[q.kind].vi.replace(/^(quán|hàng|chỗ|cửa) /, (m) => (m === 'quán ' ? 'hàng ' : m === 'chỗ ' ? '' : m))}`); }
  // người đang bán chỗ Minh ngồi: { ten, mat, me, you }, để chuyện vặt và chuyện phố nói đúng miệng người ấy. Không rõ ai thì là bà hàng nước
  nguoiKe() { const s = this.ses, tea = this.sim.g.G.tea, q = s ? s.q : tea ? this.at(tea.x, tea.z, 4.5) : null, S = s ? { b: s.b, pid: s.pid } : q && this.mo(q); if (!q || !S.b) return { ten: T('tea_who'), mat: FACE.ba, me: 'bà', you: 'cháu' }; const X = xung(S.b); return { ten: this.ai(q, S), mat: FACE[X.k], me: X.b, you: X.c }; }
  hetDa() { return this.sim.clock.heat > 0.6 ? 'het_da' : 'het_da_mat'; }
  loi(q, S, k, v = {}, sec = 5) { if (!S.b) return ''; const s = pick(noi(k, S.b, v, this.sim.clock.day)); if (this.ui && this.ui.on && this.ses && this.ses.q === q) return s; const a = this.chuQuan(q, S), g = this.sim.g; if (a && !g.story.busy && Math.hypot(a.x - g.player.pos.x, a.z - g.player.pos.z) < 7 && Math.cos(Math.atan2(a.x - g.camera.position.x, a.z - g.camera.position.z) - g.cam.yaw - Math.PI) > 0.8) { this.sim.say(a, s, sec); return s; } g.hud.toast(s, sec, this.ai(q, S), FACE[xung(S.b).k], true); return s; }
  ke(s, sec = 5) { this.sim.g.hud.toast(pick(s), sec, T('guide'), '🧓'); }
  monTen(k, dan) { const n = GOODS[k].n, o = dan && (GOODS[k].tuy || []).includes(dan) && OPT[dan]; return [o ? `${n[0]} ${o[0]}` : n[0], !o ? n[1] : dan === 'nhat' ? `${o[1]} ${n[1]}` : `${n[1]}, ${o[1]}`]; } // lời dặn cũ mà món không còn nhận (bản lưu trước) thì thôi không nhắc

  // ----- lại gần, bấm E -----
  offers() {
    const O = this.offer; O.length = 0; const g = this.sim.g, P = g.player; if (!P || g.story.busy || g.G.photo) return O; const x = P.pos.x, z = P.pos.z;
    if (this.ui && this.ui.on) { O.push(this._me || (this._me = { d: 0, pri: 6, text: '', act: () => this.ui.first() })); return O; }
    if (this.thua && this.ganQuan(this.thua.q, x, z, 5)) { O.push(this.thua); return O; }
    if (this.viec.offers(O, x, z)) return O;
    if (this.ses) { const s = this.ses; if (!s.goi && !s.mon && !this.dv) { s.them = s.them || { d: 0.5, pri: 2, text: pick(['Gọi thêm', 'Order more']), act: () => this.mo1(s.q) }; O.push(s.them); } return O; }
    if (this.dv || this.viec.dang('trong')) return O; const bike = P.mode === 'bike'; if (Math.abs(P.speed) > (bike ? 0.6 : 1.6)) return O;
    for (const e of this.gan) { const q = e.q; if (bike && q.kind !== 'taphoa' && q.kind !== 'suaxe') continue; const S = e.S, d = this.cach(q, S, x, z); if (d > (bike ? 4.4 : 2.5)) continue; const key = `${S.mo}${S.vi}${lang()}`; if (e.key !== key) { e.key = key; const f = S.at || q.ghe || q.cua, n = this.chuQuan(q, S); e.o = { id: `quan:${q.x | 0},${q.z | 0}`, kind: `quan_${q.kind}`, at: { x: n ? n.x : f.x, y: this.sim.g.nav.groundY(f.x, f.z, P.y) + (n && !/^(sit|tea)/.test(n.clip || '') ? 1.95 : 1.4), z: n ? n.z : f.z }, d, pri: S.mo ? 0 : -1, text: pick(S.mo ? MOI[q.kind] : DONG[S.vi]), act: () => this.vao(q) }; } e.o.d = d; if (!S.mo && !(q.kind === 'trada' || q.kind === 'cattoc' || q.K.ngoi)) continue; O.push(e.o); }
    return O;
  }
  cach(q, S, x, z) { const f = S.at || q.ghe || q.cua, [ax, az] = q._t || (q._t = q.out(0, q.K.ngoi ? 1.6 : 1.1)); return Math.min(Math.hypot(f.x - x, f.z - z), Math.hypot(ax - x, az - z)); }
  ganQuan(q, x, z, r) { return this.cach(q, this.mo(q), x, z) < r; }
  // các ghế trống thật của quán: ghế có tên trong sổ mà hôm nay vắng người, rồi tới những ghế thừa quanh bàn
  gheTrong(q) {
    const C = this.sim.g.crowd, v = q.v, P = this.sim.g.player.pos, out = [], ban = (x, z) => C.all.some((f) => (f.seat || f.sat || f.spot) && (f.x - x) ** 2 + (f.z - z) ** 2 < 0.2); let n = 0;
    for (const s of v.seats) if (!s.role && (s.pose === 1 || s.pose === 2 || s.pose === 13)) { n++; if (!ban(s.x, s.z) && !C.people.some((a) => a.spot && a.spot.x === s.x && a.spot.z === s.z)) out.push({ x: s.x, z: s.z, yaw: s.yaw, s }); }
    for (const e of q.them || (q.them = this.gheThua(q))) { n++; if (!ban(e.x, e.z)) out.push(e); }
    out.sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z)); out.tong = n; return out;
  }
  gheThua(q) {
    const v = q.v, s = q.seed, out = [], co = (x, z) => v.seats.some((e) => Math.hypot(e.x - x, e.z - z) < 0.15);
    if (q.kind === 'trada') { for (const [sx, sz, a] of NGOI) { if (hash(s + sx * 7, 66) > 0.85) continue; const [x, z] = q.out(sx, 1.2 + sz); if (!co(x, z)) out.push({ x, z, yaw: v.yaw + a }); } return out; }
    if (q.kind === 'cattoc' || !q.K.ngoi) return out;
    // bàn thứ mấy: thử từng giả thiết rồi đối chiếu với giờ của khách đã ghi (life.js băm cùng một số cho cả ghế lẫn giờ)
    const C = Math.cos(v.yaw), S = Math.sin(v.yaw), G = [[-0.52, 0, Math.PI / 2], [0.52, 0, -Math.PI / 2], [0, 0.55, Math.PI], [0, -0.52, 0]], xong = new Set();
    for (const e of v.seats) { if (e.role === 3 || e.role === 1) continue; const lx = (e.x - v.x) * C - (e.z - v.z) * S, lz = (e.x - v.x) * S + (e.z - v.z) * C; for (let n = 1; n <= 3; n++) for (let t = 0; t < n; t++) { const tx = (t - (n - 1) / 2) * 1.45, st = s * 5 + t * 17, g = G.find((k) => Math.abs(tx + k[0] - lx) < 0.04 && Math.abs(1.05 + k[1] - lz) < 0.04); if (!g || xong.has(tx)) continue; const h = hash(st + g[0] * 3 + g[1] * 5, 4), w = [6.2, 10.8, 17.2, 17, 7]; if (!w.some((h0) => Math.abs(h0 + h * 2 - e.h0) < 1e-4)) continue; xong.add(tx); for (const [sx, sz, a] of G) { if (hash(st + sx * 3 + sz * 5, 4) > 0.85) continue; const [x, z] = q.out(tx + sx, 1.05 + sz); if (!co(x, z)) out.push({ x, z, yaw: v.yaw + a }); } } }
    return out;
  }
  vao(q) {
    const S = this.mo(q); if (!S.mo) { if (S.vi === 'som') return this.ke([`${VENUE[q.kind].vi[0].toUpperCase()}${VENUE[q.kind].vi.slice(1)} này chừng ${hh(S.h0 * 60)} mới mở.`, `This ${VENUE[q.kind].en} opens around ${hh(S.h0 * 60)}.`]); return this.ke(KE[S.vi]); }
    if (!q.K.ngoi) return this.mo1(q); const L = this.gheTrong(q); if (!L.length) { if (q.kind === 'cattoc') return this.loi(q, S, 'ban'); if (q.kind === 'trada') { const [x, z] = q.out(1.5, 1.5); return this.ngoi(q, { x, z, yaw: q.yaw - 1.2, gia: 1 }, 'ke'); } // hàng nước thì lúc nào cũng kê thêm được một cái ghế nhựa
      return this.mo1(q, 'mang'); } this.ngoi(q, L[0], L.length === 1 && L.tong > 1);
  }
  ngoi(q, e, cuoi = false) {
    const g = this.sim.g, P = g.player, S = this.mo(q); P.sit(e.x, e.z, e.yaw, g.stoolMesh); g.stoolMesh.visible = this.thieuGhe(e); g.cam.yaw = e.yaw + Math.PI + 0.5; g.cam.pitch = Math.max(g.cam.pitch, 0.16); g.G.tea = { t: q.kind === 'trada' ? 34 : 1e9, x: e.x, z: e.z, quan: q.id }; g.audio.click(); g.hud.hideCard();
    this.ses = { q, ghe: e, pid: S.pid, b: S.b, bill: 0, ly: 0, goi: null, mon: null, t0: this.sim.clock.t, vang: null }; if (e.s) { const k = this.sim.life.sitter(e.s.x, e.s.z, e.s.role, e.s.h0, e.s.h1); if (k && !g.crowd.away.has(k.b.id)) { g.crowd.away.add(k.b.id); this.ses.vang = k.b.id; } } // khách quen của ghế này hôm nay ngồi chỗ khác
    this.mo1(q, cuoi === 'ke' ? 'ke' : cuoi ? 'cuoi' : null);
  }
  thieuGhe(e) { const P = this.sim.by.props, l = P && P.near ? P.near(e.x, e.z, 0.4) : null; return !(Array.isArray(l) && l.some((o) => (o.kind === 'ghe' || o.k === 'ghe') && Math.hypot(o.x - e.x, o.z - e.z) <= 0.3)); }
  // chào một câu theo đúng những gì chủ quán biết về mình, rồi mở thực đơn
  chao(q, S, vi) {
    const C = this.sim.clock, r = this.r(q, true), lan = r.d !== C.day, quen = r.n > 0 && r.mon, cach = C.day - r.d, v = quen ? { mon: this.monTen(r.mon[0], r.mon[1]) } : {}; const a = this.chuQuan(q, S); this.sim.memory.meet(S.pid, 0.35); if (lan) { r.n++; r.d = C.day; }
    if (a) this.sim.react(a, { t: 2.2, look: this.sim.g.player.pos, turn: false }, this.sim.bus.emit('chao', { x: q.x, z: q.z, who: 'minh', to: S.pid, mag: 0.4, ngoi: !!q.K.ngoi })); // khách ngồi xuống thì việc gì cũng bỏ đấy mà ngẩng lên
    if (vi === 'mang') return ['mang']; if (r.no > 0) return [r.noD === C.day ? 'no_nay' : 'no', { tien: nghin(r.no) }]; if (this.uot > 0.5 && C.rain > 0.05) return ['uot']; if (r.moi > 0 && q.K.ngoi && lan) return quen && this.ban1(q, r.mon[0]) ? ['quen_moi', v] : ['moi_lai'];
    if (q.kind === 'trada' && this.con1(q, 'da') < 1 && C.cold < 0.45) return [this.hetDa()]; if (q.kind === 'bia' && this.con1(q, 'bom') < 1) return ['het_bom'];
    if (lan && quen && q.K.ngoi && GOODS[r.mon[0]] && this.thucDon(q).includes(r.mon[0])) return [cach >= 4 ? 'lau' : 'quen', v]; if (lan && r.n > 1 && q.K.ngoi && vi !== 'ke') return ['lai']; if (this.toc >= C.day - 1 && q.kind !== 'cattoc' && r.n > 1) return ['toc']; if (!lan && q.K.ngoi && r.n) return ['ngoi']; if (vi === 'ke') return ['ke_ghe']; if (vi === 'cuoi' && q.kind === 'trada') return ['moi_cuoi']; return [q.kind === 'trada' && C.cold > 0.45 ? 'moi_trada_ret' : `moi_${q.kind}`];
  }
  uiOn() { if (!this.ui && typeof document !== 'undefined') this.ui = new Menu(() => !this.sim.g.hud.modal); return this.ui; }
  mo1(q, vi = null, line = null) { // mở thực đơn. line: câu đã chọn sẵn
    const S = this.mo(q); if (!S.b) return; const ui = this.uiOn(); if (!ui) return; const [k, v] = line || this.chao(q, S, vi), st = this.stock(q), r = this.r(q, true), dan = this.dan[q.id] || (this.dan[q.id] = r.mon && r.mon[1] ? { [r.mon[1]]: 1 } : {}), ngon = r.mon && st.mon.find((m) => m.k === r.mon[0] && !m.het), C = this.sim.clock; if (this.ses) this.ses.them = null;
    if (!this.ses && q.K.ngoi) st.mon = st.mon.filter((m) => GOODS[m.k].tay); // hết chỗ thì chỉ bán thứ cầm đi được
    const mon = ngon && st.mon.includes(ngon) ? [ngon, ...st.mon.filter((m) => m !== ngon)] : st.mon, items = mon.map((m) => { const G = GOODS[m.k], quen = m === ngon && q.K.ngoi, ve = G.kho && this.ve1(q, G.kho); return { ten: pick(quen ? this.monTen(m.k, this.danCho(q, m.k)) : G.n).replace(/^./, (c) => c.toUpperCase()), gia: r.moi > 0 && q.K.ngoi && m.gia <= 20000 && !m.het ? pick(['mời', 'free']) : money(m.gia), het: m.het, nhat: quen, phu: m.het ? (G.kho === 'da' ? pick([`hết đá, chừng ${hh(ve.sau)} đá về`, `no ice till about ${hh(ve.sau)}`]) : pick(['vừa hết', 'just ran out'])) : m.con !== null && m.con <= 5 ? pick([`còn ${m.con}`, `${m.con} left`]) : quen ? pick(['như mọi khi', 'the usual']) : '', fn: () => this.goi(q, m.k) }; });
    if (r.no > 0) items.unshift({ ten: pick(r.noD === C.day ? ['Trả tiền lúc nãy', 'Settle up'] : ['Trả tiền hôm nọ', 'Settle up']), gia: money(r.no), nhat: true, fn: () => this.traNo(q) }); if (this.tui.qua.length && q.K.ngoi) items.push({ ten: pick([`Biếu ${xung(S.b).g} ${GOODS[this.tui.qua[0]].n[0]}`, `Give the ${GOODS[this.tui.qua[0]].n[1]}`]), fn: () => this.bieu(q) });
    const dung = new Set(mon.flatMap((m) => (m.het ? [] : GOODS[m.k].tuy || []))), chips = q.K.opt.filter((o) => dung.has(o)).map((o) => ({ ten: pick(OPT[o]), on: !!dan[o], fn: () => { const on = !dan[o]; for (const x in dan) delete dan[x]; if (on) dan[o] = 1; this.mo1(q, null, [k, v]); } }));
    if (this._me) this._me.text = ''; ui.open({ who: this.ai(q, S), line: pick(noi(k, S.b, v, C.day)), items: items.slice(0, 5), dan: chips, thoi: pick(this.ses ? ['Ngồi chơi đã', 'Just sit for now'] : ['Thôi ạ', 'No, thanks']) }); ui.q = q;
  }
  ban1(q, k) { return this.thucDon(q).includes(k) && (!GOODS[k].kho || this.con1(q, GOODS[k].kho) >= 1); } // món ấy lúc này còn bán không: gọi tạm món khác vì hết hàng thì không đổi món quen
  danCho(q, k) { const d = this.dan[q.id] || {}, t = GOODS[k].tuy || []; return t.find((o) => d[o]) || null; }
  dong1() { if (this.ui) this.ui.close(); }

  // ----- gọi món -----
  goi(q, k) {
    const S = this.mo(q), G = GOODS[k], g = this.sim.g, r = this.r(q, true), s = this.ses; if (!S.mo) { this.dong1(); return; } const n = G.kho ? this.con1(q, G.kho) : Infinity; if (n < 1) return this.mo1(q, null, [G.kho === 'da' ? this.hetDa() : G.kho === 'bom' ? 'het_bom' : 'het', { mon: G.n }]);
    let p = this.gia(q, k), moi = false; if (q.K.ngoi && r.moi > 0 && p <= 20000) { p = 0; moi = true; } const no = s ? s.bill : 0, cho = p <= 10000 && r.no === 0 && no === 0;
    if (G.viec) return this.dichVu(q, k, p, S);
    if (g.passport.money < no + p && !(s && cho)) { g.hud.toast(T('g_poor'), 5); return; }
    if (!s && p && !this.sim.pay(-p)) return; if (G.kho) this.lay(q, G.kho); if (moi) r.moi--; const dan = this.danCho(q, k), e = this.sim.bus.emit('mua_hang', { x: q.x, z: q.z, who: 'minh', to: S.pid, mag: 0.5, mon: k }), a = this.chuQuan(q, S); this.dong1();
    if (G.an && !(r.mon && r.mon[0] !== k && !this.ban1(q, r.mon[0]))) { if (!r.mon || r.mon[0] === k) r.mon = [k, dan, (r.mon ? r.mon[2] : 0) + 1]; else if (r.mon[2] <= 1) r.mon = [k, dan, 1]; else r.mon[2]--; this.sim.memory.learn(S.pid, 'mon', { x: k, w: 0.7 }); }
    if (G.con) this.say = Math.min(Math.max(this.say, this.sim.clock.t) + 25, this.sim.clock.t + 60);
    if (!s) { if (p) g.audio.coin(); if (G.giu) { this.do.nhan(G.giu, k); this.loi(q, S, G.giu === 'o' ? 'ban_o' : 'ban_do'); } else { this.do.cam(k, G); this.loi(q, S, 'ban_do'); } if (a) this.sim.react(a, { t: 2.4, clip: this.tayLam(a), look: g.player.pos }, e); return; }
    s.bill += p; s.tong = (s.tong || 0) + 1; const lam = q.kind === 'trada' ? 3.4 : q.kind === 'bia' ? 3 : G.tay ? 5.5 : 6.5, ban = this.khach.ban(q); s.goi = { k, dan, t: lam + ban, lam, e, moi }; this.loi(q, S, ban > 1.5 ? 'ban' : q.kind === 'trada' || q.kind === 'bia' ? 'rot' : 'lam', {}, 4);
  }
  tayLam(a) { return a && /^sit|^tea$/.test(a.clip) ? 'sitwork' : 'work'; }
  bung(s) { // món tới tay
    const q = s.q, G = GOODS[s.goi.k], S = this.mo(q), k = s.goi.k; s.mon = { k, t: G.an, an: G.an, nhap: 0, n: 0 }; s.ly++; if (s.goi.moi) s.moi = true; s.goi = null; if (S.b) this.loi(q, S, 'dua', {}, 3.5); this.sim.g.audio.tone(2300, 0.12, 'sine', 0.07); this.do.dat(k, 1, this.matBan(s)); this.xin = 9;
  }
  matBan(s) { // chỗ đặt món trước mặt: mặt bàn cao 0,42, hàng nước thì mép quầy
    const e = s.ghe, q = s.q, sx = Math.sin(e.yaw), sz = Math.cos(e.yaw), y = this.sim.g.nav.groundY(e.x, e.z, 1), d = q.kind === 'trada' ? 0.42 : 0.4, c = Math.cos(e.yaw), x = e.x + sx * d + c * 0.12, z = e.z + sz * d - sx * 0.12; if (q.kind === 'trada') { const [ax, az] = q.out(0, 1.2), C = Math.cos(q.yaw), S = Math.sin(q.yaw), dx = e.x - ax, dz = e.z - az, lx = clamp((dx * C - dz * S) * 0.8, -0.4, 0.4), lz = clamp((dx * S + dz * C) * 0.8, -0.18, 0.18), [wx, wz] = q.out(lx, 1.2 + lz); return { x: wx, z: wz, y: y + 0.435, yaw: e.yaw }; } return { x, z, y: y + 0.432, yaw: e.yaw };
  }
  traNo(q) { const r = this.r(q, true), S = this.mo(q); if (!this.sim.pay(-r.no)) { this.sim.g.hud.toast(T('g_poor'), 5); return; } r.no = 0; this.sim.g.audio.coin(); this.sim.memory.like(S.pid, 0.08); this.sim.memory.learn(S.pid, 'song_phang', { w: 0.7 }); this.mo1(q, null, ['tra_no']); }
  bieu(q) { const S = this.mo(q), k = this.tui.qua.shift(), r = this.r(q, true); this.sim.memory.like(S.pid, r.bieu === this.sim.clock.day ? 0.02 : 0.15); r.bieu = this.sim.clock.day; this.sim.memory.learn(S.pid, 'qua', { x: k, w: 0.9 }); this.sim.bus.emit('giup', { x: q.x, z: q.z, who: 'minh', to: S.pid, mag: 0.6 }); this.mo1(q, null, ['bieu']); }
  // sửa xe, rửa xe, cắt tóc: chủ làm một lúc, xong rồi mới tính tiền
  dichVu(q, k, p, S) {
    const g = this.sim.g, P = g.player; if (g.passport.money < p) { g.hud.toast(T('g_poor'), 5); return; }
    if (q.kind === 'suaxe') { if (P.mode === 'bike') { const v = P.toggleBike(); if (v !== 'off') { g.hud.toast(T(v === 'fast' ? 'g_fast' : 'g_chat'), 4); return; } } const [x, z] = q.out(1.15, 1.9); if (Math.hypot(P.bikePos.x - P.pos.x, P.bikePos.z - P.pos.z) > 40) return this.mo1(q, null, ['khong_xe']); if (Math.hypot(P.bikePos.x - x, P.bikePos.z - z) > 2.6) { P.bikePos.x = x; P.bikePos.z = z; P.bikePos.yaw = q.yaw + 1.4; P.bikePos.y = undefined; } }
    this.dong1(); const e = this.sim.bus.emit('mua_hang', { x: q.x, z: q.z, who: 'minh', to: S.pid, mag: 0.5, mon: k }); this.dv = { q, k, p, t: GOODS[k].viec, S, e }; this.loi(q, S, 'lam', {}, 4);
  }
  xongViec() {
    const { q, k, p, S } = this.dv, C = this.sim.clock; this.dv = null; if (!this.sim.pay(-p)) return; this.sim.g.audio.coin(); if (k === 'cat_toc') this.toc = C.day; else { this.xe[k] = C.t; this.do.lop(); } this.loi(q, S, { bom: 'xong_bom', va: 'xong_va', rua: 'xong_rua', cat_toc: 'xong_cat' }[k], {}, 6);
  }
  // ----- đứng dậy: tính tiền -----
  dungDay() {
    const s = this.ses; if (!s) return; this.ses = null; const q = s.q, r = this.r(q, true), S = this.mo(q), g = this.sim.g; this.dong1(); if (s.vang) g.crowd.away.delete(s.vang); this.do.cat(); if (this.dv && this.dv.q === q) this.dv = null;
    if (s.goi) { if (GOODS[s.goi.k].kho) this.lay(q, GOODS[s.goi.k].kho, -1); s.bill = Math.max(0, s.bill - (s.goi.moi ? 0 : this.gia(q, s.goi.k))); if (s.goi.moi) r.moi++; } // chưa làm xong mà đã đứng lên thì thôi, không tính
    if (!S.b || !s.ly) return; const a = this.chuQuan(q, S); if (a) this.sim.react(a, { t: 2, look: g.player.pos }, null);
    if (s.bill <= 0) { if (s.moi) this.loi(q, S, 'tinh0'); return; }
    if (!this.sim.pay(-s.bill)) { r.no += s.bill; r.noD = this.sim.clock.day; this.loi(q, S, 'thieu', {}, 6); this.sim.memory.learn(S.pid, 'no', { x: r.no, w: 0.8 }); return; }
    g.audio.coin(); const bia = q.kind === 'bia' && this.say > this.sim.clock.t; this.loi(q, S, bia ? 'xe' : 'tinh', { tien: nghin(s.bill) }, 5);
    // bà đếm nhầm, trả thừa: một quán hoạ hoằn vài tuần mới có một lần
    const C = this.sim.clock; if (s.bill >= 5000 && C.day - r.thua > 14 && hash(q.seed ^ Math.imul(C.day + 5, 9973), 430) < 0.14) { r.thua = C.day; const x = hash(q.seed ^ C.day, 431) < 0.6 ? 5000 : 10000; this.sim.pay(x); this.thua = { q, x, t: 50, d: 0, pri: 4, text: pick([`Trả lại ${Math.round(x / 1000)} nghìn đưa thừa`, `Give back the extra ${Math.round(x / 1000)}k`]), act: () => this.traThua() }; this.ke([`Đếm lại thấy ${this.ai(q, S)} đưa thừa ${Math.round(x / 1000)} nghìn.`, `Counting the change, there’s ${Math.round(x / 1000)}k too much.`], 6); }
    else this.sim.bus.emit('tra_tien', { x: q.x, z: q.z, who: 'minh', to: S.pid, mag: 0.2 });
  }
  traThua() { const { q, x } = this.thua, S = this.mo(q); this.thua = null; if (!S.b || !this.sim.pay(-x)) return; this.sim.memory.like(S.pid, 0.2); this.sim.memory.learn(S.pid, 'tra_thua', { w: 0.9 }); const e = this.sim.bus.emit('tra_do', { x: q.x, z: q.z, who: 'minh', to: S.pid, mag: 0.8 }), a = this.chuQuan(q, S); if (a) this.sim.react(a, { t: 2.6, look: this.sim.g.player.pos, clip: 'talk' }, e); this.loi(q, S, 'thua', {}, 6); }

  // ----- mỗi khung -----
  update(dt, sim) {
    const g = sim.g, C = sim.clock, P = g.player; if (!P) return; this.troi.tick(C); const x = P.pos.x, z = P.pos.z;
    if ((this.t -= dt) <= 0) { this.t = 0.5; this.quet(x, z); }
    this.do.update(dt, x, z); this.viec.update(dt); this.khach.update(dt, x, z); if (this.thua && (this.thua.t -= dt) <= 0) this.thua = null;
    if (this.ui && this.ui.on && !this.ses && (!this.ui.q || !this.ganQuan(this.ui.q, x, z, 5))) this.dong1(); if (this.ui && this.ui.on && (g.hud.modal || g.G.photo || g.story.busy)) this.dong1();
    if (this.dv) { const v = this.dv, a = this.chuQuan(v.q, v.S); v.t -= dt; if (a && !(v.nhin > 0)) { v.nhin = 1.6; sim.react(a, { t: 2, clip: this.tayLam(a), look: v.q.kind === 'suaxe' ? P.bikePos : P.pos }, v.e); g.audio.noise(0.12, v.k === 'rua' ? 2400 : v.k === 'cat_toc' ? 5200 : 700, 2, 0.06); } v.nhin -= dt; if (v.t <= 0) this.xongViec(); else if (!this.ganQuan(v.q, x, z, 12)) this.dv = null; }
    const s = this.ses; if (!s) return; if (P.mode !== 'sit' || Math.hypot(x - s.ghe.x, z - s.ghe.z) > 0.8) { this.dungDay(); return; } const q = s.q, tea = g.G.tea; if (tea && q.kind !== 'trada' && tea.t < 1e8) tea.t = 1e9; // chuyện vặt của bà hàng nước chỉ có ở hàng nước
    if (g.story.busy) return; const nhay = Math.abs(C.t - (s.tt ?? C.t)) > 4; s.tt = C.t; // giờ nhảy trong lúc màn tối cũng tính
    if (nhay && s.mon) s.mon.t = 0; if (nhay && s.goi) s.goi.t = 0;
    if (s.goi) { const o = s.goi, a = this.chuQuan(q); o.t -= dt; if (a && o.t < o.lam && !o.dang) { o.dang = true; sim.react(a, { t: o.lam, clip: this.tayLam(a), look: P.pos, v: 0, pri: 3 }, o.e); g.audio.tone(1900, 0.05, 'triangle', 0.05); } if (o.t <= 0) this.bung(s); }
    else if (s.mon) this.do.nhap(dt, s);
    if ((s.xem = (s.xem || 0) - dt) <= 0 || nhay) { s.xem = 1; const S = this.mo(q); if (!S.mo) { s.dong = (s.dong || 0) + 1; if (s.dong === 1) { this.dong1(); this.loi(q, S.b ? S : { ...S, b: s.b }, S.vi === 'mua' ? 'dong_mua' : 'dong', {}, 6); } if (s.dong > 5 || nhay) { P.stand(); return; } } else s.dong = 0;
      if (nhay && S.mo && q.kind === 'trada' && s.hetDa && this.con1(q, 'da') >= 1) this.loi(q, S, 'da_ve', {}, 5); s.hetDa = q.kind === 'trada' && this.con1(q, 'da') < 1; }
    if (this.xin > 0 && !this.ui?.on && (this.xin -= dt) <= 0 && s.ly) this.viec.nho(q);
  }
  // hai nhịp mỗi giây: những quán quanh đây, ai đang mở, ai cần đứng ra cửa bán hàng, thùng đá nào còn bao nhiêu
  quet(x, z) {
    const g = this.sim.g, C = this.sim.clock, L = this.near(x, z, RONG), cu = new Map(this.gan.map((e) => [e.q, e])); this.gan = L.map((e) => { const o = cu.get(e.q) || e; o.d = e.d; o.S = this.mo(e.q); return o; });
    const cast = g.crowd.cast, max = g.quality.name === 'low' ? 3 : g.quality.name === 'medium' ? (this.sim.clock.rain > 0.2 ? 15 : 9) : 16, giu = new Set(); let n = 0; // chủ quán không có tên trong sổ ghế: đứng ở cửa, vào danh sách cast của actors/crowd.js
    for (const e of this.gan) { if (n >= max) break; const S = e.S; if (!S.mo || S.at !== e.q.cua) continue; const F = e.q.dien || (e.q.dien = { id: `quan:${e.q.id}`, x: e.q.cua.x, z: e.q.cua.z, yaw: e.q.yaw, clip: 'work', role: 3, stall: 'stall', look: { kid: false, quan: 1 } }); F.b = e.q.ghe || e.q.cu ? S.b : null; if (g.crowd.away.has(S.pid)) continue; giu.add(F); if (!cast.includes(F)) cast.push(F); n++; }
    for (let i = cast.length - 1; i >= 0; i--) if (cast[i].look && cast[i].look.quan && !cast[i].rieng && !giu.has(cast[i])) cast.splice(i, 1);
    // hết đá, đá về: báo lên bus cho ai cần biết (chuyện phố, thoại)
    for (const e of this.gan) { if (e.q.kind !== 'trada' || e.d > 45) continue; const s = this.con1(e.q, 'da'), het = s < 1; if (e.het !== undefined && e.S.mo && het !== e.het) this.sim.bus.emit(het ? 'het_hang' : 'giao_hang', { x: e.q.x, z: e.q.z, who: e.S.pid, mag: 0.6, mon: 'da' }); e.het = het; e.da = s; }
    this.do.quet(this.gan);
  }
  peek(q) { const s = this.stock(q), r = this.r(this.q(q)); return s && { mo: s.mo, vi: s.vi, chu: s.chu && s.chu.name, mon: s.mon.map((m) => `${m.ten[0]} ${m.gia / 1000}k ${m.con ?? ''}`), da: s.da, r }; }

  // ----- lưu: chỉ phần khác đi vì mình -----
  save() {
    const T = this.sim.clock.t, R = {}; for (const [id, r] of this.ghi) { const a = {}; let n = 0; for (const k in r.a) { const P = ngan(id.split(':')[0], k); if (P && T - r.a[k].t < 1440) { a[k] = [Math.round(r.a[k].t), +r.a[k].s.toFixed(1)]; n++; } } if (r.n || r.no || r.giup || n) R[id] = [r.d, r.n, r.mon, r.no + (this.ses && this.ses.q.id === id && this.ses.ly ? this.ses.bill : 0), r.moi, r.giup, r.thua, r.xin, n ? a : 0, this.ses && this.ses.q.id === id && this.ses.bill ? this.sim.clock.day : r.noD ?? -1]; }
    return { r: R, tr: this.troi.save(), tui: [this.tui.o, this.tui.ao_mua, this.tui.qua], xe: this.xe, toc: this.toc, dem: this.viec.dem };
  }
  load(v) {
    if (!v || typeof v !== 'object') return; this.ghi.clear(); for (const id in v.r || {}) { const [d, n, mon, no, moi, giup, thua, xin, a, noD] = v.r[id], A = {}; if (a) for (const k in a) if (a[k][1] >= 0) A[k] = { t: a[k][0], s: a[k][1] }; this.ghi.set(id, { d, n, mon: mon && GOODS[mon[0]] ? mon : null, no: Math.max(0, no || 0), moi: moi || 0, giup: giup || 0, thua: thua ?? -99, xin: xin ?? -99, noD: noD ?? -1, a: A }); }
    this.troi.load(v.tr); if (v.tui) this.tui = { o: v.tui[0] || 0, ao_mua: v.tui[1] || 0, qua: (v.tui[2] || []).filter((k) => GOODS[k]) }; this.xe = v.xe || {}; this.toc = v.toc ?? -99; if (v.dem) this.viec.dem = v.dem;
  }
  reset() { this.ghi.clear(); this.troi = new Troi(); this.tui = { o: 0, ao_mua: 0, qua: [] }; this.xe = {}; this.toc = -99; this.thua = null; this.viec.huy(); this.viec.dem = [-1, 0]; this.dan = {}; }
}
