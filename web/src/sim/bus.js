// Bus sự kiện có nguyên nhân. Mọi hệ báo cho nhau qua đây: còi xe, ghế đổ, nước bắn, một lời chào, hàng nước hết đá.
// Mỗi sự kiện biết ai gây ra (who) và sự kiện nào sinh ra nó (from), nên lần ngược được cả chuỗi: vì sao bà ấy cau mặt? vì bị nước bắn, vì xe ai chạy qua vũng.
// Ba cái phanh chống bão sự kiện: chuỗi sâu quá MAXD thì thôi, mỗi khung chỉ phát tối đa BUDGET việc, cùng loại cùng chỗ trong 0,25 giây thì gộp làm một.
import { EV } from './kinds.js';
export const MAXD = 5, BUDGET = 24, KEEP = 160;

export class Bus {
  constructor(clock) { this.clock = clock; this.n = 0; this.log = []; this.queue = []; this.subs = new Map(); this.any = []; this.dropped = { deep: 0, merged: 0, late: 0 }; }
  // fn(e) chạy trong pump(), không chạy ngay lúc emit: hệ nào cũng thấy cùng một trạng thái
  on(type, fn) { if (type === '*') { this.any.push(fn); return this; } for (const t of [].concat(type)) { let l = this.subs.get(t); if (!l) this.subs.set(t, (l = [])); l.push(fn); } return this; }
  // e: { x, z, who (id người gây ra, 'minh' là người chơi), to (id người chịu), mag 0..1, from (sự kiện gốc), ...tuỳ loại }. Trả về sự kiện, hoặc null nếu bị gộp hay chặn.
  emit(type, e = {}) {
    if (!EV[type]) throw new Error(`sự kiện lạ: ${type}`);
    const depth = e.from ? e.from.depth + 1 : 0; if (depth > MAXD) { this.dropped.deep++; return null; }
    const play = this.clock.play; for (let i = this.log.length - 1; i >= 0 && play - this.log[i].play < 0.25; i--) { const q = this.log[i]; if (q.type === type && q.who === e.who && q.to === e.to && Math.abs((q.x || 0) - (e.x || 0)) + Math.abs((q.z || 0) - (e.z || 0)) < 3) { q.mag = Math.max(q.mag, e.mag ?? 1); this.dropped.merged++; return null; } }
    const ev = { mag: 1, ...e, id: ++this.n, type, depth, from: e.from || null, t: this.clock.t, play }; this.log.push(ev); if (this.log.length > KEEP) { const old = this.log.shift(); for (const q of this.log) if (q.from === old) q.from = null; }
    this.queue.push(ev); return ev;
  }
  pump() {
    let n = 0; while (this.queue.length && n < BUDGET) { const e = this.queue.shift(); n++; if (this.clock.play - e.play > 2) { this.dropped.late++; continue; } for (const f of this.subs.get(e.type) || []) f(e); for (const f of this.any) f(e); }
    return n;
  }
  // chuỗi nguyên nhân, từ sự kiện này ngược về gốc
  chain(e) { const out = []; for (let q = e, k = 0; q && k < 12; q = q.from, k++) out.push(q); return out; }
  why(e) { return this.chain(e).map((q) => `${q.type}${q.who ? ` (${q.who})` : ''}`).join(' ← '); }
}
