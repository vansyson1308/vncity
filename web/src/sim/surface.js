// Mặt đường ở từng chỗ: ướt bao nhiêu, có vũng không, bám bao nhiêu. Mọi hệ (xe, người, tiếng, thú) hỏi cùng một nơi: sim.surface(x, z).
// Ướt là phép tính, không phải bộ nhớ: thời tiết chỉ giữ bốn số chung cho cả thành phố (soak, engine/weather.js), còn mỗi chỗ có tính nết cố định
// (mái che, tán cây, vết bánh xe, mép cống, chỗ trũng). Vì thế đi xa rồi quay lại vẫn đúng vũng ấy, cạn đúng bằng ấy.
// Công thức viết hai lần cạnh nhau: WET_AT cho GPU (world/materials.js vẽ), wetAt cho CPU. Sửa một bên thì sửa cả bên kia;
// tools/env_check.mjs dịch bản GLSL sang JS rồi so từng số, lệch là báo.
import { hash, clamp, smooth, segDist2, pointInRing } from '../core/util.js';
import { K } from '../world/data.js';

// soak = (film, dose, pool, now): lớp nước mưa đã đổ xuống · nắng gió đã làm khô được bao nhiêu kể từ lúc tạnh · mức nước đọng · đang mưa hay không
// roof, tree: mái che, tán cây (0..1) · n, low: nhiễu mặt đường, địa thế trũng · e: cách mép vỉa hè mấy mét (dương là trong lòng đường)
// dip: chỗ lún ven vỉa hè · tr: vết bánh xe · hard: gạch, nhựa hay cỏ. Trả về (ướt, vũng)
export const WET_AT = /* glsl */`
vec2 wetAt(vec4 soak, float roof, float tree, float n, float low, float e, float dip, float tr, float hard) {
  float dry1 = 1.0 - roof * 0.97;
  float asph = smoothstep(-0.05, 0.1, e);
  float gut = asph * (1.0 - smoothstep(0.15, 0.95, e));
  float fall = smoothstep(0.0, 0.55, soak.x * dry1 * (1.0 - tree * 0.22) * 1.35 - (1.0 - n) * 0.45 * (1.0 - soak.x));
  float rate = max(0.42, (0.72 + 0.6 * n) * (1.0 + 0.85 * tr) * (1.0 - 0.45 * tree) * (1.0 - 0.4 * gut));
  float w = clamp(fall - soak.y * rate, 0.0, 1.0);
  float lie = low * 0.8 + n * 0.12 + 0.2 * dip + 0.05 * gut - 0.05 * smoothstep(0.6, 2.4, e) - 0.06 * tr * (1.0 - soak.w);
  float pd = smoothstep(0.7 - soak.z * 0.18, 0.78 - soak.z * 0.16, lie) * smoothstep(0.02, 0.12, soak.z) * hard * dry1 * (0.45 + 0.55 * asph);
  float run = gut * soak.w * smoothstep(0.35, 0.8, soak.x) * dry1 * 0.6;
  pd = max(pd, run);
  return vec2(max(w, pd), pd);
}`;
export function wetAt(soak, roof, tree, n, low, e, dip, tr, hard, out = [0, 0]) {
  const dry1 = 1 - roof * 0.97, asph = smooth(-0.05, 0.1, e), gut = asph * (1 - smooth(0.15, 0.95, e));
  const fall = smooth(0, 0.55, soak[0] * dry1 * (1 - tree * 0.22) * 1.35 - (1 - n) * 0.45 * (1 - soak[0]));
  const rate = Math.max(0.42, (0.72 + 0.6 * n) * (1 + 0.85 * tr) * (1 - 0.45 * tree) * (1 - 0.4 * gut)), w = clamp(fall - soak[1] * rate, 0, 1);
  const lie = low * 0.8 + n * 0.12 + 0.2 * dip + 0.05 * gut - 0.05 * smooth(0.6, 2.4, e) - 0.06 * tr * (1 - soak[3]);
  const pd = Math.max(smooth(0.7 - soak[2] * 0.18, 0.78 - soak[2] * 0.16, lie) * smooth(0.02, 0.12, soak[2]) * hard * dry1 * (0.45 + 0.55 * asph), gut * soak[3] * smooth(0.35, 0.8, soak[0]) * dry1 * 0.6);
  out[0] = Math.max(w, pd); out[1] = pd; return out;
}
// Lớp nước sau dt giây: s = [film, dose, pool, now] sửa tại chỗ. dry: tốc độ khô (nắng, gió), 1 là một ngày bình thường.
// Nhựa đường khô sau khoảng ba phút chơi (nửa giờ trong phố), vũng nước còn lại lâu gấp đôi.
export const FULL_DRY = 2.6;
export function soakStep(s, rain, dry, dt) {
  s[3] += ((rain > 0.02 ? 1 : 0) - s[3]) * (1 - Math.exp(-dt / 6));
  if (rain > 0.02) { s[0] = Math.max(s[0], Math.min(s[0] + rain * dt * 0.14, Math.min(1, 0.35 + rain))); s[1] = Math.max(0, s[1] - rain * dt * 0.5); } else if (s[0] > 0) { s[1] += dry * dt / 170; if (s[1] > FULL_DRY) s[0] = s[1] = 0; }
  s[2] = clamp(s[2] + (rain > 0.2 ? rain * dt * 0.022 : -dry * dt / 420), 0, 1); return s;
}

// ----- lòng đường: mép vỉa hè, vết bánh xe, chỗ lún -----
const CELL = 32, NONE = [];
export const E0 = 4; // trường lòng đường chỉ ghi khoảng cách mép trong ±E0 mét
const paved = (r) => (r.veh || r.kind === K.pedestrian) && !r.skip && !r.elev;
// vết bánh xe: xe con đi giữa làn, bánh cách tim xe 0,72 m; xe máy đi thành dải rộng bên phải. a: cách tim đường, h: nửa bề rộng, amp: đường đông hay vắng
export function track(a, h, amp) { const lc = h > 2.4 ? Math.max(1.05, Math.min(h - 1.1, h * 0.5)) : 0, d = Math.abs(Math.abs(a - lc) - 0.72); return amp * Math.max(1 - smooth(0.16, 0.5, d), 0.6 * (1 - smooth(0.1 * h, 0.34 * h, Math.abs(a - h * 0.52)))); }
const AMP = { 0: 1, 1: 1, 2: 1, 3: 0.95, 4: 0.8 };

export class Ground {
  constructor(world) { this.w = world; this.cells = new Map(); this.byRoad = new Map(); this._t = [0]; this.list = null; }
  // các đường đi qua một ô 128 m; xếp một lần để dựng ô nhỏ khỏi phải rà cả thành phố
  around(x0, z0, x1, z1) { if (!this.list) { this.list = new Map(); for (const r of this.w.roads) { if (!paved(r)) continue; const m = r.w / 2 + 1; for (let a = Math.floor((r.bb[0] - m) / 128); a <= Math.floor((r.bb[2] + m) / 128); a++) for (let b = Math.floor((r.bb[1] - m) / 128); b <= Math.floor((r.bb[3] + m) / 128); b++) { const k = a * 65537 + b; let l = this.list.get(k); if (!l) this.list.set(k, (l = [])); l.push(r); } } } return this.list.get(Math.floor((x0 + x1) / 256) * 65537 + Math.floor((z0 + z1) / 256)) || NONE; }
  // chỗ lún của một con đường: cách nhau độ chục mét, bên này hoặc bên kia, sát bó vỉa. Tất định theo toạ độ đường.
  dips(r) {
    let out = this.byRoad.get(r); if (out) return out; out = []; this.byRoad.set(r, out); const p = r.p, h = r.w / 2; if (h < 1.6) return out; const s0 = Math.imul(Math.round(p[0] * 10), 73856093) ^ Math.imul(Math.round(p[1] * 10), 19349663);
    let u = 0, len = 0; for (let i = 0; i < p.length - 2; i += 2) len += Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); let i = 0, a = 0, L = Math.hypot(p[2] - p[0], p[3] - p[1]);
    for (let k = 0; u < len; k++) { u = (k + hash(s0, k * 7)) * 11; const q = hash(s0, k * 7 + 1); if (q > 0.62) continue; while (i < p.length - 4 && u > a + L) { a += L; i += 2; L = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); } if (u > a + L) break;
      const dx = (p[i + 2] - p[i]) / L, dz = (p[i + 3] - p[i + 1]) / L, half = Math.min(0.7 + hash(s0, k * 7 + 2) * 2.4, L * 0.4), rad = 0.5 + hash(s0, k * 7 + 3) * 0.75, side = hash(s0, k * 7 + 4) < 0.5 ? 1 : -1, lat = q > 0.55 ? h * (0.2 + 0.5 * hash(s0, k * 7 + 5)) : h - 0.35 - rad * 0.25;
      const x = p[i] + dx * (u - a) - dz * lat * side, z = p[i + 1] + dz * (u - a) + dx * lat * side; out.push([x - dx * half, z - dz * half, x + dx * half, z + dz * half, rad, 0.55 + 0.45 * hash(s0, k * 7 + 6)]); }
    return out;
  }
  cell(cx, cz) {
    const key = cx * 65537 + cz; let c = this.cells.get(key); if (c) return c; c = { segs: [], dips: [] }; const x0 = cx * CELL, z0 = cz * CELL, x1 = x0 + CELL, z1 = z0 + CELL;
    for (const r of this.around(x0, z0, x1, z1)) { const m = r.w / 2 + 1; if (r.bb[0] - m > x1 || r.bb[2] + m < x0 || r.bb[1] - m > z1 || r.bb[3] + m < z0) continue; const p = r.p, amp = r.veh ? AMP[r.kind] ?? 0.4 : 0;
      for (let i = 0; i < p.length - 2; i += 2) if (Math.min(p[i], p[i + 2]) - m <= x1 && Math.max(p[i], p[i + 2]) + m >= x0 && Math.min(p[i + 1], p[i + 3]) - m <= z1 && Math.max(p[i + 1], p[i + 3]) + m >= z0) c.segs.push([p[i], p[i + 1], p[i + 2], p[i + 3], r.w / 2, amp]);
      for (const d of this.dips(r)) if (Math.min(d[0], d[2]) - d[4] <= x1 && Math.max(d[0], d[2]) + d[4] >= x0 && Math.min(d[1], d[3]) - d[4] <= z1 && Math.max(d[1], d[3]) + d[4] >= z0) c.dips.push(d); }
    if (this.cells.size >= 900) this.cells.delete(this.cells.keys().next().value); this.cells.set(key, c); return c;
  }
  // [cách mép (dương: trong lòng đường), chỗ lún, vết bánh xe]
  at(x, z, out = [0, 0, 0]) {
    const c = this.cell(Math.floor(x / CELL), Math.floor(z / CELL)); let e = -E0, dip = 0, tr = 0;
    for (const s of c.segs) { const d = Math.sqrt(segDist2(x, z, s[0], s[1], s[2], s[3], null)), q = s[4] - d; if (q > e) e = q; if (q > 0 && s[5]) tr = Math.max(tr, track(d, s[4], s[5])); }
    for (const s of c.dips) { const d = Math.sqrt(segDist2(x, z, s[0], s[1], s[2], s[3], null)) / s[4]; if (d < 1) dip = Math.max(dip, s[5] * (1 - d * d) ** 2); }
    out[0] = Math.min(e, E0); out[1] = dip; out[2] = tr; return out;
  }
  soft(x, z) { if (this.at(x, z, this._s || (this._s = [0, 0, 0]))[0] > -0.4) return false; for (const g of this.w.green || NONE) if (x >= g.bb[0] && x <= g.bb[2] && z >= g.bb[1] && z <= g.bb[3] && pointInRing(x, z, g.p) && !g.holes.some((h) => pointInRing(x, z, h))) return true; return false; }
}
// đọc ảnh nhiễu 8 bit lặp vô tận, nội suy tuyến tính như GPU
export function tap(img, u, v, ch) { const S = img.width, d = img.data, x = u * S - 0.5, y = v * S - 0.5, ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, m = S - 1, a = ((iy & m) * S + (ix & m)) * 4 + ch, b = ((iy & m) * S + ((ix + 1) & m)) * 4 + ch, c = (((iy + 1) & m) * S + (ix & m)) * 4 + ch, e = (((iy + 1) & m) * S + ((ix + 1) & m)) * 4 + ch; return ((d[a] * (1 - fx) + d[b] * fx) * (1 - fy) + (d[c] * (1 - fx) + d[e] * fx) * fy) / 255; }
export const grain = (img, x, z) => tap(img, x * 0.045, z * 0.045, 0) * 0.6 + tap(img, x * 0.19, z * 0.19, 1) * 0.4;
export const lowland = (img, x, z) => tap(img, x * 0.023 + 0.21, z * 0.023 + 0.21, 0) * 0.65 + tap(img, x * 0.11, z * 0.11, 1) * 0.35;

export class Surface {
  constructor() { this.name = 'surface'; this.sim = null; this.cover = null; this._f = [0, 0, 0]; this._w = [0, 0]; }
  start(sim) { this.sim = sim; this.ground = new Ground(sim.g.world); }
  // chỗ này trước mưa nắng: [mái, tán]. cover: bản chép trường che phủ đã làm nhoè (engine/puddles.js), đúng cái mà mặt đất đang đọc khi vẽ
  roof(x, z) { const C = this.cover, o = this._c || (this._c = [0, 0]); if (!C) { const s = this.sim.g.fields ? this.sim.g.fields.shelter(x, z) : 0; o[0] = s === 1 ? 1 : 0; o[1] = s && s < 1 ? 1 : 0; return o; }
    const q = (x - C.x) / C.span, r = -(z - C.z) / C.span; if (Math.abs(q) > 0.49 || Math.abs(r) > 0.49) { o[0] = o[1] = 0; return o; } const N = C.n, d = C.d, u = (q + 0.5) * N - 0.5, v = (r + 0.5) * N - 0.5, ix = Math.max(0, Math.min(N - 2, Math.floor(u))), iy = Math.max(0, Math.min(N - 2, Math.floor(v))), fx = u - ix, fy = v - iy, a = (iy * N + ix) * 4;
    const m = (k) => ((d[a + k] * (1 - fx) + d[a + 4 + k] * fx) * (1 - fy) + (d[a + N * 4 + k] * (1 - fx) + d[a + N * 4 + 4 + k] * fx) * fy) / 255; const nom = 1 - (this.sim.clock.nom || 0); o[0] = clamp(m(3) * 1.5 + m(2) * 1.1, 0, 1) * nom; o[1] = m(1) * nom; return o; }
  at(x, z) {
    const W = this.sim.g.weather, s = W.soak, w = this._w; if (!s || (s[0] < 0.004 && s[2] < 0.004)) return { wet: 0, puddle: 0, mu: 0.8, edge: this.ground.at(x, z, this._f)[0] };
    const img = this.sim.g.mats && this.sim.g.mats.noise && this.sim.g.mats.noise.image, f = this.ground.at(x, z, this._f), e = f[0], dip = f[1], tr = f[2], c = this.roof(x, z), hard = e > -0.4 || !this.ground.soft(x, z) ? 1 : 0;
    wetAt(s, c[0], c[1], img ? grain(img, x, z) : 0.5, img ? lowland(img, x, z) : 0.5, e, dip, tr, hard, w); return { wet: w[0], puddle: w[1], mu: 0.8 - 0.3 * Math.min(1, w[0]), edge: e };
  }
}
