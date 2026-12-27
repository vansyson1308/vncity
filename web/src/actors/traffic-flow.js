// Dòng xe, phần nghĩ và phần chạy (không three.js: tools/traffic_check.mjs chạy đúng tệp này trong Node).
// Mỗi xe đi theo một lộ trình thật (traffic-trips.js trên sim/mang.js), ga và phanh theo IDM, lách bằng bảy vị trí ngang cách nhau 0,55 m, và nhường nhau bằng điểm xung đột:
// hai quãng đường sắp đi cắt nhau ở đâu, ai tới trước. Ai phải nhường thì lăn chậm lại cho vừa kịp lúc xe kia qua khỏi, ít khi đứng hẳn: đó là cái đan vào nhau của ngã tư Hà Nội.
// Người đi bộ, người chơi, con thú, cái ghế đổ giữa đường là "vật tránh" (walkers): luôn được nhường, xe chiếu trước chỗ người ta sẽ tới rồi chọn lướt qua sau lưng.
import { clamp, rng, hash } from '../core/util.js';
import { K, F_ONEWAY, F_REVERSE, roadY } from '../world/data.js';
import { key } from '../sim/kinds.js';
import { Mang, V0 } from '../sim/mang.js';
import { Trips, TRUONG, VIEC } from './traffic-trips.js';
import { collide1D, bikeMass } from './physics.js';

// loại: 0 xe số, 1 xe ga, 2 cúp, 3 ô tô, 4 taxi, 5 xe buýt. hl, hw nửa dài, nửa rộng thân xe · a, b gia tốc, phanh êm · T giãn cách (giây; 0,8 là số khớp năng lực làn xe máy trong tài liệu) · s0 khoảng hở khi đứng
export const TY = [
  { hl: 0.93, hw: 0.33, a: 1.9, b: 2.6, T: 0.8, s0: 0.55, m: 1, r: 0.45, kg: 165 }, { hl: 0.93, hw: 0.33, a: 2.1, b: 2.6, T: 0.8, s0: 0.5, m: 1.04, r: 0.48, kg: 170 }, { hl: 0.9, hw: 0.33, a: 1.2, b: 2.2, T: 0.9, s0: 0.6, m: 0.8, r: 0.45, kg: 150 },
  { hl: 2.15, hw: 0.88, a: 1.4, b: 2.2, T: 1, s0: 1.1, m: 0.95, r: 0.95, kg: 1350 }, { hl: 2.2, hw: 0.9, a: 1.4, b: 2.2, T: 1, s0: 1.1, m: 0.95, r: 1, kg: 1400 }, { hl: 4.5, hw: 1.15, a: 0.9, b: 1.8, T: 1.3, s0: 1.5, m: 0.85, r: 1.3, kg: 11000 }];
const NS = 14, DS = 1.75;          // mẫu đường sắp đi: 14 điểm, cách 1,75 m
const RANK = [0, 0.2, 0.9, 1.7, 2.6]; // vé thứ tự: đường nhỏ nhường đường lớn chừng này giây
const DEN = { den: true, v: 0 };   // "bị đèn chặn"
const OUT = 250, FAR = 230;        // xa hơn thì thôi, xa nhất được sinh
const blank = () => ({ x: 0, z: 0, y: 0, vx: 0, vz: 0, r: 0.25, who: null, vat: false, from: null, near: 0 });

export class Flow {
  constructor(world, nav, quality, seed = 1) {
    this.nav = nav; this.world = world; this.q = quality; this.maxBikes = quality.traffic; this.maxCars = quality.cars; this.net = new Mang(world); this.net.poles = this.net.posts((x, z) => nav.onRoad(x, z)); this.r = rng(seed); this.trips = new Trips(this.net, world, this.r);
    // đồ thị cho nơi khác đọc (world/hours.js rào phố): đường tới cấp phố nhỏ, KHÔNG bỏ cạnh ngắn (bỏ cạnh dưới 4 m là đứt 212 mấu nối ở ngã tư)
    this.edges = []; this.nodes = new Map(); this.byEdge = [];
    this.net.R.forEach((r, i) => { if (r.kind > K.residential) return; const p = r.p, e = { r, p, cum: r.cum, len: r.len, w: r.w, kind: r.kind, oneway: r.flags & F_ONEWAY ? (r.flags & F_REVERSE ? -1 : 1) : 0, n0: key(p[0], p[1]), n1: key(p[p.length - 2], p[p.length - 1]), i: this.edges.length, trap: false }; this.edges.push(e); this.byEdge[i] = e; for (const n of [e.n0, e.n1]) { let l = this.nodes.get(n); if (!l) this.nodes.set(n, (l = [])); l.push(e); } });
    this.agents = []; this.near = []; this.nearW = []; this.nearT = 0; this.honks = []; this.honkT = 0; this.touch = 0; this.density = 1; this.rain = 0; this.coat = 0; this.train = null; this.sim = null; this.epoch = 0; this.damp = false;
    this.t = 0; this.tick = 0; this.id = 1; this.head = new Array(2048).fill(null); this.hazards = []; this.walkers = []; this.pool = []; this.walkT = 0; this.slotT = 0; this.cam = { x: 0, z: 0, fx: 0, fz: 1 }; this.eye = { x: 0, z: 0 };
    this.hub = []; this.nha = []; this.gan = 0; this.nl = []; this.L = []; this.WL = []; this.o = [0, 0, 0, 0]; this.stats = { ghost: 0, force: 0, jam: 0, pop: 0, done: 0, red: 0, cross: 0, near: 0 };
    this.me = { me: true, id: 0, type: 1, x: 0, z: 0, y: 0, yaw: 0, v: 0, Q: new Float32Array(NS * 4), nq: 6, bb: [0, 0, 0, 0], tk: -1e9, blk: null, hold: 0, dwell: 0, stuck: 0, force: 0, gx: 0, gz: 0, nx: null, vl: 0 }; this.mine = false;
  }

  // ----- phố cấm xe -----
  // khi rào phố: đường một chiều mà mọi lối ra đều vướng rào thì cũng coi như đóng, xe rẽ tránh từ ngã tư trước
  trap() {
    this.epoch++; for (const a of this.agents) if (a.dwell > 3 && a.route && this.net.R[a.route[a.i] >> 1].closed) a.dwell = 1 + 2 * this.r(); /* phố vừa đóng: xe đang tấp lề cũng phải đi ra */ for (const e of this.edges) e.trap = false; if (!this.edges.some((e) => e.r.closed)) return;
    for (let more = true, k = 0; more && k < 40; k++) { more = false; for (const e of this.edges) { if (!e.oneway || e.trap || e.r.closed) continue; const node = e.oneway > 0 ? e.n1 : e.n0; let out = 0, ok = 0; for (const q of this.nodes.get(node) || []) { if (q === e || (q.oneway && q.oneway !== (q.n0 === node ? 1 : -1))) continue; out++; if (!q.r.closed && !q.trap) ok++; } if (out && !ok) e.trap = more = true; } }
  }
  shut(k) { const e = k >> 1, q = this.byEdge[e]; return !!this.net.R[e].closed || !!(q && q.trap); }

  // ----- trong tầm mắt? -----
  // trong khung hình và không bị nhà che thì trả về khoảng cách, không thì 0. Xe chỉ được hiện ra, biến mất ở chỗ trả về 0
  seen(x, z, max = 400) {
    const c = this.cam, dx = x - c.x, dz = z - c.z, d = Math.sqrt(dx * dx + dz * dz); if (d > max) return 0; if (d < 6) return d || 0.1; if ((dx * c.fx + dz * c.fz) / d < 0.55) return 0;
    if (d > 25 && this.nav && this.nav.chunks.size && this.nav.raycast(c.x, c.z, dx / d, dz / d, d, 2, -1 / d) < d - 1.5) return 0; return d;
  }

  // ----- sinh xe -----
  // danh sách đường quanh người chơi, nặng nhẹ theo cấp đường, làm mới mỗi giây
  survey(px, pz, h) {
    const N = this.net, W = this.nearW; this.near.length = W.length = 0; let all = 1, open = 1, sum = 0;
    for (let e = 0; e < N.ne; e++) { const r = N.R[e], b = r.bb; if (b[0] > px + FAR || b[2] < px - FAR || b[1] > pz + FAR || b[3] < pz - FAR) continue; const kd = N.kind[e]; if (kd < K.service) all += r.len; if (this.shut(e * 2) || !N.main[N.ends[e * 2]] || !N.main[N.ends[e * 2 + 1]]) continue; if (kd < K.service) open += r.len; if (r.len < 3) continue; this.near.push(e); W.push((sum += r.len * [3, 3, 2, 1, 0.1][kd])); }
    this.hub.length = 0; this.nha.length = 0; for (const e of this.near) { if (N.len[e] < 8 || N.kind[e] > K.residential) continue; for (const k of [e * 2, e * 2 + 1]) if (N.ok(k)) { N.along(k, N.len[e] / 2, this.o); if ((this.o[0] - px) ** 2 + (this.o[1] - pz) ** 2 < 14400) for (let i = [4, 4, 2, 1][N.kind[e]]; i--;) this.hub.push(k); if ((this.o[0] - px) ** 2 + (this.o[1] - pz) ** 2 < 3600 && N.len[e] > 14 && N.kind[e] >= K.tertiary) this.nha.push(k); } } // cung ngay quanh người chơi: một phần dòng xe đi ngang qua đây
    const g = (m, s) => Math.exp(-((h - m) ** 2) / (2 * s * s)); // phố đi bộ đóng bớt đường thì dòng xe cũng thưa theo, không dồn hết vào mấy phố còn lại
    this.density = clamp(0.42 + 0.58 * Math.max(g(8, 1.4), g(17.9, 1.7)) + 0.2 * g(12, 2), 0.15, 1) * (h > 22.5 || h < 5 ? 0.3 : 1) * (0.1 + 0.9 * (open / all));
  }
  clearAt(x, z, y, r2) { for (const b of this.agents) if ((b.x - x) ** 2 + (b.z - z) ** 2 < r2 && Math.abs(b.y - y) < 2) return false; return true; }
  spawn(type, h) {
    const N = this.net, W = this.nearW, r = this.r, o = this.o, car = type >= 3, p = this.eye; if (!W.length) return false;
    for (let t = 0; t < 8; t++) {
      const u = r() * W[W.length - 1]; let lo = 0, hi = W.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (W[m] < u) lo = m + 1; else hi = m; } const e = this.near[lo], kd = N.kind[e]; if (car && (!N.car(e * 2) || (type === 5 && kd > K.secondary))) continue;
      const k = N.one[e] ? (N.one[e] > 0 ? e * 2 : e * 2 + 1) : e * 2 + (r() < 0.5 ? 0 : 1), s = r() * N.len[e]; N.along(k, s, o); const x = o[0], z = o[1], tx = o[2], tz = o[3], dx = p.x - x, dz = p.z - z, d = Math.sqrt(dx * dx + dz * dz); if (d < 40 || d > FAR) continue;
      if (d > 90 && (dx * tx + dz * tz) / d < -0.1 && r() < 0.7) continue; // ở rìa thì ưu tiên xe đang chạy vào
      const y = N.R[e].elev ? this.height(k, s) : 0; if (!this.clearAt(x, z, y, car ? (type === 5 ? 200 : 80) : 16)) continue;
      const see = this.warming ? 0 : this.seen(x, z); if (see && see < 160) continue;
      const vang = this.nha.length && this.gan < 8 * this.density && r() < 0.6, H = vang ? this.nha : this.hub, via = type !== 5 && H.length && (vang || r() < 0.45) ? H[Math.floor(r() * H.length)] : -1, // phố ngay trước mặt đang thưa thì mời thêm người đi ngang, đủ rồi thì thôi để khỏi dồn cục
         T = (via >= 0 && this.trips.make(k, s, type, h, null, null, null, via)) || this.trips.make(k, s, type, h); if (!T) { if (!this.warming) return false; continue; } const a = this.add(type, T, 0, s); if (see) a.grow = 0; return a;
    }
    return false;
  }
  add(type, T, i, s) {
    const r = this.r, id = this.id++, N = this.net, a = { viec: VIEC[T.viec].vi, tu: T.tu, toi: T.toi, dang: 'đang chạy', id, type, x: 0, z: 0, y: 0, yaw: 0, v: this.warming ? 3 + r() * 3 : 5, acc: 0, lean: 0, lat: 0, latT: 0, r: TY[type].r, ma: T.viec, route: T.route, i, s, end: T.end, xa: T.xa, far: false, lo: 0, hi: 0, want: 0, pref: 0.2 + r() * 0.8, pace: 0.82 + r() * 0.4, bold: r(), early: type < 3 && r() < 0.15 ? 1 + r() * 3 : 0,
      Q: new Float32Array(NS * 4), nq: 0, bb: [0, 0, 0, 0], tk: 1e9, tj: -1, ji: 0, jd: 0, tn: 0, tp: 0, blk: null, hold: 0, red: 0, stuck: 0, force: 0, gh: 0, back: 0, ne: 0, neL: 0, stop: null, dwell: 0, why: '', over: false, tt: r() * 0.12, ac: 0, n3: id % 3, alert: false, wait: 0, honk: r() * 4, hitT: 0, grow: 1, ep: this.epoch, gx: 0, gz: 0, nx: null, pud: 0, spl: 0, vl: 0, coat: null, wear: false, coatAt: 0.05 + hash(id, 7) * 1.02, pal: 0, palT: 0, box: false, boxT: false, after: 0, ran: 0, slot: 0, mate: null, tint: null, tint2: null };
    if (type < 3) { const u = r(); if (T.viec === 'giao' || T.viec === 'lay') a.box = true; else if (T.viec === 'om') a.pal = 1; else if (T.viec === 'don' || T.viec === 'dua') a.pal = 0.68; else if (u < 0.2) a.pal = 1; }
    a.palT = a.pal; a.boxT = a.box; if (a.type < 3) a.wear = a.coatAt < this.coat; this.turns(a); this.lane(a); a.lat = a.latT = a.want; N.at(a.route, i, s, a.lat, this.o); this.put(a); this.sample(a); if (this.paint) this.paint(a); this.agents.push(a); return a;
  }
  put(a) { const o = this.o; a.x = o[0]; a.z = o[1]; a.yaw = Math.atan2(o[2], o[3]); a.y = this.net.R[a.route[a.i] >> 1].elev ? this.height(a.route[a.i], a.s) : 0; }
  height(k, s) { const e = k >> 1; return roadY(this.net.R[e], k & 1 ? this.net.len[e] - s : s); }
  // số người lái muốn đi đâu nữa sau khi xong việc
  onward(a, h) { const T = this.trips.make(a.route[a.i], a.s, a.type, h, null, null, { ten: a.toi }); a.dwell = 0; if (!T) { a.over = true; a.dwell = this.shut(a.route[a.i]) ? 3 : 9; return; } a.tu = a.toi; this.nhan(a, T); }
  nhan(a, T) { a.viec = VIEC[T.viec].vi; a.ma = T.viec; a.toi = T.toi; a.route = T.route; a.i = 0; a.end = T.end; a.xa = T.xa; a.over = false; a.stop = null; a.tj = -1; a.dang = 'đang chạy'; a.boxT = a.type < 3 && (T.viec === 'giao' || T.viec === 'lay'); a.palT = a.type < 3 ? (T.viec === 'om' ? 1 : T.viec === 'don' || T.viec === 'dua' ? 0.68 : 0) : 0; this.turns(a); } // chuyến mới cho xe đang chạy

  // ----- việc có chỗ có giờ: xe ôm công nghệ đợi góc phố, shipper lấy hàng, phụ huynh đợi cổng trường. Tất định theo giờ: ai ở đâu lúc nào là hàm của (chỗ, khung giờ) -----
  // chỗ đỗ sát mép phải lòng đường, cách ngã tư ít nhất 12 m, không lên vỉa hè nên không chắn người đi bộ
  posts(h, day) {
    const N = this.net, p = this.eye, out = [], slot = Math.floor(h * 3), demand = 0.3 + 0.35 * Math.exp(-((h - 8) ** 2) / 4) + 0.35 * Math.exp(-((h - 18.5) ** 2) / 8), night = h > 23.5 || h < 5.5;
    if (!night) for (const c of N.C) { if (Math.abs(c.x - p.x) > 170 || Math.abs(c.z - p.z) > 170 || c.inn.length < 2) continue; if (c.shops === undefined) { c.shops = 0; const F = this.world.food; for (let i = 0; i < F.length; i += 3) if ((F[i] - c.x) ** 2 + (F[i + 1] - c.z) ** 2 < 4900) c.shops++; } if (c.shops < 3) continue;
      for (let j = 0; j < 2; j++) { const id = c.i * 4 + j; if (hash(id + day * 77, slot >> 1) > demand * Math.min(1, c.shops / 9) * (j ? 0.55 : 1)) continue; out.push({ id: 100000 + id, viec: 'om', c, j, why: 'chờ khách ở góc phố', till: ((slot >> 1) + 1 - hash(id, slot + 3) * 0.5) * (2 / 3) }); } }
    if (!night) { const F = this.world.food, m = 0.02 + 0.16 * Math.exp(-((h - 11.6) ** 2) / 0.9) + 0.16 * Math.exp(-((h - 18.8) ** 2) / 2), sl = Math.floor(h * 10); for (let i = 0; i < F.length; i += 3) { if (Math.abs(F[i] - p.x) > 170 || Math.abs(F[i + 1] - p.z) > 170 || hash(i + day * 131, sl) > m) continue; out.push({ id: 200000 + i, viec: 'giao', x: F[i], z: F[i + 1], why: 'đợi quán làm xong món', till: (sl + 0.4 + hash(i, sl + 9) * 0.6) / 10 }); } }
    if (h > 16.2 && h < 17.5) for (let q = 0; q < TRUONG.length; q++) { const [x, z] = TRUONG[q]; if (Math.abs(x - p.x) > 180 || Math.abs(z - p.z) > 180) continue; for (let j = 0; j < 9; j++) { const u = hash(q * 16 + j, day); if (h > 16.25 + u * 0.5 && h < 16.8 + hash(q * 16 + j, day + 5) * 0.55) out.push({ id: 300000 + q * 16 + j, viec: 'don', x, z, j, ten: TRUONG[q][2], why: 'đợi con tan trường', till: 16.8 + hash(q * 16 + j, day + 5) * 0.55 }); } }
    return out;
  }
  kerb(q) { // chỗ dừng cụ thể của một việc: cung, quãng, tên chỗ. Chỉ phố rộng từ 5 m, không phải trục chính, không ngõ
    const N = this.net, good = (e) => N.kind[e] > 0 && N.kind[e] < K.service && N.w[e] >= 5 && N.len[e] >= 24 && !N.R[e].elev && !this.shut(e * 2) && N.main[N.ends[e * 2]] && N.main[N.ends[e * 2 + 1]], o = this.o; let k = -1, s = 0;
    if (q.c) { const O = []; for (const e of this.near) { if (!good(e)) continue; for (const m of [e * 2, e * 2 + 1]) { if (!N.ok(m)) continue; N.along(m, 13, o); const d = Math.hypot(o[0] - q.c.x, o[1] - q.c.z); if (d > 15 && d < 48) O.push(m); } } if (!O.length) return null; k = O[Math.floor(hash(q.c.i, 3) * O.length)]; s = 12 + q.j * 2.3; }
    else { const f = N.snap(q.x, q.z, 60, good); if (!f) return null; k = f.k; s = f.s + (q.j ? (q.j - 4) * 1.5 : 0); }
    return { k, s: clamp(s, 11, N.len[k >> 1] - 12), ten: q.ten || `${q.c ? 'góc phố' : 'quán'} ${this.trips.street(k)}` };
  }
  post(h, day) {
    const L = this.posts(h, day), cap = Math.max(3, Math.round(this.maxBikes * 0.12)); let have = 0; for (const a of this.agents) if (a.slot && a.dwell > 0) have++;
    for (const q of L) { if (have >= cap) return; if (this.agents.some((a) => a.slot === q.id)) continue; const w = this.kerb(q); if (!w) continue; const N = this.net, o = this.o, type = hash(q.id, 2) < 0.55 ? 0 : 1; N.at([w.k], 0, w.s, N.w[w.k >> 1] / 2 - 0.45, o); if (!this.clearAt(o[0], o[1], 0, 3.6) || (!this.warming && this.seen(o[0], o[1])) || Math.hypot(o[0] - this.eye.x, o[1] - this.eye.z) < 9) continue;
      const T = this.trips.make(w.k, w.s, type, h, q.viec, null, { ten: w.ten }); if (!T) continue; const a = this.add(type, T, 0, w.s); a.slot = q.id; a.dwell = Math.max(5, (q.till - h) * (this.sim && this.sim.clock ? Math.min(3600, this.sim.clock.rate) : 360)); a.why = a.dang = q.why; a.lat = a.latT = N.w[w.k >> 1] / 2 - 0.45; a.v = 0; N.at(a.route, 0, a.s, a.lat, o); this.put(a); a.pal = a.palT = 0; a.after = q.viec === 'om' ? 1 : q.viec === 'don' ? 0.68 : 0; a.box = a.boxT = q.viec === 'giao'; have++; if (!this.warming) return; }
  }

  // ----- vật tránh -----
  // Báo cả dòng né một chỗ: r bán kính (m), secs còn nằm đó bao lâu. from: sự kiện gốc (để tiếng còi, cú va sau đó lần được nguyên nhân). Gọi lại đúng chỗ ấy thì gia hạn, secs = 0 thì dọn.
  hazard(x, z, r = 0.6, secs = 20, from = null, who = null) {
    let h = this.hazards.find((q) => Math.abs(q.x - x) + Math.abs(q.z - z) < 0.8); if (secs <= 0) { if (h) this.hazards.splice(this.hazards.indexOf(h), 1); return null; }
    if (!h) { h = blank(); this.hazards.push(h); } h.x = x; h.z = z; h.r = r; h.vat = true; h.until = this.t + secs; if (from) h.from = from; if (who) h.who = who; h.y = this.nav ? this.nav.groundY(x, z) : 0; this.walkT = 0; return h;
  }
  gather(dt, P) {
    const S = this.sim, W = this.walkers; if ((this.walkT -= dt) <= 0) {
      this.walkT = 0.1; for (const w of W) if (w.lent) this.pool.push(w); W.length = 0; for (let i = this.hazards.length - 1; i >= 0; i--) if (this.hazards[i].until < this.t) this.hazards.splice(i, 1); else W.push(this.hazards[i]);
      const lend = (x, z, y, r, who) => { const w = this.pool.pop() || blank(); w.lent = true; w.x = x; w.z = z; w.y = y; w.r = r; w.who = who; w.vat = false; w.from = null; w.vx = w.vz = 0; W.push(w); return w; }, on = (q) => Math.abs(q.x - P.pos.x) < 90 && Math.abs(q.z - P.pos.z) < 90 && this.nav.onRoad(q.x, q.z);
      if (S && S.g) { const C = S.g.crowd; if (C) for (const a of C.people) if (!a.gone && on(a)) { const w = lend(a.x, a.z, a.y || 0, 0.25, a.pid || 'nguoi'), still = a.idle || a.pause > 0 || a.wait || (a.trip && a.trip.wait > 0); if (!still) { w.vx = Math.sin(a.yaw) * a.v; w.vz = Math.cos(a.yaw) * a.v; } }
        const F = S.by && S.by.fauna, A = F && (F.near ? F.near(P.pos.x, P.pos.z, 70) : F.list); if (A) for (const q of A) { const a = Array.isArray(q) ? q[0] : q; if (a && (a.y || 0) < 0.6 && on(a)) { const w = lend(a.x, a.z, 0, 0.2, a.id || 'thu'); w.vx = a.vx || Math.sin(a.yaw || 0) * (a.v || 0); w.vz = a.vz || Math.cos(a.yaw || 0) * (a.v || 0); } }
        const O = S.by && S.by.props; if (O && O.near) for (const p of O.near(P.pos.x, P.pos.z, 60) || []) if ((p.y || 0) < 1.2 && on(p)) { const w = lend(p.x, p.z, 0, p.r || 0.28, p.id); w.vat = true; w.vx = p.vx || 0; w.vz = p.vz || 0; w.from = p.from || p.cause || null; } }
      if (P.mode !== 'bike' && P.bikePos && P.bikePos.x && Math.hypot(P.bikePos.x - P.pos.x, P.bikePos.z - P.pos.z) < 60 && this.nav.onRoad(P.bikePos.x, P.bikePos.z)) { const w = lend(P.bikePos.x, P.bikePos.z, 0, 0.55, 'xe:minh'); w.vat = true; }
      if (P.mode !== 'bike') this.pw = lend(P.pos.x, P.pos.z, P.y || 0, 0.25, 'minh'); else this.pw = null;
    }
    const w = this.pw; if (w) { w.x = P.pos.x; w.z = P.pos.z; w.y = P.y === undefined ? P.pos.y || 0 : P.y; const v = P.mode === 'sit' ? 0 : P.speed || 0; w.vx = Math.sin(P.yaw) * v; w.vz = Math.cos(P.yaw) * v; }
    const m = this.me; this.mine = P.mode === 'bike'; if (this.mine) { m.x = P.pos.x; m.z = P.pos.z; m.y = P.y; m.yaw = P.yaw; m.v = Math.abs(P.speed); const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), n = (m.nq = Math.min(NS, 2 + Math.ceil((m.v * 1.6) / DS))); for (let i = 0; i < n; i++) { m.Q[i * 4] = m.x + fx * i * DS; m.Q[i * 4 + 1] = m.z + fz * i * DS; m.Q[i * 4 + 2] = fx; m.Q[i * 4 + 3] = fz; } const x1 = m.Q[n * 4 - 4], z1 = m.Q[n * 4 - 3]; m.bb[0] = Math.min(m.x, x1); m.bb[1] = Math.min(m.z, z1); m.bb[2] = Math.max(m.x, x1); m.bb[3] = Math.max(m.z, z1); }
  }

  // ----- đường sắp đi, làn, chỗ quẹo -----
  sample(a) {
    const N = this.net, o = this.o, Q = a.Q, n = (a.nq = Math.min(NS, 4 + Math.ceil((a.v * 1.9 + 3 + TY[a.type].hl) / DS))), R = a.route, dl = a.latT - a.lat; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, i = a.i, s = a.s, L = N.len[R[i] >> 1]; const last = R.length - 1;
    for (let j = 0, q = 0; j < n; j++, q += 4, s += DS) { while (s > L && i < last) { s -= L; L = N.len[R[++i] >> 1]; } const f = (j / n) * 2.2; N.at(R, i, s, a.lat + dl * (f < 1 ? f : 1), o); const x = (Q[q] = o[0]), z = (Q[q + 1] = o[1]); Q[q + 2] = o[2]; Q[q + 3] = o[3]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const b = a.bb; b[0] = x0; b[1] = z0; b[2] = x1; b[3] = z1;
  }
  turns(a) { const R = a.route, i = a.i; a.tp = i > 0 ? this.net.turn(R[i - 1], R[i]) : 0; a.tn = i < R.length - 1 ? this.net.turn(R[i], R[i + 1]) : 0; this.ahead(a); }
  // nút giao kế tiếp trên lộ trình, nhìn xuyên qua những chỗ bản đồ cắt đường ra từng khúc: ji là khúc đâm vào nút, jd là quãng từ cuối khúc đang đi tới đó
  ahead(a) { const N = this.net, R = a.route; let i = a.i, d = 0; while (N.cl[N.ends[R[i] ^ 1]] < 0 && i < R.length - 1 && d < 40) d += N.len[R[++i] >> 1]; a.ji = i; a.jd = d; }
  // khoảng ngang được đi và chỗ muốn đi (dương: bên phải tim đường). Sắp rẽ phải thì sang phải, sắp rẽ trái thì ra giữa
  lane(a) {
    const N = this.net, k = a.route[a.i], e = k >> 1, T = TY[a.type], hw = N.w[e] / 2, m = T.hw + 0.18, one = N.one[e]; a.hi = Math.max(m * 0.5, hw - m); a.lo = one ? -a.hi : Math.min(a.hi, a.type < 3 ? 0.42 : T.hw + 0.15); let p = a.pref; if (N.len[e] - a.s < 45) { if (a.tn > 0.5) p = 0.8 + p * 0.2; else if (a.tn < -0.5) p *= 0.25; }
    a.want = a.type < 3 ? a.lo + (a.hi - a.lo) * p : one ? a.lo + (a.hi - a.lo) * Math.min(p, 0.6) : clamp(hw * 0.5, a.lo, a.hi);
  }

  neighbours(a) {
    const o = this.nl, H = this.head; o.length = 0; const h = 7 + a.v * 0.9, w = h * 0.55, mx = a.x + Math.sin(a.yaw) * w, mz = a.z + Math.cos(a.yaw) * w, j1 = Math.floor((mz + h) / 8);
    for (let i = Math.floor((mx - h) / 8), i1 = Math.floor((mx + h) / 8); i <= i1; i++) for (let j = Math.floor((mz - h) / 8); j <= j1; j++) for (let b = H[(i * 73 + j * 1021) & 2047]; b; b = b.nx) if (b !== a && b.gx === i && b.gz === j && (b.y - a.y < 2 && a.y - b.y < 2)) o.push(b); return o;
  }

  // Thân xe còn kề hông người w mà dịch ngang D thì có ép vào họ không: tính quãng dạt được từ giờ tới khi đuôi qua hết. pass() không thấy việc này vì nó hỏi chỗ ngang lúc MŨI tới nơi.
  ep(a, w, D) {
    const T = TY[a.type], v = a.v; if (w.vat || w.l0 * D <= 0 || w.al > T.hl + w.r + 0.3 || w.al < -T.hl - w.r - 0.2) return false;
    const t = (w.al + T.hl + w.r + 0.2) / Math.max(v, 0.4), m = Math.min(Math.abs(D), Math.max(a.ne > 0 ? 0.55 : 0, Math.min(1.3, 0.12 + v * 0.3)) * t); return m > 0.02 && Math.abs(w.l0) - T.hw - w.r - m < 0.28;
  }

  // Đánh lái thì thân xe xoay quanh tâm: mũi ngả về phía dạt, đuôi văng sang phía kia. Có người đứng kề góc sắp văng tới thì chỉ xoay trong khoảng còn hở (rad), chừa lại một phần tư mét.
  xoay(a, W, D) {
    const T = TY[a.type]; let m = 9; for (const w of W) { if (w.vat || w.al * D * w.l0 <= 0 || Math.abs(w.al) > T.hl + w.r + 0.3) continue; m = Math.min(m, Math.max(0, Math.abs(w.l0) - T.hw - w.r - 0.25) / Math.min(T.hl, Math.abs(w.al) + w.r)); } return m;
  }

  // Tốc độ được phép khi lướt qua vật tránh w nếu dịch ngang D mét: chiếu trước chỗ người ấy sẽ đứng lúc mình tới nơi. 99 là khỏi lo.
  pass(a, w, D) {
    const T = TY[a.type], v = a.v, gap = w.al - T.hl - w.r; if (w.al < -T.hl - w.r - 0.2) return 99; const vc = Math.max(v - w.va, 1.6), t = gap > 0 ? gap / vc : 0, rate = Math.max(a.ne > 0 ? 0.55 : 0, Math.min(1.3, 0.12 + v * 0.3)) * t, d = D > rate ? rate : D < -rate ? -rate : D, tt = t + (2 * T.hl + 2 * w.r) / vc;
    const p0 = w.l0 + w.vl * t, p1 = w.l0 + w.vl * tt, side = Math.max((p0 < p1 ? p0 : p1) - d, d - (p0 > p1 ? p0 : p1)) - T.hw - w.r; if (side > 0.8) return 99; if (side > (w.vat ? 0.12 : 0.28)) return 2 + side * 7;
    if (gap < 0) return w.vat ? 2.5 : w.al < -0.3 ? 99 : side > 0.02 ? 1.2 : 0; /* đã đè lên vật (nó vừa rơi xuống đây) thì đi nốt cho thoát */ const safe = Math.sqrt(9 * Math.max(0, gap - 0.4)); if (Math.abs(w.vl) < 0.3) return Math.min(safe, Math.sqrt(7 * Math.max(0, gap - (a.type < 3 || w.vat ? 0.65 : 1.15))));
    const tc = (w.vl > 0 ? d + T.hw + w.r + 0.4 - w.l0 : w.l0 - d + T.hw + w.r + 0.4) / Math.abs(w.vl); return tc <= 0 ? safe : Math.min(safe, Math.max(0, gap - 0.6) / (tc + 0.1));
  }

  // ----- một lượt nghĩ -----
  think(a, h, d2) {
    const N = this.net, T = TY[a.type], R = a.route, k = R[a.i], e = k >> 1, v = a.v, kd = N.kind[e], n1 = a.i < R.length - 1, t = this.t; if (a.ep !== this.epoch) this.detour(a);
    this.lane(a); this.sample(a); const Q = a.Q, n = a.nq, rem = N.len[e] - a.s, t1 = N.trim[k ^ 1], kJ = R[a.ji], rJ = rem + a.jd, tJ = N.trim[kJ ^ 1], J = N.cl[N.ends[kJ ^ 1]];
    // vé thứ tự: chốt khi còn 20 m tới nút giao (đã gộp). Thứ tự toàn phần nên việc nhường không tự tạo vòng
    if (J >= 0 && rJ < 20 && a.tj !== J) { a.tj = J; a.tk = t + RANK[kd] - a.bold * 0.5; }
    let v0 = V0[kd] * a.pace * T.m * (1 - 0.24 * this.rain) * (1.02 - 0.14 * this.density); const slow = (a.type < 3 ? 4.4 : 3.6); if (n1) { const q = Math.abs(a.tn); if (q > 0.35) { const vt = Math.max(1.6, slow - q * 1.1), d = rem - t1; v0 = Math.min(v0, d > 0 ? Math.sqrt(vt * vt + 2.8 * d) : vt); } } if (a.s < N.trim[k] && Math.abs(a.tp) > 0.35) v0 = Math.min(v0, Math.max(1.6, slow - Math.abs(a.tp) * 1.1)); if (N.R[e].closed) v0 = Math.min(v0, 2.6);
    if (this.damp || a.pud) this.wet(a, d2); if (a.pud > 0.35) v0 = Math.min(v0, 4.6);
    let W = null, risky = false; if (this.walkers.length) { W = this.watch(a, Q, n); for (const w of W) if (w.vat && w.al > 0 && w.al < 14 && Math.abs(w.l0) < 5) v0 = Math.min(v0, 4.4); } a.alert = !!(W && W.length);
    const vf = Math.max(0.3, v0), fr = v / vf, free = Math.max(-1.5, 1 - fr * fr * fr * fr), ab2 = 2 * Math.sqrt(T.a * T.b); let acc = T.a * free, blk = null; const idm = (gap, vl) => { const ss = T.s0 + Math.max(0, v * T.T + (v * (v - vl)) / ab2) , q = ss / Math.max(0.05, gap); return Math.max(-6.5, T.a * (free - q * q)); };
    // đèn: xe máy gan thì nhích đi sớm vài giây trước lúc xanh, xe đang qua vạch lúc vàng thì đi nốt
    if (this.sigOn && N.ph[kJ] >= 0 && !(a.force > 0)) { const st = N.light(kJ, t), d = rJ - N.line[kJ] - 0.8 - T.hl; if (st && d > -0.8) { const run = st === 2 && N.togo < a.early, can = st === 1 && d < (v * v) / 4.4; if (!run && !can) { const x = idm(d, 0); if (x < acc) { acc = x; blk = DEN; } } else if (run && d < 2) a.ran = 1; } }
    // xe quanh mình, chiếu lên quãng đường sắp đi
    const near = this.neighbours(a), L = this.L; if (this.mine && Math.abs(this.me.x - a.x) < 26 && Math.abs(this.me.z - a.z) < 26 && Math.abs(this.me.y - a.y) < 2) near.push(this.me);
    let nL = 0, meet = false, sL = -99, sR = 99; const fx = Math.sin(a.yaw), fz = Math.cos(a.yaw), sq = a.force > 0 ? -0.22 : a.stuck > 3 ? 0.02 : 0.12, dl = a.latT - a.lat, reach = n * DS, bb = a.bb;
    for (const b of near) {
      if (a.force > 0 && (a.gh === b.id || (a.stuck > 7 && b.v < 0.5 && b.type < 3 && Math.cos(a.yaw - b.yaw) < 0.5))) continue; /* kẹt lâu: len qua đám xe máy đang đứng ngang trước mũi */ const TB = TY[b.type], dx = b.x - a.x, dz = b.z - a.z, rr = T.hl + TB.hl + reach + 1; if (dx * dx + dz * dz > rr * rr) continue; const bfx = Math.sin(b.yaw), bfz = Math.cos(b.yaw);
      // thân xe b nằm đâu trên đường của mình: al dọc, la ngang
      let bi = 0, bd = 1e9; for (let i = 0, q = 0; i < n; i++, q += 4) { const ex = b.x - Q[q], ez = b.z - Q[q + 1], d = ex * ex + ez * ez; if (d < bd) { bd = d; bi = i; } }
      const q = bi * 4, qx = Q[q + 2], qz = Q[q + 3], ex = b.x - Q[q], ez = b.z - Q[q + 1], al = bi * DS + ex * qx + ez * qz, la = -ex * qz + ez * qx, cb = bfx * qx + bfz * qz, sb = Math.abs(bfx * qz - bfz * qx), wl = TB.hl * Math.abs(cb) + TB.hw * sb, W1 = T.hw + TB.hw * Math.abs(cb) + TB.hl * sb + sq, gap = al - T.hl - wl, vb = b.v * cb;
      if (al > -T.hl - wl && gap < 0.25 && Math.abs(la) > 0.02) { const m = a.lat + la - (la > 0 ? W1 : -W1); if (la > 0) { if (m < sR) sR = m; } else if (m > sL) sL = m; } // ngay bên hông: không ép vào nhau
      if (al > -T.hl - wl && al < reach + wl) { const E = L[nL] || (L[nL] = { gap: 0, la: 0, W: 0, v: 0 }); nL++; const f = (bi / n) * 2.2; E.gap = gap; E.la = la + dl * (f < 1 ? f : 1); E.W = W1; E.v = vb; if (cb < -0.5) meet = true; }
      if (al > 0.2 && Math.abs(la) < W1 && al < reach + wl) { // thân xe b đang chắn đường mình
        if (gap < -0.25 && al < T.hl * 0.8) continue; // đang kề nhau: để phần ngang lo
        if (Math.abs(cb) < 0.5) { if (gap < (v * v) / 5 + 0.9 && !(b.blk === a && b.v < 0.3 && v < 0.6 && (a.tk < b.tk || (a.tk === b.tk && a.id < b.id)) && gap > -0.5 && a.stuck > 1.2) && !(a.force > 0 && b.blk === a && gap > -0.35)) { const x = idm(gap, 0); if (x < acc) { acc = x; blk = b; } } } // xe cắt ngang: chỉ lo khi đã sát, còn lại để phần xung đột
        else { const x = idm(gap, cb < -0.5 ? Math.max(-1, vb) : Math.max(0, vb)); if (x < acc) { acc = x; blk = b; } }
        if (cb > 0.5 || (a.force > 0 && b.blk === a)) continue;
      }
      // điểm xung đột: hai quãng đường sắp đi cắt nhau ở đâu, ai tới trước
      const c = b.bb; if (c[0] > bb[2] + 1.5 || c[2] < bb[0] - 1.5 || c[1] > bb[3] + 1.5 || c[3] < bb[1] - 1.5) continue; if (cb > 0.93 && fx * bfx + fz * bfz > 0.93 && al < 0) continue;
      const B = b.Q, m = b.nq * 4, w2 = (T.hw + TB.hw + 0.3) ** 2; let ia = -1, ib = 0; for (let i = 0; i < n && ia < 0; i++) { const X = Q[i * 4], Z = Q[i * 4 + 1]; if (X < c[0] - 1.6 || X > c[2] + 1.6 || Z < c[1] - 1.6 || Z > c[3] + 1.6) continue; for (let j = 0; j < m; j += 4) { const gx = X - B[j], gz = Z - B[j + 1]; if (gx * gx + gz * gz < w2) { ia = i; ib = j >> 2; break; } } }
      if (ia <= 0) continue; const sa = ia * DS, sB = ib * DS, cs = Q[ia * 4 + 2] * B[ib * 4 + 2] + Q[ia * 4 + 3] * B[ib * 4 + 3]; if (cs < -0.8) { if (sa < v * 1.5 + 5) a.latT = Math.min(a.hi, a.latT + 0.25); continue; } // ngược chiều: dạt phải
      if (ib === 0 && cs > 0.5) continue; const va = Math.max(v, 1.6), vB = Math.max(b.v, 1.6), ta = Math.max(0, sa - T.hl) / va, ca = (sa + T.hl + TB.hw + 0.5) / va, tb = Math.max(0, sB - TB.hl) / vB, tB = (sB + TB.hl + T.hw + 0.5) / vB;
      if (ca + 0.15 < tb || tB + 0.1 < ta) continue; if ((b.hold || b.dwell > 0) && b.v < 0.4) continue; // xe kia đang bị giữ (đèn, xe trước): mình đi trước
      let mine = a.tk !== b.tk ? a.tk < b.tk : a.id < b.id; if (sa < 2.2 && sB > 3.5) mine = true; if (sB < 2.2 && sa > 3.5) mine = false; if (a.force > 0) mine = true; if (b.me) mine = false;
      if (!mine) { const d = sa - T.hl - TB.hw - 0.45, x = d < 0.4 ? idm(Math.max(0.1, d), 0) : Math.max(-4.5, (d / (tB + 0.15) - v) * 2.2); if (x < acc) { acc = x; blk = b; } } // lăn chậm tới cho vừa lúc xe kia qua khỏi
    }
    // lối ra đang tắc thì dừng trước vạch, đừng đứng giữa ngã tư (xe máy liều thì vẫn chen)
    if (J >= 0 && rJ > tJ && rJ - tJ < 14 && (a.type > 2 || a.bold < 0.6) && !(a.force > 0)) { const box = this.box(a, J, rJ), d = rJ - tJ - 0.8 - T.hl; if (d > -0.5) for (let i = 0; i < nL; i++) { const E = L[i], rear = E.gap + T.hl; if (E.v < 0.5 && E.v > -0.2 && Math.abs(E.la) < E.W && rear > rJ - tJ && rear < box + 2 * T.hl + 0.6) { const x = idm(Math.max(0.1, d), 0); if (x < acc) acc = x; break; } } }
    // làn ảo: chấm điểm vài vị trí ngang, chọn chỗ đi được nhanh nhất
    a.n3++; if (a.n3 % 3 === 0 || blk || (W && W.length)) {
      const bike = a.type < 3, step = bike ? 0.55 : 0.5, K1 = bike ? 3 : 1, lo = W && W.length && !meet && bike ? Math.min(a.lo, -a.hi * 0.5) : a.lo; let best = -1e9, bl = a.latT; // có người trước mặt mà chiều kia trống: được lấn qua tim đường
      for (let j = -K1; j <= K1 + 1; j++) {
        const l = clamp(j === K1 + 1 ? a.want : a.lat + j * step, lo, a.hi), D = l - a.lat; let sc = -Math.abs(l - a.want) * 0.22 - Math.abs(D) * 0.3 - Math.abs(l - a.latT) * 0.15, vv = Math.min(v0, 12);
        for (let i = 0; i < nL; i++) { const E = L[i], q = Math.abs(E.la - D); if (q < E.W + 0.05) { if (E.gap < 0.1 && Math.abs(E.la) > q) { sc -= 8; continue; } const x = Math.max(0, E.v + Math.max(0, E.gap - T.s0) / 1.6); if (x < v0 * 0.6 && E.gap < 14) sc -= (E.W - q) * 0.9; if (x < vv) vv = x; } else if (E.gap < 0.3 && D * E.la > 0 && Math.abs(D) > Math.abs(E.la) - E.W) sc -= 8; }
        if (W) for (const w of W) { const x = this.pass(a, w, D); if (x < vv) vv = x; if (this.ep(a, w, D)) sc -= 8; } sc += vv; if (sc > best) { best = sc; bl = l; }
      }
      a.latT = bl;
    }
    if (sL < sR) a.latT = clamp(a.latT, Math.max(sL, -a.hi), Math.max(Math.min(sR, a.hi), -a.hi)); // đã lỡ cọ thì hai bên giãn dần ra
    if (a.ne > 0) a.latT = a.neL; // đang chống chân đánh lái vòng qua vật chắn ngay trước mũi
    // vật tránh: tốc độ cho phép với chỗ đã chọn
    if (W) for (const w of W) { const x = this.pass(a, w, a.latT - a.lat); if (x < v + 0.5) { const q = Math.max(-7.5, (x - v) / (x < v ? 0.22 : 0.5)); if (q < acc) { acc = q; blk = w; risky = x < 1; } } }
    if (this.train && this.train.active && this.train.near < 400 && this.train.blocks(a.x, a.z, a.y, fx, fz)) { acc = -5; blk = DEN; } // tàu qua: cả phố đứng đợi
    this.errands(a, h, d2, rem); const P = a.stop; if (P) { let d = P.s - a.s; if (P.i > a.i) d = P.i === a.i + 1 ? rem + P.s : 99; if (d < -2 || P.i < a.i) a.stop = null; else if (d < 28) { if (P.i === a.i && !(a.ne > 0)) a.latT = Math.max(a.hi, N.w[e] / 2 - T.hw - 0.12); const x = Math.max(-3.5, idm(Math.max(0.05, d + 0.4), 0)); if (x < acc) acc = x; if (d < 1.2 && v < 0.6) { a.dwell = P.t; a.why = P.why; a.dang = P.why; a.stop = null; } } }
    if (a.dwell > 0) { acc = -4; blk = null; }
    if (W && W.some((w) => this.ep(a, w, a.latT - a.lat))) a.latT = a.lat; // về làn, tấp lề, giãn khỏi xe bên cạnh: việc gì cũng đợi đuôi xe qua khỏi người đã
    a.xoay = W && W.length ? this.xoay(a, W, a.latT - a.lat) : 9;
    if (blk && blk !== DEN && acc < -1.2 && v > 2 && a.honk <= 0 && d2 < 6400 && this.r() < (h > 22 || h < 6 ? 0.01 : 0.03 + 0.05 * a.bold)) { a.blk = blk; this.beep(a); } // bíp một tiếng báo mình đang tới
    a.acc = acc; a.blk = blk; a.red = blk === DEN || (blk && blk.red && v < 1.5) ? 1 : 0; a.hold = blk && v < 0.4 ? 1 : 0; a.risky = risky;
  }
  // quãng từ xe tới khi ra khỏi nút giao J
  box(a, J, rem) { const N = this.net, R = a.route; let d = rem; for (let i = a.ji + 1; i < R.length; i++) { const k = R[i]; if (N.cl[N.ends[k ^ 1]] !== J) return d + N.trim[k]; d += N.len[k >> 1]; } return d; }
  // vật tránh nào liên quan tới quãng đường sắp đi: toạ độ dọc al, ngang l0, vận tốc theo hai chiều ấy
  watch(a, Q, n) {
    const O = this.WL; O.length = 0; const T = TY[a.type], R = n * DS + 6; for (const w of this.walkers) {
      const dx = w.x - a.x, dz = w.z - a.z; if (dx * dx + dz * dz > R * R || Math.abs((w.y || 0) - a.y) > 1.6) continue; let bi = 0, bd = 1e9; for (let i = 0, q = 0; i < n; i++, q += 4) { const ex = w.x - Q[q], ez = w.z - Q[q + 1], d = ex * ex + ez * ez; if (d < bd) { bd = d; bi = i; } } if (bd > 49) continue;
      const q = bi * 4, qx = Q[q + 2], qz = Q[q + 3], ex = w.x - Q[q], ez = w.z - Q[q + 1], f = (bi / n) * 2.2; w.al = bi * DS + ex * qx + ez * qz; if (w.al < -T.hl - 1) continue; w.l0 = -ex * qz + ez * qx + (a.latT - a.lat) * (f < 1 ? f : 1); w.va = w.vx * qx + w.vz * qz; w.vl = -w.vx * qz + w.vz * qx; if (Math.abs(w.l0) > 3.5 + Math.abs(w.vl) * 3 || w.l0 * w.vl > 0 && Math.abs(w.l0) > 2.5) continue; O.push(w);
    } return O;
  }

  // ----- chuyện dọc đường -----
  errands(a, h, d2, rem) {
    if ((a.pal !== a.palT || a.box !== a.boxT) && (d2 > 900 || !this.seen(a.x, a.z))) { a.pal = a.palT; a.box = a.boxT; } // khách lên xuống: đổi lúc ở xa hoặc khuất, không hiện ra trên yên ngay trước mắt
    if (a.dwell > 0 && a.dwell < 2.5 && a.type < 3 && a.why.endsWith('áo mưa')) { const on = a.why.startsWith('dừng mặc'); if (a.wear !== on) { a.wear = on; a.coat = on ? a.coatC : null; a.dress = a.tre = 0; } } // đã tấp vào lề: loay hoay một lúc rồi khoác lên, xong mới đi
    const N = this.net, R = a.route, last = a.i === R.length - 1; if (a.stop || a.dwell > 0) return;
    if (last && !a.xa && !a.over && a.end - a.s < 26 && a.end - a.s > -1) { a.stop = { i: a.i, s: Math.max(a.s + 2, a.end), t: a.ma === 'giao' ? 12 + this.r() * 14 : 8 + this.r() * 16, why: a.ma === 'giao' ? 'giao hàng, đợi khách ra lấy' : a.ma === 'om' ? 'trả khách' : `tới nơi: ${a.toi}` }; a.over = true; return; }
    // áo mưa: mỗi người một lúc. Dừng đèn đỏ thì mặc luôn, không thì tấp vào lề, có người cứ đội mưa chạy tới khi khuất mắt mới mặc
    if (a.type < 3 && (a.coatAt < this.coat) !== a.wear) { const on = !a.wear; a.tre = (a.tre || 0) + 0.12; if (d2 > 48400 || (!this.seen(a.x, a.z, 130) && a.tre > (on ? 12 + 60 * hash(a.id, 22) : 0))) { a.tre = 0; a.wear = on; a.coat = on ? a.coatC : null; } else if (a.v < 0.3) { a.dress = (a.dress || 0) + 0.12; if (a.dress > 2.2) { a.wear = on; a.coat = on ? a.coatC : null; a.dress = 0; } } else if (N.w[R[a.i] >> 1] >= 5 && rem > 16 && a.s > 8 && a.v > 1 && hash(a.id, 21) < 0.8) a.stop = { i: a.i, s: a.s + 4 + (a.v * a.v) / 4, t: 5 + this.r() * 4, why: on ? 'dừng mặc áo mưa' : 'dừng cởi áo mưa' }; }
  }
  // vũng nước: hỏi mặt đường (sim.surface) ở chỗ sắp tới; gần người thì chậm lại, chạy qua thì nước bắn
  wet(a, d2) {
    a.pud = 0; const S = this.sim; if (d2 > 3600 || !S || !S.by || !S.by.surface) return; const g = 1 + a.v * 0.5, x = a.x + Math.sin(a.yaw) * g, z = a.z + Math.cos(a.yaw) * g; a.pud = S.surface(x, z).puddle || 0; if (a.pud < 0.35 || a.v < 2.4 || a.spl > this.t) return;
    let who = null, bd = 7.3; for (const p of S.g.crowd ? S.g.crowd.all : []) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd && !p.gone && !p.vip) { bd = d; who = p.pid; } } const P = S.g.player; if (Math.abs((P.y || 0) - a.y) < 2 && (P.pos.x - x) ** 2 + (P.pos.z - z) ** 2 < bd) who = 'minh'; if (who) { a.spl = this.t + 1.5; this.emit('bat_nuoc', a, { x, z, to: who, mag: clamp((a.pud * a.v) / 7, 0.15, 1) }); }
  }
  emit(type, a, e = {}) { const S = this.sim; if (!S || this.warming) return null; return S.bus.emit(type, { x: a.x, z: a.z, who: `xe:${a.id}`, ...e }); }
  beep(a) { if (this.t < this.honkT) { a.honk = 0.6; return; } this.honkT = this.t + 0.35; this.honks.push([a.x, a.z, a.type]); a.honk = 2.5 + this.r() * 3; a.wait = 0; const f = a.blk && a.blk.from; this.emit('coi_xe', a, { mag: 0.5, from: f || null, to: a.blk && a.blk.who ? a.blk.who : a.blk && a.blk.id ? `xe:${a.blk.id}` : undefined }); }
  // phố phía trước vừa rào: tìm lối khác từ ngã tư tới. route() chỉ coi phố cấm là đường đắt, nên lối mới vẫn có thể xuyên chợ (nơi tới nằm trong phố cấm, hoặc hết đường khác):
  // khi ấy thử nhận một chuyến khác; không có chuyến nào thì dừng sát lề trước rào, như người gửi xe rồi đi bộ vào
  detour(a) {
    a.ep = this.epoch; const T = this.trips, c = T.vao(a.route, a.i); if (c < 0) return; const R = a.route, k = R[a.i], p = this.net.route(k, R[R.length - 1], a.type === 5 ? 2 : a.type >= 3 ? 1 : 0);
    if (p && T.vao(p, 0) < 0) { a.route = p; a.i = 0; a.stop = null; this.turns(a); return; }
    if (!a.over && a.type !== 5) for (let t = 0; t < 2; t++) { const m = T.make(k, a.s, a.type, this.gio, a.ma, null, { ten: a.tu }), q = a.palT, b = a.boxT; if (m) { this.nhan(a, m); a.palT = q; a.boxT = b; /* vẫn việc ấy, vẫn người ngồi sau ấy, chỉ khác nơi tới */ return; } }
    const L = this.net.len, r = R.slice(a.i, c), e = L[r[r.length - 1] >> 1], lui = Math.min(e * 0.5, 9 + TY[a.type].hl); a.route = r; a.i = 0; a.xa = false; a.end = Math.max(0.5, e - lui); if (r.length === 1) a.end = Math.min(e - 0.3, Math.max(a.end, a.s + 1)); a.toi = 'chỗ gửi xe trước rào phố đi bộ'; a.stop = null; a.over = false; this.stats.rao = (this.stats.rao || 0) + 1; this.turns(a);
  }

  // Bóp còi: xe phía trước trong 14 m dạt sang bên, nhường đường.
  scare(x, z, fx, fz) { for (const a of this.agents) { const dx = a.x - x, dz = a.z - z, f = dx * fx + dz * fz; if (f < 0.5 || f > 14 || dx * dx + dz * dz > 200 || a.dwell > 0) continue; const s = dx * fz - dz * fx; if (Math.abs(s) > 2.2) continue; a.latT = clamp(a.latT + 1.4, a.lo, a.hi); a.v *= 0.85; a.tt = 0.5; } }
  countNear(x, z, r) { let n = 0; for (const a of this.agents) if ((a.x - x) ** 2 + (a.z - z) ** 2 < r * r) n++; return n; }

  // ----- một khung -----
  run(dt, P, cam, h, day = 0) {
    this.t += dt; this.tick++; this.cam = cam; const px = P.pos.x, pz = P.pos.z, A = this.agents, E = this.eye; E.x = px; E.z = pz; this.gio = h; this.sigOn = !Mang.asleep(h);
    if ((this.nearT -= dt) <= 0) { this.nearT = 1; this.survey(px, pz, h); const S = this.sim; this.damp = this.rain > 0.05 || !!(S && S.by && S.by.surface && S.surface(px, pz).wet > 0.08); /* tạnh rồi vũng vẫn còn */ }
    // thôi vẽ những xe đã xa, đã tới nơi, hoặc còn kẹt trong phố vừa rào; đang trong tầm mắt thì để nguyên
    let bikes = 0, cars = 0, buses = 0, gan = 0; for (let i = A.length - 1; i >= 0; i--) { const a = A[i], d2 = (a.x - px) ** 2 + (a.z - pz) ** 2; if (a.dead && !a.xa && !this.warming && d2 < 22500 && this.seen(a.x, a.z)) { a.dead = false; a.v = 0; a.dwell = 4; a.over = true; this.stats.done--; } /* tới nơi lúc khuất, khung này máy quay sang: tấp lề đợi chuyến khác, không tan trước mắt */ let out = a.dead || d2 > OUT * OUT; if (!out && !(a.dwell > 0 && a.slot) && ((a.over && a.dwell > 0 && d2 > 1600) || (a.stuck > 20 && d2 > 1600) || (this.epoch && this.shut(a.route[a.i])))) { if (this.warming) out = true; else if (((this.tick + a.id) & 15) === 0 && !this.seen(a.x, a.z)) { out = true; if (a.stuck > 20) this.stats.jam++; } } if (out) { if (!this.warming && d2 < 22500 && this.seen(a.x, a.z)) this.stats.pop++; A[i] = A[A.length - 1]; A.pop(); continue; } if (d2 < 3600) gan++; if (a.type < 3) bikes++; else if (a.type === 5) buses++; else cars++; }
    const wantB = Math.round(this.maxBikes * this.density), wantC = Math.round(this.maxCars * this.density); if ((this.slotT -= dt) <= 0) { this.slotT = 1.3; this.post(h, day); }
    this.gan = gan; const moiOto = !this.warming && this.tick % 7 === 0 && cars < wantC; for (let k = 0; k < (this.warming ? 12 : moiOto ? 0 : 1) && bikes < wantB; k++) { /* mỗi khung nhiều nhất một xe mới: tìm đường cho một xe tốn cả mili giây trên máy yếu */ const u = this.r(); if (this.spawn(u < 0.5 ? 0 : u < 0.88 ? 1 : 2, h)) bikes++; } if (cars < wantC && (this.warming || moiOto)) this.spawn(this.r() < 0.6 ? 3 : 4, h); if (buses < Math.min(3, Math.ceil(wantC / 6)) && this.r() < 0.05) this.spawn(5, h);
    this.gather(dt, P);
    // lưới 8 m (bảng băm, danh sách nối) để hỏi xe lân cận
    if (this.tick % 3 === 0 || dt > 0.03) { const H = this.head; H.fill(null); for (const a of A) { const gx = Math.floor(a.x / 8), gz = Math.floor(a.z / 8), k = (gx * 73 + gz * 1021) & 2047; a.gx = gx; a.gz = gz; a.nx = H[k]; H[k] = a; } }
    for (const a of A) this.move(a, dt, P, h, (a.x - px) ** 2 + (a.z - pz) ** 2);
  }
  move(a, dt, P, h, d2) {
    if (a.ep !== this.epoch && this.net.len[a.route[a.i] >> 1] - a.s < 12) a.tt = 0; // phố vừa đổi lịch mà xe sắp tới nút: nghĩ lại ngay, đợi tới lượt thì đã lăn qua rào mất rồi
    if ((a.tt -= dt) <= 0) { a.tt = Math.max(0, a.tt + (d2 < 2025 ? (a.alert ? 0.05 : 0.1) : d2 < 10000 ? 0.16 : 0.3)); this.think(a, h, d2); }
    if (d2 > 10000) { a.ac += dt; if ((this.tick + a.id) & 1) return; dt = a.ac; a.ac = 0; } else if (a.ac) { dt += a.ac; a.ac = 0; }
    const N = this.net, o = this.o; a.v = Math.max(0, a.v + a.acc * dt); if (a.grow < 1) a.grow = Math.min(1, a.grow + dt); if (a.force > 0) a.force -= dt; if (a.hitT > 0) a.hitT -= dt; if (a.honk > 0) a.honk -= dt;
    if (a.dwell > 0) { a.dwell -= dt; if (a.dwell <= 0) { if (a.over) { a.over = false; this.onward(a, h); } else { a.dang = 'đang chạy'; a.why = ''; if (a.after) { a.palT = a.after; a.after = 0; } } a.latT = a.want; } }
    const R = a.route; // lấy SAU khi có thể đã nhận chuyến mới (onward đặt lại a.i = 0): cầm đường cũ thì xe tan ngay hoặc nhảy về đầu đường cũ một khung
    if (a.back > 0 && this.nguoiSau(a, a.latT - a.lat)) a.back = 0; /* đang lùi mà có người bước vào sau xe */ if (a.back > 0) { a.back -= dt; a.v = 0; a.s = Math.max(0.05, a.s - 0.55 * dt); } a.s += a.v * dt; let L = N.len[R[a.i] >> 1];
    while (a.s >= L) { if (a.i >= R.length - 1) { a.s = L; if (a.xa || !this.seen(a.x, a.z)) { a.dead = true; this.stats.done++; } else { a.v = 0; if (!(a.dwell > 0)) { a.dwell = 4; a.over = true; } } break; } a.s -= L; const c = N.ends[R[++a.i]]; if (N.deg[c] >= 3) this.stats.cross++; if (a.ran) { a.ran = 0; this.stats.red++; } L = N.len[R[a.i] >> 1]; this.turns(a); }
    if (a.ne > 0) a.ne -= dt; const ml = Math.max(a.ne > 0 ? 0.55 : 0, Math.min(1.3, 0.12 + a.v * 0.3)) * dt, dl = a.latT - a.lat, go = Math.abs(dl) < ml ? dl : Math.sign(dl) * ml; a.lat += go; N.at(R, a.i, a.s, a.lat, o); a.x = o[0]; a.z = o[1]; const r = N.R[R[a.i] >> 1]; a.y = r.elev ? this.height(R[a.i], a.s) : 0;
    let dy = Math.atan2(o[2], o[3]) - ((a.v > 0.3 || a.ne > 0) && Math.abs(dl) > 0.03 ? Math.sign(dl) * Math.min(a.xoay ?? 9, 0.3 / (1 + a.v * 0.3)) : 0) - a.yaw; if (dy > 3.1416) dy -= 6.2832; else if (dy < -3.1416) dy += 6.2832; const w = dy * Math.min(1, dt * 9); a.yaw += w; if (a.yaw > 3.1416) a.yaw -= 6.2832; else if (a.yaw < -3.1416) a.yaw += 6.2832; const le = a.type < 3 ? clamp((-w / Math.max(dt, 1e-3)) * a.v * 0.11, -0.42, 0.42) : 0; a.lean += (le - a.lean) * Math.min(1, dt * 5);
    if (a.v < 0.25 && a.dwell <= 0 && a.blk && !a.red) this.jammed(a, dt); else if (a.v > 0.5) a.stuck = 0;
    if (a.blk && a.blk !== DEN && a.v < 1.2 && a.dwell <= 0 && !a.red) { a.wait += dt; if (a.wait > 1.6 + a.pace && a.honk <= 0 && d2 < 6400) this.beep(a); } else a.wait = Math.max(0, a.wait - dt);
    if (d2 < 900) this.contact(a, dt, P); if (a.alert) this.brush(a);
  }
  // Kẹt: xe đứng quá 4 giây mà không vì đèn thì lần theo "ai đang chắn tôi". Gặp vòng thì xe có vé nhỏ nhất đi trước, xe máy kia nhích lùi (chân đẩy xe, như thật); ô tô luôn thắng xe máy. Quá 9 giây mới cho lướt qua nhau.
  jammed(a, dt) {
    a.stuck += dt; if (a.blk.vat) { const P = a.stop; if (P && a.stuck > 1.5 && P.i === a.i && P.s - a.s < 9) { a.dwell = P.t; a.why = a.dang = P.why; a.stop = null; return; } /* có cái gì đổ đúng chỗ định tấp vào: thì đỗ luôn ở đây */ if (a.stuck > 2.5 && !(a.ne > 0) && !(((this.tick + a.id) >> 1) % 15)) this.vong(a, a.blk); return; }
    if (a.type < 5 && !a.blk.Q && a.blk !== DEN && a.stuck > (a.type < 3 ? 4 : 6) && !(a.ne > 0) && !(((this.tick + a.id) >> 1) % 15)) { this.vong(a, a.blk); return; } // người đứng yên giữa đường: xe máy đợi bốn giây, ô tô sáu giây, rồi lách qua, không đợi mãi
    if (a.stuck < 4 || a.force > 0 || ((this.tick + a.id) >> 1) % 15) return; let b = a, m = a; for (let j = 0; j < 24; j++) { b = b.blk; if (!b || b === DEN || !b.Q || b.me || b.v > 0.4) return; if (b.tk < m.tk) m = b; if (b === a) break; if (j === 23) { if (a.stuck < 18 || a.tk > a.blk.tk) return; m = a; } } // chuỗi dài mà không khép vòng: ai đợi lâu và tới trước thì chen
    const q = a.blk; if (q.blk === a && a.type < 3 !== q.type < 3) m = a.type < 3 ? q : a; m.force = 2.5; this.stats.force++; const l = m === a ? q : a; const was = m.gh; m.gh = m.stuck > 9 && l && l.blk === m ? l.id : 0; if (m.gh && m.gh !== was) this.stats.ghost++; if (!(l.blk === m || m.blk === l) || l.type > 2) return;
    if (!this.trongSau(l, m) || this.nguoiSau(l)) return; const sx = Math.sin(l.yaw), sz = Math.cos(l.yaw); l.back = 1.6; l.latT = clamp(l.lat + ((m.x - l.x) * -sz + (m.z - l.z) * sx > 0 ? -0.8 : 0.8), l.lo, l.hi);
  }
  // Lùi thì phải ngoái lại: có ai đứng trong vệt đuôi xe sắp quét không, kể cả phần đuôi văng ra khi đánh lái (D: quãng dạt ngang, dương là sang phải). Người chơi hay khách qua đường đều tính.
  nguoiSau(a, D = 0) {
    const T = TY[a.type], s = Math.sin(a.yaw), c = Math.cos(a.yaw), lo = Math.min(0, D), hi = Math.max(0, D);
    for (const w of this.walkers) { if (w.vat || Math.abs((w.y || 0) - a.y) > 1.6) continue; const dx = w.x - a.x, dz = w.z - a.z, f = dx * s + dz * c, l = dz * s - dx * c; if (f < 0 && f > -T.hl - w.r - 1.6 && Math.max(lo - l, l - hi) < T.hw + w.r + 0.3 + T.hl * 0.3) return true; } return false;
  }
  trongSau(l, m = null) { const sx = Math.sin(l.yaw), sz = Math.cos(l.yaw), hl = TY[l.type].hl; for (const z of this.agents) { if (z === l || z === m) continue; const dx = z.x - l.x, dz = z.z - l.z, f = dx * sx + dz * sz; if (f < 0 && f > -hl - 2.1 && Math.abs(dx * sz - dz * sx) < 0.75) return false; } return true; }
  // Cái ghế đổ nằm ngay trước mũi: đang chạy thì lách được, chứ dừng sát rồi thì phải chống chân lùi một bước, đánh lái vòng qua. Hai bên không còn chỗ, hay loay hoay mãi không xong, thì gạt nó vào lề.
  vong(a, w) {
    const T = TY[a.type], N = this.net, o = this.o; N.at(a.route, a.i, a.s, a.lat, o); const ngang = (q) => a.lat - (q.x - a.x) * o[3] + (q.z - a.z) * o[2], doc = (q) => (q.x - a.x) * o[2] + (q.z - a.z) * o[3], can = [], oto = a.type >= 3, trong1 = !oto || !this.agents.some((b) => b !== a && b.v > 0.5 && Math.sin(b.yaw) * o[2] + Math.cos(b.yaw) * o[3] < -0.5 && doc(b) > -3 && doc(b) < 26 && Math.abs(ngang(b)) < 6), lo = trong1 ? Math.min(a.lo, -a.hi * 0.5) : a.lo; // ô tô chỉ lấn tim đường khi không có xe ngược chiều
    for (const q of this.walkers) { const d = doc(q); if (d > -T.hl - 0.5 && d < T.hl + 3.2 && Math.abs((q.y || 0) - a.y) < 1.6) can.push([ngang(q), T.hw + q.r + (oto ? 0.4 : 0.2)]); } for (const b of this.agents) if (b !== a && b.v < 0.5) { const d = doc(b); if (d > -T.hl && d < T.hl + TY[b.type].hl + 1.5) can.push([ngang(b), T.hw + TY[b.type].hl * 0.5 + 0.3]); }
    let best = null, bd = 1e9; for (let l = lo; l <= a.hi + 0.01; l += 0.15) { if (can.some(([m, r]) => Math.abs(l - m) < r)) continue; const d = Math.abs(l - a.lat); if (d < bd) { bd = d; best = l; } }
    const cho = Math.round(w.x * 2) * 9973 + Math.round(w.z * 2); if (a.vw !== cho) { a.vw = cho; a.vn = 0; } a.vn++; // lùi ra vòng lại mấy lần mà vẫn vướng đúng cái ấy thì gạt nó đi
    if (best !== null && (!w.vat || (a.stuck < 14 && a.vn < 7))) { a.neL = best; a.ne = 3 + bd * 1.5; if (this.trongSau(a) && !this.nguoiSau(a, best - a.lat)) a.back = oto ? 2.2 : 1.3; this.stats.vong = (this.stats.vong || 0) + 1; return; }
    if (!w.vat) return; const O = this.sim && this.sim.by && this.sim.by.props, m = ngang(w), b = m >= 0 ? 1 : -1; if ((a.stuck > 6 || a.vn > 6) && O && O.push && (w.lent || w.r < 0.5) && w.who !== 'xe:minh') { a.vn = 0; O.push(w.x, w.z, w.r + 0.4, -o[3] * b * 2.4, o[2] * b * 2.4, { who: `xe:${a.id}`, from: w.from }); a.stuck = 3; this.stats.gat = (this.stats.gat || 0) + 1; }
  }
  // lướt sát người: báo một tiếng; lăn vào vật rơi giữa đường: vật văng, xe khựng
  brush(a) {
    const T = TY[a.type], s = Math.sin(a.yaw), c = Math.cos(a.yaw); for (const w of this.walkers) { const dx = w.x - a.x, dz = w.z - a.z; if (dx * dx + dz * dz > 40 || Math.abs((w.y || 0) - a.y) > 1.6) continue; const f = Math.max(0, Math.abs(dx * s + dz * c) - T.hl), l = Math.max(0, Math.abs(dx * c - dz * s) - T.hw), d = Math.sqrt(f * f + l * l) - w.r;
      if (w.vat) { if (d < 0 && a.v > 1 && a.hitT <= 0) { a.hitT = 3; const e = this.emit('va', a, { x: w.x, z: w.z, to: w.who, mag: clamp(a.v / 8, 0.1, 1), from: w.from }), O = this.sim && this.sim.by && this.sim.by.props; if (O && O.push) O.push(w.x, w.z, w.r + 0.6, s * a.v, c * a.v, { who: `xe:${a.id}`, from: e }); a.v *= 0.55; } }
      else if (d < 0) { if (a.v > 0.4) a.v = Math.max(0, a.v - 0.6); } else if (d < 0.5 && a.v > 3 && !(w.near > this.t)) { w.near = this.t + 6; this.stats.near++; this.emit('suyt', a, { to: w.who, mag: clamp((a.v - 2) / 6, 0.1, 1) }); } }
  }
  // chạm người chơi: đẩy người chơi ra, xe dừng lại
  contact(a, dt, P) {
    const ride = P.mode === 'bike', dx = P.pos.x - a.x, dz = P.pos.z - a.z, y = P.y === undefined ? P.pos.y || 0 : P.y; if (this.warming || Math.abs(y - a.y) > 2) return; const T = TY[a.type], s = Math.sin(a.yaw), c = Math.cos(a.yaw), f = dx * s + dz * c, l = dx * c - dz * s, r = ride ? 0.42 : 0.24, of = T.hl + r - Math.abs(f), ol = T.hw + r - Math.abs(l); if (of <= 0 || ol <= 0) return;
    const side = ol < of, k = (side ? ol * Math.sign(l || 1) : of * Math.sign(f || 1)) * 0.6; P.pos.x += (side ? c : s) * k; P.pos.z += (side ? -s : c) * k; a.wait += dt * 2; // đẩy ra theo phía lún ít nhất của thân xe
    if (ride && a.hitT <= 0) { // va theo bảo toàn động lượng dọc hướng xe người chơi: xe nặng gần như không suy suyển, xe máy thì cả hai cùng khựng
      const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), co = s * fx + c * fz, u2 = a.v * co, rel = P.speed - u2, ahead = -dx * fx - dz * fz > 0; if ((ahead && rel > 0.8) || (!ahead && rel < -0.8)) { const [v1, v2] = collide1D(bikeMass(!!P.passenger), P.speed, T.kg, u2); P.speed = v1; a.v = Math.max(0, a.v + (v2 - u2) * co); a.hitT = 0.5; if (Math.abs(rel) > 2) { P.wobble = Math.max(P.wobble, Math.min(1, Math.abs(rel) / 6)); this.touch += Math.min(3, Math.abs(rel) / 3); if (this.sim && !this.warming) this.sim.bus.emit('va', { x: a.x, z: a.z, who: 'minh', to: `xe:${a.id}`, mag: clamp(Math.abs(rel) / 8, 0.1, 1) }); } }
    } else if (!ride) a.v *= 0.5;
  }
  warm(P, cam, h, day) { this.warming = true; for (let i = 0; i < 160; i++) this.run(0.12, P, cam, h, day); this.warming = false; this.honks.length = 0; this.touch = 0; for (const k in this.stats) this.stats[k] = 0; }
}
