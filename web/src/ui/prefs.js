// Những lựa chọn riêng của giao diện: cỡ chữ, tương phản, phụ đề, giữ hay bấm, thuận tay, rung, tay cầm. Một ngăn 'hn-ui' trong localStorage, hỏng thì về mặc định.
// Đổi là áp dụng ngay: mỗi lựa chọn thành một lớp trên <html>, phần còn lại do ui.css lo.
const KEY = 'hn-ui', DEF = { size: 0, contrast: 0, caps: 'auto', hold: 1, lefty: 0, vibe: 1, sens: 1, invert: 0, rest: 1, play: 0, deft: {} };
export class Prefs {
  constructor(fresh = false) { this.fresh = fresh; this.v = { ...DEF, deft: {} }; this.fns = []; if (!fresh) try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && typeof o === 'object') for (const k in DEF) if (typeof o[k] === typeof DEF[k]) this.v[k] = o[k]; } catch { /* mặc định */ } this.apply(); }
  get(k) { return this.v[k]; }
  set(k, x) { this.v[k] = x; this.store(); this.apply(); for (const f of this.fns) f(k, x); }
  on(f) { this.fns.push(f); return this; }
  store() { if (this.fresh) return; try { localStorage.setItem(KEY, JSON.stringify(this.v)); } catch { /* riêng tư */ } }
  apply() { const c = document.documentElement, v = this.v; c.style.setProperty('--fs', [1, 1.17, 1.36][v.size] || 1); c.classList.toggle('chu-to', v.size > 0); c.classList.toggle('chu-rat-to', v.size > 1); c.classList.toggle('tuong-phan', !!v.contrast); c.classList.toggle('tay-trai', !!v.lefty); }
  // quen tay: đã tự làm loại việc này mấy lần rồi. Quen rồi thì nhãn chỉ hiện cái nút, đứng lâu mới hiện chữ
  deft(kind) { return this.v.deft[kind] || 0; }
  learn(kind) { const d = this.v.deft; d[kind] = Math.min(99, (d[kind] || 0) + 1); const ks = Object.keys(d); if (ks.length > 60) delete d[ks[0]]; this.store(); }
}
