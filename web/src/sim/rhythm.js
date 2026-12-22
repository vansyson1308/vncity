// Nhịp của ngày và của tuần: những chỗ có giờ đông. Không đẻ thêm hạng người nào: mỗi chỗ hút là một chuyến đi trong sim/life.js, có người có tên, có nơi đi nơi về.
//   tập thể dục sáng (4.9 → 6.9): bãi thoáng quanh hồ và trong vườn hoa, đứng thành hàng, người cầm nhịp đứng đầu; sáng nào cũng vẫn người ấy đứng chỗ ấy.
//   chợ sáng (5.3 → 9.5): Đồng Xuân, Hàng Da, Châu Long, Cửa Nam, Bắc Qua · tan trường (16.2 → 17.4, thứ hai tới thứ sáu): phụ huynh đứng đợi ngoài cổng, trẻ con toả ra về
//   bữa trưa, bữa tối và quán khuya: người có việc tìm tới hàng ăn, hàng nước đang mở.
// Nguồn: tập ở hồ Gươm từ quãng 5 giờ sáng (VietnamPlus 1139350, VnExpress 947876, Giáo dục Việt Nam 133525); phố ẩm thực khuya (Hanoi Times, Tống Duy Tân). Giờ cổng trường, giờ chợ đông là ước đoán theo nếp chung.
import { hash } from '../core/util.js';
import { bio } from './bio.js';

const SCHOOL = /^(Trường )?(Mầm [Nn]on|Tiểu học|THCS|THPT)/, MARKET = /^Chợ (Đồng Xuân|Hàng Da|Cửa Nam|Châu Long|Bắc Qua|Cầu Đông)$/;
const N0 = (id, k) => `${id}:${k}`;

export class Rhythm {
  constructor() { this.name = 'nhip'; this.spots = null; this.pend = new Map(); this.near = []; this.t = 0; this.stats = { ru: 0 }; }
  start(sim) { this.sim = sim; sim.life.nhip = this; }
  // cổng trường, cửa chợ: điểm trên hè sát mặt nhà quay ra phố gần nhất
  places() {
    if (this.pl) return this.pl; const W = this.sim.g.world, out = this.pl = []; for (const b of W.buildings) { const n = b.name >= 0 ? W.names[b.name] : ''; const kind = !n ? 0 : SCHOOL.test(n) ? 'truong' : MARKET.test(n) ? 'cho' : 0; if (!kind) continue; const p = b.p; let cx = 0, cz = 0; for (let i = 0; i < p.length; i += 2) { cx += p[i]; cz += p[i + 1]; } cx /= p.length / 2; cz /= p.length / 2; out.push({ id: `${kind}:${b.i}`, kind, name: n, x: cx, z: cz, b }); }
    return out;
  }
  gate(P) { // cổng: chỗ trên đường đi bộ gần nhà nhất; quay mặt vào nhà
    if (P.g !== undefined) return P.g; const L = this.sim.life, q = L.walk.snap(P.x, P.z, 90, (a) => !a.foot) || L.walk.snap(P.x, P.z, 90), o = []; if (!q) return (P.g = null); L.walk.at(q.path, q.s, o); const w = (q.path.r.w || 2) / 2 + (q.path.foot ? 0 : 1.1), side = (P.x - o[0]) * -o[3] + (P.z - o[1]) * o[2] > 0 ? 1 : -1, x = o[0] - o[3] * side * w, z = o[1] + o[2] * side * w; return (P.g = { x, z, yaw: Math.atan2(-o[3] * side, o[2] * side), hx: o[2], hz: o[3] }); } // đứng trên hè phía nhà, không đứng giữa đường
  school(from) { let best = null, bd = 420; for (const P of this.places()) if (P.kind === 'truong') { const d = Math.hypot(P.x - from.x, P.z - from.z); if (d < bd) { bd = d; best = P; } } const g = best && this.gate(best); return g ? { x: g.x, z: g.z } : null; }

  // bãi tập: khoảng thoáng cạnh lối dạo. Thử các điểm quanh lối đi, chọn chỗ xếp được nhiều người nhất.
  lawns(px, pz) {
    const F = this.sim.by.fauna, L = this.sim.life, out = []; if (!F) return out; for (const p of L.spots) { const x = p.p[0], z = p.p[1]; if (Math.abs(x - px) > 95 || Math.abs(z - pz) > 95 || p.len < 30) continue; if (this.pend.has(p.i)) { const g = this.pend.get(p.i); if (g) out.push(g); continue; } if (hash(p.i, 41) > 0.45) { this.pend.set(p.i, null); continue; }
      if (!this.sim.g.chunks.loaded.has(this.key(x, z))) continue; let best = null, bn = 5; const o = []; for (let k = 0; k < 10; k++) { L.walk.at(p, p.len * (0.1 + 0.08 * k), o); for (const side of [-1, 1]) { const d = (p.r.w || 2) / 2 + 1.6, yaw = Math.atan2(-o[3] * side, o[2] * side), S = this.rows(F, o[0] - o[3] * side * d, o[1] + o[2] * side * d, yaw); if (S.length > bn) { bn = S.length; best = { id: `tap:${p.i}`, kind: 'tap', slots: S, x: S[0].x, z: S[0].z }; } } }
      if (best) for (const g of this.pend.values()) if (g && Math.hypot(g.x - best.x, g.z - best.z) < 45) { best = null; break; } this.pend.set(p.i, best); if (best) out.push(best); }
    return out;
  }
  // người cầm nhịp quay mặt về phía cả nhóm; mọi người đứng so le, cách nhau hơn một sải tay
  rows(F, x, z, yaw) { const c = Math.cos(yaw), s = Math.sin(yaw), S = [], at = (r, f, y) => { const q = { x: x + s * f + c * r, z: z + c * f - s * r, yaw: y, clip: 'theduc' }; if (F.ok(q.x, q.z, 0.45, 0.3) && this.sim.by.surface.roof(q.x, q.z)[0] < 0.3) S.push(q); }; at(0, 0, yaw); if (!S.length) return S; for (let i = 1; i <= 3; i++) for (let j = -2; j <= 2; j++) at(j * 1.55 + (i & 1 ? 0.4 : -0.35), i * 1.6, yaw + Math.PI + (hash(i, j + 9) - 0.5) * 0.16); return S; }
  key(x, z) { const b = this.sim.g.world.bounds; return Math.floor((x - b.x0) / 128) * 1000 + Math.floor((z - b.z0) / 128); }

  // những chỗ đang có giờ quanh (px, pz)
  scan(px, pz) {
    const c = this.sim.clock, h = c.h, wet = c.rain > 0.1, L = []; if (h > 4.7 && h < 7 && !wet) for (const g of this.lawns(px, pz)) L.push({ ...g, h0: 4.85, h1: 6.75, act: 'theduc', n: g.slots.length });
    for (const P of this.places()) { if (Math.abs(P.x - px) > 130 || Math.abs(P.z - pz) > 130) continue; const g = this.gate(P); if (!g || Math.hypot(g.x - px, g.z - pz) > 110) continue; if (P.kind === 'truong' && !c.weekend && h > 16.1 && h < 17.4) { const s = [], F = this.sim.by.fauna; for (let i = 0; i < 13; i++) { const r = (i - 6) * 0.95 + (hash(P.b.i, i) - 0.5) * 0.5, f = -0.3 + hash(P.b.i, i + 20) * 1.1; const q = { x: g.x + g.hx * r + Math.sin(g.yaw) * f, z: g.z + g.hz * r + Math.cos(g.yaw) * f, yaw: g.yaw + (hash(P.b.i, i + 40) - 0.5) * 0.9 }; if (F && F.ok(q.x, q.z, 0.25, 0.1)) s.push(q); } if (s.length) L.push({ id: P.id, kind: 'truong', x: g.x, z: g.z, slots: s, n: s.length, h0: 16.2, h1: 17.25, act: 'don' }); } if (P.kind === 'cho' && h > 5.2 && h < 9.6) L.push({ id: P.id, kind: 'cho', x: g.x, z: g.z, n: 14, h0: 5.2, h1: 9.6, act: 'cho', gate: { x: g.x + Math.sin(g.yaw) * 0.6, z: g.z + Math.cos(g.yaw) * 0.6, cua: true } }); }
    const meal = (h > 6.3 && h < 8.6) || (h > 11.2 && h < 13.2) || (h > 17.8 && h < 20.5) ? 1 : h > 20.5 && h < 23.4 ? 0.45 : 0; if (meal) for (const ch of this.sim.life.chunks.values()) for (const v of ch.venues || []) if ((v.kind === 'an' || (h > 17 && v.kind === 'bia')) && Math.abs(v.x - px) < 80 && Math.abs(v.z - pz) < 80 && hash(Math.round(v.x * 7) ^ Math.round(v.z * 7), 3) < meal * (v.kind === 'an' ? 0.8 : 0.5)) L.push({ id: `quan:${Math.round(v.x * 10)}.${Math.round(v.z * 10)}`, kind: 'quan', x: v.x, z: v.z, v, n: 3, act: v.kind === 'an' ? 'an' : 'tra', h0: Math.floor(h * 2) / 2 - 0.3, h1: Math.floor(h * 2) / 2 + 0.7 });
    this.near = L; this.nx = px; this.nz = pz; this.nh = h;
  }
  // Có chỗ nào đang thiếu người không. Trả về một chuyến như life.passer, hoặc null. warm: vừa tới khu này thì ai đã tới giờ phải có mặt là đang đứng sẵn
  lure(px, pz) {
    const S = this.sim, life = S.life, c = S.clock; if (!this.near || Math.abs(c.h - (this.nh ?? -9)) > 0.12 || Math.hypot(px - this.nx, pz - this.nz) > 18) this.scan(px, pz); if (!this.near.length) return null;
    this.k = (this.k || 0) + 1; for (let u = 0; u < Math.min(3, this.near.length); u++) { const G = this.near[(this.k + u) % this.near.length]; for (let t = 0; t < 4; t++) { const k = (this.k * 7 + t * 3 + u) % G.n, id = `n:${N0(G.id, G.kind === 'cho' ? `${Math.floor(c.h * 4)}.${k}` : G.kind === 'quan' ? `${G.h0}.${k}` : k)}`; if (life.active.has(id) || life.ledger.has(id) || life.done.get(id) === c.day * 100 + 1) continue; const T = this.trip(G, k, id, px, pz); if (T) { this.stats.ru++; return T; } } }
    return null;
  }
  // cổng trường, cửa chợ thì đi theo phố; ngõ cụt trong khuôn viên không nối ra ngoài
  legs(from, to, kind) { const L = this.sim.life, W = L.walk, st = kind === 'truong' || kind === 'cho'; if (!st) return L.legsOf(from, to, 420); const ok = (a) => !a.foot, a = W.snap(from.x, from.z, 60, ok), b = W.snap(to.x, to.z, 60, ok), r = W.route(a, b, 420); if (!r || r.len < 6) return null; r.side0 = a.side; r.side1 = b.side; return r; }
  trip(G, k, id, px, pz) {
    const life = this.sim.life, c = this.sim.clock, r = (n) => hash(k * 131 + n, G.id.length * 977 + Math.round(G.x * 3)), hint = G.kind === 'tap' ? { job: r(1) < 0.78 ? 'huutri' : 'noitro', fem: r(2) < 0.72 } : G.kind === 'truong' ? { job: r(1) < 0.45 ? 'noitro' : r(1) < 0.8 ? 'vanphong' : 'huutri', fem: r(2) < 0.62 } : G.kind === 'cho' ? { job: r(1) < 0.6 ? 'noitro' : 'huutri', fem: r(2) < 0.82 } : null; const b = bio(id, hint); if (b.kid) return null;
    if (G.kind === 'tap' && r(4) < 0.12 && k) return null; // hôm nay có người nghỉ
    const a = r(5) * 6.283 + (G.kind === 'cho' ? k : 0), D = 90 + r(6) * 70; let to = G.slots ? G.slots[k] : G.gate; if (G.v) { const cs = Math.cos(G.v.yaw), sn = Math.sin(G.v.yaw), q = (r(7) - 0.5) * 2; to = { x: G.v.x + sn * 1.9 + cs * q, z: G.v.z + cs * 1.9 - sn * q, venue: G.v, yaw: G.v.yaw + Math.PI }; }
    const from = { x: G.x + Math.cos(a) * D, z: G.z + Math.sin(a) * D, xa: true }, R = this.legs(from, to, G.kind); if (!R) return null; const v = life.speed(b), h0 = G.h0 + r(8) * (G.kind === 'cho' ? 0 : 0.3), h1 = G.h1 - r(9) * 0.25, secs = (c.h - h0) * c.rate, one = R.len / v; if (secs < 0) return null;
    const T = { b, id, legs: R.legs, len: R.len, side0: R.side0, side1: R.side1, v, act: G.act, i: 1, day: c.day, h1, one: G.kind === 'cho', from, to, s: 0, dir: 1, wait: 0 }; if (G.kind === 'cho') T.s = r(10) * R.len * 0.9; else if (secs < one) T.s = secs * v; else { const left = (h1 - c.h) * Math.min(c.rate, 3600); if (left < 4) return null; T.s = R.len; T.dir = -1; T.wait = left; }
    const o = life.pointAt(T, T.s); return Math.hypot(o[0] - px, o[1] - pz) > 91 ? null : T;
  }
}
