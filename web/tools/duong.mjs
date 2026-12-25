// Đường đi bộ trên lưới 0,5 m, dùng đúng chỗ đứng được của game (reach_check.mjs). Các bài kiểm dùng chung.
import { nav, standable, roomy } from './reach_check.mjs';
// ----- đường đi bộ ngắn nhất trên lưới 0,5 m, để hỏi "đi tới thì thấy gì, nhận dấu ở đâu" -----
export function duong([x0, z0], [x1, z1], S = 0.5, xa = 260, rong = 0) {
  const k = (i, j) => i * 100003 + j, gi = (v) => Math.round(v / S), A = [gi(x0), gi(z0)], B = [gi(x1), gi(z1)], from = new Map([[k(...A), null]]); let Q = [[...A]], end = null;
  while (Q.length && !end) { const N = []; for (const [i, j] of Q) { if (Math.abs(i - B[0]) <= 1 && Math.abs(j - B[1]) <= 1) { end = [i, j]; break; } for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const u = i + a, v = j + b, q = k(u, v); if (from.has(q) || Math.hypot(u * S - x0, v * S - z0) > xa || !standable(u * S, v * S) || (rong && !roomy(u * S, v * S, rong))) continue; from.set(q, [i, j]); N.push([u, v]); } } Q = N; }
  if (!end) return null; const out = [[x1, z1]]; for (let p = end; p; p = from.get(k(...p))) out.unshift([p[0] * S, p[1] * S]); return out;
}
export const thay = (x, z, gx, gz) => { const d = Math.hypot(gx - x, gz - z); return d < 0.6 || nav.raycast(x, z, (gx - x) / d, (gz - z) / d, d, 1.6) >= d - 0.05; };
// bỏ bớt điểm: đi thẳng được giữa hai điểm (hành lang rộng r) thì không cần điểm ở giữa. Người chơi cũng đi như thế
export function gon(P, r = 0.35) { const out = [P[0]]; let i = 0; while (i < P.length - 1) { let j = Math.min(P.length - 1, i + 60); for (; j > i + 1; j--) { const [ax, az] = P[i], [bx, bz] = P[j], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 0.25), nx = -(bz - az) / L, nz = (bx - ax) / L; let ok = true; for (let k = 0; k <= n && ok; k++) for (const s of [-r, 0, r]) if (!standable(ax + ((bx - ax) * k) / n + nx * s, az + ((bz - az) * k) / n + nz * s)) { ok = false; break; } if (ok) break; } out.push(P[j]); i = j; } return out; }
