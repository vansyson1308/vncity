// Việc vặt hàng quán nhờ, sinh ra từ chuyện đang có thật: hết đá thì xin quán bên, người trong nhà gọi suất ăn thì mang hộ, bà vào lấy phích thì trông hàng.
// Không nhận cũng chẳng sao. Mỗi quán một ngày nhiều nhất một việc, cả phố bốn việc; công xá chỉ bằng cốc nước tới một phần bữa ăn, không ai làm giàu bằng cách này.
import { hash } from '../core/util.js';
import { CS } from '../world/data.js';
import { lang } from '../ui/i18n.js';
import { VENUE } from './kinds.js';
import { bio } from './bio.js';
import { GOODS, buoi } from './shop-goods.js';
import { noi, xung, nghin } from './shop-lines.js';
import { MINH, nhac } from './address.js';
const pick = (q) => q[lang() === 'en' ? 1 : 0], MAX = 4;

export class Viec {
  constructor(shop) { this.s = shop; this.cur = null; this.dem = [-1, 0]; this.nguoi = null; }
  get sim() { return this.s.sim; }
  dang(k) { return !!this.cur && this.cur.k === k; }
  // có việc gì cần nhờ không? (hàm chỉ đọc) Trả về { k, ... } hoặc null
  can(q) {
    const s = this.s, C = this.sim.clock, r = s.r(q), S = s.mo(q); if (this.cur || !S.mo || !r || r.xin === C.day || (this.dem[0] === C.day && this.dem[1] >= MAX)) return null; const day = Math.imul(C.day + 13, 6151);
    if (q.kind === 'trada' && C.cold < 0.45 && s.con1(q, 'da') < 1 && s.ve1(q, 'da').sau - C.t > 25) { const p = s.near(q.x, q.z, 230).find((e) => e.q !== q && (e.q.kind === 'trada' || e.q.kind === 'caphe') && e.d > 12 && s.mo(e.q).mo && s.con1(e.q, 'da') > 30); if (p) return { k: 'da', den: p.q }; }
    if (q.kind === 'an' && ['sang', 'trua', 'toi'].includes(buoi(C.h)) && hash(q.seed ^ day, 440) < 0.45) { const nha = this.khachNha(q); if (nha) return { k: 'giao', nha }; }
    if (q.kind === 'trada' && r.n >= 2 && hash(q.seed ^ day, 441) < 0.4 && this.cuaGan(q)) return { k: 'trong' };
    return null;
  }
  // người có thật ở gần, đang ở nhà lúc này: dân của ô phố, không có chuyến ra ngoài nào đang diễn ra
  khachNha(q) {
    const L = this.sim.life, b = this.sim.g.world.bounds, C = this.sim.clock, cx = Math.floor((q.x - b.x0) / CS), cz = Math.floor((q.z - b.z0) / CS), c = L.cell(cx, cz); if (!c || !c.n) return null; const r0 = (hash(q.seed ^ C.day, 442) * c.n) | 0;
    for (let i = 0; i < c.n; i++) { const id = `d:${cx}:${cz}:${(r0 + i) % c.n}`, B = bio(id); if (B.kid || L.active.has(id) || L.ledger.has(id) || c.trips.some((t) => t.b.id === id && C.h > t.h0 - 0.2 && C.h < t.h1 + 0.1)) continue; const h = L.home(B, c), d = Math.hypot(h.x - q.x, h.z - q.z); if (d > 25 && d < 130) return { id, b: B, ...h }; } return null;
  }
  cuaGan(q) { const L = this.sim.life, b = this.sim.g.world.bounds, c = L.cell(Math.floor((q.x - b.x0) / CS), Math.floor((q.z - b.z0) / CS)); if (!c) return null; let best = null, bd = 1e9; for (let i = 0; i < c.doors.length; i += 5) { const d = Math.hypot(c.doors[i] - q.x, c.doors[i + 1] - q.z); if (d > 9 && d < 32 && d < bd) { bd = d; best = { x: c.doors[i], z: c.doors[i + 1], yaw: c.doors[i + 2], cua: true }; } } return best; }
  // chủ quán mở lời
  nho(q) {
    const w = this.can(q), s = this.s, S = s.mo(q), ui = s.uiOn(); if (!w || !ui || !S.b) return false; const X = this.ten(w), v = w.k === 'da' ? { ai: X } : w.k === 'giao' ? { ai: X, mon: GOODS[this.mon(q)].n } : {}, xua = xung(S.b);
    ui.open({ who: s.ai(q, S), line: pick(noi(`nho_${w.k}`, S.b, v, this.sim.clock.day)), items: [{ ten: pick([`Để ${xua.m} giúp`, 'Sure, I’ll do it']), nhat: true, fn: () => this.nhan(q, w) }, { ten: pick([`Hôm nay ${xua.m} bận mất rồi`, 'Sorry, not today']), fn: () => { s.r(q, true).xin = this.sim.clock.day; s.dong1(); s.loi(q, S, 'thoi', {}, 3); } }], thoi: pick(['Để xem đã', 'Let me think']) }); ui.q = q; return true;
  }
  mon(q) { return this.s.thucDon(q).find((k) => GOODS[k].an && !GOODS[k].tay && this.s.con1(q, GOODS[k].kho) >= 1) || this.s.thucDon(q)[0]; }
  ten(w) { if (w.k === 'da') { const V = VENUE[w.den.kind]; return [w.den.kind === 'trada' ? 'quán nước' : V.vi, V.en]; } if (w.k === 'giao') { const b = w.nha.b, ten = b.name.split(' ').pop(); return [nhac(MINH, MINH, { age: b.age, sex: b.fem ? 'nu' : 'nam', org: b.que, name: ten }), `${xung(b).en} ${ten}`]; } return ['', '']; }
  nhan(q, w) {
    const s = this.s, C = this.sim.clock, S = s.mo(q), r = s.r(q, true); r.xin = C.day; if (this.dem[0] !== C.day) this.dem = [C.day, 0]; this.dem[1]++; s.dong1(); this.cur = { ...w, q, pid: S.pid, b: S.b, buoc: 0, t: 0, nong: 1 };
    if (w.k === 'giao') { this.cur.mon = this.mon(q); if (GOODS[this.cur.mon].kho) s.lay(q, GOODS[this.cur.mon].kho); s.do.xach('tui_com', 1); s.ke([`Mang sang nhà ${this.ten(w)[0]}, theo mũi tên trên la bàn.`, `Take it to ${this.ten(w)[1]}. The compass shows the way.`], 6); this.dung(); }
    else if (w.k === 'da') { s.ke([`Sang ${this.ten(w)[0]} xin đá, cách đây chừng ${Math.round(Math.hypot(w.den.x - q.x, w.den.z - q.z) / 10) * 10} m.`, `Fetch ice from the ${this.ten(w)[1]}, about ${Math.round(Math.hypot(w.den.x - q.x, w.den.z - q.z) / 10) * 10} m away.`], 6); this.dung(); }
    else this.diVao();
  }
  dung() { const P = this.sim.g.player; if (P.mode === 'sit') P.stand(); }
  // trông hàng: bà đứng dậy đi bộ vào một cửa gần đó, lát sau từ cửa ấy đi ra, về lại ghế. Người thật đi thật, không biến mất tại chỗ.
  diVao() {
    const w = this.cur, L = this.sim.life, C = this.sim.g.crowd, f = this.s.chuQuan(w.q), to = this.cuaGan(w.q), R = f && to && L.legsOf({ x: f.x, z: f.z }, to, 200); w.pose = f ? f.clip : 'sitwork'; w.han = 26; w.cua = to; if (!R || C.people.length > C.max * 1.6) return; const i = C.folk.indexOf(f); if (i < 0) return;
    C.away.add(w.pid); C.folk.splice(i, 1); w.di = this.buoc1(f, R, { x: f.x, z: f.z }, to); w.han = Math.min(60, 2 * R.len / w.di.trip.v + 9);
  }
  buoc1(a, R, from, to) { const L = this.sim.life, C = this.sim.g.crowd, T = { b: a.b, id: a.pid, legs: R.legs, len: R.len, side0: R.side0, side1: R.side1, v: L.speed(a.b) * 1.1, act: 'viec', i: 0, day: this.sim.clock.day, h1: 99, one: true, from, to, s: 0, dir: 1, wait: 0 }, o = L.pointAt(T, 0, []), leg = R.legs[0]; Object.assign(a, { trip: T, act: T.act, v: T.v, hand: T.side0 * leg.dir, off: 0.9, mid: 0.3, path: leg.path, s: o[5], dir: leg.dir, idle: false, seat: false, sat: false, gone: false, clip: 'stand', dist: 0, pause: 0.4, vendor: false, id: undefined }); a.lat = C.laneOf(a, leg.path, a.dir); L.active.set(a.pid, a); C.people.push(a); return a; }
  veGhe() { const w = this.cur, L = this.sim.life, C = this.sim.g.crowd; if (C.people.some((p) => p.pid === w.pid && !p.sat)) { w.han = Math.max(w.han, 0); return; } /* bà còn đang trên đường vào nhà thì đợi bà vào hẳn đã */ const e = w.q.ghe, R = w.cua && L.legsOf(w.cua, e, 200); w.ve = true; C.away.delete(w.pid); if (!R || !w.di) { C.folkT = 0; C.quick = true; return; } const a = C.embody(w.b, e.role); a.kid = false; if (a.scale < 0.8) a.scale = 0.9; a.x = w.cua.x; a.z = w.cua.z; a.yaw = w.cua.yaw; w.di = this.buoc1(a, R, w.cua, { x: e.x, z: e.z, yaw: e.yaw, pose: e.pose, sit: true }); }

  // ----- phím E trong lúc đang làm hộ -----
  offers(O, x, z) {
    const w = this.cur, s = this.s; if (!w) return false; const mk = (text, act, d = 1) => { if (!w.o || w.o.text !== text) w.o = { d, pri: 4, text, act }; O.push(w.o); return true; };
    if (w.k === 'da') { if (w.buoc === 0 && s.ganQuan(w.den, x, z, 3)) return mk(pick(['Xin ít đá', 'Ask for some ice']), () => this.xinDa()); if (w.buoc === 1 && s.ganQuan(w.q, x, z, 3)) return mk(pick(['Đưa đá', 'Hand over the ice']), () => this.xong()); }
    if (w.k === 'giao' && !w.buoc && Math.hypot(w.nha.x - x, w.nha.z - z) < 3.2) return mk(pick(['Gọi cửa', 'Call at the door']), () => this.goiCua()); return false;
  }
  xinDa() { const w = this.cur, s = this.s, S = s.mo(w.den), a = s.chuQuan(w.den, S); if (!S.mo || !s.lay(w.den, 'da', 24)) { if (S.b) s.loi(w.den, S, 'khong_da'); this.huy(); return; } this.sim.memory.meet(S.pid, 0.2); if (a) this.sim.react(a, { t: 2.6, clip: s.tayLam(a), look: this.sim.g.player.pos }, null); w.buoc = 1; w.nong = 1; s.do.xach('xo_da', 1); s.loi(w.den, S, 'cho_da'); }
  goiCua() { // chủ nhà mở cửa bước ra, cầm lấy, rồi quay vào
    const w = this.cur, g = this.sim.g, n = w.nha, a = g.crowd.embody(n.b, 0), s = Math.sin(n.yaw), c = Math.cos(n.yaw), y = n.yaw; w.buoc = 1; Object.assign(a, { id: 'quan:nha', idle: true, seat: true, path: null, x: n.x - s * 0.9, z: n.z - c * 0.9, yaw: y, yaw0: y, clip: 'stand' }); g.crowd.folk.push(a); this.nguoi = { a, t: 0, x: n.x + s * 0.35, z: n.z + c * 0.35, x0: a.x, z0: a.z, w }; g.audio.noise(0.05, 500, 2, 0.3, 'bandpass'); g.audio.noise(0.05, 480, 2, 0.3, 'bandpass', 0.22);
  }
  // ----- mỗi khung -----
  update(dt) {
    const w = this.cur, s = this.s, g = this.sim.g; if (this.nguoi) this.nha1(dt); if (!w) return; if (g.story.busy) return; w.t += dt;
    if (w.k === 'da' && w.buoc === 1) { const n = Math.max(0.15, 1 - (w.t2 = (w.t2 || 0) + dt * (this.sim.clock.heat > 0.7 ? 1.25 : 0.8)) / 210); w.nong = n; s.do.xach('xo_da', n); }
    if (w.k === 'giao') { w.nong = Math.max(0, 1 - w.t / 200); if (w.buoc === 0) s.do.xach('tui_com', 1); }
    if (w.k === 'trong') { const P = g.player.pos; if (!s.ganQuan(w.q, P.x, P.z, 9)) w.xa = (w.xa || 0) + dt; w.han -= dt; if (!w.ve && w.han < (w.di ? w.di.trip.len / w.di.trip.v + 1 : 0)) this.veGhe(); const f = s.chuQuan(w.q) || g.crowd.people.find((p) => p.pid === w.pid && p.sat); if ((w.ve && f) || w.han < -25) { this.xong(); return; } return; }
    if ((w.t3 = (w.t3 || 0) + dt) > 2) { w.t3 = 0; if (!s.mo(w.q).mo || w.t > 900) { s.ke(['Quán dọn mất rồi, thôi để hôm khác.', 'They’ve packed up. Another day, then.']); this.huy(); } }
  }
  nha1(dt) {
    const n = this.nguoi, a = n.a, P = this.sim.g.player.pos; n.t += dt; const k = Math.min(1, n.t / 1.1), b = Math.max(0, Math.min(1, (n.t - 6.5) / 1.1)), e = k * (1 - b); a.x = n.x0 + (n.x - n.x0) * e; a.z = n.z0 + (n.z - n.z0) * e; a.yaw = a.yaw0 = b > 0 ? Math.atan2(n.x0 - n.x, n.z0 - n.z) : Math.atan2(P.x - a.x, P.z - a.z); if (!this.sim.g.crowd.folk.includes(a) && b < 1) this.sim.g.crowd.folk.push(a);
    if (n.t > 1.2 && !n.nhan) { n.nhan = true; a.clip = 'talk'; const w = n.w; this.s.do.xach(null); this.sim.g.hud.toast(pick(noi(w.nong > 0.35 ? 'nhan_giao' : 'nguoi_giao', a.b, {}, 0)), 5, pick(this.ten(w)), a.b.old ? (a.b.fem ? '👵' : '👴') : a.b.fem ? '👩' : '👨', true); this.sim.memory.meet(a.pid, 0.35); this.sim.memory.learn(a.pid, 'giao', { x: w.mon, w: 0.7 }); this.sim.bus.emit('giup', { x: n.x, z: n.z, who: 'minh', to: a.pid, mag: 0.5 }); }
    if (n.t > 5 && n.nhan && this.cur === n.w) { this.xong(); }
    if (b >= 1) { const F = this.sim.g.crowd.folk, i = F.indexOf(a); if (i >= 0) F.splice(i, 1); this.nguoi = null; }
  }
  xong() {
    const w = this.cur, s = this.s, sim = this.sim, q = w.q, r = s.r(q, true), S = s.mo(q); this.cur = null; s.do.xach(null); const bo = w.k === 'trong' && (w.xa || 0) > 12; if (!S.b) return;
    if (w.k === 'da') { s.lay(q, 'da', -Math.round(24 * w.nong)); if (w.nong > 0.35) r.moi++; } else if (w.k === 'trong' && !bo) r.moi++; else if (w.k === 'giao') sim.pay(10000), sim.g.audio.coin();
    if (!bo) { r.giup++; sim.memory.like(w.pid, 0.18); sim.memory.learn(w.pid, 'giup', { x: w.k, w: 0.95 }); const e = sim.bus.emit('giup', { x: q.x, z: q.z, who: 'minh', to: w.pid, mag: 0.8, viec: w.k }), a = s.chuQuan(q, S); if (a) sim.react(a, { t: 2.8, clip: 'talk', look: sim.g.player.pos }, e); }
    s.loi(q, S, w.k === 'da' ? (w.nong > 0.35 ? 'xong_da' : 'chay_da') : w.k === 'trong' ? (bo ? 'bo_trong' : 'xong_trong') : 'xong_giao', w.k === 'giao' ? { ai: this.ten(w), tien: nghin(10000) } : {}, 7);
  }
  huy() { const w = this.cur; if (w && w.k === 'trong' && this.sim.g.crowd) this.sim.g.crowd.away.delete(w.pid); this.cur = null; if (this.s.do) this.s.do.xach(null); }
  pins() { const w = this.cur; if (!w || w.k === 'trong') return []; const pin = (x, z, icon, name) => ({ x, z, icon, name, kind: 'quan', color: '#ffd23a', big: true, d: 0 }); if (w.k === 'giao') { if (w.buoc) return []; const t = this.ten(w); return [pin(w.nha.x, w.nha.z, '🥡', { vi: `Nhà ${t[0]}`, en: t[1] })]; } const d = w.buoc ? w.q : w.den; return [pin(...d.out(0, 1.4), '🧊', w.buoc ? { vi: 'Mang đá về', en: 'Bring the ice back' } : { vi: 'Xin đá', en: 'Fetch ice' })]; }
}
