// Lời nói: bấm E với bất kỳ ai trên phố thì có chuyện để nói; người phố buông lời theo việc vừa xảy ra; đứng gần hai người đang nói thì nghe lỏm được; ai quen thì vào sổ.
// Nội dung câu nằm ở chat.js (thuần, thử được bằng Node). Tệp này lo phần đứng ngoài phố: ai ở trước mặt, bắt họ dừng lại, khi nào thì thôi, ai được nói lúc nào.
// Phố không được thành cái chợ chữ: một câu buông lời mỗi GAP giây cả phố, mỗi người MUTE giây, tối đa ba bong bóng một lúc.
import { moc } from '../game/moc.js';
import { Chat } from './chat.js';
import { hoa } from './address.js';
import { CS } from '../world/data.js';
import { ChatBox } from '../ui/chat.js';
import { People } from '../ui/people.js';
import { lang } from '../ui/i18n.js';

const GAP = 6, MUTE = 45, CAP = 60, TAM = 2.1; // TAM: tầm với để bắt chuyện, mét
const THAY = { coi: 0, suyt: 1, va: 1, do: 1, bat_nuoc: 1, giup: 1, tra_do: 1, tu_tap: 1, tau: 1, het_hang: 1, chup: 0 }; // 1: người đứng gần thấy thì nhớ để kể lại trong vài phút
const wrap = (t) => Math.atan2(Math.sin(t), Math.cos(t));
const sit = (a) => /^(sit|tea)/.test(a.clip || '');

export class Talk {
  constructor() { this.name = 'talk'; this.sim = null; this.cur = null; this.ring = []; this.says = []; this.gap = 4; this.muted = new Map(); this.t = 0; this.pair = null; this.pairT = 12; this.pin = null; this.off = { id: null, t: 0 }; this.raoT = 20; }
  start(sim) {
    this.sim = sim; const g = sim.g, P = g.passport, me = g.player.pos;
    this.chat = new Chat({ clock: sim.clock, mem: sim.memory, life: sim.life, me: () => ({ x: me.x, z: me.z }), face: () => (g.player.mode === 'walk' || g.cam ? g.cam.yaw + Math.PI : g.player.yaw),
      place: (id) => P.byId.get(id) || null, been: (id) => P.visited.has(id), rides: () => P.rides,
      guide: (x, z) => { const L = P.items.filter((i) => !P.visited.has(i.id) && !(this.pin && this.pin.id === i.id)).map((i) => [i, Math.hypot(moc(i)[0] - x, moc(i)[1] - z)]).filter((q) => q[1] > 70 && q[1] < 1500).sort((p, q) => p[1] - q[1]).slice(0, 3); return L.length ? L[(sim.clock.play / 7 | 0) % L.length][0] : null; },
      known: (x, z) => { let b = null, m = 900; for (const i of P.items) { if (!P.visited.has(i.id)) continue; const d = Math.hypot(i.x - x, i.z - z); if (d > 60 && d < m) { m = d; b = i; } } return b; },
      venue: (a) => { const B = sim.by.shop, q = B && (a.role === 1 || a.role === 3) ? B.cuaAi(a, true) : null; return q ? q.v : this.chat.cho(a).v; },
      thucDon: (a) => { const B = sim.by.shop, q = B && B.cuaAi(a); return q ? B.thucDon(q).filter((k) => B.ban1(q, k)) : null; }, // hàng ăn chỉ nhắc món đang bán, còn hàng
      cay: (a) => { const b = g.world.bounds, c = sim.life.chunks && sim.life.chunks.get(Math.floor((a.x - b.x0) / CS) * 1000 + Math.floor((a.z - b.z0) / CS)), S = c && c.shade; if (S) for (let i = 0; i < S.length; i += 6) if (S[i + 4] === 0.75 && S[i + 5] === 0.75 && (S[i] - a.x) ** 2 + (S[i + 2] - a.z) ** 2 < 9) return true; return false; }, // đứng dưới tán cây: bóng gốc cây trong world/gen/props.js luôn rộng 0,75
      saw: (id, sec) => { const now = sim.clock.play, out = []; for (let i = this.ring.length - 1; i >= 0; i--) { const e = this.ring[i]; if (now - e.play > sec) break; if (e.to === id || e.w.includes(id)) out.push(e); } return out; },
      heard: (id) => { const m = sim.by.mind; return m && m.heard ? m.heard(id) : null; },
      onGuide: (it) => { const [gx, gz] = moc(it); this.pin = { x: gx, z: gz, id: it.id, icon: it.icon, name: it.name, till: sim.clock.play + 900 }; },
      onSorry: (a) => { if (a.mood) a.mood.v = Math.min(0.1, (a.mood.v || 0) + 0.5); },
      onHelp: (a, dung) => { if (dung) sim.bus.emit('giup', { x: a.x, z: a.z, who: 'minh', to: a.pid, mag: 0.3 }); } });
    import('./lines.json').then((m) => this.chat.bank(m.default)).catch(() => { /* chưa tải được thì vẫn nói được bằng câu ghép */ });
    this.box = new ChatBox(this); this.people = new People(this); sim.bus.on('*', (e) => this.hear(e));
  }

  // ----- bấm E -----
  free() { const { story, fares, G, player, hud } = this.sim.g; return !(story.busy || story.ride || fares.state === 'ride' || G.photo || hud.modal || Math.abs(player.speed || 0) > (player.mode === 'bike' ? 0.3 : 2.4)); }
  offers() {
    if (this.cur) return [{ d: 0, pri: 9, text: '', act: () => this.box.key(0) }];
    const { player, crowd, G, cam } = this.sim.g; if (!this.free() || (G.tea && !(G.teaTip && G.t >= G.teaTip))) return null;
    const px = player.pos.x, pz = player.pos.z, f = cam.first || player.mode !== 'walk' ? cam.yaw + Math.PI : player.yaw, fx = Math.sin(f), fz = Math.cos(f), cx = -Math.sin(cam.yaw), cz = -Math.cos(cam.yaw), now = this.sim.clock.play; let best = null, m = 1e9;
    for (let k = 0; k < 2; k++) for (const a of k ? crowd.folk : crowd.people) { const dx = a.x - px, dz = a.z - pz; if (Math.abs(dx) > 2.6 || Math.abs(dz) > 2.6) continue; const d = Math.hypot(dx, dz); if (d > TAM + (a.seat ? 0.4 : 0) || !a.b || a.gone || a.sat) continue; if (a.role === 1 && !G.tea && player.mode === 'walk') return null; if (this.off.id === a.pid && now < this.off.t) continue; const c = Math.max(dx * fx + dz * fz, dx * cx + dz * cz) / (d || 1); if (c < 0.25 && d > 0.8) continue; const w = d * (1.7 - c); if (w < m) { m = w; best = a; } }
    if (!best) return null; const a = this.lon(best); if (this.tip !== a || this.tipL !== lang()) { this.tip = a; this.tipL = lang(); const E = this.chat.entry(a.pid), ten = this.goi(a); this.tipT = lang() === 'en' ? `Talk to ${E && E.ten ? ten : `the ${ten.charAt(0).toLowerCase()}${ten.slice(1)}`}` : E && E.ten ? `Chào ${ten}` : `Bắt chuyện với ${ten.charAt(0).toLowerCase() + ten.slice(1)}`; }
    return [{ d: Math.hypot(a.x - px, a.z - pz), pri: -2, id: `noi:${a.pid}`, kind: 'noi', at: { x: a.x, y: (a.y ?? a.gy ?? 0) + (sit(a) ? 1.42 : 1.9) * (a.scale || 1), z: a.z }, text: this.tipT, act: () => this.open(a) }];
  }
  lon(a) { const m = a.mate || a.friend; return a.b.age < 10 && m && m.b && !m.gone && m.b.age > 17 ? m : a; } // trẻ con đi với người lớn thì hỏi người lớn
  open(a) {
    const { sim } = this; if (!a || !a.b || this.cur) return null; const c = this.chat.open(a); this.cur = { a, c, t: 0, idle: 0, hold: 0 }; if (sim.g.audio.duck) sim.g.audio.duck(0.6, 3); sim.memory.meet(a.pid, 0.35); for (const s of this.says) if (s.a === a) s.t = 0; if (this.pair && (this.pair.A === a || this.pair.B === a)) this.pair = null;
    this.keep(c); sim.bus.emit('chao', { x: a.x, z: a.z, who: 'minh', to: a.pid }); this.hold(); this.box.show(this.cur);
    const { player: p, cam } = sim.g, h = Math.atan2(a.x - p.pos.x, a.z - p.pos.z); this.cur.face = h; if (p.mode === 'walk' && !cam.first) { const r = wrap(cam.yaw + Math.PI - h); if (Math.abs(r) < 0.42) this.cur.xoay = (r < 0 ? -1 : 1) * 0.5 - r; } return c;
  }
  pick(id) { const q = this.cur; if (!q || q.c.end) return; this.chat.choose(q.c, id); q.idle = 0; q.t = 0; this.keep(q.c); this.box.show(q); }
  close() { const q = this.cur; if (!q) return; this.cur = null; this.off = { id: q.a.pid, t: this.sim.clock.play + 5 }; if (q.a.re && q.a.re.v === 0) q.a.re.t = Math.min(q.a.re.t, 0.3); this.box.hide(); this.gap = Math.max(this.gap, 5); }
  // giữ người ấy đứng lại, quay sang mình; đang ngồi thì chỉ ngoảnh đầu
  hold() {
    const { a } = this.cur, me = this.sim.g.player.pos, look = { x: me.x, z: me.z }; this.cur.hold = 0.6; this.sim.react(a, a.seat ? { t: 1.3, look, v: 0 } : { t: 1.3, look, v: 0, turn: 1, clip: a.vendor || a.act === 'quet' ? 'stand' : 'talk' }); const m = a.mate || a.friend; if (m && !m.seat && !m.gone && Math.hypot(m.x - a.x, m.z - a.z) < 4) this.sim.react(m, { t: 1.3, look, v: 0, turn: 1, clip: 'stand' });
  }
  // ghi vào sổ: chỉ người còn gặp lại được
  keep(c) {
    const { a, E, P } = c; if (!this.chat.so.has(P.id) || a.pid[0] === 'v' || a.pid.endsWith(':m')) { if (a.pid[0] === 'v' || a.pid.endsWith(':m')) this.chat.so.delete(a.pid); return; } E.x = +a.x.toFixed(1); E.z = +a.z.toFixed(1); E.pho = this.chat.street(a.x, a.z) || E.pho || ''; const v = a.seat ? this.chat.env.venue(a) : null, s = a.seat ? this.chat.env.seat(a) : null; E.v = v ? v.kind : null; E.role = a.role || 0; E.bn = a.vendor ? 1 : 0; if (a.pid[0] === 's') E.g = { job: a.b.job, fem: a.b.fem, age: a.b.age }; if (s) E.s = [s.role, s.h0, s.h1]; else if (!a.seat) E.s = null; const r = this.sim.memory.of(a.pid); if (r) r.giu = 1;
    if (this.chat.so.size > CAP) { let k = null, w = 1e9; for (const [id, e] of this.chat.so) { const u = this.chat.fam(id) * 30 + (e.ten ? 30 : 0) + e.d; if (id !== a.pid && u < w) { w = u; k = id; } } this.chat.so.delete(k); const q = this.sim.memory.get(k); if (q) q.giu = 0; }
  }

  // ----- mỗi khung -----
  update(dt) {
    this.t += dt; const { sim } = this, g = sim.g, q = this.cur, me = g.player.pos;
    if (q) {
      const d = Math.hypot(q.a.x - me.x, q.a.z - me.z); q.t += dt; q.idle += dt; if ((q.hold -= dt) <= 0 && d < 5) this.hold();
      if (g.story.busy || g.G.photo || d > 4.2 || q.a.gone || (g.player.mode === 'bike' && Math.abs(g.player.speed) > 2.5)) { this.close(); return; }
      if (g.player.mode === 'walk' && q.t < 1 && !this.nudged(dt, q)) q.xoay = 0;
      if (q.c.end) { if (q.t > 3.4) this.close(); } else if (q.idle > 24) { this.chat.bye(q.c); q.t = 0; this.box.show(q, true); }
    }
    this.box.update(dt, g.camera); this.gap -= dt; if (this.pair) this.nghe(dt);
    if ((this.tickT = (this.tickT || 0) - dt) <= 0) { this.tickT = 0.5; this.quanh(); if (this.pin && (sim.clock.play > this.pin.till || g.passport.visited.has(this.pin.id) || (this.pin.hen && Math.hypot(this.pin.x - me.x, this.pin.z - me.z) < 12))) this.pin = null; }
  }
  // vừa bắt chuyện: người đứng ngay sau lưng mình thì xê ống kính một chút cho thấy mặt, rồi trả lại tay người chơi
  nudged(dt, q) { const { player: p, cam, input } = this.sim.g; if (Math.hypot(input.move.x, input.move.y) > 0.1) return false; p.yaw += wrap(q.face - p.yaw) * Math.min(1, dt * 7); if (q.xoay) { const s = q.xoay * Math.min(1, dt * 5); cam.yaw += s; q.xoay -= s; } return true; }
  quiet() { if (this.sim.by.cho?.gd) return true; const { story, G, fares } = this.sim.g; return !!(this.cur || story.busy || G.photo || G.story || fares.state === 'ride' || story.ride); }
  nghi(a) { this.muted.set(a.pid, this.sim.clock.play); if (this.muted.size > 120) this.muted.delete(this.muted.keys().next().value); }
  mute(a) { if (a.dk) return true; /* người trong chợ Đồng Xuân có lời riêng (sim/cho.js) */ const t = this.muted.get(a.pid); return t !== undefined && this.sim.clock.play - t < MUTE; }
  // một người buông một câu; trả về true nếu có câu hợp cảnh
  bark(a, act, extra, sec = 3.2, gap = GAP) { if (!a.b || a.gone || this.mute(a) || this.quiet()) return false; const l = this.chat.bark(a, act, extra); if (!l) return false; this.nghi(a); this.say(a, l, sec); this.gap = gap; return true; }
  // hai giây xem quanh mình một lần: ai quen thì chào trước, có hai người đang nói thì nghe, hàng thì thỉnh thoảng mời
  quanh() {
    const { sim } = this, g = sim.g, me = g.player.pos, c = sim.clock; if (this.quiet()) { this.pair = null; return; }
    const L = sim.people(me.x, me.z, 11, (a) => !g.crowd.vip.includes(a)); if (!L.length) return; if (c.rain > 0.4 && !this.tro && c.play > (this.muaT || 0)) { this.muaT = c.play + 45; this.tro = { act: 'bark_dang', n: 1, t: c.play + 20, het: c.play + 60 }; }
    { const q = this.tro; if (q && c.play > q.het) this.tro = null; else if (q && c.play > q.t && this.gap <= 0) for (const [a] of L) { if (q.act === 'tranh_mua' && (a.seat || a.sat || a.umbAt < g.crowd.coat)) continue; /* đã ngồi trong quán, đã giương ô thì chạy đi đâu */ if (!this.bark(a, q.act)) continue; q.t = c.play + 8; if (--q.n <= 0) this.tro = null; return; } }
    if (this.gap > 0) return; const v = Math.abs(g.player.speed || 0);
    for (const [a, d] of L) { if (d > 6.5 || v > 4) break; const E = this.chat.entry(a.pid); if (!E || E.goi === c.day || E.d === c.day || this.chat.fam(a.pid) < 1) continue; E.goi = c.day; if (this.bark(a, 'bark_chao', { canh: E.biet ? ['ten'] : [] }, 3.4)) { sim.react(a, { t: 2.2, look: { x: me.x, z: me.z } }); return; } }
    if (v < 2.2 && !this.pair && c.play > this.pairT) { const n = L.filter(([a, d]) => d < 7.5 && a.b.age > 15 && !this.mute(a)); for (const [a] of n) { let b = a.mate || a.friend; if (b && (b.gone || !b.b || b.b.age < 16)) b = null; if (!b && a.seat) for (const [o] of n) if (o !== a && o.seat && Math.hypot(o.x - a.x, o.z - a.z) < 2.2 && sit(o) === sit(a)) { b = o; break; } if (!b) continue; const cap = this.chat.cap(a, b); if (!cap || cap.length < 2) continue; this.pair = { A: a, B: b, L: cap, i: 0, t: 0 }; this.pairT = c.play + 38; return; } }
    if (c.play > this.raoT) for (const [a, d] of L) if (d > 2.5 && d < 9 && (a.role === 1 || a.role === 3 || a.vendor)) { this.raoT = c.play + 50; const ve = a.seat ? this.chat.env.venue(a) : null; if (this.bark(a, 'rao', { canh: ve && ve.kind === 'an' ? ['an'] : [] })) return; }
  }
  // nghe lỏm: từng câu một, đi xa thì thôi
  nghe(dt) {
    const p = this.pair, me = this.sim.g.player.pos; if ((p.t -= dt) > 0) return; const n = p.L[p.i++]; if (!n || p.A.gone || p.B.gone || Math.hypot(p.A.x - me.x, p.A.z - me.z) > 11) { this.pair = null; return; }
    const [a, line] = n, o = a === p.A ? p.B : p.A, sec = 1.9 + line[0].length * 0.045; this.say(a, line, sec); if (!a.re || !(a.re.t > 0)) this.sim.react(a, { t: sec, look: { x: o.x, z: o.z } }); this.nghi(a); this.gap = GAP; p.t = sec * 0.82;
  }
  // tai mắt: việc gì xảy ra quanh mình thì ghi ai đã thấy, và may ra có người buột miệng
  hear(e) {
    if (e.who === 'troi') { const k = { mua_sap: 'bark_sap', mua: e.pha === 'ap' ? 'bark_rao' : 'tranh_mua', tanh: 'bark_tanh' }[e.type]; if (k) this.tro = { act: k, n: k === 'tranh_mua' ? 1 : 2, t: this.sim.clock.play + (k === 'tranh_mua' ? 0.5 : 2.5), het: this.sim.clock.play + (k === 'tranh_mua' ? 12 : 40) }; } // trời trở: có người buột miệng
    if (THAY[e.type] === undefined || e.x === undefined) { return; } const { sim } = this, me = sim.g.player.pos, d0 = Math.hypot(e.x - me.x, e.z - me.z); if (d0 > 70 && e.to === undefined) return;
    const near = sim.people(e.x, e.z, e.type === 'tau' ? 30 : 16).slice(0, 24); this.ring.push({ type: e.type, who: e.who, to: e.to, play: e.play, x: e.x, z: e.z, w: THAY[e.type] ? near.map((q) => q[0].pid) : [] }); if (this.ring.length > 40) this.ring.shift();
    if (e.show === false || d0 > 22 || this.gap > 2 || this.quiet()) return; const minh = e.who === 'minh', to = e.to ? near.find((q) => q[0].pid === e.to) : null, cung = { coi: ['coi', 'coi'], bat_nuoc: ['nuoc', 'nuoc'], giup: ['camon', 'giup'], chup: ['anh', 'chup'] }[e.type], say = (a, act, x, p) => this.chat.r() < p && this.bark(a, act, x, 3.4);
    if (cung && minh) { const L = to ? [to] : e.type === 'coi' ? near.filter((q) => q[1] < 7).slice(0, 2) : []; for (const [a] of L) if (say(a, cung[0], { ev: cung[1] }, to ? 0.9 : 0.35)) return; return; }
    const act = { va: 'bark_va', do: 'bark_do', suyt: 'bark_suyt', tau: 'bark_tau' }[e.type]; if (!act) return; if (to && say(to[0], act, {}, 0.9)) return; for (const [a, d] of near.slice(0, 3)) if (d < 12 && say(a, act, {}, 0.45)) return;
  }

  // ----- cho hệ khác -----
  // bong bóng trên đầu một người. line: [vi, en], chữ, hoặc hàm trả về một trong hai
  say(a, line, sec = 3) { if (typeof line === 'function') line = line(); if (!a || !line) return; const s = this.says.find((q) => q.a === a) || (this.says.length < 3 ? null : this.says.reduce((p, q) => (q.t < p.t ? q : p))), me = this.sim.g.player.pos; if (Math.hypot(a.x - me.x, a.z - me.z) > 24) return; if (s) { s.a = a; s.line = line; s.t = sec; s.new = true; } else this.says.push({ a, line, t: sec, new: true }); }
  // tên hiện cho người chơi: người lạ thì chỉ là "bà hàng nước", quen rồi mới biết tên
  goi(a) { if (!a || !a.b) return ''; return hoa(this.chat.label(a)[lang() === 'en' ? 1 : 0]); }
  // sổ người quen cho bản đồ lớn
  book() { return [...this.chat.so.values()].map((E) => ({ pid: E.id, name: this.ghi(E), x: E.x, z: E.z, level: Math.max(1, this.chat.fam(E.id)) })); }
  talking() { return this.cur ? this.cur.a : null; }
  // chấm la bàn của mình, kèm các gợi ý sẵn có trừ cái trùng chỗ
  pins(rest = []) { const p = this.pin; return p ? [{ x: p.x, z: p.z, d: 0, icon: p.icon, name: p.name, kind: 'talk', color: '#7fd1ff', big: true }, ...rest.filter((q) => Math.abs(q.x - p.x) + Math.abs(q.z - p.z) > 3)] : rest; }
  // hẹn gặp lại: từ sổ người quen, thêm một chấm trên la bàn
  find(E) { this.pin = { x: E.x, z: E.z, id: E.id, icon: '🙂', name: { vi: this.ghi(E, 0), en: this.ghi(E, 1) }, till: this.sim.clock.play + 900, hen: true }; }
  // tên ghi trong sổ: biết tên thì tên, chưa thì "bà hàng nước phố Hàng Bè"
  ghi(E, i = lang() === 'en' ? 1 : 0) { const b = this.chat.ai(E); return hoa(this.chat.label({ b, pid: E.id, role: E.role, vendor: !!E.bn, seat: !!E.s || !!E.v, act: E.act, x: E.x, z: E.z, clip: 'sit', cho: E.v }, undefined, true)[i]); }

  // ----- lưu -----
  save() { return { v: 1, so: [...this.chat.so.values()].map((E) => ({ ...E, ke: E.ke.slice(-8) })) }; }
  load(v) { if (!v || v.v !== 1 || !Array.isArray(v.so)) return; for (const E of v.so) if (E && typeof E.id === 'string' && /^[dqs]:/.test(E.id)) { E.ke = Array.isArray(E.ke) ? E.ke : []; this.chat.so.set(E.id, E); } }
  reset() { this.close(); this.chat.so.clear(); this.ring.length = 0; this.pin = null; this.says.length = 0; this.box.wipe(); }
}
