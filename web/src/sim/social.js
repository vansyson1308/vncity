// Người với người. Hai người ngồi cạnh nhau thì nói chuyện theo lượt; mình tới gần thì họ ngừng, nhìn sang, đi qua rồi lại rì rầm tiếp.
// Người đi đường gặp người quen thì gật, vẫy, hoặc đứng lại nói dăm câu rồi ai đi đường nấy. Ai quen ai: sim/mind-tin.js tính từ mã số.
import { hash } from '../core/util.js';
import { EV } from './kinds.js';

if (!EV.ri_ram) Object.assign(EV, { ri_ram: { r: 0, v: 0, a: 0, nho: 0 } }); // hai người bắt đầu một câu chuyện (không ai khác cần để ý)
export const HUSH = 2.4, AWAY = 3.6; // tới gần thế này thì họ ngừng nói; đi xa thế này thì nói tiếp (m)
const MAXP = { low: 3, medium: 6, high: 8 };

export class Social {
  constructor(mind) { this.mind = mind; this.sim = null; this.C = []; this.t = 0; this.met = new Map(); this.rest = new Map(); this.stats = { ghe: 0, chao: 0, dung: 0, im: 0 }; }
  start(sim) { this.sim = sim; this.max = MAXP[sim.g.quality.name] || 6; }
  // một cuộc chuyện: { a, b, k: 'ghe' ngồi | 'duong' đứng giữa đường, turn: 0 a nói 1 b nói, dt: lượt này còn mấy giây, left: còn mấy giây, st: 'noi' | 'im' | 'toi' đang bước lại, e }
  busy(a) { return this.C.some((c) => c.a === a || c.b === a); }
  sitting(a) { const m = this.mind; return a.b && !m.vip(a) && m.sits(a) && (a.idle || a.sat || (a.sp || 0) < 0.05); }
  open(a, b, k, left, e) { const c = { a, b, k, turn: hash(a.b.s ^ b.b.s ^ Math.round(this.sim.clock.play), 151) < 0.5 ? 0 : 1, dt: 0, left, st: k === 'duong' ? 'toi' : 'noi', e, since: this.sim.clock.play, n: 0 }; this.C.push(c); return c; }
  update(dt) {
    const now = this.sim.clock.play; if ((this.t -= dt) <= 0) { this.t = 0.5; this.pair(now); this.greet(now); }
    for (let i = this.C.length - 1; i >= 0; i--) { const c = this.C[i]; if (this.step(c, dt, now)) continue; this.C.splice(i, 1); this.rest.set(key(c.a.pid, c.b.pid), now + 12 + 30 * hash(c.a.b.s ^ (now | 0), 152)); if (this.rest.size > 200) this.rest.delete(this.rest.keys().next().value); }
  }
  // ----- ngồi cạnh nhau -----
  pair(now) {
    if (this.C.length >= this.max) return; const p = this.sim.g.player.pos, L = this.sim.g.crowd.all.filter((a) => !a.gone && a.b && (a.x - p.x) ** 2 + (a.z - p.z) ** 2 < 780 && this.sitting(a) && !this.busy(a));
    for (let i = 0; i < L.length && this.C.length < this.max; i++) { const a = L[i]; let best = null, bd = 3.2; for (const b of L) { if (b === a || this.busy(b)) continue; const d = (b.x - a.x) ** 2 + (b.z - a.z) ** 2; if (d < bd && !((a.b.foreign && !a.b.vo) !== (b.b.foreign && !b.b.vo) && d > 1.4)) { bd = d; best = b; } } if (!best || this.busy(a)) continue; const k = key(a.pid, best.pid); if ((this.rest.get(k) || 0) > now) continue;
      if (hash(a.b.s ^ best.b.s, 153) > 0.45 + 0.35 * (a.b.tinh.coi + best.b.tinh.coi)) { this.rest.set(k, now + 60); if (this.rest.size > 200) this.rest.delete(this.rest.keys().next().value); continue; } // hai người ít lời thì cứ ngồi yên
      const e = this.sim.bus.emit('ri_ram', { x: a.x, z: a.z, who: a.pid, to: best.pid }); this.open(a, best, 'ghe', 25 + 55 * hash(a.b.s ^ (now | 0), 154), e); this.stats.ghe++; return; }
  }
  // ----- gặp nhau trên đường -----
  greet(now) {
    const S = this.sim, p = S.g.player.pos, m = this.mind, A = S.g.crowd.all, rain = S.clock.rain > 0.15; if (S.g.story && S.g.story.busy) return;
    for (const a of S.g.crowd.people) { if (a.gone || a.mate || !a.b || a.vendor || (a.sp || 0) < 0.3 || (a.x - p.x) ** 2 + (a.z - p.z) ** 2 > 1200 || a.re || (a.chaoT || 0) > now || this.busy(a)) continue;
      for (const b of A) { if (b === a || !b.b || b.gone || b === a.friend || b.mate === a || m.vip(b)) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d > 5.5 || d < 0.3 || (dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw)) / d < 0.35) continue;
        const k = key(a.pid, b.pid); if (this.met.get(k) > now) continue; const T = m.ties.of(a.pid, b.pid); this.met.set(k, now + (T ? 240 : 40)); if (this.met.size > 500) this.met.delete(this.met.keys().next().value); if (!T || T.la === 'cung') continue;
        const e = S.bus.emit('chao', { x: a.x, z: a.z, who: a.pid, to: b.pid, mag: 0.5, la: T.la }); if (!e || !e.show) continue; this.stats.chao++; a.chaoT = now + 40; b.chaoT = now + 15; const r = (i) => hash(a.b.s ^ b.b.s ^ e.id, 160 + i), rush = Math.max(a.b.tinh.voi, b.idle ? 0 : b.b.tinh.voi), mid = [(a.x + b.x) / 2, (a.z + b.z) / 2];
        if (!rain && T.w > 0.35 && rush < 0.45 + 0.3 * r(1) && !this.busy(b) && this.C.filter((c) => c.k === 'duong').length < 2 && !S.g.nav.onRoad(...mid)) { this.open(a, b, 'duong', 7 + 16 * r(2), e); this.stats.dung++; return; }
        const wave = r(3) < 0.35 + 0.4 * a.b.tinh.coi; m.react(a, { t: wave ? 1.3 : 1, look: b, v: wave ? 0 : 0.35, clip: wave ? 'wave' : 'nod', mat: 'cuoi', pri: 1, ten: wave ? 'vay' : 'gat' }, e); m.later(b, 0.45 + 0.45 * r(4), { t: 1.2, look: a, clip: r(5) < 0.5 ? 'wave' : 'nod', mat: 'cuoi', pri: 1, ten: 'gat', ...(b.idle ? null : { v: 0.35 }) }, e); return; } }
  }
  // một nhịp của cuộc chuyện; false là hết
  step(c, dt, now) {
    const { a, b, e } = c, m = this.mind, P = this.sim.g.player, p = P.pos; if (a.gone || b.gone || !a.b || !b.b || !this.sim.g.crowd.all.includes(a) || !this.sim.g.crowd.all.includes(b)) return false;
    c.left -= dt; const D = Math.hypot(a.x - b.x, a.z - b.z), mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, d = Math.min(Math.hypot(a.x - p.x, a.z - p.z), Math.hypot(b.x - p.x, b.z - p.z)), over = (q) => q.re && (q.re.pri ?? 2) > 0 && q.re.t > 0.1;
    if (c.k === 'ghe' && (!this.sitting(a) || !this.sitting(b))) return false; if (c.k === 'duong' && D > 7) return false;
    if (c.st === 'toi') { // bước lại gần nhau
      const gap = 0.95, walkB = !b.idle && !m.sits(b); if (D < gap + 0.25 || now - c.since > 5) { if (D > 2.2) return false; c.st = 'noi'; c.dt = 0; c.left = Math.max(c.left, 6); return true; }
      const q = c.meet || (c.meet = {}); const ux = (b.x - a.x) / D, uz = (b.z - a.z) / D, h = walkB ? 0.5 : 1; q.ax = b.x - ux * gap - (walkB ? ux * (D - gap) * (1 - h) : 0); q.az = b.z - uz * gap - (walkB ? uz * (D - gap) * (1 - h) : 0);
      if (!over(a)) m.react(a, { t: 0.4, to: { x: q.ax, z: q.az }, look: b, pri: 0, mk: 'noi', ten: 'noi' }, e); if (!over(b)) m.react(b, { t: 0.4, look: a, pri: 0, mk: 'noi', ten: 'noi', ...(walkB ? { v: 0, turn: 1 } : null) }, e); return true; }
    // người lạ tới gần thì ngừng, nhìn sang; ngồi xuống hẳn hoặc đứng mãi đấy thì thôi kệ, nói tiếp
    if (c.st === 'noi' && c.k === 'ghe' && d < HUSH && P.mode !== 'sit' && !(c.quen > now)) {
      const v = this.sim.bus.emit('toi_gan', { x: p.x, z: p.z, who: 'minh', to: a.pid, mag: 0.4 }) || e; c.st = 'im'; c.im = now; c.stare = now + 6 + 4 * hash(a.b.s ^ v.id, 155); c.vi = v; this.stats.im++;
      for (const q of [a, b]) { const r = (i) => hash(q.b.s ^ v.id, 156 + i), known = this.sim.memory.level(q.pid) >= 1; m.later(q, m.lag(q.b, v.id, false), { t: 1 + 1.2 * r(1), look: p, clip: known ? 'nod' : 'sit', mat: known ? 'cuoi' : null, pri: 1, ten: known ? 'gat' : 'im' }, v); if (a.re && a.re.mk === 'noi') a.re.t = Math.min(a.re.t, 0.35); if (b.re && b.re.mk === 'noi') b.re.t = Math.min(b.re.t, 0.35); } return true; }
    if (c.st === 'im') { if ((d > AWAY && now - c.im > 1.4) || now > c.stare || P.mode === 'sit') { c.st = 'noi'; c.dt = 0.5 + 1.1 * hash(a.b.s ^ (now | 0), 158); c.wait = 1; c.quen = d > AWAY ? now + 4 : now + 45; c.left = Math.max(c.left, 9); c.sau = d > AWAY ? 1 : 0; } return c.left > -20; }
    if ((c.dt -= dt) > 0) return true; if (c.wait) c.wait = 0; else if (c.left < 0) { if (c.k === 'duong') { const r = hash(a.b.s ^ (now | 0), 159); m.react(a, { t: 1.1, look: b, v: 0, clip: 'wave', mat: 'cuoi', pri: 1, ten: 'vay' }, e); m.later(b, 0.3 + 0.4 * r, { t: 1, look: a, clip: 'nod', mat: 'cuoi', pri: 1, ten: 'gat', ...(b.idle ? null : { v: 0 }) }, e); } return false; }
    // đổi lượt: phần lớn người kia tiếp lời, đôi khi nói liền một mạch, đôi khi cả hai nhìn ra đường một lúc
    const r = (i) => hash(a.b.s ^ b.b.s ^ (++c.n), 170 + i); if (r(1) > 0.28) c.turn ^= 1; const say = c.turn ? b : a, hear = c.turn ? a : b, len = 1.5 + 3.2 * r(2) * (0.5 + say.b.tinh.coi), quiet = r(3) < 0.12 && c.k === 'ghe' && !c.sau; c.dt = quiet ? 2 + 3 * r(4) : len; c.noi = quiet ? null : say; if (quiet) return true; const st = c.k === 'duong' ? { v: 0, turn: 1 } : null;
    if (!over(say)) m.react(say, { t: len, look: c.sau ? p : hear, clip: 'chat', pri: 0, mk: 'noi', mat: 'noi', ten: 'noi', ...(say.idle ? null : st) }, c.sau ? c.vi : e); if (!over(hear)) m.react(hear, { t: len, look: r(5) < 0.15 ? { x: mx + (mx - say.x) * 6, z: mz + (mz - say.z) * 6 } : say, pri: 0, mk: 'noi', ten: 'noi', ...(hear.idle ? null : st) }, e); c.sau = 0; return true;
  }
  // những chỗ đang có người nói: cho tiếng rì rầm và bong bóng thoại. { x, z, who: mã người đang nói, with: mã người nghe }
  murmur() { const out = []; for (const c of this.C) if (c.st === 'noi' && c.noi) out.push({ x: c.noi.x, z: c.noi.z, who: c.noi.pid, with: (c.noi === c.a ? c.b : c.a).pid, k: c.k }); return out; }
  with(a) { const c = this.C.find((q) => q.a === a || q.b === a); return c ? { voi: c.a === a ? c.b : c.a, st: c.st, k: c.k, noi: c.noi === a } : null; }
}
const key = (p, q) => (p < q ? `${p}|${q}` : `${q}|${p}`);
