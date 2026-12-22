// Mặt đường không phẳng: nắp cống, song chắn rác, miếng vá, ổ gà, vạch sơn. NGUỒN CHUNG cho bên vẽ và bên lái: cùng một con đường thì cùng một chỗ, lần nào cũng thế.
// Bên vẽ (world/gen/ground.js) gọi roadMarks(r) rồi dán hình; bên lái (actors/bike-ride.js) hỏi Holes.height, Holes.mark. Không three.js, không phụ thuộc hệ nào khác.
//
// CÔNG THỨC (r.i: số thứ tự đường trong world.roads; hash: core/util.js; s: quãng dọc đường, lat: lệch phải tim đường, mét)
//   bỏ qua đường xe không chạy, cầu nâng, ngắn dưới 16 m, hẹp dưới 3 m
//   mốc thứ k: s(0) = 9 + 12·hash(i, 81);  s(k+1) = s(k) + 15 + 17·hash(i + 7k, 82);  dừng khi s ≥ len − 8
//   h = hash(17i + k, 83), w = hash(17i + k, 84), tuổi = hash(17i + k, 85), room = w_đường/2 − 0,5
//   h < 0,30        nắp cống tròn, nửa cạnh 0,42 (gang bán kính 0,36), lat = (w − 0,5)·min(3; 0,4·w_đường)
//   0,30 ≤ h < 0,72 miếng vá, nửa dài 0,7 + 2,2w, nửa rộng hw = 0,45 + 0,8·hash(i + k, 86), lat = (hash(i + k, 87) − 0,5)·2·max(0; room − hw − 0,4), chỉ khi room > hw + 0,2
//   0,72 ≤ h < 0,84 vệt đào cáp, nửa dài 5 + 7w, nửa rộng 0,38, lat = ±max(0; room − 1,1), dấu theo hash(i + k, 88) < 0,5, đường dài hơn 40 m và thẳng
//   h ≥ 0,84        trống bên hình miếng vá; bên này đặt Ổ GÀ khi hash(i + k, 101) < 0,75 và phố từ hạng tertiary trở xuống (phố lớn được vá kịp): nửa dài 0,22 + 0,2w, nửa rộng 0,17 + 0,16·hash(i + k, 102), lat = ±(0,25 + 0,55·hash(i + k, 107))·room, dấu theo hash(i + k, 104) < 0,5, sâu 0,025 + 0,03·hash(i + k, 103)
//   song chắn rác: mỗi bên s = 13 + 14·hash(i, 90 ± 1) + 27k, nửa dài 0,46, nửa rộng 0,17, lat = ±(w_đường/2 − 0,19)
//   mọi thứ trừ nắp cống phải cách đường khác: không có lòng đường nào khác trong w_đường/2 + 4 m
// Năm dòng đầu và song chắn rác trùng từng số với streetMarks của bên vẽ (đọc mã bên ấy ngày viết tệp này); độ cao và ổ gà là phần thêm ở đây.
// Độ cao (m, âm là lún): nắp cống 70% lún 0,8 tới 2,6 cm, còn lại đội 0,5 tới 1,3 cm · miếng vá mới (tuổi thấp) gồ 0,8 cm, cũ thì lún tới 1,2 cm · vệt đào lún 1 cm · song chắn rác lún 1,5 cm
import { hash } from '../core/util.js';
import { K, F_ONEWAY, alongAt } from './data.js';
import { dipAt } from '../actors/bike-dyn.js';

export const MARK = { cong: 'cong', va: 'va', dao: 'dao', oga: 'oga', song: 'song' };
const _o = [0, 0, 0, 0, 0];

// clear(x, z, r): chỗ ấy có vướng lòng đường khác không (bên vẽ dùng ctx.nearestRoad, bên lái dùng nav.nearestRoad). Trả về [{ k, x, z, dx, dz, hl, hw, h, age }], (dx, dz) là hướng dọc phố.
export function roadMarks(r, clear) {
  const out = []; if (!r.veh || r.skip || r.elev || r.len < 16 || r.w < 3) return out; const o = _o; o[4] = 0;
  const put = (k, s, lat, hl, hw, h, age = 0) => { alongAt(r, s, o); const x = o[0] - o[3] * lat, z = o[1] + o[2] * lat; if (k !== 'cong' && !clear(x, z, r)) return; out.push({ k, x, z, dx: o[2], dz: o[3], hl, hw, h, age, r: r.i }); };
  for (let s = 9 + hash(r.i, 81) * 12, k = 0; s < r.len - 8; s += 15 + hash(r.i + k * 7, 82) * 17, k++) {
    const h = hash(r.i * 17 + k, 83), w = hash(r.i * 17 + k, 84), age = hash(r.i * 17 + k, 85), room = r.w / 2 - 0.5, q = r.i + k;
    if (h < 0.3) put('cong', s, (w - 0.5) * Math.min(3, r.w * 0.4), 0.42, 0.42, hash(q, 105) < 0.7 ? -(0.008 + 0.018 * hash(q, 106)) : 0.005 + 0.008 * hash(q, 106));
    else if (h < 0.72) { const hw = 0.45 + hash(q, 86) * 0.8; if (room > hw + 0.2) put('va', s, (hash(q, 87) - 0.5) * 2 * Math.max(0, room - hw - 0.4), 0.7 + w * 2.2, hw, 0.008 - 0.02 * age, age); }
    else if (h < 0.84) { if (r.len > 40) { const hl = 5 + w * 7; alongAt(r, Math.max(0, s - hl), o); const ax = o[2], az = o[3]; alongAt(r, Math.min(r.len, s + hl), o); if (ax * o[2] + az * o[3] > 0.9995) put('dao', s, (hash(q, 88) < 0.5 ? -1 : 1) * Math.max(0, room - 1.1), hl, 0.38, -0.01, age); } }
    else if (hash(q, 101) < 0.75 && r.kind >= K.tertiary) put('oga', s, (hash(q, 104) < 0.5 ? -1 : 1) * (0.25 + 0.55 * hash(q, 107)) * room, 0.22 + 0.2 * w, 0.17 + 0.16 * hash(q, 102), -(0.025 + 0.03 * hash(q, 103)));
  }
  for (const side of [-1, 1]) for (let s = 13 + hash(r.i, 90 + side) * 14; s < r.len - 9; s += 27) put('song', s, side * (r.w / 2 - 0.19), 0.46, 0.17, -0.015);
  return out;
}

const CELL = 24;
export class Holes {
  constructor(nav) { this.nav = nav; this.w = nav.world; this.cells = new Map(); this.byRoad = new Map(); this.nodes = null; this.clear = (x, z, r) => !nav.nearestRoad(x, z, r.w / 2 + 4, (q) => q !== r && q.veh && !q.skip && !q.elev); }
  road(r) { let l = this.byRoad.get(r.i); if (!l) { this.byRoad.set(r.i, (l = roadMarks(r, this.clear))); if (this.byRoad.size > 400) this.byRoad.delete(this.byRoad.keys().next().value); } return l; }
  // vết của ô 24 m chứa (x, z), kể cả vết thò sang từ ô bên
  cell(x, z) {
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), key = cx * 65537 + cz; let c = this.cells.get(key); if (c) return c; c = []; const x0 = cx * CELL, z0 = cz * CELL, seen = new Set(), N = this.nav, gc = N.gc;
    for (let gx = Math.floor((x0 - 12) / gc); gx <= Math.floor((x0 + CELL + 12) / gc); gx++) for (let gz = Math.floor((z0 - 12) / gc); gz <= Math.floor((z0 + CELL + 12) / gc); gz++) { const l = N.grid.get(gx * 65537 + gz); if (l) for (let i = 0; i < l.length; i += 2) seen.add(l[i]); }
    for (const r of seen) for (const m of this.road(r)) { const ex = Math.abs(m.dx) * m.hl + Math.abs(m.dz) * m.hw + 0.4, ez = Math.abs(m.dz) * m.hl + Math.abs(m.dx) * m.hw + 0.4; if (m.x + ex > x0 && m.x - ex < x0 + CELL && m.z + ez > z0 && m.z - ez < z0 + CELL) c.push(m); }
    this.cells.set(key, c); if (this.cells.size > 300) this.cells.delete(this.cells.keys().next().value); return c;
  }
  // vết ngay dưới (x, z), hoặc null
  mark(x, z) { for (const m of this.cell(x, z)) { const u = (x - m.x) * m.dx + (z - m.z) * m.dz, w = (z - m.z) * m.dx - (x - m.x) * m.dz; if (m.k === 'cong' ? u * u + w * w < 0.13 : Math.abs(u) < m.hl && Math.abs(w) < m.hw) return m; } return null; }
  // Trục bánh xe lên xuống bao nhiêu khi lăn qua (x, z) (m, so với mặt đường phẳng). Gồ thì leo dốc 12 cm, lún thì tụt theo cung bánh.
  height(x, z) {
    let y = 0; for (const m of this.cell(x, z)) {
      const u = (x - m.x) * m.dx + (z - m.z) * m.dz, w = Math.abs((z - m.z) * m.dx - (x - m.x) * m.dz); let hl = m.hl; if (m.k === 'cong') { if (w > 0.36) continue; hl = Math.sqrt(0.1296 - w * w); } else if (w > m.hw + 0.02 || Math.abs(u) > hl) continue;
      const e = m.k === 'cong' ? 1 : Math.min(1, (m.hw + 0.02 - w) / 0.05), h = m.h < 0 ? dipAt(u, hl, -m.h) : m.h * Math.min(1, Math.max(0, hl - Math.abs(u)) / 0.12); if (Math.abs(h) > Math.abs(y)) y = h * e;
    } return y;
  }

  // ----- vạch sơn, cùng luật với gen/ground.js: vạch dọc đứt 3 m hở 6 m, vạch người đi bộ ở đầu đoạn có nút giao -----
  node(x, z) {
    if (!this.nodes) { this.nodes = new Map(); for (const r of this.w.roads) { if (!r.veh || r.skip) continue; for (const e of [0, r.p.length - 2]) { const k = this.key(r.p[e], r.p[e + 1]); let n = this.nodes.get(k); if (!n) this.nodes.set(k, (n = { major: 0, maxW: 0 })); if (r.kind <= K.residential) n.major++; n.maxW = Math.max(n.maxW, r.w); } } }
    return this.nodes.get(this.key(x, z));
  }
  key(x, z) { return Math.round(x * 10) * 100003 + Math.round(z * 10); }
  // r, s, lat: con đường đang chạy, quãng dọc, lệch tim đường (nav.nearestRoad cho sẵn). Trả về 'vach' | 'nguavan' | null
  paint(r, s, lat) {
    if (!r.veh || r.kind > K.tertiary || r.w < 6.5 || r.len < 14) return null; let j = r._son; if (!j) { const p = r.p, a = this.node(p[0], p[1]), b = this.node(p[p.length - 2], p[p.length - 1]); j = r._son = [a && a.major >= 3 && !r.elev ? Math.max(5, a.maxW * 0.55) : 0, b && b.major >= 3 && !r.elev ? Math.max(5, b.maxW * 0.55) : 0]; }
    if (r.len >= 2 * j[0] + 16 && j[0] && Math.abs(s - j[0] - 2.6) < 1.4 || r.len >= 2 * j[1] + 16 && j[1] && Math.abs(s - r.len + j[1] + 2.6) < 1.4) { const q = (((lat + r.w / 2 - 0.55) % 0.95) + 0.95) % 0.95; return Math.min(q, 0.95 - q) < 0.24 && Math.abs(lat) < r.w / 2 - 0.3 ? 'nguavan' : null; }
    if (s < j[0] + 9 || s > r.len - j[1] - 9) return null; const d = Math.abs(((s + 4.5) % 9) - 4.5); if (d > 1.5) return null; if (!(r.flags & F_ONEWAY)) return Math.abs(lat) < 0.09 ? 'vach' : null;
    const n = Math.max(1, Math.round(r.w / 3.4)); for (let l = 1; l < n; l++) if (Math.abs(lat + r.w / 2 - (r.w * l) / n) < 0.09) return 'vach'; return null;
  }
}
