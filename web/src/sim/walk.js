// Đường đi bộ: đồ thị vỉa hè, ngõ, lối dạo của cả bản đồ. Tìm đường ngắn bằng A* cho những chuyến vài trăm mét.
// Một lộ trình là danh sách chặng { path, dir, s0, s1 }: đi trên đường path theo chiều dir từ quãng s0 tới s1.
import { K } from '../world/data.js';
import { key } from './kinds.js';
import { segDist2 } from '../core/util.js';

// ngõ, ngách có tên: 795 đoạn, 32 km. Lối nội bộ không tên (sân cơ quan, bãi xe) thì không phải đường đi của phố
export const laNgo = (world, r) => r.name >= 0 && /^(Ngõ|Ngách|Hẻm)/.test(world.names[r.name] || '');

export class Walk {
  constructor(world) {
    this.paths = []; this.nodes = new Map(); this.grid = new Map(); this.gc = 48; this._t = [0];
    for (const r of world.roads) {
      if (r.skip || r.bridge || r.len < 3 || r.kind === K.steps || (r.kind === K.service && !laNgo(world, r))) continue;
      const p = r.p, n = p.length, a = { r, p, cum: r.cum, len: r.len, foot: r.kind >= K.service, ngo: r.kind === K.service, n0: key(p[0], p[1]), n1: key(p[n - 2], p[n - 1]), i: this.paths.length }; this.paths.push(a);
      for (const k of [a.n0, a.n1]) { let l = this.nodes.get(k); if (!l) this.nodes.set(k, (l = [])); l.push(a); }
      const b = r.bb, gc = this.gc; for (let cx = Math.floor((b[0] - 6) / gc); cx <= Math.floor((b[2] + 6) / gc); cx++) for (let cz = Math.floor((b[1] - 6) / gc); cz <= Math.floor((b[3] + 6) / gc); cz++) { const k = cx * 65537 + cz; let l = this.grid.get(k); if (!l) this.grid.set(k, (l = [])); l.push(a); }
    }
  }
  // chỗ gần nhất trên đồ thị: { path, s, d, side } (side: bên nào của tim đường, cùng dấu với lat trong actors/crowd.js)
  snap(x, z, max = 40, ok = null) {
    let best = null, bd = max * max; const gc = this.gc, t = this._t, seen = new Set();
    for (let cx = Math.floor((x - max) / gc); cx <= Math.floor((x + max) / gc); cx++) for (let cz = Math.floor((z - max) / gc); cz <= Math.floor((z + max) / gc); cz++) for (const a of this.grid.get(cx * 65537 + cz) || []) {
      if (seen.has(a) || (ok && !ok(a))) continue; seen.add(a); const p = a.p, cum = a.cum;
      for (let i = 0; i < p.length - 2; i += 2) { const d = segDist2(x, z, p[i], p[i + 1], p[i + 2], p[i + 3], t); if (d < bd) { bd = d; const L = cum[i / 2 + 1] - cum[i / 2]; best = { path: a, s: cum[i / 2] + t[0] * L, side: (x - p[i]) * -(p[i + 3] - p[i + 1]) + (z - p[i + 1]) * (p[i + 2] - p[i]) >= 0 ? 1 : -1, d: 0 }; } }
    }
    if (best) best.d = Math.sqrt(bd); return best;
  }
  // A* từ a tới b (kết quả của snap). max: bỏ cuộc khi dài quá (m). Trả về { legs, len } hoặc null.
  route(a, b, max = 1200) {
    if (!a || !b) return null; if (a.path === b.path) { const dir = b.s >= a.s ? 1 : -1; return { legs: [{ path: a.path, dir, s0: a.s, s1: b.s }], len: Math.abs(b.s - a.s) }; }
    const bp = b.path.p, ex = bp[0], ez = bp[1], end = (k) => (k === b.path.n0 ? b.s : k === b.path.n1 ? b.path.len - b.s : -1), pos = (e, k) => (k === e.n0 ? [e.p[0], e.p[1]] : [e.p[e.p.length - 2], e.p[e.p.length - 1]]);
    const open = [], G = new Map(), from = new Map(), h = (q) => Math.max(0, Math.hypot(q[0] - ex, q[1] - ez) - b.path.len);
    const push = (k, g, e, dir, prev, q) => { if (g > max || g >= (G.get(k) ?? 1e9)) return; G.set(k, g); from.set(k, { e, dir, prev }); open.push([g + h(q), g, k]); let i = open.length - 1; while (i > 0) { const j = (i - 1) >> 1; if (open[j][0] <= open[i][0]) break; [open[j], open[i]] = [open[i], open[j]]; i = j; } };
    const pop = () => { const top = open[0], last = open.pop(); if (open.length) { open[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < open.length && open[l][0] < open[m][0]) m = l; if (r < open.length && open[r][0] < open[m][0]) m = r; if (m === i) break; [open[m], open[i]] = [open[i], open[m]]; i = m; } } return top; };
    push(a.path.n0, a.s, a.path, -1, null, pos(a.path, a.path.n0)); push(a.path.n1, a.path.len - a.s, a.path, 1, null, pos(a.path, a.path.n1));
    let best = null, bl = max; for (let guard = 0; open.length && guard < 900; guard++) {
      const [f, g, k] = pop(); if (f >= bl) break; if (g > (G.get(k) ?? 1e9)) continue;
      const w = end(k); if (w >= 0 && g + w < bl) { bl = g + w; best = k; }
      for (const e of this.nodes.get(k) || []) { if (e === b.path) continue; const dir = e.n0 === k ? 1 : -1, to = dir > 0 ? e.n1 : e.n0; if (to !== k) push(to, g + e.len * (e.foot || e.r.closed ? 0.9 : 1), e, dir, k, pos(e, to)); }
    }
    if (best === null) return null;
    const legs = []; for (let k = best; k !== null;) { const q = from.get(k); if (q.prev === null) { legs.push({ path: a.path, dir: q.dir, s0: a.s, s1: q.dir > 0 ? a.path.len : 0 }); break; } legs.push({ path: q.e, dir: q.dir, s0: q.dir > 0 ? 0 : q.e.len, s1: q.dir > 0 ? q.e.len : 0 }); k = q.prev; if (legs.length > 80) return null; }
    legs.reverse(); const d0 = best === b.path.n0; legs.push({ path: b.path, dir: d0 ? 1 : -1, s0: d0 ? 0 : b.path.len, s1: b.s });
    let len = 0; for (const l of legs) len += Math.abs(l.s1 - l.s0); return { legs, len };
  }
  // điểm trên một đường tại quãng s: ghi [x, z, tx, tz] vào out
  at(path, s, out) { const p = path.p, cum = path.cum; let i = 0; while (i < cum.length - 2 && cum[i + 1] < s) i++; const L = cum[i + 1] - cum[i] || 1, t = Math.min(1, Math.max(0, (s - cum[i]) / L)); out[0] = p[i * 2] + (p[i * 2 + 2] - p[i * 2]) * t; out[1] = p[i * 2 + 1] + (p[i * 2 + 3] - p[i * 2 + 1]) * t; out[2] = (p[i * 2 + 2] - p[i * 2]) / L; out[3] = (p[i * 2 + 3] - p[i * 2 + 1]) / L; return out; }
}
