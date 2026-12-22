// Mạng đường cho dòng xe: đồ thị mọi đường xe chạy tới cấp ngõ, gộp các nút sát nhau thành một nút giao, vuốt góc cua, tìm đường, và lịch đèn.
// Thuần số, không three.js: dòng xe trong game và bài kiểm tools/traffic_check.mjs dùng chung.
// Cung k = đường e × 2 + chiều (0: xuôi theo thứ tự điểm vẽ, 1: ngược). Mọi bảng là mảng kiểu số nên cả mạng chừng 300 KB.
//
// Đèn giao thông: bản đồ gốc KHÔNG ghi chỗ nào có đèn. Danh sách ở đây là SUY ĐOÁN từ cấp đường (hai trục tertiary trở lên cắt nhau, ít nhất một trục secondary),
// bỏ tay những chỗ đáng ngờ (NO_LIGHT). Chi tiết và danh sách nút: docs/living-world/DONG-XE.md. Người Hà Nội xem rồi sửa ở đây.
import { K, F_ONEWAY, F_REVERSE, isSolemn } from '../world/data.js';
import { key } from './kinds.js';

export const V0 = [9.4, 9.2, 7.8, 5.6, 3.4]; // tốc độ mong muốn theo cấp đường (m/s): trục chính, đường lớn, phố, phố nhỏ, ngõ
const COST = [7.6, 7.2, 6.2, 4.4, 2.2];      // tốc độ dùng khi chọn đường, đã trừ hao chờ đợi
export const CAR_W = 5.5;                    // đường hẹp hơn thế này ô tô không vào
// chỗ mà cấp đường gợi ý có đèn nhưng nhiều khả năng ngoài đời không có, hoặc có mà không như thế: [x, z, bán kính, vì sao]
export const NO_LIGHT = [
  [-1700, -930, 520, 'quanh Quảng trường Ba Đình'], [-900, -1990, 90, 'Yên Phụ, Cửa Bắc: đường đê, nút khác mức'], [888, 511, 70, 'cửa khẩu Vạn Kiếp'], [594, -45, 45, 'nhánh lên cầu Chương Dương'], [473, -228, 60, 'gầm dốc Hàm Tử Quan'],
  [546, -57, 30, 'nhánh lên cầu Chương Dương'], [582, 15, 30, 'lối phụ Trần Quang Khải'], [953, 814, 40, 'lối phụ Trần Khánh Dư'], [-1669, -225, 40, 'cổng khu Chu Văn An'], [-1354, -427, 40, 'vườn hoa, không cắt trục lớn'], [-359, -1434, 60, 'dốc lên cầu Long Biên'], [517, 478, 50, 'vòng quanh quảng trường Nhà hát'],
  [-1123, -203, 12, 'sát nút Trần Phú bên cạnh, hai đèn cách nhau 30 m là vô lý'], [-1228, -226, 30, 'sát nút Hoàng Diệu bên cạnh'], [650, 1070, 12, 'sát nút Trần Thánh Tông bên cạnh'], [-1650, -1539, 25, 'trùng nút Thanh Niên bên cạnh'], [-1106, 129, 25, 'sát nút Cửa Nam'],
  [-123, -288, 40, 'quảng trường Đông Kinh Nghĩa Thục, xe tự đan'], [119, -277, 40, 'phố nhỏ ra hồ'], [140, 177, 40, 'phố nhỏ ra hồ'], [123, 302, 25, 'phố nhỏ ra hồ'], [-116, -185, 25, 'phố nhỏ ra hồ'], [89, -318, 25, 'phố nhỏ ra hồ'], [168, -1, 25, 'phố nhỏ ra hồ'], [336, -17, 25, 'phố nhỏ'],
  [-1564, 1074, 40, 'cắt ngang chỉ là ngõ và phố nhỏ'], [617, 95, 40, 'phố nhỏ ra đê'], [386, -427, 25, 'phố nhỏ ra đê'], [445, -290, 25, 'phố nhỏ ra đê'], [732, 427, 40, 'đường không tên sát quảng trường Nhà hát'], [-103, -1226, 40, 'gầm cầu'], [-460, -1245, 40, 'chỉ có phố nhỏ cắt vào'], [-522, -1227, 25, 'không chắc'],
  [-705, 644, 25, 'phố nhỏ cắt vào'], [-1975, -377, 25, 'phố nhỏ cắt vào'], [-1581, -150, 25, 'phố nhỏ cắt vào'], [-1655, -312, 25, 'phố nhỏ cắt vào'], [-2020, -286, 25, 'phố nhỏ cắt vào'], [-1886, -243, 25, 'ngõ và phố nhỏ cắt vào'], [-1263, -1348, 25, 'phố nhỏ cắt vào'], [-1252, -1550, 25, 'phố nhỏ cắt vào'], [-1001, -1499, 25, 'không chắc'],
];
// nút giao lớn mà bản đồ vẽ thành nhiều nút con cách nhau vài chục mét: gộp tay thành một để ai đã vào thì được đi cho hết, người mới tới đợi ngoài. [x, z, bán kính, pha nào phải tách đôi vì rẽ trái đâm đầu nhau]
const BIG = [[-1220, -277, 26, 1], [-1156, -210, 19, 0]]; // Điện Biên Phủ cắt Hoàng Diệu và Nguyễn Tri Phương; Điện Biên Phủ cắt Trần Phú
export const CYCLE = 64, YEL = 3, ALLRED = 2; // chu kỳ đèn, vàng, đỏ cả hai phía (giây; nút càng rộng thì càng lâu, cho xe trong nút ra hết)

class Heap { // đống nhị phân trên mảng kiểu số
  constructor(n) { this.k = new Float32Array(n); this.v = new Uint16Array(n); this.n = 0; }
  push(k, v) { const K2 = this.k, V = this.v; if (this.n >= K2.length) return; let i = this.n++; while (i) { const p = (i - 1) >> 1; if (K2[p] <= k) break; K2[i] = K2[p]; V[i] = V[p]; i = p; } K2[i] = k; V[i] = v; }
  pop() { const K2 = this.k, V = this.v, r = V[0], n = --this.n, k = K2[n], v = V[n]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && K2[c + 1] < K2[c]) c++; if (K2[c] >= k) break; K2[i] = K2[c]; V[i] = V[c]; i = c; } K2[i] = k; V[i] = v; return r; }
}
const _p = [0, 0, 0, 0], _q = [0, 0, 0, 0];

export class Mang {
  constructor(world) {
    this.world = world; const R = this.R = world.roads.filter((r) => r.veh && r.kind <= K.service && !r.skip && r.len > 0.05), ne = this.ne = R.length, id = new Map(), X = [], Z = [];
    const nid = (x, z) => { const k = key(x, z); let i = id.get(k); if (i === undefined) { id.set(k, (i = X.length)); X.push(x); Z.push(z); } return i; };
    this.ends = new Uint16Array(ne * 2); this.one = new Int8Array(ne); this.kind = new Uint8Array(ne); this.w = new Float32Array(ne); this.len = new Float32Array(ne);
    R.forEach((r, e) => { const p = r.p; this.ends[e * 2] = nid(p[0], p[1]); this.ends[e * 2 + 1] = nid(p[p.length - 2], p[p.length - 1]); this.one[e] = r.flags & F_ONEWAY ? (r.flags & F_REVERSE ? -1 : 1) : 0; this.kind[e] = r.kind; this.w[e] = r.w; this.len[e] = r.len; });
    const n = this.n = X.length; this.X = Float32Array.from(X); this.Z = Float32Array.from(Z); this.id = id;
    // bảng cung đi ra khỏi nút
    const st = this.st = new Uint16Array(n + 1), deg = this.deg = new Uint8Array(n), hw = new Float32Array(n), cnt = new Uint16Array(n);
    for (let k = 0; k < ne * 2; k++) if (this.ok(k)) cnt[this.from(k)]++; for (let i = 0; i < n; i++) st[i + 1] = st[i] + cnt[i];
    this.out = new Uint16Array(st[n]); const o = st.slice(); for (let k = 0; k < ne * 2; k++) if (this.ok(k)) this.out[o[this.from(k)]++] = k;
    for (let e = 0; e < ne; e++) for (const s of [0, 1]) { const v = this.ends[e * 2 + s]; deg[v]++; hw[v] = Math.max(hw[v], R[e].w / 2); }
    // góc cua bắt đầu cách nút bao xa (m), theo đầu 0, đầu 1 của từng đường
    this.trim = new Float32Array(ne * 2); for (let e = 0; e < ne; e++) for (const s of [0, 1]) { const v = this.ends[e * 2 + s]; this.trim[e * 2 + s] = Math.min(deg[v] >= 3 ? Math.min(9, hw[v] + 1.6) : 2.5, this.len[e] * 0.45); }
    this.line = this.trim.map((t) => t + 0.4); this.join(hw); this.main = this.core(); this.lights();
    this.d = new Float32Array(n); this.seen = new Uint32Array(n); this.done = new Uint32Array(n); this.via = new Uint16Array(n); this.stamp = 0; this.heap = new Heap(9000);
  }
  ok(k) { const o = this.one[k >> 1]; return !o || (o > 0) === !(k & 1); }
  from(k) { return this.ends[k]; } // cung k xuất phát ở đầu (k & 1) của đường k >> 1, mà ends xếp đúng như thế
  to(k) { return this.ends[k ^ 1]; }
  t0(k) { return this.trim[k]; }
  t1(k) { return this.trim[k ^ 1]; }
  car(k) { const e = k >> 1; return this.kind[e] <= K.residential && this.w[e] >= CAR_W; }
  street(k) { const n = this.R[k >> 1].name; return n >= 0 ? this.world.names[n] : ''; }

  // nhiều ngã tư ngoài đời là vài nút sát nhau trên bản đồ: gộp lại thành một nút giao thì vé thứ tự và đèn mới đúng
  join(hw) {
    const { n, ne, deg, X, Z } = this, f = Uint16Array.from({ length: n }, (_, i) => i), find = (x) => { while (f[x] !== x) x = f[x] = f[f[x]]; return x; };
    for (let e = 0; e < ne; e++) { const a = this.ends[e * 2], b = this.ends[e * 2 + 1]; if (this.kind[e] <= K.residential && deg[a] >= 3 && deg[b] >= 3 && this.len[e] < Math.max(20, this.w[e] * 2.4)) f[find(a)] = find(b); }
    const big = []; for (const [x, z, r, sp] of BIG) { let h = -1; for (let i = 0; i < n; i++) if (deg[i] >= 3 && (X[i] - x) ** 2 + (Z[i] - z) ** 2 < r * r) { if (h < 0) h = i; else f[find(i)] = find(h); } if (h >= 0) big.push([h, sp]); }
    const C = new Map(); for (let i = 0; i < n; i++) if (deg[i] >= 3) { const k = find(i); let c = C.get(k); if (!c) C.set(k, (c = { i: 0, nodes: [], inn: [], x: 0, z: 0, hw: 0, sig: null, split: -1 })); c.nodes.push(i); c.hw = Math.max(c.hw, hw[i]); }
    for (const [h, sp] of big) C.get(find(h)).split = sp; this.C = [...C.values()]; const cl = this.cl = new Int16Array(n).fill(-1); this.C.forEach((c, i) => { c.i = i; for (const k of c.nodes) { cl[k] = i; c.x += X[k] / c.nodes.length; c.z += Z[k] / c.nodes.length; } });
    for (let k = 0; k < ne * 2; k++) if (this.ok(k)) { const b = cl[this.to(k)]; if (b >= 0 && b !== cl[this.from(k)]) this.C[b].inn.push(k); }
  }
  // vùng đi lại được lẫn nhau (chứa phố quanh Hồ Gươm): chỉ chọn nơi đi, nơi đến trong vùng này
  core() {
    const { n, X, Z } = this; let s = 0, bd = 1e9; for (const c of this.C) for (const v of c.nodes) { const d = X[v] ** 2 + (Z[v] - 300) ** 2; if (d < bd) { bd = d; s = v; } }
    const inn = Array.from({ length: n }, () => []); for (let k = 0; k < this.ne * 2; k++) if (this.ok(k)) inn[this.to(k)].push(this.from(k));
    const walk = (next) => { const m = new Uint8Array(n), q = [s]; m[s] = 1; while (q.length) for (const v of next(q.pop())) if (!m[v]) { m[v] = 1; q.push(v); } return m; };
    const a = walk((v) => Array.from(this.out.subarray(this.st[v], this.st[v + 1]), (k) => this.to(k))), b = walk((v) => inn[v]); return a.map((v, i) => v & b[i]);
  }

  // điểm trên cung k cách đầu cung s mét: ghi [x, z, tx, tz]
  along(k, s, o) {
    const e = k >> 1, r = this.R[e], c = r.cum, p = r.p, back = k & 1; if (back) s = this.len[e] - s; let i = 0; const m = c.length - 2; while (i < m && c[i + 1] < s) i++;
    const L = c[i + 1] - c[i] || 1, j = i * 2, dx = (p[j + 2] - p[j]) / L, dz = (p[j + 3] - p[j + 1]) / L; s -= c[i]; o[0] = p[j] + dx * s; o[1] = p[j + 1] + dz * s; if (back) { o[2] = -dx; o[3] = -dz; } else { o[2] = dx; o[3] = dz; }
  }
  // như along nhưng đi trên lộ trình R (mảng cung), chỗ quẹo được vuốt bằng Bezier bậc hai; lat: lệch sang phải mấy mét
  at(R, i, s, lat, o) {
    const n = R.length, trim = this.trim; let k = R[i], L = this.len[k >> 1]; while (s > L && i < n - 1) { s -= L; k = R[++i]; L = this.len[k >> 1]; }
    let P = -1, N = 0, u = 0; if (s < trim[k] && i > 0) { P = R[i - 1]; N = k; const a = trim[P ^ 1]; u = (a + s) / (a + trim[k]); } else if (s > L - trim[k ^ 1] && i < n - 1) { P = k; N = R[i + 1]; const a = trim[k ^ 1]; u = (s - L + a) / (a + trim[N]); }
    if (P < 0) this.along(k, s > L ? L : s, o);
    else {
      this.along(P, this.len[P >> 1] - trim[P ^ 1], _p); this.along(N, trim[N], _q); const c = this.ends[N], X = this.X[c], Z = this.Z[c], v = 1 - u; let tx = v * (X - _p[0]) + u * (_q[0] - X), tz = v * (Z - _p[1]) + u * (_q[1] - Z);
      o[0] = v * v * _p[0] + 2 * u * v * X + u * u * _q[0]; o[1] = v * v * _p[1] + 2 * u * v * Z + u * u * _q[1]; const l = Math.sqrt(tx * tx + tz * tz); if (l < 0.05) { tx = _q[2]; tz = _q[3]; } else { tx /= l; tz /= l; } o[2] = tx; o[3] = tz;
    }
    o[0] -= o[3] * lat; o[1] += o[2] * lat;
  }
  // độ gắt của chỗ quẹo từ cung a sang cung b: dương là rẽ phải, |1| là vuông góc
  turn(a, b) { this.along(a, this.len[a >> 1], _p); this.along(b, 0, _q); const s = _p[2] * _q[3] - _p[3] * _q[2]; return _p[2] * _q[2] + _p[3] * _q[3] < 0 ? Math.sign(s || 1) * Math.max(1, 2 - Math.abs(s)) : s; }
  // chỗ gần (x, z) nhất trên mạng: { k, s, d } với k là cung cùng chiều được phép
  snap(x, z, max = 60, ok = null) {
    let best = null, bd = max; for (let e = 0; e < this.ne; e++) { const r = this.R[e], b = r.bb; if (b[0] > x + bd || b[2] < x - bd || b[1] > z + bd || b[3] < z - bd || (ok && !ok(e))) continue; const p = r.p, c = r.cum;
      for (let i = 0; i < c.length - 1; i++) { const L = c[i + 1] - c[i] || 1, dx = (p[i * 2 + 2] - p[i * 2]) / L, dz = (p[i * 2 + 3] - p[i * 2 + 1]) / L, t = Math.max(0, Math.min(L, (x - p[i * 2]) * dx + (z - p[i * 2 + 1]) * dz)), d = Math.hypot(x - p[i * 2] - dx * t, z - p[i * 2 + 1] - dz * t); if (d < bd) { bd = d; const s = c[i] + t, side = (z - p[i * 2 + 1]) * dx - (x - p[i * 2]) * dz >= 0; best = { e, s, side, d }; } } }
    if (!best) return null; const k = best.e * 2 + (this.one[best.e] ? (this.one[best.e] > 0 ? 0 : 1) : best.side ? 0 : 1); return { k, s: k & 1 ? this.len[best.e] - best.s : best.s, d: best.d };
  }

  // đường đi từ cuối cung a tới đầu cung b (A*): trả về [a, ..., b], hoặc null. car: 1 ô tô, chỉ đi đường đủ rộng; 2 xe buýt, chỉ đi phố lớn. salt: mỗi người một nết chọn đường
  route(a, b, car = 0, salt = 0) {
    const { d, seen, done, via, heap: h, st, out, X, Z } = this, z = ++this.stamp, s = this.to(a), t = this.from(b), tx = X[t], tz = Z[t]; if (a === b) return null; h.n = 0; d[s] = 0; seen[s] = z; h.push(0, s); let open = 0;
    while (h.n) {
      const u = h.pop(); if (done[u] === z) continue; done[u] = z; open++;
      if (u === t) { const o = [b]; let v = t; while (v !== s) { const k = via[v]; o.push(k); v = this.ends[k]; if (o.length > 400) return null; } o.push(a); this.open = open; return Uint16Array.from(o.reverse()); }
      for (let q = st[u], e1 = st[u + 1]; q < e1; q++) { const k = out[q], e = k >> 1; if (u === s && k === (a ^ 1)) continue; const r = this.R[e], K1 = this.kind[e]; if (car && !(K1 <= (car > 1 ? 2 : 3) && this.w[e] >= (car > 1 ? 7 : CAR_W))) continue;
        const v = this.ends[k ^ 1], g = d[u] + ((this.len[e] / COST[K1]) * (1 + (((e * 7 + salt * 13) & 15) / 15) * 0.25) + 1.2) * (r.closed ? 40 : 1); if (seen[v] !== z || g < d[v]) { d[v] = g; seen[v] = z; via[v] = k; const ex = X[v] - tx, ez = Z[v] - tz; h.push(g + (Math.sqrt(ex * ex + ez * ez) / COST[0]) * 1.15, v); } }
    }
    return null;
  }

  // ----- đèn (suy đoán, xem đầu tệp) -----
  lights() {
    this.sig = []; this.ph = new Int8Array(this.ne * 2).fill(-1); const o = [0, 0, 0, 0], dir = (k) => { this.along(k, Math.max(0, this.len[k >> 1] - 6), o); return Math.atan2(o[3], o[2]); };
    for (const c of this.C) {
      const big = c.inn.filter((k) => this.kind[k >> 1] <= K.tertiary && (this.len[k >> 1] > 15 || this.deg[this.from(k)] === 2)); if (big.length < 2 || isSolemn(c.x, c.z) || NO_LIGHT.some((q) => Math.hypot(c.x - q[0], c.z - q[1]) < q[2])) continue;
      const m = big.reduce((p, q) => { const a = this.kind[p >> 1], b = this.kind[q >> 1]; return b < a || (a === b && this.w[q >> 1] > this.w[p >> 1]) ? q : p; }), h0 = dir(m), off = (k) => Math.abs(Math.sin(dir(k) - h0)), B = big.filter((k) => off(k) > 0.5);
      if (!B.length || this.kind[m >> 1] > K.secondary || B.every((k) => this.w[k >> 1] < 6)) continue;
const red = Math.min(8, Math.max(ALLRED, Math.max(...c.nodes.map((v) => Math.hypot(this.X[v] - c.x, this.Z[v] - c.z))) / 8)), sp = c.split, n = sp < 0 ? 2 : 3, free = CYCLE - n * (YEL + red), gA = n > 2 ? free * 0.42 : this.kind[m >> 1] === K.primary ? 34 : 29, h1 = sp ? dir(B[0]) : h0;
      c.sig = { off: Math.abs(c.x * 7 + c.z * 13) % CYCLE, red, g: n > 2 ? [gA, (free - gA) / 2, (free - gA) / 2] : [gA, free - gA] }; // nút lớn: hai chiều của một trục đi lần lượt, khỏi rẽ trái đâm đầu nhau
      for (const k of c.inn) if (this.kind[k >> 1] <= K.residential) { const p = off(k) <= 0.5 ? 0 : 1; this.ph[k] = p === sp && Math.cos(dir(k) - h1) < 0 ? 2 : p; } this.sig.push(c);
    }
  }
  // Chỗ dựng cột đèn cho từng hướng vào nút: lề phải, ngang vạch dừng, không đứng trên lòng đường nào. Hướng nào không có chỗ dựng cột thì coi như KHÔNG có đèn;
  // nút nào không đủ cột cho cả hai pha thì bỏ hẳn. Xe chỉ nghe đèn ở hướng có cột, nên không bao giờ dừng vì một cái đèn vô hình.
  posts(onRoad) {
    const o = [0, 0, 0, 0], P = []; this.sig = this.sig.filter((c) => {
      const L = []; for (const k of c.inn) {
        if (this.ph[k] < 0) continue; let q = null, m = k, far = 0; // khúc cuối ngắn quá (bản đồ cắt vụn) thì lùi sang khúc trước
        for (let j = 0; j < 3 && !q; j++) { const e = m >> 1, hw = this.w[e] / 2; for (let b = j ? 0.5 : this.t1(k) + 0.4; b < this.len[e] - 1 && far + b < 26 && !q; b += 1.5) for (let d = 0.55; d < 2.2 && !q; d += 0.5) { this.along(m, this.len[e] - b, o); const x = o[0] - o[3] * (hw + d), z = o[1] + o[2] * (hw + d); if (!onRoad(x, z) && !P.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 2)) q = { k, x, z, tx: o[2], tz: o[3], stop: far + b }; }
          const v = this.from(m); if (this.deg[v] !== 2) break; far += this.len[e]; let up = -1; for (let i = this.st[v]; i < this.st[v + 1]; i++) if (this.out[i] !== m && this.ok(this.out[i] ^ 1)) up = this.out[i] ^ 1; for (let i = 0; up < 0 && i < this.ne * 2; i++) if (this.ok(i) && this.to(i) === v && i >> 1 !== e) up = i; if (up < 0) break; m = up; }
        if (q) { L.push(q); this.line[k] = q.stop; } else this.ph[k] = -1; }
      const ok = c.sig.g.every((_, p) => L.some((q) => this.ph[q.k] === p)); if (!ok) { for (const k of c.inn) this.ph[k] = -1; c.sig = null; return false; } P.push(...L); return true; }); return P;
  }
  // khuya nháy vàng: qua 23 giờ tới 5 giờ, ai nấy tự nhìn nhau mà đi (giờ này là đoán)
  static asleep(h) { return h >= 23 || h < 5; }
  // đèn cho cung k lúc t (giây chơi): 0 xanh, 1 vàng, 2 đỏ. Hàm thuần của thời gian, đi xa quay lại vẫn đúng nhịp. this.togo: bao giây nữa thì xanh
  light(k, t) {
    const p = this.ph[k]; if (p < 0) return 0; const s = this.C[this.cl[this.ends[k ^ 1]]].sig, u = (t + s.off) % CYCLE, gap = YEL + s.red; let st = 0; for (let i = 0; i < p; i++) st += s.g[i] + gap; const g = s.g[p], q = (u - st + CYCLE) % CYCLE; this.togo = q < g ? 0 : CYCLE - q; return q < g ? 0 : q < g + YEL ? 1 : 2;
  }
}
