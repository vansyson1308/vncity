// Lòng người. Một sự kiện trên bus đi qua năm bước mới thành cái cau mày của bà cụ:
//   nghe thấy không (mind-nghe.js) → có để ý không (tích chú ý) → chờ đúng độ trễ của người ấy → thấy trong lòng ra sao (mind-feel.js) → làm gì (mind-chon.js)
// rồi mới tới nhớ (sim.memory) và kể lại (mind-tin.js). Người không nghe không thấy thì không biết, và phản ứng nào cũng lần ngược được về việc gây ra nó: a.re.e, bus.why(a.re.e).
// Chỉ mấy người gần nhất ở mức để ý (ROS), mỗi người bốn nhịp một giây, lệch nhau; tia nhìn tối đa RAYS mỗi khung.
// Mưa: mind-mua.js. Trò chuyện, gặp người quen: social.js.
import { hash, clamp } from '../core/util.js';
import { EV } from './kinds.js';
import { feel, moodAt, times, why, blank, packMood, unpackMood } from './mind-feel.js';
import { reach, delay, blocked, facing, NEAR, FAR } from './mind-nghe.js';
import { choose, meetHow, acts, TEN, LOOK } from './mind-chon.js';
import { Ties, Tin } from './mind-tin.js';
import { Mua } from './mind-mua.js';
import { Social } from './social.js';

for (const [k, v] of Object.entries({ toi_gan: { r: 0, v: 0, a: 0, nho: 0 }, can_nhan: { r: 7, tai: 1, v: -0.02, a: 0.08, nho: 0 } })) if (!EV[k]) EV[k] = v; // toi_gan: mình lại gần ai đó · can_nhan: có người buông lời cằn nhằn
export const ROS = { low: 6, medium: 10, high: 14 }, RAYS = 3, RANGE = 26, NOTICE = 0.16; // số người để ý theo chất lượng · tia mỗi khung · trong bao nhiêu mét · chú ý tới mức nào thì phản ứng
const SIT = new Set(['sit', 'tea', 'sitphone', 'sitwork']), BUSY = new Set(['work', 'sitwork']);
const KHO = { wave: 'vay', startle: 'giatminh', point: 'chi', cover: 'chedau', chat: 'khoatay', cross: 'chong', pickup: 'nhat' }; // tên trong kho tư thế của tổ thân thể (actors/pose.js), có thì dùng
// đoạn hoạt hình chưa có thì lùi về đoạn gần nghĩa nhất; người đang ngồi thì không được bật dậy. null: giữ nguyên dáng đang có
const BACK = { wave: 'talk', cover: 'phone', point: 'talk', pickup: 'work', chat: 'talk', cross: 'lean', startle: null, nod: null }, BACKSIT = { wave: 'tea', phone: 'sitphone', chat: 'tea', point: 'tea', work: 'sitwork', nod: 'sit', cross: 'sit', startle: 'sit' };

export class Mind {
  constructor() { this.name = 'mind'; this.sim = null; this.M = new Map(); this.moods = new Map(); this.sight = new Map(); this.ros = []; this.live = []; this.jobs = []; this.hubs = []; this.wait = []; this.hist = []; this.fns = []; this.rosT = 0; this.stats = { ev: 0, biet: 0, lam: 0, tia: 0, chan: 0, mo: 0 }; this.social = new Social(this); this.mua = new Mua(this); }
  start(sim) { this.sim = sim; this.max = ROS[sim.g.quality.name] || 10; this.ties = new Ties(sim.life); this.tin = new Tin(sim, this.ties); sim.bus.on('*', (e) => this.hear(e)); this.social.start(sim); this.mua.start(sim); }
  // ----- cửa cho hệ khác -----
  // Đặt phản ứng đang diễn. re như hợp đồng ở actors/crowd.js, thêm: pri 0 trò chuyện, trú mưa · 1 liếc, chào · 2 phản ứng với sự kiện (mặc định) · 3 truyện và hệ cần chắc chắn.
  // Đang diễn việc quan trọng hơn thì trả về null. cause: sự kiện trên bus đã gây ra nó.
  react(a, re, cause = null) {
    if (!a || a.gone) return null; const pri = re.pri ?? 2; if (a.re && a.re.t > 0.12 && (a.re.pri ?? 2) > pri) return null; if (!cause) this.stats.mo++;
    a.re = { t: 1.5, ...re, clip: re.clip ? this.clip(a, re.clip) : undefined, pri, e: cause }; this.stats.lam++; if (pri > 0 && a.b) { const h = { play: this.sim.clock.play, pid: a.pid, name: a.b.name, ten: re.ten || re.mat || '', e: cause, type: cause ? cause.type : '' }; this.hist.push(h); if (this.hist.length > 60) this.hist.shift(); for (const f of this.fns) f(a, a.re, cause); } return a.re;
  }
  onReact(fn) { this.fns.push(fn); return this; }                            // fn(a, re, e): có người vừa phản ứng (re.ten: 'cau', 'cuoi', 'vay', 'gat'...; cho thoại, tiếng, nét mặt)
  later(a, sec, re, cause) { this.wait.push({ at: this.sim.clock.play + sec, a, re, cause }); }
  lag(b, seed, ear) { return delay(b, seed, ear); }
  mood(pid, b = null) { const a = b ? { b } : this.sim.find(pid), m = this.moods.get(pid); return a && a.b ? moodAt(m, a.b, this.sim.clock.t) : 0; } // -1 tệ .. 1 vui
  why(pid) { return why(this.moods.get(pid), this.sim.clock.t); }            // cớ nặng nhất trong lòng: { type, who, v, ago, n, vi, en } | null
  heard(pid) { return this.tin.heard(pid); }                                 // tin đã nghe: [{ k, hop, tu, la, tone, line, mine... }]
  tie(p, q) { return this.ties.of(p, q); }                                   // { la, w } | null
  like(pid) { const r = this.sim.memory.get(pid); return clamp((r ? r.thien : 0) + this.tin.rep(pid), -1, 1); } // thiện cảm với mình, kể cả phần nghe kể
  murmur() { return this.social.murmur(); }
  peek(pid) { const a = this.sim.find(pid), M = this.M.get(pid), T = this.sim.clock.t; return { mood: a && a.b ? +this.mood(pid).toFixed(2) : null, vi_sao: this.why(pid), chu_y: M ? +M.att.toFixed(2) : 0, dang: a && a.re ? { ten: TEN[a.re.ten] || a.re.ten, vi: a.re.e ? this.sim.bus.why(a.re.e) : null } : null, mua: this.mua.peek(pid), noi: a ? this.social.with(a) : null, gap: this.sight.get(pid) || null, nghe: this.heard(pid).slice(0, 4), thien: +this.like(pid).toFixed(2), gan_day: this.hist.filter((h) => h.pid === pid).slice(-5), T }; }

  vip(a) { return this.sim.g.crowd.vip.includes(a); }
  sits(a) { return a.sat || SIT.has(a.clip); }
  clip(a, k) {
    const C = this.sim.g.crowd, R = ((C.bodies || C).bake || {}).ranges; if (!R) return k; const v = KHO[k] || k;
    if (this.sits(a)) return R[`sit${k}`] ? `sit${k}` : R[`ngoi_${v}`] ? `ngoi_${v}` : SIT.has(k) ? k : BACKSIT[k];
    return R[k] ? k : R[v] ? v : BACK[k] || undefined;
  }
  of(a) { let M = this.M.get(a.pid); if (!M) { M = { pid: a.pid, a, b: a.b, att: 0, attT: 0, next: this.sim.clock.play + hash(a.b.s, 180) * 0.25, q: [], seq: [], cur: null, cool: 0, look: 0, use: 0 }; this.M.set(a.pid, M); if (this.M.size > 160) this.sweep(); } if (M.a !== a) { M.a = a; M.seq.length = 0; M.cur = null; } M.use = this.sim.clock.play; return M; }
  sweep() { const now = this.sim.clock.play; for (const [k, M] of this.M) if (now - M.use > 30) this.M.delete(k); }
  heart(a) { let m = this.moods.get(a.pid); if (!m) { this.moods.set(a.pid, (m = blank())); if (this.moods.size > 200) this.moods.delete(this.moods.keys().next().value); } a.mood = m; return m; }

  // ----- 1. một việc vừa xảy ra: tới tai mắt ai? -----
  hear(e) {
    const K = EV[e.type]; if (this.quiet()) return; if (!K.r) { if (e.wit) this.tin.add(e, e.wit, { ct: e.ct, line: e.line, j: e.j }); return; } // không ở trong tầm mắt ai, nhưng người phát tự nói ai chứng kiến
    if (e.type === 'mua' || e.type === 'tanh' || (e.type === 'chao' && e.who !== 'minh')) return; // mưa có mind-mua.js, người ta chào nhau có social.js
    this.stats.ev++; const g = { e, n: 0, wit: [] }, add = (a) => { const d = Math.hypot(a.x - e.x, a.z - e.z); if (a.pid === e.who || d > K.r) return; g.n++; this.jobs.push({ g, e, K, a, d }); };
    if (e.to && e.to !== 'minh') { const v = this.sim.find(e.to); if (v && !this.ros.includes(v) && v.b && !this.vip(v)) add(v); } for (const a of this.ros) if (!a.gone) add(a);
  }
  sense(j) {
    const { g, e, K, a, d } = j, now = this.sim.clock.play; g.n--; if (!a.gone) {
      const M = this.of(a), to = e.to === a.pid, dot = facing(a, e.x, e.z); let wall = false; if (d > 1.5 && K.r < FAR && !to) { this.stats.tia++; wall = blocked(this.sim.g.nav, a.x, a.z, e.x, e.z); if (wall) this.stats.chan++; }
      const p = reach(e, K, d, dot, wall); if (p) { this.fade(M, now); M.att = Math.min(1.5, M.att + p.l * (0.6 + a.b.tinh.to * 0.8)); if (to || M.att > NOTICE || (e.ngoi && d < 3.5 && this.sits(a))) { /* có người kéo ghế ngồi ngay bên: ai cũng biết */ this.stats.biet++; if (p.saw) g.wit.push(a.pid); M.q.push({ at: Math.max(now, e.play + delay(a.b, e.id, p.ear)), e, K, p, d, to, open: !wall }); if (!this.live.includes(M)) this.live.push(M); } } }
    if (!g.n && g.wit.length && (e.nho ?? K.nho) >= 0.2) this.tin.add(e, g.wit, { ct: e.ct });
  }
  fade(M, now) { M.att = Math.max(0, M.att - (now - M.attT) * 0.25); M.attT = now; }

  // ----- 2. tới lúc người ấy phản ứng -----
  fire(M, s) {
    // quyết định trước, rồi mới thấm vào lòng: ngoái lại mà không vướng tường thì thấy luôn ai vừa làm
    const { e, K, p, to } = s, a = M.a, b = a.b, C = this.sim.clock, now = C.play, mem = this.sim.memory, H = this.heart(a), n = times(H, e.type, e.who || null, C.t), m0 = moodAt(H, b, C.t);
    const walk = !this.sits(a) && !a.idle, lv = mem.level(a.pid), like = this.like(a.pid), near = this.beside(a, e), k = e.show ? choose({ dong: near.dong, ban: near.ban, b, e, K, p, d: s.d, m: m0, n, lv, like, sit: this.sits(a), walk, busy: BUSY.has(a.clip) || a.vendor, rain: C.rain > 0.2, to, gap: now < M.cool }) : 'lo';
    if (s.open && (k === 'ngoai' || k === 'giat' || k === 'cau')) p.saw = true; const minh = e.who === 'minh' && (p.saw || to);
    // trong lòng: nóng tính thì bực nhiều hơn, tốt bụng thì vui lây hơn; nghe mà không biết ai thì không giận ai cả
    const w = K.v ? feel(H, K.v < 0 ? (e.type === 'suyt' || e.type === 'sam' ? 'so' : 'buc') : 'vui', K.v * (0.5 + 0.5 * e.mag) * (to ? 1.3 : 0.55 + 0.45 * p.l) * (K.v < 0 ? 0.6 + 0.8 * b.tinh.nong : 0.6 + 0.8 * b.tinh.tot), C.t, { type: e.type, who: p.saw || to ? e.who || null : null, id: e.id }) : 0;
    if (minh && a.pid[0] !== 'v') { // nhớ điều mình đã làm trước mắt người ta
      const nho = Math.max((e.nho ?? K.nho) * (0.5 + 0.5 * e.mag) * (to ? 1.15 : 0.7), k === 'cau' ? 0.36 : 0); if (nho >= 0.14) mem.learn(a.pid, e.type, { w: Math.min(1, nho), src: 'thay', x: e.ct ?? null }); if (Math.abs(w) > 0.03) mem.like(a.pid, w * (to ? 0.5 : 0.25)); }
    if (minh && k === 'cau' && n >= 2 && K.nho < 0.2) this.tin.add(e, [a.pid], { j: 0.45 }); // chọc mãi thì thành chuyện để kể
    if (k === 'giat' || k === 'ne') M.cool = now + 20; if (k === 'lo') return; if ((k === 'giat' || k === 'ngoai' || k === 'liec' || k === 'hoi') && walk && p.saw && s.d < 17 && LOOK.has(e.type) && b.tinh.to - 0.6 * b.tinh.voi > -0.08 && C.rain < 0.2) M.q.push({ at: now + 1 + 1.5 * hash(b.s ^ e.id, 184), e, tiep: 1 }); // hoàn hồn rồi thì tò mò lại gần xem
    if (k === 'xem' && this.watch(M, e)) return;
    const src = e.who === 'minh' && p.saw ? this.sim.g.player.pos : { x: e.x, z: e.z }; this.run(M, k === 'xem' ? 'dung' : k, e, src, p);
    if (k === 'cau' && !e.said && (e.who === 'minh' || to) && hash(e.id, 181) < 0.6 * this.sim.bus.fade(e)) { e.said = 1; this.sim.bus.emit('can_nhan', { x: a.x, z: a.z, who: a.pid, to: e.who || null, mag: 0.5, from: e }); }
  }
  // quanh người này: ai sát bên nhất (để quay sang hỏi), và mấy người đã xoay ra vì cùng một việc
  beside(a, e) { let ban = null, bd = 4, dong = 0; for (const q of this.sim.g.crowd.all) { if (q === a || q.gone || !q.b) continue; const d = (q.x - a.x) ** 2 + (q.z - a.z) ** 2; if (d > 25) continue; if (q.re && q.re.e === e && (q.re.turn || q.re.ten === 'giat')) dong++; if (d < bd && (this.sits(a) ? this.sits(q) : q === a.friend || q.mate === a || a.mate === q)) { bd = d; ban = q; } } return { ban, dong }; }
  // diễn một lựa chọn: xếp chuỗi động tác, cái sau nối cái trước
  run(M, k, e, look, p = null, pri = 2) {
    const a = M.a, b = a.b, r = (i) => hash(b.s ^ Math.imul(e.id, 15485863), 190 + i), seq = acts(k, { b, e, look, walk: !this.sits(a) && !a.idle, p, r, spot: a, seat: this.sits(a), ban: e.type === 'toi_gan' ? null : this.beside(a, e).ban }); if (!seq.length) return false;
    for (const q of seq) { q.pri = pri; q.ten = q.ten || k; q.e = e; } if (!this.react(a, seq[0], e)) return false; M.cur = a.re; M.seq = seq.slice(1); return true;
  }
  // xúm lại xem: mỗi đám đông vài chỗ đứng trên một vòng quanh việc ấy, ai xem chán thì đi, không cùng lúc
  watch(M, e) {
    const a = M.a, now = this.sim.clock.play, nav = this.sim.g.nav; let h = this.hubs.find((q) => (q.x - e.x) ** 2 + (q.z - e.z) ** 2 < 16); if (!h) { h = { x: e.x, z: e.z, e, n: 0, in: 0, end: now + 30, at: [] }; this.hubs.push(h); if (this.hubs.length > 4) this.hubs.shift(); }
    if (h.n >= 6 || now > h.end || a.vendor || a.mate) return false; const g0 = Math.atan2(a.x - h.x, a.z - h.z), pt = this._p || (this._p = { x: 0, z: 0 });
    for (let i = 0; i < 9; i++) { const g = g0 + (i & 1 ? 1 : -1) * Math.ceil(i / 2) * 0.5, R0 = 2 + (i % 3) * 0.55 + (h.n % 2) * 0.4; for (let R = R0; R < 9; R++) { pt.x = h.x + Math.sin(g) * R; pt.z = h.z + Math.cos(g) * R; if (!nav.onRoad(pt.x, pt.z)) break; } if (h.at.some((q) => (q.x - pt.x) ** 2 + (q.z - pt.z) ** 2 < 0.45) || nav.onRoad(pt.x, pt.z)) continue; const x = pt.x, z = pt.z; if (nav.collide(pt, 0.3) && Math.hypot(pt.x - x, pt.z - z) > 0.4) continue;
      const to = { x: pt.x, z: pt.z }, d = Math.hypot(a.x - to.x, a.z - to.z), r = (k) => hash(a.b.s ^ e.id, 200 + k), stay = 5 + 10 * r(1) * (0.6 + a.b.tinh.to); h.at.push(to); h.n++; const seq = [{ t: d / 1.1 + 0.8, to, look: h, v: 1.15 }, { t: stay * 0.6, v: 0, turn: 1, look: h, clip: r(2) < 0.25 ? 'phone' : r(2) < 0.45 ? 'cross' : undefined }, { t: stay * 0.4, v: 0, turn: 1, look: h, clip: r(3) < 0.4 ? 'point' : undefined }]; for (const q of seq) { q.pri = 2; q.ten = 'xem'; q.e = e; }
      if (!this.react(a, seq[0], e)) return false; M.cur = a.re; M.seq = seq.slice(1); if (h.n === 3 && e.type !== 'tu_tap') this.sim.bus.emit('tu_tap', { x: h.x, z: h.z, mag: 0.5, from: e }); return true; }
    return false;
  }

  // ----- 3. nhịp thường của người đang để ý: mình tới gần, mình phóng xe tới -----
  look(M, now) {
    const a = M.a, b = a.b, P = this.sim.g.player, p = P.pos, d = Math.hypot(p.x - a.x, p.z - a.z); this.fade(M, now); if (d > 13 || M.q.length || (a.re && (a.re.pri ?? 2) > 1)) return; const dot = facing(a, p.x, p.z); if (d > NEAR && dot < (this.sim.memory.level(a.pid) ? -0.1 : 0.3)) return; // mặt quen thì liếc nghiêng cũng nhận ra
    const ride = P.mode === 'bike' && P.speed > 5 && (a.x - p.x) * Math.sin(P.yaw) + (a.z - p.z) * Math.cos(P.yaw) > 0, S = this.sight.get(a.pid), lv = this.sim.memory.level(a.pid), far = ride ? 13 : lv ? 8.5 : 6; if (S && now - S.p < 90) S.p = now; if (d > far) return;
    if (now < (M.kh || 0) || (ride ? now < M.cool : now < M.look && !(lv && S && !S.hi))) return; const run = !ride && P.speed > 3; M.att += 0.25 * (1 - d / far) * (0.8 + b.tinh.to) * (ride ? 3.2 : run ? 2 : lv ? 2.4 : 1.1); if (M.att < 0.22) return; if (d > NEAR) this.stats.tia++;
    if (d > NEAR && blocked(this.sim.g.nav, a.x, a.z, p.x, p.z)) { M.att = 0; M.kh = now + 2.5; return; } this.seen(a, now); if (this.social.busy(a) && !ride && lv < 1) return;
    const so = this.sim.memory.recall(a.pid, 'suyt'), k = meetHow({ b, lv, like: this.like(a.pid), ride, so, r: hash(b.s ^ (now | 0), 182) }); M.look = now + 25 + 30 * hash(b.s, 183) + (S ? Math.min(60, S.n * 8) : 0); M.att = 0; if (ride) M.cool = now + 7; if (k === 'lo' || (k === 'ne' && this.sits(a))) return; // nhìn một lần rồi thôi
    if ((k === 'gat' || k === 'vay') && S && S.hi && now - S.hi < 150) return; const e = this.sim.bus.emit('toi_gan', { x: p.x, z: p.z, who: 'minh', to: a.pid, mag: 0.4 }); if (e) M.q.push({ at: now + delay(b, e.id, false), e, k, d });
  }
  // gặp mặt: mỗi lần đi khuất rồi gặp lại tính một lần; gặp lại đúng quãng ấy thì quen dần
  seen(a, now) {
    if (a.pid[0] === 'v') return; const day = this.sim.clock.day; let S = this.sight.get(a.pid); if (!S) { this.sight.set(a.pid, (S = { n: 0, d: day, p: -1e9, x: a.x, z: a.z, hi: 0 })); if (this.sight.size > 240) this.sight.delete(this.sight.keys().next().value); }
    if (now - S.p > 90 || S.d !== day) { S.n++; if (S.n >= 2 && Math.hypot(a.x - S.x, a.z - S.z) < 80) this.sim.memory.meet(a.pid, S.d !== day ? 0.6 : 0.25); S.x = a.x; S.z = a.z; S.d = day; } S.p = now;
  }
  greet(M, s) { // chào mình trước khi mình kịp làm gì
    const a = M.a, now = this.sim.clock.play, S = this.sight.get(a.pid); if (!this.run(M, s.k, s.e, this.sim.g.player.pos, null, 1)) return; if (s.k === 'gat' || s.k === 'vay') { if (S) S.hi = now; this.sim.bus.emit('chao', { x: a.x, z: a.z, who: a.pid, to: 'minh', mag: s.k === 'vay' ? 0.7 : 0.4, kieu: s.k, from: s.e }); }
  }
  // mình phóng xe sát người ta
  brush(now) {
    const P = this.sim.g.player; if (P.mode !== 'bike' || Math.abs(P.speed) < 5.5) return; const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), p = P.pos, v = Math.abs(P.speed);
    for (const a of this.sim.g.crowd.all) { const dx = a.x - p.x, dz = a.z - p.z; if (dx * dx + dz * dz > 6 || !a.b || a.gone || this.vip(a) || Math.abs((a.y || 0) - (P.y || 0)) > 2) continue; const f = dx * fx + dz * fz, s = Math.abs(dx * fz - dz * fx); if (s > 1.45 || f > 0.8 || f < -1.2 || (a.suytT || 0) > now) continue; a.suytT = now + 8; this.sim.bus.emit('suyt', { x: a.x, z: a.z, who: 'minh', to: a.pid, mag: clamp((v - 3.5) / 8, 0.3, 1) * clamp(1.7 - s, 0.4, 1), v }); }
  }
  quiet() { const s = this.sim.g.story; return !!(s && s.busy); }

  update(dt) {
    const now = this.sim.clock.play, W = this.wait; if (this.quiet()) { this.jobs.length = W.length = 0; for (const M of this.live) { M.q.length = M.seq.length = 0; } this.live.length = 0; return; } // truyện đang diễn: cả phố nín thở
    if ((this.rosT -= dt) <= 0) this.roster(now); this.brush(now);
    for (let k = 0; k < RAYS && this.jobs.length; k++) this.sense(this.jobs.shift());
    for (const M of this.live) {
      const a = M.a; if (a.gone) continue; if (M.seq.length && a.re !== M.cur) { if (!a.re) { if (this.react(a, M.seq[0], M.seq[0].e)) M.cur = a.re; M.seq.shift(); } else M.seq.length = 0; }
      for (let i = 0; i < M.q.length; i++) if (M.q[i].at <= now) { const s = M.q.splice(i--, 1)[0]; if (s.tiep) { if (!a.re || a.re.e === s.e) { a.re = null; if (!this.watch(M, s.e)) this.run(M, 'dung', s.e, s.e); } } else if (s.k) this.greet(M, s); else this.fire(M, s); }
      if (now >= M.next) { M.next = now + 0.25; this.look(M, now); } }
    for (let i = W.length - 1; i >= 0; i--) if (W[i].at <= now) { const w = W[i]; W[i] = W[W.length - 1]; W.pop(); this.react(w.a, w.re, w.cause); }
    this.social.update(dt); this.mua.update(dt); if (!this.jobs.length) this.tin.idle();
  }
  // ai đang ở mức để ý: gần nhất trước, người quen được ưu tiên
  roster(now) {
    this.rosT = 0.4; const p = this.sim.g.player.pos, mem = this.sim.memory, L = this._L || (this._L = []); L.length = 0; for (const a of this.sim.g.crowd.all) { if (!a.b || a.gone || this.vip(a)) continue; const d = Math.hypot(a.x - p.x, a.z - p.z); if (d < RANGE) { a._d = d - mem.level(a.pid) * 3; L.push(a); } }
    L.sort((x, y) => x._d - y._d); this.ros.length = 0; for (let i = 0; i < L.length && i < this.max; i++) this.ros.push(L[i]); const live = this.live; const all = this.sim.g.crowd.all; for (let i = live.length - 1; i >= 0; i--) if ((!live[i].q.length && !live[i].seq.length) || live[i].a.gone || !all.includes(live[i].a)) { live[i].q.length = live[i].seq.length = 0; /* người đã khuất thì thôi nghĩ hộ họ */ live[i] = live[live.length - 1]; live.pop(); }
    for (const a of this.ros) { const M = this.of(a); if (!live.includes(M)) live.push(M); if (!a.mood && this.moods.has(a.pid)) a.mood = this.moods.get(a.pid); } this.hubs = this.hubs.filter((h) => h.end > now);
  }

  // ----- lưu: chỉ phần khác đi vì người chơi -----
  save() { const T = this.sim.clock.t, m = {}, s = {}; let k = 0; for (const [id, M] of [...this.moods].reverse()) { if (id[0] === 'v' || k > 40) continue; const p = packMood(M, T); if (p.length) { m[id] = p; k++; } } k = 0; for (const [id, S] of [...this.sight].sort((a, b) => b[1].n - a[1].n || b[1].d - a[1].d)) if (k++ < 120) s[id] = [S.n, S.d, Math.round(S.x), Math.round(S.z)]; return { m, s, t: this.tin.save() }; }
  load(o) { for (const id in o.m || {}) this.moods.set(id, unpackMood(o.m[id])); for (const id in o.s || {}) { const [n, d, x, z] = o.s[id]; this.sight.set(id, { n, d, x, z, p: -1e9, hi: 0 }); } if (o.t) this.tin.load(o.t); }
  reset() { this.M.clear(); this.moods.clear(); this.sight.clear(); this.tin.list.length = 0; this.tin.map.clear(); this.live.length = this.ros.length = this.jobs.length = 0; }
}
