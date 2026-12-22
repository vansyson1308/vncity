// Bus sự kiện có nguyên nhân. Mọi hệ báo cho nhau qua đây: còi xe, ghế đổ, nước bắn, một lời chào, hàng nước hết đá.
// Mỗi sự kiện biết ai gây ra (who) và sự kiện nào sinh ra nó (from), nên lần ngược được cả chuỗi: vì sao bà ấy cau mặt? vì bị nước bắn, vì xe ai chạy qua vũng.
// Bốn cái phanh chống bão sự kiện: chuỗi sâu quá MAXD thì thôi (sâu hơn người xem cũng không nối được nguyên nhân), một gốc đẻ tối đa FAMILY việc,
// cùng loại cùng chỗ trong 0,25 giây thì gộp làm một, và phần DIỄN (e.show) có ngân sách RATE việc mỗi giây. Phần SỔ (đồ đổ, nợ, trí nhớ) thì luôn chạy.
// Viết luật mới: tổng xác suất sinh việc con của một việc phải dưới 0,8, nhân thêm bus.fade(e) cho mỗi bậc; quá 1 là nổ.
import { EV } from './kinds.js';
export const MAXD = 3, FAMILY = 12, BUDGET = 12, KEEP = 160, RATE = 1.5, BURST = 6;

export class Bus {
  constructor(clock) { this.clock = clock; this.n = 0; this.log = []; this.queue = []; this.subs = new Map(); this.any = []; this.dropped = { deep: 0, family: 0, merged: 0, late: 0, mute: 0 }; this.fam = new Map(); this.tok = BURST; this.lastPlay = 0; }
  // fn(e) chạy trong pump(), không chạy ngay lúc emit: hệ nào cũng thấy cùng một trạng thái
  on(type, fn) { if (type === '*') { this.any.push(fn); return this; } for (const t of [].concat(type)) { let l = this.subs.get(t); if (!l) this.subs.set(t, (l = [])); l.push(fn); } return this; }
  // e: { x, z, who (id người gây ra, 'minh' là người chơi), to (id người chịu), mag 0..1, from (sự kiện gốc), ...tuỳ loại }. Trả về sự kiện, hoặc null nếu bị gộp hay chặn.
  emit(type, e = {}) {
    if (!EV[type]) throw new Error(`sự kiện lạ: ${type}`);
    const depth = e.from ? e.from.depth + 1 : 0; if (depth > MAXD) { this.dropped.deep++; return null; } const root = e.from ? e.from.root : this.n + 1; if (!e.moc && (this.fam.get(root) || 0) >= FAMILY) { this.dropped.family++; return null; }
    const play = this.clock.play; for (let i = this.log.length - 1; i >= 0 && play - this.log[i].play < 0.25; i--) { const q = this.log[i]; if (q.type === type && q.who === e.who && q.to === e.to && Math.abs((q.x || 0) - (e.x || 0)) + Math.abs((q.z || 0) - (e.z || 0)) < 3) { q.mag = Math.max(q.mag, e.mag ?? 1); this.dropped.merged++; return null; } }
    const ev = { mag: 1, ...e, id: ++this.n, root, mine: e.from ? e.from.mine : e.who === 'minh', show: true, type, depth, from: e.from || null, t: this.clock.t, play }; this.log.push(ev); if (this.log.length > KEEP) { let k = 0; while (k < 24 && this.log[k].moc && play - this.log[k].play < 1200) k++; const [old] = this.log.splice(k, 1); /* mốc của cơn mưa ở lại lâu hơn việc vặt, kẻo lúc tạnh không còn biết vì đâu */ for (const q of this.log) if (q.from === old) q.from = null; }
    if (!e.moc || !e.from) this.fam.set(root, (this.fam.get(root) || 0) + (e.moc ? 0 : 1)); // e.moc: mốc lớn của cả một cơn mưa (sầm trời, giọt đầu, ập xuống, tạnh), không tranh suất với những việc vặt nó sinh ra
    if (this.fam.size > 400) this.fam.delete(this.fam.keys().next().value); this.queue.push(ev); return ev;
  }
  fade(e) { return 0.6 ** e.depth; }
  pump() {
    this.tok = Math.min(BURST, this.tok + RATE * Math.max(0, this.clock.play - this.lastPlay)); this.lastPlay = this.clock.play; let n = 0; while (this.queue.length && n < BUDGET) { const e = this.queue.shift(); n++; if (this.clock.play - e.play > 2) { this.dropped.late++; continue; } if (!e.mine && e.type !== 'chuyen') { if (this.tok >= 1) this.tok--; else { e.show = false; this.dropped.mute++; } } for (const f of this.subs.get(e.type) || []) f(e); for (const f of this.any) f(e); }
    return n;
  }
  // chuỗi nguyên nhân, từ sự kiện này ngược về gốc
  chain(e) { const out = []; for (let q = e, k = 0; q && k < 12; q = q.from, k++) out.push(q); return out; }
  why(e) { return this.chain(e).map((q) => `${q.type}${q.who ? ` (${q.who})` : ''}`).join(' ← '); }
}
