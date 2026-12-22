// Thú trong phố: sẻ nhặt vụn quanh quán, bồ câu trước nhà thờ, cò và cuốc ở Gò Rùa, dơi lúc nhá nhem, chuồn chuồn trước mưa, mèo trên yên xe, chó nằm cửa.
// Con nào cũng có chỗ ở cố định (băm từ ô phố), có giờ giấc, biết sợ, và biết nhớ mình (sim.memory với mã 'meo:...', 'cho:...').
// Tệp này chỉ tính: ai ở đâu, đang làm gì. Hình dáng và chuyển động nằm ở engine/critters.js.
//   chim (birds): { loai, x, y, z, yaw, an: dang làm gì, k: tiến độ 0..1, ph: pha riêng, cd: cỡ }  ·  thú bốn chân (pets): { id, meo, x, y, z, yaw, an, k, v, coat }
// Nguồn: sẻ nhà ở khu đông người chỉ bay khi người tới gần chừng 2,8 m, nơi vắng thì 6,2 m (Biodiversitas 2025, Bogor, smujo.id/biodiv 22933);
// sáng sớm trước Nhà thờ Lớn là của bồ câu và chim sẻ (Vietcetera, "Hà Nội, một ngày tĩnh lặng"); chim nước về Hồ Gươm, hay thấy nhất lúc sớm và chiều muộn (Tiền Phong 1840589, đọc qua tóm tắt).
// Số con mỗi đàn, tính nết chó mèo, dơi và chuồn chuồn là theo quan sát chung, không có số liệu.
import { hash, clamp, smooth, wrapAngle, TAU } from '../core/util.js';
import { CS } from '../world/data.js';

const SE = 0, BOCAU = 1, CO = 2, CUOC = 3, DOI = 4, CHUON = 5; export const LOAI = { SE, BOCAU, CO, CUOC, DOI, CHUON };
const SEE = 62; // thú hiện ra trong vòng này
const HEAR = { coi: [16, 0.95], coi_xe: [8, 0.3], sam: [400, 0.75], va: [16, 1], do: [12, 0.9], bong: [8, 0.8], cho_sua: [13, 0.55], suyt: [7, 0.8], gio: [60, 0.25] };

export class Fauna {
  constructor() { this.name = 'fauna'; this.homes = new Map(); this.flocks = new Map(); this.pets = []; this.birds = []; this.scanT = 0; this.k = 0; this.sky = []; this.todo = []; this.pet = null; this._p = { x: 0, z: 0 }; this.still = 0; this.stats = { bay: 0, sua: 0, chay: 0 }; }
  start(sim) { this.sim = sim; this.lo = sim.g.quality && sim.g.quality.name === 'low'; this.maxPet = this.lo ? 4 : 9; this.maxFlock = this.lo ? 3 : 7; sim.bus.on(Object.keys(HEAR), (e) => this.hear(e)); }

  // ----- chỗ đứng được: ngoài lòng đường, không dưới nước, không dính tường -----
  ok(x, z, r = 0.3, edge = 0.35) { const s = this.sim, nav = s.g.nav; if (s.by.surface.ground.at(x, z)[0] > -edge || nav.isWater(x, z)) return false; const p = this._p; p.x = x; p.z = z; nav.collide(p, r); return Math.abs(p.x - x) + Math.abs(p.z - z) < 0.02; }
  clear(ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az); return d < 0.05 || this.sim.g.nav.raycast(ax, az, (bx - ax) / d, (bz - az) / d, d + 0.15) >= d + 0.14; }
  // cả đoạn đi có nằm trên hè không
  path(ax, az, bx, bz) { if (!this.clear(ax, az, bx, bz)) return false; const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.8); for (let i = 1; i <= n; i++) if (this.sim.by.surface.ground.at(ax + (bx - ax) * i / n, az + (bz - az) * i / n)[0] > -0.15) return false; return true; }

  // Chỗ ở của thú trong một ô phố: tính một lần, ra đúng như thế ở mọi lần chơi.
  home(c) { const H = this.nest(c); while (!H.gen.next().done); H.done = true; return H; }
  // tìm chỗ ở cho cả ô tốn chừng mười mili giây (hỏi tường, hỏi mép đường), nên trong lúc chơi thì làm dần, mỗi khung một chút (xem scan)
  nest(c) { let H = this.homes.get(c.key ?? c.cx * 1000 + c.cz); if (H && H.c === c) return H; H = { c, flocks: [], pets: [], done: false }; H.gen = this.settle(c, H); this.homes.set(c.key ?? c.cx * 1000 + c.cz, H); if (this.homes.size > 80) this.homes.delete(this.homes.keys().next().value); return H; }
  *settle(c, H) {
    const s = Math.imul(c.cx + 11, 7919) ^ Math.imul(c.cz + 5, 104729), P = this.sim.life.spots; let n = 0;
    // sẻ: trước quán ăn, quán nước, cách chỗ ngồi một hai mét. Đậu nhờ mép hiên gần nhất khi bị xua.
    for (const v of c.venues) { if (n >= 5) break; if (H.flocks.some((f) => (f.x - v.x) ** 2 + (f.z - v.z) ** 2 < 26 * 26)) continue; if (!['an', 'caphe', 'trada', 'bia'].includes(v.kind)) continue; const q = Math.round(v.x * 10) ^ Math.imul(Math.round(v.z * 10), 31); if (hash(q, 1) > 0.6) continue;
      yield; for (let k = 0; k < 8; k++) { const lx = (hash(q, 10 + k) - 0.5) * 7, lz = 1.3 + hash(q, 20 + k) * 2.4, x = v.x + Math.sin(v.yaw) * lz + Math.cos(v.yaw) * lx, z = v.z + Math.cos(v.yaw) * lz - Math.sin(v.yaw) * lx, bx = v.x + Math.sin(v.yaw) * 0.6, bz = v.z + Math.cos(v.yaw) * 0.6; if (this.ok(x, z, 0.35, 0.5) && this.clear(bx, bz, x, z)) { H.flocks.push({ id: `se:${c.cx}.${c.cz}.${n}`, loai: SE, x, z, R: 1.3, n: 5 + ((hash(q, 3) * 5) | 0), s: q }); n++; break; } } }
    // không có quán thì có vườn hoa, lối dạo
    if (!n) for (const p of P) { const x = p.p[0], z = p.p[1]; if (Math.abs(x - c.x0) > CS / 2 || Math.abs(z - c.z0) > CS / 2 || hash(p.i, 77) > 0.5) continue; yield; if (this.ok(x, z, 1.2)) { H.flocks.push({ id: `se:${c.cx}.${c.cz}.${n}`, loai: SE, x, z, R: 2, n: 5 + ((hash(p.i, 3) * 6) | 0), s: p.i * 131 }); if (++n >= 2) break; } }
    // mèo: yên xe đỗ trước, không có thì bậc cửa. Chó: cửa nhà.
    const D = c.doors, S = c.saddles || [], nd = D.length / 5, ns = S.length / 3; const add = (o) => { if (H.pets.every((q) => Math.hypot(q.x - o.x, q.z - o.z) > 6)) H.pets.push(o); };
    const step = (i, side) => { const yaw = D[i * 5 + 2], x = D[i * 5] + Math.sin(yaw) * 0.45 + Math.cos(yaw) * side, z = D[i * 5 + 1] + Math.cos(yaw) * 0.45 - Math.sin(yaw) * side; if (!this.ok(x, z, 0.2, 0.3)) return null; for (const v of c.venues) for (const q of v.seats) if (Math.hypot(q.x - x, q.z - z) < 0.75) return null; for (let k = 0; k < ns; k++) if (Math.hypot(S[k * 3] - x, S[k * 3 + 1] - z) < 0.95) return null; return { x, z, yaw }; };
    for (let k = 0; k < 6; k++) { if (nd < 3 || hash(s, 30 + k) > [0.95, 0.85, 0.7, 0.6, 0.45, 0.3][k]) continue; const seed = s ^ Math.imul(k + 1, 15485863); let y = null, nha = null; if (ns && hash(seed, 1) < 0.75) { const i = (hash(seed, 2) * ns) | 0; y = { x: S[i * 3], z: S[i * 3 + 1], yaw: S[i * 3 + 2], cao: 0.63 }; } for (let t = 0; t < 14 && !nha; t++) { yield; let i = (hash(seed, 40 + t) * nd) | 0; if (y) { let bd = 1e9; for (let j = 0; j < nd; j++) { const d = Math.hypot(D[j * 5] - y.x, D[j * 5 + 1] - y.z) + hash(seed + t, j) * t; if (d < bd) { bd = d; i = j; } } } nha = step(i, (hash(seed, 60 + t) - 0.5) * 2.2); if (nha && y && !this.clear(nha.x, nha.z, y.x, y.z)) nha = null; } yield; if (nha) add(this.pet0(`meo:${c.cx}.${c.cz}.${k}`, true, seed, nha, y)); }
    for (let k = 0; k < 3; k++) { if (nd < 3 || hash(s, 50 + k) > [0.85, 0.6, 0.35][k]) continue; const seed = s ^ Math.imul(k + 7, 32452843); let nha = null; for (let t = 0; t < 14 && !nha; t++) { yield; nha = step((hash(seed, 40 + t) * nd) | 0, (hash(seed, 60 + t) - 0.5) * 1.8); } if (nha) add(this.pet0(`cho:${c.cx}.${c.cz}.${k}`, false, seed, nha, null)); }
  }
  pet0(id, meo, s, nha, yen) { const N = [nha]; for (let k = 0; k < 12 && N.length < 4; k++) { const a = hash(s, 100 + k) * TAU, d = 1.6 + hash(s, 120 + k) * 5, x = nha.x + Math.cos(a) * d, z = nha.z + Math.sin(a) * d; if (this.ok(x, z, 0.25, 0.4) && this.path(nha.x, nha.z, x, z)) N.push({ x, z, yaw: hash(s, 140 + k) * TAU }); } return { id, meo, s, nha, yen, N, x: nha.x, y: 0.16, z: nha.z, yaw: nha.yaw, coat: (hash(s, 5) * 5) | 0, cd: meo ? 0.95 + hash(s, 6) * 0.15 : 0.85 + hash(s, 6) * 0.35, nhat: hash(s, 7), an: 'ngu', k: 0, v: 0, st: null, stT: 0, to: null, cool: 0, ph: hash(s, 8) * 10, up: 0 }; }

  // Việc của một con vào lúc này nếu không ai làm phiền: theo giờ và theo ca nửa phút, tính được cả khi người chơi vắng mặt
  chore(q) {
    const c = this.sim.clock, h = c.h, slot = Math.floor((c.day * 1440 + c.h * 60) / 5.7 + hash(q.s, 9)), r = hash(q.s ^ Math.imul(slot, 40503), 1), wetOut = c.rain > 0.08;
    if (wetOut) return { an: r < 0.6 ? 'num' : 'ngu', at: this.khoRao(q) }; // mưa thì tìm mái hiên, không có thì vào hẳn trong nhà
    if (q.meo) { const nap = (h > 9.5 && h < 16.5) || h > 22.5 || h < 4.5; if (nap ? r < 0.86 : r < 0.3) return { an: 'ngu', at: q.yen || q.nha }; if (r < (nap ? 0.94 : 0.5)) return { an: 'liem', at: q.yen && r < 0.4 ? q.yen : q.nha }; if (r < 0.66) return { an: 'ngoi', at: q.N[(r * 97 % 1 * q.N.length) | 0] }; return { an: r < 0.82 ? 'rinh' : 'ngoi', at: q.N[(r * 53 % 1 * q.N.length) | 0] }; }
    const lazy = h > 10 && h < 16 ? 0.85 : h > 22 || h < 5 ? 0.95 : 0.55; if (r < lazy) return { an: r < lazy * 0.6 ? 'nam' : 'ngu', at: q.nha }; if (r < lazy + 0.2) return { an: 'ngoi', at: q.nha }; return { an: 'dung', at: q.N[(r * 71 % 1 * q.N.length) | 0] };
  }

  // chỗ khô gần nhất lách tới được. Bậc cửa nhà nào không có mái thì con vật chui qua cửa vào trong, tạnh mới ra
  khoRao(q) {
    if (q.kho) return q.kho; const S = this.sim.by.surface, mai = (x, z) => S && S.roof(x, z)[0] > 0.6; let best = null, bd = 9; for (const n of q.N) { const d = Math.hypot(n.x - q.nha.x, n.z - q.nha.z); if (mai(n.x, n.z) && d < bd) { bd = d; best = n; } }
    for (let k = 0; k < 28 && !(best && bd < 1.5); k++) { const a = hash(q.s, 200 + k) * TAU, d = 0.5 + k * 0.2, x = q.nha.x + Math.cos(a) * d, z = q.nha.z + Math.sin(a) * d; if (d < bd && mai(x, z) && this.ok(x, z, 0.2, 0.3) && this.path(q.nha.x, q.nha.z, x, z)) { bd = d; best = { x, z, yaw: q.nha.yaw }; } }
    return (q.kho = best || { x: q.nha.x - Math.sin(q.nha.yaw) * 0.8, z: q.nha.z - Math.cos(q.nha.yaw) * 0.8, yaw: q.nha.yaw, trong: true });
  }

  update(dt, sim) {
    const P = sim.g.player.pos, pv = Math.abs(sim.g.player.speed || 0); this.still = pv < 0.35 ? this.still + dt : 0; this.k++;
    if (this.todo.length) { const H = this.todo[0], t0 = performance.now(); let r; do r = H.gen.next(); while (!r.done && performance.now() - t0 < 0.5); if (r.done) { H.done = true; this.todo.shift(); this.scanT = 0; } }
    if ((this.scanT -= dt) <= 0) { this.scanT = 0.8; this.scan(sim, P); }
    let n = 0; const B = this.birds; for (const f of this.flocks.values()) { this.flock(f, dt, sim, P, pv); if (!f.hide) for (const b of f.b) if (b.st !== 'di') B[n++] = b; }
    n = this.heaven(sim, P, n); B.length = n; this.pet = null; let bd = 1.5; for (const q of this.pets) { this.live(q, dt, sim, P, pv); const d = Math.hypot(q.x - P.x, q.z - P.z); if (d < bd && q.st !== 'chay' && sim.g.player.mode === 'walk') { bd = d; this.pet = q; } } this.petD = bd;
  }
  scan(sim, P) {
    const want = [], pets = []; for (const c of sim.life.chunks.values()) { const b = sim.g.world.bounds; c.x0 = b.x0 + (c.cx + 0.5) * CS; c.z0 = b.z0 + (c.cz + 0.5) * CS; if (Math.abs(c.x0 - P.x) > CS / 2 + SEE || Math.abs(c.z0 - P.z) > CS / 2 + SEE || !c.doors) continue; const H = this.k < 3 ? this.home(c) : this.nest(c); if (!H.done) { if (!this.todo.includes(H)) this.todo.push(H); continue; } for (const f of H.flocks) want.push([Math.hypot(f.x - P.x, f.z - P.z), f]); for (const q of H.pets) pets.push([Math.hypot(q.nha.x - P.x, q.nha.z - P.z), q]); }
    for (const f of this.squares(sim)) want.push([Math.hypot(f.x - P.x, f.z - P.z), f]); want.sort((a, b) => a[0] - b[0]); const keep = new Set(); for (const [d, f] of want.slice(0, this.maxFlock)) if (d < SEE + 12) { keep.add(f.id); if (!this.flocks.has(f.id)) this.flocks.set(f.id, this.hatch(f, sim)); } for (const id of this.flocks.keys()) if (!keep.has(id)) this.flocks.delete(id);
    pets.sort((a, b) => a[0] - b[0]); const mua = sim.clock.rain > 0.06; const L = pets.filter(([d, q]) => { if (q.trong && mua) return false; return d < SEE; }).slice(0, this.maxPet).map((q) => q[1]); for (const q of L) if (!this.pets.includes(q)) { const w = q.trong ? { an: 'dung', at: q.kho } : this.chore(q); q.trong = false; q.st = null; q.x = w.at.x; q.z = w.at.z; q.y = this.floor(w.at); q.yaw = w.at.yaw; q.up = w.at.cao ? 1 : 0; q.an = w.an === 'rinh' ? 'ngoi' : w.an; q.v = 0; } this.pets = L;
  }
  floor(p) { return this.sim.g.nav.groundY(p.x, p.z) + (p.cao || 0); }
  // bồ câu: khoảng trống trước Nhà thờ Lớn và quanh tượng Lý Thái Tổ
  squares(sim) {
    if (this.sq) return this.sq; this.sq = []; for (const [id, r0, r1, n] of [['nha_tho_lon', 16, 48, 14], ['ly_thai_to', 9, 30, 12]]) { const s = (sim.g.sites || []).find((q) => q.id === id); if (!s) continue; let best = null, bs = -1; for (let i = 0; i < 90; i++) { const a = i * 2.4, d = r0 + (r1 - r0) * (i / 90), x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d; let sc = 0; for (const r of [0.6, 1.5, 2.6, 4]) if (this.ok(x, z, r, r)) sc += 1; sc -= d * 0.012; if (sc > bs) { bs = sc; best = { x, z }; } } if (best && bs > 1) this.sq.push({ id: `bocau:${id}`, loai: BOCAU, ...best, R: 3.6, n: this.lo ? 7 : n, s: n * 977 }); }
    if (!sim.life.chunks.size) this.sq = null; return this.sq || [];
  }
  hatch(f, sim) {
    const F = { ...f, b: [], at: { x: f.x, z: f.z }, st: 'dat', alarm: 0, calm: 0, chk: hash(f.s, 4) * 0.2, hide: false }; F.perch = this.perch(F, sim); const on = this.awake(F, sim); for (let i = 0; i < f.n; i++) { const a = hash(f.s, 200 + i) * TAU, d = Math.sqrt(hash(f.s, 220 + i)) * f.R; let x = f.x + Math.cos(a) * d, z = f.z + Math.sin(a) * d; if (!this.ok(x, z, 0.12, 0.2)) { x = f.x; z = f.z; } F.b.push({ loai: f.loai, i, x, y: sim.g.nav.groundY(x, z), z, yaw: hash(f.s, 240 + i) * TAU, an: 'dung', k: 0, ph: hash(f.s, 260 + i) * 10, cd: 0.92 + hash(f.s, 280 + i) * 0.18, t: hash(f.s, 300 + i) * 2, st: on ? 'dat' : 'di' }); } F.hide = !on; return F;
  }
  // chỗ đậu lánh: mép hiên gần đó; không có hiên thì cành cây, mái nhà thấp (trên không, cách mặt đất 5 m)
  perch(f, sim) { let best = null, bd = 22 * 22; for (const c of sim.life.chunks.values()) { const e = c.eaves; if (!e || Math.abs(c.x0 - f.x) > 100 || Math.abs(c.z0 - f.z) > 100) continue; for (let i = 0; i < e.length; i += 5) { const d = (e[i] - f.x) ** 2 + (e[i + 1] - f.z) ** 2; if (d < bd && d > 4) { bd = d; best = { x: e[i], z: e[i + 1], yaw: e[i + 2], w: e[i + 3], y: e[i + 4] + 0.2 }; } } } return best; }
  awake(f, sim) { const c = sim.clock; return c.h > (f.loai === BOCAU ? 5.4 : 5.2) + hash(f.s, 6) * 0.3 && c.h < (f.loai === BOCAU ? 17.6 : 18) + hash(f.s, 7) * 0.4 && c.rain < 0.12; }

  // cả đàn vụt bay. to: 'hien' (đậu mép hiên), 've' (quay lại chỗ kiếm ăn), 'di' (đi ngủ, đi trú mưa)
  flush(f, to, tx, tz, cause, sim, who) {
    const t = sim.clock.play, H = f.at, A = Math.atan2(H.z - tz, H.x - tx); f.st = 'bay'; f.to = to; f.alarm = to === 've' ? 0 : 1; f.calm = to === 'hien' ? 7 + hash(f.s, Math.floor(t) + 9) * 13 : 4; const Q = f.perch, L = to === 've' || !Q ? null : Q; let last = 0;
    for (const b of f.b) { const r = hash(f.s + b.i, Math.floor(t * 3)), d = Math.hypot(b.x - tx, b.z - tz); b.p0 = [b.x, b.y, b.z]; b.t0 = t + (to === 'hien' ? 0.04 + Math.min(d, 8) * 0.05 + r * 0.14 : r * 1.4); const u = hash(f.s + b.i, 300 + Math.floor(t));
      if (to === 've') { let x = f.x + (r - 0.5) * 2 * f.R, z = f.z + (u - 0.5) * 2 * f.R; if (!this.ok(x, z, 0.12, 0.2)) { x = f.x + (r - 0.5) * 0.4; z = f.z + (u - 0.5) * 0.4; } b.p1 = [x, sim.g.nav.groundY(x, z), z]; }
      else if (to === 'hien' && L) { const w = (b.i / Math.max(1, f.b.length - 1) - 0.5) * (L.w - 0.4) * 0.94 + (r - 0.5) * 1.1 * (L.w - 0.4) / Math.max(3, f.b.length); b.p1 = [L.x + Math.cos(L.yaw) * w, L.y, L.z - Math.sin(L.yaw) * w]; b.py = L.yaw + (u - 0.5) * 0.5; }
      else { const e = A + (r - 0.5) * 0.8, D = to === 'di' ? 26 : 9; b.p1 = [H.x + Math.cos(e) * D, 13 + u * 5, H.z + Math.sin(e) * D]; if (to === 'hien') { b.p1 = [f.x + (r - 0.5) * f.R * 2, sim.g.nav.groundY(f.x, f.z), f.z + (u - 0.5) * f.R * 2]; if (!this.ok(b.p1[0], b.p1[2], 0.12, 0.2)) { b.p1[0] = f.x; b.p1[2] = f.z; } b.loop = 1; } } // không có hiên: bay một vòng rồi đáp lại chỗ cũ
      const far = Math.hypot(b.p1[0] - b.x, b.p1[2] - b.z), up = to === 've' ? 1.2 : to === 'di' ? 3 : 3.4 + r * 2.2, wide = (to === 've' ? 1.5 : 4.5) + u * 2.5; b.c0 = [b.x + Math.cos(A + (r - 0.5)) * 2.6, Math.max(b.y, b.p1[1]) + up, b.z + Math.sin(A + (r - 0.5)) * 2.6]; b.c1 = [b.p1[0] + (b.x - b.p1[0]) * 0.25 + Math.cos(A + u * 2 - 1) * wide * 0.3, b.p1[1] + up * 0.8, b.p1[2] + (b.z - b.p1[2]) * 0.25 + Math.sin(A + u * 2 - 1) * wide * 0.3]; b.T = (to === 've' ? 1.6 : 2) + far * 0.09 + r * 0.7 + (b.loop ? 3 : 0); b.st = 'bay'; last = Math.max(last, b.t0 + b.T); }
    f.end = last; if (to === 'hien') { this.stats.bay++; sim.bus.emit('chim_bay', { who: who || f.id, dan: f.id, x: H.x, z: H.z, mag: Math.min(1, f.n / 9), loai: f.loai, from: cause || null }); }
  }
  flock(f, dt, sim, P, pv) {
    const t = sim.clock.play, on = this.awake(f, sim), near = (f.x - P.x) ** 2 + (f.z - P.z) ** 2 < 55 * 55;
    if (f.hide) { if (on && (f.calm -= dt) <= 0) { f.hide = false; for (const b of f.b) { const a = hash(f.s + b.i, 3) * TAU; b.x = f.x + Math.cos(a) * 16; b.z = f.z + Math.sin(a) * 16; b.y = 14; b.st = 'dat'; } this.flush(f, 've', f.x + 1, f.z, null, sim); } return; }
    if (f.st === 'bay') { for (const b of f.b) this.fly(b, t, dt); if (t > f.end) { if (f.to === 'di') { f.hide = true; f.calm = 5; for (const b of f.b) b.st = 'di'; } else { f.st = f.to === 've' ? 'dat' : f.perch ? 'dau' : 'dat'; for (const b of f.b) { b.loop = 0; b.t = hash(b.i, f.k = (f.k || 0) + 1) * 2; } } } return; }
    if (!on) { this.flush(f, 'di', f.x + 1, f.z, null, sim); return; }
    if (f.st === 'dau') { f.calm -= dt; for (const b of f.b) { b.an = 'dau'; b.k = 0; if (near && (b.t -= dt) < 0) { b.t = 0.6 + hash(b.i, Math.floor(t * 2)) * 3; b.yaw = b.py + (hash(b.i, Math.floor(t * 2) + 5) - 0.5) * 1.6; } } if (f.calm < 0) { const d = Math.hypot(P.x - f.x, P.z - f.z); if (d > 4 || (d > 2 && this.still > 3)) this.flush(f, 've', f.x + 1, f.z, null, sim); else f.calm = 3; } return; }
    // đang ở dưới đất
    if ((f.chk -= dt) <= 0) { f.chk = 0.14; const d = Math.hypot(P.x - f.x, P.z - f.z), bike = sim.g.player.mode === 'bike', reach = f.R * 0.7 + (bike ? 2.6 + pv * 0.35 : pv < 0.5 ? (this.still > 4 ? 0.2 : 0.9) : pv < 2.4 ? 2.4 : 4.4); if (d < reach) { this.flush(f, 'hien', P.x, P.z, null, sim, 'minh'); return; }
      if (near) { for (const a of sim.g.traffic.agents) { const big = a.type >= 3; if (Math.abs(a.x - f.x) > 5 || Math.abs(a.z - f.z) > 5 || a.v < 2.5) continue; if (Math.hypot(a.x - f.x, a.z - f.z) < f.R + (big ? 1.5 : 0.45)) { this.flush(f, 'hien', a.x, a.z, null, sim); return; } }
        for (const a of sim.g.crowd.people) { if (a.gone || Math.abs(a.x - f.x) > 5 || Math.abs(a.z - f.z) > 5) continue; const e = Math.hypot(a.x - f.x, a.z - f.z); if (e < 1 || (a.v > 1.9 && e < 2.6)) { this.flush(f, 'hien', a.x, a.z, null, sim, a.pid); return; } } } }
    if (!near && (this.k + f.n) % 4) return; const h = near ? dt : dt * 4;
    for (const b of f.b) { b.t -= h; if (b.st === 'hop') { b.k += h / (b.loai === SE ? 0.2 : 0.55 + b.q * 0.8); const k = Math.min(1, b.k); b.x = b.a0 + (b.a1 - b.a0) * k; b.z = b.b0 + (b.b1 - b.b0) * k; if (b.k >= 1) { b.st = 'dat'; b.an = 'dung'; b.t = b.loai === SE ? 0.05 + hash(b.i, this.k) * 0.7 : 0.1; } continue; }
      if (b.an === 'mo') { b.k += h / 0.42; if (b.k >= 1) { b.k = 0; b.an = 'dung'; b.t = 0.1 + hash(b.i + 3, this.k) * 0.8; } continue; }
      if (b.t > 0) continue; const r = hash(b.i * 7 + f.n, this.k), u = hash(b.i * 7 + f.n, this.k + 7); if (r < 0.52) { b.an = 'mo'; b.k = 0; } else if (r < 0.62) { b.t = 0.4 + u; b.yaw += (u - 0.5) * 2; } else { const dh = Math.atan2(f.x - b.x, f.z - b.z), off = Math.hypot(f.x - b.x, f.z - b.z) > f.R; b.yaw = off ? dh + (u - 0.5) : b.yaw + (u - 0.5) * 2.4; const L = b.loai === SE ? 0.1 + r * 0.16 : 0.25 + u * 0.7, x = b.x + Math.sin(b.yaw) * L, z = b.z + Math.cos(b.yaw) * L; if (!off && !this.ok(x, z, 0.1, 0.15)) { b.yaw = dh; b.t = 0.2; continue; } b.a0 = b.x; b.b0 = b.z; b.a1 = x; b.b1 = z; b.st = 'hop'; b.an = b.loai === SE ? 'nhay' : 'di'; b.k = 0; b.q = L; } }
  }
  // bay theo một đường cong ba khúc, tính từ giờ nên nhanh chậm khung hình không đổi kết quả
  fly(b, t, dt) {
    const k = (t - b.t0) / b.T; if (k < 0) { b.an = 'dung'; return; } if (k >= 1) { if (b.st === 'bay') { b.x = b.p1[0]; b.y = b.p1[1]; b.z = b.p1[2]; b.st = 'dat'; b.an = 'dau'; b.nghieng = 0; if (b.py !== undefined) b.yaw = b.py; } return; }
    const s = k < 0.12 ? k * k / 0.24 + k * 0.5 : k - 0.0, e = clamp(s, 0, 1), i = 1 - e, A = i * i * i, B = 3 * i * i * e, C = 3 * i * e * e, D = e * e * e; let x = A * b.p0[0] + B * b.c0[0] + C * b.c1[0] + D * b.p1[0], z = A * b.p0[2] + B * b.c0[2] + C * b.c1[2] + D * b.p1[2]; const y = A * b.p0[1] + B * b.c0[1] + C * b.c1[1] + D * b.p1[1];
    if (b.loop) { const a = k * TAU + b.ph, w = 5 * Math.sin(k * Math.PI); x += Math.cos(a) * w; z += Math.sin(a) * w; } const vx = x - b.x, vz = z - b.z; if (vx * vx + vz * vz > 1e-7) { const yw = Math.atan2(vx, vz), tr = wrapAngle(yw - b.yaw); b.yaw += tr * Math.min(1, dt * 12); b.nghieng = clamp(tr * 2, -0.7, 0.7); } b.x = x; b.y = y; b.z = z; b.an = k > 0.88 ? 'luon' : 'bay'; b.k = k;
  }
  hear(e) {
    const [R, p] = HEAR[e.type], sim = this.sim; for (const f of this.flocks.values()) { if (f.st !== 'dat' || f.hide) continue; const d = Math.hypot(e.x - f.x, e.z - f.z), r = f.loai === BOCAU ? R * 0.8 : R; if (d > r || hash(f.s, e.id) > p * (e.mag ?? 1) * (1.3 - d / r)) continue; this.flush(f, 'hien', e.x, e.z, e, sim); }
    for (const q of this.pets) { if (e.who === q.id) continue; const d = Math.hypot(e.x - q.x, e.z - q.z); if (e.type === 'gio' || d > R) continue; if (q.meo) { const near = d < 5 || e.type === 'sam' || e.type === 'va' || (e.type === 'cho_sua' && d < 8); if (near && hash(q.s, e.id) < p * 0.9) this.scare(q, e.x, e.z); else if (q.an === 'ngu' || q.an === 'liem') { q.st = 'nghe'; q.stT = 1.6; q.look = { x: e.x, z: e.z }; } } else if (e.type === 'cho_sua' || ((e.type === 'coi' || e.type === 'coi_xe' || e.type === 'va') && d < 9)) { if (hash(q.s, e.id) < 0.42 * sim.bus.fade(e)) this.bark(q, e.x, e.z, e, 0.5 + hash(q.s, e.id + 1)); else { q.st = q.st || 'nghe'; q.stT = 1.8; q.look = { x: e.x, z: e.z }; } } else if (e.type === 'sam') { q.st = 'so'; q.stT = 7; q.go = (sim.clock.rain > 0.08 && q.kho) || q.nha; } }
  }
  scare(q, x, z) { if (q.st === 'chay' || q.st === 'nup') return; this.stats.chay++; q.st = 'chay'; q.from = { x, z }; let best = q.nha, bs = -1e9; for (const n of q.N) { const s = Math.hypot(n.x - x, n.z - z) - 0.5 * Math.hypot(n.x - q.x, n.z - q.z); if (s > bs && (n === q.nha || this.path(q.x, q.z, n.x, n.z))) { bs = s; best = n; } } q.go = this.sim.clock.rain > 0.08 && q.kho && this.path(q.x, q.z, q.kho.x, q.kho.z) ? q.kho : best; q.stT = 6; }
  bark(q, x, z, cause, wait = 0.4) { if (this.sim.clock.play < q.cool || q.st === 'sua') return; q.cool = this.sim.clock.play + 26 + hash(q.s, this.k) * 45; q.st = 'sua'; q.stT = wait + 1.5 + hash(q.s, this.k + 1) * 1.4; q.wait = wait; q.cause = cause; q.look = { x, z }; q.said = false; }
  // đi tới một điểm trên hè; tới nơi trả về true
  walk(q, to, v, dt, sim) { const dx = to.x - q.x, dz = to.z - q.z, d = Math.hypot(dx, dz), cao = to.cao || 0; if (q.up && (!cao || d > 0.4)) { q.up = Math.max(0, q.up - dt * 3); q.y = sim.g.nav.groundY(q.x, q.z) + 0.63 * q.up; q.an = 'nhay'; q.k = q.up; if (q.up > 0) { q.x += dx / (d || 1) * dt * 1.5; q.z += dz / (d || 1) * dt * 1.5; return false; } }
    if (d < (cao ? 0.75 : 0.08) || (cao && q.up)) { if (!cao) return true; q.up = Math.min(1, (q.up || 0) + dt * 3); q.an = 'nhay'; q.k = q.up; const k = Math.min(1, dt * 3 / Math.max(0.01, 1.001 - q.up + dt * 3)); q.x += dx * k; q.z += dz * k; q.y = sim.g.nav.groundY(q.x, q.z) + cao * smooth(0, 1, q.up) + 0.12 * Math.sin(q.up * 3.14); if (q.up < 1) return false; q.x = to.x; q.z = to.z; return true; }
    const yw = Math.atan2(dx, dz); q.yaw += wrapAngle(yw - q.yaw) * Math.min(1, dt * 7); q.v += (v - q.v) * Math.min(1, dt * 5); const s = Math.min(d, q.v * dt); q.x += dx / d * s; q.z += dz / d * s; q.y = sim.g.nav.groundY(q.x, q.z); q.an = q.v > 1.9 ? 'chay' : 'di'; q.dist = (q.dist || 0) + s; return false; }
  live(q, dt, sim, P, pv) {
    const t = sim.clock.play, d = Math.hypot(q.x - P.x, q.z - P.z), foot = sim.g.player.mode === 'walk', lv = sim.memory.level(q.id), far = d > 40; if (far && (this.k + (q.s & 3)) % 4) return; if (far) dt *= 4; q.stT -= dt; const O = this;
    // ----- xe tới sát thì tránh; chó thì sủa xe lạ dừng trước cửa, bóp còi -----
    if ((this.k + (q.s & 7)) % 8 === 0) { for (const a of sim.g.traffic.agents) { const e = Math.hypot(a.x - q.x, a.z - q.z); if (e > 7) continue; if (e < (a.type >= 3 ? 2.4 : 1.5) && a.v > 1.5 && !q.up) { if (q.meo) this.scare(q, a.x, a.z); else if (q.st !== 'tranh' && q.go !== q.nha) { q.st = 'tranh'; q.go = q.nha; q.stT = 6; } } else if (!q.meo && e < 5.5 && a.v < 1.6 && !q.st && hash(q.s, Math.floor(t / 3) + a.id * 13) < 0.05) this.bark(q, a.x, a.z, null, 0.3); }
      if (!foot && d < 5.5 && pv > 1.2) { if (q.meo) { if (d < 3 && !q.up) this.scare(q, P.x, P.z); } else if (lv < 2 && !q.st && hash(q.s, Math.floor(t / 4)) < 0.5) { this.bark(q, P.x, P.z, null, 0.25); } }
      if (q.meo && foot && lv < 1 && d < 2.6 && pv > 2.6 && !q.up) this.scare(q, P.x, P.z);
      // quen mặt: mình đứng yên thì nó tự lại
      if (foot && lv >= 1 && !q.st && d < (lv > 1 ? 9 : 5.5) && this.still > 0.8 && t > (q.hello || 0) && sim.clock.rain < 0.1 && this.path(q.x, q.z, P.x, P.z)) { q.st = 'chao'; q.stT = 16; q.hello = t + 45; q.cw = hash(q.s, this.k) < 0.5 ? 1 : -1; q.rub = 0; } }
    const face = (o, r = 5) => { q.yaw += wrapAngle(Math.atan2(o.x - q.x, o.z - q.z) - q.yaw) * Math.min(1, dt * r); };
    switch (q.st) {
      case 'chay': { if (this.walk(q, q.go, q.meo ? 4.6 : 3.4, dt, sim) || q.stT < 0) { q.st = 'nup'; q.stT = 8 + hash(q.s, this.k) * 14; q.v = 0; q.yaw = Math.atan2(q.from.x - q.x, q.from.z - q.z); } return; }
      case 'nup': q.an = 'num'; q.v = 0; if (q.stT < 0) q.st = null; return;
      case 'tranh': case 'so': if (this.walk(q, q.go, 1.9, dt, sim)) { q.v = 0; q.an = 'num'; } if (q.stT < 0) q.st = null; return;
      case 'nghe': q.v = 0; q.an = q.an === 'ngu' || q.an === 'nam' || q.an === 'nghe_nam' ? 'nghe_nam' : 'ngoi'; if (q.an === 'ngoi') face(q.look, 3); if (q.stT < 0) q.st = null; return;
      case 'sua': { if ((q.wait -= dt) > 0) { q.an = 'dung'; face(q.look, 6); return; } if (!q.said) { q.said = true; this.stats.sua++; sim.bus.emit('cho_sua', { who: q.id, x: q.x, z: q.z, mag: 0.8, from: q.cause }); } q.an = 'sua'; q.k = (q.stT * 2.6) % 1; q.v = 0; face(q.look, 6); if (q.stT < 0) { q.st = null; q.cause = null; } return; }
      case 'vuot': q.an = q.meo ? 'duoc_vuot' : 'vay'; q.v = 0; if (!q.meo) face(P, 3); if (q.stT < 0) q.st = null; return;
      case 'chao': { if (!foot || q.stT < 0 || d > 11) { q.st = null; return; } const R = q.meo ? 0.4 : 0.85; if (d > R + 0.25 && !q.rub) { const k = (d - R) / d; this.walk(q, { x: q.x + (P.x - q.x) * k, z: q.z + (P.z - q.z) * k }, q.meo ? 1 : 1.7, dt, sim); if (!q.meo) q.an = q.an === 'di' ? 'di' : 'vay'; return; }
        if (!q.meo) { q.v = 0; q.an = 'vay'; face(P, 4); return; } if (this.still < 0.2 && d > 1) { q.rub = 0; return; } q.rub += dt; const a = Math.atan2(q.z - P.z, q.x - P.x) + q.cw * dt * 0.9, x = P.x + Math.cos(a) * R, z = P.z + Math.sin(a) * R; if (this.ok(x, z, 0.1, -0.2) || q.rub < 0.1) { q.yaw += wrapAngle(Math.atan2(x - q.x, z - q.z) - q.yaw) * Math.min(1, dt * 6); q.dist = (q.dist || 0) + Math.hypot(x - q.x, z - q.z); q.x = x; q.z = z; q.y = sim.g.nav.groundY(x, z); } else q.cw = -q.cw; q.an = 'co'; q.v = 0.4; return; } }
    // ----- không ai làm phiền: theo ca -----
    const w = this.chore(q); if (!foot || d > 3.2 || lv > 0) q.watch = 0; else if (!q.up && q.meo && d < 1.3 && pv > 0.6 && lv < 1) { q.st = 'chay'; q.from = { x: P.x, z: P.z }; q.go = q.N.length > 1 ? q.N.reduce((a, b) => (Math.hypot(b.x - P.x, b.z - P.z) > Math.hypot(a.x - P.x, a.z - P.z) ? b : a)) : q.nha; q.stT = 3; return; }
    if (w.at.cao && q.up === 1 && Math.hypot(q.x - w.at.x, q.z - w.at.z) < 0.1) { q.v = 0; q.an = w.an; q.yaw = w.at.yaw; return; }
    let goal = w.at; if (w.an === 'rinh') { const f = this.prey(q); if (f) { goal = q.mark && q.markF === f ? q.mark : (q.markF = f, q.mark = { x: f.x + (q.x - f.x) * 0.3, z: f.z + (q.z - f.z) * 0.3 }); if (Math.hypot(q.x - f.x, q.z - f.z) < 1.9) { O.flush(f, 'hien', q.x, q.z, null, sim, q.id); q.st = 'nghe'; q.stT = 3; q.look = { x: f.x, z: f.z }; return; } } }
    if (this.walk(q, goal, w.an === 'rinh' ? 0.34 : w.at === q.kho ? 1.3 : 0.75, dt, sim)) { if (w.at.trong) { q.trong = true; this.scanT = 0; return; } q.v = 0; q.an = w.an === 'rinh' ? 'ngoi' : w.an; if (lv > 0 && !q.meo && d < 6 && foot) { q.an = 'vay'; face(P, 2); } else if (d < 4 && foot && (q.an === 'ngoi' || q.an === 'dung')) face(P, 1.5); else if (w.at === q.nha) q.yaw += wrapAngle(q.nha.yaw + (hash(q.s, 11) - 0.5) * 1.4 - q.yaw) * Math.min(1, dt * 2); } else if (w.an === 'rinh' && q.an === 'di') q.an = 'rinh';
  }
  prey(q) { if (this.sim.clock.play < (q.preyT || 0)) return q.quarry && q.quarry.st === 'dat' && !q.quarry.hide ? q.quarry : null; q.preyT = this.sim.clock.play + 1.2; return (q.quarry = this.seek(q)); }
  seek(q) { for (const f of this.flocks.values()) if (f.loai === SE && f.st === 'dat' && !f.hide && Math.hypot(f.x - q.x, f.z - q.z) < 9 && this.path(q.x, q.z, f.x, f.z)) return f; return null; }

  // ----- trên hồ, trên trời: tính thẳng từ giờ, không giữ trạng thái -----
  bird(n, loai) { const B = this.sky; let b = B[n]; if (!b) b = B[n] = {}; b.loai = loai; b.cd = 1; b.nghieng = 0; b.k = 0; b.ph = n; return b; }
  heaven(sim, P, n) {
    const c = sim.clock, t = c.play, h = c.h, B = this.birds; let m = 0; const S = this.ruaSite || (this.ruaSite = (sim.g.sites || []).find((s) => s.id === 'thap_rua') || { x: 10, z: 103 }), dl = Math.hypot(S.x - P.x, S.z - P.z);
    if (dl < 330) { // Gò Rùa: cò đứng rình cá sát mép nước, thỉnh thoảng đổi chỗ; hai con cuốc đi dọc kè
      const nc = h > 5 && h < 18.4 ? (h < 8 || h > 15.5 ? 4 : 2) : 0; for (let i = 0; i < nc; i++) { const slot = Math.floor((t + i * 37) / 75), u = ((t + i * 37) % 75) / 75, at = (k) => { const a = hash(i * 31 + k, 5) * TAU, top = hash(i * 31 + k, 6) < 0.22; return top ? [S.x + (i & 1 ? 0.77 : -0.77), 9.83, S.z + (i & 2 ? 0.77 : -0.77)] : [S.x + Math.cos(a) * 12.0, 0.45, S.z + Math.sin(a) * 8.3, a]; }, a = at(slot), b = this.bird(m++, CO); b.ph = i * 3.3; const T = 0.09;
        if (u < 1 - T) { b.x = a[0]; b.y = a[1]; b.z = a[2]; b.yaw = (a[3] === undefined ? i : Math.PI / 2 - a[3]) + (hash(slot, i + 9) - 0.5) * 1.2; const w = (t * 0.11 + i * 0.37) % 1; b.an = a[3] !== undefined && w > 0.95 ? 'mo' : 'dung'; b.k = (w - 0.95) * 20; } else { const q = at(slot + 1), e = smooth(0, 1, (u - 1 + T) / T); const w = Math.sin(e * Math.PI) * 9; b.x = a[0] + (q[0] - a[0]) * e + Math.cos(e * TAU + i) * w; b.z = a[2] + (q[2] - a[2]) * e + Math.sin(e * TAU + i) * w; b.y = a[1] + (q[1] - a[1]) * e + Math.sin(e * Math.PI) * 5; b.yaw = Math.atan2(-Math.sin(e * TAU + i), Math.cos(e * TAU + i)); b.an = 'bay'; } B[n++] = b; }
      if (h > 5 && h < 18.8 && dl < 160) for (let i = 0; i < 2; i++) { const b = this.bird(m++, CUOC), u = t * 0.06 + i * 9, a = i * 2.6 + Math.sin(u) * 0.35, stop = Math.abs(Math.cos(u)) < 0.45; b.x = S.x + Math.cos(a) * 11.4; b.z = S.z + Math.sin(a) * 7.9; b.y = 0.53; b.yaw = Math.PI - a + (Math.cos(u) > 0 ? 0 : Math.PI) + (stop ? 0.8 : 0) + Math.PI / 2; b.an = stop ? 'mo' : 'di'; b.k = (t * 0.9 + i) % 1; B[n++] = b; } }
    // dơi: từ lúc tắt nắng tới tối mịt, lượn trên mặt nước, trên tán cây
    const dusk = h - (sim.g.sky && sim.g.sky.setAt ? sim.g.sky.setAt : 17.5), nb = c.rain > 0.15 || dusk < 0.02 || dusk > 1.7 ? 0 : Math.round((this.lo ? 4 : 9) * smooth(0.02, 0.2, dusk) * (1 - smooth(1.2, 1.7, dusk)));
    if (nb) { const O = this.open(sim, P); if (O) for (let i = 0; i < nb; i++) { const b = this.bird(m++, DOI), u = t * (0.5 + hash(i, 1) * 0.25) + i * 7, r = 7 + hash(i, 2) * 10, x = O.x + Math.cos(u) * r + Math.sin(u * 2.7 + i) * 4, z = O.z + Math.sin(u * 0.8 + i) * r + Math.cos(u * 3.1) * 4; const q = b.x === undefined ? 0 : Math.atan2(x - b.x, z - b.z); b.x = x; b.z = z; b.y = O.y + 5 + 2.4 * Math.sin(u * 1.7 + i) + hash(i, 3) * 3; b.yaw = q; b.an = 'bay'; B[n++] = b; } }
    // chuồn chuồn: chiều hè trời quang bay cao, sắp mưa thì sà xuống ngang ống chân. "Chuồn chuồn bay thấp thì mưa, bay cao thì nắng, bay vừa thì râm" (ca dao)
    const St = sim.by.troi, soon = St && St.sap && !St.wet, warm = c.month > 3.5 && c.month < 11, nd = !warm || c.rain > 0.08 || h < 6 || h > 18.6 ? 0 : soon ? (this.lo ? 5 : 14) : h > 14.5 && c.wind < 0.5 ? (this.lo ? 2 : 5) : 0; this.dn = (this.dn || 0) + (nd - (this.dn || 0)) * 0.01; const kd = Math.round(this.dn);
    if (kd) { this.dy = (this.dy ?? 3) + ((soon ? 0.75 : 3.2) - (this.dy ?? 3)) * 0.004; const F = this.df || (this.df = []); for (let i = 0; i < kd; i++) { const e = F[i] || (F[i] = { x: 1e9 }); if (Math.abs(e.x - P.x) > 20 || Math.abs(e.z - P.z) > 20) { if (i * 3 % 40 !== this.k % 40) continue; e.x = 1e9; for (let u = 0; u < 3; u++) { const x = P.x + (hash(i * 7 + u, this.k) - 0.5) * 26, z = P.z + (hash(i * 7 + u, this.k + 1) - 0.5) * 26; if (sim.by.surface.roof(x, z)[0] < 0.3 && this.clear(P.x, P.z, x, z) && this.ok(x, z, 1.2, -9)) { e.x = x; e.z = z; break; } } if (e.x > 1e8) continue; }
      const slot = Math.floor(t / 1.7 + hash(i, 4)), u = smooth(0, 0.3, (t / 1.7 + hash(i, 4)) % 1), at = (k, a) => hash(i * 97 + k, a) - 0.5, b = this.bird(m++, CHUON); b.x = e.x + (at(slot, 1) * (1 - u) + at(slot + 1, 1) * u) * 2.3; b.z = e.z + (at(slot, 2) * (1 - u) + at(slot + 1, 2) * u) * 2.3; b.y = sim.g.nav.groundY(b.x, b.z) + this.dy * (0.6 + 0.8 * hash(i, 5)) + 0.08 * Math.sin(t * 3 + i); b.yaw = Math.atan2(at(slot + 1, 1) - at(slot, 1), at(slot + 1, 2) - at(slot, 2)); b.an = 'bay'; B[n++] = b; } }
    return n;
  }
  // chỗ thoáng gần nhất cho dơi: trên mặt nước, không thì trên vườn hoa
  open(sim, P) { if (this.op && Math.hypot(this.opx - P.x, this.opz - P.z) < 25) return this.op.y ? this.op : null; this.opx = P.x; this.opz = P.z; let best = null, bd = 70; for (let r = 12; r <= 60; r += 16) for (let k = 0; k < 10; k++) { const a = k * 0.628, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (r < bd && sim.g.nav.isWater(x, z)) { bd = r; best = { x: x + Math.cos(a) * 14, z: z + Math.sin(a) * 14, y: 0.5 }; } } if (!best && sim.by.surface.roof(P.x, P.z)[1] > 0.4) best = { x: P.x, z: P.z, y: 8 }; this.op = best || { y: 0 }; return best; }

  offers(sim) {
    const q = this.pet; if (!q || (sim.g.story && sim.g.story.busy) || q.st === 'vuot' || q.st === 'sua' || q.st === 'nup') return null; const en = sim.g.G && document.documentElement.lang === 'en', ten = COAT[q.meo ? 0 : 1][q.coat], lv = sim.memory.level(q.id);
    return [{ d: this.petD, pri: 0, text: en ? `Pet the ${ten[1]}` : `Vuốt ve ${ten[0]}`, act: () => {
      const first = sim.memory.of(q.id).gap === 0; sim.memory.meet(q.id, 0.4); sim.memory.like(q.id, 0.12); if (!q.up) q.yaw = Math.atan2(sim.g.player.pos.x - q.x, sim.g.player.pos.z - q.z) + (q.meo ? 1.2 : 0); q.st = 'vuot'; q.stT = 4.5; q.hello = sim.clock.play + 30;
      const vi = q.meo ? (first ? 'Nó hé mắt, ngửi tay mình một cái.' : lv > 1 ? 'Nó dụi cả đầu vào tay mình.' : 'Nó gừ gừ trong cổ.') : first ? 'Nó ngửi tay, rồi cái đuôi động đậy.' : lv > 1 ? 'Đuôi nó ngoáy tít.' : 'Nó ngồi xuống cho mình gãi tai.', e2 = q.meo ? (first ? 'It opens one eye and sniffs your hand.' : lv > 1 ? 'It pushes its whole head into your palm.' : 'A low purr.') : first ? 'It sniffs your hand, and the tail stirs.' : lv > 1 ? 'The tail goes round and round.' : 'It sits down to have its ears scratched.'; if (sim.g.hud && sim.g.hud.bubble) sim.g.hud.bubble(en ? e2 : vi); } }];
  }
}
export const COAT = [[['con mèo vàng', 'ginger cat'], ['con mèo mướp', 'tabby'], ['con mèo tam thể', 'calico cat'], ['con mèo đen', 'black cat'], ['con mèo trắng', 'white cat']], [['con chó vàng', 'yellow dog'], ['con chó mực', 'black dog'], ['con chó đốm', 'spotted dog'], ['con chó nâu', 'brown dog'], ['con chó phèn', 'sandy dog']]];
