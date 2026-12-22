// Trời đổ mưa, kế hoạch của cả phố đổi, mỗi người một lúc, một kiểu: người che đầu chạy, người nép vào hiên, người cứ thong thả đi, ông khách tây ngửa mặt cười.
// Lớp này đặt a.mua cho actors/crowd.js: 0 là chưa chịu chạy, 1 là đang chạy (crowd tự nhân tốc độ). Ai hết ghế có mái thì đứng dậy về (rút a.h1).
import { hash } from '../core/util.js';
import { EV } from './kinds.js';

if (!EV.tanh) Object.assign(EV, { tanh: { r: 200, v: 0.08, a: 0.1, nho: 0 } }); // trời tạnh
export const WAIT = 40; // chậm nhất chừng này giây mới chịu đổi kế hoạch
// lúc nào thì chịu mưa: 0..40 giây, phần đông trong mười lăm giây đầu; nhát, già thì sớm, trẻ và khách tây thì lì
export const patience = (b, k) => Math.min(WAIT, WAIT * hash(b.s ^ k, 141) ** 1.7 * (0.75 + 0.5 * (1 - b.tinh.nhat)) * (b.old ? 0.7 : 1) * (b.foreign ? 1.25 : 1));
export function way(b, k, umb) {
  if (umb) return 'o'; if (b.job === 'hangrong') return 'che'; const t = b.tinh, r = (i) => hash(b.s ^ k, 142 + i) * 0.3, S = { nep: 0.34 + 0.3 * t.nhat + (b.old ? 0.25 : 0) - 0.3 * t.voi + r(1), chay: 0.22 + 0.55 * t.voi - (b.old ? 0.35 : 0) + r(2), ke: 0.18 + 0.3 * (1 - t.nhat) + (b.kid ? 0.15 : 0) + (b.foreign ? 0.22 : 0) + r(3) };
  return S.nep >= S.chay && S.nep >= S.ke ? 'nep' : S.chay >= S.ke ? 'chay' : 'ke';
}
export class Mua {
  constructor(mind) { this.mind = mind; this.on = false; this.e = null; this.end = null; this.k = 0; this.P = new Map(); this.t = 0; this.turn = 0; this.want = 0; this.log = []; }
  start(sim) { this.sim = sim; sim.bus.on('mua', (e) => { if (!this.on) this.begin(e); }).on('tanh', (e) => { if (this.on) this.stop(e); }); }
  begin(e) { this.on = true; this.e = e; this.k = Math.round(this.sim.clock.t); this.P.clear(); this.log.length = 0; this.at0 = this.sim.clock.play; for (const a of this.sim.g.crowd.all) if (this.fit(a)) this.plan(a, 0); }
  stop(e) { this.on = false; this.end = e; const now = this.sim.clock.play; for (const p of this.P.values()) p.out = now + 2 + 32 * hash(p.a.b.s ^ this.k, 145) ** 1.4 * (1.3 - p.a.b.tinh.voi); }
  fit(a) { return a.b && !a.gone && !this.mind.vip(a) && !a.mate; }
  // late: người mới hiện ra giữa cơn mưa thì đã mưa từ trước rồi, khỏi chần chừ
  plan(a, late) { const b = a.b, now = this.sim.clock.play; if (this.P.has(a.pid)) return; if (!a.seat && !late) a.mua = 0; this.P.set(a.pid, { a, k: a.seat ? 'ngoi' : way(b, this.k, a.umbAt < 0.9), at: now + (late ? hash(b.s, 146) * 4 : 0.5 + patience(b, this.k)), st: 0, try: 0, spot: null, out: 0 }); }
  // chỗ có mái gần nhất, không ở lòng đường, chưa ai đứng
  roof(a) { const { fields, nav } = this.sim.g, pt = this._p || (this._p = { x: 0, z: 0 }); if (!fields || !fields.shelter) return null; for (let k = 0; k < 24; k++) { const r = 1.2 + (k >> 3) * 1.9, g = (k & 7) * 0.785 + a.phase * 6; pt.x = a.x + Math.cos(g) * r; pt.z = a.z + Math.sin(g) * r; if (fields.shelter(pt.x, pt.z) < 0.9 || nav.onRoad(pt.x, pt.z)) continue; const x = pt.x, z = pt.z; if (nav.collide(pt, 0.3) && Math.hypot(pt.x - x, pt.z - z) > 0.7) continue; if (this.sim.g.crowd.all.some((q) => q !== a && q.b && (q.x - pt.x) ** 2 + (q.z - pt.z) ** 2 < 0.42)) continue; let taken = false; for (const p of this.P.values()) if (p.spot && p.a !== a && (p.spot.x - pt.x) ** 2 + (p.spot.z - pt.z) ** 2 < 0.42) taken = true; if (!taken) return { x: pt.x, z: pt.z }; } return null; }
  update(dt) {
    const S = this.sim, c = S.clock, now = c.play; // trời mưa mà chưa ai báo thì tự báo
    if (!this.on && c.rain > 0.1) { if ((this.want += dt) > 0.6) { this.want = 0; const p = S.g.player.pos; if (!S.bus.emit('mua', { x: p.x, z: p.z, who: 'troi', mag: Math.min(1, 0.4 + c.rain * 0.6) })) return; } } else if (this.on && c.rain < 0.04) { if ((this.want += dt) > 1) { this.want = 0; const p = S.g.player.pos; S.bus.emit('tanh', { x: p.x, z: p.z, who: 'troi', from: this.e && this.e.depth === 0 ? this.e : null }); } } else this.want = 0;
    if ((this.t -= dt) > 0 || (!this.on && !this.P.size)) return; this.t = 0.2; const m = this.mind; let search = 1; // mỗi nhịp tìm mái cho một người
    if (this.on && (this.turn = (this.turn + 1) % 5) === 0) for (const a of S.g.crowd.all) if (!this.P.has(a.pid) && this.fit(a)) this.plan(a, now - this.at0 > 6);
    for (const [pid, p] of this.P) {
      const a = p.a, e = this.e; if (a.gone || a.pid !== pid || (a.x - S.g.player.pos.x) ** 2 + (a.z - S.g.player.pos.z) ** 2 > 12000) { this.P.delete(pid); continue; }
      if (!this.on) { if (now > p.out) { if (a.re && a.re.mk === 'mua') a.re = null; a.mua = undefined; if (p.spot) { m.react(a, { t: 1.1, clip: 'cover', v: 0.4, pri: 1, mk: 'mua', ten: 'che' }, this.end); } this.P.delete(pid); } else if (p.spot) this.hold(a, p, this.e); continue; }
      if (now < p.at) continue; const seat = a.seat;
      if (p.st === 0) { // vừa chịu thua cơn mưa
        p.st = 1; this.log.push([pid, p.k, now - this.at0]); const roof = S.g.fields && S.g.fields.shelter ? S.g.fields.shelter(a.x, a.z) : 0;
        if (seat) { if (roof < 0.9 && a.h1) { m.react(a, { t: 0.9, clip: 'cover', pri: 1, mk: 'mua', ten: 'che' }, e); p.st = 2; p.at = now + 0.9; } else m.react(a, { t: 1.6, look: out(a), pri: 0, mk: 'mua', ten: 'liec' }, e); continue; }
        if (p.k === 'ke') { m.react(a, { t: 1.2, v: 0.7, clip: 'cover', pri: 1, mk: 'mua', ten: 'lo' }, e); continue; }
        if (p.k !== 'o') m.react(a, { t: 0.8, v: 0.35, clip: 'cover', pri: 1, mk: 'mua', ten: 'che' }, e); a.mua = 1; if (p.k === 'nep') { p.st = 3; p.at = now + 0.8; } continue; }
      if (p.st === 2) { p.st = 9; a.h1 = Math.min(a.h1, (c.h < 4 ? c.h + 24 : c.h) - 0.01); continue; } // ghế không mái: đứng dậy về (crowd.gather cho đứng lên khỏi ghế)
      if (p.st === 3 && search) { search--; p.spot = this.roof(a); if (p.spot) { p.st = 4; p.until = now + 40 + 120 * (1 - a.b.tinh.voi); this.hold(a, p, e); } else if (++p.try > 7) p.st = 9; else p.at = now + 1.6; continue; }
      if (p.st === 4) { if (now > p.until && c.rain < 0.5) { p.st = 9; p.spot = null; if (a.re && a.re.mk === 'mua') a.re = null; } else this.hold(a, p, e); }
    }
  }
  // đứng dưới mái: tới chỗ, quay mặt ra đường, thỉnh thoảng xem điện thoại
  hold(a, p, e) { if (a.re && a.re.t > 0.5) return; const near = Math.hypot(p.spot.x - a.x, p.spot.z - a.z) < 0.5, h = hash(a.b.s ^ Math.floor(this.sim.clock.play / 9), 147); if (!p.look) p.look = out(p.spot, this.sim.g.nav); this.mind.react(a, { t: near ? 3 : 4, to: p.spot, v: near ? undefined : 1.7, look: near ? p.look : null, clip: near ? (h < 0.25 ? 'phone' : h < 0.6 ? 'cross' : undefined) : undefined, pri: 0, mk: 'mua', ten: 'nep' }, e); }
  peek(pid) { const p = this.P.get(pid); return p ? { k: p.k, st: p.st, con: +(p.at - this.sim.clock.play).toFixed(1) } : null; }
}
// nhìn ra phía đường gần nhất (hoặc phía trước mặt)
function out(s, nav) { const r = nav && nav.nearestRoad(s.x, s.z, 12); return r ? { x: r.px, z: r.pz } : { x: s.x + Math.sin(s.yaw || 0) * 4, z: s.z + Math.cos(s.yaw || 0) * 4 }; }
