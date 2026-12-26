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
// Như `duong` nhưng dò có hướng về đích (A*, bước chéo tính 1 như trên), cho chặng dài vài trăm mét: cùng số bước ngắn nhất, nhanh hơn nhiều lần.
export function duongXa([x0, z0], [x1, z1], S = 0.5, xa = 400, rong = 0) {
  const gi = (v) => Math.round(v / S), k = (i, j) => i * 100003 + j, A = [gi(x0), gi(z0)], B = [gi(x1), gi(z1)], h = (i, j) => Math.max(Math.abs(i - B[0]), Math.abs(j - B[1])), G = new Map([[k(...A), 0]]), from = new Map([[k(...A), null]]), hang = [], nho = new Map();
  const dung = (i, j) => { const q = k(i, j); let v = nho.get(q); if (v === undefined) nho.set(q, (v = Math.hypot(i * S - x0, j * S - z0) <= xa && standable(i * S, j * S) && (!rong || roomy(i * S, j * S, rong)))); return v; }, them = (f, o) => (hang[f] ||= []).push(o);
  them(h(...A), A); let end = null;
  for (let f = 0; f < hang.length && !end; f++) while (hang[f] && hang[f].length) { const [i, j] = hang[f].pop(), g = G.get(k(i, j)); if (g + h(i, j) < f) continue; if (h(i, j) <= 1) { end = [i, j]; break; }
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const u = i + a, v = j + b, q = k(u, v); if (g + 1 >= (G.get(q) ?? 1e9) || !dung(u, v)) continue; G.set(q, g + 1); from.set(q, [i, j]); them(g + 1 + h(u, v), [u, v]); } }
  if (!end) return null; const out = [[x1, z1]]; for (let p = end; p; p = from.get(k(...p))) out.unshift([p[0] * S, p[1] * S]); return out;
}
