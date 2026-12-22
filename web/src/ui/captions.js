// Phụ đề cho tiếng quan trọng, có hướng: "còi xe, phía sau". Nghe từ bus sự kiện và từ những tiếng main.js báo thẳng (hear).
// Hai dòng là nhiều nhất; cùng một tiếng cùng một phía thì gia hạn chứ không chồng thêm dòng.
import { T } from './i18n.js';
// loại sự kiện → khoá chữ, tầm nghe (m), giây hiện, độ gấp (lớn hơn thì được chen chỗ)
const SOUND = { coi_xe: ['cc_coi', 34, 1.8, 2], coi: ['cc_coi', 34, 1.8, 2], va: ['cc_va', 30, 2.4, 3], do: ['cc_do', 18, 2.4, 2], tau: ['cc_tau', 160, 4, 4], sam: ['cc_sam', 9999, 2.6, 1], cho_sua: ['cc_cho', 30, 2, 1], rong: ['cc_rong', 40, 3, 0], suyt: ['cc_suyt', 9, 1.6, 3], bat_nuoc: ['cc_nuoc', 6, 1.6, 1] };
const SIDE = ['cc_truoc', 'cc_phai', 'cc_sau', 'cc_trai'];
// phía so với hướng nhìn: 0 trước, 1 phải, 2 sau, 3 trái. yaw: hướng nhìn (sin, cos)
export function sideOf(dx, dz, yaw) { const f = Math.sin(yaw) * dx + Math.cos(yaw) * dz, r = -Math.cos(yaw) * dx + Math.sin(yaw) * dz; return Math.abs(f) >= Math.abs(r) ? (f >= 0 ? 0 : 2) : r > 0 ? 1 : 3; }
export class Captions {
  constructor(el) { this.el = el; this.on = false; this.rows = []; this.x = this.z = this.yaw = 0; this.quiet = new Map(); this.t = 0; }
  listen(bus) { bus.on('*', (e) => { if (SOUND[e.type] && e.who !== 'minh' && e.show !== false) this.hear(e.type, e.x, e.z); }); return this; }
  // x, z bỏ trống: tiếng ở khắp nơi (sấm)
  hear(type, x, z) {
    if (!this.on) return null; const s = SOUND[type]; if (!s) return null; let side = -1; if (x !== undefined && type !== 'sam') { const dx = x - this.x, dz = z - this.z, d = Math.hypot(dx, dz); if (d > s[1]) return null; side = d < 1.2 ? -1 : sideOf(dx, dz, this.yaw); }
    const key = `${s[0]}${side}`, old = this.rows.find((r) => r.key === key); if (old) { old.t = Math.max(old.t, s[2]); return old; }
    if ((this.quiet.get(key) || 0) > this.t) return null; // vừa báo xong: phố đông còi liên tục, đừng nháy mãi một dòng
    const r = { key, k: s[0], side, t: s[2], w: s[3] }; if (this.rows.length >= 2) { const low = this.rows[0].w <= this.rows[1].w ? 0 : 1; if (this.rows[low].w > r.w) return null; this.rows.splice(low, 1); } this.rows.push(r); this.draw(); return r;
  }
  update(dt, x, z, yaw) { this.x = x; this.z = z; this.yaw = yaw; this.t += dt; if (!this.rows.length) return; let gone = false; for (const r of this.rows) if ((r.t -= dt) <= 0) { gone = true; this.quiet.set(r.key, this.t + 2.5); } if (gone) { this.rows = this.rows.filter((r) => r.t > 0); this.draw(); } }
  text(r) { return r.side < 0 ? T(r.k) : `${T(r.k)}${T(SIDE[r.side])}`; }
  draw() { if (!this.el) return; this.el.replaceChildren(...this.rows.map((r) => { const d = document.createElement('div'), i = document.createElement('i'); i.textContent = r.side < 0 ? '•' : ['↑', '→', '↓', '←'][r.side]; d.append(i, this.text(r)); return d; })); this.el.classList.toggle('hidden', !this.rows.length); }
}
