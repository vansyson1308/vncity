// Nhịp khách của quán ngay trước mặt: ai vừa ngồi xuống thì gọi món, chủ làm rồi mang ra, uống xong đứng dậy thì trả tiền. Khách đông thì chủ dở tay, mình phải đợi thật.
// Chỉ theo dõi hai quán gần nhất trong 22 m; quán khác vẫn vơi hàng theo giờ trong shop-stock.js. Chỗ ngồi, đường đi của khách là của actors/crowd.js và sim/life.js, ở đây không dời ai.
import { hash } from '../core/util.js';
import { noi } from './shop-lines.js';

export class Khach {
  constructor(shop) { this.s = shop; this.m = new Map(); this.t = 0; }
  ban(q) { const k = this.m.get(q); return k ? k.hang.reduce((n, o) => n + o.t, 0) : 0; } // còn bao nhiêu giây nữa chủ mới rảnh tay
  update(dt, x, z) {
    const sim = this.s.sim, C = sim.g.crowd; if (sim.g.story.busy) return;
    if ((this.t -= dt) <= 0) {
      this.t = 0.4; let n = 0; const giu = new Set(); for (const e of this.s.gan) { if (n >= 2 || e.d > 22) break; if (!e.S.mo || !e.q.K.ngoi || e.q.kind === 'cattoc') continue; n++; giu.add(e.q); this.xem(e, C); } for (const q of this.m.keys()) if (!giu.has(q)) this.m.delete(q);
    }
    for (const [q, k] of this.m) { const o = k.hang[0]; if (!o) continue; if (!o.dang) { const a = this.s.chuQuan(q); if (a && a.re && a.re.clip && a.re.t > 0.2) continue; o.dang = true; if (a) sim.react(a, { t: o.t, clip: this.s.tayLam(a), look: o.a, v: 0 }, o.e); } o.t -= dt; if (o.t <= 0) { k.hang.shift(); const c = k.co.get(o.a.pid); if (c) c.st = 'co'; sim.react(o.a, { t: 2.5, clip: 'tea', look: o.a.re ? undefined : null }, o.e); } }
  }
  xem(e, C) {
    const q = e.q, sim = this.s.sim, k = this.m.get(q) || { co: new Map(), hang: [], moi: true }, gio = new Set(), P = sim.g.player.pos; this.m.set(q, k);
    for (const a of C.all) { if (!a.b || a.pid === e.S.pid || (a.x - q.x) ** 2 + (a.z - q.z) ** 2 > 20) continue; const ngoi = a.seat || a.sat || (a.spot && a.trip && a.trip.wait > 0 && a.trip.dir < 0); if (!ngoi || !q.v.seats.some((s) => s.role !== 1 && s.role !== 3 && (s.x - a.x) ** 2 + (s.z - a.z) ** 2 < 0.2)) continue; gio.add(a.pid);
      if (!k.co.has(a.pid)) { k.co.set(a.pid, { a, st: k.moi ? 'co' : 'cho', t: sim.clock.play + 1.5 + 3 * hash(a.b.s, 450) }); continue; } const c = k.co.get(a.pid); c.a = a;
      if (c.st === 'cho' && sim.clock.play > c.t) { c.st = 'goi'; const het = q.kind === 'trada' && this.s.con1(q, 'da') < 1, cau = noi(q.kind === 'trada' ? 'goi' : `goi_${q.kind}`, a.b, {}, sim.clock.day); if (cau[0] && !het && Math.hypot(P.x - a.x, P.z - a.z) < 14) sim.say(a, cau, 2.6); const ev = sim.bus.emit('mua_hang', { x: a.x, z: a.z, who: a.pid, to: e.S.pid, mag: 0.3 }); if (k.hang.length < 4) k.hang.push({ a, t: q.kind === 'trada' || q.kind === 'bia' ? 3.5 : 6, e: ev }); } }
    for (const [pid, c] of k.co) if (!gio.has(pid)) { k.co.delete(pid); k.hang = k.hang.filter((o) => o.a.pid !== pid); if (c.st !== 'cho' && C.people.includes(c.a) && Math.hypot(P.x - c.a.x, P.z - c.a.z) < 14) { sim.say(c.a, noi('tra', c.a.b, {}, sim.clock.day), 2.2); const f = this.s.chuQuan(q, e.S); if (f && !f.re) sim.react(f, { t: 1.8, look: c.a }, null); } }
    k.moi = false;
  }
}
