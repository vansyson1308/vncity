// Nhịp của ngày và của tuần: những chỗ có giờ đông. Không đẻ thêm hạng người nào: mỗi chỗ hút là một chuyến đi trong sim/life.js, có người có tên, có nơi đi nơi về.
//   tập thể dục sáng (4.9 → 6.9): bãi thoáng quanh hồ và trong vườn hoa, đứng thành hàng, người cầm nhịp đứng đầu; sáng nào cũng vẫn người ấy đứng chỗ ấy.
//   chợ sáng (5.3 → 9.5): Đồng Xuân, Hàng Da, Châu Long, Cửa Nam, Bắc Qua · tan trường (16.2 → 17.4, thứ hai tới thứ sáu): phụ huynh đứng đợi ngoài cổng, trẻ con toả ra về
//   bữa trưa, bữa tối và quán khuya: người có việc tìm tới hàng ăn, hàng nước đang mở.
// Nguồn: tập ở hồ Gươm từ quãng 5 giờ sáng (VietnamPlus 1139350, VnExpress 947876, Giáo dục Việt Nam 133525); phố ẩm thực khuya (Hanoi Times, Tống Duy Tân). Giờ cổng trường, giờ chợ đông là ước đoán theo nếp chung.
import { hash } from '../core/util.js';
import { bio } from './bio.js';

// trường và chợ có tên trong OpenStreetMap, tâm nhà theo toạ độ của thành phố (trình duyệt không giữ danh sách nhà nên chép sẵn; tools/env_check.mjs soát lại với dữ liệu gốc)
export const PLACES = [['truong', 'Trường Mầm Non 1-6', -642.8, -335.4], ['truong', 'Trường Mầm non Đinh Tiên Hoàng', 478.6, -372.1], ['truong', 'Trường Mầm non Hoạ Mi', -384.5, -1148.7], ['truong', 'Trường Tiểu học Hồng Hà', -342, -781.1], ['truong', 'Trường Mầm non Hoa Mai', -941.7, -1578.7], ['truong', 'Mầm non Văn Miếu', -1665.7, 125.5],
  ['cho', 'Chợ Đồng Xuân', -300.9, -1025.4], ['cho', 'Chợ Bắc Qua', -223, -1054.1], ['cho', 'Chợ Cầu Đông', -193.4, -1003.6], ['cho', 'Chợ Hàng Da', -608, -294.2], ['cho', 'Chợ Cửa Nam', -1081.1, 76.2], ['cho', 'Chợ Châu Long', -1071.6, -1673.2]];
const N0 = (id, k) => `${id}:${k}`;

export class Rhythm {
  constructor() { this.name = 'nhip'; this.spots = null; this.pend = new Map(); this.fail = new Map(); this.turn = new Map(); this.rest = 0; this.near = []; this.t = 0; this.stats = { ru: 0, doi: 0 }; this.held = null; this.warm = false; }
  start(sim) { this.sim = sim; sim.life.nhip = this; }
  // cổng trường, cửa chợ: điểm trên hè sát mặt nhà quay ra phố gần nhất
  places() { return this.pl || (this.pl = PLACES.map(([kind, name, x, z], i) => ({ id: `${kind}:${i}`, i, kind, name, x, z }))); }
  gate(P) { // cổng: chỗ trên đường đi bộ gần nhà nhất; quay mặt vào nhà
    if (P.g !== undefined) return P.g; const L = this.sim.life, q = L.walk.snap(P.x, P.z, 90, (a) => !a.foot) || L.walk.snap(P.x, P.z, 90), o = []; if (!q) return (P.g = null); L.walk.at(q.path, q.s, o); const w = (q.path.r.w || 2) / 2 + (q.path.foot ? 0 : 1.1), side = (P.x - o[0]) * -o[3] + (P.z - o[1]) * o[2] > 0 ? 1 : -1, x = o[0] - o[3] * side * w, z = o[1] + o[2] * side * w; return (P.g = { x, z, yaw: Math.atan2(-o[3] * side, o[2] * side), hx: o[2], hz: o[3] }); } // đứng trên hè phía nhà, không đứng giữa đường
  school(from) { let best = null, bd = 420; for (const P of this.places()) if (P.kind === 'truong') { const d = Math.hypot(P.x - from.x, P.z - from.z); if (d < bd) { bd = d; best = P; } } const g = best && this.gate(best); return g ? { x: g.x, z: g.z } : null; }

  // bãi tập: khoảng thoáng cạnh lối dạo. Thử các điểm quanh lối đi, chọn chỗ xếp được nhiều người nhất.
  lawns(px, pz) {
    const F = this.sim.by.fauna, L = this.sim.life, out = []; if (!F) return out; if (this.sim.g.fields && !this.sim.by.surface.cover) { this.again = this.sim.clock.play + 0.5; return out; } /* chưa có ảnh tán lá mái che thì chưa biết chỗ nào thoáng */ for (const p of L.spots) { const x = p.p[0], z = p.p[1]; if (Math.abs(x - px) > 95 || Math.abs(z - pz) > 95 || p.len < 30) continue; if (this.pend.has(p.i)) { const g = this.pend.get(p.i); if (g) out.push(g); continue; } if (hash(p.i, 41) > 0.45) { this.pend.set(p.i, null); continue; }
      if (!this.sim.g.chunks.loaded.has(this.key(x, z))) { this.again = this.sim.clock.play + 1.5; continue; } /* ô chưa dựng xong: lát nữa soi lại */ let best = null, bn = 5; const o = []; for (let k = 0; k < 10; k++) { L.walk.at(p, p.len * (0.1 + 0.08 * k), o); for (const side of [-1, 1]) { const d = (p.r.w || 2) / 2 + 1.6, yaw = Math.atan2(-o[3] * side, o[2] * side), S = this.rows(F, o[0] - o[3] * side * d, o[1] + o[2] * side * d, yaw); if (S.length > bn) { bn = S.length; best = { id: `tap:${p.i}`, kind: 'tap', slots: S, x: S[0].x, z: S[0].z }; } } }
      if (best) for (const g of this.pend.values()) if (g && Math.hypot(g.x - best.x, g.z - best.z) < 45) { best = null; break; } this.pend.set(p.i, best); if (best) out.push(best); }
    return out;
  }
  // người cầm nhịp quay mặt về phía cả nhóm; mọi người đứng so le, cách nhau hơn một sải tay
  rows(F, x, z, yaw) { const c = Math.cos(yaw), s = Math.sin(yaw), S = [], at = (r, f, y) => { const q = { x: x + s * f + c * r, z: z + c * f - s * r, yaw: y, clip: 'theduc' }; if (F.ok(q.x, q.z, 0.45, 0.3) && this.sim.by.surface.roof(q.x, q.z)[0] < 0.3) S.push(q); }; at(0, 0, yaw); if (!S.length) return S; for (let i = 1; i <= 3; i++) for (let j = -2; j <= 2; j++) at(j * 1.55 + (i & 1 ? 0.4 : -0.35), i * 1.6, yaw + Math.PI + (hash(i, j + 9) - 0.5) * 0.16); return S; }
  key(x, z) { const b = this.sim.g.world.bounds; return Math.floor((x - b.x0) / 128) * 1000 + Math.floor((z - b.z0) / 128); }

  // những chỗ đang có giờ quanh (px, pz)
  scan(px, pz) {
    const c = this.sim.clock, h = c.h, wet = c.rain > 0.1, L = []; this.again = 0; if (h > 4.7 && h < 7 && !wet) for (const g of this.lawns(px, pz)) if (Math.hypot(g.x - px, g.z - pz) < 86) L.push({ ...g, h0: 4.85, h1: 6.75, act: 'theduc', n: g.slots.length });
    for (const P of this.places()) { if (Math.abs(P.x - px) > 130 || Math.abs(P.z - pz) > 130) continue; const g = this.gate(P); if (!g || Math.hypot(g.x - px, g.z - pz) > 110) continue; if (P.kind === 'truong' && !c.weekend && h > 16.1 && h < 17.4) { const s = [], F = this.sim.by.fauna; for (let i = 0; i < 13; i++) { const r = (i - 6) * 0.95 + (hash(P.i, i) - 0.5) * 0.5, f = -0.3 + hash(P.i, i + 20) * 1.1; const q = { x: g.x + g.hx * r + Math.sin(g.yaw) * f, z: g.z + g.hz * r + Math.cos(g.yaw) * f, yaw: g.yaw + (hash(P.i, i + 40) - 0.5) * 0.9 }; if (F && F.ok(q.x, q.z, 0.25, 0.1)) s.push(q); } if (s.length) L.push({ id: P.id, kind: 'truong', x: g.x, z: g.z, slots: s, n: s.length, h0: 16.2, h1: 17.25, act: 'don' }); } if (P.kind === 'cho' && h > 5.2 && h < 9.6) L.push({ id: P.id, kind: 'cho', x: g.x, z: g.z, n: 14, h0: 5.2, h1: 9.6, act: 'cho', gate: { x: g.x + Math.sin(g.yaw) * 0.6, z: g.z + Math.cos(g.yaw) * 0.6, cua: true } }); }
    const meal = (h > 6.3 && h < 8.6) || (h > 11.2 && h < 13.2) || (h > 17.8 && h < 20.5) ? 1 : h > 20.5 && h < 23.4 ? 0.45 : 0; if (meal) for (const ch of this.sim.life.chunks.values()) for (const v of ch.venues || []) if ((v.kind === 'an' || (h > 17 && v.kind === 'bia')) && Math.abs(v.x - px) < 80 && Math.abs(v.z - pz) < 80 && hash(Math.round(v.x * 7) ^ Math.round(v.z * 7), 3) < meal * (v.kind === 'an' ? 0.8 : 0.5)) L.push({ id: `quan:${Math.round(v.x * 10)}.${Math.round(v.z * 10)}`, kind: 'quan', x: v.x, z: v.z, v, n: 3, act: v.kind === 'an' ? 'an' : 'tra', h0: Math.floor(h * 2) / 2 - 0.3, h1: Math.floor(h * 2) / 2 + 0.7 });
    L.sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz)); this.near = L; this.nx = px; this.nz = pz; this.nh = h;
  }
  look(px, pz) { const c = this.sim.clock; if (Math.abs(c.h - (this.nh ?? -9)) > 0.12 || Math.hypot(px - this.nx, pz - this.nz) > 18 || (this.again && c.play > this.again)) this.scan(px, pz); }
  here(G) { const p = `n:${G.id}:`; let n = 0; for (const id of this.sim.life.active.keys()) if (id.startsWith(p)) n++; return n; }
  room() { const C = this.sim.g.crowd; let n = 0; for (const id of this.sim.life.active.keys()) if (id.startsWith('n:') && !id.startsWith('n:quan')) n++; return n < Math.max(6, Math.round(((C && C.max) || 20) * 0.5)); }
  share(G) { const C = this.sim.g.crowd, m = (C && C.max) || 20; return Math.min(Math.ceil(G.n * 0.85), Math.max(6, Math.round(m * 0.5))); } // một chỗ đông lấy nhiều nhất nửa số người của máy này, phố còn lại vẫn có người đi

  // Phố đã đủ người thì không ai được gọi thêm (lúc mở game cũng vậy: người đi đường có mặt trước khi các hệ ghi tên). Chỗ có giờ mà còn thiếu thì tìm sẵn một
  // người có hẹn, rồi một người khuất mắt nhường suất. Người đang được nhìn thấy, đang dở phản ứng, đang bán hàng thì không đụng tới.
  update(dt, sim) {
    if ((this.t -= dt) > 0) return; this.t = 0.5; const g = sim.g, C = g.crowd, P = g.player.pos, c = sim.clock; if (!C || !C.drop) return; this.look(P.x, P.z); const G = this.near.length && this.room() && this.near.find((q) => q.kind !== 'quan' && c.h > q.h0 + 0.1 && c.h < q.h1 - 0.1 && this.here(q) < this.share(q)); if (!G) return; if (this.t0 === undefined) this.t0 = c.play;
    this.warm = c.play - this.t0 < 2.5; if (this.warm) this.t = 0.08; if (this.held && (c.play - this.heldT > 6 || sim.life.active.has(this.held.id))) this.held = null; if (!this.held) { this.rest = 0; this.held = this.lure(P.x, P.z, G); this.heldT = c.play; } if (!this.held) return; sim.life.ln = 0; if (C.people.length < C.max * 0.9) return;
    const L = C.people; for (let i = L.length - 1; i >= 0; i--) { const a = L[i]; if (!a.pid || a.pid.startsWith('n:') || a.vendor || a.re || a.seat || a.sat || L.some((o) => o.mate === a) || this.seen(a.x, a.z, 62)) continue; C.drop(i); sim.life.active.delete(a.pid); sim.life.ledger.delete(a.pid); this.stats.doi++; break; }
  }
  // có đang trong khung hình không (rộng tay: hơn nửa vòng trước mặt), hoặc sát bên
  seen(x, z, far) { const e = this.sim.g.camera && this.sim.g.camera.matrixWorld.elements; if (!e) return false; const dx = x - e[12], dz = z - e[14], d = Math.hypot(dx, dz); return d < 12 || (d < far && -dx * e[8] - dz * e[10] > -0.2 * d); }
  // chỗ đứng đang trong mắt người chơi thì không hiện ra tại đó: lùi lại trên đường tới, ở quãng khuất, rồi đi bộ vào
  enter(T, px, pz) { const L = this.sim.life, C = this.sim.g.crowd; if (this.warm || (C && C.warming)) { T.seen = true; return T; } let o = L.pointAt(T, T.s); if (!this.seen(o[0], o[1], 62)) return T; const s0 = T.dir < 0 ? T.len : T.s; for (let s = s0; s > 0; s -= 4) { o = L.pointAt(T, s); const d = Math.hypot(o[0] - px, o[1] - pz); if (d > 94) return null; if (d > 15 && !this.seen(o[0], o[1], 62)) return Object.assign(T, { s, dir: 1, wait: 0, seen: true }); } return null; }

  // Có chỗ nào đang thiếu người không. Trả về một chuyến như life.passer, hoặc null. warm: vừa tới khu này thì ai đã tới giờ phải có mặt là đang đứng sẵn
  lure(px, pz, only = null) {
    const S = this.sim, life = S.life, c = S.clock; if (this.held && !only) { const T = this.held; this.held = null; return life.active.has(T.id) ? null : T; } this.look(px, pz); if (!this.near.length || (c.play < this.rest && !(S.g.crowd && S.g.crowd.warming))) return null;
    this.k = (this.k || 0) + 1; let tries = 0; for (let u = 0; u < Math.min(3, this.near.length); u++) { const G = only || this.near[(this.k + u) % this.near.length]; if (only && u) break; if ((G.kind === 'quan' && hash(this.k, u) < 0.6) || (G.kind !== 'quan' && (!this.room() || this.here(G) >= this.share(G)))) continue; for (let t = 0; t < 4; t++) { const k = (this.k * 7 + t * 3 + u) % G.n, id = `n:${N0(G.id, G.kind === 'cho' ? `${Math.floor(c.h * 4)}.${k}` : G.kind === 'quan' ? `${G.h0}.${k}` : k)}`; if (life.active.has(id) || life.ledger.has(id) || life.done.get(id) === c.day * 100 + 1) continue; const f = this.fail.get(id); if (f > c.play) continue; if (tries++) return null; this.lost = false; let T = this.trip(G, k, id, px, pz); if (T && G.slots) T = this.enter(T, px, pz); if (T) { this.stats.ru++; return T; } if (this.fail.size > 300) this.fail.clear(); this.fail.set(id, c.play + (this.lost ? 0.2 : 15 + (k % 5) * 4)); /* hướng này không thông (mặt hồ, ngõ cụt): lượt sau thử hướng nhà khác */ this.rest = c.play + 0.25; } } // tìm đường tốn công: mỗi lượt chỉ thử một người, ai không đi được thì lát nữa mới hỏi lại
    return null;
  }
  // cổng trường, cửa chợ thì đi theo phố; ngõ cụt trong khuôn viên không nối ra ngoài
  legs(from, to, kind) { const L = this.sim.life, W = L.walk, st = kind === 'truong' || kind === 'cho'; if (!st) return L.legsOf(from, to, 420); const ok = (a) => !a.foot, a = W.snap(from.x, from.z, 60, ok), b = W.snap(to.x, to.z, 60, ok), r = W.route(a, b, 420); if (!r || r.len < 6) return null; r.side0 = a.side; r.side1 = b.side; return r; }
  trip(G, k, id, px, pz) {
    const life = this.sim.life, c = this.sim.clock, r = (n) => hash(k * 131 + n, G.id.length * 977 + Math.round(G.x * 3)), hint = G.kind === 'tap' ? { job: r(1) < 0.78 ? 'huutri' : 'noitro', fem: r(2) < 0.72 } : G.kind === 'truong' ? { job: r(1) < 0.45 ? 'noitro' : r(1) < 0.8 ? 'vanphong' : 'huutri', fem: r(2) < 0.62 } : G.kind === 'cho' ? { job: r(1) < 0.6 ? 'noitro' : 'huutri', fem: r(2) < 0.82 } : null; const b = bio(id, hint); if (b.kid) return null;
    if (G.kind === 'tap' && r(4) < 0.12 && k) return null; // hôm nay có người nghỉ
    const nt = this.turn.get(id) || 0, a = r(5) * 6.283 + (G.kind === 'cho' ? k : 0) + nt * 2.4, D = 90 + r(6) * 70; let to = G.slots ? G.slots[k] : G.gate; if (G.v) { const cs = Math.cos(G.v.yaw), sn = Math.sin(G.v.yaw), q = (r(7) - 0.5) * 2; to = { x: G.v.x + sn * 1.9 + cs * q, z: G.v.z + cs * 1.9 - sn * q, venue: G.v, yaw: G.v.yaw + Math.PI }; }
    const from = { x: G.x + Math.cos(a) * D, z: G.z + Math.sin(a) * D, xa: true }, R = this.legs(from, to, G.kind); if (!R) { this.lost = nt < 7; if (this.lost) this.turn.set(id, nt + 1); if (this.turn.size > 400) this.turn.clear(); return null; } const v = life.speed(b), h0 = G.h0 + r(8) * (G.kind === 'cho' ? 0 : 0.3), h1 = G.h1 - r(9) * 0.25, secs = (c.h - h0) * c.rate, one = R.len / v; if (secs < 0) return null;
    const T = { b, id, legs: R.legs, len: R.len, side0: R.side0, side1: R.side1, v, act: G.act, i: 1, day: c.day, h1, one: G.kind === 'cho', from, to, s: 0, dir: 1, wait: 0 }; if (G.kind === 'cho') T.s = r(10) * R.len * 0.9; else if (secs < one) T.s = secs * v; else { const left = (h1 - c.h) * Math.min(c.rate, 3600); if (left < 4) return null; T.s = R.len; T.dir = -1; T.wait = left; }
    const o = life.pointAt(T, T.s); return Math.hypot(o[0] - px, o[1] - pz) > 91 ? null : T;
  }
}
