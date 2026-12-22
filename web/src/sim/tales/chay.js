// Trình chạy chuyện phố: thuần dữ liệu, không three.js, không DOM, không ngẫu nhiên. Chỗ gọi đưa vào ctx, nhận về việc cần làm:
//   { noi: dòng thoại, cho?: lựa chọn } | { den: chỗ, nhac, mang, theo, toc } | { viec: giây, lam, kieu } | { het: kết }
// ctx: { day, h, dow, month, rain, over, wx, story: { ch, busy }, x, z, flags: Set, events: Set, tien: tiền trong ví, theo: người đi cùng đã tới nơi, toi: đã vào khoảng hè dàn cảnh, gan: đang đứng cạnh việc }
export const XA = 60, XA_GIAY = 8, NHAY_GIO = 1.5; // bỏ đi xa hơn 60 m quá 8 giây, hoặc tua quá 1,5 giờ: chuyện tự khép
export const hop = (k, c) => { // phép điều kiện; tên trường trùng game/schemas/common.schema.json#condition
  if (!k) return true; const [a, b] = k.hours || [0, 24];
  if (k.hours && !(a <= b ? c.h >= a && c.h <= b : c.h >= a || c.h <= b)) return false;
  if (k.dow && !k.dow.includes(c.dow)) return false; if (k.months && !k.months.includes(Math.floor(c.month))) return false;
  if (k.weather && !k.weather.includes(c.wx)) return false; if (k.rain_max !== undefined && c.rain > k.rain_max) return false;
  if (k.over_min && !(c.over >= k.over_min)) return false; if (k.story_min && c.story.ch < k.story_min) return false;
  return !(k.flags || []).some((f) => !c.flags.has(f)) && !(k.not_flags || []).some((f) => c.flags.has(f)) && !(k.events_active || []).some((e) => !c.events.has(e));
};
const gio = (c) => c.day * 24 + c.h;
export class ChuyenPho {
  // S: { v: 1, xong: { id: [kết, ngày (có phần lẻ), cờ...] }, loi: { khoá: 1 }, dang: null | [id, bước, ngày] }. Tắt máy giữa chừng thì chuyện khép như bỏ đi.
  constructor(ds, luu) {
    this.ds = ds; this.by = Object.fromEntries(ds.map((t) => [t.id, t])); this.S = luu && luu.xong ? luu : { v: 1, xong: {}, loi: {}, dang: null }; this.co = new Set(); this.T = null; this.B = null; this.xa = 0;
    if (this.S.dang) { const [id, b, d] = this.S.dang, T = this.by[id]; if (T) this.ket(this.loiRa(T, b), { day: Math.floor(d), h: (d % 1) * 24 }, id); else this.S.dang = null; }
  }
  loiRa(T, b) { return (T.buoc[b] && T.buoc[b].xa) || T.cat.xa; } // bỏ ngang ở bước b thì sang bước nào
  da(id, sau, ket, c) { const x = this.S.xong[id]; return !!x && (!ket || ket.includes(x[0])) && gio(c) / 24 - x[1] >= sau; }
  // chuyện id có mở được không; bỏ qua giờ giấc (som) thì chỉ xét nhân quả
  duoc(t, c, som = false) { const x = this.S.xong[t.id]; if (t.tay || (x && !(t.lai && t.lai[1].includes(x[0]) && gio(c) / 24 - x[1] >= t.lai[0]))) return false; if (t.khi.mot && !t.khi.mot.some(([id, s, k]) => this.da(id, s, k, c))) return false; return som || hop(t.khi, c); }
  mo(c) { return this.T || c.story.busy ? [] : this.ds.filter((t) => this.duoc(t, c)); }
  // cờ cũ đọc được trong mọi chuyện: 'id:kết' của các chuyện đã xong, và 'ngay0..2' để câu mở đầu đổi theo ngày
  nho(c) { const o = [`ngay${c.day % 3}`]; for (const id in this.S.xong) o.push(`${id}:${this.S.xong[id][0]}`); return new Set(o); }
  batdau(id, c) { this.T = this.by[id]; this.cu = this.nho(c); this.co = new Set(); this.h0 = gio(c); this.xa = 0; this.S.dang = [id, this.T.bat, gio(c) / 24]; return this.vao(this.T.bat, c); }
  nghe(l) { const x = l[3], co = (f) => this.co.has(f) || this.cu.has(f); return !x || ((!x.neu || co(x.neu)) && (!x.khong || !co(x.khong))); }
  vao(b, c) { this.b = b; this.B = this.T.buoc[b]; this.i = 0; this.vt = 0; if (this.S.dang) this.S.dang[1] = b; this.L = (this.B.say || []).filter((l) => this.nghe(l)); if (!this.L.length && !this.B.cho && !this.B.den && !this.B.viec) return this.qua(c); return this.xem(); }
  xem() { const B = this.B; if (B.viec) return { viec: B.viec, lam: B.lam, kieu: B.kieu, tua: B.tua }; if (B.den && !this.L.length) return { den: B.den, cho_dien: this.T.cho_dien[B.den], nhac: B.nhac, theo: B.theo, mang: B.mang, toc: B.toc, doc: B.doc, xoc: B.xoc }; const l = this.L[this.i]; return l ? { noi: l, cho: this.i === this.L.length - 1 ? B.cho : null } : { cho: B.cho }; }
  tiep(c) { if (this.i < this.L.length - 1) { this.i++; return this.xem(); } if (this.B.cho) return this.xem(); return this.qua(c); }
  // trả về thêm tien: số tiền thật sự đổi (thiếu thì đưa hết những gì có, đặt cờ thieu)
  chon(k, c) { const q = this.B.cho[k] || this.B.cho[0], e = q[3] || {}; let tien = e.tien || 0; for (const f in e) if (f !== 'tien') this.co.add(f); if (tien < 0 && c.tien !== undefined && c.tien + tien < 0) { tien = -Math.max(0, c.tien); this.co.add('thieu'); } const v = this.vao(q[2], c); if (tien) v.tien = (v.tien || 0) + tien; return v; }
  qua(c) { const B = this.B, v = B.end ? this.ket(this.b, c) : this.vao(B.next, c); if (B.tien) v.tien = (v.tien || 0) + B.tien; return v; }
  ket(b, c, id = this.T.id) { const T = this.by[id]; let B = T.buoc[b], n = 0; while (B && !B.end && n++ < 40) B = T.buoc[B.next || (B.cho && B.cho[0][2])]; this.S.xong[id] = [B.end, +(gio(c) / 24).toFixed(3), ...this.co]; if (T.lai) T.loi.forEach((_, i) => delete this.S.loi[id + i]); this.S.dang = null; this.T = null; this.B = null; return { het: B.end, id }; }
  bo(c) { return this.T ? this.ket(this.loiRa(this.T, this.b), c) : null; }
  nhip(dt, c) { // gọi vài lần mỗi giây; trả về bước mới nếu có gì đổi
    if (!this.T || c.story.busy) return null; const B = this.B, T = this.T, P = T.cho_dien;
    if (B.viec && c.gan !== false && (this.vt += dt) >= B.viec) return this.qua(c);
    if (B.den) { const p = P[B.den]; if ((c.toi || Math.hypot(c.x - p[1], c.z - p[2]) < 7) && (!B.theo || c.theo !== false)) return this.qua(c); }
    let d = 1e9; for (const k in P) d = Math.min(d, Math.hypot(c.x - P[k][1], c.z - P[k][2])); this.xa = d > XA + (B.den ? 120 : 0) ? this.xa + dt : 0; // đang đi đưa đồ thì được đi vòng
    if (this.xa > XA_GIAY || Math.abs(gio(c) - this.h0) > NHAY_GIO + (B.den ? 1.5 : 0)) return this.bo(c);
    if (T.cat.mua && c.rain > 0.35 && !B.den && !B.kin) return this.vao(T.cat.mua, c); return null;
  }
  // hậu quả còn thấy: đồ và người bày ra (luôn hiện), câu nói (mỗi câu một lần)
  vong(c, max = 26) {
    const out = [], n = gio(c) / 24; for (const id in this.S.xong) { const t = this.by[id], x = this.S.xong[id]; if (!t || (this.T && this.T.id === id)) continue; t.loi.forEach((l, i) => { if (!l.ket.includes(x[0]) || (l.neu && !x.slice(2).includes(l.neu)) || n - x[1] < l.sau || (l.den && n - x[1] > l.den) || (l.gio && !hop({ hours: l.gio }, c))) return; const p = t.cho_dien[l.o], d = p ? Math.hypot(c.x - p[1], c.z - p[2]) : 0; if (d < 130) out.push({ id, i, o: l.o, l, d, ngay: n - x[1], say: d < max && !this.S.loi[id + i] ? l.say : null }); }); }
    return out;
  }
  daNoi(id, i) { this.S.loi[id + i] = 1; }
}
