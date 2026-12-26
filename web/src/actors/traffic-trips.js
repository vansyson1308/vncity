// Chuyến đi của từng chiếc xe: từ đâu, tới đâu, để làm gì. Xe hiện ra giữa đường vẫn có lai lịch: bốc việc theo giờ, bốc nơi đến đúng với việc ấy, tìm đường thật tới đó,
// rồi chọn nơi đi sao cho chỗ đang chạy nằm hợp lý giữa hai đầu. Quãng đã qua không cần tính vì không ai thấy; vì thế không phải dựng sẵn hàng nghìn chuyến (đỡ 0,5 tới 1,2 giây lúc vào game).
// Bảng việc theo giờ, tỉ lệ nối ra ngoài bản đồ, chỗ có trường học ngoài dữ liệu bản đồ: đều là ước đoán của nhóm làm game.
import { K, isSolemn, zoneAt, ZONE } from '../world/data.js';

export const VIEC = {
  lam: { vi: 'đi làm', en: 'going to work', tu: 'nha', toi: 'so' }, ve: { vi: 'về nhà', en: 'heading home', tu: 'so', toi: 'nha' }, dua: { vi: 'đưa con đi học', en: 'taking a child to school', tu: 'nha', toi: 'truong' },
  don: { vi: 'đón con', en: 'picking up a child', tu: 'truong', toi: 'nha' }, an: { vi: 'đi ăn', en: 'going out to eat', tu: 'nha', toi: 'quan' }, giao: { vi: 'giao hàng', en: 'making a delivery', tu: 'quan', toi: 'nha' }, lay: { vi: 'tới quán lấy hàng', en: 'collecting an order', tu: 'nha', toi: 'quan' },
  om: { vi: 'chở khách', en: 'carrying a fare', tu: 'nha', toi: 'dau' }, tim: { vi: 'về góc phố chờ khách', en: 'heading back to wait for a fare', tu: 'dau', toi: 'goc' }, cho: { vi: 'đi chợ', en: 'going to market', tu: 'nha', toi: 'cho' },
  qua: { vi: 'đi ngang qua trung tâm', en: 'passing through the centre', tu: 'cua', toi: 'cua' }, tuyen: { vi: 'chạy tuyến', en: 'running the route', tu: 'cua', toi: 'cua' },
};
// chợ có trong bản đồ, trường có tên trong bản đồ (bốn chỗ đầu), và cổng trường đặt áng chừng dọc phố theo trí nhớ (cần người Hà Nội xem lại)
export const CHO = [[-301, -1025, 'chợ Đồng Xuân'], [-608, -294, 'chợ Hàng Da'], [-1081, 76, 'chợ Cửa Nam'], [-1072, -1673, 'chợ Châu Long'], [-186, -1386, 'chợ Long Biên']];
export const TRUONG = [[-342, -781, 'trường tiểu học'], [479, -372, 'trường mầm non'], [-643, -335, 'trường mầm non'], [-1666, 126, 'trường mầm non'], [35, 600, 'cổng trường ở Phố Hàng Bài'], [-60, 640, 'cổng trường ở Phố Lý Thường Kiệt'], [-790, 210, 'cổng trường ở Phố Hai Bà Trưng'], [-480, -1130, 'cổng trường ở Phố Hàng Cót'], [-830, -1400, 'cổng trường ở Phố Phan Đình Phùng']];
const bell = (h, m, s) => Math.exp(-((h - m) ** 2) / (2 * s * s));
const NAMES = ['lam', 've', 'dua', 'don', 'an', 'giao', 'lay', 'om', 'tim', 'cho', 'qua'];
export const shares = (h) => [0.02 + 0.9 * bell(h, 7.7, 0.8), 0.04 + 0.95 * bell(h, 17.8, 1) + 0.2 * bell(h, 21.5, 1), 0.38 * bell(h, 7, 0.45), 0.4 * bell(h, 16.9, 0.4), 0.05 + 0.4 * bell(h, 12, 0.7) + 0.5 * bell(h, 19.2, 1) + 0.25 * bell(h, 7.2, 0.8), 0.05 + 0.3 * bell(h, 11.3, 1) + 0.3 * bell(h, 18.7, 1.2) + 0.1 * bell(h, 15, 3), 0.03 + 0.15 * bell(h, 11, 1) + 0.15 * bell(h, 18.4, 1.2),
  0.07 + 0.1 * bell(h, 8, 1.5) + 0.1 * bell(h, 18, 2) + 0.12 * bell(h, 22, 1.2), 0.03, 0.03 + 0.35 * bell(h, 6.5, 0.8) + 0.25 * bell(h, 16.5, 1.2), 0.3 + 0.35 * bell(h, 7.8, 1.1) + 0.35 * bell(h, 17.8, 1.4)];

export class Trips {
  constructor(net, world, rnd) {
    this.net = net; this.w = world; this.r = rnd; this.n = 0; this.tuChoi = 0; /* số chuyến không nhận vì phải xuyên qua phố đang cấm xe */ const { ne, len, kind, main, ends, R } = net, b = world.bounds;
    const H = new Float32Array(ne), O = new Float32Array(ne); let h = 0, o = 0; this.gates = []; // tổng dồn: nhà ở theo ngõ và phố nhỏ, công sở theo phố lớn khu Pháp, Ba Đình
    for (let e = 0; e < ne; e++) {
      const r = R[e], x = r.p[0], z = r.p[1], inside = main[ends[e * 2]] && main[ends[e * 2 + 1]] && !r.elev && !isSolemn(x, z), zn = zoneAt(x, z);
      if (inside) { h += len[e] * (kind[e] === K.service ? 0.9 : kind[e] === K.residential ? 1.3 : 0.35) * (zn === ZONE.old ? 1.5 : 1); if (kind[e] < K.service) o += len[e] * (kind[e] === K.residential ? 0.4 : 1) * (zn === ZONE.french ? 2.2 : zn === ZONE.badinh ? 1.4 : 0.6); } H[e] = h; O[e] = o;
      if (kind[e] <= K.tertiary) for (const k of [e * 2, e * 2 + 1]) { const v = ends[k], X = net.X[v], Z = net.Z[v]; if (main[v] && main[ends[k ^ 1]] && Math.min(X - b.x0, b.x1 - X, Z - b.z0, b.z1 - Z) < 60) this.gates.push(k, [6, 3, 1.2][kind[e]]); } }
    this.H = H; this.O = O; this.F = world.food; this._o = [0, 0, 0, 0]; this.fix = new Map();
  }
  cum(A) { const x = this.r() * A[A.length - 1]; let lo = 0, hi = A.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (A[m] < x) lo = m + 1; else hi = m; } return lo; }
  spot(x, z, name) { const k = `${x},${z}`; let s = this.fix.get(k); if (s === undefined) { const q = this.net.snap(x, z, 90, (e) => this.net.main[this.net.ends[e * 2]] && this.net.main[this.net.ends[e * 2 + 1]]); s = q ? { k: q.k, s: q.s, ten: name || `quán ${this.street(q.k)}` } : null; if (this.fix.size > 300) this.fix.delete(this.fix.keys().next().value); this.fix.set(k, s); } return s; }
  street(k) { const n = this.net.street(k); if (n) return `ở ${n}`; for (const v of [this.net.from(k), this.net.to(k)]) for (let q = this.net.st[v]; q < this.net.st[v + 1]; q++) { const m = this.net.street(this.net.out[q]); if (m) return `trong ngõ gần ${m}`; } return 'trong ngõ'; }
  // một chỗ thuộc loại ấy: { k: cung, s: quãng trên cung, ten }
  place(kind, way = 0) {
    const N = this.net, r = this.r; if (kind === 'dau') kind = r() < 0.4 ? 'nha' : r() < 0.5 ? 'so' : 'quan'; if ((kind === 'nha' || kind === 'so') && r() < 0.42) kind = 'cua'; // gần nửa số người sống hoặc làm việc ngoài khung bản đồ
    if (kind === 'cua') { const G = this.gates; for (let t = 0; t < 30; t++) { const i = ((r() * G.length) / 2 | 0) * 2; if (r() * 6 > G[i + 1]) continue; const k = way ? G[i] ^ 1 : G[i]; if (N.ok(k)) return { k, s: way ? N.len[k >> 1] - 2 : 2, ten: `ngoài trung tâm, ${way ? 'ra' : 'vào'} bằng ${N.street(k) || 'đường lớn'}`, xa: true }; } return null; }
    if (kind === 'quan') { const i = (r() * this.F.length / 3 | 0) * 3; return this.spot(this.F[i], this.F[i + 1]); }
    if (kind === 'cho' || kind === 'truong') { const L = kind === 'cho' ? CHO : TRUONG, q = L[r() * L.length | 0]; return this.spot(q[0], q[1], q[2]); }
    const e = this.cum(kind === 'so' ? this.O : this.H), k = N.one[e] ? (N.one[e] > 0 ? e * 2 : e * 2 + 1) : e * 2 + (r() < 0.5 ? 0 : 1); return { k, s: N.len[e] * (0.25 + r() * 0.5), ten: `${kind === 'so' ? 'công sở' : 'nhà'} ${this.street(k)}` };
  }
  pick(h) { const S = shares(h); let x = this.r() * S.reduce((a, b) => a + b, 0), i = 0; while (i < S.length - 1 && (x -= S[i]) > 0) i++; return NAMES[i]; }
  // via: cung phải đi qua (dòng xe quanh người chơi đông hơn mà vẫn đúng lý do)
  // Lai lịch cho một xe đang ở cung k, quãng s. type: loại xe. Trả về { viec, tu, toi, route, end } hoặc null (thử lại chỗ khác)
  // chuyến mới mà phải xuyên qua phố đang cấm xe thì không nhận, chọn nơi khác: route() chỉ tính phố cấm là đường đắt, gặp đoạn cụt vẫn đi xuyên rào
  // vao(q, i): chỗ đầu tiên trong lộ trình mà xe đang ở cung i sẽ ĐI VÀO phố cấm, −1 là không. Xe đang ở sẵn trong phố cấm thì được chạy hết đoạn cấm ấy để ra, ra rồi thì không được vào lại
  vao(q, i = 0) { const R = this.net.R; let j = i + 1; if (R[q[i] >> 1].closed) while (j < q.length && R[q[j] >> 1].closed) j++; for (; j < q.length; j++) if (R[q[j] >> 1].closed) return j; return -1; }
  cam(q) { if (q && this.vao(q) >= 0) { this.tuChoi++; return true; } return false; }
  make(k, s, type, h, viec = null, toi = null, from = null, via = -1) {
    const N = this.net, car = type >= 3, lv = type === 5 ? 2 : car ? 1 : 0, o = this._o; if (!viec) { viec = type === 5 ? 'tuyen' : this.pick(h); if (car && (viec === 'giao' || viec === 'lay' || viec === 'om' || viec === 'tim')) viec = type === 4 ? 'om' : 'qua'; if (viec === 'tim') viec = 'qua'; } const V = VIEC[viec]; N.along(k, s, o); let x = o[0], z = o[1], tx = o[2], tz = o[3], lead = null;
    if (via >= 0) { if (via === k || (car && !N.car(via))) return null; N.along(via, 1, o); const dx = o[0] - x, dz = o[1] - z, d = Math.hypot(dx, dz); if (d < 30 || (dx * tx + dz * tz) / d < -0.1) return null; lead = N.route(k, via, lv, this.n++ & 15); if (!lead || this.cam(lead)) return null; let L = -s; for (const q of lead) L += N.len[q >> 1]; if (L > d * 1.7 + 60) return null; x = o[0]; z = o[1]; tx = o[2]; tz = o[3]; k = via; } // đường đi có ghé qua một phố định trước, miễn không vòng quá
    let D = toi, route = null; for (let t = 0; t < 4 && !route; t++) { if (!toi) { D = null; for (let q = 0; q < 5; q++) { const c = this.place(V.toi === 'goc' ? 'quan' : V.toi, 1); if (!c || (car && !N.car(c.k))) continue; N.along(c.k, c.s, o); const dx = o[0] - x, dz = o[1] - z, d = Math.hypot(dx, dz); if (d < 120 || (dx * tx + dz * tz) / d < -0.25) continue; D = c; break; } } if (!D) return null; route = N.route(k, D.k, lv, this.n++ & 15) || (N.one[D.k >> 1] ? null : N.route(k, D.k ^ 1, lv, this.n & 15)); if (toi && !route) return null; if (!toi && this.cam(route)) route = null; }
    if (!route) return null; if (lead) { const q = new Uint16Array(lead.length + route.length - 1); q.set(lead); q.set(route, lead.length - 1); route = q; } const last = route[route.length - 1], end = D.xa ? N.len[last >> 1] : last === D.k ? D.s : N.len[last >> 1] - D.s;
    // nơi đi: trong vài chỗ hợp loại, lấy chỗ mà ghé qua đây ít vòng nhất
    let tu = from; if (!tu) { N.along(last, end, o); const dx = o[0], dz = o[1]; let bd = 1e9; for (let t = 0; t < 4; t++) { const c = this.place(V.tu === 'goc' ? 'quan' : V.tu, 0); if (!c) continue; N.along(c.k, c.s, o); const d = Math.hypot(o[0] - x, o[1] - z), v = d + Math.hypot(dx - x, dz - z) - Math.hypot(o[0] - dx, o[1] - dz) + (((x - o[0]) * tx + (z - o[1]) * tz) / (d + 1) < 0 ? 400 : 0); if (v < bd) { bd = v; tu = c; } } }
    return { viec, tu: tu ? tu.ten : 'ngoài trung tâm', toi: D.ten, route, end, xa: !!D.xa };
  }
}
