// Dọn dẹp và ơn nghĩa quanh một món đồ: ai đứng dậy, ai đi ra nhặt, bê về đâu, cảm ơn hay trách ai, và nhớ gì về Minh.
// Người đi nhặt là người thật đang ở phố (bà chủ, khách vừa bật dậy, người qua đường tốt bụng): lớp này chỉ đặt a.di = { x, z } cho actors/crowd.js bước tới, xong việc thì trả về đúng chỗ ngồi hay chuyến đi cũ.
// Món nào không ai nhìn thấy thì về chỗ trên giấy, không diễn.
import { hash, clamp } from '../core/util.js';
import { lang } from '../ui/i18n.js';

const TOIDA = 6, GIA = { r: { w: 3, closed: false }, foot: true, p: [0, 0, 1, 0], cum: [0, 1], len: 1 }; // số người cùng đi dọn · GIA: lối đi giả cho người đang rời ghế
const PHA = { dung: 1, toi: 22, cui: 1, mang: 26, dat: 0.8, ve: 26 }; // mỗi chặng lâu nhất bao nhiêu giây
// xưng hô: người nói tự gọi mình, gọi Minh (Minh ngoài hai mươi)
const xung = (b) => (b.age >= 62 ? [b.fem ? 'bà' : 'ông', 'cháu'] : b.age >= 54 ? ['bác', 'cháu'] : b.age >= 45 ? [b.fem ? 'cô' : 'chú', 'cháu'] : b.age >= 27 ? [b.fem ? 'chị' : 'anh', 'em'] : ['em', 'anh']);
const LOI = {
  minh: [['Ối, từ từ thôi {b}! Đổ hết đồ của {a} rồi.', 'Whoa, slow down! You’ve knocked my things over.'], ['Kìa, đi đứng thế à?', 'Hey, watch where you’re going!'], ['{B} ơi, đổ rồi kìa!', 'Hey, that’s fallen over!']],
  lai: [['Lại là {b} à?', 'You again?'], ['Hôm nay {b} va mấy lần rồi đấy.', 'How many times is that today?']],
  xe: [['Ơ cái xe kia!', 'Oi, you on the bike!'], ['Đấy, vỉa hè mà cũng không yên.', 'See? Not even the pavement is safe.'], ['Đi với chả đứng.', 'Some people’s driving.']],
  troi: [['Gió to thế không biết.', 'What a wind.'], ['Bay hết đồ rồi.', 'There go my things.']],
  on: [['{A} xin nhá!', 'Ah, thank you!'], ['Quý hoá quá, cảm ơn {b}.', 'That’s kind of you, thanks.'], ['Cảm ơn {b} nhá.', 'Thanks, dear.']],
  tha: [['Ừ, dựng lên là được rồi. Đi chậm thôi nhá.', 'All right, no harm done. Go slower next time.'], ['Thôi không sao, {b} cứ đi đi.', 'It’s fine, off you go.']],
  tra: [['Tưởng {b} mang đi luôn rồi cơ.', 'I thought you’d walked off with it.'], ['Ừ, để đấy cho {a}.', 'Right, just leave it there.']],
  mang: [['Ơ, {b} mang đi đâu đấy?', 'Hey, where are you taking that?'], ['Dùng xong nhớ trả {a} đấy nhá!', 'Bring it back when you’re done!']],
  nhoLuc: [['Lúc nãy làm đổ rồi đi thẳng luôn đấy nhá.', 'You knocked it over earlier and just drove off.']],
  nhoHom: [['Hôm nọ {b} làm đổ đồ của {a} rồi đi mất nhá.', 'The other day you knocked my things over and took off.']],
  nhoOn: [['{B} hôm nọ dựng đồ hộ {a} đây mà.', 'You’re the one who helped me pick things up.']],
  nhoMang: [['Đồ của {a}, {b} mang đi đâu rồi?', 'Where did you take my things, then?']],
  giup: [['Cảm ơn nhá!', 'Cheers!']],
};
const hoa = (s) => s[0].toUpperCase() + s.slice(1);

export class DonDep {
  constructor(props, sim) { this.P = props; this.sim = sim; this.N = new Map(); this.no = new Map(); this.daNoi = new Map(); this.t2 = 0; this.t1 = 0; this.xet = 0; this.onT = new Map(); this.sau = []; this.mang = null; this.dem = { di: 0, xong: 0, bo: 0, giay: 0 }; }
  get C() { return this.sim.g.crowd; }
  chu(o) { return o.owner ? this.C.all.find((a) => a.pid === o.owner && !a.gone) || null : null; }
  noi(a, k, sec = 3) { const S = this.sim, L = LOI[k], q = L[(hash(a.b.s, (S.clock.play | 0) & 63) * L.length) | 0], [x, y] = xung(a.b), vi = q[0].replace(/\{a\}/g, x).replace(/\{b\}/g, y).replace(/\{A\}/g, hoa(x)).replace(/\{B\}/g, hoa(y)), line = [vi, q[1]]; if (S.by.talk.offers) S.say(a, line, sec); else S.g.hud.toast(line[lang() === 'en' ? 1 : 0], sec + 1, this.ten(a, x), a.b.fem ? '👵' : '🧓', true); }
  ten(a, x) { const nha = a.role === 1 || a.role === 3; return this.sim.memory.level(a.pid) > 1 ? `${hoa(x)} ${a.b.name}` : lang() === 'en' ? (nha ? 'Stall owner' : a.b.fem ? 'Woman nearby' : 'Man nearby') : nha ? `${hoa(x === 'em' ? (a.b.fem ? 'cô' : 'anh') : x)} chủ hàng` : `${hoa(x === 'em' ? (a.b.fem ? 'cô' : 'anh') : x)} ngồi gần đấy`; } // chưa quen thì chỉ biết là chủ hàng
  hen(giay, fn) { this.sau.push([this.sim.clock.play + giay, fn]); }
  // chỗ này người chơi có đang nhìn thấy không
  thayDuoc(x, z) { const e = this.sim.g.camera.matrixWorld.elements, dx = x - e[12], dz = z - e[14], d = Math.hypot(dx, dz); if (d < 9) return true; if (d > 62) return false; const l = Math.hypot(e[8], e[10]) || 1; return (dx * -e[8] + dz * -e[10]) / (d * l) > 0.4; }

  // ----- đồ vừa đổ -----
  khiDo(e) {
    const o = e.vat, S = this.sim; if (!o || o.tay) return; const chu = this.chu(o), minh = e.mine; if (chu && minh && !this.no.has(o.owner)) this.no.set(o.owner, { t: S.clock.play, x: chu.x, z: chu.z, n: 0, mon: o.kind }); if (chu && minh) this.no.get(o.owner).n++;
    if (S.g.story && S.g.story.busy) return; const ngoi = o.cho && this.C.folk.find((f) => f.pid === o.cho); // ghế bật khỏi chỗ thì người đang ngồi phải đứng dậy, dù có ai nhìn hay không
    if (ngoi && !this.N.has(ngoi.pid) && Math.hypot(o.x - ngoi.x, o.z - ngoi.z) > 0.25) this.cu(ngoi, o, 1.2);
    if (!e.show || !chu || this.N.has(chu.pid)) return; const xa = Math.hypot(chu.x - o.x, chu.z - o.z); if (xa > 22) return;
    S.react(chu, { t: 5, clip: 'stand', look: o, turn: 1 }, e); const now = S.clock.play; if (now - (this.onT.get(chu.pid) ?? -99) < 9) return; this.onT.set(chu.pid, now); const k = minh ? (S.memory.recall(chu.pid, 'lam_do') ? 'lai' : 'minh') : e.who === 'troi' ? 'troi' : e.who && e.who.startsWith('xe') ? 'xe' : null;
    if (minh) S.memory.learn(chu.pid, 'lam_do', { w: 0.4, x: o.kind }); if (k && (minh || hash(chu.b.s, now | 0) < 0.6)) this.hen(0.7, () => this.noi(chu, k));
  }
  // Minh dựng lên, trả về chỗ cũ. loai: 'giup' | 'tra_do'; bi: nó đang đổ, đang lạc (không phải tự tay Minh vừa bê đi)
  duocGiup(o, loai, ev, bi) {
    const S = this.sim, P = S.g.player.pos, base = { x: o.x, z: o.z, who: 'minh', to: o.owner, mag: bi ? 0.6 : 0.25, mon: o.kind }; if (bi || loai === 'tra_do') { if (!ev || !S.bus.emit(loai, { ...base, from: ev })) S.bus.emit(loai, base); } const mang = this.mang && this.mang.o === o ? this.mang : null; if (mang) this.mang = null;
    const chu = this.chu(o); if (!chu || Math.hypot(chu.x - P.x, chu.z - P.z) > 16) return; const no = this.no.get(o.owner), now = S.clock.play; this.no.delete(o.owner); if (!bi && !(mang && mang.noi)) return;
    if (bi) { S.memory.meet(o.owner, 0.3); S.memory.like(o.owner, no ? 0.04 : 0.15); if (!no) S.memory.learn(o.owner, 'dung_len', { w: 0.7, x: o.kind }); this.daNoi.set(`${o.owner}|dung_len`, S.clock.day); }
    if (now - (this.onT.get(`on${o.owner}`) ?? -99) < 10 || (S.g.story && S.g.story.busy)) return; this.onT.set(`on${o.owner}`, now); S.react(chu, { t: 3.5, look: P, clip: 'talk' }); this.hen(0.5, () => this.noi(chu, !bi ? 'tra' : no ? 'tha' : 'on'));
  }
  // chủ thấy Minh bê đồ của mình
  thay(o) { this.mang = { o, noi: false, xa: false }; const chu = this.chu(o); if (chu && !this.N.has(chu.pid) && Math.hypot(chu.x - o.x, chu.z - o.z) < 9) this.sim.react(chu, { t: 2.5, look: this.sim.g.player.pos }); }
  // mỗi giây: bỏ đi thì họ nhớ, quay lại thì họ nhắc (một lần cho mỗi chuyện)
  ghiNho() {
    const S = this.sim, P = S.g.player, x = P.pos.x, z = P.pos.z, M = S.memory; for (const [id, n] of this.no) if (Math.hypot(n.x - x, n.z - z) > 38) { M.learn(id, 'bo_di', { w: clamp(0.4 + n.n * 0.12, 0, 0.9), x: n.mon }); M.like(id, -0.12); this.daNoi.delete(`${id}|bo_di`); this.no.delete(id); } else if (S.clock.play - n.t > 240) this.no.delete(id);
    const m = this.mang; if (m) { const o = m.o, q = o.goc, d = Math.hypot(o.x - q.x, o.z - q.z); if (o !== this.P.tay && !o.giu) this.mang = null; else if (o.owner) { const chu = this.chu(o); if (!m.noi && d > 6 && chu && Math.hypot(chu.x - x, chu.z - z) < 18 && !this.ban()) { m.noi = true; S.react(chu, { t: 3, look: P.pos, clip: 'talk' }); this.noi(chu, 'mang'); } if (!m.xa && d > 45) { m.xa = true; M.learn(o.owner, 'mang_di', { w: 0.6, x: o.kind }); M.like(o.owner, -0.08); this.daNoi.delete(`${o.owner}|mang_di`); } } }
    if (P.speed > 2.5 || this.ban()) return; for (const f of this.C.folk) { if ((f.role !== 1 && f.role !== 3) || (f.x - x) ** 2 + (f.z - z) ** 2 > 20 || this.no.has(f.pid)) continue; for (const [k, l] of [['mang_di', 'nhoMang'], ['bo_di', 'nhoHom'], ['dung_len', 'nhoOn']]) { const r = M.recall(f.pid, k), id = `${f.pid}|${k}`; if (!r || this.daNoi.has(id) || (k === 'mang_di' && m)) continue; if (k === 'dung_len' && r.d === S.clock.day) continue; this.daNoi.set(id, S.clock.day); if (this.daNoi.size > 60) this.daNoi.delete(this.daNoi.keys().next().value); S.react(f, { t: 3.5, look: P.pos, clip: 'talk' }); this.noi(f, k === 'bo_di' && r.d === S.clock.day ? 'nhoLuc' : l, 4); return; } }
  }
  ban() { const s = this.sim.g.story; return !!(s && s.busy); }

  // ----- cử người -----
  cu(a, o, cho = 0.6) {
    const n = { a, o: null, viec: o, pha: 'dung', t: 0, cho, ghe: null, tay: null, them: [], so: 0, quan: o.quan }; if (a.seat) { const F = this.C.folk, i = F.indexOf(a); if (i < 0) return null; F.splice(i, 1); n.ghe = { x: a.x, z: a.z, yaw: a.yaw0, clip: a.clip, id: a.id }; Object.assign(a, { idle: false, seat: false, trip: null, path: GIA, s: 0, dir: 1, lat: 0, hand: 1, off: 0, mid: 0, push: 0, dist: 0, pause: 0, v: 0.85, vendor: false, clip: 'stand', mate: null, id: undefined }); this.C.people.push(a); this.C.away.add(a.pid); }
    a.di = { x: a.x, z: a.z }; o.nguoi = a.pid; this.N.set(a.pid, n); this.dem.di++; this.sim.react(a, { t: cho + 0.3, clip: 'stand', look: o, turn: 1 }, o.ev || null); return n;
  }
  // ai ra nhặt món này: chủ, người vừa ngồi trên nó, khách trong quán, rồi mới tới người qua đường
  timNguoi(o, don) {
    let best = null, bs = 1e9; const C = this.C, xet = (a, s) => { if (!a.b || a.b.kid || a.kid || a.gone || a.di || this.N.has(a.pid)) return; const d = Math.hypot(a.x - o.x, a.z - o.z); if (d > 26) return; s += d * 0.12 - a.b.tinh.tot; if (s < bs) { bs = s; best = a; } };
    for (const f of C.folk) { if (!f.seat || !f.id || !String(f.id).includes(',')) continue; if (f.pid === o.owner) xet(f, 0); else if (don && f.role !== 3) continue; else if (f.pid === o.cho) xet(f, 0.4); else if (Math.hypot(f.x - o.goc.x, f.z - o.goc.z) < 7) xet(f, 2.4); }
    if (!don && !best) for (const a of C.people) if (a.trip && !a.mate && !a.friend && !a.vendor && !a.sat && a.b.tinh.tot > 0.5 && Math.hypot(a.x - o.x, a.z - o.z) < 11) xet(a, 4); return best;
  }
  xaQua(o) { return Math.hypot(o.x - o.goc.x, o.z - o.goc.z) > (o.L.nho ? 6 : 16); } // văng xa quá thì chẳng ai đuổi theo giữa dòng xe, sáng mai quán bày cái khác
  duongDi(o) { return this.P.D.env.ground(o.x, o.z, o.y) < 0.08; }
  khongLay(o) { return !!o.tay || o.an || o.nuoc || o.nguoi || o.ngoi || o === this.P.tay || (o.giu && !this.duongDi(o)); }
  // món làm được ngay: chỗ về đã sẵn (bàn trước, bát đũa sau; đáy chồng trước, ghế trên sau)
  lamDuoc(o) { return this.P.sanSang(o) && !(o.L.nho && !o.goc.an && o.ban && !this.P.taiGoc(o.ban)); }
  phanCong() {
    const S = this.sim, now = S.clock.play, W = this.P, Pl = S.g.player.pos, giay = this._g || (this._g = []); giay.length = 0; let cu = 0;
    for (const o of W.viec) {
      if (W.taiGoc(o)) { W.viec.delete(o); o.do = false; o.bi = false; W.ghiCho(o); continue; } if (o.trong && o.goc.vao !== o.trong && o.giu) continue; const don = !o.bi; if (o.t0 < 0) { const r = hash((o.x * 97) | 0, (o.z * 89) | 0); o.t0 = now + (o.nuoc ? 40 : don ? 2 + r * 6 : this.duongDi(o) ? 9 + r * 5 : this.chu(o) ? 11 + r * 14 : 24 + r * 34); } if (now < o.t0) continue;
      const kin = !this.thayDuoc(o.x, o.z) && !this.thayDuoc(o.goc.x, o.goc.z); if (kin && !o.nguoi && !o.tay && !o.giu && !o.ngoi && !(o.cho && don && this.C.folk.some((f) => f.pid === o.cho)) && Math.hypot(o.x - Pl.x, o.z - Pl.z) > (don ? 12 : 26)) { giay.push(o); continue; }
      if (this.khongLay(o) || this.ban() || cu >= 1 || this.N.size >= TOIDA || !this.lamDuoc(o) || this.xaQua(o)) continue; let k = 0; for (const n of this.N.values()) if (n.quan === o.quan) k++; if (k >= (don ? 1 : 2)) continue;
      if (don && o.cho) { const f = this.C.folk.find((q) => q.pid === o.cho); if (f) { if (!S.life.active.has(f.pid)) this.C.getUp(f) && this.C.folk.splice(this.C.folk.indexOf(f), 1); continue; } } // dọn hàng mà khách còn ngồi: khách đứng dậy về đã
      const a = this.timNguoi(o, don); if (a) { cu++; this.cu(a, o, 0.5); } else o.t0 = now + 3;
    }
    if (giay.length) { this.dem.giay += giay.length; W.veHet(giay); }
  }
  bo(o) { if (o.nguoi) { const n = this.N.get(o.nguoi); if (n && (n.viec === o || n.tay === o || n.them.includes(o))) { if (n.tay === o) n.tay = null; n.them = n.them.filter((q) => q !== o); if (n.viec === o) { n.viec = null; this.tiep(n); } } o.nguoi = null; } if (o.tay && o.tay !== 'minh') o.tay = null; }

  // ----- diễn từng chặng -----
  doi(n, pha) { n.pha = pha; n.t = 0; n.x0 = n.a.x; n.z0 = n.a.z; }
  // món kế tiếp của cùng quán, gần tay nhất
  tiep(n) { const a = n.a; let best = null, bd = 144; if (n.so < 14 && !this.ban()) for (const o of this.P.viec) { if (o.quan !== n.quan || this.khongLay(o) || o.dong || this.xaQua(o) || this.P.taiGoc(o) || !this.lamDuoc(o) || (o.t0 > this.sim.clock.play + 12 && !o.bi)) continue; if (!o.bi && o.cho && this.C.folk.some((f) => f.pid === o.cho)) continue; const d = (o.x - a.x) ** 2 + (o.z - a.z) ** 2 + (o.kind === 'ban' ? -9 : 0); if (d < bd) { bd = d; best = o; } } if (best && !(n.ghe === null && n.so > 1)) { n.viec = best; best.nguoi = a.pid; this.doi(n, 'toi'); } else this.doi(n, 've'); }
  clip(n, t) { const R = this.C.bake.ranges; this.sim.react(n.a, { t, clip: R.pickup ? 'pickup' : 'work', look: n.viec || n.a.di }); }
  tua(n, g, r) { const a = n.a, dx = g.x - a.x, dz = g.z - a.z, d = Math.hypot(dx, dz) || 1; if (d > r) { a.di.x = g.x - (dx / d) * r * 0.85; a.di.z = g.z - (dz / d) * r * 0.85; return false; } a.di.x = a.x; a.di.z = a.z; return true; } // bước tới cách g một tầm tay
  buoc(n, dt) {
    const a = n.a, W = this.P, D = W.D, o = n.viec; n.t += dt; a.pause = 0; a.wait = false; const het = n.t > PHA[n.pha];
    if (n.pha === 'dung') { if (n.t < n.cho) return; if (!o || o.tay || !this.lamDuoc(o) || o.giu) { if (o) o.nguoi = null; n.viec = null; this.tiep(n); } else if (!o.dong || n.t > n.cho + 6) this.doi(n, 'toi'); return; }
    if (n.pha === 'toi') { if (!o || o.tay || o.an || o.nuoc || this.xaQua(o)) { if (o) o.nguoi = null; n.viec = null; this.tiep(n); return; } if (this.tua(n, o, 0.55) && !o.dong) { this.clip(n, 1); this.doi(n, 'cui'); } else if (het) this.chiu(n, o); return; }
    if (n.pha === 'cui') { if (!o) return this.tiep(n); if (n.t < 0.75) return; const bi = o.bi, ev = o.ev; if (o.gop.length && o.goc.vao !== o) for (const c of o.gop.slice()) if (c.goc.vao !== o) { D.roiChong(c); c.nguoi = null; } const b = o.gop.length ? o : D.nhac(o, a.pid); if (!b) { o.nguoi = null; n.viec = null; return this.tiep(n); } if (o.gop.length) { D.ra(o); o.tay = a.pid; } b.bi = bi; b.ev = ev; b.nguoi = a.pid; n.tay = b; W.ghiCho(b); if (b.L.nho) for (const c of W.viec) if (n.them.length < 3 && c.L.nho && c.quan === o.quan && c !== b && !this.khongLay(c) && !W.taiGoc(c) && this.lamDuoc(c) && Math.hypot(c.x - a.x, c.z - a.z) < 1.3) { D.nhac(c, a.pid); c.nguoi = a.pid; n.them.push(c); } W.canhBao(); this.doi(n, 'mang'); return; }
    if (n.pha === 'mang') { const b = n.tay; if (!b) return this.tiep(n); this.cam(n); if (this.tua(n, b.goc.vao || b.goc, 0.6)) { this.clip(n, 0.8); this.doi(n, 'dat'); } else if (het) { this.ve(b); n.tay = null; for (const c of n.them) this.ve(c); n.them = []; this.tiep(n); } return; }
    if (n.pha === 'dat') { const b = n.tay; if (!b) return this.tiep(n); if (n.t < 0.5) return this.cam(n); n.tay = null; const bi = b.bi, ev = b.ev; for (const c of [b, ...n.them]) if (W.sanSang(c)) this.ve(c); else { c.tay = null; c.nguoi = null; D.dat(c, a.x + Math.sin(a.yaw) * 0.6, a.z + Math.cos(a.yaw) * 0.6, a.yaw, a.y || 0); c.t0 = -1; W.viec.add(c); } n.them = []; n.viec = null; n.so++; this.dem.xong++; this.keu(b); if (bi && !n.ghe && b.owner) { const e = this.sim.bus.emit('giup', { x: a.x, z: a.z, who: a.pid, to: b.owner, mag: 0.4, from: ev || null }), chu = this.chu(b); if (e && chu && !this.ban()) { this.sim.react(chu, { t: 2.5, look: a, clip: 'talk' }, e); this.noi(chu, 'giup', 2); } } this.tiep(n); return; }
    if (!n.ghe) return this.xong(n); if (this.tua(n, n.ghe, 0.2) || het) { const ghe = this.gheCua(a.pid); if (ghe && !W.taiGoc(ghe) && !ghe.goc.an && ghe.quan.mo && !het && !this.khongLay(ghe) && this.lamDuoc(ghe) && n.so < 14) { n.viec = ghe; ghe.nguoi = a.pid; return this.doi(n, 'toi'); } this.xong(n); }
  }
  gheCua(pid) { for (const o of this.P.viec) if (o.cho === pid) return o; return null; }
  ve(o) { o.nguoi = null; o.tay = null; if (this.P.sanSang(o)) this.P.veCho(o); else { o.t0 = -1; this.P.viec.add(o); } }
  // đi mãi không tới được: để đấy, lát nữa người khác thử; quá ba lần thì chờ lúc vắng
  chiu(n, o) { o.nguoi = null; o.hong = (o.hong || 0) + 1; o.t0 = this.sim.clock.play + (o.hong > 2 ? 600 : 25); n.viec = null; this.dem.bo++; this.doi(n, 've'); }
  keu(o) { const g = this.sim.g, P = g.player.pos, d = Math.hypot(o.x - P.x, o.z - P.z); if (d < 22) g.audio.noise(0.05, o.L.m > 3 ? 500 : 1000, 1.2, 0.1 / (1 + d * 0.3), 'bandpass', 0, g.pan(o.x, o.z)); }
  // món trên tay: đồ nhẹ xách bên hông phải, đồ to bê trước bụng
  cam(n) { const a = n.a, D = this.P.D, s = Math.sin(a.yaw), c = Math.cos(a.yaw), y = (a.y || 0), k = a.scale || 1; let i = 0; for (const o of [n.tay, ...n.them]) { const xach = o.kind === 'ghe' || o.kind === 'xo' || o.kind === 'hop', f = xach ? 0.05 : o.L.nho ? 0.3 : 0.34 + (o.L.h || 0) * 0.3, r = xach ? 0.33 : o.L.nho ? (i % 2) * 0.16 - 0.08 : 0; D.taiCho(o, a.x + s * f - c * r, y + (xach ? 0.42 : o.L.nho ? 0.98 + (i >> 1) * 0.07 : 0.72) * k, a.z + c * f + s * r, a.yaw); i++; } }
  xong(n) {
    const a = n.a, g = n.ghe, C = this.C; this.N.delete(a.pid); a.di = null; if (n.viec) n.viec.nguoi = null; for (const o of [n.tay, ...n.them]) if (o) this.ve(o); if (!g) return; const i = C.people.indexOf(a); if (i >= 0) C.people.splice(i, 1); const ghe = this.gheCua(a.pid), dung = ghe && (ghe.goc.an || !this.P.taiGoc(ghe));
    if (i < 0) { if (!dung) C.away.delete(a.pid); return; } Object.assign(a, { idle: true, seat: true, path: null, x: g.x, z: g.z, yaw0: g.yaw, clip: g.clip, id: g.id }); if (dung && /^sit|^tea/.test(g.clip)) a.clip = 'stand'; C.folk.push(a); if (!dung) C.away.delete(a.pid); }
  // qua đêm, tua giờ: quán đã dọn lại hết, trừ món đang trên tay Minh
  quaDem(moi) { const W = this.P; for (const n of [...this.N.values()]) this.xong(n); if (moi) for (const [id] of W.D.lech) { const o = W.D.ds.get(id); if (o) W.viec.add(o); else W.D.lech.delete(id); } for (const q of W.quan.values()) { q.mo = W.gioMo(q, this.sim.clock.h); W.doiGoc(q); } const L = [...W.viec].filter((o) => o !== W.tay && !o.ngoi && (moi || !o.giu)); if (moi && this.sim.clock.jump === 0) { for (const o of L) { o.giu = false; o.bi = o.bi || false; o.t0 = -1; W.D.nho(o); } return; } for (const o of L) o.giu = false; W.veHet(L); }
  thoiHet() { for (const n of [...this.N.values()]) this.xong(n); this.no.clear(); this.daNoi.clear(); this.mang = null; this.sau.length = 0; }
  update(dt) {
    const now = this.sim.clock.play; for (let i = this.sau.length - 1; i >= 0; i--) if (now >= this.sau[i][0]) { const [, fn] = this.sau.splice(i, 1)[0]; if (!this.ban()) fn(); }
    if (this.N.size) for (const n of [...this.N.values()]) if (n.a.gone || !this.C.people.includes(n.a)) { this.xong(n); } else this.buoc(n, dt);
    if ((this.t2 -= dt) <= 0) { this.t2 = 0.5; if (this.P.viec.size) this.phanCong(); } if ((this.t1 -= dt) <= 0) { this.t1 = 1; this.ghiNho(); }
  }
  nhoLuu() { return [...this.daNoi]; }
  nhoNap(a) { this.daNoi = new Map((Array.isArray(a) ? a : []).filter((q) => Array.isArray(q) && typeof q[0] === 'string')); }
}
