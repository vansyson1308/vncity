// Chọn một việc để mời: nhìn vào đâu thì mời việc ấy. Thuần số, không phụ thuộc giao diện, thử bằng Node (tools/ui_check.mjs).
// Một lời mời: { text, act(sim), d, pri, at?: { x, y, z }, hold?: giây phải giữ, id?, kind? }. pri nên nằm trong 0..5; lớn hơn thì bị nén lại, không đè được hướng nhìn.
//   tier (chỉ vỏ game dùng): truyện 4, cuốc xe 3, món ăn 2, hệ sống 0, quán trà cũ -1, xe của mình -2. Khác bậc thì bậc cao thắng, trong bậc thì chấm điểm.
// Giữ ổn định: việc đang mời chỉ nhường chỗ khi việc khác hơn STAY điểm liền WAIT khung, hoặc hơn hẳn SURE điểm; người chơi tự đổi bằng Q thì giữ tới khi việc ấy hết hoặc họ quay lưng bước đi.
export const STAY = 0.55, SURE = 1.6, WAIT = 8, LEAVE = 2.2;
const sat = (p) => (p > 0 ? (p * 6) / (6 + p) : p);
export const offerKey = (o) => o.id ?? o.text;
export const spot = (o) => o.at || (o.x !== undefined && o.z !== undefined ? o : null);

export class Picker {
  constructor() { this.key = null; this.hand = null; this.hx = 0; this.hz = 0; this.order = []; this.now = null; this.up = null; this.n = 0; }
  // v: { x, z, yaw (hướng nhìn: sin, cos), face (hướng người đang quay mặt) }
  score(o, v) {
    const p = spot(o), d = o.d ?? (p ? Math.hypot(p.x - v.x, p.z - v.z) : 1.5); let s = (o.tier || 0) * 100 + sat(o.pri || 0) - d * 0.55;
    if (p) { const a = Math.atan2(p.x - v.x, p.z - v.z), off = (y) => Math.abs(Math.atan2(Math.sin(a - y), Math.cos(a - y))), w = Math.min(off(v.yaw), off(v.face ?? v.yaw) + 0.25), near = Math.min(1, Math.hypot(p.x - v.x, p.z - v.z) / 1.1); o.w = w; s -= near * (w < 0.3 ? 0 : (w - 0.3) * 1.9); } else { o.w = 0; s -= 0.35; }
    // truyện, cuốc xe, món ăn chỉ được ưu tiên tuyệt đối khi mình đang quay về phía ấy; đang đứng trước mặt người khác thì người trước mặt được mời trước
    if (o.tier > 0 && p && o.w > 1 && Math.hypot(p.x - v.x, p.z - v.z) > 1) s -= o.tier * 100;
    return s;
  }
  choose(list, v) {
    const L = this.order; L.length = 0; for (const o of list) { if (!o || !o.text || !o.act) continue; o.s = this.score(o, v); L.push(o); }
    if (L.length > 1) L.sort((a, b) => b.s - a.s || (offerKey(a) < offerKey(b) ? -1 : 1)); if (!L.length) { this.key = this.hand = null; return (this.now = null); }
    if (this.hand !== null) { const o = L.find((q) => offerKey(q) === this.hand); if (o && Math.hypot(v.x - this.hx, v.z - this.hz) < LEAVE + 1 && !(o.w > 1.9 && Math.hypot(v.x - this.hx, v.z - this.hz) > 0.8)) { this.key = this.hand; return (this.now = o); } this.hand = null; }
    let best = L[0]; if (this.key !== null && offerKey(best) !== this.key) { const cur = L.find((q) => offerKey(q) === this.key); if (cur) { const k = offerKey(best), m = best.s - cur.s; if (m < STAY) { best = cur; this.up = null; } else if (m < SURE) { if (this.up !== k) { this.up = k; this.n = 0; } if (++this.n < WAIT) best = cur; } } }
    this.key = offerKey(best); return (this.now = best);
  }
  // người chơi đổi sang việc khác (Q, vuốt nhãn, chạm thẳng vào vật)
  next(v, step = 1) { const L = this.order; if (L.length < 2) return this.now; const i = L.indexOf(this.now); return this.take(L[(i + step + L.length) % L.length], v); }
  take(o, v) { this.hand = this.key = offerKey(o); this.hx = v.x; this.hz = v.z; return (this.now = o); }
  other() { const L = this.order; if (L.length < 2 || !this.now) return null; return L[(L.indexOf(this.now) + 1) % L.length]; }
}
