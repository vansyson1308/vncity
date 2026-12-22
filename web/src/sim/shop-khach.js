// Nhịp khách của quán ngay trước mặt: ai vừa ngồi xuống thì gọi món, chủ làm rồi mang ra, uống xong đứng dậy thì trả tiền. Khách đông thì chủ dở tay, mình phải đợi thật.
// Khách quen ngồi lâu thì lát lại gọi thêm. Người đi ngang thấy còn chỗ thì rẽ vào ngồi một lúc rồi đi tiếp (chỉ khách qua đường, không kéo ai đang về nhà hay đi làm), và luôn chừa ít nhất một ghế.
// Chỉ theo dõi hai quán gần nhất trong 22 m; quán khác vẫn vơi hàng theo giờ trong shop-stock.js. Đường đi, tư thế ngồi vẫn do actors/crowd.js và sim/life.js lo.
import { hash } from '../core/util.js';
import { noi } from './shop-lines.js';

const motSuat = (q) => q.kind !== 'trada' && q.kind !== 'bia'; // hàng ăn, cà phê: một người một suất; trà đá với bia thì lát nữa gọi thêm

export class Khach {
  constructor(shop) { this.s = shop; this.m = new Map(); this.t = 0; this.re = []; this.n = 0; this.luc = new Map(); } // luc: ai gọi món lần cuối lúc nào, để đứng lên nhặt cái ghế rồi ngồi lại, hay mình đi một vòng quay về, thì không gọi lại suất nữa
  ban(q) { const k = this.m.get(q); return k ? k.hang.reduce((n, o) => n + o.t, 0) : 0; } // còn bao nhiêu giây nữa chủ mới rảnh tay
  update(dt, x, z) {
    const sim = this.s.sim, C = sim.g.crowd; if (sim.g.story.busy) return;
    if ((this.t -= dt) <= 0) {
      this.t = 0.4; let n = 0; const giu = new Set(); for (const e of this.s.gan) { if (n >= 2 || e.d > 22) break; if (!e.S.mo || !e.q.K.ngoi || e.q.kind === 'cattoc') continue; n++; giu.add(e.q); this.xem(e, C); this.moi(e, C); } for (const q of this.m.keys()) if (!giu.has(q)) this.m.delete(q); this.theo(C);
    }
    for (const [q, k] of this.m) { const o = k.hang[0]; if (!o) continue; if (!o.dang) { const a = this.s.chuQuan(q); if (a && a.re && a.re.clip && a.re.t > 0.2) continue; o.dang = true; if (a) sim.react(a, { t: o.t, clip: this.s.tayLam(a), look: o.a, v: 0 }, o.e); } o.t -= dt; if (o.t <= 0) { k.hang.shift(); const c = k.co.get(o.a.pid); if (c) this.hen(c, q); sim.react(o.a, { t: 2.5, clip: 'tea', look: o.a.re ? undefined : null }, o.e); } }
  }
  xem(e, C) {
    const q = e.q, sim = this.s.sim, k = this.m.get(q) || { co: new Map(), hang: [], moi: true }, gio = new Set(), P = sim.g.player.pos; this.m.set(q, k);
    for (const a of C.all) { if (!a.b || a.pid === e.S.pid || (a.x - q.x) ** 2 + (a.z - q.z) ** 2 > 20) continue; const ngoi = a.seat || a.sat || (a.spot && a.trip && a.trip.wait > 0 && a.trip.dir < 0); if (!ngoi || !q.v.seats.some((s) => a.spot && !a.seat ? s === a.spot || (s.x === a.spot.x && s.z === a.spot.z) : s.role !== 1 && s.role !== 3 && (s.x - a.x) ** 2 + (s.z - a.z) ** 2 < 0.2)) continue; gio.add(a.pid);
      if (!k.co.has(a.pid)) { const l = this.luc.get(a.pid); k.co.set(a.pid, { a, st: motSuat(q) && l !== undefined && sim.clock.play - l < 900 ? 'an' : 'cho', t: sim.clock.play + (k.moi ? 12 + 90 * hash(a.b.s, 451) : 1.5 + 3 * hash(a.b.s, 450)) }); continue; } const c = k.co.get(a.pid); c.a = a; c.di = 0;
      if (c.st === 'cho' && sim.clock.play > c.t) { c.st = 'goi'; c.no = true; if (this.luc.size > 400) this.luc.clear(); this.luc.set(a.pid, sim.clock.play); const ret = q.kind === 'trada' && sim.clock.cold > 0.45, het = q.kind === 'trada' && !ret && this.s.con1(q, 'da') < 1, cau = noi(ret ? 'goi_ret' : q.kind === 'trada' ? 'goi' : q.kind === 'bia' && c.n ? 'goi_bia_nua' : `goi_${q.kind}`, a.b, {}, sim.clock.day); if (cau[0] && !het && Math.hypot(P.x - a.x, P.z - a.z) < 14) sim.say(a, cau, 2.6); const ev = sim.bus.emit('mua_hang', { x: a.x, z: a.z, who: a.pid, to: e.S.pid, mag: 0.3 }); if (k.hang.length < 4) k.hang.push({ a, t: q.kind === 'trada' || q.kind === 'bia' ? 3.5 : 6, e: ev }); } }
    /* rời ghế chưa chắc là về: có khi chỉ đứng lên nhặt đồ, chạy mưa. Đi khỏi quán quá sáu mét, hoặc khuất hẳn, mới là trả tiền ra về */
    for (const [pid, c] of k.co) { if (gio.has(pid)) continue; const a = C.people.find((p) => p.pid === pid), t = sim.clock.play; c.di = c.di || t; const d = a ? Math.hypot(a.x - q.x, a.z - q.z) : 99; if (a && d < 6 && t - c.di < 40) continue;
      k.co.delete(pid); k.hang = k.hang.filter((o) => o.a.pid !== pid); if (c.no && a && Math.hypot(P.x - a.x, P.z - a.z) < 14) { sim.say(a, noi('tra', a.b, {}, sim.clock.day), 2.2); const f = this.s.chuQuan(q, e.S); if (f && !f.re) sim.react(f, { t: 1.8, look: a }, null); } }
    k.moi = false;
  }
  hen(c, q) { c.n = (c.n || 0) + 1; if (motSuat(q)) { c.st = 'an'; return; } c.st = 'cho'; c.t = this.s.sim.clock.play + 80 + 120 * hash(c.a.b.s ^ c.n, 452); } // uống hết cốc này thì lát nữa gọi thêm
  // còn chỗ, có người qua đường đang đi gần: rẽ vào
  moi(e, C) {
    const q = e.q, sim = this.s.sim, L = sim.life, k = this.m.get(q), t = sim.clock.play; if (k.hen === undefined) k.hen = t + 4; if (t < k.hen || this.re.some((o) => o.q === q && !o.ngoi)) return; k.hen = t + 9;
    let trong = 0; for (const s of q.v.seats) if (!s.role && (s.pose === 1 || s.pose === 2 || s.pose === 13) && !C.folk.some((f) => (f.x - s.x) ** 2 + (f.z - s.z) ** 2 < 0.2) && !C.people.some((p) => p.spot && p.spot.x === s.x && p.spot.z === s.z)) trong++; if (this.s.ses && this.s.ses.q === q) trong--; if (trong < 2) return;
    let best = null, bd = 26 * 26; for (const a of C.people) { const T = a.trip; if (!T || !T.one || T.dir < 0 || !T.to.xa || !T.from.xa || a.friend || a.mate || a.kid || a.vendor || a.re || a.b.kid || a.b.job === 'hangrong') continue; const d = (a.x - q.x) ** 2 + (a.z - q.z) ** 2; if (d > 36 && d < bd) { bd = d; best = a; } } if (!best) return;
    const to = { x: q.x, z: q.z, venue: q.v, yaw: q.yaw + Math.PI }, from = { x: best.x, z: best.z, xa: true }, R = L.legsOf(from, to, 90); if (!R || R.len > 45) return; k.hen = t + 25 + 45 * hash(++this.n, 453);
    this.doi(best, { b: best.b, id: best.pid, legs: R.legs, len: R.len, side0: R.side0, side1: R.side1, v: best.trip.v, act: q.kind === 'trada' ? 'ngoi' : best.trip.act, i: 0, day: sim.clock.day, h1: 99, one: false, from, to, s: 0, dir: 1, wait: 0 }); this.re.push({ a: best, q, ngoi: false });
  }
  // đi tiếp đâu đó cách chừng trăm rưởi mét; hướng ấy không có đường thì thử hướng khác
  ve(a, k) { const L = this.s.sim.life, g = hash(a.b.s, 455) * 6.283 + k * 2.4, d = 190 - k * 12, from = { x: a.x, z: a.z, yaw: a.yaw }, to = { x: a.x + Math.cos(g) * d, z: a.z + Math.sin(g) * d, xa: true }, R = L.legsOf(from, to, 520); return R && { b: a.b, id: a.pid, legs: R.legs, len: R.len, side0: R.side0, side1: R.side1, v: L.speed(a.b), act: 'viec', i: 0, day: this.s.sim.clock.day, h1: 99, one: true, from, to, s: 0, dir: 1, wait: 0 }; }
  doi(a, T) { const L = this.s.sim.life, o = L.pointAt(T, 0, []), leg = T.legs[0]; Object.assign(a, { trip: T, act: T.act, v: T.v, hand: T.side0 * leg.dir, path: leg.path, s: o[5], dir: leg.dir, idle: false, sat: false, spot: undefined, pause: 0.3 }); a.lat = this.s.sim.g.crowd.laneOf(a, leg.path, a.dir); }
  // người đã rẽ vào: ngồi xuống thì hẹn giờ đứng lên, hết giờ thì trả tiền rồi đi tiếp việc của mình
  theo(C) {
    for (let i = this.re.length - 1; i >= 0; i--) { const o = this.re[i], a = o.a, T = a.trip; if (!T || T.over || T.to.venue !== o.q.v || !C.people.includes(a)) { this.re.splice(i, 1); continue; } if (T.dir > 0) continue; if (!o.ngoi) { o.ngoi = true; if (a.spot) T.wait = 60 + 100 * hash(a.b.s, 454); } if (T.wait > 0.9 && this.s.mo(o.q).mo) continue; const R = this.ve(a, (o.k = (o.k || 0) + 1)); if (R) this.doi(a, R); else if (o.k < 9) { T.wait = Math.max(T.wait, 0.5); continue; } else T.h1 = 0; this.re.splice(i, 1); }
  }
}
