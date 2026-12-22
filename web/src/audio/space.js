// Không gian âm thanh: mỗi tiếng có chỗ phát. Lớp này chỉ lo phần dựng tiếng bằng Web Audio; ai phát gì, ở đâu, vì sao là việc của sim/sound.js.
//   - Bể giọng cố định (Nhẹ 12, Vừa 20, Đẹp 32): mỗi giọng là một chuỗi nút dựng sẵn  nguồn → độ to → lọc trầm (che khuất, đường xa) → PannerNode → nhánh,
//     rẽ thêm một đường gửi sang phòng vang. Hết giọng thì tiếng to và gần giành chỗ của tiếng nhỏ và xa.
//   - Nền (bed): thứ có ở khắp nơi (mưa, gió, xe xa, tiếng người xa): hai nguồn lệch pha cho hai tai, to nhỏ từng bên theo phía có nhiều vật phát hơn.
//   - Phòng vang: năm đáp ứng xung tự sinh (ngõ, phố ống, quảng trường, dưới mái, gầm cầu), trộn theo trọng số; phòng nào không dùng thì tháo khỏi mạch.
// Suy giảm theo khoảng cách là fall() của sim/sound.js: đúng công thức 'inverse' của PannerNode, nên tai người đi đường và tai người chơi nghe cùng một luật.
import { fall, veil } from '../sim/sound.js';

export const VOICES = { low: 12, medium: 20, high: 32 };
const FIRST = ['xe_xa', 'may_so', 'may_ga', 'coi_ga', 'coi_so', 'coi_oto', 'buoc_gach', 'buoc_nhua', 'ri_rao', 'gio']; // nấu trước những tiếng nghe thấy ngay

// Kho tiếng đã nấu. Dùng lại được cho mọi AudioContext (kể cả OfflineAudioContext của bài kiểm).
export class Bank {
  constructor() { this.b = new Map(); this.rooms = new Map(); this.done = false; this.onRoom = null; this.ready = new Promise((r) => { this._ok = r; }); }
  load(ctx, k = 1) {
    if (this.w || this.done) return this.ready; this.ctx = ctx;
    const room = (n, l, r) => { const a = ctx.createBuffer(2, l.length, 22050); a.copyToChannel(l, 0); a.copyToChannel(r, 1); this.rooms.set(n, a); if (this.onRoom) this.onRoom(n, a); }, put = (n, s) => { const a = ctx.createBuffer(1, s.data.length, s.sr); a.copyToChannel(s.data, 0); a.loop = s.loop; this.b.set(n, a); }, end = () => { this.done = true; this._ok(this); };
    const slow = async () => { const { SOUNDS, ROOMS, render, impulse } = await import('./recipes.js'); const L = [...Object.keys(ROOMS).map((n) => () => room(n, ...impulse(n, 22050, k))), ...Object.keys(SOUNDS).filter((n) => !this.b.has(n)).map((n) => () => put(n, render(n)))], go = () => { const f = L.shift(); if (!f) return end(); f(); setTimeout(go, 60); }; go(); }; // không có worker: nấu nhỏ giọt ở luồng chính
    try { this.w = new Worker(new URL('./synth.js', import.meta.url), { type: 'module' }); this.w.onmessage = ({ data: m }) => { if (m.done) { this.w.terminate(); end(); } else if (m.room) room(m.room, m.l, m.r); else put(m.name, m); }; this.w.onerror = () => { this.w.terminate(); slow(); }; this.w.postMessage({ first: FIRST, k }); } catch { slow(); }
    return this.ready;
  }
  get(n) { return this.b.get(n); }
}

const set = (p, v, t, tau) => p.setTargetAtTime(v, t, tau);
export class Space {
  constructor(ctx, out, bank, q = 'medium') {
    this.ctx = ctx; this.bank = bank; this.q = q; this.n = VOICES[q] || 20; this.lx = this.ly = this.lz = 0; this.fx = 0; this.fz = -1; this.live = 0; this.turn = 0; this.ducks = []; this.stat = { played: 0, stolen: 0, refused: 0 };
    const g = (v, to) => { const n = ctx.createGain(); n.gain.value = v; if (to) n.connect(to); return n; }; this.g = g;
    this.all = g(1, out); this.bus = {}; for (const k of ['viec', 'cho', 'nen', 'minh']) this.bus[k] = g(1, this.all); // việc xảy ra, nơi chốn, nền chung, của mình
    // phòng vang
    this.room = g(1); this.rooms = {}; this.raw = {}; this.wet = g(3.4, this.all); bank.onRoom = (n, a) => this.addRoom(n, a); for (const [n, a] of bank.rooms) this.addRoom(n, a);
    this.voices = Array.from({ length: this.n }, (_, i) => this.voice(i)); this.beds = {};
    const L = ctx.listener; if (L.upX) { L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; }
  }
  get t() { return this.ctx.currentTime; }
  // đáp ứng xung nấu ở 22 kHz; ConvolverNode đòi đúng nhịp mẫu của ngữ cảnh nên giãn ra trước. Mức Nhẹ chỉ giữ 0,8 giây đầu của đuôi vang cho đỡ tốn máy
  fit(a) { const sr = this.ctx.sampleRate, k = a.sampleRate / sr; const n = Math.min(Math.floor((a.length - 1) / k), this.q === 'low' ? Math.floor(sr * 0.8) : 1e9), b = this.ctx.createBuffer(2, n, sr); for (let ch = 0; ch < 2; ch++) { const x = a.getChannelData(ch), y = b.getChannelData(ch); for (let i = 0; i < n; i++) { const p = i * k, j = p | 0; y[i] = (x[j] + ((x[j + 1] || 0) - x[j]) * (p - j)) * Math.min(1, (n - i) / 300); } } return b; }
  addRoom(n, a) { this.raw[n] = a; }
  // phòng nào cần tới mới dựng, mỗi lần một phòng, để lúc mở tiếng không khựng khung hình
  build(n) { const a = this.fit(this.raw[n]); const c = this.ctx.createConvolver(), i = this.g(0), o = this.g(1, this.wet); c.buffer = a; i.connect(c); this.rooms[n] = { c, i, o, w: 0, on: false, off: 0, len: a.duration }; c.connect(o); }
  voice(i) { const c = this.ctx, g = this.g(0), lp = c.createBiquadFilter(), pan = c.createPanner(), send = this.g(0, this.room); lp.type = 'lowpass'; lp.frequency.value = 18000; lp.Q.value = 0.5; pan.panningModel = this.q === 'high' ? 'HRTF' : 'equalpower'; pan.distanceModel = 'inverse'; pan.rolloffFactor = 1; pan.refDistance = 2; pan.maxDistance = 10000; g.connect(lp); lp.connect(pan); lp.connect(send); pan.connect(this.bus.viec); return { i, g, lp, pan, send, bus: 'viec', src: null, pg: null, key: null, end: -1, x: 0, y: 0, z: 0, o: null, vol: 0, ref: 2, wet: 1, hz: 18000, occ: 0, occT: 0, probe: 0, hit: 0, pri: 0, loop: false, name: '' }; }

  // tai: chỗ đứng và hướng nhìn ngang
  listen(x, y, z, fx, fy, fz) {
    const L = this.ctx.listener, t = this.t; this.lx = x; this.ly = y; this.lz = z; this.fx = fx; this.fz = fz;
    if (L.positionX) { const far = Math.abs(x - (this._x ?? 1e9)) + Math.abs(z - (this._z ?? 0)) > 12, k = 0.02; if (far) { for (const [p, v] of [[L.positionX, x], [L.positionY, y], [L.positionZ, z]]) p.setValueAtTime(v, t); } else { set(L.positionX, x, t, k); set(L.positionZ, z, t, k); if (Math.abs(y - this._y) > 0.05) set(L.positionY, y, t, k); else y = this._y; } const df = Math.abs(fx - (this._fx ?? 9)) + Math.abs(fz - (this._fz ?? 9)); if (df > 0.004) { set(L.forwardX, fx, t, k); set(L.forwardZ, fz, t, k); set(L.forwardY, 0, t, k); this._fx = fx; this._fz = fz; } this._x = x; this._y = y; this._z = z; } else { L.setPosition(x, y, z); L.setOrientation(fx, 0, fz, 0, 1, 0); }
    void fy;
  }
  // độ to mà tai nghe thấy, trước che khuất
  level(x, y, z, vol, ref) { return vol * fall(Math.hypot(x - this.lx, y - this.ly, z - this.lz), ref); }
  take(pri) { const t = this.t; let worst = null; for (const v of this.voices) { if (v.end <= t && !v.key) return v; if (!worst || v.pri < worst.pri) worst = v; } if (worst.pri * 1.15 >= pri) { this.stat.refused++; return null; } this.stat.stolen++; this.hush(worst, 0.03); return worst; }
  // buông một giọng: tắt êm. Nút nguồn tự tháo khi dứt tiếng
  hush(v, fade = 0.2) { const t = this.t; if (v.src) { v.pg.gain.cancelScheduledValues(t); set(v.pg.gain, 0, t, fade / 3.5); try { v.src.stop(t + fade); } catch { /* đã dừng */ } } v.src = v.pg = null; v.key = null; v.o = null; v.end = t + fade; v.pri = 0; }
  source(buf, rate, loop) { const s = this.ctx.createBufferSource(), pg = this.ctx.createGain(); s.buffer = buf; s.loop = loop; s.playbackRate.value = rate; s.connect(pg); this.live++; s.onended = () => { this.live--; s.disconnect(); pg.disconnect(); }; return [s, pg]; }
  // Một tiếng ở (x, y, z). o: { vol, rate, ref, at (giây nữa mới phát), dur (cắt ngắn), bus, wet (độ vang), hz (lọc sẵn), occ, pri, key + loop (tiếng lặp), who (vật mang tiếng, đọc x, z mỗi khung), hush }
  play(name, x, y, z, o = {}) {
    const buf = this.bank.get(name); if (!buf) return null; const vol = o.vol ?? 1, ref = o.ref || 2, lvl = this.level(x, y, z, o.full || vol, ref) /* full: độ to thật, cho tiếng vào thật khẽ rồi mới lớn dần (máy xe) */; if (lvl < 0.0025) return null; const v = this.take(lvl * (o.pri || 1)); if (!v) return null;
    const t = this.t, d = Math.hypot(x - this.lx, y - this.ly, z - this.lz), at = t + Math.max(0.004, (o.at || 0) + (o.key ? 0 : d / 343)), [s, pg] = this.source(buf, o.rate || 1, !!o.key), dur = o.dur ? Math.min(o.dur, buf.duration) : buf.duration, rate = o.rate || 1;
    v.x = x; v.y = y; v.z = z; v.o = o.who || null; v.vol = vol; v.ref = ref; v.wet = o.wet ?? 1; v.hz = o.hz || 18000; v.occ = v.occT = o.occ || 0; v.hit = v.occ > 0.5 ? 1 : 0; v.probe = 0; v.pri = lvl * (o.pri || 1); v.key = o.key || null; v.loop = !!o.key; v.name = name; v.src = s; v.pg = pg; v.rate = rate; v.kind = o.kind || null;
    if (o.bus && o.bus !== v.bus) { v.pan.disconnect(); v.pan.connect(this.bus[o.bus]); v.bus = o.bus; }
    pg.connect(v.g); if (o.key) { pg.gain.setValueAtTime(0, t); set(pg.gain, 1, at, 0.12); s.start(at, ((name.length * 0.37 + d * 0.13) % 1) * buf.duration); v.end = 1e9; } else { pg.gain.setValueAtTime(1, t); s.start(at); if (o.dur) { pg.gain.setValueAtTime(1, at + dur); set(pg.gain, 0, at + dur, 0.018); s.stop(at + dur + 0.12); } v.end = at + (o.dur ? dur + 0.12 : dur / rate) + 0.02; }
    v.pan.refDistance = ref; const P = v.pan; for (const [p, q] of P.positionX ? [[P.positionX, x], [P.positionY, y], [P.positionZ, z]] : []) { p.cancelScheduledValues(0); p.setValueAtTime(q, t); } if (!P.positionX) P.setPosition(x, y, z); this.tune(v, 0); this.stat.played++; return v;
  }
  // (tau = 0: giọng vừa nhận tiếng mới, xoá sạch lịch cũ để danh sách lịch của AudioParam không dài dần, vì chèn vào danh sách dài thì chậm)
  // chỉnh một giọng theo chỗ của nó và độ che khuất đang có
  now(p, v, t) { p.cancelScheduledValues(0); p.setValueAtTime(v, t); }
  tune(v, tau = 0.07) {
    const t = this.t, d = Math.hypot(v.x - this.lx, v.y - this.ly, v.z - this.lz), w = veil(v.occ), f = fall(d, v.ref), hz = Math.min(v.hz, w.hz, 21000 / (1 + d * 0.016)), g = v.vol * w.gain, sd = v.wet * (0.16 + 0.5 * (1 - f)) * Math.sqrt(f) * (1 - 0.35 * v.occ) * 0.9; v.lvl = v.vol * f * w.gain;
    if (!tau) { this.now(v.g.gain, g, t); if (!(Math.abs(hz - v._h) < v._h * 0.03)) { this.now(v.lp.frequency, hz, t); v._h = hz; } this.now(v.send.gain, sd, t); v._g = g; v._s = sd; return; }
    if (Math.abs(g - v._g) > 0.004 + v._g * 0.03) { set(v.g.gain, g, t, tau); v._g = g; } if (Math.abs(hz - v._h) > v._h * 0.04) { set(v.lp.frequency, hz, t, tau); v._h = hz; } if (Math.abs(sd - v._s) > 0.004 + v._s * 0.05) { set(v.send.gain, sd, t, tau); v._s = sd; }
  }
  // Tiếng của chính mình: không qua PannerNode, ở ngay giữa hai tai, vẫn vang theo chỗ đứng
  own(name, o = {}) { const buf = this.bank.get(name); if (!buf) return false; const c = this.ctx, t = this.t + 0.004 + (o.at || 0), [s, pg] = this.source(buf, o.rate || 1, false), vol = o.vol ?? 1; let out = pg; pg.gain.setValueAtTime(vol, this.t); if (o.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = o.pan; pg.connect(p); out = p; } out.connect(this.bus.minh); if (o.wet !== 0) { const w = this.g((o.wet ?? 1) * 0.32, this.room); pg.connect(w); } s.start(t); if (o.dur) { set(pg.gain, 0, t + o.dur, 0.018); s.stop(t + o.dur + 0.12); } return true; }
  // Nền hai tai: l, r độ to mỗi bên, hz lọc trầm. Im lâu thì tháo hẳn
  bed(name, l, r, hz = 18000, bus = 'nen', tau = 0.35) {
    let b = this.beds[name]; const on = l + r > 0.002, t = this.t; if (!b) { if (!on) return; const buf = this.bank.get(name); if (!buf) return; b = this.beds[name] = { off: 0, l: 0, r: 0, hz: 18000, ear: [] }; const c = this.ctx; for (const s of [-1, 1]) { const [src, pg] = this.source(buf, 1, true), f = c.createBiquadFilter(), g = this.g(0), p = c.createStereoPanner ? c.createStereoPanner() : null; f.type = 'lowpass'; f.Q.value = 0.5; f.frequency.value = hz; pg.connect(f); f.connect(g); if (p) { p.pan.value = s * 0.85; g.connect(p); p.connect(this.bus[bus]); } else g.connect(this.bus[bus]); src.start(t, s > 0 ? buf.duration * 0.47 : 0); b.ear.push({ src, f, g, p }); } b.hz = hz; }
    if (!on) { if (!b.off) b.off = t; if (t - b.off > 4) { for (const e of b.ear) { e.src.stop(); e.g.disconnect(); if (e.p) e.p.disconnect(); } delete this.beds[name]; return; } } else b.off = 0;
    const [L, R] = b.ear; if (Math.abs(l - b.l) > 0.0015 + b.l * 0.04) { set(L.g.gain, l, t, tau); b.l = l; } if (Math.abs(r - b.r) > 0.0015 + b.r * 0.04) { set(R.g.gain, r, t, tau); b.r = r; } if (Math.abs(hz - b.hz) > b.hz * 0.05) { set(L.f.frequency, hz, t, tau); set(R.f.frequency, hz, t, tau); b.hz = hz; }
  }
  // trọng số từng phòng vang { ngo, pho, quang, mai, gam }
  air(w) { const t = this.t; for (const n in this.raw) if ((w[n] || 0) > 0.012 && !this.rooms[n]) { this.build(n); break; } for (const n in this.rooms) { const r = this.rooms[n], v = w[n] || 0; if (v > 0.012 && !r.on) { this.room.connect(r.i); r.on = true; } if (Math.abs(v - r.w) > 0.01 || (v === 0 && r.w)) { set(r.i.gain, v, t, 0.35); r.w = v; r.off = t; } if (r.on && r.w <= 0.012 && t - r.off > 2.5) { this.room.disconnect(r.i); r.on = false; } } }
  // hạ nền khi có người nói với mình: k còn lại bao nhiêu, trong sec giây
  duck(k, sec) { this.ducks.push([k, this.t + sec]); if (this.ducks.length > 6) this.ducks.shift(); }
  mix(base) { const t = this.t; let k = base; for (let i = this.ducks.length - 1; i >= 0; i--) { if (this.ducks[i][1] < t) this.ducks.splice(i, 1); else k = Math.min(k, this.ducks[i][0]); } if (Math.abs(k - (this._k ?? 1)) > 0.01) { this._k = k; const tau = k < 0.9 ? 0.12 : 0.6; set(this.bus.nen.gain, k, t, tau); set(this.bus.cho.gain, k, t, tau); set(this.bus.viec.gain, 0.35 + 0.65 * k, t, tau); } }
  find(key) { for (const v of this.voices) if (v.key === key) return v; return null; }
  stats() { let on = 0, lp = 0; const t = this.t; for (const v of this.voices) if (v.key || v.end > t) { on++; if (v.key) lp++; } return { on, loops: lp, live: this.live, beds: Object.keys(this.beds).length, rooms: Object.values(this.rooms).filter((r) => r.on).length, ...this.stat }; }
  close() { for (const v of this.voices) this.hush(v, 0.02); for (const n in this.beds) { for (const e of this.beds[n].ear) { e.src.stop(); e.g.disconnect(); } } this.beds = {}; this.all.disconnect(); }
}
