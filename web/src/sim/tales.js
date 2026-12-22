// Chuyện phố: tám chuyện nhỏ có đầu có cuối, vòng “mười bốn nhà”, mười kiểu tình cờ. Dữ liệu ở sim/tales/, tệp này nối chúng vào thành phố thật.
//   chay.js trình chạy (nhánh, ngắt, dấu còn lại) · nhip.js đạo diễn (mặc định là im) · nguoi.js mời dân phố ra giữ vai · san.js tìm chỗ hè thoáng · canh.js ai đứng đâu, đồ gì ở đâu · do-vat.js hình
// Vào chuyện bằng phím E, lời thoại đi qua hộp thoại của truyện (story.talk, story.busy = 'pho'), mốc hiện trên la bàn (pins), bỏ đi lúc nào cũng được: chuyện tự khép và phố vẫn nhớ.
// Hệ khác dùng: sim.by.tales.viec (đang dở chuyện nào), .cam (đang mang gì), .xong(id) (kết của một chuyện), .thu(id) (gọi thử). Sự kiện trên bus: chuyen { k: 'mo' | 'ket' | 'tinh_co', viec, ket, vi_sao }, giup, tra_do.
import { hash, clamp } from '../core/util.js';
import { T as chu, lang, money } from '../ui/i18n.js';
import { WHO } from '../story/script.js';
import { STALL } from '../story/frames.js';
import { skyU } from '../engine/sky.js';
import * as THREE from 'three';
import { seedOf } from './bio.js';
import { MINH, dien, xung } from './address.js';
import { xung as cachGoi } from './shop-lines.js';
import { FACE } from './shop.js';
import { TALES, VAI, DON, MACH } from './tales/chuyen-pho.js';
import { MUOI_BON, VAI14, DON14, TREN_XE, XUONG_XE, thaiDo } from './tales/muoi-bon-nha.js';
import { ChuyenPho } from './tales/chay.js';
import { Nhip } from './tales/nhip.js';
import { Nguoi } from './tales/nguoi.js';
import { DoVat } from './tales/do-vat.js';
import { doSan, raNgoai } from './tales/san.js';
import { CANH, SAU, VIEC, dungTuan } from './tales/canh.js';
import { MANG } from './tales/mon.js';
import { TINH_CO } from './tales/tinh-co.js';

const DS = [...TALES, ...MUOI_BON], AI = { ...VAI, ...VAI14 }, NGOI = new Set(['sit', 'tea', 'sitphone', 'sitwork']), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const at = (p) => (lang() === 'en' ? p[1] : p[0]), $ = (id) => document.getElementById(id), kc = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const VAC = [['Bip01_L_UpperArm', -0.85], ['Bip01_L_Forearm', -0.75], ['Bip01_R_UpperArm', -0.95], ['Bip01_R_Forearm', -0.6]], XACH = [['Bip01_R_UpperArm', -0.55], ['Bip01_R_Forearm', -0.9]];
const moiTinh = () => ({ vai: {}, tin: {}, vat: [], hen: [], no: {}, choi: 0 });

const sach = (L) => { const M = moiTinh(), o = (v) => v && typeof v === 'object' && !Array.isArray(v); for (const k in M) if (Array.isArray(M[k]) ? !Array.isArray(L[k]) : o(M[k]) ? !o(L[k]) : !Number.isFinite(L[k])) L[k] = M[k]; return L; }; // ngăn nào hỏng thì ngăn ấy trống

export class Tales {
  constructor() { this.name = 'tales'; this.sim = null; this.tk = 0; this.xoa(); this.L = moiTinh(); }
  xoa() { this.v = null; this.moi = null; this.tc = null; this.cho = 'a'; this.du = null; this.hien = new Set(); this.sanCo = new Map(); this.meo = null; this.t2 = 0; this.t5 = 0; this.t7 = 0; this.traT = 0; this.camTC = null; this.tcVat = {}; this.den0 = 0; this.eT = 0; this.lead = null; this.nhacT = 0; this.vuaToi = 3; this.of = []; this.dangDo = null; this.qua = null; this.ngoiCho = false; this.loiT = 0; this.cuoc = 0; }
  start(sim) {
    this.sim = sim; const g = sim.g; for (const k in AI) if (k !== 'minh') WHO[`p_${k}`] = AI[k]; this.run = new ChuyenPho(DS); this.nguoi = new Nguoi(sim); this.vat = new DoVat(g); this.nhip = new Nhip(); this.e = this.tayNam();
    const cd = g.chunks.onLamps; this.den = new Float32Array(0); this.denCu = ''; this.dsDen = null; this.thapDen = () => { if (this.dsDen) cd([...this.dsDen, this.den]); }; g.chunks.onLamps = (l) => { this.dsDen = l; cd([...l, this.den]); };
    const cu = g.player.onCrash; g.player.onCrash = (v) => { if (cu) cu(v); this.xocDo(); }; this.tien0 = g.passport.money; this.th = { mua: g.weather.v.rain, tanh: -1e9, toi: -1e9, may: -1e9, over: g.weather.v.over, wx: null, mua1: 0 };
    const q = typeof location !== 'undefined' && new URLSearchParams(location.search).get('chuyen'); if (q) this.epThu = q;
    sim.bus.on('tra_tien', (e) => { const ban = sim.find(e.to); if (ban) this.vuaMua(ban); }); // quán tính tiền lúc đứng dậy (shop.js dungDay), nên "vừa mua" nghe từ đó
  }
  save() { return { c: this.run.S, ...this.L, choi: Math.round(this.L.choi) }; }
  load(v) { const { c, ...L } = v || {}; const day = this.sim.g.season.day; if (c && c.xong) for (const id in c.xong) if (c.xong[id][1] > day + 1) c.xong[id][1] = day; this.run = new ChuyenPho(DS, c); this.L = sach({ ...moiTinh(), ...L }); this.nguoi.vai = this.L.vai; }
  reset() { this.dong(); if (this.sim.g.story.busy === 'pho') { this.sim.g.story.talk.close(); this.sim.g.story.busy = null; this.thaMay(); } this.tk++; this.xoa(); this.nguoi.don(); this.vat.don(); this.L = moiTinh(); this.nguoi.vai = this.L.vai; this.run = new ChuyenPho(DS); this.nhip = new Nhip(); this.nhip.t = this.sim.clock.play; this.nhip.cam = this.nhip.t + 60; }

  // ----- hỏi thăm từ bên ngoài -----
  get viec() { return this.run.T ? this.run.T.id : null; }
  get cam() { return this.camTC || (this.v && this.v.mang) || null; }
  xong(id) { const x = this.run.S.xong[id]; return x ? x[0] : null; }
  thu(id) { const t = this.run.by[id]; if (t) { this.moi = { id, t0: this.sim.clock.play, ep: 1 }; this.hien.add(id); this.t7 = 0; return true; } const c = TINH_CO.find((q) => q.id === id); if (!c || this.tc) return false; const u = c.tim(this.e); return u ? this.moTinhCo(c, u) : null; }

  // ----- ngữ cảnh -----
  ctx() {
    const { clock: c, g } = this.sim, st = g.story, p = g.player.pos, W = g.weather, x = this._c || (this._c = { story: {}, flags: new Set(), events: new Set() }); x.day = c.day; x.h = c.h; x.dow = c.dow; x.month = c.month; x.rain = W.v.rain; x.over = W.v.over; x.wx = W.to; x.x = p.x; x.z = p.z; x.tien = g.passport.money;
    x.story.ch = Math.max(st.S.ch, this.L.choi > 720 ? 1 : 0, st.done ? 9 : 0); x.story.busy = !!st.busy; x.events.clear(); for (const k in g.hours.on) if (g.hours.on[k]) x.events.add(k); x.theo = this.theoToi(); x.gan = this.ganViec(); x.toi = this.toiCho(); return x;
  }
  thay(x, z, max = 42) { const c = this.sim.g.camera, f = this._f || (this._f = new THREE.Vector3()); const dx = x - c.position.x, dz = z - c.position.z, d = Math.hypot(dx, dz); if (d > max) return false; if (d < 3) return true; c.getWorldDirection(f); const l = Math.hypot(f.x, f.z) || 1; return (dx * f.x + dz * f.z) / (d * l) > 0.45 && this.sim.g.nav.raycast(c.position.x, c.position.z, dx / d, dz / d, d, c.position.y) > d - 2.5; }
  // khung vỉa hè của một chỗ; chỉ tính khi các ô phố quanh đó đã dựng xong
  san(x, z) { const k = `${x},${z}`, co = this.sanCo.get(k); if (co) return co; const it = this.batDo(x, z); if (!it) return null; let r = it.next(); while (!r.done) r = it.next(); return this.ghiSan(k, r.value); }
  batDo(x, z) { const g = this.sim.g; if (g.chunks.missingNear(x, z, 20)[0] > 0) return null; const ghe = []; for (const c of g.chunks.loaded.values()) if (Math.abs(c.x - x) < 200 && Math.abs(c.z - z) < 200) for (const v of c.venues || []) for (const s of v.seats) if (Math.abs(s.x - x) < 18 && Math.abs(s.z - z) < 18) ghe.push(s); const tranh = [...this.sanCo.values()].filter((f) => Math.hypot(f.x - x, f.z - z) < 30); return doSan(g.nav, x, z, { ghe, tranh }); }
  ghiSan(k, F) { if (!F) return null; this.sanCo.set(k, F); let gan = 1e9; for (const c of this.sim.g.chunks.loaded.values()) for (let i = 0, L = c.lamps || []; i < L.length; i += 6) gan = Math.min(gan, Math.hypot(L[i] - F.x, L[i + 2] - F.z) - L[i + 3]); F.toi = gan > -2; return F; } // toi: không có vệt đèn nào rọi tới
  // lúc dàn cảnh thì dò mỗi khung hai điểm, xong mới bày; đang chờ trả về null
  sanDan(x, z) { const k = `${x},${z}`; if (this.sanCo.has(k)) return this.sanCo.get(k); if (!this.dangDo) { const it = this.batDo(x, z); if (it) this.dangDo = { k, it }; } return null; }
  doTiep() { const D = this.dangDo; for (let i = 0; i < 2; i++) { const r = D.it.next(); if (r.done) { this.dangDo = null; this.ghiSan(D.k, r.value); this.t7 = 0; return; } } }
  choNay(T, o) { const p = T.cho_dien[o]; return p ? this.san(p[1], p[2]) : null; }

  // ----- vào chuyện, đi từng bước -----
  mo(id, from = null) {
    if (this.run.T || this.sim.g.story.busy) return; if (this.tc) this.dongTinhCo('bo'); const c = this.ctx(), T = this.run.by[id], p = T.cho_dien.a, dau = this.moi && this.leadA(); if (dau) { dau.tc = null; if (dau.trip || dau.bong) { dau.toiCho = { x: dau.x, z: dau.z, yaw: dau.yaw, clip: 'stand' }; this.nguoi.dung(dau); dau.giu = 'a'; } } this.cho = 'a'; this.moi = null; this.du = null; this.hien.add(id); this.nhip.cuoi = this.nhip.chuyen = this.nhip.t; this.nhip.mat[id] = this.nhip.t;
    this.ev = this.sim.bus.emit('chuyen', { who: 'minh', k: 'mo', viec: id, x: p[1], z: p[2], vi_sao: T.nhan, from }); this.xu(this.run.batdau(id, c)); this.t7 = 0;
  }
  xu(v) { // nhận bước mới
    if (!v) return; if (v.tien) { this.tien(v.tien); v.tien = 0; } if (this.v && this.v.den && !v.het) this.cho = this.v.den; if (this.ngoiCho && !(v.viec && v.kieu === 'ngoi')) { this.ngoiCho = false; this.sim.g.player.stand(); }
    if (v.het) return this.ketThuc(v); const B = this.run.B; if (B.o) this.cho = B.o; this.v = v; this.b0 = this.run.b; this.den0 = 0; this.t7 = 0; this.do_ = false; if (v.noi || v.cho) { this.dien(); return; }
    if (v.den) { const n = at(v.nhac); this.sim.g.hud.toast(n, 6, '', v.mang ? '👐' : '📍', true); if (v.theo) this.danDuong(v); if (v.mang) this.sim.g.audio.click(); }
  }
  dien() { const st = this.sim.g.story; if (st.busy) { this.choDien = 1; return; } this.choDien = 0; this.dienThoai().catch((e) => { console.error('chuyện phố hỏng', e); this.sim.g.story.busy = null; this.dong(); }); }
  async dienThoai() {
    const { g } = this.sim, st = g.story, tk = ++this.tk; st.busy = 'pho'; for (let i = 0; i < 3 && g.hud.modal; i++) g.hud.close(); g.hud.hideCard(); g.hud.toastT = 0; g.hud.queue.length = 0; $('toast').classList.add('hidden'); this.dan(); if (this.run.B.cho && document.pointerLockElement) document.exitPointerLock();
    let v = this.v, khung = null; while (v && (v.noi || v.cho)) {
      const l = v.noi || this.cau || ['minh', '…', '…'], a = this.nguoi.get(l[0]), x = v.cho ? { cho: v.cho.map((q, i) => [q[0], q[1], null, i]) } : {}; this.cau = l; const nhin = a || this.nguoi.get(this.ngheChinh()); if (nhin && !khung && kc(nhin, g.player.pos) < 9) { khung = nhin; st.frameShot([nhin.x, nhin.z]); } if (a) this.cuChi(a);
      const r = await st.talk.say([l[0] === 'minh' ? 'minh' : `p_${l[0]}`, l[1], l[2], x], false); if (tk !== this.tk) return; const c = this.ctx(), n = v.cho ? this.run.chon(r ?? 0, c) : this.run.tiep(c); if (n.tien) { this.tien(n.tien); n.tien = 0; } if (this.run.B && this.run.B.o && this.run.B.o !== this.cho) { this.cho = this.run.B.o; this.dan(); khung = null; } else if (this.run.b && this.run.b !== this.b0) { this.b0 = this.run.b; this.dan(); } v = n; if (n.noi || n.cho) this.v = n;
    }
    st.talk.close(); st.busy = null; this.thaMay(); this.cau = null; this.xu(v);
  }
  thaMay() { const c = this.sim.g.cam; c.hold = null; c.fovHold = null; }
  ngheChinh() { const B = this.run.B; for (const l of (B && B.say) || []) if (l[0] !== 'minh' && this.nguoi.get(l[0])) return l[0]; return null; }
  cuChi(a) { const lanh = a.vai === 'tuan' && thaiDo(this.run.S.xong) === 'lanh'; a.re = { t: 5, look: this.sim.g.player.pos, turn: lanh || NGOI.has(a.clip) ? 0 : 1, clip: lanh || NGOI.has(a.clip) ? undefined : 'talk' }; for (const b of this.nguoi.o.values()) if (b !== a && !b.ve && kc(a, b) < 6) b.re = { t: 4, look: a, turn: 0 }; }
  ketThuc(v) {
    const { sim } = this, { g, bus, memory: M } = sim, T = this.run.by[v.id], p = T.cho_dien[this.cho] || T.cho_dien.a, giup = (T.giup || []).includes(v.het); const bo = this.v && !this.v.noi && kc(g.player.pos, { x: p[1], z: p[2] }) > 40; this.du = { id: v.id, b: this.b0 || T.bat, cho: this.cho, t: 0 }; this.v = null; this.camTC = null; this.t7 = 0; if (this.meo) this.meo.di = false;
    const ai = [...this.nguoi.o.values()].filter((a) => !a.ve && a.b && CANH[v.id] && Object.values(CANH[v.id]).some((c) => c.nguoi && a.vai in c.nguoi)), dau = ai[0], ev = bus.emit('chuyen', { who: 'minh', to: dau && dau.pid, k: 'ket', viec: v.id, ket: v.het, x: p[1], z: p[2], vi_sao: [T.ket[v.het], T.ket[v.het]], from: this.ev || null });
    for (const a of ai) { M.meet(a.pid, 0.6); M.of(a.pid).giu = 1; M.learn(a.pid, 'chuyen', { w: 0.9, x: `${v.id}:${v.het}` }); if (giup) M.like(a.pid, 0.25); else if (v.het === 'lanh') M.like(a.pid, -0.15); }
    if (giup && dau) bus.emit('giup', { who: 'minh', to: dau.pid, x: dau.x, z: dau.z, viec: v.id, vi_sao: T.nhan, from: ev }); if (v.id === 'tra_tien' && v.het !== 'chua_tra') bus.emit('tra_do', { who: 'minh', to: this.nguoi.vai.thao, x: p[1], z: p[2], gi: 'hai trăm nghìn', vi_sao: T.nhan, from: ev });
    this.ev = null; this.nhip.t = sim.clock.play; this.nhip.bao('chuyen'); if (!bo) { if (giup) g.audio.bell(); else g.audio.click(); } sim.store();
  }
  // ngắt ngang mọi thứ đang dở (đặt lại hộ chiếu, lỗi)
  dong() { this.tk++; if (this.tc) this.dongTinhCo('bo'); if (this.run.T) { const v = this.run.bo(this.ctx()); if (v) this.ketThuc(v); } if (this.ngoiCho) { this.ngoiCho = false; this.sim.g.player.stand(); } this.v = null; }
  tien(n) { const { g } = this.sim, P = g.passport, m = Math.max(-P.money, n); P.money += m; P.save(); g.counts(); this.tien0 = P.money; if (m) { g.audio.coin(); g.hud.toast(`${m > 0 ? '+' : '−'}${money(Math.abs(m))}`, 3, '', '💵'); } return m; }

  // ----- người dẫn đường, mèo -----
  danDuong(v) { const T = this.run.T, P = T.cho_dien[v.den]; if (v.theo === 'meo') { this.meoDi(v.den); return; } const a = this.nguoi.get(v.theo), F = this.choNay(T, v.den), L = CANH[T.id][v.den].nguoi[v.theo]; if (!a) return; const [x, z] = F && L ? raNgoai(F, L[0], L[1]) : [P[1], P[2]]; a.dan = v.den; a.toi = false; if (!this.nguoi.xa(a, x, z, v.toc || 1.25)) { a.toiCho = { x, z, yaw: a.yaw, clip: 'stand' }; this.nguoi.buoc(a); } }
  theoToi() { const v = this.v; if (!v || !v.theo || !this.run.T) return true; const P = this.run.T.cho_dien[v.den], q = v.theo === 'meo' ? this.meo : this.nguoi.get(v.theo); return !q || Math.hypot(q.x - P[1], q.z - P[2]) < 11 || this.den0 > 240; }
  meoCho(T, o) { const F = this.choNay(T, o); if (!F) return null; const L = { a: [0.2, 1.35, 2.6], b: [0.42, 1.25, 1.2], c: [0.42, 1.3, 1.2] }[o], [x, z] = raNgoai(F, L[0], L[1]); return { x, z, yaw: F.yaw + L[2] }; }
  meoDi(o) { const D = this.meoCho(this.run.T, o), P = this.run.T.cho_dien[o], M = this.meo || (this.meo = { x: this.sim.g.player.pos.x, z: this.sim.g.player.pos.z, yaw: 0, s: 0 }); M.dich = D || { x: P[1], z: P[2], yaw: 0 }; M.R = this.sim.life.legsOf(M, M.dich, 200); M.s = 0; M.di = true; if (M.R) { const l = M.R.legs[0], o0 = this.sim.life.pointAt(M.R, 0, []); M.lat = (M.x - o0[0]) * -o0[3] + (M.z - o0[1]) * o0[2]; M.ben = Math.sign(M.lat) || 1; } }
  meoSong(dt) {
    const M = this.meo; if (!M) return; const p = this.sim.g.player.pos, nav = this.sim.g.nav; if (!M.di) { M.dang = M.dang === 'di' ? 'ngoi' : M.dang || 'ngoi'; } else {
      const d = kc(M, p), v = d > 10 ? 0 : d < 2.4 ? 1.15 : 0.72; M.dung = v === 0 ? (M.dung || 0) + dt : 0; let tx, tz; if (M.R && M.s < M.R.len) { const o = this.sim.life.pointAt(M.R, M.s + 0.6, this._mo || (this._mo = [])), l = M.R.legs[o[4]], w = l.path.r.w / 2 + 0.75, k = clamp((M.R.len - M.s) / 4, 0, 1); tx = (o[0] - o[3] * M.ben * w) * k + M.dich.x * (1 - k); tz = (o[1] + o[2] * M.ben * w) * k + M.dich.z * (1 - k); if (Math.hypot(tx - M.x, tz - M.z) < 1.6) M.s += v * dt; } else { tx = M.dich.x; tz = M.dich.z; }
      const dx = tx - M.x, dz = tz - M.z, q = Math.hypot(dx, dz), b = Math.min(q, v * dt * (q > 1 ? 1.25 : 1)); if (q > 0.02 && b > 0) { M.x += (dx / q) * b; M.z += (dz / q) * b; const y = Math.atan2(dx, dz); M.yaw += Math.atan2(Math.sin(y - M.yaw), Math.cos(y - M.yaw)) * Math.min(1, dt * 7); const pt = this._mp || (this._mp = { x: 0, z: 0 }); pt.x = M.x; pt.z = M.z; if (nav.collide(pt, 0.12)) { M.x = pt.x; M.z = pt.z; } M.quang = (M.quang || 0) + b; } M.dang = v ? 'di' : M.dung > 1.2 ? 'ngoi' : 'di'; M.buoc = v ? Math.floor((M.quang || 0) / 0.085) : 0; if ((!M.R || M.s >= M.R.len - 0.3) && kc(M, M.dich) < 0.3) { M.di = false; M.dang = 'ngoi'; M.yaw = M.dich.yaw; } }
    M.y = nav.groundY(M.x, M.z, M.y || 0); this.vat.datMeo(kc(M, p) < 90 ? M : null);
  }

  // ----- dàn cảnh: gộp mọi thứ đang phải có mặt trên phố -----
  nguoiO(T, C, b, cho, tuan) { // bước b thì ai đứng ở chỗ nào
    const o = {}; for (const k in C) { if (k === 'co') continue; for (const r in C[k].nguoi) { let L = C[k].nguoi[r]; if (L === 'tuan') L = dungTuan(tuan); const ds = Array.isArray(L[4]) ? L[4] : null; if ((C.co && C.co[r] && !C.co[r].includes(b)) || (ds && !ds.includes(b))) continue; const cu = o[r], diem = (ds ? 4 : 0) + (k === cho ? 2 : 0) + (cu ? 0 : 1); if (!cu || diem > cu.diem) o[r] = { k, L, diem: ds ? 4 : k === cho ? 2 : 1 }; } } return o; }
  dan() {
    const { sim } = this, { g } = sim, p = g.player.pos, run = this.run, W = new Map(), D = [], chu2 = new Map(), tuan = thaiDo(run.S.xong), giu = new Set(), c = this.ctx(); let meo = null; const y = (x, z) => g.nav.groundY(x, z);
    const hienDuoc = (k, F, chac) => { if (this.hien.has(k)) return true; const d = Math.hypot(F.x - p.x, F.z - p.z); if (chac || this.vuaToi > 0 || d > 40 || !this.thay(F.x, F.z, 40)) { this.hien.add(k); return true; } return false; };
    const den = [], toi = c.h > 17.9 || c.h < 5.8, thap = (F) => { if (!toi || !F.toi) return; const [x, z] = raNgoai(F, -2.3, 0.35); D.push({ mon: 'den_san', x, y: y(x, z), z, yaw: 0 }); den.push(x, 1.75, z, 6.5, 1, 0); };
    const bay = (F, k, ds, b, ngay) => { thap(F); for (const [mon, x, z, yw, th] of ds) { if (th && ((th.khi && !th.khi.includes(b)) || (th.tru && th.tru.includes(b)) || (th.tu !== undefined && ngay !== undefined && ngay < th.tu) || (th.den !== undefined && ngay !== undefined && ngay >= th.den))) continue; const [wx, wz] = raNgoai(F, x, z); D.push({ mon, x: wx, y: y(wx, wz), z: wz, yaw: F.yaw + yw, them: th || null }); } };
    const dung = (F, r, L, chac) => { if (W.has(r)) return; if (L[4] === 'chan' && Math.floor(c.h) % 2) return; if (L[4] === 'le' && !(Math.floor(c.h) % 2)) return; const [x, z] = raNgoai(F, L[0], L[1]); W.set(r, { x, z, yaw: F.yaw + L[2], clip: L[3], F, tu: raNgoai(F, L[0], 0.3), chac }); if (NGOI.has(L[3])) D.push({ mon: L[5] || 'ghe', x, y: y(x, z), z, yaw: F.yaw + L[2], them: { mau: hash(seedOf(r), 3) < 0.5 ? 'do' : 'xanh' } }); };
    const canh = (id, b, cho, chac) => { const T = run.by[id], C = CANH[id], O = this.nguoiO(T, C, b, cho, tuan), theo = chac && this.v && this.v.theo; for (const k in T.cho_dien) { const P = T.cho_dien[k], q = `${P[1]},${P[2]}`; if (chu2.has(q) || Math.hypot(P[1] - p.x, P[2] - p.z) > 105) continue; const F = this.sanDan(P[1], P[2]); if (!F || !hienDuoc(chac ? id : `${id}/${k}`, F, chac)) continue; chu2.set(q, id); bay(F, id, C[k].do, b); if (id === 'meo' && !this.v?.theo && cho === k) meo = this.meoCho(T, k); }
      for (const r in O) { if (r === theo) { giu.add(r); continue; } const P = T.cho_dien[O[r].k]; if (chu2.get(`${P[1]},${P[2]}`) !== id) continue; dung(this.san(P[1], P[2]), r, O[r].L, chac); } if (theo) giu.add(theo); };
    if (run.T) { let cho = this.cho; const B = run.B; if (B && B.den && this.den0 > 3) { const q = run.T.cho_dien[this.cho]; if (q && Math.hypot(q[1] - p.x, q[2] - p.z) > 32) cho = B.den; } canh(run.T.id, run.b, cho, true); } else if (this.du) { const T = run.by[this.du.id], P = T.cho_dien[this.du.cho] || T.cho_dien.a, d = Math.hypot(P[1] - p.x, P[2] - p.z); this.du.t += 0.7; if (this.du.t > 150 || d > 90 || (d > 45 && !this.thay(P[1], P[2], 70))) this.du = null; else canh(this.du.id, this.du.b, this.du.cho, true); }
    if (this.moi && !run.T) canh(this.moi.id, run.by[this.moi.id].bat, 'a', !!this.moi.ep);
    const V = run.vong(c, 26).sort((a, b) => a.ngay - b.ngay || a.i - b.i); this.sauNay = []; for (const s of V) { const S = SAU[s.id] && SAU[s.id][s.i], T = run.by[s.id]; if (!S || s.o === '*') { if (s.o === '*' && s.say) this.quaDuong = s; continue; } const P = T.cho_dien[s.o]; if (!P) continue; const q = `${P[1]},${P[2]}`; if ((chu2.has(q) && chu2.get(q) !== `s:${s.id}`) || (this.du && this.du.id === s.id)) continue; const F = this.sanDan(P[1], P[2]); if (!F || !hienDuoc(`s:${s.id}:${s.i}`, F, false)) continue; chu2.set(q, `s:${s.id}`); bay(F, s.id, S.do, null, s.ngay); if (W.size < 6 || s.say) for (const r in S.nguoi) { let L = S.nguoi[r]; if (L === 'tuan') L = dungTuan(tuan); const G2 = L[6] ? this.san(T.cho_dien[L[6]][1], T.cho_dien[L[6]][2]) : F; if (G2) dung(G2, r, L, false); } if (S.meo && !meo) { const [x, z] = raNgoai(F, S.meo[0], S.meo[1]); meo = { x, z, yaw: F.yaw + S.meo[2], dang: S.meo[3], to: S.meo[4] }; } this.sauNay.push({ ...s, F, ai: Object.keys(S.nguoi) }); }
    for (const o of this.L.vat) if (c.day + c.h / 24 < o.den && Math.hypot(o.x - p.x, o.z - p.z) < 100) D.push({ mon: o.mon, x: o.x, y: y(o.x, o.z), z: o.z, yaw: o.yaw, them: o.them || null }); for (const k in this.tcVat) { const o = this.tcVat[k]; if (o) D.push({ ...o, y: y(o.x, o.z) }); }
    for (const o of this.L.hen) if (c.day >= o.tu && c.day <= o.den && c.h >= o.h0 && c.h <= o.h1 && c.rain < 0.2 && c.day + c.h / 24 > o.sau && Math.hypot(o.x - p.x, o.z - p.z) < 75 && W.size < 7) { const k = `hen:${o.pid}`; if (this.nguoi.o.has(k) || !this.thay(o.x, o.z, 40)) W.set(k, { x: o.x, z: o.z, yaw: o.yaw, clip: o.clip, ma: o.pid, hint: { khach: o.kh ? 1 : 0 } }); }
    for (const [r, w] of W) { const a = this.nguoi.get(r); if (a && (a.tc || (a.giu && run.T && this.cho === a.giu))) continue; if (Math.hypot(w.x - p.x, w.z - p.z) > 88) { if (a) giu.add(r); continue; } const b = this.nguoi.moi(r, w.x, w.z, w.yaw, w.clip, { tu: w.chac && !this.hien.has(`n:${r}`) && this.thay(w.x, w.z, 40) && this.vuaToi <= 0 ? w.tu : null, id: w.ma || null, hint: w.hint }); this.hien.add(`n:${r}`); b.yaw0 = b.idle ? w.yaw : b.yaw0; if (b.idle) b.clip = w.clip; }
    for (const r of [...this.nguoi.o.keys()]) if (!W.has(r) && !giu.has(r) && r !== 'nghia:qua') { this.nguoi.ve(r); this.hien.delete(`n:${r}`); }
    if (!(this.meo && this.meo.di)) { if (meo) { this.meo = { ...(this.meo || {}), ...meo, di: false, dang: meo.dang || 'ngoi', to: meo.to || 1 }; } else if (this.meo) { this.meo = null; this.vat.datMeo(null); } } this.vat.bay(D); const dk = den.join(); if (dk !== this.denCu) { this.denCu = dk; this.den = new Float32Array(den); this.thapDen(); } this.so = { nguoi: this.nguoi.o.size, vat: D.length };
  }

  // ----- mỗi khung -----
  update(dt) {
    const { sim } = this, { g, clock: c } = sim, st = g.story, p = g.player.pos, busy = st.busy; this.nhip.t = c.play; this.L.choi += dt; this.nghe(dt); if (this.vuaToi > 0) this.vuaToi -= dt; if (this.px !== undefined && Math.hypot(p.x - this.px, p.z - this.pz) > 25) { this.vuaToi = 2.5; this.t7 = 0; } this.px = p.x; this.pz = p.z; if (c.jump > 20) { this.vuaToi = 2.5; this.t7 = 0; }
    if (this.epThu && c.play > 1) { this.thu(this.epThu); this.epThu = null; } if (this.choDien && !busy) this.dien();
    if (busy && busy !== 'pho') this.nhip.bao('truyen'); if (g.G.photo) this.nhip.bao('anh');
    if ((this.t5 -= dt) <= 0) { const d = 0.35 - this.t5; this.t5 = 0.35; if (this.run.T && !busy) { const v = this.run.nhip(d, this.ctx()); if (v) this.xu(v); else if (this.v && this.v.viec) this.lam(d); } this.loiSau(); if (this.moi) { const P = this.run.by[this.moi.id].cho_dien.a; if (Math.hypot(P[1] - p.x, P[2] - p.z) > 130 || (!this.moi.ep && !this.run.by[this.moi.id].tay && !this.run.duoc(this.run.by[this.moi.id], this.ctx()))) this.moi = null; } }
    if (this.v && this.v.den) this.diDuong(dt); if (this.tc && !busy) this.chayTinhCo(dt);
    if (this.dangDo) this.doTiep(); if ((this.t7 -= dt) <= 0) { this.t7 = 0.7; this.dan(); } if ((this.t2 -= dt) <= 0) { this.t2 = 2; if (!busy) this.daoDien(); }
    this.nguoi.update(dt, p.x, p.z); this.meoSong(dt); this.mangTay(); if (this.eT > 0) this.eT -= dt; this.traDa(dt); if (this.qua) this.quaMat(dt);
    if (this.bong) { const q = this.bong, s = Math.sin(g.player.yaw), k = Math.cos(g.player.yaw); q.g.x = p.x - s * 0.75; q.g.z = p.z - k * 0.75; q.g.yaw = g.player.yaw; }
  }
  diDuong(dt) {
    this.den0 += dt; const v = this.v, g = this.sim.g, a = v.theo && v.theo !== 'meo' && this.nguoi.get(v.theo); if (a && a.trip && kc(a, g.player.pos) > 9) a.pause = Math.max(a.pause, 0.3); if (a && a.trip && a.pause <= 0 && this.den0 > 1.5) this.xaT = 0;
    if (v.doc && this.den0 > 5 && !this.do_) { this.do_ = true; const q = this.nguoi.get(v.doc[0]); if (q && kc(q, g.player.pos) < 12) this.noi(q, AI[v.doc[0]], [v.doc[1], v.doc[2]], 6); }
    if (v.xoc && g.player.mode === 'bike' && g.player.accel < -7.2) this.xocDo(); if (a && (a.toi || (!a.trip && !a.bong)) && a.dan) { a.dan = null; }
  }
  xocDo() { if (!this.v || !this.v.xoc || this.run.co.has('do')) return; this.run.co.add('do'); this.sim.g.hud.bubble(at(['Ối, trà sữa!', 'Oh no, the milk tea!'])); }

  // tới đúng khoảng hè dàn cảnh cũng tính là tới, khỏi phải đứng giữa tim đường
  toiCho() { const v = this.v, P = v && v.den && this.run.T && this.run.T.cho_dien[v.den], F = P && this.sanCo.get(`${P[1]},${P[2]}`), p = this.sim.g.player.pos; return !!F && Math.hypot(F.x - p.x, F.z - p.z) < 5.5; }

  // ----- việc phải làm -----
  ganViec() { const v = this.v; if (!v || !v.viec || !this.run.T) return true; const P = this.run.T.cho_dien[this.cho], F = P && this.sanCo.get(`${P[1]},${P[2]}`), p = this.sim.g.player.pos; return !P || Math.hypot((F ? F.x : P[1]) - p.x, (F ? F.z : P[2]) - p.z) < 7.5; }
  lam(d) {
    const { g } = this.sim, v = this.v, K = VIEC[v.kieu] || {}; if (K.ngoi && !this.ngoiCho && g.player.mode === 'walk' && this.ganViec()) { const T = this.run.T, F = this.choNay(T, this.cho), q = F && CANH[T.id][this.cho].do.find((o) => o[0] === 'ghe' && o[4] && (o[4].khi || []).includes(this.run.b)); if (q) { const [x, z] = raNgoai(F, q[1], q[2]); g.player.sit(x, z, F.yaw + q[3], g.stoolMesh); this.ngoiCho = true; g.audio.click(); } }
    if (v.tua && g.sky.speed > 1 / 1000) g.sky.hours = (g.sky.hours + ((v.tua / 60) * d) / v.viec) % 24;
    for (const a of this.nguoi.o.values()) if (!a.ve && a.idle && !NGOI.has(a.clip) && ['giu', 'be', 'sua'].includes(v.kieu) && kc(a, g.player.pos) < 6 && !a.re) a.re = { t: 1.2, clip: 'work' };
    if (v.kieu === 'nghe') this.nhac(d);
  }
  nhac(d) { // tiếng sáo, tiếng đàn: mỗi lượt vài nốt, thang năm cung
    if ((this.nhacT -= d) > 0) return; const A = this.sim.g.audio; if (!A.ctx || !A.sao) { this.nhacT = 2; return; } const N5 = [523, 587, 698, 784, 880, 1047], t = A.ctx.currentTime + 0.05, h = this.sim.clock.play, sao = Math.floor(h / 9) % 2 === 0 || this.run.b === 'ca2'; for (let i = 0; i < 5; i++) { const f = N5[(hash(Math.floor(h * 3) + i, 9) * 6) | 0]; if (sao) A.sao(f, t + i * 0.42, 0.4); if (!sao || this.run.b === 'ca2') A.tranh(f / 2, t + i * 0.42 + 0.02); } this.nhacT = 2.3;
  }
  async bamViec() {
    const v = this.v, K = VIEC[v.kieu] || {}, { g } = this.sim; if (this.eT > 0) return; if (K.them) { this.eT = 0.45; this.run.vt += K.them; if (g.audio[K.tieng]) g.audio[K.tieng](0.25); return; }
    const st = g.story, tk = this.tk; if (st.busy) return; st.busy = 'pho'; await st.talk.fade(at(v.lam)); if (tk !== this.tk) { await st.talk.unfade(0); return; } if (v.tua && g.sky.speed > 1 / 1000) g.sky.hours = (g.sky.hours + (v.tua / 60) * Math.max(0, 1 - this.run.vt / v.viec)) % 24; this.run.vt = v.viec; await wait(60); st.busy = null; await st.talk.unfade(350);
  }
  offers() {
    const o = this.of; o.length = 0; const { g, clock } = this.sim, st = g.story, p = g.player.pos, v = this.v; if (st.busy || st.ride || st.soi || g.G.photo) return o; if (this.run.T) { if (v && v.viec && this.ganViec()) { const K = VIEC[v.kieu] || {}, n = Math.min(6, Math.floor((this.run.vt / v.viec) * 6.01)), nut = K.nut || K.het; o.push({ id: 'chuyen:viec', d: 0, pri: 6, text: `${at(nut)}  ·  ${at(v.lam)} ${'▰'.repeat(n)}${'▱'.repeat(6 - n)}`, act: () => this.bamViec() }); } return o; }
    if (this.moi && Math.abs(g.player.speed) < 3) { const a = this.leadA(), T = this.run.by[this.moi.id], B = T.buoc[T.bat]; if (a) { const d = kc(a, p); if (d < 3.6) o.push({ id: `chuyen:${this.moi.id}`, kind: 'chuyen', at: { x: a.x, y: (a.y || 0) + 1.75, z: a.z }, d, pri: 5, text: B.viec ? at((VIEC[B.kieu] || VIEC.nghe).moi || ['Dừng lại xem', 'Stop and watch']) : `${at(['Nói chuyện với', 'Talk to'])} ${this.ten(a.vai)}`, act: () => this.mo(this.moi.id) }); } }
    if (this.tc && clock.play - this.tcE > 0.4) { const { m, u } = this.tc; for (const q of m.moi(this.e, u)) if (q.d < q.r) o.push({ d: q.d, pri: 4, text: at(q.chu), act: () => { this.tcE = clock.play; q.act(); this.t7 = 0; } }); if (!o.length && m.goiY && m.id === 'xe_khong_no') { const t = m.goiY(this.e, u); if (t) o.push({ d: 1, pri: 4, text: at(t), act: () => { if (this.eT <= 0) { this.eT = 0.5; if (this.e.d(u.a) < 3.6) u.day += 0.7; g.audio.thud(0.12); } } }); } } return o;
  }
  ten(vai) { const n = at([AI[vai][1], AI[vai][2]]); return lang() === 'en' ? n.replace(/^(The|A) /, (s) => s.toLowerCase()).replace(/^(Delivery|Schoolboy|Tea|Tinsmith|Noodle|Neighbour|Corn|Student|Tourist|Flute|Zither|Grocer|Barista|Old man|Groom|Surveyor)/, (s) => 'the ' + s.toLowerCase()) : vai === 'tuan' ? n : n[0].toLowerCase() + n.slice(1); }
  // người gần nhất trong số những người có lời ở bước mở đầu
  leadA() { const T = this.run.by[this.moi.id], B = T.buoc[T.bat], p = this.sim.g.player.pos; let b = null, bd = 1e9; const ai = B.say ? B.say.map((l) => l[0]) : Object.keys(CANH[T.id].a.nguoi); for (const v of ai) if (v !== 'minh') { const a = this.nguoi.get(v); if (a && !a.ve) { const d = kc(a, p); if (d < bd) { bd = d; b = a; } } } return b; }
  // mốc trên la bàn, cùng dạng với story.pins()
  pins() {
    const o = [], T = this.run.T, mk = (x, z, icon, n) => o.push({ x, z, icon, name: { vi: n[0], en: n[1] }, kind: 'story', color: '#ff8a5c', big: true, d: 0 }), p = this.sim.g.player.pos; if (T && this.v && this.v.den) { const P = T.cho_dien[this.v.den], F = this.sanCo.get(`${P[1]},${P[2]}`), q = this.v.theo && (this.v.theo === 'meo' ? this.meo : this.nguoi.get(this.v.theo)); if (q && kc(q, p) > 6) mk(q.x, q.z, this.v.theo === 'meo' ? '🐈' : '👣', this.v.nhac); else mk(F ? F.x : P[1], F ? F.z : P[2], this.v.mang ? '👐' : '📍', this.v.nhac); return o; } if (T) return o;
    if (this.tc && this.tc.m.pin) { const q = this.tc.m.pin(this.e, this.tc.u); if (q) mk(q.x, q.z, q.icon, q.name); } if (this.moi && !o.length) { const t = this.run.by[this.moi.id], P = t.cho_dien.a, a = this.leadA(); if (Math.hypot(P[1] - p.x, P[2] - p.z) < 75 || this.moi.xe) mk(a ? a.x : P[1], a ? a.z : P[2], '💬', t.name); }
    if (!o.length) for (const t of MUOI_BON) if ((t.nhan_tin ? this.L.tin[t.id] : t.id === 'tra_tien') && this.run.duoc(t, this._c || this.ctx())) { mk(t.cho_dien.a[1], t.cho_dien.a[2], t.id === 'tra_tien' ? '💵' : '🧡', t.name); break; } return o;
  }

  // ----- lời nói ngắn: bong bóng của hệ thoại nếu có, không thì dòng nhắn -----
  // {me} {you} trong lời là cách người ấy xưng và gọi Minh theo tuổi thật
  xungHo(l, b) { if (!b || !l[0].includes('{')) return l; const p = xung({ age: b.age, sex: b.fem ? 'nu' : 'nam', org: b.que }, MINH, { fam: 1 }); return [dien(l[0], p), l[1]]; }
  // chủ quán thì hiện đúng tên quán ấy, không phải ai cũng là "Hàng nước"
  tenBan(a, ai) { const B = this.sim.by.shop, q = B && a && (a.role === 1 || a.role === 3) ? B.cuaAi(a) : null, S = q && B.mo(q); if (!S || !S.b || S.pid !== a.pid) return ai; const t = B.ai(q, S); return [FACE[cachGoi(S.b).k], t, t]; }
  noi(a, ai, l, sec = 5) { ai = this.tenBan(a, ai); l = this.xungHo(l, a && a.b); const s = a && this.sim.say(a, l, sec); if (s === true) return; const h = this.sim.g.hud, ten = at([ai[1], ai[2]]), t = at(l); h.toast(t, sec, ten, ai[0], h.toastT > 0 && (!!this.tc || h._toastText === this.loiCu)); this.loiCu = t; if (a && !NGOI.has(a.clip) && (!a.re || a.re.t < 90)) a.re = { t: Math.min(4, sec), look: this.sim.g.player.pos, turn: 0, clip: a.idle ? 'talk' : undefined }; }
  loiSau() { // dấu còn lại: lại gần thì người ta nói một câu, mỗi câu một lần
    if (!this.sauNay || this.run.T || this.sim.g.story.busy || this.sim.clock.play < this.loiT || Math.abs(this.sim.g.player.speed) > 4.5) return; const p = this.sim.g.player.pos, S = this.run.S;
    for (const s of this.sauNay) { if (!s.l.say.length || S.loi[s.id + s.i]) continue; const k = s.buoc || 0, l = s.l.say[k], a = this.nguoi.get(l[0]); if (!a || a.ve || kc(a, p) > 7.5) continue; this.noi(a, AI[l[0]], [l[1], l[2]], 5); this.loiT = this.sim.clock.play + 5.5; this.cuChi(a); this.sim.memory.meet(a.pid, 0.3); if (k + 1 < s.l.say.length) { const cu = this._doan || (this._doan = {}); cu[s.id + s.i] = k + 1; s.buoc = k + 1; if (k + 1 >= s.l.say.length) this.run.daNoi(s.id, s.i); } else { this.run.daNoi(s.id, s.i); } this.nhip.bao('ngoi'); return; }
  }
  // cậu giao hàng đi ngang, bấm còi hai tiếng
  quaMat(dt) { const q = this.qua, a = this.nguoi.get('nghia:qua'), p = this.sim.g.player.pos; q.t += dt; if (!a || q.t > 60) { this.qua = null; this.nguoi.bo('nghia:qua'); return; } if (!q.noi && kc(a, p) < 5.5) { q.noi = 1; const A = this.sim.g.audio; A.horn(0, 0.12); a.pause = 2.2; this.noi(a, AI.nghia, [q.s.l.say[0][1], q.s.l.say[0][2]], 5); this.run.daNoi(q.s.id, q.s.i); } if (a.gone || (!a.trip && !a.bong) || (q.noi && kc(a, p) > 45)) { this.nguoi.ve('nghia:qua'); if (!this.nguoi.get('nghia:qua')) this.qua = null; } }
  traDa(dt) { // ngồi hàng nước: phố đồn chuyện cũ, mách chuyện chưa gặp
    const t = this.sim.g.G.tea; if (!t || t.ba || this.sim.g.story.busy) { this.traT = 0; return; } if ((this.traT += dt) < 6) return; this.traT = -24; const c = this.ctx(), n = c.day + c.h / 24, X = this.run.S.xong, tin = this.L.tin; let l = null;
    for (const id in X) { const k = `don:${id}`, d = DON[id] || (DON14[id] && DON14[id][X[id][0]]); if (!d || tin[k] || n - X[id][1] < 0.25) continue; tin[k] = 1; l = d; break; } if (!l) for (const T of TALES) if (MACH[T.id] && !X[T.id] && !tin[`mach:${T.id}`] && c.story.ch >= 1 && hash(seedOf(T.id), c.day) < 0.4) { tin[`mach:${T.id}`] = 1; l = MACH[T.id]; break; }
    if (l) { const K = this.sim.by.shop.nguoiKe(); t.t = 14; this.sim.g.hud.toast(at([dien(l[0], K), l[1]]), 9, K.ten, K.mat, true); }
  }

  // ----- đồ trên tay -----
  mangTay() {
    const g = this.sim.g, P = g.player, m = this.cam; if (this.camTC === 'xe') return; if (m !== this._cam) { this._cam = m; this.vat.cam(m ? MANG[m].mon : null, m === 'bien' ? {} : this.camThem || {}); } if (!m) return; const M = MANG[m], s = Math.sin(P.yaw), c = Math.cos(P.yaw), bike = P.mode === 'bike', f = bike ? -0.62 : M.z, y = bike ? 0.84 : M.y; if (g.cam.first && !bike) { this.vat.datTay(P.pos.x + s * (f + 0.12), P.y + y - 0.12, P.pos.z + c * (f + 0.12), P.yaw); return; } this.vat.datTay(P.pos.x + s * f + (M.tay || bike ? 0 : -c * 0.2), P.y + y, P.pos.z + c * f + (M.tay || bike ? 0 : s * 0.2), P.yaw);
    if (!bike) { const q = this._q || (this._q = new THREE.Quaternion()), Z = this._z || (this._z = new THREE.Vector3(0, 0, 1)); for (const [n, a] of M.tay ? VAC : XACH) { const b = P.bones[n]; if (b) b.quaternion.multiply(q.setFromAxisAngle(Z, a)); } if (M.tru && P.mode === 'walk') P.speed = Math.min(P.speed, M.tru); }
  }

  // ----- nguyên nhân: mưa, mây, tiền -----
  nghe() {
    const { g, clock: c } = this.sim, H = this.th, W = g.weather, r = W.v.rain, now = c.play; if (r > 0.22) H.co = 1; if (H.co && r < 0.1) { H.co = 0; H.tanh = now; } if (W.to !== H.wx) { if (W.to === 'after') H.tanh = Math.max(H.tanh, now - (H.wx === null ? 60 : 0)); H.wx = W.to; } if (r > 0.06 && H.mua <= 0.06) H.toi = now; H.mua = r; const ov = W.v.over; if (ov > 0.42 && H.over <= 0.42) H.may = now; H.over = ov;
    const P = g.passport, tea = g.G.tea; if (tea && !tea.ba && tea !== this.tea0) { this.nhip.bao('ngoi'); let ban = null, d = 3.6; for (const f of g.crowd.folk) if (f.role === 1 || f.role === 3) { const q = Math.hypot(f.x - tea.x, f.z - tea.z); if (q < d) { d = q; ban = f; } } if (ban && P.money < this.tien0) this.vuaMua(ban); } this.tea0 = tea; this.tien0 = P.money;
  }
  vuaMua(ban) {
    const now = this.sim.clock.play; this.muaHang = { t: now, ban, xong: 0 }; if (this.L.no.thoi_thieu) { delete this.L.no.thoi_thieu; this.muaHang.xong = 1; if (this.tien(-10000)) this.sim.g.hud.toast(at(['Trả lại thiếu mười nghìn. Cũng do vội.', 'Short-changed by ten thousand. Someone was in a rush.']), 6, '', '👛'); return; }
    if (this.sim.memory.recall(ban.pid, 'tra_do') && !this.L.no[`dem:${ban.pid}`]) { this.L.no[`dem:${ban.pid}`] = 1; this.muaHang.xong = 1; this.noi(ban, ['🍵', 'Hàng nước', 'Tea seller'], ['Để {me} đếm lần nữa. Với {you} là {me} phải đếm cho đúng.', 'Let me count that again. With you I count properly.'], 6); } }

  // ----- đạo diễn: hai giây một lần -----
  daoDien() {
    const { sim } = this, { g, clock: k } = sim, st = g.story, c = this.ctx(), p = g.player.pos; this.tinNhan(c); this.cuocThao(c); if (this.run.T || st.ride || st.soi) return; const X = { v: Math.abs(g.player.speed), truyen: !!st.busy, khach: g.fares.state === 'ride', chup: g.G.photo, ngam: g.G.pure, menu: false, chuyen: !!this.tc };
    if (!this.moi) for (const t of MUOI_BON) { const P = t.cho_dien.a; if (!t.tay && (!t.nhan_tin || this.L.tin[t.id]) && Math.hypot(P[1] - p.x, P[2] - p.z) < 95 && this.run.duoc(t, c)) { this.moi = { id: t.id, t0: k.play }; this.t7 = 0; return; } }
    if (this.quaDuong && !this.qua && !this.moi && this.nhip.duoc(X) && g.player.mode === 'walk') { const s = this.quaDuong; this.quaDuong = null; if (hash(c.day, 41 + Math.floor(k.play / 40)) < 0.35) this.goiQua(s); }
    if (!this.nhip.duoc(X)) return; const ds = []; if (!this.moi && !g.fares.cust?.sc) for (const t of this.run.mo(c)) { if (t.nhom) continue; const P = t.cho_dien.a, d = Math.hypot(P[1] - p.x, P[2] - p.z); if (d < 95) ds.push({ id: t.id, loai: 'chuyen', moi: 0, d, thay: d < 60, quen: false, r: hash(seedOf(t.id), c.day) }); }
    if (Math.hypot(p.x - STALL.x, p.z - STALL.z) > 16 && X.v < 6.5) for (const m of TINH_CO) { if (this.nhip.mat[m.id] !== undefined && this.nhip.t - this.nhip.mat[m.id] < 700) continue; const u = m.tim(this.e); if (u) ds.push(Object.assign(u, { id: m.id, loai: 'tinh_co', r: hash(seedOf(m.id), Math.floor(k.play / 20)), m })); }
    const u = this.nhip.chon(ds, X); if (!u) return; if (u.loai === 'chuyen') { this.moi = { id: u.id, t0: k.play }; this.t7 = 0; } else this.moTinhCo(u.m, u);
  }
  goiQua(s) { const { g } = this.sim, p = g.player.pos, h = g.nav.nearestRoad(p.x, p.z, 12, (r) => r.veh); if (!h) return; const x = p.x - Math.sin(g.player.yaw) * 15, z = p.z - Math.cos(g.player.yaw) * 15; if (this.thay(x, z, 40) || this.nguoi.get('nghia')) return; const pt = { x, z }; g.nav.collide(pt, 0.4); const id = this.nguoi.ma('nghia', p.x, p.z), a = this.nguoi.moi('nghia:qua', pt.x, pt.z, g.player.yaw, 'stand', { id }); this.nguoi.lyLich('nghia', id); Object.assign(a, { tint: [0.06, 0.34, 0.22] }); if (!this.nguoi.xa(a, p.x + Math.sin(g.player.yaw) * 55, p.z + Math.cos(g.player.yaw) * 55, 1.9)) { this.nguoi.bo('nghia:qua'); return; } this.qua = { s, t: 0 }; }
  tinNhan(c) { if (this.run.T || this.sim.g.story.busy || this.sim.g.story.ride || this.sim.clock.play < 12 || this.sim.g.hud.toastT > 0) return; for (const t of MUOI_BON) if (t.nhan_tin && !this.L.tin[t.id] && this.run.duoc(t, c, true)) { this.L.tin[t.id] = 1; this.sim.g.audio.click(); this.sim.g.hud.toast(at(t.nhan_tin), 9, at([VAI14.tuan[1], VAI14.tuan[2]]), '🧡', true); this.sim.store(); return; } }

  // ----- cuốc xe của chị Thảo -----
  cuocThao(c) {
    const { g } = this.sim, F = g.fares, T = this.run.by.danh_sach, p = g.player.pos, P = T.cho_dien.a; if (this.run.S.xong.danh_sach || this.run.T || this.moi || F.state !== 'idle' || F.hold || g.story.busy || g.story.ride || c.story.ch < 1 || g.passport.rides < 1 || c.h < 7.5 || c.h > 16 || c.rain > 0.3 || g.player.mode !== 'bike') return; const d = Math.hypot(P[1] - p.x, P[2] - p.z); if (d < 220 || d > 950 || this.sim.clock.play < this.cuoc || this.nhip.t < this.nhip.cam) return; this.cuoc = this.sim.clock.play + 300; this.goiThao();
  }
  goiThao() { const { g } = this.sim, F = g.fares, S = VAI14.thao; F.offer(g.player, { id: 'thao', pho: 1, face: S[0], name: { vi: S[1], en: S[2] }, tint: [0.66, 0.6, 0.47], to: { x: 123.6, z: -727, name: { vi: 'Phố Mã Mây', en: 'Mã Mây Street' }, icon: '🏠' } }); return F.state === 'offer'; }
  // main.js gọi hai hàm này cho khách có cờ pho (khách của truyện vẫn về story)
  onFare(ev) {
    const { g } = this.sim; if (ev === 'pickup') { this.xe = 0; return; } if (ev !== 'drop') return; g.crowd.setGuest(null); g.fares.byeT = 0; const p = g.player.pos, F = this.san(123.6, -727), s = Math.sin(g.player.yaw), c = Math.cos(g.player.yaw), pt = { x: p.x - c * 1.5, z: p.z + s * 1.5 }; g.nav.collide(pt, 0.3);
    this.moi = { id: 'danh_sach', t0: this.sim.clock.play, xe: 1, ep: 1 }; this.hien.add('danh_sach'); const L = CANH.danh_sach.a.nguoi.thao, a = this.nguoi.moi('thao', pt.x, pt.z, g.player.yaw, 'stand'); if (F && a) { const [x, z] = raNgoai(F, L[0], L[1]); if (Math.hypot(x - pt.x, z - pt.z) > 5) { if (this.nguoi.xa(a, x, z, 1.5)) a.tc = 'xuong_xe'; } } this.hien.add('n:thao'); this.noi(a, VAI14.thao, [XUONG_XE[1], XUONG_XE[2]], 7); }
  fareTick(left, total) { const k = 1 - left / Math.max(total, 1), l = TREN_XE[this.xe || 0]; if (l && k > l[0]) { this.xe = (this.xe || 0) + 1; const S = l[1] === 'minh' ? WHO.minh : AI[l[1]]; this.sim.g.hud.toast(at([l[2], l[3]]), 5.5, at([S[1], S[2]]), S[0], true); } }

  // ----- tình cờ -----
  moTinhCo(m, u) { this.tcVat = {}; if (m.mo(this.e, u) === false) return false; this.tc = { m, u }; this.tcE = this.sim.clock.play; const log = this.sim.bus.log; let from = null; for (let i = log.length - 1; i >= 0 && this.sim.clock.play - log[i].play < 90; i--) if (['mua', 'mua_tanh', 'tau', 'mua_hang', 'het_ghe', 'may_che'].includes(log[i].type)) { from = log[i]; break; } this.ev2 = this.sim.bus.emit('chuyen', { who: u.a && u.a.pid, k: 'tinh_co', viec: m.id, x: u.x, z: u.z, vi_sao: m.nhan, from }); this.t7 = 0; this.gy = 0; return true; }
  chayTinhCo(dt) { const { m, u } = this.tc, kq = m.buoc(dt, this.e, u); if (!this.gy && m.goiY && m.id === 'sang_duong') { const t = m.goiY(this.e, u); if (t && u.t > 5) { this.gy = 1; this.sim.g.hud.toast(at(t), 5, '', '🚸'); } } if (kq) this.dongTinhCo(kq); }
  dongTinhCo(kq) { const { m, u } = this.tc; this.tc = null; m.dong(this.e, u, kq); this.camTC = null; this.bong = null; this.tcVat = {}; this.t7 = 0; this.nhip.cuoi = this.nhip.t; this.tcSau = `${m.id}:${kq}`; }
  tayNam() {
    const S = this.sim, g = S.g, T = this, o = [], lat = (a, q = a) => { const t = a.trip; if (!t) return { lat: 0, w: 6, o: [a.x, a.z, 1, 0] }; const k = S.life.pointAt(t, t.s, o); return { lat: (q.x - k[0]) * -k[3] + (q.z - k[1]) * k[2], w: a.path.r.w, o: k }; };
    return {
      now: () => S.clock.play, h: () => S.clock.h, p: () => g.player.pos, v: () => Math.abs(g.player.speed), mode: () => g.player.mode, rain: () => g.weather.v.rain, over: () => g.weather.v.over, uot: () => g.weather.wet, tanh: () => S.clock.play - T.th.tanh, mua_toi: () => S.clock.play - T.th.toi, may: () => S.clock.play - T.th.may,
      people: () => g.crowd.people, folk: () => g.crowd.folk, d: (a) => kc(a, g.player.pos), thay: (x, z) => T.thay(x, z), quen: (id) => S.memory.level(id) > 0, r: (id, k) => hash(seedOf(id || 'x'), k + S.clock.day * 7), mua: () => T.muaHang,
      nang: () => { const s = skyU.uSunDir.value, l = Math.hypot(s.x, s.z) || 1; return { x: s.x / l, z: s.z / l }; }, tau: () => { const t = g.train; if (!t.active) return null; const d = t.near, gan = d < (T.tauD ?? 1e9); T.tauD = d; return gan ? { d } : null; },
      xaRay: (x, z) => { const P = g.train.P; let b = 1e9; for (let i = 0; i < P.length; i += 3) { const d = (P[i] - x) ** 2 + (P[i + 2] - z) ** 2; if (d < b) b = d; } return Math.sqrt(b); }, cho: (x, z) => { const p = { x, z }; g.nav.collide(p, 0.3); return [p.x, p.z]; },
      noi: (a, ai, l) => T.noi(a, ai, l), bao: (l) => g.hud.toast(at(l), 6, '', '👛'), tieng: (k) => { const A = g.audio; if (k === 'no_may') { A.tone(70, 0.5, 'sawtooth', 0.16, 0, 45); A.noise(0.5, 300, 0.7, 0.14, 'lowpass'); } else if (k === 'thud') A.thud(0.16); else if (k === 'vendorBell') for (let i = 0; i < 3; i++) { A.tone(2093, 0.35, 'sine', 0.036, 0, 0, A.sfx, i * 0.22); A.tone(3136, 0.25, 'sine', 0.021, 0, 0, A.sfx, i * 0.22); } else if (A[k]) A[k](); },
      vat: (k, v) => { T.tcVat[k] = v; T.t7 = 0; }, mang: (m, them = null) => { T.camTC = m; T.camThem = them; T._cam = undefined; if (m === 'xe') T.vat.cam('xe_may'); }, tien: (n) => { if (n < 0 && g.passport.money + n < 0) return false; T.tien(n); return true; },
      datXe: (a) => { const q = lat(a), s = -(Math.sign(q.lat) || 1) * 0.62, x = a.x - q.o[3] * s, z = a.z + q.o[2] * s; T.vat.datTay(x, g.nav.groundY(x, z), z, a.yaw - Math.PI / 2); },
      dungDay: (a) => { const F = g.crowd.folk, i = F.indexOf(a); if (i < 0 || !g.crowd.getUp(a)) return false; F.splice(i, 1); g.crowd.away.add(a.pid); return true; },
      duong: (a, q) => lat(a, q), benKia: (a) => { const q = lat(a); return { x: a.x + q.o[3] * q.lat * 2, z: a.z - q.o[2] * q.lat * 2 }; }, docDuong: (a, k) => { const q = lat(a), s = k ? 12 : -12; return { x: a.x + q.o[2] * s, z: a.z + q.o[3] * s }; },
      theo: (a) => { const b = { x: a.x, z: a.z, yaw: a.yaw, path: T.nguoi.path, lat: 0 }; a.mate = b; T.bong = { a, g: b }; a.v0 = a.v; a.v = 1.5; return b; }, thoiTheo: (a) => { a.mate = null; T.bong = null; if (a.v0) a.v = a.v0; const t = a.trip; if (!t) return; const q = lat(a), leg = t.legs[q.o[4]]; a.path = leg.path; t.s = clamp(t.s + ((a.x - q.o[0]) * q.o[2] + (a.z - q.o[1]) * q.o[3]) * leg.dir, 0, t.len); a.dir = leg.dir * t.dir; const k = lat(a); a.lat = k.lat; a.hand = Math.sign(k.lat) * a.dir || a.hand; a.push = 0; a.gx = a.x; a.gz = a.z; }, sangBen: (a) => { a.re = null; a.hand = -a.hand; },
      giup: (a, id) => { S.bus.emit('giup', { who: 'minh', to: a.pid, x: a.x, z: a.z, viec: id, vi_sao: T.tc && T.tc.m.nhan, from: T.ev2 || null }); S.memory.meet(a.pid, 0.5); S.memory.like(a.pid, 0.25); S.memory.learn(a.pid, 'giup', { w: 0.8, x: id }); },
      traDo: (a, gi) => { S.bus.emit('tra_do', { who: 'minh', to: a.pid, x: a.x, z: a.z, gi, vi_sao: T.tc && T.tc.m.nhan, from: T.ev2 || null }); S.memory.meet(a.pid, 0.6); S.memory.like(a.pid, 0.35); S.memory.learn(a.pid, 'tra_do', { w: 0.95, x: gi }); S.memory.of(a.pid).giu = 1; },
      quenThem: (a, k) => { S.memory.meet(a.pid, 0.4); S.memory.learn(a.pid, k, { w: 0.5 }); }, no: (k, v) => { T.L.no[k] = v; },
      hen: (a, h) => { const d = S.clock.day; T.L.hen = T.L.hen.filter((q) => q.pid !== a.pid && q.den >= d).slice(-7); T.L.hen.push({ pid: a.pid, kh: a.b.job === 'khach' ? 1 : 0, x: +h.x.toFixed(1), z: +h.z.toFixed(1), yaw: +h.yaw.toFixed(2), clip: h.clip, h0: h.h0, h1: h.h1, sau: +(d + S.clock.h / 24 + h.sau).toFixed(3), tu: d, den: d + h.den }); }, deLai: (mon, x, z, yaw, them, ngay) => { const n = S.clock.day + S.clock.h / 24; T.L.vat = T.L.vat.filter((q) => q.den > n).slice(-7); T.L.vat.push({ mon, x: +x.toFixed(2), z: +z.toFixed(2), yaw, them, den: +(n + ngay).toFixed(3) }); },
    };
  }
}
