// Bộ giải vật rắn nhỏ cho đồ vật vỉa hè: hộp, nón cụt (trụ, nón, ghế, xô, cọc tiêu) và cầu; nền là hàm độ cao, tường là đoạn thẳng có chiều cao của nav.js.
// Lối giải: xung lực tuần tự chia bước con, tiếp xúc mềm (TGS soft, cùng họ với Box2D v3), giữ xung lực bước trước. Không phụ thuộc three.js, chạy trong Node.
// Trong bộ giải chỉ dùng + - * / và căn bậc hai: chuẩn IEEE 754 định nghĩa kết quả tới từng bit, nên máy nào, trình duyệt nào cũng ra y hệt.
export const BOX = 0, CUP = 1, BALL = 2;      // CUP = nón cụt: a = bán kính đáy, b = bán kính miệng, h = nửa chiều cao
const G = 9.81, MAXC = 3072, HN = 8192, SQ = Math.SQRT1_2, sqrt = Math.sqrt, abs = Math.abs;
const RIM = [1, 0, SQ, SQ, 0, 1, -SQ, SQ, -1, 0, -SQ, -SQ, 0, -1, SQ, -SQ];

export class Vat {
  // env = { ground(x, z, y) → độ cao nền, walls(x, z, r, fn(ax, az, bx, bz, top)) }
  constructor(env, { max = 192, sub = 4, sleep = true, rate = 60, vmax = 8 } = {}) {
    this.rate = rate; this.vmax = vmax; // tốc độ văng lớn nhất (m/s): xe húc mạnh tới mấy thì ghế cũng không bay như đạn
    this.env = env; this.max = max; this.sub = sub; this.canSleep = sleep; this.n = 0; this.free = [];
    const F = (k) => new Float64Array((max + 1) * k); // ô cuối (chỉ số max) là vật giả đứng im đại diện cho nền và tường
    this.P = F(3); this.V = F(3); this.W = F(3); this.Q = F(4); this.R = F(9); this.D = F(3); this.O = F(3); this.G = F(3); // D, O: quãng dời, góc quay cộng dồn trong bước
    this.im = F(1); this.ii = F(3); this.I = F(6); this.a = F(1); this.b = F(1); this.h = F(1); this.gy = F(1); this.br = F(1); this.mu = F(1); this.e = F(1); this.roll = F(1); this.still = F(1);
    this.T = new Uint8Array(max); this.on = new Uint8Array(max); this.awake = new Uint8Array(max); this.kin = new Uint8Array(max); this.isl = new Int32Array(max); this.uf = new Int32Array(max); this.hold = new Uint8Array(max); this.lop = new Uint8Array(max); // lop: hai vật có chung một bit thì đi xuyên qua nhau (người đi đường không đụng ghế đang ngay ngắn đúng chỗ)
    const C = (k = 1) => new Float64Array(MAXC * k);
    // mỗi tiếp xúc ba hàng (pháp tuyến, hai tiếp tuyến), mỗi hàng 15 số: hướng, tay đòn A, I·tay đòn A, tay đòn B, I·tay đòn B
    this.c = { n: 0, a: new Int16Array(MAXC), b: new Int16Array(MAXC), J: C(45), s: C(), mn: C(), mt: C(), mu_: C(), jn: C(), jt: C(), ju: C(), top: C(), v0: C(), mu: C(), e: C(), key: C() };
    this.old = { n: 0, key: C(), jn: C(), jt: C(), ju: C() }; this.hash = new Int32Array(HN);
    this.stat = { awake: 0, contacts: 0, pairs: 0 }; this.hits = []; this.islN = 1; this._pt = new Float64Array(64 * 5); this._bn = new Float64Array(64); this._us = new Uint8Array(64); this._nw = new Uint8Array(max + 1); this._fa = new Float64Array(24); this._fb = new Float64Array(24); this._mi = new Float64Array(max); this._q = [0, 0, 0]; this._r = [0, 0, 0];
  }

  // ----- thêm, bớt vật -----
  // o = { shape, a, b, h, m, x, y, z, q?, com?, mu?, e?, roll? }; y là cao độ đáy vật khi đứng thẳng; com: trọng tâm lệch so với tâm hình (m, âm là thấp)
  add(o) {
    const i = this.free.length ? this.free.pop() : this.n++; if (i >= this.max) { this.n--; return -1; }
    const { shape: T, a, b = a, h = a, m } = o, c = o.com || 0; this.T[i] = T; this.a[i] = a; this.b[i] = b; this.h[i] = h; this.gy[i] = -c; this.on[i] = 1; this.kin[i] = o.kin ? 1 : 0; this.hold[i] = 0; this.lop[i] = o.lop || 0;
    this.im[i] = m > 0 ? 1 / m : 0; let ix, iy, iz; const H = T === BOX ? b : h;
    if (T === BOX) { ix = (m * (b * b + h * h)) / 3; iy = (m * (a * a + h * h)) / 3; iz = (m * (a * a + b * b)) / 3; } else if (T === BALL) ix = iy = iz = m * a * a * (o.shell ? 0.667 : 0.4); else { const r2 = (a * a + b * b) / 2; iy = 0.6 * m * r2; ix = iz = iy / 2 + (m * h * h) / 3; } // đồ nhựa rỗng: khối lượng dồn ra vỏ
    this.ii[i * 3] = o.kin ? 0 : 1 / ix; this.ii[i * 3 + 1] = o.kin ? 0 : 1 / iy; this.ii[i * 3 + 2] = o.kin ? 0 : 1 / iz;
    this.br[i] = (T === BOX ? sqrt(a * a + b * b + h * h) : T === BALL ? a : sqrt(Math.max(a, b) ** 2 + h * h)) + abs(c); this.mu[i] = o.mu ?? 0.45; this.e[i] = o.e ?? 0.1; this.roll[i] = o.roll ?? 0.4;
    this.P[i * 3] = o.x; this.P[i * 3 + 1] = o.y + (T === BALL ? a : H) + c; this.P[i * 3 + 2] = o.z; const q = o.q || [0, 0, 0, 1]; for (let k = 0; k < 4; k++) this.Q[i * 4 + k] = q[k];
    this.V.fill(0, i * 3, i * 3 + 3); this.W.fill(0, i * 3, i * 3 + 3); this.still[i] = 0; this.awake[i] = o.asleep ? 0 : 1; this.isl[i] = 0; this.rot(i); return i;
  }
  remove(i) { this.wakeNear(i); this.on[i] = 0; this.awake[i] = 0; this.free.push(i); }
  wake(i) { if (!this.on[i] || this.kin[i]) return; const g = this.isl[i]; this.awake[i] = 1; this.still[i] = 0; if (g) for (let j = 0; j < this.n; j++) if (this.isl[j] === g) { this.awake[j] = 1; this.still[j] = 0; this.isl[j] = 0; } }
  wakeNear(i) { const P = this.P; for (let j = 0; j < this.n; j++) if (this.on[j] && j !== i) { const r = this.br[i] + this.br[j] + 0.06, dx = P[i * 3] - P[j * 3], dy = P[i * 3 + 1] - P[j * 3 + 1], dz = P[i * 3 + 2] - P[j * 3 + 2]; if (dx * dx + dy * dy + dz * dz < r * r) this.wake(j); } this.wake(i); }
  impulse(i, jx, jy, jz, px, py, pz) { // xung lực (N·s) đặt tại điểm (px,py,pz); không cho điểm đặt thì đặt vào trọng tâm
    this.wake(i); const k = i * 3, V = this.V, im = this.im[i]; V[k] += jx * im; V[k + 1] += jy * im; V[k + 2] += jz * im;
    if (px !== undefined) this.spin(i, px - this.P[k], py - this.P[k + 1], pz - this.P[k + 2], jx, jy, jz);
  }
  spin(i, rx, ry, rz, jx, jy, jz) { const I = this.I, o = i * 6, k = i * 3, tx = ry * jz - rz * jy, ty = rz * jx - rx * jz, tz = rx * jy - ry * jx, W = this.W; W[k] += I[o] * tx + I[o + 1] * ty + I[o + 2] * tz; W[k + 1] += I[o + 1] * tx + I[o + 3] * ty + I[o + 4] * tz; W[k + 2] += I[o + 2] * tx + I[o + 4] * ty + I[o + 5] * tz; }
  rot(i) {
    const Q = this.Q, R = this.R, x = Q[i * 4], y = Q[i * 4 + 1], z = Q[i * 4 + 2], w = Q[i * 4 + 3], o = i * 9;
    R[o] = 1 - 2 * (y * y + z * z); R[o + 1] = 2 * (x * y - z * w); R[o + 2] = 2 * (x * z + y * w); R[o + 3] = 2 * (x * y + z * w); R[o + 4] = 1 - 2 * (x * x + z * z); R[o + 5] = 2 * (y * z - x * w); R[o + 6] = 2 * (x * z - y * w); R[o + 7] = 2 * (y * z + x * w); R[o + 8] = 1 - 2 * (x * x + y * y);
    const a = this.ii[i * 3], b = this.ii[i * 3 + 1], c = this.ii[i * 3 + 2], I = this.I, k = i * 6, A = o, B = o + 3, C = o + 6;
    I[k] = R[A] * R[A] * a + R[A + 1] * R[A + 1] * b + R[A + 2] * R[A + 2] * c; I[k + 1] = R[A] * R[B] * a + R[A + 1] * R[B + 1] * b + R[A + 2] * R[B + 2] * c; I[k + 2] = R[A] * R[C] * a + R[A + 1] * R[C + 1] * b + R[A + 2] * R[C + 2] * c;
    I[k + 3] = R[B] * R[B] * a + R[B + 1] * R[B + 1] * b + R[B + 2] * R[B + 2] * c; I[k + 4] = R[B] * R[C] * a + R[B + 1] * R[C + 1] * b + R[B + 2] * R[C + 2] * c; I[k + 5] = R[C] * R[C] * a + R[C + 1] * R[C + 1] * b + R[C + 2] * R[C + 2] * c;
  }

  // ----- hình học -----
  sup(i, x, y, z) { // độ vươn xa nhất của vật theo hướng (x,y,z), tính từ trọng tâm
    const T = this.T[i]; if (T === BALL) return this.a[i]; const R = this.R, o = i * 9, lx = R[o] * x + R[o + 3] * y + R[o + 6] * z, ly = R[o + 1] * x + R[o + 4] * y + R[o + 7] * z, lz = R[o + 2] * x + R[o + 5] * y + R[o + 8] * z;
    if (T === BOX) return abs(lx) * this.a[i] + abs(ly) * this.b[i] + abs(lz) * this.h[i] + this.gy[i] * ly;
    const r = sqrt(lx * lx + lz * lz), h = this.h[i]; return Math.max(this.a[i] * r - ly * h, this.b[i] * r + ly * h) + this.gy[i] * ly;
  }
  local(i, x, y, z, q) { const R = this.R, o = i * 9, P = this.P, k = i * 3; x -= P[k]; y -= P[k + 1]; z -= P[k + 2]; q[0] = R[o] * x + R[o + 3] * y + R[o + 6] * z; q[1] = R[o + 1] * x + R[o + 4] * y + R[o + 7] * z - this.gy[i]; q[2] = R[o + 2] * x + R[o + 5] * y + R[o + 8] * z; return q; }
  world(i, x, y, z, q) { const R = this.R, o = i * 9, P = this.P, k = i * 3; y += this.gy[i]; q[0] = R[o] * x + R[o + 1] * y + R[o + 2] * z + P[k]; q[1] = R[o + 3] * x + R[o + 4] * y + R[o + 5] * z + P[k + 1]; q[2] = R[o + 6] * x + R[o + 7] * y + R[o + 8] * z + P[k + 2]; return q; }
  inside(i, x, y, z, tol) { // điểm có nằm trong vật (nới tol) không
    const q = this.local(i, x, y, z, this._q), T = this.T[i];
    if (T === BOX) return abs(q[0]) <= this.a[i] + tol && abs(q[1]) <= this.b[i] + tol && abs(q[2]) <= this.h[i] + tol;
    const h = this.h[i]; if (abs(q[1]) > h + tol) return false; const t = (q[1] + h) / (2 * h), r = this.a[i] + (this.b[i] - this.a[i]) * t + tol; return q[0] * q[0] + q[2] * q[2] <= r * r;
  }
  near(i, x, y, z, q) { // điểm của vật i gần (x,y,z) nhất (toạ độ thế giới, ghi vào q); trả về true nếu điểm đã nằm trong vật
    this.local(i, x, y, z, q); const T = this.T[i], a = this.a[i], b = this.b[i], h = this.h[i], x0 = q[0], y0 = q[1], z0 = q[2];
    if (T === BOX) { q[0] = x0 < -a ? -a : x0 > a ? a : x0; q[1] = y0 < -b ? -b : y0 > b ? b : y0; q[2] = z0 < -h ? -h : z0 > h ? h : z0; }
    else { const r = sqrt(x0 * x0 + z0 * z0), sl = (b - a) / (2 * h), y1 = y0 + (r > a + sl * (y0 + h) ? (r - a - sl * (y0 + h)) * sl / (1 + sl * sl) : 0); q[1] = y1 < -h ? -h : y1 > h ? h : y1; const R = a + sl * (q[1] + h); if (r > R) { q[0] = (x0 / r) * R; q[2] = (z0 / r) * R; } }
    const ins = q[0] === x0 && q[1] === y0 && q[2] === z0; this.world(i, q[0], q[1], q[2], q); return ins;
  }
  // gọi fn cho các điểm đặc trưng của vật: góc và giữa cạnh hộp, tám điểm trên hai vành nón cụt; ghi vào _pt từ vị trí k (5 số một điểm: x, y, z, mã, _)
  feats(i, k, lite) {
    const p = this._pt, q = this._r, T = this.T[i], a = this.a[i], b = this.b[i], h = this.h[i]; let id = 0;
    const put = (x, y, z) => { this.world(i, x, y, z, q); p[k * 5] = q[0]; p[k * 5 + 1] = q[1]; p[k * 5 + 2] = q[2]; p[k * 5 + 3] = id++; k++; };
    if (T === BOX) { for (let s = 0; s < 8; s++) put(s & 1 ? a : -a, s & 2 ? b : -b, s & 4 ? h : -h); if (!lite) for (let s = 0; s < 4; s++) { const u = s & 1 ? 1 : -1, v = s & 2 ? 1 : -1; put(0, b * u, h * v); put(a * u, 0, h * v); put(a * u, b * v, 0); } }
    else for (let s = 0; s < 8; s++) { const c = RIM[s * 2], d = RIM[s * 2 + 1]; if (a > 0.02) put(a * c, -h, a * d); else id++; if (b > 0.02) put(b * c, h, b * d); else id++; }
    return k;
  }

  find(key) { const o = this.old, H = this.hash; let h = Math.imul(key, 0x9e3779b1) >>> 19, g; while ((g = H[h]) > 0) { if (o.key[g - 1] === key) return g - 1; h = (h + 1) % HN; } return -1; }
  put(a, b, nx, ny, nz, px, py, pz, s, key, mu, e) {
    const c = this.c, i = c.n; if (i >= MAXC) return; c.n++; if (b < 0) b = this.max; const A = a * 3, B = b * 3, P = this.P, k = i * 45; c.a[i] = a; c.b[i] = b;
    let tx, ty, tz; if (abs(ny) > 0.7) { const l = 1 / sqrt(ny * ny + nx * nx); tx = ny * l; ty = -nx * l; tz = 0; } else { const l = 1 / sqrt(nx * nx + nz * nz); tx = -nz * l; ty = 0; tz = nx * l; }
    const ux = ny * tz - nz * ty, uy = nz * tx - nx * tz, uz = nx * ty - ny * tx, rx = px - P[A], ry = py - P[A + 1], rz = pz - P[A + 2], w = b === this.max, qx = w ? 0 : px - P[B], qy = w ? 0 : py - P[B + 1], qz = w ? 0 : pz - P[B + 2];
    c.mn[i] = this.row(k, a, b, nx, ny, nz, rx, ry, rz, qx, qy, qz); c.mt[i] = this.row(k + 15, a, b, tx, ty, tz, rx, ry, rz, qx, qy, qz); c.mu_[i] = this.row(k + 30, a, b, ux, uy, uz, rx, ry, rz, qx, qy, qz);
    c.s[i] = s; c.v0[i] = this.rel(k, A, B); c.mu[i] = mu; c.e[i] = e; c.key[i] = key; c.top[i] = 0; const g = this.find(key), o = this.old; // xung lực bước trước của đúng tiếp xúc này
    if (g >= 0) { c.jn[i] = o.jn[g]; c.jt[i] = o.jt[g]; c.ju[i] = o.ju[g]; } else c.jn[i] = c.jt[i] = c.ju[i] = 0;
  }
  row(o, a, b, nx, ny, nz, rx, ry, rz, qx, qy, qz) {
    const J = this.c.J, I = this.I; let k = a * 6, m = this.im[a] + this.im[b], x = ry * nz - rz * ny, y = rz * nx - rx * nz, z = rx * ny - ry * nx; J[o] = nx; J[o + 1] = ny; J[o + 2] = nz; J[o + 3] = x; J[o + 4] = y; J[o + 5] = z;
    let u = I[k] * x + I[k + 1] * y + I[k + 2] * z, v = I[k + 1] * x + I[k + 3] * y + I[k + 4] * z, w = I[k + 2] * x + I[k + 4] * y + I[k + 5] * z; J[o + 6] = u; J[o + 7] = v; J[o + 8] = w; m += x * u + y * v + z * w;
    k = b * 6; x = qy * nz - qz * ny; y = qz * nx - qx * nz; z = qx * ny - qy * nx; u = I[k] * x + I[k + 1] * y + I[k + 2] * z; v = I[k + 1] * x + I[k + 3] * y + I[k + 4] * z; w = I[k + 2] * x + I[k + 4] * y + I[k + 5] * z; J[o + 9] = x; J[o + 10] = y; J[o + 11] = z; J[o + 12] = u; J[o + 13] = v; J[o + 14] = w; m += x * u + y * v + z * w; return 1 / m;
  }
  rel(k, A, B) { const J = this.c.J, V = this.V, W = this.W; return (V[B] - V[A]) * J[k] + (V[B + 1] - V[A + 1]) * J[k + 1] + (V[B + 2] - V[A + 2]) * J[k + 2] + W[B] * J[k + 9] + W[B + 1] * J[k + 10] + W[B + 2] * J[k + 11] - W[A] * J[k + 3] - W[A + 1] * J[k + 4] - W[A + 2] * J[k + 5]; }
  push(k, a, b, j) { const J = this.c.J, V = this.V, W = this.W, A = a * 3, B = b * 3, p = j * this.im[a], q = j * this.im[b]; V[A] -= J[k] * p; V[A + 1] -= J[k + 1] * p; V[A + 2] -= J[k + 2] * p; W[A] -= J[k + 6] * j; W[A + 1] -= J[k + 7] * j; W[A + 2] -= J[k + 8] * j; V[B] += J[k] * q; V[B + 1] += J[k + 1] * q; V[B + 2] += J[k + 2] * q; W[B] += J[k + 12] * j; W[B + 1] += J[k + 13] * j; W[B + 2] += J[k + 14] * j; }

  // ----- vật với vật: tìm hướng tách tốt nhất trong một nhúm hướng, rồi lấy các điểm tựa -----
  pair(i, j, mg) {
    if (this.T[j] === BALL) { const t = i; i = j; j = t; } // cầu luôn là vật thứ nhất
    const P = this.P, A = i * 3, B = j * 3, dx = P[B] - P[A], dy = P[B + 1] - P[A + 1], dz = P[B + 2] - P[A + 2], mu = sqrt(this.mu[i] * this.mu[j]), e = Math.max(this.e[i], this.e[j]), K = (i * this.max + j + 1) * 256, q = this._r;
    if (this.T[i] === BALL) {
      const ra = this.a[i]; let nx, ny, nz, d, s;
      if (this.T[j] === BALL) { d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-9; nx = dx / d; ny = dy / d; nz = dz / d; s = d - ra - this.a[j]; }
      else { if (this.near(j, P[A], P[A + 1], P[A + 2], q)) { d = sqrt(dx * dx + dy * dy + dz * dz) || 1; nx = dx / d; ny = dy / d; nz = dz / d; s = -ra; } else { nx = q[0] - P[A]; ny = q[1] - P[A + 1]; nz = q[2] - P[A + 2]; d = sqrt(nx * nx + ny * ny + nz * nz) || 1e-9; nx /= d; ny /= d; nz /= d; s = d - ra; } }
      if (s < mg) this.put(i, j, nx, ny, nz, P[A] + nx * ra, P[A + 1] + ny * ra, P[A + 2] + nz * ra, s, K, mu, e); return;
    }
    let bs = -1e9, bx = 0, by = 0, bz = 0, kind = 0, ka = 0, kb = 0; const R = this.R, oa = i * 9, ob = j * 9;
    const tryN = (x, y, z, bias, kd, ea, eb) => { const l2 = x * x + y * y + z * z; if (l2 < 1e-8) return true; const l = 1 / sqrt(l2); x *= l; y *= l; z *= l; if (dx * x + dy * y + dz * z < 0) { x = -x; y = -y; z = -z; } const s = dx * x + dy * y + dz * z - this.sup(i, x, y, z) - this.sup(j, -x, -y, -z); if (s > mg) return false; if (s > bs + bias) { bs = s; bx = x; by = y; bz = z; kind = kd; ka = ea; kb = eb; } return true; };
    for (let w = 0; w < 2; w++) { const I = w ? j : i, J = w ? i : j, o = w ? ob : oa;
      if (this.T[I] === BOX) { for (let k = 0; k < 3; k++) if (!tryN(R[o + k], R[o + 3 + k], R[o + 6 + k], bs > -1e8 ? 5e-4 : 0, 0, 0, 0)) return; }
      else { const ax = R[o + 1], ay = R[o + 4], az = R[o + 7]; if (!tryN(ax, ay, az, bs > -1e8 ? 5e-4 : 0, 0, 0, 0)) return;
        this.near(J, P[I * 3], P[I * 3 + 1], P[I * 3 + 2], q); let x = q[0] - P[I * 3], y = q[1] - P[I * 3 + 1], z = q[2] - P[I * 3 + 2], d = x * ax + y * ay + z * az; x -= ax * d; y -= ay * d; z -= az * d; const l = sqrt(x * x + y * y + z * z); if (l > 1e-4) { const sl = (this.a[I] - this.b[I]) / (2 * this.h[I]); if (!tryN(x / l + ax * sl, y / l + ay * sl, z / l + az * sl, 5e-4, 0, 0, 0)) return; } } }
    const na = this.T[i] === BOX ? 3 : 1, nb = this.T[j] === BOX ? 3 : 1;
    for (let u = 0; u < na; u++) for (let v = 0; v < nb; v++) { const p = oa + (na === 3 ? u : 1), r = ob + (nb === 3 ? v : 1), ax = R[p], ay = R[p + 3], az = R[p + 6], cx = R[r], cy = R[r + 3], cz = R[r + 6]; if (!tryN(ay * cz - az * cy, az * cx - ax * cz, ax * cy - ay * cx, 3e-3, 1, p - oa, r - ob)) return; }
    // điểm tựa: đặc trưng của vật này nằm trong bóng của vật kia
    const pa = P[A] * bx + P[A + 1] * by + P[A + 2] * bz + this.sup(i, bx, by, bz), pb = pa + bs, T = this._pt; let m = 0;
    if (kind === 0) for (let w = 0; w < 2; w++) { const I = w ? j : i, J = w ? i : j, sg = w ? -1 : 1, n1 = this.feats(I, m, false); let kk = m; for (let k = m; k < n1; k++) { const x = T[k * 5], y = T[k * 5 + 1], z = T[k * 5 + 2], d = x * bx + y * by + z * bz, s = w ? d - pa : pb - d; if (s > mg || s > bs + 0.03) continue; const f = (w ? pa - 0.004 : pb + 0.004) - d; if (!this.inside(J, x + bx * f, y + by * f, z + bz * f, 0.003)) continue; T[kk * 5] = x; T[kk * 5 + 1] = y; T[kk * 5 + 2] = z; T[kk * 5 + 3] = T[k * 5 + 3] + (w ? 32 : 0); T[kk * 5 + 4] = s; kk++; } m = kk; void sg; }
    // mặt với mặt mà có hộp: thêm giao điểm cạnh với cạnh, không thì hai hộp xoay lệch nhau mất chỗ tựa
    if (kind === 0 && (na === 3 || nb === 3)) m = this.cross(i, j, bx, by, bz, pa, pb, m);
    if (!m) { this.edge(i, j, bx, by, bz, ka, kb, bs, q); this.put(i, j, bx, by, bz, q[0], q[1], q[2], bs, K + 255, mu, e); return; }
    // quá bốn điểm thì giữ bốn điểm ngoài cùng theo bốn hướng chéo của mặt tiếp xúc
    if (m > 4) { let tx, ty, tz; if (abs(by) > 0.7) { tx = R[oa]; ty = R[oa + 3]; tz = R[oa + 6]; } else { tx = 0; ty = 1; tz = 0; } let d = tx * bx + ty * by + tz * bz; tx -= bx * d; ty -= by * d; tz -= bz * d; const ux = by * tz - bz * ty, uy = bz * tx - bx * tz, uz = bx * ty - by * tx; const used = this._us.fill(0), bonus = this._bn; for (let k = 0; k < m; k++) bonus[k] = this.find(K + T[k * 5 + 3]) >= 0 ? 0.02 : 0; // điểm đã dùng bước trước được ưu tiên: không nhảy qua lại
      for (let s = 0; s < 4; s++) { const su = s & 1 ? 1 : -1, sv = s & 2 ? 1 : -1; let bk = -1, bd = -1e9; for (let k = 0; k < m; k++) { const o = k * 5, x = T[o], y = T[o + 1], z = T[o + 2]; d = su * (x * tx + y * ty + z * tz) * 1.03 + sv * (x * ux + y * uy + z * uz) - T[o + 4] * 0.5 + bonus[k]; if (d > bd + 1e-5) { bd = d; bk = k; } } if (bk < 0 || used[bk] === 1) continue; used[bk] = 1; const o = bk * 5; this.put(i, j, bx, by, bz, T[o] + bx * T[o + 4] * 0.5, T[o + 1] + by * T[o + 4] * 0.5, T[o + 2] + bz * T[o + 4] * 0.5, T[o + 4], K + T[o + 3], mu, e); } }
    else for (let k = 0; k < m; k++) { const o = k * 5; this.put(i, j, bx, by, bz, T[o], T[o + 1], T[o + 2], T[o + 4], K + T[o + 3], mu, e); }
  }
  // mặt phẳng của vật hướng về (x,y,z), dạng đa giác 4 hoặc 8 đỉnh; 0 nếu phía ấy không có mặt phẳng
  face(i, x, y, z, out) {
    const R = this.R, o = i * 9, l = [R[o] * x + R[o + 3] * y + R[o + 6] * z, R[o + 1] * x + R[o + 4] * y + R[o + 7] * z, R[o + 2] * x + R[o + 5] * y + R[o + 8] * z], a = this.a[i], b = this.b[i], h = this.h[i], q = this._r; let n = 0; const put = (u, v, w) => { this.world(i, u, v, w, q); out[n * 3] = q[0]; out[n * 3 + 1] = q[1]; out[n * 3 + 2] = q[2]; n++; };
    if (this.T[i] === BOX) { const k = abs(l[0]) > 0.9 ? 0 : abs(l[1]) > 0.9 ? 1 : abs(l[2]) > 0.9 ? 2 : -1; if (k < 0) return 0; const d = [a, b, h], u = (k + 1) % 3, v = (k + 2) % 3, p = [0, 0, 0]; p[k] = l[k] > 0 ? d[k] : -d[k]; for (let s = 0; s < 4; s++) { p[u] = s === 0 || s === 3 ? d[u] : -d[u]; p[v] = s < 2 ? d[v] : -d[v]; put(p[0], p[1], p[2]); } return 4; }
    if (abs(l[1]) < 0.9) return 0; const up = l[1] > 0, r = up ? b : a; if (r < 0.02) return 0; for (let s = 0; s < 8; s++) put(RIM[s * 2] * r, up ? h : -h, RIM[s * 2 + 1] * r); return 8;
  }
  cross(i, j, x, y, z, pa, pb, m) {
    const A = this._fa, B = this._fb, na = this.face(i, x, y, z, A), nb = na && this.face(j, -x, -y, -z, B), T = this._pt; if (!nb) return m; let tx, ty, tz; if (abs(y) > 0.7) { const l = 1 / sqrt(x * x + y * y); tx = y * l; ty = -x * l; tz = 0; } else { const l = 1 / sqrt(x * x + z * z); tx = -z * l; ty = 0; tz = x * l; } const ux = y * tz - z * ty, uy = z * tx - x * tz, uz = x * ty - y * tx;
    for (let p = 0; p < na; p++) { const a = p * 3, c = ((p + 1) % na) * 3, ex = A[c] - A[a], ey = A[c + 1] - A[a + 1], ez = A[c + 2] - A[a + 2], e0 = ex * tx + ey * ty + ez * tz, e1 = ex * ux + ey * uy + ez * uz;
      for (let q = 0; q < nb; q++) { const b = q * 3, d = ((q + 1) % nb) * 3, fx = B[d] - B[b], fy = B[d + 1] - B[b + 1], fz = B[d + 2] - B[b + 2], f0 = fx * tx + fy * ty + fz * tz, f1 = fx * ux + fy * uy + fz * uz, den = e0 * f1 - e1 * f0; if (abs(den) < 1e-6) continue; const wx = B[b] - A[a], wy = B[b + 1] - A[a + 1], wz = B[b + 2] - A[a + 2], w0 = wx * tx + wy * ty + wz * tz, w1 = wx * ux + wy * uy + wz * uz, t = (w0 * f1 - w1 * f0) / den, u = (w0 * e1 - w1 * e0) / den; if (t < 0.02 || t > 0.98 || u < 0.02 || u > 0.98 || m >= 60) continue;
        const gx = A[a] + ex * t, gy = A[a + 1] + ey * t, gz = A[a + 2] + ez * t, hx = B[b] + fx * u, hy = B[b + 1] + fy * u, hz = B[b + 2] + fz * u, s = (hx - gx) * x + (hy - gy) * y + (hz - gz) * z, o = m * 5; if (s > 0.02) continue; T[o] = gx; T[o + 1] = gy; T[o + 2] = gz; T[o + 3] = 64 + p * 8 + q; T[o + 4] = s; m++; } } void pa; void pb; return m;
  }
  // điểm chạm cạnh với cạnh (hoặc hai thân trụ gác chéo): điểm gần nhau nhất của hai đường thẳng
  edge(i, j, x, y, z, ka, kb, s, q) {
    const line = (I, k, sg) => { const T = this.T[I], R = this.R, o = I * 9, lx = (R[o] * x + R[o + 3] * y + R[o + 6] * z) * sg, ly = (R[o + 1] * x + R[o + 4] * y + R[o + 7] * z) * sg, lz = (R[o + 2] * x + R[o + 5] * y + R[o + 8] * z) * sg, w = [0, 0, 0]; if (T === BOX) this.world(I, abs(lx) < 1e-6 ? 0 : lx > 0 ? this.a[I] : -this.a[I], abs(ly) < 1e-6 ? 0 : ly > 0 ? this.b[I] : -this.b[I], abs(lz) < 1e-6 ? 0 : lz > 0 ? this.h[I] : -this.h[I], w); else { const l = sqrt(lx * lx + lz * lz) || 1, top = this.b[I] * l + ly * this.h[I] > this.a[I] * l - ly * this.h[I], md = abs(ly) < 0.02, r = md ? (this.a[I] + this.b[I]) / 2 : top ? this.b[I] : this.a[I]; this.world(I, (lx / l) * r, md ? 0 : top ? this.h[I] : -this.h[I], (lz / l) * r, w); } return [w, R[o + k], R[o + 3 + k], R[o + 6 + k]]; };
    const [p, ax, ay, az] = line(i, this.T[i] === BOX ? ka : 1, 1), [r, cx, cy, cz] = line(j, this.T[j] === BOX ? kb : 1, -1), wx = r[0] - p[0], wy = r[1] - p[1], wz = r[2] - p[2], k = ax * cx + ay * cy + az * cz, den = 1 - k * k; let t = 0; if (den > 1e-4) { const d1 = wx * ax + wy * ay + wz * az, d2 = wx * cx + wy * cy + wz * cz; t = (d1 - k * d2) / den; const L = this.br[i]; t = t < -L ? -L : t > L ? L : t; }
    q[0] = p[0] + ax * t + x * s * 0.5; q[1] = p[1] + ay * t + y * s * 0.5; q[2] = p[2] + az * t + z * s * 0.5;
  }

  // ----- vật với nền và tường -----
  land(i, mg) {
    const P = this.P, A = i * 3, env = this.env, T = this.T[i], K = (i * this.max) * 256, H = env.ground, y = P[A + 1], gc = H(P[A], P[A + 2], y), mu = this.mu[i], e = this.e[i];
    if (y - this.br[i] > gc + 0.2 + mg) return;
    const at = (x, py, z, id) => { const g = H(x, z, y); if (py - g > mg) return; let nx = 0, ny = 1, nz = 0; if (g !== gc || g > 0.001 && g < 0.159) { const E = 0.06; nx = H(x - E, z, y) - H(x + E, z, y); nz = H(x, z - E, y) - H(x, z + E, y); const l = 1 / sqrt(nx * nx + nz * nz + 4 * E * E); nx *= l; nz *= l; ny = 2 * E * l; } const s = (py - g) * ny; if (s < mg) this.put(i, -1, -nx, -ny, -nz, x, py, z, s, K + id, mu, e); };
    if (T === BALL) { at(P[A], y - this.a[i], P[A + 2], 0); return; }
    const p = this._pt, n = this.feats(i, 0, true); for (let k = 0; k < n; k++) if (T === BOX || !(p[k * 5 + 3] & 2)) at(p[k * 5], p[k * 5 + 1], p[k * 5 + 2], p[k * 5 + 3]);
    if (T === CUP) { // điểm thấp nhất của mỗi vành: trụ nằm thì lăn tròn, không lộc cộc như hình tám cạnh
      const R = this.R, o = i * 9, lx = -R[o + 3], lz = -R[o + 5], l = sqrt(lx * lx + lz * lz); if (l > 0.03) for (let w = 0; w < 2; w++) { const r = (w ? this.b[i] : this.a[i]) / l, q = this._r; this.world(i, lx * r, w ? this.h[i] : -this.h[i], lz * r, q); at(q[0], q[1], q[2], 40 + w); } else if (this.b[i] < 0.02) { const q = this._r; this.world(i, 0, this.h[i], 0, q); at(q[0], q[1], q[2], 42); } }
  }
  wall(i, mg) {
    const P = this.P, A = i * 3, x = P[A], z = P[A + 2], y = P[A + 1], r = this.br[i], K = (i * this.max) * 256 + 64; let id = 0; if (this.kin[i]) return; this._nw[i] = 0;
    this.env.walls(x, z, r + mg, (ax, az, bx, bz, top) => {
      id++; if (y > top) return; const ex = bx - ax, ez = bz - az, L = sqrt(ex * ex + ez * ez); if (L < 1e-3) return; const ux = ex / L, uz = ez / L; let nx = -uz, nz = ux, d = (x - ax) * nx + (z - az) * nz; if (d < 0) { nx = -nx; nz = -nz; d = -d; } if (d < 0.2) this._nw[i] = 1;
      const s0 = d - this.sup(i, -nx, 0, -nz); if (s0 > mg) return; const p = this._pt, t0 = (x - ax) * ux + (z - az) * uz; let any = false;
      if (this.T[i] === BALL) { if (t0 > 0 && t0 < L) { this.put(i, -1, -nx, 0, -nz, x - nx * this.a[i], y, z - nz * this.a[i], s0, K + (id & 31), 0.4, this.e[i]); return; } }
      else { const n = this.feats(i, 0, false); for (let k = 0; k < n; k++) { const o = k * 5, qx = p[o] - ax, qz = p[o + 2] - az, s = qx * nx + qz * nz, t = qx * ux + qz * uz; if (s > mg || s > s0 + 0.03 || t < 0 || t > L) continue; any = true; this.put(i, -1, -nx, 0, -nz, p[o], p[o + 1], p[o + 2], s, K + 32 * 0 + ((p[o + 3] + id * 7) & 63), 0.4, this.e[i]); } }
      if (any) return; // đầu mút tường (góc nhà) chọc vào thân vật
      const qx = t0 < 0 ? ax : t0 > L ? bx : ax + ux * t0, qz = t0 < 0 ? az : t0 > L ? bz : az + uz * t0, q = this._r; if (this.near(i, qx, y, qz, q)) { this.put(i, -1, -nx, 0, -nz, qx, y, qz, Math.max(s0, -0.05), K + 62, 0.4, this.e[i]); return; }
      const vx = q[0] - qx, vz = q[2] - qz, l = sqrt(vx * vx + vz * vz); if (l < mg && l > 1e-6) this.put(i, -1, -vx / l, 0, -vz / l, q[0], q[1], q[2], l, K + 63, 0.4, this.e[i]);
    });
  }

  // ----- một bước -----
  // dt bất kỳ: tự chia thành các bước không quá 1/60 giây, mỗi bước dò tiếp xúc lại
  step(dt) { const m = Math.max(1, Math.ceil(dt * this.rate - 0.05)); for (let k = 0; k < m; k++) this.one(dt / m); }
  one(dt) {
    const N = this.n, { P, V, W, Q, D, O, im, on, awake, kin, c, old, br, isl, lop } = this, S = this.sub, h = dt / S; c.n = 0; let aw = 0;
    for (let i = 0; i < N; i++) if (on[i] && awake[i]) aw++; this.stat.awake = aw; this.stat.pairs = 0; if (!aw) { this.stat.contacts = 0; old.n = 0; this.hash.fill(0); return; }
    for (let i = 0; i < N; i++) if (on[i] && awake[i] && !kin[i]) { this.uf[i] = i; } else this.uf[i] = i;
    // tìm tiếp xúc: chỉ vật thức mới đi hỏi
    for (let i = 0; i < N; i++) { if (!on[i] || !awake[i]) continue; const A = i * 3, sp = sqrt(V[A] * V[A] + V[A + 1] * V[A + 1] + V[A + 2] * V[A + 2]), mi = 0.01 + sp * dt;
      if (!kin[i]) { this.land(i, mi); this.wall(i, mi); }
      for (let j = 0; j < N; j++) { if (j === i || !on[j] || (awake[j] && j < i) || (kin[i] && kin[j]) || ((kin[i] || kin[j]) && lop[i] & lop[j])) continue; const B = j * 3, dx = P[B] - P[A], dy = P[B + 1] - P[A + 1], dz = P[B + 2] - P[A + 2], rv = awake[j] ? sqrt(V[B] * V[B] + V[B + 1] * V[B + 1] + V[B + 2] * V[B + 2]) * dt : 0, r = br[i] + br[j] + mi + rv; if (dx * dx + dy * dy + dz * dz > r * r) continue;
        this.stat.pairs++; const c0 = c.n; this.pair(Math.min(i, j), Math.max(i, j), mi + rv); if (c.n === c0) continue;
        // chạm mạnh vào vật đang ngủ (hoặc vật thức tựa vào nó) thì đánh thức cả nhóm
        if (!awake[j] && !kin[j]) { let hit = false; for (let k = c0; k < c.n; k++) if (c.s[k] < 0.01 && c.v0[k] < -0.12 || c.s[k] + c.v0[k] * dt < -0.002) hit = true; if (hit) { this.wake(j); this.land(j, 0.01); this.wall(j, 0.01); } }
        if (!kin[i] && !kin[j] && awake[j]) { let a = i, b = j; while (this.uf[a] !== a) a = this.uf[a]; while (this.uf[b] !== b) b = this.uf[b]; if (a !== b) this.uf[Math.max(a, b)] = Math.min(a, b); } } }
    const n = c.n; this.stat.contacts = n;
    // chuẩn bị tiếp xúc mềm
    const hz = Math.min(30, 0.25 / h), soft = (f) => { const w = 6.283185307179586 * f, a1 = 20 + h * w, a2 = h * w * a1, a3 = 1 / (1 + a2); return [w / a1, a2 * a3, a3]; }, SW = soft(hz * 2), SB = soft(hz);
    this.G.set(P.subarray(0, N * 3)); D.fill(0, 0, N * 3); O.fill(0, 0, N * 3);
    const g = -G * h, damp = 1 / (1 + h * 0.05), dampW = 1 / (1 + h * 0.25);
    for (let s = 0; s < S; s++) {
      for (let i = 0; i < N; i++) if (on[i] && awake[i] && !kin[i]) { const k = i * 3; V[k] *= damp; V[k + 1] = (V[k + 1] + g) * damp; V[k + 2] *= damp; W[k] *= dampW; W[k + 1] *= dampW; W[k + 2] *= dampW; }
      for (let i = 0; i < n; i++) if (c.jn[i] || c.jt[i] || c.ju[i]) { const a = c.a[i], b = c.b[i], k = i * 45; this.push(k, a, b, c.jn[i]); this.push(k + 15, a, b, c.jt[i]); this.push(k + 30, a, b, c.ju[i]); }
      this.solve(h, SW, SB, true);
      for (let i = 0; i < N; i++) if (on[i] && awake[i]) { const k = i * 3, x = V[k] * h, y = V[k + 1] * h, z = V[k + 2] * h; D[k] += x; D[k + 1] += y; D[k + 2] += z; if (kin[i]) { P[k] += x; P[k + 2] += z; continue; } P[k] += x; P[k + 1] += y; P[k + 2] += z;
        const wx = W[k] * h, wy = W[k + 1] * h, wz = W[k + 2] * h; O[k] += wx; O[k + 1] += wy; O[k + 2] += wz; const o = i * 4, qx = Q[o], qy = Q[o + 1], qz = Q[o + 2], qw = Q[o + 3], ax = qx + 0.5 * (wx * qw + wy * qz - wz * qy), ay = qy + 0.5 * (wy * qw + wz * qx - wx * qz), az = qz + 0.5 * (wz * qw + wx * qy - wy * qx), aq = qw - 0.5 * (wx * qx + wy * qy + wz * qz), l = 1 / sqrt(ax * ax + ay * ay + az * az + aq * aq); Q[o] = ax * l; Q[o + 1] = ay * l; Q[o + 2] = az * l; Q[o + 3] = aq * l; }
      this.solve(h, SW, SB, false);
    }
    // nảy: chỉ khi chạm nhanh hơn 0,7 m/s
    for (let i = 0; i < n; i++) if (c.v0[i] < -0.7 && c.top[i] > 0 && c.e[i] > 0) { const k = i * 45, a = c.a[i], b = c.b[i]; let j = -c.mn[i] * (this.rel(k, a * 3, b * 3) + c.e[i] * c.v0[i]); const nj = Math.max(0, c.jn[i] + j); j = nj - c.jn[i]; c.jn[i] = nj; this.push(k, a, b, j); }
    { const vm = this.vmax, v2 = vm * vm; for (let i = 0; i < N; i++) if (on[i] && !awake[i] && !kin[i]) { const k = i * 3; V[k] = V[k + 1] = V[k + 2] = W[k] = W[k + 1] = W[k + 2] = 0; } else if (on[i] && !kin[i]) { const k = i * 3, q = V[k] * V[k] + V[k + 1] * V[k + 1] + V[k + 2] * V[k + 2]; if (q > v2) { const f = vm / sqrt(q); V[k] *= f; V[k + 1] *= f; V[k + 2] *= f; } } }
    // cản lăn, ma sát xoay tại chỗ tì: mất dần tốc độ góc khi đang chạm; tiếng va để âm thanh dùng
    this.hits.length = 0; for (let i = 0; i < n; i++) if (c.top[i] > 0) { const a = c.a[i], b = c.b[i]; if (c.v0[i] < -0.5 && this.hits.length < 24) this.hits.push([a, b < this.max ? b : -1, -c.v0[i], c.top[i]]); this.D[a * 3] = 1e9; if (b < this.max) this.D[b * 3] = 1e9; }
    for (let i = 0; i < N; i++) if (on[i] && awake[i] && !kin[i]) { const k = i * 3; if (D[k] === 1e9) { const lo = V[k] * V[k] + V[k + 2] * V[k + 2] < 0.0064 && W[k] * W[k] + W[k + 1] * W[k + 1] + W[k + 2] * W[k + 2] < 0.16, f = 1 / (1 + dt * (this.roll[i] + (lo ? 5 : 0))); // gần đứng thì ma sát lăn khô thắng, không trườn mãi
        W[k] *= f; W[k + 1] *= f; W[k + 2] *= f; if (this.T[i] === BALL) { V[k] *= f; V[k + 2] *= f; } }
      // vật nhỏ bay nhanh: tâm không được lọt qua tường
      const vx = P[k] - this.G[k], vz = P[k + 2] - this.G[k + 2]; if (vx * vx + vz * vz > (this._nw[i] ? 1e-10 : 0.0004)) { this.sweep(i, this.G[k], this.G[k + 2]); if (this.sweep(i, this.G[k], this.G[k + 2])) { P[k] = this.G[k]; P[k + 2] = this.G[k + 2]; } } this.rot(i); }
    // nhớ xung lực cho bước sau
    old.n = n; old.key.set(c.key.subarray(0, n)); old.jn.set(c.jn.subarray(0, n)); old.jt.set(c.jt.subarray(0, n)); old.ju.set(c.ju.subarray(0, n)); this.hash.fill(0); for (let i = 0; i < n; i++) { let q = Math.imul(old.key[i], 0x9e3779b1) >>> 19; while (this.hash[q]) q = (q + 1) % HN; this.hash[q] = i + 1; }
    // ngủ theo nhóm tựa vào nhau: cả nhóm yên đủ nửa giây mới ngủ
    if (this.canSleep) { const F = this.still, uf = this.uf, root = (i) => { while (uf[i] !== i) i = uf[i]; return i; }; for (let i = 0; i < N; i++) if (on[i] && awake[i] && !kin[i]) { const k = i * 3, v2 = V[k] * V[k] + V[k + 1] * V[k + 1] + V[k + 2] * V[k + 2], w2 = (W[k] * W[k] + W[k + 1] * W[k + 1] + W[k + 2] * W[k + 2]) * br[i] * br[i]; F[i] = v2 < 0.0025 && w2 < 0.0025 && !this.hold[i] ? F[i] + dt : 0; }
      for (let i = 0; i < N; i++) this._mi[i] = 1e9; for (let i = 0; i < N; i++) if (on[i] && awake[i] && !kin[i]) { const r = root(i); if (F[i] < this._mi[r]) this._mi[r] = F[i]; }
      for (let i = 0; i < N; i++) if (on[i] && awake[i] && !kin[i]) { const r = root(i); if (this._mi[r] > 0.5) { isl[i] = -(r + 1); } } let mx = 0; for (let i = 0; i < N; i++) if (isl[i] < 0) { mx = 1; isl[i] = this.islN * this.max - isl[i]; awake[i] = 0; V.fill(0, i * 3, i * 3 + 3); W.fill(0, i * 3, i * 3 + 3); } if (mx) this.islN = (this.islN + 1) % 1e6 || 1; }
  }
  solve(h, SW, SB, bias) {
    const c = this.c, n = c.n, { D, O, V, W, im, max } = this, { J, mn, mt, mu_, jn, jt, ju, top, mu } = c, S = c.s, CA = c.a, CB = c.b, ih = 1 / h;
    for (let i = 0; i < n; i++) {
      const a = CA[i], b = CB[i], A = a * 3, B = b * 3, ma = im[a], mb = im[b], k = i * 45, t = k + 15, u = k + 30; let vax = V[A], vay = V[A + 1], vaz = V[A + 2], wax = W[A], way = W[A + 1], waz = W[A + 2], vbx = V[B], vby = V[B + 1], vbz = V[B + 2], wbx = W[B], wby = W[B + 1], wbz = W[B + 2];
      const tx = J[t], ty = J[t + 1], tz = J[t + 2], ux = J[u], uy = J[u + 1], uz = J[u + 2], nx = J[k], ny = J[k + 1], nz = J[k + 2], j0 = jn[i], lim = mu[i] * j0; let j;
      if (lim > 0 || jt[i] !== 0 || ju[i] !== 0) { // ma sát trước, không lún sau: ưu tiên không lún
        const dx = vbx - vax, dy = vby - vay, dz = vbz - vaz; let p = jt[i] - mt[i] * (dx * tx + dy * ty + dz * tz + wbx * J[t + 9] + wby * J[t + 10] + wbz * J[t + 11] - wax * J[t + 3] - way * J[t + 4] - waz * J[t + 5]), q = ju[i] - mu_[i] * (dx * ux + dy * uy + dz * uz + wbx * J[u + 9] + wby * J[u + 10] + wbz * J[u + 11] - wax * J[u + 3] - way * J[u + 4] - waz * J[u + 5]);
        const l2 = p * p + q * q; if (l2 > lim * lim) { const f = lim / sqrt(l2); p *= f; q *= f; } const dp = p - jt[i], dq = q - ju[i]; jt[i] = p; ju[i] = q; const x = tx * dp + ux * dq, y = ty * dp + uy * dq, z = tz * dp + uz * dq;
        vax -= x * ma; vay -= y * ma; vaz -= z * ma; vbx += x * mb; vby += y * mb; vbz += z * mb; wax -= J[t + 6] * dp + J[u + 6] * dq; way -= J[t + 7] * dp + J[u + 7] * dq; waz -= J[t + 8] * dp + J[u + 8] * dq; wbx += J[t + 12] * dp + J[u + 12] * dq; wby += J[t + 13] * dp + J[u + 13] * dq; wbz += J[t + 14] * dp + J[u + 14] * dq; }
      const s = S[i] + (D[B] - D[A]) * nx + (D[B + 1] - D[A + 1]) * ny + (D[B + 2] - D[A + 2]) * nz + O[B] * J[k + 9] + O[B + 1] * J[k + 10] + O[B + 2] * J[k + 11] - O[A] * J[k + 3] - O[A + 1] * J[k + 4] - O[A + 2] * J[k + 5];
      let bv = 0, ms = 1, is = 0; if (s > 0) bv = s * ih; else if (bias) { const F = b === max ? SW : SB; bv = F[0] * s; if (bv < -3) bv = -3; ms = F[1]; is = F[2]; }
      j = j0 - mn[i] * ms * ((vbx - vax) * nx + (vby - vay) * ny + (vbz - vaz) * nz + wbx * J[k + 9] + wby * J[k + 10] + wbz * J[k + 11] - wax * J[k + 3] - way * J[k + 4] - waz * J[k + 5] + bv) - is * j0; if (j < 0) j = 0; jn[i] = j; if (j > top[i]) top[i] = j; j -= j0;
      V[A] = vax - nx * j * ma; V[A + 1] = vay - ny * j * ma; V[A + 2] = vaz - nz * j * ma; W[A] = wax - J[k + 6] * j; W[A + 1] = way - J[k + 7] * j; W[A + 2] = waz - J[k + 8] * j;
      if (b !== max) { V[B] = vbx + nx * j * mb; V[B + 1] = vby + ny * j * mb; V[B + 2] = vbz + nz * j * mb; W[B] = wbx + J[k + 12] * j; W[B + 1] = wby + J[k + 13] * j; W[B + 2] = wbz + J[k + 14] * j; }
    }
  }
  sweep(i, ox, oz) { const k = i * 3, P = this.P, V = this.V, x = P[k], z = P[k + 2], dx = x - ox, dz = z - oz, L = sqrt(dx * dx + dz * dz); let best = 1, nx = 0, nz = 0; this.env.walls((x + ox) / 2, (z + oz) / 2, L / 2 + 0.1, (ax, az, bx, bz, top) => { if (P[k + 1] > top) return; const ex = bx - ax, ez = bz - az, den = dx * ez - dz * ex; if (abs(den) < 1e-9) return; const t = ((ax - ox) * ez - (az - oz) * ex) / den, u = ((ax - ox) * dz - (az - oz) * dx) / den; if (t > -1e-9 && t < best && u > -1e-6 && u < 1.000001) { best = t; const l = sqrt(ex * ex + ez * ez); nx = -ez / l; nz = ex / l; } }); if (best < 1) { if (nx * dx + nz * dz > 0) { nx = -nx; nz = -nz; } P[k] = ox + dx * best + nx * 0.03; P[k + 2] = oz + dz * best + nz * 0.03; const vn = V[k] * nx + V[k + 2] * nz; if (vn < 0) { const f = vn * (1 + this.e[i]); V[k] -= nx * f; V[k + 2] -= nz * f; } return true; } return false; }
}
