// Quen biết và tin đồn. Cả hai đều là phép tính từ mã số: ai quen ai thì hôm nào hỏi cũng ra thế, nên không phải lưu.
// Tin đồn chỉ lưu tin GỐC (việc gì, lúc nào, ai tận mắt thấy); ai nghe lại từ ai, lúc nào, sai tới đâu thì loang một lượt trên đồ thị quen biết mà ra.
// Luật hiền: tin tốt đi tối đa ba bậc, tin xấu chỉ một bậc; nghe kể thì chỉ đổi thiện cảm bằng ba phần mười tự thấy; càng xa gốc càng kể sai cho vui, không kể sai cho ác.
import { hash, clamp } from '../core/util.js';
import { CS } from '../world/data.js';
import { kin, seedOf } from './bio.js';
import { EV } from './kinds.js';

export const HOP = 3, HOP_BAD = 1, CAP = 40, HEARSAY = 0.3; // số bậc · số bậc của tin xấu · tối đa bao nhiêu người biết một tin · phần thiện cảm đổi khi chỉ nghe kể
const DAY = 1440, seeds = new Map(), seed = (id) => { let s = seeds.get(id); if (s === undefined) { if (seeds.size > 4000) seeds.clear(); seeds.set(id, (s = seedOf(id))); } return s; };
const u2 = (p, q, k) => hash(Math.imul(seed(p) ^ seed(q), 2654435761), k); // số ngẫu nhiên chung của hai người, đổi chỗ vẫn thế

export class Ties {
  constructor(life) { this.life = life; this.cache = new Map(); }
  cell(p) { const b = this.life.world.bounds; return p[0] === 's' ? [Math.floor((+p[1] / 10 - b.x0) / CS), Math.floor((+p[2] / 10 - b.z0) / CS)] : [+p[1], +p[2]]; }
  // Hai người này là gì của nhau? null: người dưng. { la, w }: vai của q đối với p và mức thân 0..1
  //   người nhà (vochong, con, bome...), 'cung' đi cùng, 'xom' láng giềng, 'quan' khách và chủ cùng quán, 'quen' quen mặt trong khu
  of(p, q) {
    if (p === q || !p || !q) return null; if (p === `${q}:m` || q === `${p}:m`) return { la: 'cung', w: 1 }; if (p.endsWith(':m') || q.endsWith(':m')) return null; // người đi cùng chỉ biết người mình đi cùng
    const P = p.split(':'), Q = q.split(':'), a = P[0], b = Q[0]; if (a === 'v' || b === 'v' || a === 'n' || b === 'n') return null;
    const A = this.cell(P), B = this.cell(Q), far = Math.abs(A[0] - B[0]) + Math.abs(A[1] - B[1]); if (far > 1) return null; const h = u2(p, q, 7);
    if (a === 'd' && b === 'd') { if (far) return h < 0.012 ? { la: 'quen', w: 0.3 } : null; const g = Math.floor(+P[3] / 3) - Math.floor(+Q[3] / 3); if (!g) { const k = kin(p).find((r) => r.id === q); return { la: k ? k.la : 'anhem', w: 0.95 }; } return Math.abs(g) === 1 && h < 0.6 ? { la: 'xom', w: 0.6 } : h < (Math.abs(g) < 8 ? 0.16 : 0.07) ? { la: 'xom', w: 0.4 } : null; } // cùng ngõ thì quen nhiều, xa dần thì thưa dần
    if (a === 's' && b === 's') return Math.hypot(P[1] - Q[1], P[2] - Q[2]) < 60 && h < 0.8 ? { la: 'quan', w: 0.6 } : null;
    if (far) return null; if (a === 's' || b === 's') return h < 0.14 ? { la: 'quan', w: 0.5 } : null; return h < 0.06 ? { la: 'quen', w: 0.3 } : null;
  }
  // những người mà người này hay gặp: [{ id, la, w }]
  contacts(p) {
    const old = this.cache.get(p); if (old) return old; const out = [], P = p.split(':'), add = (q) => { const t = this.of(p, q); if (t) out.push({ id: q, ...t }); }; if (P[0] === 'v' || p.endsWith(':m')) { if (p.endsWith(':m')) out.push({ id: p.slice(0, -2), la: 'cung', w: 1 }); return out; }
    const [cx, cz] = this.cell(P), k = cx * 1000 + cz, c = this.life.cell(cx, cz), ch = this.life.chunks && this.life.chunks.get(k); if (c) for (let i = 0; i < c.n; i++) add(`d:${cx}:${cz}:${i}`);
    if (ch && ch.venues) for (const v of ch.venues) for (const s of v.seats) add(`s:${Math.round(s.x * 10)}:${Math.round(s.z * 10)}`);
    if (c || ch) { this.cache.set(p, out); if (this.cache.size > 260) this.cache.delete(this.cache.keys().next().value); } return out;
  }
}

// Loang một tin. tin: { id, k, t (phút), w: [mã nhân chứng], j: đáng kể tới đâu 0..1, xau }. Trả về Map mã → { d: bậc, t: nghe lúc nào, tu: nghe từ ai, la }
export function spread(tin, ties) {
  const got = new Map(), Q = tin.w.map((id) => ({ id, t: tin.t, d: 0, f: 1, tu: null, la: null })), max = tin.xau ? HOP_BAD : HOP;
  while (Q.length && got.size < CAP) {
    let i = 0; for (let j = 1; j < Q.length; j++) if (Q[j].t < Q[i].t) i = j; const q = Q[i]; Q[i] = Q[Q.length - 1]; Q.pop(); if (got.has(q.id)) continue; got.set(q.id, q); if (q.d >= max) continue; // ai nghe trước thì kể trước
    for (const c of ties.contacts(q.id)) { if (got.has(c.id) || c.id === tin.who) continue; const near = c.w > 0.9, r = hash(seed(q.id) ^ Math.imul(tin.id, 7919), seed(c.id) & 0xffff); if (r > tin.j * (near ? 0.9 : 0.06 + 0.32 * c.w) * q.f) continue; Q.push({ id: c.id, d: q.d + 1, f: q.f * 0.7, tu: q.id, la: c.la, t: q.t + (near ? 120 + r * 600 : 60 + hash(seed(c.id), tin.id) * 1200) }); } // người nhà: bữa cơm tối; hàng xóm: trong ngày
  }
  return got;
}

// Lời kể theo bậc sai: 1 đúng việc nhưng quên mất là ai · 2 phóng to một nấc · 3 chỉ còn "nghe đâu". Người kể không biết "cậu xe ôm" ấy đang đứng trước mặt mình.
export const KE = {
  giup: [['Có cậu xe ôm giúp người ta một tay.', 'Some xe ôm lad lent a hand.'], ['Có cậu xe ôm bê hộ người ta cả xe hàng.', 'Some xe ôm lad unloaded a whole cart for them.'], ['Nghe đâu có đứa nào tốt bụng lắm, giúp cả dãy phố.', 'Word is there’s some kind soul helping the whole street.']],
  tra_do: [['Có người nhặt được đồ, đem trả tận tay.', 'Someone found a thing and brought it right back.'], ['Có người nhặt được cả ví tiền, trả không thiếu một đồng.', 'Someone found a whole wallet and returned every last đồng.'], ['Nghe đâu phố mình có người nhặt được vàng mà đem trả.', 'They say somebody on our street found gold and gave it back.']],
  va: [['Đầu kia có xe va đánh rầm một cái.', 'Something got hit with a bang down there.'], ['Đầu kia hai ba xe va nhau, may không ai việc gì.', 'Two or three bikes bumped down there. No one hurt, luckily.'], ['Nghe đâu đầu kia tắc cả phố vì xe va nhau.', 'They say the whole street jammed up over some bump.']],
  do: [['Có người làm đổ hàng của người ta.', 'Somebody knocked over someone’s things.'], ['Đổ cả một dãy ghế, lăn lông lốc ra đường.', 'A whole row of stools went rolling into the road.'], ['Nghe đâu đổ hết cả quán.', 'They say the entire stall came down.']],
  bat_nuoc: [['Có cậu xe ôm phóng qua vũng, bắn nước vào người ta.', 'Some xe ôm lad rode through a puddle and soaked someone.']], suyt: [['Có cậu xe ôm phóng sát sạt người ta.', 'Some xe ôm lad shot past people far too close.']], coi: [['Có cậu xe ôm bấm còi inh cả phố.', 'Some xe ôm lad kept honking down the whole street.']],
  chup: [['Có người đi chụp ảnh khắp phố mình.', 'Someone’s been taking photos all over our street.'], ['Có nhà báo về chụp ảnh phố mình.', 'A reporter came to photograph our street.'], ['Nghe đâu phố mình sắp lên tivi.', 'Word is our street will be on television.']],
  tu_tap: [['Lúc nãy có đám xúm lại xem gì ấy.', 'A bunch of folks crowded round something earlier.'], ['Lúc nãy người ta đứng xem đông lắm.', 'There was quite a crowd watching earlier.'], ['Nghe đâu đông nghịt cả phố.', 'They say the street was packed solid.']],
  het_hang: [['Hàng ấy hết sạch từ sớm.', 'That stall sold out early.'], ['Hàng ấy đắt khách, dọn từ trưa.', 'That stall’s so popular they packed up by noon.'], ['Nghe đâu phải xếp hàng mới mua được.', 'They say you have to queue for it now.']],
  bong: [['Trẻ con đá bóng ầm ầm.', 'Kids playing football, what a racket.'], ['Trẻ con đá bóng, suýt vào nồi nước dùng.', 'Kids playing football nearly landed one in the stockpot.'], ['Nghe đâu phố mình lập đội bóng.', 'Word is our street has a football team now.']],
};

export class Tin {
  constructor(sim, ties) { this.sim = sim; this.ties = ties; this.list = []; this.n = 0; this.map = new Map(); }
  // một việc đáng kể vừa có người thấy. wit: mã những người tận mắt. ct: chi tiết tuỳ loại (tên vật, tên quán)
  add(e, wit, { j = null, ct = null, line = null } = {}) {
    const K = EV[e.type], w = wit.filter((p) => p && p[0] !== 'v' && !p.endsWith(':m')).slice(0, 4), t = this.sim.clock.t; if (!w.length) return null; // khách vãng lai thấy rồi đi mất, không kể cho ai ở phố
    const same = this.list.find((q) => q.k === e.type && q.who === (e.who || null) && t - q.t < 180 && Math.hypot(q.x - e.x, q.z - e.z) < 70); if (same) { same.n++; for (const p of w) if (!same.w.includes(p) && same.w.length < 4) { same.w.push(p); this.map.delete(same.id); } return same; }
    const q = { id: ++this.n, k: e.type, who: e.who || null, x: Math.round(e.x || 0), z: Math.round(e.z || 0), t, w, n: 1, j: j ?? clamp(0.18 + (e.nho ?? K.nho) * 0.5, 0, 0.8), xau: K.v < 0, ct, line }; this.list.push(q); if (this.list.length > 24) this.map.delete(this.list.shift().id); return q;
  }
  idle() { for (const q of this.list) if (!this.map.has(q.id)) { this.got(q); return; } } // tính sẵn mỗi khung một tin, để lúc hỏi thì đã có
  got(q) { let m = this.map.get(q.id); if (!m) this.map.set(q.id, (m = spread(q, this.ties))); return m; }
  // Người này đã nghe được những gì tới giờ phút này. Trả về [{ k, tin, hop, tu, la, t, ngay, tone, line: [vi, en] | null, mine }], mới và rõ trước. hop 0 là tự thấy.
  heard(pid) {
    const T = this.sim.clock.t, day = this.sim.clock.day, out = []; for (const q of this.list) { const g = this.got(q).get(pid); if (!g || g.t > T) continue; const w = this.sim.memory.weight({ w: (0.35 + q.j) * 0.85 ** g.d, d: Math.floor(g.t / DAY), n: q.n > 2 ? 1 : 0 }); if (w < 0.12) continue; const L = KE[q.k], line = g.d ? (q.line && q.line[g.d - 1]) || (L && L[Math.min(L.length, g.d) - 1]) || null : null; out.push({ k: q.k, tin: q, hop: g.d, tu: g.tu, la: g.la, t: g.t, ngay: day - Math.floor(q.t / DAY), tone: g.d ? 'ke' : w > 0.45 ? 'ro' : 'mang', w, line, mine: q.who === 'minh' }); }
    return out.sort((a, b) => b.w - a.w);
  }
  // nghe kể về mình thì nghĩ về mình thế nào (cộng vào thiện cảm tự có): -0,3..0,3
  rep(pid) { let s = 0; const T = this.sim.clock.t; for (const q of this.list) { if (q.who !== 'minh') continue; const m = this.map.get(q.id), g = m && m.get(pid); if (g && g.d && g.t <= T) s += EV[q.k].v * HEARSAY * (1 + Math.max(0, T - g.t) / DAY) ** -0.9; } return clamp(s, -0.3, 0.3); }
  save() { return { n: this.n, l: this.list.map((q) => [q.id, q.k, q.who, q.x, q.z, Math.round(q.t), q.w, q.n, +q.j.toFixed(2), q.xau ? 1 : 0, q.ct, q.line]) }; }
  load(o) { this.n = o.n; this.map.clear(); this.list = o.l.filter((a) => EV[a[1]]).map(([id, k, who, x, z, t, w, n, j, xau, ct, line]) => ({ id, k, who, x, z, t, w, n, j, xau: !!xau, ct, line })); }
}
