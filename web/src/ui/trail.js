// Đường mình đã đi và chỗ hay gặp người quen: hai thứ bản đồ lớn cần mà không hệ nào giữ. Là một hệ của phần sống nên lưu, xoá chung một chỗ (sim/memory.js, LifeSave).
// pin: chỗ người chơi ghim trên bản đồ. Đường đi: mỗi STEP mét một điểm; nhảy cóc (xe ôm chở, vào lại game) thì đứt đoạn. Quá CAP điểm thì bỏ bớt mỗi hai điểm ở nửa cũ, đoạn mới vẫn mịn.
export const STEP = 14, CAP = 1600, JUMP = 60;
export class Trail {
  constructor() { this.name = 'duongdi'; this.p = []; this.haunt = new Map(); this.t = 0; this.pin = null; } // p: [x, z, đứt?] nối phẳng
  start(sim) { this.sim = sim; }
  add(x, z) {
    const p = this.p, n = p.length; x = Math.round(x); z = Math.round(z); if (n) { const d = Math.hypot(x - p[n - 3], z - p[n - 2]); if (d < STEP) return false; p.push(x, z, d > JUMP ? 1 : 0); } else p.push(x, z, 1);
    if (p.length > CAP * 3) { const half = (CAP * 3) >> 1, q = []; for (let i = 0; i < half; i += 3) if (p[i + 2] || (i / 3) % 2 === 0 || p[i + 5]) q.push(p[i], p[i + 1], p[i + 2]); this.p = q.concat(p.slice(half - (half % 3))); } return true;
  }
  // người quen (mức 1 trở lên) đang ở gần: nhớ chỗ, giờ. Chỗ mới kéo dần chỗ cũ về phía nó
  see(pid, x, z, h) { let q = this.haunt.get(pid); if (!q) { if (this.haunt.size > 60) this.haunt.delete(this.haunt.keys().next().value); this.haunt.set(pid, (q = [Math.round(x), Math.round(z), 1, h])); } else if (Math.hypot(q[0] - x, q[1] - z) > 90) { q[0] = Math.round(x); q[1] = Math.round(z); q[2] = 1; q[3] = h; } else { q[2]++; const k = Math.max(0.15, 1 / q[2]); q[0] = Math.round(q[0] + (x - q[0]) * k); q[1] = Math.round(q[1] + (z - q[1]) * k); q[3] = h; } return q; }
  update(dt, sim) {
    if ((this.t -= dt) > 0) return; this.t = 0.8; const P = sim.g.player.pos, S = sim.g.story; if (S && S.busy) return; this.add(P.x, P.z);
    for (const a of sim.g.crowd.all) if (a.pid && a.b && !a.gone && Math.abs(a.x - P.x) < 9 && Math.abs(a.z - P.z) < 9 && sim.memory.level(a.pid) >= 1) this.see(a.pid, a.x, a.z, +sim.clock.h.toFixed(1));
  }
  save() { const o = []; let x = 0, z = 0; for (let i = 0; i < this.p.length; i += 3) { o.push(this.p[i] - x, this.p[i + 1] - z, this.p[i + 2]); x = this.p[i]; z = this.p[i + 1]; } return { d: o.join(' '), n: [...this.haunt].map(([k, v]) => [k, ...v]), g: this.pin }; }
  load(v) { this.p = []; this.haunt.clear(); this.pin = v.g && Number.isFinite(v.g.x + v.g.z) && v.g.name ? v.g : null; let x = 0, z = 0; const a = String(v.d || '').split(' ').map(Number); for (let i = 0; i + 2 < a.length; i += 3) { if (!Number.isFinite(a[i] + a[i + 1])) break; x += a[i]; z += a[i + 1]; this.p.push(x, z, a[i + 2] ? 1 : 0); } for (const [k, ...q] of v.n || []) this.haunt.set(k, q); }
  reset() { this.p = []; this.haunt.clear(); this.pin = null; }
}
