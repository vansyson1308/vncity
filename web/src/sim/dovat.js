// Đồ vật vỉa hè nối bộ giải (vat.js) với nav.js. Không phụ thuộc three.js, chạy được trong Node.
//   Món đồ (o) sống ba kiểu: đứng yên trên giấy (ở xa), có thân thể trong bộ giải (o.b >= 0, ở gần), hoặc nằm trên tay ai đó (o.tay).
//   Toạ độ của món là điểm giữa ĐÁY, xoay theo thân món. goc: chỗ của nó lúc này (ban ngày bày ra, ban đêm xếp gọn); lệch khỏi goc là có người phải dọn.
import { Vat, BOX, CUP, BALL } from './vat.js';

// Kích thước theo mô hình trong world/gen/life.js, khối lượng ước theo đồ thật cùng cỡ.
//   shape: 0 hộp (a, b, h nửa cạnh x, y, z) · 1 nón cụt (a đáy, b miệng, h nửa cao) · 2 cầu. long: lồng vào nhau, mỗi chiếc cao thêm bấy nhiêu mét
//   nho: đồ trên mặt bàn, chỉ có thân thể khi cái bàn nhúc nhích · nhe: gió to thì bay · noi: thả xuống nước thì nổi · cat: đêm thì quán cất vào trong
export const DO = {
  ghe: { shape: CUP, a: 0.17, b: 0.13, h: 0.135, m: 0.7, mu: 0.34, e: 0.15, long: 0.045, noi: 1, ten: ['cái ghế', 'the stool'] },
  ban: { shape: BOX, a: 0.31, b: 0.215, h: 0.31, m: 3.5, mu: 0.42, e: 0.1, com: 0.1, ten: ['cái bàn', 'the table'] },
  bat: { shape: CUP, a: 0.05, b: 0.1, h: 0.035, m: 0.32, mu: 0.4, e: 0.15, nho: 1, cat: 1, ten: ['cái bát', 'the bowl'] },
  ong: { shape: CUP, a: 0.03, b: 0.03, h: 0.065, m: 0.18, mu: 0.4, e: 0.15, nho: 1, cat: 1, ten: ['ống đũa', 'the chopstick jar'] },
  coc: { shape: CUP, a: 0.03, b: 0.036, h: 0.05, m: 0.22, mu: 0.35, e: 0.2, nho: 1, cat: 1, ten: ['cái cốc', 'the glass'] },
  dia: { shape: CUP, a: 0.07, b: 0.08, h: 0.012, m: 0.2, mu: 0.4, e: 0.1, nho: 1, cat: 1, ten: ['cái đĩa', 'the saucer'] },
  ket: { shape: BOX, a: 0.22, b: 0.12, h: 0.16, m: 9, mu: 0.45, e: 0.05, ten: ['két bia', 'the beer crate'] },
  xop: { shape: BOX, a: 0.3, b: 0.14, h: 0.2, m: 9, mu: 0.6, e: 0.05, noi: 1, ten: ['thùng rau', 'the box of greens'] },
  chau: { shape: CUP, a: 0.13, b: 0.19, h: 0.13, m: 7, mu: 0.6, e: 0.05, com: -0.02, ten: ['chậu cây', 'the plant pot'] },
  xo: { shape: CUP, a: 0.105, b: 0.15, h: 0.135, m: 1.4, mu: 0.4, e: 0.15, com: -0.04, noi: 1, cat: 1, ten: ['cái xô', 'the bucket'] },
  sot: { shape: CUP, a: 0.15, b: 0.22, h: 0.09, m: 2.2, mu: 0.5, e: 0.1, noi: 1, ten: ['cái sọt', 'the basket'] },
  bong: { shape: BALL, a: 0.11, b: 0.11, h: 0.11, m: 0.43, mu: 0.5, e: 0.62, shell: 1, roll: 0.28, noi: 1, ten: ['quả bóng', 'the ball'] },
  non: { shape: CUP, a: 0.2, b: 0.012, h: 0.07, m: 0.09, mu: 0.45, e: 0.1, nhe: 1, noi: 1, ten: ['cái nón', 'the hat'] },
  tieu: { shape: CUP, a: 0.17, b: 0.03, h: 0.275, m: 1.6, mu: 0.6, e: 0.1, com: -0.17, ten: ['cọc tiêu', 'the cone'] },
  hop: { shape: BOX, a: 0.22, b: 0.145, h: 0.16, m: 0.35, mu: 0.45, e: 0.15, nhe: 1, noi: 1, ten: ['thùng xốp', 'the foam box'] },
};
// thân người, thân xe trong bộ giải: vật động học có khối lượng (đẩy được đồ, và nhận lại xung lực)
export const THAN = { nguoi: { r: 0.24, h: 0.85, m: 65 }, xe: { a: 0.33, h: 0.45, l: 0.92, m: 165 }, oto: { a: 0.85, h: 0.6, l: 2.05, m: 1350 }, buyt: { a: 1.2, h: 1.1, l: 4.6, m: 11000 } };
export const CAP = 400, TAM = 24; // số món lệch chỗ nhớ được · bán kính có thân thể (m)
const TILE = 8, RES = 0.125, TN = TILE / RES + 1; // ô đệm nền 8 m, lưới 12,5 cm: đủ mịn cho dốc bó vỉa rộng 25 cm
const cao = (L) => (L.shape === BOX ? L.b : L.shape === BALL ? L.a : L.h); // nửa chiều cao lúc đứng thẳng
const r3 = (v, p = 100) => Math.round(v * p) / p;

export class NavEnv {
  constructor(nav) {
    this.nav = nav; this.tiles = new Map(); this.last = null; this.lk = NaN; this.A = []; this.I = new Int32Array(256);
    const lay = (t, tx, tz, q, i, j) => { let h = t[q]; if (h !== h) h = t[q] = nav.groundY(tx * TILE + i * RES, tz * TILE + j * RES, 0); return h; };
    this.ground = (x, z, y) => {
      if (y > 0.9 && nav.hasElev && nav.elevatedAt(x, z, y) && nav.eY > 0.45) return nav.groundY(x, z, y); // trên cầu: hỏi thẳng
      const tx = Math.floor(x / TILE), tz = Math.floor(z / TILE), k = tx * 65537 + tz; let t = this.last; if (k !== this.lk) { t = this.tiles.get(k); if (!t) { if (this.tiles.size > 120) this.tiles.clear(); this.tiles.set(k, (t = new Float32Array(TN * TN).fill(NaN))); } this.last = t; this.lk = k; }
      const u = (x - tx * TILE) / RES, v = (z - tz * TILE) / RES, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, o = j * TN + i, h0 = lay(t, tx, tz, o, i, j), h1 = lay(t, tx, tz, o + 1, i + 1, j), h2 = lay(t, tx, tz, o + TN, i, j + 1), h3 = lay(t, tx, tz, o + TN + 1, i + 1, j + 1);
      return h0 === h1 && h0 === h2 && h0 === h3 ? h0 : (h0 * (1 - a) + h1 * a) * (1 - b) + (h2 * (1 - a) + h3 * a) * b;
    };
    // nav.eachSeg gọi lại một đoạn nhiều lần khi nó nằm trên nhiều ô lưới 16 m: phải lọc trùng, nếu không một bức tường đẩy hai lần. Bờ nước coi như gờ thấp 45 cm: bóng đá mạnh vẫn bay qua được
    this.walls = (x, z, r, fn) => { let n = 0; const A = this.A, I = this.I; nav.eachSeg(x, z, r, (s, i) => { const x0 = s[i], z0 = s[i + 1], x1 = s[i + 2], z1 = s[i + 3]; if ((x0 < x - r && x1 < x - r) || (x0 > x + r && x1 > x + r) || (z0 < z - r && z1 < z - r) || (z0 > z + r && z1 > z + r)) return; for (let k = 0; k < n; k++) if (I[k] === i && A[k] === s) return; if (n < 256) { A[n] = s; I[n++] = i; } fn(x0, z0, x1, z1, s[i + 4] < 0 ? 0.45 : s[i + 4]); }); };
  }
}

export class DoVat {
  constructor(nav, { max = 60, tam = TAM } = {}) {
    this.env = new NavEnv(nav); this.w = new Vat(this.env, { max: max + 64 }); this.max = max; this.tam = tam; this.ds = new Map(); this.byBody = []; this.byAct = []; this.act = new Map(); this.acc = 0; this.n = 0;
    this.lech = new Map(); // món nằm khác chỗ gốc: id → [x, y, z, qx, qy, qz, qw, ngày] hoặc ['>', id món nó lồng vào, ngày]
    this.moi = new Set(); // món vừa đổi chỗ, lớp vẽ đọc rồi xoá
    this.su = []; this.nga = []; // va chạm của khung này { o, p, key, v, j } · món vừa đổ hay văng khỏi chỗ
    this.troi = new Set(); this.ngay = 0; this._L = []; this._v = [0, 0, 0];
  }
  // ----- danh sách món -----
  them(id, kind, x, z, { yaw = 0, y, quan = null, n = 1, ...r } = {}) {
    const L = DO[kind], h = y ?? this.env.ground(x, z, 0), o = { id, kind, L, x, y: h, z, yaw, q: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], b: -1, tay: null, gop: [], trong: null, an: false, do: false, dong: false, nuoc: null, vx: 0, vz: 0, mass: L.m, owner: null, quan, ai: null, aiT: -99, from: null, con: null, tua: null, giu: false, t0: -1, mau: null, v: 0, cho: null, ghe: null, ban: null, dem: null, khe: -1, luoi: 0, home: null, nha: null, goc: null, moc: null, bi: false, boi: null, ev: null, nguoi: null, ngoi: false, _d: 0, lang: 0, toe: -9, hong: 0, gan: false, cua: null }; if (r) for (const k in r) o[k] = r[k];
    o.nha = { x, y: h, z, yaw }; o.goc = o.nha; o.moc = { x, z }; this.ds.set(id, o); this.moi.add(o); for (let i = 1; i < n; i++) { const c = this.them(`${id}+${i}`, kind, x, z, { yaw, y: h, quan, ...r }); c.nha.vao = o; this.long(o, c); } return o; // moc: chỗ được đặt xuống lần cuối; văng khỏi đó nửa mét là đổ
  }
  get upsetN() { let n = 0; for (const o of this.ds.values()) if (o.do) n++; return n; }
  bot(o) { this.ra(o); if (o.trong) this.roiChong(o); for (const c of o.gop.slice()) this.roiChong(c); this.ds.delete(o.id); this.moi.delete(o); }
  // lồng món c vào chồng đáy o: cả chồng là một vật, cao thêm L.long mỗi chiếc
  long(o, c) { if (o.trong) o = o.trong; if (o === c) return; const g = c.gop; c.gop = []; this.ra(c); if (c.trong) this.roiChong(c); c.trong = o; o.gop.push(c); for (const k of g) { k.trong = o; o.gop.push(k); } this.lam(o); this.xep(o); c.do = false; }
  roiChong(c) { const o = c.trong; if (!o) return; o.gop.splice(o.gop.indexOf(c), 1); c.trong = null; this.lam(o); this.xep(o); }
  lam(o) { if (o.b < 0) return; const s = this.w.awake[o.b]; this.doc(o); this.tat(o); this.vao(o); if (s) this.w.wake(o.b); } // đổi hình (chồng cao lên, thấp đi): vào lại bộ giải
  xep(o) { this.moi.add(o); for (let i = 0; i < o.gop.length; i++) { const c = o.gop[i], k = (i + 1) * o.L.long, R = this.truc(o, this._v); c.x = o.x + R[0] * k; c.y = o.y + R[1] * k; c.z = o.z + R[2] * k; c.q = o.q.slice(); c.yaw = o.yaw; this.moi.add(c); } } // chiếc nằm trong chồng thì đi theo chồng
  truc(o, v) { const [x, y, z, w] = o.q; v[0] = 2 * (x * y - z * w); v[1] = 1 - 2 * (x * x + z * z); v[2] = 2 * (y * z + x * w); return v; } // trục đứng của món
  hinh(o) { const L = o.L, k = o.gop.length; if (!k) return L; const up = k * (L.long || 0); return { ...L, m: L.m * (k + 1), h: L.h + up / 2 }; }
  // ----- có thân thể, trả thân thể -----
  vao(o, thuc = false) {
    if (o.b >= 0 || o.tay || o.trong || o.an || o.nuoc) return; const L = this.hinh(o), w = this.w, b = w.add({ ...L, x: 0, y: 0, z: 0, q: o.q, asleep: !thuc, lop: this.dung(o) && o.L.shape !== BALL ? 1 : 0 }); if (b < 0) return; o.b = b; this.byBody[b] = o; this.dichThan(o); this.n++; if (o.con) for (const c of o.con) if (!this.trenBan(c)) c.tua = null; }
  dichThan(o) { const w = this.w, k = o.b * 3, L = this.hinh(o), H = cao(L) + (L.com || 0), v = this.truc(o, this._v); w.P[k] = o.x + v[0] * H; w.P[k + 1] = o.y + v[1] * H; w.P[k + 2] = o.z + v[2] * H; }
  tat(o) { const w = this.w, i = o.b; if (i < 0) return; w.on[i] = w.awake[i] = 0; w.free.push(i); this.byBody[i] = null; o.b = -1; o.vx = o.vz = 0; this.n--; } // lặng lẽ, không đánh thức ai
  ra(o) { if (o.b < 0) return; this.doc(o); this.w.wakeNear(o.b); this.tat(o); }
  doc(o) { // chép thân thể về món
    const w = this.w, i = o.b, k = i * 3, L = this.hinh(o), H = cao(L) + (L.com || 0); for (let j = 0; j < 4; j++) o.q[j] = w.Q[i * 4 + j]; const R = w.R, r = i * 9;
    o.x = w.P[k] - R[r + 1] * H; o.y = w.P[k + 1] - R[r + 4] * H; o.z = w.P[k + 2] - R[r + 7] * H; o.vx = w.V[k]; o.vz = w.V[k + 2]; o.yaw = Math.atan2(R[r + 2], R[r + 8]); if (o.gop.length) this.xep(o); this.moi.add(o);
  }
  dungCho(o) { const g = o.goc; return !o.do && Math.abs(o.x - g.x) + Math.abs(o.z - g.z) < 0.12 && Math.abs(o.y - g.y) < 0.1 && this.truc(o, this._v)[1] > 0.95; } // đang ngay ngắn đúng chỗ
  dung(o) { return o.L.shape === BALL || this.truc(o, this._v)[1] > 0.95; } // đang đứng thẳng
  trenBan(c) { const t = c.tua; return !!t && !c.do && Math.hypot(c.x - t.x, c.z - t.z) < 0.45 && Math.abs(c.y - t.y - 0.43) < 0.08; }
  // gọi vài lần mỗi giây: ai ở gần thì có thân thể, gần trước, đủ số thì thôi
  quanh(x, z) {
    const L = this._L; L.length = 0; const T2 = this.tam * this.tam;
    for (const o of this.ds.values()) { if (o.tay || o.trong || o.an || o.nuoc) continue; const d = (o.x - x) ** 2 + (o.z - z) ** 2; o._d = d; if (d < T2 && (!o.tua || o.b >= 0)) L.push(o); else if (o.b >= 0 && d > (this.tam + 4) ** 2 && !this.w.awake[o.b]) this.tat(o); }
    L.sort((a, b) => a._d - b._d); for (let i = L.length - 1; i >= this.max; i--) if (L[i].b >= 0 && !this.w.awake[L[i].b]) this.tat(L[i]);
    for (let i = 0; i < Math.min(this.max, L.length); i++) this.vao(L[i]);
  }
  // ----- người, xe -----
  // t: một dòng của THAN. Gọi mỗi khung với vị trí và vận tốc đang đi. Trả về { jx, jz }: xung lực đồ vật dội lại (N·s), bên gọi trừ vào vận tốc: dv = j / m
  than(key, t, x, y, z, yaw, vx, vz, lop = 0) {
    const w = this.w; let a = this.act.get(key), near = false; const R = (t.r || Math.hypot(t.a, t.l)) + 0.6 + Math.hypot(vx, vz) * 0.05;
    for (let j = 0; j < w.n; j++) if (w.on[j] && !w.kin[j] && !(lop & w.lop[j])) { const dx = w.P[j * 3] - x, dz = w.P[j * 3 + 2] - z, r = R + w.br[j]; if (dx * dx + dz * dz < r * r) { near = true; break; } }
    if (!near) { if (a) this.thoi(key); return null; }
    if (!a) { a = { b: w.add({ ...(t.r ? { shape: CUP, a: t.r, b: t.r, h: t.h } : { shape: BOX, a: t.a, b: t.h, h: t.l }), m: t.m, x, y, z, mu: 0.3, e: 0.05, kin: 1, lop }), H: t.h, m: t.m, jx: 0, jz: 0, vx: 0, vz: 0 }; if (a.b < 0) return null; this.act.set(key, a); this.byAct[a.b] = key; }
    const i = a.b, k = i * 3; w.P[k] = x; w.P[k + 1] = y + a.H + 0.02; w.P[k + 2] = z; w.Q[i * 4 + 1] = Math.sin(yaw / 2); w.Q[i * 4 + 3] = Math.cos(yaw / 2); w.rot(i); a.vx = vx; a.vz = vz; a.con = true; return a;
  }
  thoi(key) { const a = this.act.get(key); if (!a) return; const w = this.w; w.on[a.b] = w.awake[a.b] = 0; w.free.push(a.b); this.byAct[a.b] = null; this.act.delete(key); }
  // ----- một khung: bước cố định 1/60, phần dư để lại; tối đa 3 bước một khung. t: đồng hồ chơi (giây), để nhớ ai chạm cuối cùng lúc nào -----
  update(dt, t = 0) {
    this.acc = Math.min(this.acc + dt, 0.05); const w = this.w; this.su.length = 0; this.nga.length = 0; for (const [k, a] of this.act) { if (!a.con) this.thoi(k); a.con = false; a.jx = a.jz = 0; } let s = 0; // ai không báo vị trí khung này thì thôi có thân
    while (this.acc > 1 / 60 - 1e-4) {
      this.acc -= 1 / 60; s++; for (const a of this.act.values()) { const k = a.b * 3; w.V[k] = a.vx; w.V[k + 1] = 0; w.V[k + 2] = a.vz; } w.step(1 / 60); if (!w.stat.awake) break;
      for (const a of this.act.values()) { const k = a.b * 3; a.jx += (w.V[k] - a.vx) * a.m; a.jz += (w.V[k + 2] - a.vz) * a.m; }
      for (const [i, j, v, J] of w.hits) { const o = this.byBody[i] || (j >= 0 ? this.byBody[j] : null); if (!o) continue; const p = o === this.byBody[i] && j >= 0 ? this.byBody[j] || null : null, key = this.byAct[i] || (j >= 0 ? this.byAct[j] : null) || null; if (key) this.cham(o, key, t); else if (p) { if (t - o.aiT < 3 && t - p.aiT > 1) this.cham(p, o.ai, t, o.from); else if (t - p.aiT < 3 && t - o.aiT > 1) this.cham(o, p.ai, t, p.from); } if (this.su.length < 32) this.su.push({ o, p, key, v, j: J }); }
      for (let i = 0; i < w.n; i++) { const o = this.byBody[i]; if (!o || !w.on[i] || !w.awake[i]) continue; if (o.con) for (const c of o.con) if (c.tua) { c.tua = null; this.vao(c, true); if (c.b >= 0) { w.lop[c.b] = 0; this.cham(c, o.ai, t, o.from); } } } // bàn nhúc nhích: bát đũa trên bàn thành vật thật
    }
    for (let i = 0; i < w.n; i++) { const o = this.byBody[i]; if (!o || !w.on[i]) continue;
      if (w.awake[i]) { o.dong = true; this.doc(o); if (o.vx * o.vx + o.vz * o.vz > 0.1) w.lop[i] = 0; if (o.gop.length && t - (o.toe || -9) > 0.4 && w.R[i * 9 + 4] < 0.72) this.toe(o, t); }
      else if (o.dong) { o.dong = false; this.doc(o); o.lang = t; this.nho(o); w.lop[i] = o.L.shape !== BALL && this.dung(o) ? 1 : 0; }
      else continue;
      if (!o.do && o.L.shape !== BALL && (w.R[i * 9 + 4] < 0.7 || (o.x - o.moc.x) ** 2 + (o.z - o.moc.z) ** 2 > 0.25)) { o.do = true; w.lop[i] = 0; this.nga.push(o); } }
    return s;
  }
  // xuống hồ: cái nổi thì bập bềnh trôi theo gió, cái chìm thì mất hút; chỗ của nó sáng mai quán lại bày (props.js gọi ve)
  nuoc(dt, t, gx = 0, gz = 0) {
    const N = this.env.nav; if (!N.isWater) return; if ((this._nt = (this._nt || 0) + dt) > 0.12) { this._nt = 0; const w = this.w; for (let i = 0; i < w.n; i++) { const o = this.byBody[i]; if (!o || !w.on[i] || !w.awake[i] || o.y > 0.75 || !N.isWater(o.x, o.z) || (N.deckAt && N.deckAt(o.x, o.z, 0.4))) continue; this.doc(o); this.tat(o); for (const c of o.gop.slice()) { this.roiChong(c); c.an = !c.L.noi; } o.do = true; o.nuoc = { t: 0, y0: o.y }; this.troi.add(o); this.su.push({ o, p: null, key: null, v: 2, j: 1, nuoc: true }); } }
    for (const o of this.troi) { const n = o.nuoc; if (!n) { this.troi.delete(o); continue; } n.t += dt; const k = Math.min(1, n.t * 2.2); if (!o.L.noi) { o.y = n.y0 + (-1.4 - n.y0) * k; if (k >= 1) { o.an = true; this.troi.delete(o); } this.moi.add(o); continue; }
      const X = o.x + gx * dt * 0.05, Z = o.z + gz * dt * 0.05; if (N.isWater(X, Z)) { o.x = X; o.z = Z; } const a = Math.sin(t * 1.7 + o.x) * 0.1, b = Math.cos(t * 1.3 + o.z) * 0.1; o.y = n.y0 + (-0.55 - (o.L.shape === BALL ? 0.05 : cao(o.L) * 0.6) - n.y0) * k + Math.sin(t * 2.1 + o.x * 3) * 0.015; const c = Math.sqrt(Math.max(0, 1 - a * a - b * b - 0.04)); o.q[0] = a; o.q[1] = 0.2; o.q[2] = b; o.q[3] = c; this.moi.add(o); }
  }
  cham(o, key, t, from = null) { if (!key) return; o.ai = key; o.aiT = t; o.from = from; }
  // chồng ghế đổ nghiêng thì mấy chiếc trên cùng tuột ra
  toe(o, t) { o.toe = t; const v = this.truc(o, [0, 0, 0]), k = Math.min(3, o.gop.length), w = this.w, V = [w.V[o.b * 3] * 0.88, w.V[o.b * 3 + 1] * 0.88, w.V[o.b * 3 + 2] * 0.88], H = o.L.h * 2, y0 = o.gop.length * o.L.long; for (let i = 0; i < k; i++) { const c = o.gop[o.gop.length - 1]; o.gop.pop(); c.trong = null; const d = y0 + 0.02 + (k - 1 - i) * (H + 0.01) - (o.L.long * (k - 1)); c.x = o.x + v[0] * d; c.y = Math.max(this.env.ground(o.x + v[0] * d, o.z + v[2] * d, o.y) + 0.14, o.y + v[1] * d); c.z = o.z + v[2] * d; c.q = o.q.slice(); c.do = true; c.dong = true; this.cham(c, o.ai, t, o.from); this.vao(c, true); if (c.b >= 0) { const q = c.b * 3, s = i & 1 ? 0.7 : -0.7; w.V[q] = V[0] + v[2] * s + v[0] * 0.5; w.V[q + 1] = V[1]; w.V[q + 2] = V[2] - v[0] * s + v[2] * 0.5; } this.nga.push(c); } this.lam(o); if (o.b >= 0) this.w.wake(o.b); }
  // ----- truy vấn -----
  // chỗ (x, y, z) có trống cho món o không: không cắm vào tường, không đè món khác
  trong(o, x, y, z, yaw = 0) {
    const w = this.w, i = w.add({ ...this.hinh(o), x, y: y + 0.006, z, q: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)] }); if (i < 0) return false; const A = i * 3; w.c.n = 0; w.wall(i, 0); let ok = !w.c.n; for (let j = 0; j < w.n && ok; j++) if (j !== i && w.on[j] && !w.kin[j] && j !== o.b) { const B = j * 3, r = w.br[i] + w.br[j]; if ((w.P[A] - w.P[B]) ** 2 + (w.P[A + 1] - w.P[B + 1]) ** 2 + (w.P[A + 2] - w.P[B + 2]) ** 2 > r * r) continue; w.c.n = 0; w.pair(Math.min(i, j), Math.max(i, j), -0.002); if (w.c.n) ok = false; }
    w.c.n = 0; w.on[i] = w.awake[i] = 0; w.free.push(i); return ok; }
  // mặt đỡ cao nhất tại (x, z): mặt đất, hoặc mặt trên của món đang đứng thẳng ở đó
  dinh(x, z, bo, y0 = 0) { let y = this.env.ground(x, z, y0), tren = null; const w = this.w; for (let i = 0; i < w.n; i++) { const o = this.byBody[i]; if (!o || o === bo || !w.on[i] || o.L.shape === BALL || !w.inside(i, x, w.P[i * 3 + 1], z, 0) || w.R[i * 9 + 4] < 0.97) continue; const t = w.P[i * 3 + 1] + w.sup(i, 0, 1, 0); if (t > y && t < y0 + 1.1) { y = t; tren = o; } } return { y, tren }; }
  gan(x, z, r, fn) { let best = null, bd = r * r; for (let i = 0; i < this.w.n; i++) { const o = this.byBody[i]; if (!o || !this.w.on[i]) continue; const d = (o.x - x) ** 2 + (o.z - z) ** 2; if (d < bd && fn(o, d)) { bd = d; best = o; } } return best; }
  // ----- tay -----
  nhac(o, ai) { if (o.tay || o.L.m > 20) return null; if (o.gop.length) o = o.gop[o.gop.length - 1]; if (o.trong) { const d = o.trong; this.roiChong(o); if (d.b >= 0) this.w.wake(d.b); } this.ra(o); if (o.con) for (const c of o.con) if (c.tua) { c.tua = null; c.y = this.env.ground(c.x, c.z, o.y) + 0.43; c.dong = true; this.vao(c, true); } o.tay = ai; o.giu = false; o.nuoc = null; this.moi.add(o); return o; }
  // đặt xuống: 'long' lồng vào chồng cùng loại, 'chong' đặt lên món khác, 'nen' xuống đất, false: chỗ ấy vướng
  thu(o, x, z, yaw = 0, y0 = o.y) { const { y, tren } = this.dinh(x, z, o, y0); if (tren && tren.kind === o.kind && o.L.long && tren.gop.length + o.gop.length < 11) return { cach: 'long', y, tren }; return this.trong(o, x, y, z, yaw) ? { cach: tren ? 'chong' : 'nen', y, tren } : { cach: false, y, tren }; }
  dat(o, x, z, yaw = 0, y0 = o.y) { const r = this.thu(o, x, z, yaw, y0); if (!r.cach) return false; o.tay = null; o.do = false; if (r.cach === 'long') { this.long(r.tren, o); this.nho(o); return 'long'; } this.taiCho(o, x, r.y + 0.002, z, yaw); this.vao(o, true); o.dong = true; this.nho(o); return r.cach; }
  taiCho(o, x, y, z, yaw) { this.tat(o); o.x = x; o.y = y; o.z = z; o.yaw = yaw; o.q[0] = o.q[2] = 0; o.q[1] = Math.sin(yaw / 2); o.q[3] = Math.cos(yaw / 2); o.nuoc = null; o.moc.x = x; o.moc.z = z; this.moi.add(o); if (o.gop.length) this.xep(o); }
  // về đúng chỗ của nó lúc này; goc.vao: lồng vào món ấy, goc.an: cất vào trong nhà
  ve(o) { const g = o.goc; for (const c of o.gop.slice()) if (c.goc.vao !== o) { this.roiChong(c); c.y = o.y; } o.tay = null; o.do = false; o.dong = false; o.giu = false; o.nuoc = null; o.t0 = -1; o.ai = null; if (o.trong) this.roiChong(o); o.an = !!g.an; this.lech.delete(o.id); if (g.an) { this.tat(o); this.moi.add(o); return; } if (g.vao) { this.taiCho(o, g.x, g.y, g.z, g.yaw); this.long(g.vao, o); return; } const co = o.b >= 0; this.taiCho(o, g.x, g.y, g.z, g.yaw); if (o.ban) o.tua = o.ban; else if (co || o.gan) this.vao(o); }
  nem(o, x, y, z, vx, vy, vz) { this.taiCho(o, x, y, z, o.yaw); o.tay = null; o.dong = true; this.vao(o, true); if (o.b < 0) return; const k = o.b * 3, V = this.w.V; V[k] = vx; V[k + 1] = vy; V[k + 2] = vz; }
  da(o, dx, dz, j, len = 0.35) { if (o.b < 0) return; const w = this.w, k = o.b * 3, l = 1 / Math.sqrt(1 + len * len); w.lop[o.b] = 0; w.impulse(o.b, dx * j * l, len * j * l, dz * j * l, w.P[k] - dx * 0.05, w.P[k + 1] - (o.L.shape === BALL ? o.L.a * 0.3 : -cao(o.L) * 0.5), w.P[k + 2] - dz * 0.05); }
  day(x, z, r, vx, vz, key, from, t) { let n = 0; for (let i = 0; i < this.w.n; i++) { const o = this.byBody[i]; if (!o || !this.w.on[i]) continue; const d = Math.hypot(o.x - x, o.z - z); if (d > r) continue; const f = (1 - d / r) * this.hinh(o).m; this.cham(o, key, t, from); this.w.lop[i] = 0; this.w.impulse(i, vx * f, Math.hypot(vx, vz) * 0.15 * f, vz * f); n++; } return n; }
  // ----- nhớ: chỉ những món lệch chỗ gốc -----
  nho(o) { this.lech.delete(o.id); if (o.trong) { if (o.goc.vao !== o.trong) this.lech.set(o.id, ['>', o.trong.id, this.ngay]); } else if (!this.dungCho(o)) this.lech.set(o.id, [r3(o.x), r3(o.y), r3(o.z), ...o.q.map((v) => r3(v, 1000)), this.ngay]); if (this.lech.size > CAP) this.lech.delete(this.lech.keys().next().value); }
  // dựng lại một món theo bản nhớ (gọi khi ô phố của nó vừa tải). Bản nhớ của hôm khác thì thôi: đêm qua quán đã dọn
  gio(o) { const s = this.lech.get(o.id); if (!s) return false; if (s[s.length - 1] !== this.ngay) { this.lech.delete(o.id); return false; } if (s[0] === '>') { const p = this.ds.get(s[1]); if (!p) return false; if (o.trong) this.roiChong(o); this.long(p, o); return true; } if (o.trong) this.roiChong(o); this.tat(o); [o.x, o.y, o.z] = s; const l = Math.hypot(s[3], s[4], s[5], s[6]) || 1; for (let j = 0; j < 4; j++) o.q[j] = s[3 + j] / l; o.yaw = Math.atan2(2 * (o.q[0] * o.q[2] + o.q[1] * o.q[3]), 1 - 2 * (o.q[0] ** 2 + o.q[1] ** 2)); o.tua = null; o.do = !this.dungCho(o) && this.truc(o, this._v)[1] < 0.7; o.moc.x = o.x; o.moc.z = o.z; if (o.gop.length) this.xep(o); this.moi.add(o); return true; }
  luu() { return [...this.lech]; }
  nap(a) { this.lech = new Map((Array.isArray(a) ? a : []).filter((q) => Array.isArray(q) && typeof q[0] === 'string' && Array.isArray(q[1])).slice(-CAP)); }
}
// chạy nháp bộ giải lúc màn hình đang tải: trình duyệt dịch mã nóng trước, cú va đầu tiên trong game không giật
export function lamNong(n = 40) { const D = new DoVat({ groundY: (x) => (x > 0 ? 0.16 : 0), eachSeg: (x, z, r, fn) => fn(TUONG, 0) }, { max: 40 }), k = Object.keys(DO); for (let i = 0; i < 36; i++) D.them(`${i}`, k[i % k.length], (i % 6) * 0.5 - 1, Math.floor(i / 6) * 0.5, { y: 0.16 + (i % 3) * 0.3 }).dong = true; for (const o of D.ds.values()) D.vao(o, true); for (let i = 0; i < n; i++) { D.than('xe', THAN.xe, 0.2, 0, i * 0.06 - 1, 0, 0, 3.6); D.update(1 / 60, i / 60); } return D; }
const TUONG = new Float32Array([4, -20, 4, 20, 8]);
export { BOX, CUP, BALL };
