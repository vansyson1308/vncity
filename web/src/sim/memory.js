// Trí nhớ của thành phố. Mọi người sinh ra từ mã số nên không cần lưu; ở đây chỉ giữ phần KHÁC đi vì người chơi: đã gặp, đã nói chuyện, đã giúp, đã làm phiền, nghe ai kể gì.
//   quen: độ quen 0 lạ, 1 biết mặt, 2 quen, 3 thân · thien: thiện cảm -1..1 · facts: điều nhớ được { k: loại, d: ngày, w: đậm nhạt 0..1, src: 'thay' tự thấy | mã người kể, x: chi tiết }
// Điều nhớ phai theo ngày kiểu đường quên (dốc lúc đầu, thoải dần), mỗi lần gặp lại đúng chuyện ấy (n) thì phai chậm hơn; độ quen không mất.
import { so } from '../game/noilai.js';
const CAP = 220, FACTS = 6, KEY = 'hn-life-v1';
export class Memory {
  constructor(clock) { this.clock = clock; this.m = new Map(); this.sys = {}; this.dirty = false; }
  get(id) { return this.m.get(id) || null; }
  of(id) { let r = this.m.get(id); if (!r) { r = { quen: 0, thien: 0, gap: 0, d0: this.clock.day, d: this.clock.day, facts: [] }; this.m.set(id, r); this.trim(); } this.dirty = true; return r; }
  level(id) { const r = this.m.get(id); return r ? Math.min(3, Math.floor(r.quen)) : 0; }
  // gặp mặt, chuyện trò: quen dần, mỗi ngày chỉ quen thêm có hạn (không cày được)
  meet(id, k = 0.35) { const r = this.of(id); if (r.d !== this.clock.day || !r.gap) { r.gap++; r.today = 0; } r.d = this.clock.day; const room = Math.max(0, 0.75 - (r.today || 0)), add = Math.min(k, room); r.today = (r.today || 0) + add; r.quen = Math.min(3.5, r.quen + add); return r; }
  like(id, dv) { const r = this.of(id); r.thien = Math.max(-1, Math.min(1, r.thien + dv)); return r; }
  learn(id, k, { w = 0.6, src = 'thay', x = null } = {}) { const r = this.of(id), old = r.facts.find((f) => f.k === k && (f.x ?? null) === x); if (old) { old.w = Math.max(old.w, w); if (old.d !== this.clock.day) old.n = (old.n || 0) + 1; old.d = this.clock.day; if (src === 'thay') old.src = 'thay'; return old; } const f = { k, d: this.clock.day, w, src, x, n: 0 }; r.facts.push(f); r.facts.sort((a, b) => this.weight(b) - this.weight(a)); if (r.facts.length > FACTS) r.facts.length = FACTS; return f; }
  weight(f) { return f.w * (1 + Math.max(0, this.clock.day - f.d)) ** (-0.9 / (1 + 0.8 * (f.n || 0))); }
  // giọng kể theo độ rõ: 'ro' nhớ rõ, 'mang' mang máng, 'ke' nghe kể lại, null đã quên
  tone(f) { const w = this.weight(f); return w < 0.12 ? null : f.src !== 'thay' ? 'ke' : w > 0.45 ? 'ro' : 'mang'; }
  recall(id, k) { const r = this.m.get(id); if (!r) return null; let best = null, bw = 0.12; for (const f of r.facts) { if (k && f.k !== k) continue; const w = this.weight(f); if (w > bw) { bw = w; best = f; } } return best; }
  trim() { if (this.m.size <= CAP) return; let worst = null, ws = 1e9; for (const [id, r] of this.m) { const s = r.quen * 3 + Math.abs(r.thien) * 2 + r.facts.length * 0.3 - (this.clock.day - r.d) * 0.15; if (s < ws && !r.giu) { ws = s; worst = id; } } if (worst) this.m.delete(worst); }
  // ----- lưu -----
  pack() { const o = {}; for (const [id, r] of this.m) if (r.quen >= 0.3 || r.facts.length || r.thien) o[id] = [+r.quen.toFixed(2), +r.thien.toFixed(2), r.gap, r.d0, r.d, r.facts.map((f) => [f.k, f.d, +f.w.toFixed(2), f.src, f.x, f.n || 0]), r.giu ? 1 : 0, r.d === this.clock.day ? +(r.today || 0).toFixed(2) : 0]; return o; }
  // một dòng hỏng thì bỏ dòng ấy, một số hỏng thì về mặc định: mất một người chứ không mất cả phố. today cũng lưu, để đóng mở lại không thân thêm được quá mức một ngày
  unpack(o) {
    this.m.clear(); if (!o || typeof o !== 'object') return; const D = this.clock.day; for (const id in o) { const a = o[id]; if (!Array.isArray(a)) continue; const F = (Array.isArray(a[5]) ? a[5] : []).filter((f) => Array.isArray(f) && typeof f[0] === 'string');
      this.m.set(id, { quen: so(a[0], 0, 0, 3.5), thien: so(a[1], 0, -1, 1), gap: so(a[2], 1, 0), d0: so(a[3], D), d: so(a[4], D), facts: F.map(([k, d, w, src, x, n]) => ({ k, d: so(d, D), w: so(w, 0.3, 0, 1), src: typeof src === 'string' ? src : 'thay', x: x ?? null, n: so(n, 0, 0) })), giu: a[6] ? 1 : 0, today: so(a[7], 0, 0, 0.75) }); }
  }
}
// Bản lưu của phần sống, tách khỏi hộ chiếu (hn-save-v2) để hỏng bên này không mất tiến trình bên kia. Mỗi hệ một ngăn: sys[tên] = { save(), load(v) }.
export class LifeSave {
  constructor(storage) { this.s = storage; this.parts = {}; this.old = null; try { const raw = storage.getItem(KEY); let v = null; try { v = JSON.parse(raw); } catch { /* hỏng thì coi như mới */ } if (v && v.v === 1) this.old = v.p && typeof v.p === 'object' ? v.p : null; else if (raw) storage.setItem(`${KEY}-cat`, raw); } catch { /* bộ nhớ bị chặn */ } } // bản hỏng, hay bản của một phiên bản mới hơn: cất riêng, không ghi đè mất
  add(name, part) { this.parts[name] = part; const v = this.old && this.old[name]; if (v !== undefined && v !== null) { try { part.load(v); } catch (e) { console.warn('bỏ qua ngăn lưu hỏng', name, e); } } return part; }
  save() { const p = { ...(this.old || {}) }; for (const k in this.parts) { try { p[k] = this.parts[k].save(); } catch (e) { console.warn('không lưu được', k, e); } } try { this.s.setItem(KEY, JSON.stringify({ v: 1, p })); this.old = p; return true; } catch { return false; } }
  clear() { this.old = null; try { this.s.removeItem(KEY); } catch { /* */ } }
}
