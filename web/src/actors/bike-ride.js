// Người lái, xe và mặt đường gặp nhau ở đây: hỏi dưới từng bánh là gì (nhựa, đá, vạch sơn, nắp cống, lá; ướt hay khô, có vũng không),
// đưa vào bike-dyn.js, rồi giữ lại những gì người ngoài cần biết: xe nhún bao nhiêu, đuôi văng bao nhiêu, vừa qua cái hố nào. Không three.js.
import { clamp, damp, hash } from '../core/util.js';
import { K } from '../world/data.js';
import { Holes } from '../world/holes.js';
import { BIKE, approach } from './physics.js';
import { WHEEL, gripOf, newRide, rideStep, newSusp, suspStep, newBody, bodyStep, newHand, handStep, thumbSteer, thumbThrottle } from './bike-dyn.js';

const CAR = (r) => r.veh && !r.skip && !r.elev;

export class BikeRide {
  constructor(nav) {
    this.nav = nav; this.holes = new Holes(nav); this.s = newRide(); this.t = newSusp(); this.me = newBody(); this.pax = newBody(); this.hand = newHand();
    this.water = null; // (x, z) → { wet, puddle }: sim.surface, do actors/bike-sys.js gắn vào; chưa có thì dùng P.wet
    this.leaf = null;  // (x, z) → 0..1 lá rụng dày bao nhiêu
    this.f = { mat: 'nhua', wet: 0, pud: 0, mu: BIKE.mu, road: false, mark: null }; this.r = { ...this.f }; this.env = { muF: BIKE.mu, muR: BIKE.mu, slope: 0 };
    this.uf = 0; this.ur = 0; this.keep = 0; this.foot = 0; this.side = -1; this.dip = null; this.onHole = null; this.onSlip = null; this.slipT = 0; this.wetT = 0;
  }
  reset() { Object.assign(this.s, newRide()); Object.assign(this.t, newSusp()); Object.assign(this.me, newBody()); Object.assign(this.pax, newBody()); Object.assign(this.hand, newHand()); this.uf = this.ur = 0; this.dip = null; this.slipT = 0; }

  // dưới bánh ở (x, z) là gì
  under(x, z, y, wet, o) {
    const w = this.water ? this.water(x, z) : null; o.wet = w ? w.wet : wet ? 1 : 0; o.pud = w ? w.puddle : 0; o.mark = null; o.mat = 'nhua'; o.road = true;
    if (y < 0.7) {
      const h = this.nav.nearestRoad(x, z, 12, CAR);
      if (!h || h.d > h.r.w / 2) { o.mat = 'da'; o.road = false; } else {
        const r = h.r, i = h.seg, along = h.t, dx = r.p[i + 2] - r.p[i], dz = r.p[i + 3] - r.p[i + 1], L = Math.hypot(dx, dz) || 1, lat = ((z - h.pz) * dx - (x - h.px) * dz) / L, m = this.holes.mark(x, z);
        if (r.kind === K.pedestrian) o.mat = 'da'; o.mark = m; if (m && (m.k === 'cong' || m.k === 'song')) o.mat = 'thep'; else if (this.holes.paint(r, r.cum[i / 2] + along * L, lat)) o.mat = 'son';
      }
      if (o.mat !== 'thep' && this.leaf) { const l = this.leaf(x, z); if (l > 0.2 && hash(Math.floor(x / 1.7), Math.floor(z / 1.7)) < l * 0.5) o.mat = 'la'; }
    }
    o.mu = gripOf(o.mat, o.wet, o.pud); return o;
  }

  // P: người chơi (speed, yaw, phi, steer là của chung, hệ khác đẩy xe thì ở đây nghe theo); dir: { x, y } tay lái, ga; opt: { run, brake, touch }
  // Trả về quãng xe đi được [dx, dz] để phía ngoài lo va chạm.
  step(dt, P, dir, opt, slope, out) {
    const s = this.s, B = BIKE, pax = !!P.passenger, hx = Math.sin(P.yaw), hz = Math.cos(P.yaw); s.v = P.speed; s.yaw = P.yaw; s.phi = P.phi || 0; s.st = P.steer;
    this.under(P.pos.x + hx * WHEEL.f, P.pos.z + hz * WHEEL.f, P.y, P.wet, this.f); this.under(P.pos.x + hx * WHEEL.r, P.pos.z + hz * WHEEL.r, P.y, P.wet, this.r);
    const e = this.env; e.muF = this.f.mu; e.muR = this.r.mu; e.slope = slope;
    let st = dir.x, thr = dir.y > 0.05 ? dir.y : 0; const back = dir.y < -0.05 ? -dir.y : 0;
    if (opt.touch) { st = thumbSteer(st, s.v); thr = thumbThrottle(dir.y, dir.x); }
    // Phím bấm chỉ có bấm hoặc không; tay thật ngả xe từ từ: mới chạm thì ngả sáu phần, giữ thêm hơn nửa giây mới hết cỡ. Chạy chậm thì bẻ lái thẳng tay.
    this.keep = Math.abs(st) > 0.3 ? Math.min(1, this.keep + dt / 0.6) : 0; const fast = clamp((Math.abs(s.v) - 3.5) / 2.5, 0, 1), soft = 1 - 0.4 * fast * (1 - this.keep), turn = st * soft * (pax ? 1 - 0.12 * fast : 1);
    const n = Math.max(1, Math.ceil(dt * 60 - 0.01)), h = dt / n, x0 = s.x, z0 = s.z, u = this.u || (this.u = { thr: 0, full: false, brake: 0, steer: 0 });
    for (let i = 0; i < n; i++) {
      handStep(this.hand, thr, s.v > 0.3 ? back * (pax ? 0.85 : 1) : 0, !!opt.brake, h); u.thr = this.hand.thr; u.full = !!opt.run; u.brake = this.hand.brake; u.steer = turn;
      if (opt.touch && s.slip > 0.2 && u.brake < 0.7) { u.thr *= 0.4; u.brake *= 0.7; } // điện thoại: xe tự nới ga, nới phanh khi bánh bắt đầu sượt
      if (back > 0 && s.v <= 0.3 && !opt.brake) { s.v = approach(s.v, -B.reverse, 1.5, 1.5, h); s.ax = 0; u.thr = u.brake = 0; const k = Math.tan(turn * B.steerMax) / B.wheelbase; s.st = damp(s.st, turn, 9, h); s.yaw -= k * s.v * h; s.x += Math.sin(s.yaw) * s.v * h; s.z += Math.cos(s.yaw) * s.v * h; s.curv = k; s.beta *= 0.8; } // chống chân lùi xe
      else { if (s.v < 0 && thr <= 0) s.v = approach(s.v, 0, 2, 2, h); rideStep(s, u, h, e, pax); }
    }
    P.speed = s.v; P.yaw = s.yaw; P.phi = s.phi; P.steer = s.st; P.curv = s.curv; P.braking = u.brake; out[0] = s.x - x0; out[1] = s.z - z0; s.x = s.z = 0;
    // trượt thật (không phải sượt thoáng qua): báo một lần, kèm mặt đường đã gây ra
    if (s.slip > 0.45 && Math.abs(s.v) > 2) { if ((this.slipT += dt) > 0.12 && !this.told) { this.told = true; const o = this.r.mu <= this.f.mu ? this.r : this.f; this.onSlip && this.onSlip({ mat: o.mat, wet: o.wet, pud: o.pud, brake: u.brake, thr: u.thr, slip: s.slip, v: s.v }); } } else { this.slipT = 0; if (s.slip < 0.15) this.told = false; }
    // chân: đứng lại thì chống chân trái, lết bánh quá đà thì thò chân phía cua
    const want = s.foot > 0 ? 1 : Math.abs(s.v) < 0.45 ? 1 : Math.abs(s.v) < 1.2 && s.v > 0 && u.brake > 0 ? 0.5 : 0; if (want && this.foot < 0.15) this.side = s.foot > 0 ? Math.sign(s.phi || s.beta || 1) : -1; this.foot = damp(this.foot, want, want ? 11 : 6, dt);
  }

  // Giảm xóc: đi từng mẩu nhỏ của quãng vừa chạy, để khung hình thưa cũng không nhảy cóc qua ổ gà. (ax, az) → (bx, bz): xe đi từ đâu tới đâu.
  bounce(dt, P, ax, az, bx, bz, gy, slope) {
    if (dt <= 0) return; const v = Math.abs(P.speed), hx = Math.sin(P.yaw), hz = Math.cos(P.yaw), N = this.nav, S = this.s, n = Math.max(1, Math.min(14, Math.ceil(Math.max(Math.hypot(bx - ax, bz - az) / 0.09, dt * 60)))), h = dt / n, deck = P.y > 0.7, acc = clamp(S.ax, -9, 6);
    // bậc vỉa hè: bánh trước leo trước, bánh sau leo sau; phần còn lại (cả xe lên cao) do cao độ mặt đường lo
    const tf = clamp(N.groundY(bx + hx * WHEEL.f, bz + hz * WHEEL.f, P.y) - gy - slope * WHEEL.f, -0.05, 0.05), tr = clamp(N.groundY(bx + hx * WHEEL.r, bz + hz * WHEEL.r, P.y) - gy - slope * WHEEL.r, -0.05, 0.05);
    let gm = 0, gp = 0;
    for (let i = 1; i <= n; i++) {
      const k = i / n, x = ax + (bx - ax) * k, z = az + (bz - az) * k, m = (0.3 + v * 0.7) * h; this.uf += clamp(tf - this.uf, -m, m); this.ur += clamp(tr - this.ur, -m, m); let f = 0, r = 0;
      if (!deck) { const fx = x + hx * WHEEL.f, fz = z + hz * WHEEL.f; f = this.holes.height(fx, fz); r = this.holes.height(x + hx * WHEEL.r, z + hz * WHEEL.r); if (f < -0.007 && v > 0.8) { const q = this.holes.mark(fx, fz); if (q && q !== this.was) { this.was = q; if (q.k !== 'va') this.dip = { m: q, t: 0, g: 0, v }; } } }
      suspStep(this.t, this.uf + f, this.ur + r, acc, !!P.passenger, h); bodyStep(this.me, 0, this.t.seat, acc, P.lean, h); bodyStep(this.pax, 1, this.t.seat, acc, P.lean, h); gm = Math.max(gm, this.me.g); gp = Math.max(gp, this.pax.g);
    }
    this.g = gm; this.gp = gp; const d = this.dip; if (d) { d.g = Math.max(d.g, P.passenger ? gp : gm); d.t += dt; if (d.t > 0.12 + 1.6 / Math.max(2, v)) { this.dip = null; this.onHole && this.onHole(d); } }
  }
}
