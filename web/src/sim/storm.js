// Một cơn mưa có đầu có cuối. Trời (engine/weather.js) chỉ lo mây, gió, hạt mưa; tệp này đọc trời rồi báo cho cả phố bằng sự kiện có nguyên nhân,
// và lo phần đồ vật: bạt kéo ra che hàng, nylon phủ gánh, áo mưa, nước nhỏ từ mép hiên, lá và túi bóng bay theo gió giật.
//   mua_sap (trời sầm, gió nổi) → gio (từng đợt giật) → mua pha 'giot' (giọt đầu) → mua pha 'ap' (ập xuống) → sam → tanh
// Ai kéo bạt sớm, ai đợi giọt đầu mới cuống lên là tính nết cố định của từng quán: tính theo mốc giờ của sự kiện, nên đi vòng một lượt quay lại vẫn thấy đúng cảnh.
import { hash, clamp, smooth } from '../core/util.js';
import { EV } from './kinds.js';
import { gust } from './wind.js';

// Nguồn: dông nhiệt đầu hè ở miền Bắc hay về chiều tối, gió giật tới trước rồi mưa mới xuống (Trung tâm Dự báo KTTV quốc gia trả lời VnExpress 2163220 về trận lốc bụi Hà Nội:
// gió xoáy tới trước mưa chừng hai mươi phút, giờ tan tầm). Trong game nén còn khoảng một phút. Quy tắc "người cẩn thận che trước một nửa" là đoán.
Object.assign(EV, {
  mua_sap: { r: 260, v: -0.05, a: 0.3, nho: 0 }, // mây đen kéo tới, sắp mưa: ai có việc nấy, thu đồ, kéo bạt, rảo chân
  tanh: { r: 260, v: 0.15, a: 0.1, nho: 0 },      // tạnh
  gio: { r: 60, v: 0, a: 0.15, nho: 0 },          // một đợt gió giật đi qua. dx, dz: hướng
});
export const COVER = 4; // số giây kéo xong một tấm bạt
const TARP = [[0.04, 0.14, 0.42], [0.05, 0.16, 0.45], [0.42, 0.44, 0.46], [0.3, 0.05, 0.05], [0.05, 0.24, 0.14], [0.45, 0.32, 0.05]];
const NYLON = [[0.1, 0.24, 0.5], [0.6, 0.62, 0.62], [0.5, 0.1, 0.18], [0.12, 0.35, 0.2], [0.55, 0.45, 0.1]];

export class Storm {
  constructor() { this.name = 'troi'; this.sap = null; this.mua = null; this.at = { sap: -1e9, mua: -1e9, ap: -1e9, tanh: -1e9 }; this.wet = false; this.poured = false; this.gt = 0; this.near = []; this.nearT = 0; this.tarps = []; this.bundles = []; this.bits = []; this.said = 0; }
  start(sim) {
    this.sim = sim; const W = sim.g.weather; W.strike = (delay, near) => { this.boom = { t: sim.clock.play + delay, near }; };
    sim.wind = () => [Math.cos(W.windA), Math.sin(W.windA), W.v.wind]; sim.gust = (x, z, t = sim.clock.play) => W.v.wind * gust(x, z, t, Math.cos(W.windA), Math.sin(W.windA)); W.gust = (x, z) => gust(x, z, sim.clock.play, Math.cos(W.windA), Math.sin(W.windA));
  }
  emit(type, e) { const s = this.sim, p = s.g.player.pos, q = { who: 'troi', x: p.x, z: p.z, ...e }; return s.bus.emit(type, q) || (q.from ? s.bus.emit(type, { ...q, from: null, sau: q.from.id }) : null); } // cả họ sự kiện của cơn mưa có thể đã đầy: vẫn phải báo, chỉ ghi lại số của việc trước
  update(dt, sim) {
    const W = sim.g.weather, v = W.v, t = sim.clock.play, A = this.at;
    // ----- trời đổi thì báo -----
    const soon = W.to === 'gather' || W.to === 'drops' || (W.to === 'cloudy' && W.queue.length && W.queue[0][0] === 'drizzle');
    if (soon && !this.sap && v.rain < 0.05) { A.sap = t; this.sap = this.emit('mua_sap', { moc: true, mag: W.to === 'cloudy' ? 0.35 : 0.9, con: W.to === 'cloudy' ? 60 : W.left + 6 }); }
    if (!this.wet && v.rain > 0.05) { this.wet = true; this.poured = false; A.mua = t; if (this.sap === null) A.sap = t; this.mua = this.emit('mua', { moc: true, mag: 0.3, pha: 'giot', from: this.sap }); }
    if (this.wet && !this.poured && v.rain > 0.5) { this.poured = true; A.ap = t; this.emit('mua', { moc: true, mag: 1, pha: 'ap', from: this.mua }); }
    if (this.wet && v.rain < 0.02) { this.wet = false; A.tanh = t; this.emit('tanh', { moc: true, mag: this.poured ? 1 : 0.5, from: this.mua }); this.sap = this.mua = null; } else if (this.sap && !this.wet && !soon && v.rain < 0.02 && t - A.sap > 5) this.sap = null; // trời dọa rồi thôi
    if (this.boom && t >= this.boom.t) { this.emit('sam', { mag: 0.4 + this.boom.near * 0.6, from: this.mua || this.sap }); this.boom = null; }
    if ((this.gt -= dt) <= 0) { this.gt = 0.25; const p = sim.g.player.pos, g = v.wind * gust(p.x, p.z, t, Math.cos(W.windA), Math.sin(W.windA)); const truoc = this.sap && !this.wet && W.to === 'gather' && W.left < 14 && (this.gioT || -99) < A.sap; /* gió luôn tới trước mưa, kể cả khi quãng này chưa có đợt giật nào */ if (truoc || (g > 0.92 && !this.high && t - (this.gioT || -99) > 9)) { this.gioT = t; this.emit('gio', { mag: clamp(g - 0.5, truoc ? 0.3 : 0, 1), dx: Math.cos(W.windA), dz: Math.sin(W.windA), from: this.sap }); } this.high = g > 0.75; }
    if ((this.nearT -= dt) <= 0) { this.nearT = 0.7; this.collect(sim); }
    this.scatter(dt, sim, t);
  }
  // bạt của một quán lúc này kéo được mấy phần. rank: tính nết (0 lo xa, 1 nước đến chân mới nhảy)
  open(rank, t = this.sim.clock.play) { const A = this.at, on = rank < 0.55 ? A.sap + 5 + rank * 50 : A.mua + 1.5 + (rank - 0.55) * 26, up = smooth(0, COVER, t - Math.min(on, A.mua > A.sap ? A.mua + 14 : 1e9)); if (on < -1e8) return 0; return A.tanh > A.mua ? up * (1 - smooth(0, COVER * 1.6, t - A.tanh - 14 - hash(rank * 1e6, 5) * 70)) : up; }
  // những quán chưa có mái ở quanh đây, và những gánh hàng đang đi
  collect(sim) {
    const p = sim.g.player.pos, S = sim.by.surface, L = this.tarps; L.length = 0; const live = sim.clock.play - this.at.sap < 1e8 && (this.sap || this.wet || sim.clock.play - this.at.tanh < 110); if (!live) return;
    for (const c of sim.life.chunks.values()) { if (Math.abs(c.x - p.x) > 150 || Math.abs(c.z - p.z) > 150) continue; for (const v of c.venues) { if ((v.x - p.x) ** 2 + (v.z - p.z) ** 2 > 72 * 72 || v.kind === 'cua' || v.kind === 'cattoc') continue; const T = v.tarp === undefined ? (v.tarp = this.frame(v, S)) : v.tarp; if (T) L.push(T); } }
    if (L.length > 26) { L.sort((a, b) => (a.x - p.x) ** 2 + (a.z - p.z) ** 2 - (b.x - p.x) ** 2 - (b.z - p.z) ** 2); L.length = 26; }
  }
  // khung của tấm bạt trước một quán: vừa đủ trùm chỗ ngồi. Quán tựa tường thì kéo từ tường ra, quán giữa hè thì bốn cọc. Quán đã có mái thì khỏi (null).
  frame(v, S) {
    const c = Math.cos(v.yaw), s = Math.sin(v.yaw); let x0 = 9, x1 = -9, z0 = 9, z1 = -9; for (const q of v.seats) { const dx = q.x - v.x, dz = q.z - v.z, lx = dx * c - dz * s, lz = dx * s + dz * c; x0 = Math.min(x0, lx); x1 = Math.max(x1, lx); z0 = Math.min(z0, lz); z1 = Math.max(z1, lz); } if (x1 < x0) return null;
    const wall = z0 > -0.1, zz = (z0 + z1) / 2, lx = (x0 + x1) / 2, mx = v.x + s * zz + c * lx, mz = v.z + c * zz - s * lx, r = S.roof(mx, mz); if (r[0] > 0.42 && S.cover) return null;
    const w = clamp(x1 - x0 + 1.0, 1.9, 4.6), back = wall ? 0.08 : z0 - 0.45, l = clamp(z1 - back + 0.45, 1.5, 3), id = Math.round(v.x * 10) ^ Math.imul(Math.round(v.z * 10), 7919), rank = hash(id, 1); if (S.ground.at(v.x + s * (back + l) + c * lx, v.z + c * (back + l) - s * lx)[0] > 0.15) return null; // không căng bạt ra lòng đường
    return { id, x: v.x + s * back + c * lx, z: v.z + c * back - s * lx, yaw: v.yaw, w, l, wall, rank, tint: TARP[(hash(id, 2) * TARP.length) | 0], y0: wall ? 2.45 + hash(id, 3) * 0.2 : 2.3, y1: 2.02 + hash(id, 4) * 0.1, kind: v.kind, v };
  }
  coat(a) { return a.coatC || (a.coatC = NYLON[(hash(a.b ? a.b.s : 1, 87) * NYLON.length) | 0]); }

  // ----- lá, giấy, túi bóng: nằm im trên hè, gió giật tới thì cuốn đi, chạm tường thì mắc lại -----
  scatter(dt, sim, t) {
    const W = sim.g.weather, nav = sim.g.nav, P = sim.g.player.pos, B = this.bits, lo = sim.g.quality.name === 'low', max = lo ? 16 : 60, wx = Math.cos(W.windA), wz = Math.sin(W.windA), lv = W.v.wind, soaked = W.soak[0] - W.soak[1] > 0.45; this.step = (this.step || 0) + 1; let tries = 2;
    if (B.length < max) { const i = B.length + this.step * 53; this.drop({ i: B.length, k: 0 }, P, i, t, wx, wz, false, sim); }
    for (let i = 0; i < B.length; i++) { const b = B[i], fly = b.y > b.gy + 0.02 || b.s > 0.05;
      if (!fly && (i + this.step) % 6) continue; const g = lv * gust(b.x, b.z, t, wx, wz), lift = soaked ? 0 : g - b.hold, h = fly ? dt : dt * 6;
      if (fly || lift > 0) { const want = Math.max(0, lift) * (b.k === 2 ? 5.2 : 4.2); b.s += (want - b.s) * (1 - Math.exp(-h * (want > b.s ? 2.5 : 1.1))); b.a += h * b.s * (1.5 + b.r * 2.5); b.vy += (Math.max(0, lift) * (b.k === 2 ? 11 : 8.5) * (0.55 + 0.45 * Math.sin(t * 1.7 + b.i * 1.7)) - (b.k === 2 ? 1.1 : 1.7) - b.vy * 0.9) * h; b.y += b.vy * h; const sw = Math.sin(t * 1.3 + b.i) * 0.5; b.x += (wx - wz * sw) * b.s * h; b.z += (wz + wx * sw) * b.s * h;
        if (b.s > 0.05 && ((i + this.step) & 7) === 0) { b.gy = nav.groundY(b.x, b.z); if (nav.collide(b, 0.16)) { b.s *= 0.3; } } if (b.y <= b.gy + 0.02) { b.y = b.gy + 0.02; b.vy = Math.abs(b.vy) * 0.25; if (b.s < 0.15) { b.s = 0; b.vy = 0; } } if (b.y > 7) b.vy = -0.4; }
      const dx = b.x - P.x, dz = b.z - P.z; if (dx * dx + dz * dz > 26 * 26 && tries-- > 0) this.drop(b, P, this.step + i * 7, t, wx, wz, true, sim); }
  }
  // thả một mẩu mới ở đầu gió, ngoài chỗ mắt đang chăm chú (từ 9 tới 25 m); chọn chỗ không phải mặt nước, không trong nhà
  drop(b, P, seed, t, wx, wz, again, sim) {
    const nav = sim.g.nav, r = (k) => hash(seed ^ Math.imul(b.i + 1, 2654435), k), a = Math.atan2(-wz, -wx) + (r(1) - 0.5) * (again ? 2.6 : 6.28), d = again ? 9 + r(2) * 16 : 4 + r(2) * 21, x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d; const q = { x, z }; if (nav.isWater(x, z)) return; nav.collide(q, 0.2); if (Math.abs(q.x - x) + Math.abs(q.z - z) > 0.6) return; if (sim.by.surface.roof(x, z)[0] > 0.8) return;
    const k = r(3); Object.assign(b, { x: q.x, z: q.z, gy: nav.groundY(q.x, q.z), k: k < 0.68 ? 0 : k < 0.86 ? 1 : 2, r: r(4), a: r(5) * 6.28, s: 0, vy: 0, hold: 0.3 + r(6) * 0.45 }); if (b.k === 2) b.hold *= 0.8; b.y = b.gy + 0.02; if (!again) this.bits.push(b);
  }
}
