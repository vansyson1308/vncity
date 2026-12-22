// Đồ vật rời trên phố: ghế nhựa, bàn, két bia, xô, bóng, nón, chậu cây... có khối lượng, có chủ, đổ được, bê được, nhớ chỗ mình bị bỏ lại.
// Danh sách do world/gen/life.js bày (extra.props của từng ô), thân thể do dovat.js lo, vẽ ở props_ve.js, người ra nhặt ở don_dep.js.
// Hợp đồng: near(x, z, r) · push(x, z, r, vx, vz, { who, from }) · carrying() · món { id, kind, x, y, z, yaw, vx, vz, mass, owner, home: { x, z, yaw }, upset }
import { hash, clamp } from '../core/util.js';
import { MON, MON_N } from '../world/gen/life.js';
import { DoVat, DO, THAN, lamNong } from './dovat.js';
import { DonDep } from './don_dep.js';
import { VeDo } from './props_ve.js';
import { lang } from '../ui/i18n.js';

const TRAN = { low: 20, medium: 60, high: 150 }, LOAI_XE = [THAN.xe, THAN.xe, THAN.xe, THAN.oto, THAN.oto, THAN.buyt], TAM_TAY = 1.06; // tâm món ngang lòng bàn tay khi bê (m, đo trên xương); món dạng hộp thì mặt trên ngang tay
const tr = (c) => c[lang() === 'en' ? 1 : 0], hoa = (s) => s[0].toUpperCase() + s.slice(1), GHE_MA = { visible: false, position: { set() {} } }; // ngồi lên chiếc ghế có sẵn: không cần ghế riêng của người chơi
const viet = (vi, en) => (o) => hoa(tr([vi.replace('#', o.L.ten[0]), en.replace('#', o.L.ten[1])]));
const DUNG = viet('Dựng # lên', 'Set # upright'), NHAT = viet('Nhặt # lên', 'Pick up #'), BE = viet('Bê #', 'Carry #');

export class Props {
  constructor() { this.name = 'props'; this.sim = null; this.o = new Map(); this.oc = new Map(); this.quan = new Map(); this.tay = null; this.viec = new Set(); this.va = new Map(); this.t4 = 0; this.t1 = 0; this.tTay = 0; this.xeN = 0; this.keu = 0; this.goi = null; this.dem = { do: 0, giup: 0, tra: 0, nhat: 0 }; this.held = null; }
  start(sim) {
    this.sim = sim; const g = sim.g; this.D = new DoVat(g.nav, { max: TRAN[g.quality.name] || 60 }); this.ve = new VeDo(g.scene, g.mats, g.quality.shadow > 0); this.don = new DonDep(this, sim); lamNong();
    g.player.tuThe = (P) => this.tuThe(P); sim.bus.on('do', (e) => this.don.khiDo(e)); g.chunks.onDo = () => this.doiO();
  }
  // ----- hợp đồng -----
  near(x, z, r = 20) { const out = []; for (const o of this.D.byBody) if (o && o.b >= 0 && (o.x - x) ** 2 + (o.z - z) ** 2 < r * r) out.push(o); return out; }
  push(x, z, r, vx, vz, { who = null, from = null } = {}) { return this.D.day(x, z, r, vx, vz, who, from, this.sim.clock.play) || null; }
  carrying() { return this.tay; }
  // ----- ô phố hiện ra, mất đi -----
  doiO() {
    this.D.ngay = Math.floor((this.sim.clock.t - 270) / 1440); if (this.held) { this.D.lech.set(this.held[0], [...this.held[1], this.D.ngay]); this.held = null; } // một ngày của quán bắt đầu lúc 4 giờ rưỡi sáng
    const L = this.sim.g.chunks.loaded; let doi = false; for (const [k, ds] of [...this.o]) { /* chép ra trước: botO ghi thêm khoá mới, duyệt thẳng thì vòng này không bao giờ hết */ const c = L.get(k); if (c && c.lod === 0 && this.oc.get(k) === c.props) continue; /* cùng ô mà dựng lại thì quán, ghế là vật mới: cất bộ cũ */ this.botO(k, ds); doi = true; }
    for (const [k, c] of L) if (c.lod === 0 && c.props && !this.o.has(k)) { this.themO(k, c); doi = true; } if (doi) { this.ve.xep(this.D.ds); this.D.moi.clear(); this.t4 = 0; } }
  botO(k, ds) { const P = this.sim.g.player.pos, giu = []; for (const o of ds) { if (o === this.tay || (o.tay || o.trong ? false : this.D.lech.has(o.id) && (o.x - P.x) ** 2 + (o.z - P.z) ** 2 < 8100)) { giu.push(o); continue; } this.don.bo(o); this.ghiCho(o, true); this.D.bot(o); this.viec.delete(o); } this.o.delete(k); this.oc.delete(k); const le = `${k}`.startsWith('le'), kl = le ? k : `le${k}`; if (giu.length) this.o.set(kl, [...(this.o.get(kl) || []), ...giu]); if (le) return; for (const q of this.quan.values()) if (q.o === k) this.quan.delete(q.v); }
  themO(k, c) {
    const p = c.props, D = this.D, ds = [], R = (v) => Math.round(v * 10), S = this.sim, le = this.o.get(`le${k}`); this.oc.set(k, p); this.o.delete(`le${k}`); if (le) ds.push(...le); // món của ô này đang ở trong tay hoặc nằm lạc gần đây: nhận lại
    for (let i = 0; i < p.length; i += MON_N) {
      const kind = MON[p[i]], x = p[i + 1], y = p[i + 2], z = p[i + 3], v = c.venues[p[i + 10]] || null, id = `${kind}:${R(x)}:${R(z)}:${R(y)}`; if (D.ds.has(id)) continue; let q = null; if (v) { q = this.quan.get(v); if (!q) this.quan.set(v, (q = this.moQuan(v, k))); }
      const o = D.them(id, kind, x, z, { y, yaw: p[i + 4], n: p[i + 9], quan: q, mau: [p[i + 5], p[i + 6], p[i + 7]], v: p[i + 8], owner: q && q.chu, gan: false }); ds.push(o, ...o.gop); if (q) q.ds.push(o, ...o.gop);
      if (kind === 'ghe' && v) { const s = v.seats.find((q) => Math.abs(q.x - x) + Math.abs(q.z - z) < 0.02); if (s) { o.ghe = s; o.cho = `s:${R(x)}:${R(z)}`; } }
    }
    const ban = ds.filter((o) => o.kind === 'ban'); for (const o of ds) if (o.L.nho && !o.ban) { let b = null, bd = 0.3; for (const t of ban) { const d = (t.nha.x - o.nha.x) ** 2 + (t.nha.z - o.nha.z) ** 2; if (d < bd) { bd = d; b = t; } } if (b) { o.ban = o.tua = b; (b.con || (b.con = [])).push(o); } }
    const h = S.clock.h; for (const q of this.quan.values()) if (q.o === k) { this.xepDem(q); q.mo = this.gioMo(q, h); if (!q.mo) this.doiCho(q); }
    for (const o of ds) o.home = o.nha; for (const vong of [0, 1]) for (const o of ds) { const s = D.lech.get(o.id); if (s && (s[0] === '>') === !!vong && !(le && le.includes(o)) && D.gio(o)) { this.viec.add(o); this.ghiCho(o); } } this.o.set(k, ds);
  }
  // quán: ai là chủ, mấy giờ bày, mấy giờ dọn. Có chủ ngồi trông thì theo giờ của chủ hôm nay
  moQuan(v, o) { const s = v.seats.find((s) => s.role === 1 || s.role === 3), R = (n) => Math.round(n * 10); return { v, o, ds: [], chu: s ? `s:${R(s.x)}:${R(s.z)}` : null, s, mo: true, lech: hash(v.seed, 95) * 0.5 }; }
  gioMo(q, h) { const G = { an: [5.6, 22.4], caphe: [6.3, 23], bia: [9.5, 24.8], trada: [5.6, 22] }[q.v.kind] || [6.8, 21]; let [a, b] = G; if (q.s) { const S = this.sim.life.sitter(q.s.x, q.s.z, q.s.role, q.s.h0, q.s.h1); if (S) { a = Math.min(a, S.h0 - 0.1); b = Math.max(S.h1 - 0.25, a + 6); } } const t = h < 4 ? h + 24 : h; return t >= a + q.lech * 0.4 && t <= b + q.lech * 0.4; }
  // chỗ xếp gọn ban đêm: ghế lồng thành chồng sát tường, bàn gác lên nhau, bát đũa xô chậu cất vào trong
  xepDem(q) {
    const v = q.v, sx = Math.sin(v.yaw), cx = Math.cos(v.yaw), at = (a, b) => { const p = { x: v.x + cx * a + sx * b, z: v.z - sx * a + cx * b }; this.sim.g.nav.collide(p, 0.24); return p; }, ban = q.ds.filter((o) => o.kind === 'ban'), ghe = q.ds.filter((o) => o.kind === 'ghe'), y0 = ban.length ? ban[0].nha.y : ghe.length ? ghe[0].nha.y : 0.16;
    const sau = ban.length && Math.abs((ban[0].nha.x - v.x) * sx + (ban[0].nha.z - v.z) * cx) < 0.5 ? 0.95 : 0.3, le = -0.35 - Math.max(0, ban.length - 1) * 0.45; let dau = ghe.find((o) => o.gop.length) || null, n = dau ? dau.gop.length + 1 : 0, k = 0; const yaw = v.yaw, goc = dau;
    if (!ban.length && ghe.length < 3) { for (const o of ghe) o.dem = { ...o.nha, an: true }; } else for (const o of ghe) { if (goc && (o === goc || o.nha.vao === goc)) { o.dem = o.nha; continue; } if (!dau || n >= 11) { const p = at(le - 0.42 * k++, sau); dau = o; n = 1; o.dem = { x: p.x, y: y0, z: p.z, yaw }; continue; } n++; o.dem = { ...dau.dem || dau.nha, vao: dau }; }
    ban.forEach((o, i) => { const p = at(le + 0.62, sau + 0.06); o.dem = { x: p.x, y: y0 + i * 0.432, z: p.z, yaw }; }); for (const o of q.ds) if (o.L.cat) o.dem = { ...o.nha, an: true };
  }
  // đổi giữa bày ra và xếp gọn: đặt đích mới; làm ngay hay để người ta dọn từng món là việc của don_dep.js
  doiGoc(q) { for (const o of q.ds) { const g = q.mo ? o.nha : o.dem || o.nha; if (o.goc !== g) { o.goc = g; if (!this.taiGoc(o)) this.viec.add(o); } } }
  doiCho(q) { this.doiGoc(q); this.veHet(q.ds.filter((o) => !o.tay)); }
  // đưa cả nhóm về đích trong một nhịp (chỉ gọi khi không ai nhìn)
  veHet(ds) { const D = this.D; for (const o of ds) if (o.trong && o.goc.vao !== o.trong) { D.roiChong(o); } for (const l of [0, 1]) for (const o of ds) if (!!o.goc.vao === !!l && !this.taiGoc(o)) { if (l && !this.sanSang(o)) continue; this.veCho(o); } }
  veCho(o) { this.D.ve(o); this.viec.delete(o); o.bi = false; o.ev = null; this.ghiCho(o); }
  taiGoc(o) { const g = o.goc; return g.an ? o.an : g.vao ? o.trong === g.vao : !o.trong && !o.an && !o.tay && !o.nuoc && this.D.dungCho(o); }
  sanSang(o) { const v = o.goc.vao; return !v || (!v.trong && !v.tay && !v.nuoc && this.D.dungCho(v) && v.gop.length < 11); } // đích có nhận được chưa
  // ghế không còn ở chỗ thì chưa ai ngồi vào đấy được
  ghiCho(o, xoa = false) { if (!o.cho) return; const A = this.sim.g.crowd.away, mat = !xoa && (o.an || o.tay || o.trong || o.nuoc || Math.hypot(o.x - o.nha.x, o.z - o.nha.z) > 0.3 || !this.D.dung(o)); if (mat) { A.add(o.cho); o.ghe.off = true; } else if (!this.don.N.has(o.cho)) { A.delete(o.cho); o.ghe.off = false; } else o.ghe.off = false; }

  // ----- mỗi khung -----
  update(dt, sim) {
    const g = sim.g, D = this.D, c = sim.clock, P = g.player, px = P.pos.x, pz = P.pos.z, t = c.play;
    this.doiO(); const moi = this.ngayCu !== undefined && this.ngayCu !== D.ngay; this.ngayCu = D.ngay; if (moi || c.jump > 20) this.don.quaDem(moi);
    if ((this.t4 -= dt) <= 0) { this.t4 = 0.25; D.quanh(px, pz); this.gio(c); } if ((this.t1 -= dt) <= 0) { this.t1 = 1; for (const q of this.quan.values()) { const mo = this.gioMo(q, c.h); if (mo !== q.mo) { q.mo = mo; this.doiGoc(q); } } this.canhBao(); }
    if (D.n || this.tay) this.thanThe(dt, P, t);
    D.nuoc(dt, t, 0.8 * c.wind, 0.5 * c.wind); this.don.update(dt); this.taycam(dt, P); if (D.moi.size) this.ve.doi(D.moi);
  }
  // ai cũng có thân: mình, xe mình, xe trong dòng, người đi đường
  thanThe(dt, P, t) {
    const D = this.D, g = this.sim.g, x = P.pos.x, z = P.pos.z, bike = P.mode === 'bike'; let vx = (x - (this._x ?? x)) / Math.max(dt, 1e-3), vz = (z - (this._z ?? z)) / Math.max(dt, 1e-3); this._x = x; this._z = z; if (vx * vx + vz * vz > 900) vx = vz = 0;
    const a = P.mode === 'sit' ? null : D.than('minh', bike ? THAN.xe : THAN.nguoi, x, P.y, z, P.yaw, vx, vz); if (!bike) D.than('xe_dung', THAN.xe, P.bikePos.x, P.bikePos.y ?? 0.1, P.bikePos.z, P.bikePos.yaw, 0, 0);
    const xe = this._xe || (this._xe = []); xe.length = 0; for (const b of g.traffic.agents) { const dx = b.x - x, dz = b.z - z; if (dx * dx + dz * dz > 576) continue; if (!b.so) b.so = ++this.xeN; const q = D.than(`xe:${b.so}`, LOAI_XE[b.type], b.x, b.y, b.z, b.yaw, Math.sin(b.yaw) * b.v, Math.cos(b.yaw) * b.v); if (q) xe.push(b, q); }
    for (const p of g.crowd.people) { const dx = p.x - x, dz = p.z - z; if (dx * dx + dz * dz > 484 || p.di || !p.pid) continue; const v = p.sp || 0; D.than(p.pid, THAN.nguoi, p.x, p.y || 0, p.z, p.yaw, Math.sin(p.yaw) * v, Math.cos(p.yaw) * v, 1); }
    D.update(dt, t); this.vaCham(t);
    if (a && (a.jx || a.jz)) { const m = bike ? (P.passenger ? 223 : 165) : 65, dv = clamp((a.jx * Math.sin(P.yaw) + a.jz * Math.cos(P.yaw)) / m, -3, 3), v0 = P.speed, v1 = v0 + dv; if (dv * v0 < 0) { P.speed = v1 * v0 < 0 ? 0 : v1; if (bike && Math.abs(dv) > 0.04) { P.wobble = Math.min(1, P.wobble + Math.abs(dv) * 0.6 + 0.06); g.fares.bump(Math.min(0.12, Math.abs(dv) * 0.08)); } } }
    for (let i = 0; i < xe.length; i += 2) { const b = xe[i], q = xe[i + 1]; if (!q.jx && !q.jz) continue; const dv = (q.jx * Math.sin(b.yaw) + q.jz * Math.cos(b.yaw)) / q.m; if (dv < 0) b.v = Math.max(0, b.v + dv * 1.5); }
  }
  // va chạm của khung này → tiếng động, rồi sự kiện va, do trên bus. Ai gây ra thì đi theo món đồ, chuyền từ món này sang món kia
  vaCham(t) {
    const S = this.sim, P = S.g.player.pos, au = S.g.audio; let to = 0, tx = 0, tz = 0, dom = null;
    for (const h of this.D.su) { const o = h.o, d = Math.hypot(o.x - P.x, o.z - P.z), v = (h.v * Math.min(1, 0.25 + Math.sqrt(o.L.m) * 0.3)) / (1 + d * 0.22); if (v > to && !(h.key && h.key !== 'minh' && !h.key.startsWith('xe:') && h.v < 1.2)) { to = v; tx = o.x; tz = o.z; dom = o; }
      const k = h.key; if (k && h.v > 1.6 && !o.L.nho && (k === 'minh' ? S.g.player.mode === 'bike' : k.startsWith('xe:'))) { const q = this.va.get(k); if (!q || t - q.t > 2) { const ev = S.bus.emit('va', { x: o.x, z: o.z, who: k, to: o.owner, mag: clamp(h.v / 9, 0.15, 1), mon: o.kind }); if (this.va.size > 40) this.va.clear(); this.va.set(k, { t, ev }); } } }
    if (to > 0.35 && t - this.keu > 0.07) { this.keu = t; const vol = Math.min(0.34, to * 0.07), pan = S.g.pan(tx, tz); if (dom.L.m > 3) au.noise(0.09, 420, 0.8, vol, 'lowpass', 0, pan); else if (dom.L.nho) au.tone(1500 + hash(this.dem.do, 3) * 900, 0.12, 'triangle', vol * 0.5, pan); else { au.noise(0.05, dom.L.shape === 2 ? 500 : 1500, 1.4, vol, 'bandpass', 0, pan); au.tone(dom.L.shape === 2 ? 130 : 260, 0.06, 'triangle', vol * 0.6, pan, -60); } }
    if (this.D.nga.length > 1) this.D.nga.sort((a, b) => b.L.m - a.L.m); for (const o of this.D.nga) { this.viec.add(o); this.ghiCho(o); if (o.giu && o.ai === 'minh') o.giu = false; o.t0 = -1; const who = t - o.aiT < 6 && o.ai !== 'xe_dung' ? o.ai : null, va = who && this.va.get(who); o.bi = true; o.boi = who; this.dem.do++; if (o.L.nho && this.boDo) continue; const e = S.bus.emit('do', { x: o.x, z: o.z, who, to: o.owner, mag: clamp(0.25 + o.L.m * 0.08 + Math.hypot(o.vx, o.vz) * 0.08, 0, 1), from: o.from || (va && t - va.t < 6 ? va.ev : null), mon: o.kind, id0: o.id }); o.ev = e || this.evCuoi || null; if (e) { this.evCuoi = e; e.vat = o; } }
  }
  // gió to: nón, hộp xốp không bay theo từng đợt. Giông (sức gió gần 1) thì ghế nhựa cũng xô đi
  gio(c) { if (c.wind < 0.68) return; const D = this.D, t = c.play; for (let i = 0; i < D.w.n; i++) { const o = D.byBody[i]; if (!o || !D.w.on[i] || o.gop.length) continue; const dot = 0.5 + 0.5 * Math.sin(t * 0.9 + o.x * 0.05) * Math.sin(t * 0.31 + o.z * 0.05), g = c.wind * (0.55 + 0.6 * dot); if (o.L.nhe ? g < 0.7 : !(o.kind === 'ghe' && c.wind > 0.94 && g > 1.02 && hash((t * 4) | 0, i) < 0.03)) continue; D.cham(o, 'troi', t); D.da(o, 0.86, 0.5, o.L.m * g * (o.L.nhe ? 1.1 : 1.9), 0.3); } }
  // đồ nằm giữa lòng đường: báo cho dòng xe né. Lớp xe chưa biết né (chưa có traffic.hazard) thì tự nhắc từng xe lách, kiểu bị còi
  canhBao() { const T = this.sim.g.traffic, H = this.duong || (this.duong = []); H.length = 0; const V = this.sim.g.crowd.vat || (this.sim.g.crowd.vat = []); V.length = 0; /* đồ nằm lăn trên vỉa hè: người đi bộ thấy từ xa mà vòng qua */ for (const o of this.viec) if (!o.tay && !o.an && !o.trong && !o.L.nho && !o.nuoc) V.push(o); for (const o of this.viec) if (!o.tay && !o.an && !o.trong && !o.L.nho && !o.nuoc && this.D.env.ground(o.x, o.z, o.y) < 0.08) { H.push(o); if (T.hazard) T.hazard(o.x, o.z, 0.35, 1.5); } for (const n of this.don.N.values()) if (n.a.di && this.D.env.ground(n.a.x, n.a.z, n.a.y || 0) < 0.08) { H.push(n.a); if (T.hazard) T.hazard(n.a.x, n.a.z, 0.5, 1.5); } }
  ne(dt) { const T = this.sim.g.traffic, H = this.duong; if (!H || !H.length || T.hazard) return; for (const a of T.agents) { const fx = Math.sin(a.yaw), fz = Math.cos(a.yaw), tam = 3 + a.v * 2; for (const o of H) { const dx = o.x - a.x, dz = o.z - a.z, f = dx * fx + dz * fz; if (f < 0.3 || f > tam) continue; const s = dx * -fz + dz * fx; if (Math.abs(s) > a.r + 0.75) continue; if (!o.pid && a.so && hash(a.so, 61) < 0.12) continue; /* có người mải nhìn đi đâu */ const hw = a.e.w / 2 - a.r - 0.15; a.latT = clamp(a.latT + (s > 0 ? -1 : 1) * dt * 3.4, a.e.oneway ? -hw : -0.4, hw); if (f < tam * 0.6) a.v = Math.max(o.pid ? 0.4 : 1.8, a.v - dt * 5); } } }

  // ----- tay -----
  offers() { return this.goi; }
  taycam(dt, P) {
    this.ne(dt); if (this.ghe && P.mode !== 'sit') { this.ghe.ngoi = false; this.ghe = null; } const S = this.sim, D = this.D, o = this.tay, ban = S.g.story && S.g.story.busy; if (o && (P.mode !== 'walk' || Math.hypot(P.pos.x - o.x, P.pos.z - o.z) > 6)) this.buong();
    if (this.tay) { const L = o.L, hop = L.shape === 0, f = hop ? 0.34 + L.h : 0.44, x = P.pos.x + Math.sin(P.yaw) * f, z = P.pos.z + Math.cos(P.yaw) * f; D.taiCho(o, x, P.y + TAM_TAY - (hop ? 2 * L.b - 0.03 : L.h) + Math.sin(P.stepPhase * 6.283) * Math.min(0.02, P.speed * 0.012), z, P.yaw); }
    if ((this.tTay -= dt) > 0 && !(o && P.speed > 0.2 && this.tTay < 0.06)) return; this.tTay = 0.12; if (ban || P.mode !== 'walk') { this.goi = null; this.ve.bong(null); return; } this.goi = this.tay ? this.moiDat(P) : this.moiCam(P);
  }
  // đang bê: tính sẵn chỗ đặt trước mặt, hiện bóng xanh (được) hay đỏ (vướng). Gần chỗ cũ thì hút về đúng chỗ cũ
  moiDat(P) {
    const o = this.tay, D = this.D, S = this.sim, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), r = 0.34 + (o.L.shape === 0 ? Math.hypot(o.L.a, o.L.h) : Math.max(o.L.a, o.L.b || 0)) + 0.12; let x = P.pos.x + fx * r, z = P.pos.z + fz * r, yaw = P.yaw, ve = false, q;
    const g = o.goc; if (!g.an && Math.hypot(g.x - x, g.z - z) < 0.6) { ve = g.vao ? this.sanSang(o) : D.trong(o, g.x, g.y, g.z, g.yaw); if (ve) q = { cach: g.vao ? 'long' : 'nen', y: g.vao ? g.vao.y + (g.vao.gop.length + 1) * o.L.long : g.y }; if (ve) { x = g.x; z = g.z; yaw = g.yaw; } }
    if (!q) { const c = o.L.long && D.gan(x, z, 0.42, (b) => b.kind === o.kind && D.dung(b) && b.gop.length < 10); if (c) { x = c.x; z = c.z; yaw = c.yaw; } q = D.thu(o, x, z, yaw, P.y); if (q.cach === 'long') q.y = q.tren.y + (q.tren.gop.length + 1) * o.L.long; }
    let ok = !!q.cach && !S.g.nav.isWater(x, z); if (ok && !ve) for (const a of S.g.crowd.all) if ((a.x - x) ** 2 + (a.z - z) ** 2 < 0.12) { ok = false; break; } this.cho = { x, z, yaw, ok, ve }; this.ve.bong(o, x, q.y, z, yaw, ok);
    return [{ d: 0, pri: 3, text: tr(!ok ? ['Chỗ này vướng', 'No room here'] : ve ? ['Trả về chỗ cũ', 'Put it back where it goes'] : q.cach === 'long' ? ['Xếp chồng vào', 'Stack it'] : ['Đặt xuống', 'Put it down']), act: () => this.dat() }];
  }
  dat() {
    const o = this.tay, c = this.cho, g = this.sim.g; if (!o || !c) return; if (!c.ok) { g.hud.bubble(tr(['Vướng rồi', 'No room'])); return; } o.tay = null;
    if (c.ve) { const bi = o.bi, ev = o.ev, cua = o.cua; this.veCho(o); this.dem.tra++; this.don.duocGiup(o, 'tra_do', ev, bi || cua !== 'minh'); } else if (this.D.dat(o, c.x, c.z, c.yaw, g.player.y)) { o.giu = true; o.t0 = -1; this.viec.add(o); this.ghiCho(o); } else { o.tay = 'minh'; return; }
    o.cua = null; this.tay = null; this.ve.bong(null); this.goi = null; g.audio.noise(0.05, 900, 1.2, 0.09); g.audio.tone(210, 0.06, 'triangle', 0.06);
  }
  cam(o) { const g = this.sim.g; if (this.tay) return; const bi = o.bi || o.do, ev = o.ev; o = this.D.nhac(o, 'minh'); if (!o) return; o.bi = bi; o.ev = ev; o.cua = bi ? o.boi || 'khac' : 'minh'; this.tay = o; this.don.bo(o); this.viec.delete(o); this.D.lech.delete(o.id); this.ghiCho(o); this.goi = null; this.tTay = 0; this.dem.nhat++; g.audio.noise(0.04, 1300, 1.2, 0.07); this.don.thay(o, 'cam'); }
  // buộc phải buông (lên xe, bị đưa đi nơi khác): đặt ngay cạnh, vướng thì thả rơi
  buong() { const o = this.tay, P = this.sim.g.player, D = this.D; this.tay = null; this.cho = null; this.ve.bong(null); o.tay = null; o.cua = null; for (let k = 0; k < 8; k++) { const a = P.yaw + k * 0.785, x = P.pos.x + Math.sin(a) * 0.95, z = P.pos.z + Math.cos(a) * 0.95; if (!this.sim.g.nav.isWater(x, z) && D.dat(o, x, z, P.yaw, P.y)) { o.giu = true; this.viec.add(o); this.ghiCho(o); return; } } D.nem(o, P.pos.x + Math.sin(P.yaw) * 0.5, P.y + 0.6, P.pos.z + Math.cos(P.yaw) * 0.5, 0, 0, 0); this.viec.add(o); this.ghiCho(o); }
  moiCam(P) {
    if (P.speed > 2.2) return null; const D = this.D, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), x = P.pos.x + fx * 0.45, z = P.pos.z + fz * 0.45, C = this.sim.g.crowd; let o = D.gan(x, z, 0.95, (b) => b.do || b.L.shape === 2 || (b.giu && P.speed < 1)); if (!o && P.speed < 0.5) o = D.gan(x, z, 0.7, (b) => !b.L.nho && !b.dong && (b.y < P.y + 0.7)); if (!o) return null; const d = Math.hypot(o.x - P.pos.x, o.z - P.pos.z);
    if (o.L.shape === 2) return [{ id: `do:${o.id}`, at: { x: o.x, y: o.y + 0.5, z: o.z }, d, pri: 1, text: tr(['Đá bóng', 'Kick the ball']), act: () => this.sut(o) }];
    if (o.do || !D.dung(o)) { const gan = Math.hypot(o.x - o.goc.x, o.z - o.goc.z) < 1.5 && !o.goc.an; return [{ id: `do:${o.id}`, at: { x: o.x, y: o.y + 0.5, z: o.z }, d, pri: 2, text: (gan ? DUNG : NHAT)(o), act: () => (gan ? this.dungLen(o) : o.L.nho ? this.dungLen(o) : this.cam(o)) }]; }
    if (o.giu && o.kind === 'ghe' && !o.ngoi && !o.gop.length) return [{ id: `do:${o.id}`, at: { x: o.x, y: o.y + 0.5, z: o.z }, d, pri: 1, text: tr(['Ngồi xuống', 'Sit down']), act: () => this.ngoi(o) }];
    if (C.folk.some((f) => (f.x - o.x) ** 2 + (f.z - o.z) ** 2 < 0.12) || C.folk.some((f) => f.role === 1 && (f.x - P.pos.x) ** 2 + (f.z - P.pos.z) ** 2 < 7.3)) return null; // ghế đang có người ngồi; cạnh bà hàng nước thì phím E là uống trà
    return [{ id: `do:${o.id}`, at: { x: o.x, y: o.y + 0.5, z: o.z }, d, pri: -3, text: BE(o), act: () => this.cam(o) }];
  }
  // dựng lên ngay tại chỗ: chỗ cũ còn trống thì kê lại đúng chỗ cũ, không thì đứng thẳng lên ở nơi nó nằm
  dungLen(o) {
    const D = this.D, g = o.goc, ev = o.ev, bi = o.bi, gan = Math.hypot(o.x - g.x, o.z - g.z) < 1.5; this.don.bo(o); this.sim.g.audio.noise(0.05, 1100, 1.2, 0.1);
    if (gan && !g.an && (g.vao ? this.sanSang(o) : D.trong(o, g.x, g.y, g.z, g.yaw)) && (!o.ban || (!o.ban.do && this.taiGoc(o.ban)))) this.veCho(o); else { let ok = false; for (let k = 0; k < 9 && !ok; k++) { const a = k * 0.785, r = k ? 0.3 : 0; ok = !!D.dat(o, o.x + Math.sin(a) * r, o.z + Math.cos(a) * r, o.yaw, o.y); } if (!ok) return this.cam(o); this.ghiCho(o); this.viec.add(o); o.t0 = -1; }
    this.dem.giup++; this.don.duocGiup(o, 'giup', ev, bi);
  }
  sut(o) { const P = this.sim.g.player, dx = o.x - P.pos.x, dz = o.z - P.pos.z, l = Math.hypot(dx, dz) || 1, fx = Math.sin(P.yaw) * 0.6 + (dx / l) * 0.4, fz = Math.cos(P.yaw) * 0.6 + (dz / l) * 0.4, t = this.sim.clock.play, ev = this.sim.bus.emit('bong', { x: o.x, z: o.z, who: 'minh', mag: 0.6 }); this.D.cham(o, 'minh', t, ev); this.D.da(o, fx, fz, o.L.m * (6.5 + P.speed), 0.32); this.sim.g.audio.tone(120, 0.1, 'sine', 0.25, 0, -40); this.viec.add(o); }
  ngoi(o) { const P = this.sim.g.player, b = this.D.gan(o.x, o.z, 0.95, (q) => q.kind === 'ban' && !q.do), yaw = b ? Math.atan2(b.x - o.x, b.z - o.z) : P.yaw + Math.PI; P.sit(o.x, o.z, yaw, GHE_MA); this.sim.g.cam.yaw = yaw + Math.PI + 0.4; o.ngoi = true; this.ghe = o; this.sim.g.audio.click(); }
  // hai tay ôm món đồ trước bụng (actors/player.js gọi sau khi tính xong hoạt hình)
  tuThe(P) { if (!this.tay || P.mode !== 'walk') return; const B = P.bones, be = this.tay.L.shape !== 0 && Math.max(this.tay.L.a, this.tay.L.b || 0) < 0.13 ? 1 : 0, K = this._q0 || (this._q0 = [this.tayNghi(P, 0), this.tayNghi(P, 0.36)]), Q = K[be]; for (const [n, q] of Q) if (B[n]) B[n].quaternion.copy(q); }
  tayNghi(P, khep) { const out = [], c = P.act.idle && P.act.idle.getClip(), Z = [['Bip01_L_UpperArm', -0.62], ['Bip01_R_UpperArm', -0.62], ['Bip01_L_Forearm', -0.5], ['Bip01_R_Forearm', -0.5]]; if (!c) return out; for (const [n, a] of Z) { const t = c.tracks.find((k) => k.name === `${n}.quaternion`), b = P.bones[n]; if (!t || !b) continue; const q = b.quaternion.clone().fromArray(t.values, 0), z = b.quaternion.clone().set(0, 0, Math.sin(a / 2), Math.cos(a / 2)); if (khep && a === -0.62) { const d = n.includes('_L_') ? khep / 2 : -khep / 2; q.multiply(b.quaternion.clone().set(0, Math.sin(d), 0, Math.cos(d))); } out.push([n, q.multiply(z)]); } return out; }

  // ----- lưu: chỉ những món lệch chỗ -----
  save() { const v = { l: this.D.luu(), n: this.don.nhoLuu() }, o = this.tay; if (o) { const P = this.sim.g.player; v.t = [o.id, [+(P.pos.x + Math.sin(P.yaw) * 0.6).toFixed(2), +this.D.env.ground(P.pos.x, P.pos.z, P.y).toFixed(2), +(P.pos.z + Math.cos(P.yaw) * 0.6).toFixed(2), 0, 0, 0, 1]]; } return v; }
  load(v) { if (!v || typeof v !== 'object') return; this.D.nap(v.l); this.don.nhoNap(v.n); if (Array.isArray(v.t) && Array.isArray(v.t[1])) this.held = v.t; }
  reset() { this.D.lech.clear(); if (this.tay) { this.tay.tay = null; this.tay = null; this.ve.bong(null); } this.don.thoiHet(); for (const o of [...this.viec]) if (!o.tay) this.veCho(o); this.viec.clear(); this.held = null; }
}
export { DO };
