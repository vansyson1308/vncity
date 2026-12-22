// Dân phố. Ai đang ở đâu là một phép tính, không phải một vòng lặp: mỗi ô 128 m có một số hộ dân cố định, mỗi người một lịch ngày (sim/plan.js),
// nên hỏi "7 giờ sáng thứ Hai ai đi ngang đây" là ra đúng những người ấy, hôm nào cũng thế. Năm mức tồn tại:
//   0 lý lịch: mã số, tên, nghề, lịch (không tốn gì, tính lại được bất cứ lúc nào)
//   1 đang có chuyến: biết đi từ đâu tới đâu, đã đi được bao xa (tính theo giờ)
//   2 sổ tay: người đã hiện ra trước mặt rồi khuất đi vẫn đi tiếp trên giấy, quay lại gặp đúng chỗ họ phải tới
//   3 nhập thân: có thân thể trong actors/crowd.js, tránh nhau, dừng, trú mưa
//   4 để ý tới mình: nghe, thấy, phản ứng, trò chuyện (sim/mind.js)
import { hash, clamp } from '../core/util.js';
import { CS, ZONE, zoneAt, isSolemn } from '../world/data.js';
import { bio, nha, seedOf } from './bio.js';
import { plan, shift } from './plan.js';
import { Walk } from './walk.js';

const POP = { [ZONE.old]: 72, [ZONE.french]: 44, [ZONE.city]: 46, [ZONE.badinh]: 26, [ZONE.bank]: 30 }; // số dân có tên mỗi ô; đủ ít để đi lại vài hôm là gặp mặt quen
const VIEW = 95;

export class Life {
  constructor({ world, clock, bus, memory }) {
    this.world = world; this.clock = clock; this.bus = bus; this.mem = memory; this.walk = new Walk(world); this.chunks = null; // Chunks.loaded, gán sau
    this.cells = new Map(); this.active = new Map(); this.ledger = new Map(); this.done = new Map(); this.q = []; this.queueT = -1; this.qAt = -1; this._o = [0, 0, 0, 0]; this.stats = { routes: 0, fail: 0, born: 0, back: 0, resident: 0, passer: 0 };
    this.spots = []; // chỗ thoáng để đi dạo, tập thể dục: các nút của lối quanh hồ, vườn hoa
    for (const p of this.walk.paths) if (p.foot && !p.ngo && p.len > 25 && p.r.kind !== 5) this.spots.push(p);
  }
  // ----- ô phố: nhà cửa, quán xá, và danh sách chuyến ra ngoài của hôm nay -----
  cell(cx, cz) {
    const k = cx * 1000 + cz, c = this.chunks && this.chunks.get(k); let q = this.cells.get(k);
    if (!q) { if (!c || !c.doors) return null; const b = this.world.bounds, x = b.x0 + (cx + 0.5) * CS, z = b.z0 + (cz + 0.5) * CS, nd = c.doors.length / 5; q = { k, cx, cz, x, z, doors: c.doors, venues: c.venues, n: nd < 2 || isSolemn(x, z) ? 0 : Math.round(POP[zoneAt(x, z)] * clamp(nd / 14, 0.25, 1)), day: -1, trips: [] }; this.cells.set(k, q); if (this.cells.size > 160) { const old = this.cells.keys().next().value; if (old !== k) this.cells.delete(old); } }
    if (c && c.venues && q.venues !== c.venues) { q.venues = c.venues; q.doors = c.doors || q.doors; } // ô phố vừa dựng lại: quán và ghế là những vật mới, đánh dấu ghế bận phải trúng đúng chúng
    if (q.day !== this.clock.day) { q.day = this.clock.day; q.trips = []; for (let i = 0; i < q.n; i++) { const b = bio(`d:${cx}:${cz}:${i}`); for (const t of plan(b, q.day, this.clock.dow)) q.trips.push({ b, ...t }); } }
    return q;
  }
  // ô phố dựng lại (đi xa rồi về, đổi độ nét) thì quán và ghế là những vật mới. Đừng đợi hàng người trống mới cập nhật: phố đông thì hàng có khi mấy phút không trống
  dongBo() { if (this.chunks) for (const [k, q] of this.cells) { const c = this.chunks.get(k); if (c && c.venues && q.venues !== c.venues) { q.venues = c.venues; q.doors = c.doors || q.doors; } } }
  // chuyến đi đã nhắm một quán từ trước lúc ô phố dựng lại: trả về đúng quán ấy của bây giờ, để ghế đổ và ghế mình đang ngồi được thấy đúng
  quanMoi(v) { if (!this.chunks) return v; for (const c of this.chunks.values()) if (c.venues && c.venues.includes(v)) return v; for (const c of this.chunks.values()) if (c.venues) for (const o of c.venues) if (o.kind === v.kind && Math.abs(o.x - v.x) + Math.abs(o.z - v.z) < 0.05) return o; return v; }
  home(b, q) { const n = q.doors.length / 5, i = (hash(seedOf(nha(b.id)), 90) * n) | 0; return { x: q.doors[i * 5], z: q.doors[i * 5 + 1], yaw: q.doors[i * 5 + 2] }; }
  // quán quen của một người: gần nhà, đúng loại, chọn theo tính chứ không phải gần nhất
  haunt(b, kind, q) { let best = null, bs = 1e9; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const c = this.cells.get((q.cx + dx) * 1000 + q.cz + dz) || (this.chunks.get((q.cx + dx) * 1000 + q.cz + dz)); if (!c || !c.venues) continue; for (const v of c.venues) { if (v.kind !== kind) continue; const s = Math.hypot(v.x - q.x, v.z - q.z) * (0.4 + hash(b.s ^ v.seed, 91)); if (s < bs) { bs = s; best = v; } } } return best; }
  // đích của một chuyến: { x, z, venue?, yaw?, name }
  goal(t, q, from) {
    const b = t.b, r = (k) => hash(b.s ^ Math.imul(q.day + 1, 7919), k + t.i);
    if (t.to === 've') return { ...this.home(b, q), cua: true };
    if (this.nhip && t.to === 'xa' && (t.act === 'hoc' || t.act === 'tanhoc')) { const g = this.nhip.school(from); if (g) return { ...g, xa: true }; } // cổng trường thật (sim/rhythm.js)
    if (t.to === 'ho') { let best = null, bs = 1e9; for (const p of this.spots) { const x = p.p[0], z = p.p[1], d = Math.hypot(x - from.x, z - from.z); if (d > 520 || d < 40) continue; const s = d * (0.5 + hash(b.s ^ p.i, 92)); if (s < bs) { bs = s; best = p; } } if (best) { this.walk.at(best, best.len * r(3), this._o); return { x: this._o[0], z: this._o[1] }; } }
    if (t.to === 'an' || t.to === 'trada' || t.to === 'caphe' || t.to === 'bia') { const v = this.haunt(b, t.to, q); if (v) { const c = Math.cos(v.yaw), s = Math.sin(v.yaw); return { x: v.x + s * 1.9 + c * (r(4) - 0.5) * 2, z: v.z + c * 1.9 - s * (r(4) - 0.5) * 2, venue: v, yaw: v.yaw + Math.PI }; } }
    if (t.to === 'cua') { const c = this.cells.get((q.cx + ((r(5) * 3) | 0) - 1) * 1000 + q.cz + ((r(6) * 3) | 0) - 1) || q, n = c.doors.length / 5, i = (r(7) * n) | 0; if (n) return { x: c.doors[i * 5], z: c.doors[i * 5 + 1], yaw: c.doors[i * 5 + 2], cua: true }; }
    const a = r(8) * 6.283, d = t.to === 'xa' ? 330 + r(9) * 160 : 140 + r(9) * 190; return { x: from.x + Math.cos(a) * d, z: from.z + Math.sin(a) * d, xa: t.to === 'xa' };
  }
  // giờ → quãng đã đi: trong một chuyến, đi tới nơi, ở lại, rồi về. secs: số giây thật kể từ lúc ra cửa, theo tốc độ trôi giờ hiện tại
  // Tới nơi thì ở lại cho hết giờ rồi mới về (ai theo chân cũng thấy hợp lý); chỉ hàng rong, đi dạo, quét đường mới đi đi lại lại. Sang nhà người ta thì ở trong nhà: null.
  where(t, len, v) { const secs = (this.clock.h - t.h0) * this.clock.rate, one = len / v, tot = Math.max(1, (t.h1 - t.h0) * this.clock.rate), stay = t.to === 'vong' ? 5 : Math.max(14, tot - 2 * one), round = one + stay; if (t.to === 'cua' && secs > one && secs < round) return null;
    if (t.to === 'xa' || t.to === 've' || t.act === 'lam') return secs < one ? [secs * v, 1, 0] : null; // đi một mạch, tới nơi là khuất vào trong nhà
    const lap = t.to === 'vong' ? Math.max(1, Math.floor(tot / (2 * round))) : 1, u = secs % (2 * round); if (secs > lap * 2 * round) return null; return u < one ? [u * v, 1, 0] : u < round ? [len, 1, round - u] : u < round + one ? [len - (u - round) * v, -1, 0] : [0, -1, 2 * round - u]; }

  legsOf(from, to, max = 900) { const a = this.walk.snap(from.x, from.z, 60), b = this.walk.snap(to.x, to.z, 60); this.stats.routes++; const r = this.walk.route(a, b, max); if (!r || r.len < 6) { this.stats.fail++; return null; } r.side0 = a.side; r.side1 = b.side; return r; }
  speed(b) { return (0.92 + hash(b.s, 93) * 0.42) * (b.kid ? 0.9 : b.age > 70 ? 0.6 : b.old ? 0.78 : 1) * (b.job === 'hangrong' ? 0.82 : 1) * (0.94 + b.tinh.voi * 0.2); }

  // Hàng xếp theo gần, theo quen, rồi theo hạng cố định của từng người: máy yếu thấy ít người hơn nhưng vẫn là đúng những người ấy.
  // Người kế tiếp nên hiện ra quanh (px, pz): trước hết là người trong sổ tay đang đi ngược lại gần, rồi dân phố đang có chuyến, thiếu nữa mới tới khách vãng lai.
  // Trả về { b, legs, len, s, dir, wait, act, to } · s: đã đi được bao nhiêu mét trên lộ trình · dir: 1 đang đi, -1 đang về
  next(px, pz, warm = false, loc = null) { // loc(trip, s, dir): có đáng hiện ra lúc này không (actors/crowd.js)
    for (const [id, e] of this.ledger) { if (this.active.has(id)) { this.ledger.delete(id); continue; } const p = this.onPaper(e); if (!p) { this.ledger.delete(id); continue; } const o = this.pointAt(e.trip, p.s); if (Math.hypot(o[0] - px, o[1] - pz) < VIEW - 4 && (!loc || loc(e.trip, p.s, p.dir))) { this.ledger.delete(id); this.stats.back++; return { ...e.trip, s: p.s, dir: p.dir, wait: p.wait, mood: e.mood, seen: true }; } }
    if (this.nhip && (this.ln = (this.ln || 0) + 1) % 2) { const T = this.nhip.lure(px, pz); if (T) return T; } // chỗ đang có giờ đông: bãi tập, cổng trường, chợ, hàng ăn (sim/rhythm.js)
    const b0 = this.world.bounds, cx = Math.floor((px - b0.x0) / CS), cz = Math.floor((pz - b0.z0) / CS), h = this.clock.h;
    if (warm) this.dongBo();
    const at = cx * 1000 + cz; if (warm && this.qAt !== at) { this.q.length = 0; this.queueT = -1; } // vừa vào game hay vừa nhảy sang phố khác: hàng cũ là của chỗ cũ, xếp lại ngay
    if (!this.q.length && this.clock.play > this.queueT) { this.qAt = at; // xếp hàng những chuyến đang diễn ra trong 5 × 5 ô; làm lại mỗi vài giây
      this.queueT = this.clock.play + (warm ? 0 : 2.5); for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { const q = this.cell(cx + dx, cz + dz); if (q) for (const t of q.trips) if (h >= t.h0 && h < t.h1 && !this.active.has(t.b.id) && !this.ledger.has(t.b.id) && this.done.get(t.b.id) !== q.day * 100 + t.i) this.q.push({ t, q, r: Math.abs(dx) + Math.abs(dz) + hash(t.b.s, 99) * 1.5 - this.mem.level(t.b.id) * 3 }); }
      this.q.sort((a, b) => b.r - a.r);
    }
    for (let k = 0; k < (warm ? 24 : 4) && this.q.length; k++) { const { t, q } = this.q.pop(); if (h >= t.h1 || this.active.has(t.b.id)) continue; const got = this.start(t, q, px, pz); if (got && (!loc || loc(got, got.s, got.dir))) { this.stats.resident++; return got; } }
    return null;
  }
  start(t, q, px, pz) {
    const b = t.b, a = t.to === 've' ? this.goal({ ...t, to: 'xa' }, q, this.home(b, q)) : this.home(b, q), to = this.goal(t, q, a);
    if (Math.min(Math.hypot(a.x - px, a.z - pz), Math.hypot(to.x - px, to.z - pz)) > 420) return null;
    if (!t.route) { t.route = this.legsOf(a, to) || 'x'; t.venue = to.venue || null; } if (t.route === 'x') return null;
    const v = this.speed(b), w = this.where(t, t.route.len, v); if (!w) return null; const trip = { b, id: b.id, legs: t.route.legs, len: t.route.len, side0: t.route.side0, side1: t.route.side1, v, act: t.act, vong: t.to === 'vong', i: t.i, day: q.day, h1: t.h1, one: t.to === 'xa' || t.to === 've' || t.act === 'lam', from: a, to };
    const o = this.pointAt(trip, w[0]); if (Math.hypot(o[0] - px, o[1] - pz) > VIEW - 4) return null; return { ...trip, s: w[0], dir: w[1], wait: w[2] };
  }
  // người đi ngang khu này từ đầu nọ sang đầu kia. Gần hai phần ba là người quen đường (q:...), cứ giờ này là đi qua đây, hôm sau lại gặp; còn lại là khách vãng lai (v:...), hết hôm nay thì thôi
  passer(px, pz, near = null) {
    const b0 = this.world.bounds, cx = Math.floor((px - b0.x0) / CS), cz = Math.floor((pz - b0.z0) / CS), n = (this.pn = (this.pn || 0) + 1), quen = hash(n, 5) < 0.62, id = quen ? `q:${cx}:${cz}:${Math.floor(this.clock.h * 2)}:${(hash(n, 6) * 26) | 0}` : `v:${cx}:${cz}:${this.clock.day * 24 + Math.floor(this.clock.h)}:${n}`, z = zoneAt(px, pz), h = this.clock.h, b = bio(id, { khach: quen ? 0 : h > 7.5 && h < 23.5 ? (z === ZONE.old ? 0.34 : z === ZONE.french ? 0.2 : 0.05) : 0.02 }); if (this.active.has(id) || this.ledger.has(id) || this.done.get(id) === this.clock.day || (b.kid && (h > 21 || h < 6))) return null;
    const r = (k) => hash(b.s, k), a0 = r(70) * 6.283, a1 = a0 + Math.PI + (r(71) - 0.5) * 1.6, pick = (k) => { const p = near[(r(k) * near.length) | 0]; this.walk.at(p, p.len * r(k + 1), this._o); return { x: this._o[0], z: this._o[1], xa: true }; }, on = near && near.length, A = on ? pick(75) : { x: px + Math.cos(a0) * (60 + r(72) * 90), z: pz + Math.sin(a0) * (60 + r(72) * 90), xa: true }; let B = on && r(79) < 0.6 ? pick(80) : { x: px + Math.cos(a1) * (90 + r(73) * 120), z: pz + Math.sin(a1) * (90 + r(73) * 120), xa: true }; if (Math.hypot(B.x - A.x, B.z - A.z) < 40) B = { x: A.x + Math.cos(a1) * 130, z: A.z + Math.sin(a1) * 130, xa: true }; const R = (r(81) < 0.4 && this.quaDay(A, B, px, pz, r)) || this.legsOf(A, B, 520); if (!R) return null; this.stats.passer++;
    return { b, id, legs: R.legs, len: R.len, side0: R.side0, side1: R.side1, v: this.speed(b), act: b.job === 'khach' ? 'thamquan' : b.job === 'hangrong' ? 'ban' : h > 18 ? 'dao' : 'viec', i: 0, day: this.clock.day, h1: 99, one: true, from: A, to: R.to || B, s: r(74) * R.len * 0.8, dir: 1, wait: 0 };
  }
  // lộ trình đi xuyên qua chính con đường mình đang đứng. Đường ngắn nhất ít khi chui vào ngõ nhỏ, không có cái này thì ngõ Phất Lộc đứng cả buổi chẳng thấy ai
  quaDay(A, B, px, pz, r) {
    const W = this.walk, m = W.snap(px, pz, 14); if (!m) return null; W.at(m.path, m.s, this._o); const M = { x: this._o[0], z: this._o[1], xa: true }, a = this.legsOf(A, M, 320); if (!a) return null; const u = a.legs[a.legs.length - 1]; if (u.path !== m.path) return null;
    for (let k = 0; k < 4; k++) { // đi tới rồi đi tiếp cùng chiều, không quay đầu giữa đường
      const w = r(82 + k) * 6.283, C = k ? { x: px + Math.cos(w) * 130, z: pz + Math.sin(w) * 130, xa: true } : B, b = this.legsOf(M, C, 320), v = b && b.legs[0]; if (!v || v.path !== m.path || v.dir !== u.dir || (b.legs.length === 1 && b.len < 20)) continue;
      return { legs: [...a.legs.slice(0, -1), { path: m.path, dir: u.dir, s0: u.s0, s1: v.s1 }, ...b.legs.slice(1)], len: a.len + b.len, side0: a.side0, side1: b.side1, to: C };
    }
    return null;
  }
  // người ngồi quán tới giờ về: chuyến đi từ ghế về nhà, và ngược lại chuyến từ nhà tới ghế
  leaveSeat(f) { const b = f.b, a = { x: f.x, z: f.z, yaw: f.yaw }; let to = null, R = null; for (let k = 0; k < 6 && !R; k++) { const r = hash(b.s, 71) * 6.283 + k * 1.05; to = { x: f.x + Math.cos(r) * 190, z: f.z + Math.sin(r) * 190, xa: true }; R = this.legsOf(a, to, 520); } if (!R) return null; /* hướng này không có đường thì về hướng khác, kẻo ngồi mãi */ return { b, id: f.pid, legs: R.legs, len: R.len, side0: R.side0, side1: R.side1, v: this.speed(b), act: 've', i: 0, day: this.clock.day, h1: 99, one: true, from: a, to, s: 0, dir: 1, wait: 0 }; }
  toSeat([F, i, S], px, pz) { const b = S.b; if (this.active.has(b.id)) return null; const a0 = hash(b.s ^ this.clock.day, 72) * 6.283, to = { x: F[i], z: F[i + 2], yaw: F[i + 3], pose: F[i + 4], sit: true }, a = { x: to.x + Math.cos(a0) * 80, z: to.z + Math.sin(a0) * 80, xa: true }, R = this.legsOf(a, to, 260); if (!R) return null; const o = this.pointAt(R, 0); if (Math.hypot(o[0] - px, o[1] - pz) > VIEW - 4) return null; return { b, id: b.id, legs: R.legs, len: R.len, side0: R.side0, side1: R.side1, v: this.speed(b), act: 'ngoi', i: 0, day: this.clock.day, h1: 99, one: true, from: a, to, s: 0, dir: 1, wait: 0 }; }
  // điểm trên lộ trình tại quãng s: [x, z, tx, tz, chặng, quãng trên đường]
  pointAt(trip, s, out = []) { let i = 0, u = s; while (i < trip.legs.length - 1 && u > Math.abs(trip.legs[i].s1 - trip.legs[i].s0)) { u -= Math.abs(trip.legs[i].s1 - trip.legs[i].s0); i++; } const l = trip.legs[i], q = l.s0 + l.dir * Math.min(u, Math.abs(l.s1 - l.s0)); this.walk.at(l.path, q, out); out[4] = i; out[5] = q; return out; }
  // ----- sổ tay: khuất mắt vẫn đi tiếp -----
  release(a) { this.active.delete(a.pid); if (!a.trip || a.trip.over || /:m\d*$/.test(a.pid)) return; /* bạn đi cùng khuất mắt là thôi, lần sau theo người kia ra lại */ this.ledger.set(a.pid, { trip: a.trip, s: a.trip.s, dir: a.trip.dir, wait: a.trip.wait || 0, play: this.clock.play, t: this.clock.t, mood: a.mood || null }); if (this.ledger.size > 260) this.ledger.delete(this.ledger.keys().next().value); }
  onPaper(e) { const T = e.trip; if (T.h1 < 90 && (this.clock.day !== T.day || this.clock.h > T.h1 + 0.4)) return null; let u = (this.clock.play - e.play) * T.v - e.wait * T.v, s = e.s, dir = e.dir; if (this.clock.t - e.t > 90) return null; if (u <= 0) return { s, dir, wait: -u / T.v }; s += u * dir; for (let k = 0; k < 40; k++) { if (s > T.len) { if (T.one) return null; s = 2 * T.len - s; dir = -1; } else if (s < 0) { if (T.one || T.day !== this.clock.day) return null; s = -s; dir = 1; } else break; } return { s, dir, wait: 0 }; }
  // tới nơi. Trả về false nếu chuyến đi kết thúc (khuất vào nhà, đi khỏi khu); true nếu ở lại rồi quay về
  arrive(a) { const T = a.trip; if (T.dir > 0 && T.to.cua && !T.one) { T.over = true; return false; } if (T.one || (T.dir < 0 && this.clock.h > T.h1)) { T.over = true; this.done.set(T.id, T.id[0] === 'q' ? this.clock.day : T.day * 100 + T.i); if (this.done.size > 900) this.done.delete(this.done.keys().next().value); return false; } T.dir = -T.dir; T.wait = T.dir < 0 ? (T.vong ? 5 : T.to.venue && !a.spot ? 8 : /* hết ghế thì về */ Math.max(14, (T.h1 - this.clock.h) * Math.min(this.clock.rate, 3600) - T.len / T.v)) : 6; return true; }

  // ----- người của một chỗ ngồi -----
  // hôm nay ai ngồi chiếc ghế ở (x, z)? null: vắng. Trả về { b, h0, h1 }
  sitter(x, z, role, h0, h1, kind = null) { const id = `s:${Math.round(x * 10)}:${Math.round(z * 10)}`, hint = role === 1 ? { job: 'buonban', fem: true, age: 48 + Math.round(hash(Math.round(x * 10), Math.round(z * 10)) * 28) } : role === 2 ? { job: 'huutri' } : role === 3 ? { job: kind === 'suaxe' || kind === 'cattoc' ? 'tho' : 'buonban' } : null, b = bio(id, hint), k = shift(b, this.clock.day, role, h0, h1); return k ? { b, h0: k[0], h1: k[1] } : null; }
  venueAt(x, z, r = 3.2) { const b0 = this.world.bounds, cx = Math.floor((x - b0.x0) / CS), cz = Math.floor((z - b0.z0) / CS); let best = null, bd = r * r; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const c = this.chunks && this.chunks.get((cx + dx) * 1000 + cz + dz); if (c && c.venues) for (const v of c.venues) { const d = (v.x - x) ** 2 + (v.z - z) ** 2; if (d < bd) { bd = d; best = v; } } } return best; }
}
