// Xe Minh trong mạng nhân quả của phố: qua vũng thì nước bắn vào người đứng cạnh, lướt sát thì người ta giật mình, va thì ai cũng nghe;
// và người ngồi sau thì cảm hết (bike-khach.js). Hệ này chỉ báo tin và nối dây, phần lái ở player.js, bike-ride.js.
import { clamp, hash } from '../core/util.js';
import { lang } from '../ui/i18n.js';
import { skyU } from '../engine/sky.js';
import { Spray, RoadMarks } from './bike-look.js';
import { Khach, lyDo } from './bike-khach.js';

export class BikeSys {
  constructor() { this.name = 'bike'; this.quen = {}; this.splashT = 0; this.spinT = 0; this.kh = null; this.say = []; this.t = 0; this.jamT = 0; this.jam = 0; this.aheadT = 0; this.lastPud = 0; }
  start(sim) {
    this.sim = sim; const g = sim.g, P = this.P = g.player, R = P.ride;
    R.water = (x, z) => sim.surface(x, z); R.leaf = (x, z) => (skyU.uLitA && skyU.uLitA.value.w > 0.3 && g.fields && g.fields.shelter(x, z) === 0.55 ? skyU.uLitA.value.w : 0); P.near = () => g.crowd.all;
    P.vuong = (x, z) => { for (const a of g.crowd.all) if (!a.gone && Math.abs(a.x - x) < 0.45 && Math.abs(a.z - z) < 0.45) return true; const W = sim.by.props; return !!(W && W.near(x, z, 0.4).length); };
    this.spray = new Spray(g.scene); this.marks = new RoadMarks(g.scene, R.holes);
    const crash = P.onCrash, curb = P.onCurb; P.onCrash = (v) => { crash && crash(v); this.crash(v); }; P.onCurb = (v) => { curb && curb(v); this.feel('bo', v > 3.5 ? 1.3 : 0.7); };
    R.onHole = (d) => this.hole(d); R.onSlip = (d) => this.slip(d);
    sim.bus.on('coi', (e) => { if (e.who === 'minh' && this.kh) this.kh.horn.push(this.kh.t); }); sim.bus.on('coi_xe', () => this.honk());
    const ev = g.fares.onEvent; g.fares.onEvent = (k, f, res) => { ev && ev(k, f, res); if (k === 'pickup') this.board(f); else if (k === 'drop') this.leave(res); };
  }
  save() { return this.quen; }
  load(v) { if (v && typeof v === 'object') this.quen = v; }
  reset() { this.quen = {}; this.kh = null; this.say.length = 0; }
  here(e) { const p = this.P; return { x: p.pos.x, z: p.pos.z, who: 'minh', ...e }; }

  // ----- va, xóc, trượt, bắn nước -----
  crash(v) { const P = this.P, hx = P.hitX || 0, hz = P.hitZ || 0, m = clamp(v / 9, 0.15, 1), e = this.sim.bus.emit('va', { x: P.pos.x + hx * 0.7, z: P.pos.z + hz * 0.7, who: 'minh', mag: m, v, vs: 'tuong', dx: hx, dz: hz }); this.sim.by.props && this.sim.by.props.push(P.pos.x + hx * 0.6, P.pos.z + hz * 0.6, 0.9, hx * v * 0.5, hz * v * 0.5, { who: 'minh', from: e }); this.buzz(60); this.feel('va', v / 4); }
  hole(d) {
    const g = this.sim.g, k = d.m.k, w = d.g / 0.75; if (d.g > 0.25) { g.audio.thud && g.audio.thud(clamp(d.g * 0.09, 0.03, 0.16)); if (k === 'oga') this.buzz(clamp(d.g * 16, 8, 35)); if (d.g > 1 && !g.cam.calm) g.cam.shake = Math.max(g.cam.shake, Math.min(0.06, d.g * 0.03)); }
    this.last = d; if (d.v < 3.2 && k === 'oga') { if (!this.kh || this.kh.n.em_oga) return; this.feel('em_oga', 1); } else if (w > 1 && (k === 'oga' || k === 'cong') && d.v > 2.5) this.feel(k, w, { r: d.m.r, x: +d.m.x.toFixed(1), z: +d.m.z.toFixed(1), g: +d.g.toFixed(2) });
  }
  slip(d) { const g = this.sim.g, wet = d.wet > 0.3 || d.pud > 0.3; if (g.audio.noise) g.audio.noise(0.22, wet ? 1500 : 900, wet ? 0.8 : 2.4, 0.05); this.buzz(25); this.lastSlip = d; if (!wet && d.mat !== 'la' && Math.abs(this.P.ride.s.beta) < 0.1) return; // khô mà chỉ lết bánh thẳng: khách cảm là phanh gấp, không phải trượt
    this.feel(d.mat === 'la' ? 'truot_la' : !wet ? 'truot_kho' : `truot_${d.mat}`, 1, d); }
  buzz(ms) { const g = this.sim.g; if (g.input.touch && !g.cam.calm && navigator.vibrate) navigator.vibrate(ms); }
  honk() { const k = this.kh; if (k && k.t - (k.others[k.others.length - 1] ?? -9) > 0.3) k.others.push(k.t); }
  water(dt) {
    const P = this.P, R = P.ride, v = Math.abs(P.speed), fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), pud = Math.max(R.f.pud, R.r.pud); this.splashT -= dt; this.spinT -= dt;
    if (pud > 0.3 && v > 1.6 && this.splashT <= 0) {
      const mag = clamp((v - 1) / 9, 0.05, 1) * clamp(pud * 1.25, 0.3, 1), first = this.lastPud < 0.3; this.splashT = 0.5; this.spray.burst(P.pos.x + fx * 0.6, P.pos.z + fz * 0.6, fx, fz, v, mag);
      // ai đang đứng trong tầm nước: bên nào có người thì sự kiện chỉ về bên ấy, không ai thì chỉ về phía vỉa hè gần hơn
      let who = null, bd = 1e9, side = 1; const reach = 0.9 + 2.4 * mag; for (const a of this.sim.g.crowd.all) { if (a.gone) continue; const dx = a.x - P.pos.x, dz = a.z - P.pos.z, s = dx * fz - dz * fx, f = dx * fx + dz * fz; if (Math.abs(s) < reach && f > -1 && f < 2.2 && Math.abs(s) < bd && Math.abs((a.y || 0) - P.y) < 1) { bd = Math.abs(s); who = a; side = Math.sign(s) || 1; } } // s > 0: bên trái xe
      if (!who) { const h = this.sim.g.nav.nearestRoad(P.pos.x, P.pos.z, 12, (r) => r.veh); if (h) side = Math.sign((P.pos.x - h.px) * fz - (P.pos.z - h.pz) * fx) || 1; }
      if (first || who) this.sim.bus.emit('bat_nuoc', { x: P.pos.x + fz * side * 0.8, z: P.pos.z - fx * side * 0.8, who: 'minh', to: who && who.pid ? who.pid : undefined, mag, v, sau: pud, dx: fz * side, dz: -fx * side }); if (first && mag > 0.35) this.feel('vung', mag * 1.6);
    } else if (this.spinT <= 0 && v > 5 && Math.min(R.f.wet, R.r.wet) > 0.6 && !this.sim.g.cam.first) { this.spinT = 0.14; this.spray.burst(P.pos.x - fx * 0.75, P.pos.z - fz * 0.75, -fx * 0.2, -fz * 0.2, v, 0.04); }
    this.lastPud = pud;
  }
  // lướt sát người ta; hệ lòng người (sim/mind.js) có phần dò kỹ hơn thì nhường
  brush() {
    const P = this.P, v = Math.abs(P.speed); if (v < 3.5 || (this.sim.by.mind && this.sim.by.mind.brush)) return; const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), now = this.sim.clock.play;
    for (const a of this.sim.g.crowd.all) { const dx = a.x - P.pos.x, dz = a.z - P.pos.z; if (dx * dx + dz * dz > 5 || !a.pid || a.gone || (a.suytT || 0) > now || Math.abs((a.y || 0) - P.y) > 1.5) continue; const f = dx * fx + dz * fz, s = Math.abs(dx * fz - dz * fx); if (s > 1.4 || f > 0.8 || f < -1.2) continue; a.suytT = now + 8; this.sim.bus.emit('suyt', { x: a.x, z: a.z, who: 'minh', to: a.pid, mag: clamp((v - 3) / 8, 0.25, 1), v }); }
  }

  // ----- khách -----
  feel(kind, w, info) { if (this.kh) this.sim.g.fares.ease(this.kh.hit(kind, w, info)); }
  board(f) {
    if (f.cust.sc) { this.kh = null; return; } // khách có tên trong truyện đã có lời riêng, không chen vào
    const k = f.cust.k, day = this.sim.clock.day, n = this.sim.g.passport.rides, r = this.quen[k]; let i = 0; this.kh = f.khach = new Khach(k, () => hash(n * 31 + k, 7 + i++)); this.who = [f.name('vi'), f.name('en'), f.cust.face]; this.say.length = 0;
    if (r) this.say.push([4.2, Khach.again(r, k)]); const why = lyDo(f.dest.place, k, this.sim.clock.h, n + day); this.why = why; this.say.push([r ? 11 : 4.6, Khach.line(why, k)]); this.boardT = this.t;
  }
  leave(res) {
    const k = this.kh; if (!k) return; this.kh = null; this.sim.g.fares.khach = null; this.say.length = 0; const o = this.quen[k.k] || { n: 0 }; this.quen[k.k] = { n: o.n + 1, s: res.stars, w: k.worst ? k.worst.g : null, d: this.sim.clock.day }; this.done = { log: k.log, worst: k.worst, jolt: +k.jolt.toFixed(2), res };
  }
  speak(l, secs = 5, now = false) { const g = this.sim.g, en = lang() === 'en'; g.hud.toast(l[en ? 1 : 0], secs, en ? this.who[1] : this.who[0], this.who[2], now); this.said = l; }
  ahead() { // ngay trước mũi xe có người hay xe không: để khách trách cho đúng chỗ
    const P = this.P, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), g = this.sim.g, hit = (a, w) => { const dx = a.x - P.pos.x, dz = a.z - P.pos.z, f = dx * fx + dz * fz; return f > 0.3 && f < 8 && Math.abs(dx * fz - dz * fx) < w + f * 0.08; }; for (const a of g.crowd.all) if (!a.gone && !a.seat && hit(a, 1)) return 'nguoi'; for (const a of g.traffic.agents) if (hit(a, 1 + (a.r || 0.4) * 0.6)) return 'xe'; return null;
  }

  update(dt, sim) {
    const g = sim.g, P = this.P; this.t += dt; sim.cost.lai = P.ms; this.marks.update(P.pos.x, P.pos.z); this.spray.update(g.R && g.R.r ? g.R.r.domElement.height * 0.9 : 0);
    if (P.mode === 'bike') { this.water(dt); this.brush(); if (g.traffic.touch > 0) { const m = clamp(g.traffic.touch / 3, 0.15, 1); sim.bus.emit('va', this.here({ mag: m, vs: 'xe' })); this.feel('va_xe', 1 + m); } }
    if (g.traffic.honks.length) this.honk();
    const k = this.kh; if (!k) return; if (g.fares.state !== 'ride') { this.kh = null; this.say.length = 0; return; } if (P.mode !== 'bike' || !P.passenger || (g.story && (g.story.busy || g.story.ride))) return;
    if ((this.jamT -= dt) <= 0) { this.jamT = 0.6; let n = 0; if (Math.abs(P.speed) < 1.5) for (const a of g.traffic.agents) if (Math.hypot(a.x - P.pos.x, a.z - P.pos.z) < 8 && (a.v ?? 9) < 1.5) n++; this.jam = n; }
    const R = P.ride, s = R.s, hard = s.ax < -3; if (hard && !this.wasHard) this.front = this.ahead(); this.wasHard = hard; const x = this.x || (this.x = {});
    x.ax = s.ax; x.al = s.aLat; x.v = Math.abs(P.speed); x.rain = sim.clock.rain; x.roof = g.fields ? g.fields.shelter(P.pos.x, P.pos.z) === 1 : false; x.side = !R.f.road && !R.r.road && P.y > 0.08 && P.y < 0.7; x.ahead = this.front; x.jam = this.jam;
    const o = k.feel(dt, x); if (o.lose) g.fares.ease(o.lose); if (o.line) { this.speak(o.line, 5, true); for (const q of this.say) q[0] += 7; }
    if (this.say.length && this.t - this.boardT > this.say[0][0]) this.speak(this.say.shift()[1], 6.5);
  }
}
