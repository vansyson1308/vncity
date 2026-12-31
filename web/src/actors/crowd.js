// Người trên phố. Tất cả dùng chung một mô hình, vẽ bằng instancing với skinning trên GPU (hoạt hình nướng sẵn thành texture),
// nên cả trăm người chỉ tốn vài lệnh vẽ. Hai nhóm:
//   - người đi (people): cư dân có tên đang trong một chuyến đi có nơi đi, nơi đến (sim/life.js), nhường đường, dừng lại; mưa thì bung ô, chạy, hoặc nép vào mái hiên;
//   - người ở: ngồi quán, bán nước, cắt tóc, đứng xem điện thoại... đúng chỗ mà world/gen/life.js đã bày ghế, theo giờ trong ngày.
// Mỗi người một vóc dáng, tuổi, màu quần áo, tóc; có người đội nón, gánh hàng rong.
// Hợp đồng với phần mô phỏng: a.pid là mã lý lịch (sim/bio.js), a.b lý lịch, a.trip chuyến đi, a.mood tâm trạng, a.re phản ứng đang diễn (sim/mind.js đặt, lớp này diễn):
//   re = { t: còn mấy giây, clip?: tên đoạn, look?: { x, z } nhìn vào đâu, turn?: 1 quay cả người, v?: nhân tốc độ bước, side?: dạt ngang m/s (dương: tránh xa tim đường),
//          to?: { x, z } tạm rời lộ trình bước tới chỗ này (trú mưa, lại gần xem, đứng nói chuyện), xong thì tự về lại } · a.mua: 0 mưa mà chưa chịu chạy (sim/mind-mua.js) · a.di = { x, z }: có việc, bước thẳng tới đó (sim/don_dep.js)
//   Tên đoạn (clip) và luật chọn bản đi, bản ngồi: docs/living-world/CONTRACTS.md, mục Tư thế. Đầu quay nhìn trước (tối đa 70 độ), thân xoay theo sau.
import * as THREE from 'three';
import { clamp, damp, dampAngle, wrapAngle } from '../core/util.js';
import { K, CURB, ZONE, zoneAt } from '../world/data.js';
import { Bodies } from './bodies.js';
import { Gear } from './gear.js';
import { dressUp } from './looks.js';
import { play, frames, gaze, inHand, seated, walking, CLIP, MAXTURN } from './play.js';
import { SITTING } from './pose.js';
import { bio, seedOf } from '../sim/bio.js';
import { laNgo } from '../sim/walk.js';

const UMB = [[0.04, 0.06, 0.2], [0.5, 0.05, 0.07], [0.05, 0.05, 0.06], [0.06, 0.26, 0.2], [0.6, 0.42, 0.06], [0.42, 0.44, 0.48], [0.4, 0.1, 0.3]];
// mã tư thế trong life.js → tên đoạn (cộng 10: bản ngồi)
const POSES = { 0: 'stand', 1: 'sit', 2: 'tea', 3: 'phone', 4: 'talk', 5: 'work', 6: 'lean', 13: 'sitphone', 15: 'sitwork' };
const HAIR0 = [0.02, 0.015, 0.013];
const h1 = (x) => { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); };
const pick = (L) => L[(Math.random() * L.length) | 0], BESIDE = 0.58, HANDS = 0.46; // đi kè vai cách 58 cm; nắm tay nhau thì sát hơn
// đứng ngồi lâu thì đổi dáng: mỗi việc một mớ dáng để thay nhau
const FIDGET = { vay: ['vay', 'vay', 'dung'], stand: ['dung', 'dung', 'stand', 'chong', 'phone'], phone: ['phone', 'phone', 'dung'], talk: ['talk', 'dung', 'khoatay'], lean: ['lean', 'lean', 'dung'], work: ['work'], sit: ['sit', 'tea', 'sit'], tea: ['tea', 'tea', 'sit'], sitphone: ['sitphone', 'sitphone', 'sit'], sitwork: ['sitwork', 'sitwork', 'sit'], theduc: ['duongsinh', 'duongsinh', 'duongsinh', 'vuonvai'], thamquan: ['chupanh', 'dung', 'chi', 'dung', 'phone'] };

const STATE = ['c', 'ph', 'p', 'pp', 'w', 'wd', 'foot', 'g', 'gait', 'sd', 'hy', 'hp', 'gzT', 'lt', 'lx', 'lz', 'lh', 'liec', 'vu', 'vp']; // những gì phải giữ để khỏi giật khi nhân vật được dựng lại

// Khai đủ mọi trường ngay từ đầu, dù chưa có giá trị: vật nào cũng cùng một khuôn thì máy chạy nhanh hơn hẳn (đo được: đỡ khoảng một phần ba)
const TRONG = Object.fromEntries('head hunch tone code hairC hatC items hold left leftC pid b mood re re0 trip act v hand off mid path s dir lat x z y gy yaw yaw0 idle seat plain id role tag clip kind dist pause vendor nhom friend mate ban dat sideOf back den thua tap gone sat spot sp mov hop bx bz ox oz gx gz push jam ghost ket ne len wait turnT h1 sx altT alt kerb ngo'.split(' ').concat(STATE).map((k) => [k, undefined]));

export class Crowd {
  constructor(scene, world, nav, humanLod, quality, mats, human, humanFar = null) {
    this.nav = nav; this.world = world; this.max = quality.crowd; this.maxFolk = quality.name === 'high' ? 54 : quality.name === 'medium' ? 30 : 14;
    const cap = this.cap = Math.ceil(this.max * 1.6) + this.maxFolk + 9, shadow = quality.shadow > 0;
    this.bodies = new Bodies(scene, humanLod, human || humanLod, cap, shadow); this.gear = new Gear(scene, this.bodies, cap, shadow); this.distant = humanFar && new Bodies(scene, humanFar, null, cap, shadow, this.bodies); this.meshes = [...this.bodies.meshes, ...(this.distant ? this.distant.meshes : []), this.gear.mesh]; this.bake = { drops: { sit: this.bodies.rig.sitDrop } };
    this.weather = null; // engine/weather.js: nắng gắt thì đội mũ, đeo kính, mặc áo chống nắng
    // các tuyến đi bộ: vỉa hè hai bên phố và lối dạo
    this.paths = [];
    for (const r of world.roads) {
      if (r.skip || r.bridge || r.len < 12) continue;
      const ngo = r.kind === K.service, foot = !r.veh || ngo; if (ngo && !laNgo(world, r)) continue; if (r.kind === K.steps) continue;
      const p = r.p, cum = [0]; for (let i = 0; i < p.length - 2; i += 2) cum.push(cum[cum.length - 1] + Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]));
      this.paths.push({ r, p, cum, len: cum[cum.length - 1], foot, ngo });
    }
    this.max0 = this.max; this.cast = []; this.vip = []; this.vips = new Map(); this.extra = []; this.sun = 0; this.busy = 0; // cast: người của phố theo giờ; vip: nhân vật truyện (luôn hiện, không tính vào hạn mức); extra: người của chuyện phố (sim/tales)
    this.life = null; this.away = new Set(); this.due = []; // life: sim/life.js; away: mã những người của ghế đang bận việc khác nơi khác
    this.guest = null; // khách xe ôm đang đứng vẫy
    this.folk = []; this.all = []; this.folkT = 0; this.hours = 12; this.cold = 0; this.rain = 0; this.coat = 0; this.fields = null; this.chunks = null;
    this.people = []; this.near = []; this.nearT = 0; this._f = [0, 0, 0]; this.xy = new Float32Array(1024);
  }

  // trời lúc này với người chọn áo: rét bao nhiêu, nắng gắt bao nhiêu, mấy giờ, hôm nào
  sky() { const W = this.weather, h = this.hours, m = W ? W.month : 9.5, L = this.life; return { cold: this.cold, hour: h, day: L ? L.clock.day : 0, we: L ? L.clock.dow > 4 : false, sun: W ? clamp(1.25 - Math.abs(m - 6.2) / 3.4, 0, 1) * clamp(1.15 - W.v.over * 1.6, 0, 1) * clamp(Math.min(h - 7.5, 17.3 - h), 0, 1) : 0 }; }
  // một con người: vóc dáng, tuổi, quần áo. role: 1 bà hàng nước, 2 người già, 3 chủ tiệm. act: đang đi làm gì, để mặc cho đúng (actors/looks.js)
  person(seed, role = 0, b = null, act = null) { const a = this.body(seed, role, b); return b ? dressUp(a, seed, b, role, act, this.sky()) : a; }
  // b: lý lịch (sim/bio.js); có thì dáng người theo đúng tuổi, giới của người ấy
  body(seed, role = 0, b = null) {
    const r = (k) => h1(seed * 0.7311 + k * 3.17), fem = b ? (b.fem ? 1 : 0) : role === 1 || r(1) < 0.5 ? 1 : 0, old = b ? b.old : role === 2 || (role === 1 && r(2) < 0.6) || r(3) < 0.14, kid = b ? b.kid : role === 0 && !old && r(4) < 0.09;
    const suit = fem && (old || r(5) < 0.2); // đồ bộ: quần cùng màu áo
    return { scale: kid ? (b ? 0.6 + (b.age - 6) * 0.027 + r(6) * 0.04 : 0.62 + r(6) * 0.16) : (fem ? 0.875 : 0.94) + r(6) * 0.1 - (old ? 0.03 : 0), fem: fem * (kid ? 0.3 : 0.85 + r(7) * 0.3), grey: old ? 0.45 + r(8) * 0.55 : 0, belly: kid ? 0 : r(9) < 0.25 ? r(10) * 0.9 : r(10) * 0.15, tint: [0.4, 0.4, 0.4], pants: suit ? 8 : (r(12) * 8) | 0, hat: role === 1 ? r(13) < 0.75 : fem && !kid ? r(13) < 0.3 : false, hair: fem === 1, umbAt: r(14) * 1.9, umb: UMB[(r(15) * UMB.length) | 0], old, kid, phase: r(16), ...TRONG };
  }

  at(path, s, out) {
    const p = path.p, cum = path.cum; let i = 0; while (i < cum.length - 2 && cum[i + 1] < s) i++;
    const L = cum[i + 1] - cum[i] || 1, t = clamp((s - cum[i]) / L, 0, 1);
    out[0] = p[i * 2] + (p[i * 2 + 2] - p[i * 2]) * t; out[1] = p[i * 2 + 1] + (p[i * 2 + 3] - p[i * 2 + 1]) * t; out[2] = (p[i * 2 + 2] - p[i * 2]) / L; out[3] = (p[i * 2 + 3] - p[i * 2 + 1]) / L;
  }
  // Thân thể cho một người có lý lịch. extra ghi đè lên vóc dáng (tư thế, chỗ đứng...)
  embody(b, role = 0, act = null, plain = false) { const s = ((seedOf(b.id) >>> 0) % 100000) * 0.1, a = plain ? this.body(s, role, b) : this.person(s, role, b, act); a.pid = b.id; a.b = b; a.mood = null; a.re = null; return a; }
  // Thêm một người đi đường: hỏi phần mô phỏng xem ai đang có chuyến qua đây; hết dân phố thì tới khách vãng lai
  khach(px, pz, cam) { for (let k = 0; k < (this.warming ? 3 : 1); k++) { const T = this.life.passer(px, pz, this.near); if (T && this.vao(T, px, pz, cam)) return T; } return null; }
  // từ (x0, z0) có trông thấy (x, z) không: tường nhà che thì thôi
  // chỗ dành cho người ngồi mà quanh đây không có quán (bờ hồ, vườn hoa) thì nhường cho người đi: tổng số người không đổi
  du() { return (this.hem || 1) < 1 || this.hours > 23.5 || this.hours < 5 ? 0 : 0.7 * Math.max(0, this.maxFolk - this.folk.length) * (this.max / this.max0); }
  thay(x0, z0, x, z) { const dx = x - x0, dz = z - z0, d = Math.hypot(dx, dz); return d < 1 || this.nav.raycast(x0, z0, dx / d, dz / d, d, 1.7) > d - 0.4; }
  // Chuyến đi này có đáng chiếm một suất trên phố không? 2: trong nửa phút tới sẽ đi qua chỗ mình thấy được, cách dưới 26 m (thêm một phần ba số người tới 42 m, để quảng trường, bờ hồ có người xa người gần) · 1: thấy được nhưng xa · 0: chỉ đi sau dãy nhà.
  // Máy chỉ kham nổi mươi, hai mươi người đi bộ; để họ ở phố bên cạnh thì phố trước mặt vắng tanh (đo 22/12: 75 tới 95% số người đi ở chỗ không ai thấy).
  bo(T, s, dir, px, pz) { if (this.truot > 14 && this.people.length < this.max * 0.5) return 2; /* chỗ hẹp quá, tìm mãi không ra ai hợp: ai cũng được, còn hơn vắng */ const o = this._bo || (this._bo = [0, 0, 0, 0]), L = this.life; let best = 0; for (let k = 0; k < 4; k++) { const u = s + dir * T.v * k * 8; if (k && (u < 0 || u > T.len)) break; L.pointAt(T, clamp(u, 0, T.len), o); const d = Math.hypot(o[0] - px, o[1] - pz); if (d > 90 || (best === 1 && d > 42) || !this.thay(px, pz, o[0], o[1])) continue; if (d < 26 || (d < 42 && h1(T.b.s * 0.017) < 0.35)) return 2; best = 1; } return best; }
  // khách qua đường thì vào lộ trình ở quãng nào cũng được: tìm quãng sắp đi tới chỗ mình mà lúc này còn khuất mắt
  vao(T, px, pz, cam) { const o = this._bo || (this._bo = [0, 0, 0, 0]), r = h1(T.b.s * 0.0137); let any = -1; for (let k = 0; k < 10; k++) { const s = ((k + r) / 10) * T.len * 0.92, w = this.bo(T, s, 1, px, pz); if (w < 2) { if (this.busy > 0.2 && this.vao2(T, s, o, px, pz)) { T.s = s; return true; } if (w && any < 0) any = s; continue; } if (this.warming) { T.s = s; return true; } this.life.pointAt(T, s, o); const d = Math.hypot(o[0] - px, o[1] - pz); if (d > 15 && !this.lo(o[0], o[1], cam)) { T.s = s; return true; } } if (any < 0 || h1(r * 77) > 0.14) return false; T.s = any; return true; }
  // phố đi bộ, bờ hồ trống trải, không có góc nhà nào để khuất: khách đi tới từ tít đằng xa
  vao2(T, s, o, px, pz) { this.life.pointAt(T, s, o); const d = Math.hypot(o[0] - px, o[1] - pz); if (d < 82 || d > 97) return false; this.life.pointAt(T, Math.min(T.len, s + 45), o); return Math.hypot(o[0] - px, o[1] - pz) < d - 25; }
  lo(x, z, cam) { const dx = x - cam.x, dz = z - cam.z, d = Math.hypot(dx, dz); return dx * cam.fx + dz * cam.fz > -0.1 * d && this.thay(cam.x, cam.z, x, z); } // đang nằm trong tầm mắt
  spawn(px, pz, cam) {
    const L = this.life; if (!L || !this.near.length) return; this._px = px; this._pz = pz;
    let T = null; if (!this.warming && this.due.length) { const D = this.due.pop(); if (!this.folk.some((f) => f.pid === D[2].b.id)) T = L.toSeat(D, px, pz); } // sắp tới giờ ngồi quán: đi bộ tới
    if (!T) { let la = 0; for (const a of this.people) if (a.pid && a.pid[0] !== 'd') la++; if (la < this.people.length * 0.28 && this.busy > 0.2) T = this.khach(px, pz, cam); } // giữ chừng một phần tư là khách qua đường và khách Tây, còn lại là dân phố
    T = T || L.next(px, pz, this.warming, this._loc || (this._loc = (T, s, dir) => { const w = this.bo(T, s, dir, this._px, this._pz); return w === 2 || (w === 1 && h1(T.b.s * 0.011) < 0.6); })) || (this.busy <= 0.2 || (this.hong = (this.hong || 0) + 1) > (this.warming ? 40 : 25)) && this.khach(px, pz, cam); if (!T || L.active.has(T.id) || this.people.some((q) => q.pid === T.b.id) || this.folk.some((f) => f.pid === T.b.id)) return; this.hong = 0;
    const o = this._w || (this._w = []); L.pointAt(T, T.s, o); const leg = T.legs[o[4]], b = T.b, r = h1(seedOf(b.id) % 9973 * 0.31), hand = T.dir > 0 ? T.side0 * T.legs[0].dir : -T.side0 * T.legs[0].dir;
    const a = Object.assign(this.embody(b, 0, T.act), { trip: T, act: T.act, v: T.v, hand, off: 0.75 + r * 0.9, mid: (h1(r * 91) - 0.5) * 1.7, path: leg.path, s: o[5], dir: leg.dir * T.dir, lat: 0, x: o[0], z: o[1], yaw: 0, idle: false, clip: 'stand', dist: r * 3, pause: 0, vendor: b.job === 'hangrong', mood: T.mood || null });
    a.lat = this.laneOf(a, leg.path, a.dir); a.x = o[0] - o[3] * a.lat; a.z = o[1] + o[2] * a.lat; a.yaw = Math.atan2(o[2] * a.dir, o[3] * a.dir);
    if (T.dir > 0 && T.s < 1.5 && !T.from.xa) { a.x = T.from.x; a.z = T.from.z; } // vừa bước từ cửa ra
    const x = a.x, z = a.z, d = Math.hypot(x - px, z - pz), door = T.dir > 0 && T.s < 2.5 && T.from.yaw !== undefined; if (d < (this.warming ? 6 : door ? 5 : 14) || d > 98) return;
    if (cam && !this.warming && !door && d < 80 && this.lo(x, z, cam)) return;
    const pt = { x, z }; if (this.nav.isWater(x, z) || (!door && this.nav.collide(pt, 0.2) && Math.hypot(pt.x - x, pt.z - z) > 0.6)) return;
    if (a.vendor) a.kid = false; L.active.set(a.pid, a); this.people.push(a);
    if (!a.vendor && T.act !== 'theduc' && T.act !== 'quet') this.company(a, b, T, r);
  }
  // Ai đi cùng ai: vợ chồng, bạn bè hai ba người, học trò tan trường một tốp, người lớn dắt trẻ con. Người có chuyến đi dẫn đầu, những người kia theo.
  company(a, b, T, r) {
    const room = () => this.people.length < this.max * (1 + 0.6 * this.busy) + this.du(), L = [], u = h1(r * 17 + T.day), h = h1(r * 23), dao = T.act === 'dao' || T.act === 'choi' || T.act === 'thamquan' || T.act === 'an' || T.act === 'tra';
    if (a.kid && b.age < 10) L.push({ job: h < 0.5 ? 'noitro' : 'vanphong', age: b.age + 24 + Math.round(h * 12) }); // bé quá thì có người lớn đưa đi
    else if (b.job === 'hocsinh') { if (u < 0.62) for (let i = 0; i < (u < 0.16 ? 3 : u < 0.36 ? 2 : 1); i++) L.push({ job: 'hocsinh', age: clamp(b.age + (((h * 7 + i * 1.7) % 3) | 0) - 1, 7, 17), fem: h1(r * 5 + i) < 0.75 ? b.fem : !b.fem }); }
    else if ((T.act === 'don' && T.dir < 0) || (b.con && b.age < 46 && dao && u < 0.4)) { L.push({ job: 'hocsinh', age: 6 + ((h * 5) | 0) }); if (b.vo && dao && h < 0.5) L.push({ job: b.job === 'noitro' ? 'tho' : b.job, age: b.age + 2, fem: !b.fem }); }
    else if (u < (dao ? 0.5 : 0.24)) { const cap2 = b.vo && T.act !== 'an' && h < 0.6, n = b.job === 'sinhvien' || b.job === 'khach' ? (u < 0.12 ? 3 : u < 0.24 ? 2 : 1) : 1; for (let i = 0; i < n; i++) L.push({ job: b.job, khach: b.foreign ? 1 : 0, age: Math.round(b.age + (h - 0.5) * 6 + i), fem: cap2 && !i ? !b.fem : h1(r * 31 + i) < 0.65 ? b.fem : !b.fem }); }
    if (L.length && this.people.some((q) => q.pid.startsWith(`${b.id}:m`))) L.length = 0; // bạn đi cùng lượt trước còn đang ở ngoài phố thì lần này đi một mình, không đẻ thêm người thứ hai cùng tên
    a.nhom = []; for (let i = 0; i < L.length && room(); i++) {
      const c = this.embody(bio(`${b.id}:m${i || ''}`, L[i]), 0, T.act), side = i ? -a.nhom[0].sideOf : h1(a.phase * 7) < 0.5 ? -1 : 1, tay = i === 0 && a.kid !== c.kid && Math.min(a.b.age, c.b.age) < 11;
      Object.assign(c, { act: T.act, path: a.path, s: a.s, dir: a.dir, lat: a.lat, x: a.x - Math.sin(a.yaw) * 0.6 * i, z: a.z - Math.cos(a.yaw) * 0.6 * i, yaw: a.yaw, v: a.v, idle: false, clip: 'stand', dist: 0, pause: 0, mate: a, sideOf: side, back: i ? 0.55 + 0.35 * (i - 1) : 0.1, off: a.off, mid: a.mid, hand: a.hand }); this.people.push(c); a.nhom.push(c);
      if (tay) { const s = side > 0 ? 't' : 'p', o = side > 0 ? 'p' : 't'; a.dat = (a.kid ? 'con_' : 'dat_') + s; c.dat = (c.kid ? 'con_' : 'dat_') + o; for (const q of [a, c]) { q.hold = null; q.left = null; } }
    }
    a.friend = a.nhom[0] || null; if (a.friend) { if (a.kid || a.friend.kid) T.v = a.v = Math.min(a.v, 0.85); for (const c of a.nhom) c.v = a.v; }
  }
  // đi bên nào của con đường này: trên phố thì vỉa hè bên tay mình đang đi, lối dạo và phố cấm xe thì rải khắp lòng đường
  laneOf(a, path, dir) { const w = path.r.w; if (path.r.sap) return Math.sign(a.hand * dir) * (1.95 + Math.abs(a.mid) * 1.1 * Math.max(0, w / 2 - 2.35)); /* chợ đêm bày giữa đường: đi ở hai lối bên sạp */ return path.foot || path.r.closed ? clamp(a.hand * dir * 0.25 + a.mid, -1, 1) * Math.max(0.2, w / 2 - 0.5) : a.hand * dir * (w / 2 + a.off); }
  // khuất khỏi tầm: trả thân thể, phần mô phỏng giữ chuyến đi trên giấy
  drop(i) { const P = this.people, a = P[i]; P[i] = P[P.length - 1]; P.pop(); if (a.trip && this.life) this.life.release(a); if (a.nhom) { for (const c of a.nhom.slice()) this.part(c, a); a.nhom = null; } if (a.mate) this.part(a, a.mate); }
  // hết chặng mà còn trước mắt người chơi: cứ theo vỉa hè, lối dạo mà đi thẳng tiếp, tới khi khuất hẳn
  onward(a, T) {
    if (!a.path || (T.noi = (T.noi || 0) + 1) > 4) return false;
    const W = this.life.walk, u = [], w = []; let e = a.path, dir = a.dir, s0 = a.s, len = 0; const legs = [];
    while (len < 170 && legs.length < 24) {
      const s1 = dir > 0 ? e.len : 0; legs.push({ path: e, dir, s0, s1 }); len += Math.abs(s1 - s0); W.at(e, s1, u);
      const k = dir > 0 ? e.n1 : e.n0; let best = null, top = -0.6, bd = 1;
      for (const q of W.nodes.get(k) || []) { if (q === e || legs.some((l) => l.path === q)) continue; const d = q.n0 === k ? 1 : -1; W.at(q, d > 0 ? 0 : q.len, w); const f = (w[2] * u[2] + w[3] * u[3]) * d * dir + (q.foot === e.foot ? 0.3 : 0); if (f > top) { top = f; best = q; bd = d; } }
      if (!best) { if (legs.length > 1 || len > 12) break; legs.length = 0; len = 0; dir = -dir; if (T.quay) return false; T.quay = true; continue; } // ngõ cụt: quay lại
      e = best; dir = bd; s0 = dir > 0 ? 0 : e.len;
    }
    if (len < 12) return false; W.at(e, legs[legs.length - 1].s1, u); T.legs = legs; T.len = len; T.s = 0; T.dir = 1; T.from = { x: a.x, z: a.z, xa: true }; T.to = { x: u[0], z: u[1], xa: true }; return true;
  }
  // c thôi đi cùng q: nhận lấy chặng đường đang đi mà tự đi tiếp, q vào cửa nào thì c vào cửa ấy, không ai đứng trơ giữa phố hay tan biến
  part(c, q) { c.mate = null; c.dat = null; if (q.trip && !c.trip) c.trip = (q.trip.to && q.trip.to.sit && this.life && this.life.leaveSeat({ b: c.b, x: c.x, z: c.z, yaw: c.yaw, pid: `${q.trip.id}:${c.pid}` })) || { ...q.trip, id: `${q.trip.id}:${c.pid}`, b: c.b, one: 1, wait: 0 }; /* bạn đưa tới tận ghế rồi về: cái ghế ấy chỉ có một chỗ */ if (q.nhom) q.nhom = q.nhom.filter((x) => x !== c); if (q.friend === c) { q.friend = (q.nhom && q.nhom[0]) || null; q.dat = null; } }

  // trời đổi rét, đổi nóng hẳn: cả phố thay áo (gọi lúc màn hình tối hoặc đang mở bảng)
  dress(cold) { const d = Math.abs(cold - (this.worn ?? cold)); this.cold = cold; if (this.worn === undefined) this.worn = cold; if (d < 0.2) return; this.worn = cold; while (this.people.length) this.drop(this.people.length - 1); this.folk = []; this.folkT = 0; this.quick = this.fresh = true; }
  prewarm(player, camera) { this.warming = true; for (let i = 0; i < 60; i++) this.update(0.1, player, camera); this.warming = false; }
  setGuest(x, z, yaw, tint) { this.guest = x === null || x === undefined ? null : { x, z, yaw, idle: true, clip: 'vay', scale: 1, tint: tint || [0.95, 0.75, 0.1], hat: false, path: null, fem: 0, grey: 0, belly: 0, pants: 0, hair: false, umbAt: 9, phase: 0 }; }

  // người đứng cố định theo mô tả {id, x, z, yaw, clip, role, look}: nét riêng ghi đè lên vóc dáng sinh theo toạ độ
  // Nhân vật truyện (không có c.of) giữ nguyên dáng và áo của tác giả; người của phố theo giờ (world/hours.js) thì ăn mặc như dân phố.
  maCho(c) { return c.b ? c.b.id : `s:${Math.round(c.x * 10)}:${Math.round(c.z * 10)}`; } // người của chỗ này là ai
  actor(c) {
    const pid = this.maCho(c), k = c.look || {}, plain = !c.of && !c.stall, b = c.b || bio(pid, k.kid ? { job: 'hocsinh', age: 7 + (Math.abs(Math.round(c.x * 10)) % 5) } : c.role === 1 ? { job: 'buonban', fem: true } : c.role === 2 ? { job: 'huutri' } : c.role === 3 ? { job: 'buonban' } : k.fem === 0 ? { fem: false } : null), a = this.embody(b, c.role || 0, k.kid ? 'choi' : 'dao', plain);
    if (!k.kid) { a.kid = false; if (a.scale < 0.8) a.scale = 0.9; a.head = Math.min(a.head || 1, 1.04); } return Object.assign(a, { id: c.id, role: c.role === 1 && c.stall ? 0 : c.role || 0, x: c.x, z: c.z, yaw: c.yaw, yaw0: c.yaw, clip: c.clip, idle: true, seat: true, path: null, tag: c.tag || null, plain }, k);
  }

  // Chọn người ở quanh đây: gần trước, đúng giờ, trời mưa thì ai không có mái che đã về. Chỉ thêm bớt khi người chơi không nhìn thẳng vào chỗ đó.
  gather(px, pz, cam) {
    if (!this.chunks) return; const h = this.hours < 4 ? this.hours + 24 : this.hours, cand = [];
    const keep0 = new Set(this.folk.map((f) => f.id)), Z = this.clear; this.due.length = 0; for (const c of this.chunks.loaded.values()) { const F = c.folk; if (!F || Math.abs(c.x - px) > 130 || Math.abs(c.z - pz) > 130) continue;
      for (let i = 0; i < F.length; i += 8) { const x = F[i], z = F[i + 2], d = (x - px) ** 2 + (z - pz) ** 2; if (d > 4900 || h < F[i + 6] - 1.2 || h > F[i + 7] + 1.2 || (Z && Math.hypot(x - Z[0], z - Z[1]) < Z[2])) continue; if (this.rain > 0.2 && this.fields && this.fields.shelter(x, z) < 0.9) continue; const S = this.life && this.life.sitter(x, z, F[i + 5], F[i + 6], F[i + 7]); if (!S || h < S.h0 || h > S.h1 || this.away.has(S.b.id)) { if (S && h < S.h0 && h > S.h0 - 0.25) this.due.push([F, i, S]); continue; } cand.push([F[i + 5] === 1 || F[i + 5] === 3 ? d * 0.22 : d, F, i, S]); /* hết chỗ thì bớt khách chứ không bớt người đứng quán */ } }
    for (const c of this.cast) { const d = (c.x - px) ** 2 + (c.z - pz) ** 2; if (d > 4900 || (this.rain > 0.2 && c.stall !== 'stall' && c.stall !== 'crates') || (c.of && (c.of.hid || c.of.ve))) continue; if (c.of && c.of.free && !keep0.has(c.id)) { const pt = { x: c.x, z: c.z }; if (this.nav.collide(pt, 0.25)) continue; } cand.push([d * (c.look && c.look.quan ? 0.22 : 0.7), c, -1]); }
    cand.sort((a, b) => a[0] - b[0]); const keep = new Map(this.folk.map((f) => [f.id, f])), out = [], n = Math.min(cand.length, Math.round(this.maxFolk * (this.max / this.max0)));
    const seen = (x, z) => { const dx = x - cam.x, dz = z - cam.z, d = Math.hypot(dx, dz); return !this.warming && !this.quick && d < 42 && (dx * cam.fx + dz * cam.fz) / (d || 1) > 0.5; };
    const roi = (pid) => out.some((f) => f.pid === pid), co = (pid) => { for (const f of keep.values()) if (f.pid === pid) return f; return null; }, doi = (pid) => { const f = co(pid); if (f) keep.delete(f.id); return f; }; // mưa thì chủ quán lùi vào cửa, tạnh lại ra: cùng một người đổi chỗ
    for (let k = 0; k < n; k++) { const [, F, i, S] = cand[k]; if (i < 0) { const old = keep.get(F.id); if (old) { out.push(old); keep.delete(F.id); } else if ((!seen(F.x, F.z) || (F.b && co(F.b.id)) || (F.look && F.look.quan && Math.hypot(F.x - px, F.z - pz) > 5)) && !roi(this.maCho(F)) && !this.people.some((q) => q.pid === this.maCho(F))) { const a = this.actor(F), cu = F.b && doi(F.b.id); if (cu) this.buocRa(a, cu.x, cu.z); else if (F.look && F.look.quan && seen(F.x, F.z)) this.buocRa(a, F.x - Math.sin(F.yaw) * 1.2, F.z - Math.cos(F.yaw) * 1.2); /* chủ quán bước từ trong nhà ra */ out.push(a); } continue; } if (roi(S.b.id)) continue; let ra = null, cu = null; const id = `${F[i].toFixed(1)},${F[i + 2].toFixed(1)}`, old = keep.get(id); if (old) { out.push(old); keep.delete(id); continue; } const chu = F[i + 5] === 1 || F[i + 5] === 3, tr = out.findIndex((q) => (q.x - F[i]) ** 2 + (q.z - F[i + 2]) ** 2 < 0.06); if (tr >= 0 && chu && out[tr].role !== 1 && out[tr].role !== 3) out.splice(tr, 1); /* trùng chỗ thì chủ hàng được ở lại */ else if (tr >= 0 || this.people.some((q) => q.spot && (q.spot.x - F[i]) ** 2 + (q.spot.z - F[i + 2]) ** 2 < 0.06)) continue; /* hai quán kề nhau bày hai ghế trùng một chỗ, hay có người vừa ngồi vào: một chỗ chỉ một người */ const w = this.people.findIndex((q) => q.pid === S.b.id); if (w >= 0) { if (!this.people[w].sat) continue; } else if (chu && (cu = doi(S.b.id))) ra = null; else if (seen(F[i], F[i + 2])) { const c = chu && this.cua && this.cua(F[i], F[i + 2]); if (c && (c.x - px) ** 2 + (c.z - pz) ** 2 > 16) ra = c; else { if (chu) this.due.push([F, i, S]); /* đang nhìn thì chủ quán không hiện ra được: có nhà sau lưng thì bước từ cửa ra, không thì đi bộ tới */ continue; } } let a; if (w >= 0) { a = this.people[w]; a.trip.over = true; this.drop(w); a.trip = a.mate = a.spot = a.dat = null; a.sat = false; } else a = this.embody(S.b, F[i + 5], F[i + 5] === 1 || F[i + 5] === 3 ? 'trong' : 'ngoi'); a.kid = false; a.role = F[i + 5]; if (a.scale < 0.8) a.scale = 0.9; a.head = Math.min(a.head || 1, 1.04); out.push(Object.assign(a, { id, x: F[i], z: F[i + 2], yaw: F[i + 3], yaw0: F[i + 3], clip: POSES[F[i + 4]] || 'stand', idle: true, seat: true, path: null, h1: S.h1 })); if (cu) this.buocRa(a, cu.x, cu.z); else if (ra) this.buocRa(a, ra.x - Math.sin(ra.yaw) * 0.9, ra.z - Math.cos(ra.yaw) * 0.9); }
    for (const f of keep.values()) if (roi(f.pid)) continue; else if (f.h1 && h > f.h1 && this.life && this.people.length < this.max * 1.5 && this.getUp(f)) continue; else if (out.length < this.maxFolk && (f.x - px) ** 2 + (f.z - pz) ** 2 < 6400 && seen(f.x, f.z)) out.push(f); // đang nhìn thì chưa biến mất
    // ai ngồi, đứng cạnh nhau thì là bạn chuyện của nhau
    for (const a of out) { let bd = 3.2, bq = null; for (const q of out) if (q !== a) { const d = (q.x - a.x) ** 2 + (q.z - a.z) ** 2; if (d < bd) { bd = d; bq = q; } } a.ban = bq; }
    this.folk = out; this.quick = false;
  }

  // chủ quán đi từ trong nhà (x, z) ra chỗ của mình, tới nơi mới ngồi hay bắt tay vào việc
  buocRa(a, x, z) { const dx = a.x - x, dz = a.z - z, d = Math.hypot(dx, dz) || 1; a.ra = d / 0.75; a.rx = dx / d; a.rz = dz / d; a.yaw = Math.atan2(dx, dz); a.ngoi = a.clip; a.clip = 'stand'; a.x = x; a.z = z; }
  // một chiếc ghế còn trống của quán, gần cửa vào nhất
  quanMoi(v) { return this.life && this.life.quanMoi ? this.life.quanMoi(v) : v; }
  freeSeat(v, a) { let best = null, bd = 1e9, n = 0; for (const s of v.seats) { if (s.off || s.role || (s.pose !== 1 && s.pose !== 2 && s.pose !== 13)) continue; if (this.folk.some((f) => (f.x - s.x) ** 2 + (f.z - s.z) ** 2 < 0.2) || this.people.some((q) => q !== a && q.spot && q.spot.x === s.x && q.spot.z === s.z)) continue; n++; const d = (s.x - a.x) ** 2 + (s.z - a.z) ** 2; if (d < bd) { bd = d; best = s; } } return n > 1 ? best : null; } // luôn chừa một ghế cho mình
  // hết giờ ngồi: đứng dậy đi về chứ không tan biến
  getUp(f) { const T = this.life.leaveSeat(f); if (!T || this.life.active.has(f.pid)) return false; const o = this._w || (this._w = []); this.life.pointAt(T, 0, o); const leg = T.legs[0], a = Object.assign(f, { trip: T, act: T.act, v: T.v, hand: T.side0 * leg.dir, off: 0.9, mid: 0.3, path: leg.path, s: o[5], dir: leg.dir, idle: false, seat: false, clip: 'stand', dist: 0, pause: 0.3, vendor: false, id: undefined, ban: null, alt: null }); a.lat = this.laneOf(a, leg.path, a.dir); this.life.active.set(a.pid, a); this.people.push(a); return true; }

  update(dt, player, camera) {
    if (this.life && (this.dbT = (this.dbT || 0) - dt) < 0) { this.dbT = 1; this.life.dongBo(); }
    const px = player.pos.x, pz = player.pos.z, P = this.people, o = this._o || (this._o = [0, 0, 0, 0]); this.time = (this.time || 0) + dt;
    this.nearT -= dt;
    if (this.nearT <= 0) {
      this.nearT = 1.5; this.near.length = 0; let shut = 0; { const m = this.life && this.life.walk.snap(px, pz, 4); this.hem = m && m.path.ngo ? 0.55 : 1; } // trong ngõ thì thưa hơn ngoài phố
      for (const path of this.paths) { const b = path.r.bb; if (b[0] < px + 95 && b[2] > px - 95 && b[1] < pz + 95 && b[3] > pz - 95) { const zn = zoneAt(path.p[0], path.p[1]); if (path.r.closed) shut += path.len; const n = Math.max(1, Math.round((path.len / 40) * (path.r.closed ? 7 : path.ngo ? 1 : path.foot ? 2.5 : zn === ZONE.old ? 2 : path.r.kind >= K.residential ? 0.6 : 1))); for (let i = 0; i < n; i++) this.near.push(path); } } this.busy = Math.min(1, shut / 150);
    }
    const far = this._lx !== undefined && Math.hypot(px - this._lx, pz - this._lz) > 60; this._lx = px; this._lz = pz; if (far) { this.folkT = 0; this.quick = true; }
    for (let i = P.length - 1; i >= 0; i--) { const a = P[i]; if (a.gone || (a.x - px) ** 2 + (a.z - pz) ** 2 > 11025) this.drop(i); }
    const nghi = (this.nghi = (this.nghi || 0) - dt) <= 0; if (nghi) this.nghi = 0.4;
    const fwd = camera.getWorldDirection(this._d || (this._d = new THREE.Vector3())), cam = { x: camera.position.x, z: camera.position.z, fx: fwd.x, fz: fwd.z };
    const h = this.hours, want = Math.round((this.max * (this.hem || 1) * (1 + 0.6 * this.busy) + this.du()) * (h > 0.5 && h < 4.3 ? 0.14 : h > 23.5 || h < 4.6 ? 0.25 : h < 5.5 ? 0.6 : 1) * (1 - 0.45 * this.rain)); if (this.fresh && this.near.length) { this.fresh = false; const w = this.warming; this.warming = true; for (let k = 0; k < want * 6 && P.length < want; k++) this.spawn(px, pz, cam); this.warming = w; } if (this.warming) this.hut = 0; if ((this.hut = (this.hut || 0) - dt) <= 0) for (let k = 0; k < 3 && P.length < want; k++) { const n = P.length; this.spawn(px, pz, cam); if (P.length > n) this.truot = 0; else if (!this.warming) { this.truot = (this.truot || 0) + 1; this.hut = 0.4; break; } } // tìm một chuyến đi tốn công: hụt thì nghỉ một nhịp, đừng thử lại mỗi khung
    // ai đã khuất hẳn và nửa phút tới cũng không đi qua đây thì về sổ tay đi tiếp trên giấy, nhường suất cho người sắp tới
    if (nghi && P.length >= want - 1 && P.length) { const i = (this.soat = ((this.soat || 0) + 1) % P.length), a = P[i], T = a.trip; if (T && !a.mate && !a.re && !a.di && !a.sat && !a.spot && !(T.wait > 0) && Math.hypot(a.x - px, a.z - pz) > 28 && !this.lo(a.x, a.z, cam) && !this.bo(T, T.s, T.dir, px, pz)) this.drop(i); }
    this.folkT -= dt; if (this.folkT <= 0) { this.folkT = 0.8; this.gather(px, pz, cam); }

    const X = this.xy; for (let i = 0; i < P.length && i * 2 < X.length; i++) { X[i * 2] = P[i].x; X[i * 2 + 1] = P[i].z; } // chỗ đứng của mọi người lúc đầu khung, để xem ai đang chắn lối
    const B = this.bodies, E = this.gear, R = B.bake.ranges, stride = B.bake.stride, F = this._f, L = this.distant || B; let ng = 0; B.begin(); E.begin(); if (L !== B) L.begin();
    for (const a of this.folk) if (a.ra > 0) { const d = Math.min(dt, a.ra) * 0.75; a.x += a.rx * d; a.z += a.rz * d; a.ra -= dt; if (a.ra <= 0) a.clip = a.ngoi; }
    const all = this.all; all.length = 0; if (this.guest) all.push(this.guest); for (const a of this.vip) { const q = this.vips.get(a.id); if (q !== a) { if (q) for (const k of STATE) a[k] = q[k]; this.vips.set(a.id, a); } all.push(a); } for (const a of this.extra) all.push(a); for (const a of P) all.push(a); for (const a of this.folk) all.push(a);
    for (const a of all) {
      if (B.n >= this.cap) break;
      let hop = 0; const yaw0 = a.yaw, X0 = a.x, Z0 = a.z, umb = a.umbAt < this.coat && !a.seat && !a.vendor, wetNo = this.rain > 0.2 && !umb && !a.seat && a.mua !== 0;
      if (a.re && (a.re.t -= dt) <= 0) a.re = null;
      if (a.lt > 0) a.lt -= dt;
      if (a.dk) { a.mov = a.dk.v > 0.06; a.sp = a.dk.v; hop = a.dk.hop; } // có hệ khác dắt từng bước (người trong chợ: sim/cho.js), ở đây chỉ diễn dáng
      else if (!a.idle) {
        if (a.sat && !a.den) { if ((a.satT = (a.satT || 0) + dt) > 40) { a.satT = 0; const R = this.life && this.life.leaveSeat(a); if (R) { a.trip = R; a.sat = false; a.spot = null; } } } else if (a.satT) a.satT = 0; // ngồi xuống mà quá giờ, hay chỗ đã có người, nên không được nhận vào hàng ghế: đứng dậy về
        const pd = Math.hypot(px - a.x, pz - a.z), T = a.trip, re = a.re, toi = re && re.to ? re.to : a.di || null; // toi: đang phải bước tới một chỗ ngoài lộ trình
        let v = a.v, face = null; if (a.pause > 0) { a.pause -= dt; v = 0; } if (a.hold === 'quet' && a.act === 'quet') v *= 0.55; if (a.c === 'ngoixuong') v = 0; if (re) { if (re.v !== undefined) v *= re.v; if (re.side && a.path) a.push = clamp((a.push || 0) + re.side * dt, -0.6, 1.6); if (re.look) face = re.look; }
        // mưa mà không có ô: chạy, gặp mái hiên thì nép vào đợi
        if (wetNo && !a.vendor) { v *= a.old || a.dat || a.hold === 'gay' || a.hold === 'be' ? 1.3 : 1.85; if (this.fields && a.pause <= 0 && Math.random() < dt * 0.9 && this.fields.shelter(a.x, a.z) > 0.9) { a.pause = 6 + Math.random() * 16; a.wait = true; } if (!a.path.foot) a.push = Math.min(1.6, (a.push || 0) + dt * 0.3); }
        // nhường đường: người chơi đứng chắn phía trước thì bước chậm và né sang bên
        if (pd < 1.3) { const fx = Math.sin(a.yaw), fz = Math.cos(a.yaw), ahead = (px - a.x) * fx + (pz - a.z) * fz; if (ahead > 0) { v *= 0.3; a.push = clamp((a.push || 0) + dt * 0.8, -0.6, 1.6); } }
        if (this.train && v > 0 && pd < 60 && this.train.blocks(a.x, a.z, a.y || 0, Math.sin(a.yaw), Math.cos(a.yaw))) v = 0;
        // người đi ngược chiều hoặc chậm phía trước: lách
        if (pd < 45 && v > 0 && !a.mate) for (let i = 0, ax = a.x, az = a.z; i < P.length; i++) { const dx = X[i * 2] - ax, dz = X[i * 2 + 1] - az; if (dx * dx + dz * dz > 1.7) continue; const q = P[i]; if (q === a || q.mate === a) continue; const f = dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw); if (f > 0.1) { a.push = clamp((a.push || 0) + (dx * Math.cos(a.yaw) - dz * Math.sin(a.yaw) > 0 ? -1 : 1) * a.hand * dt * 0.9, -0.5, 1.4); if (f < 0.7) v *= 0.6; } }
        if (!re && !wetNo && a.push) a.push *= Math.exp(-dt * 0.35);
        const leg0 = a.path; let tx, tz, gx, gz, arrived = false;
        if (a.mate) { // đi cùng: cứ kè kè bên người kia
          const q = a.mate, side = a.sideOf || (a.sideOf = h1(a.phase * 7) < 0.5 ? -1 : 1); tx = Math.sin(q.yaw); tz = Math.cos(q.yaw); const wide = a.dat ? HANDS : BESIDE, back = a.back ?? 0.1; gx = q.x + tz * wide * side - tx * back; gz = q.z - tx * wide * side - tz * back; const g = Math.hypot(gx - a.x, gz - a.z), qs = q.sp || 0; v = g < 0.08 && qs < 0.1 ? 0 : Math.min(a.v * 1.7 + 0.3, qs + ((gx - a.x) * tx + (gz - a.z) * tz) * 1.6 + (qs < 0.1 ? g : 0)); if (v < 0) v = 0; a.path = q.path; a.lat = q.lat; if (g > 7) this.part(a, q);
          // bạn vào quán ngồi thì mình ngồi theo; hết ghế thì chào nhau rồi đi tiếp, trẻ con thì đứng bên người lớn
          else if (q.spot && q.den && q.trip && q.trip.to.venue) {
            if (a.spot === undefined || a.spot === null) { a.spot = this.freeSeat((q.trip.to.venue = this.quanMoi(q.trip.to.venue)), a) || 0; a.den = false; if (!a.spot && !a.dat && !a.kid) { a.s = q.s; a.dir = q.dir; this.part(a, q); a.spot = null; if (!this.onward(a, a.trip)) { a.trip = null; a.mate = q; q.nhom.push(a); a.spot = 0; } } }
            if (a.spot) { gx = a.spot.x; gz = a.spot.z; const l = Math.hypot(gx - a.x, gz - a.z); v = l < 0.05 ? 0 : Math.min(a.v, l * 2 + 0.2); a.den = l < (a.den ? 0.4 : 0.12); }
          } else if (a.spot !== undefined) { a.spot = null; a.den = false; }
        } else if (T) {
          const gap = Math.hypot((a.gx ?? a.x) - a.x, (a.gz ?? a.z) - a.z);
          if (T.wait > 0) { T.wait -= dt; v = 0; } else if (!toi) T.s += v * dt * T.dir * clamp(1.6 - gap * 0.8, 0, 1);
          if (T.s >= T.len || T.s <= 0 && T.dir < 0) { T.s = clamp(T.s, 0, T.len); arrived = true; }
          this.life.pointAt(T, T.s, o); const leg = T.legs[o[4]], dir = leg.dir * T.dir; a.path = leg.path; a.s = o[5]; a.dir = dir;
          const want = this.laneOf(a, leg.path, dir) + (a.push || 0) * a.hand * dir; tx = o[2] * dir; tz = o[3] * dir;
          if (leg.path !== leg0) a.lat = want; else a.lat += clamp(want - a.lat, -dt * 1.3, dt * 1.3); gx = o[0] - o[3] * a.lat; gz = o[1] + o[2] * a.lat;
          const end = T.dir > 0 ? T.to : T.from, rem = T.dir > 0 ? T.len - T.s : T.s; if (rem < 7 && !end.xa) { if (T.dir > 0 && T.to.venue && !a.spot && a.spot !== 0) a.spot = this.freeSeat((T.to.venue = this.quanMoi(T.to.venue)), a) || 0; if (a.spot === 0 && T.dir > 0 && T.to.venue && rem < 3) { a.spot = null; T.wait = 0; a.pause = 1.5 + Math.random() * 2; if (this.onward(a, T)) T.one = 1; else { T.dir = -1; T.wait = 4; } } const e = T.dir > 0 && a.spot ? a.spot : end, k = 1 - rem / 7; gx += (e.x - gx) * k; gz += (e.z - gz) * k; }
          if (a.spot && T.dir < 0 && T.wait <= 0) a.spot = null; // đứng dậy về thì trả ghế
          if (T.wait > 0 && T.s >= T.len - 0.5 && (a.spot || !T.to.xa)) { const e = a.spot || T.to; gx = e.x; gz = e.z; } // tới nơi thì ngồi hẳn vào ghế, không có ghế thì đứng ngay trước quán, không quay ra đợi giữa lòng đường
          a.gx = gx; a.gz = gz; if (arrived && T.wait <= 0 && Math.hypot(gx - a.x, gz - a.z) < 0.5) { if (T.to.sit) { a.sat = true; T.wait = 1e9; } else if (T.to.xa && pd < 80 && this.onward(a, T)) {} else if (this.life.arrive(a)) a.hand = -a.hand; else a.gone = true; }
          if (v > 0 && arrived && T.wait <= 0) v = Math.max(v, 0.8);
        } else { tx = Math.sin(a.yaw); tz = Math.cos(a.yaw); gx = a.x; gz = a.z; v = 0; if (pd > 30) a.gone = true; }
        if (toi) { gx = toi.x; gz = toi.z; a.den = false; const g = Math.hypot(gx - a.x, gz - a.z); v = g < 0.12 ? 0 : Math.min(a.v * (re && re.to && re.v || 1), g * 2.5 + 0.2); if (v) { tx = (gx - a.x) / g; tz = (gz - a.z) / g; } else { gx = a.x; gz = a.z; tx = Math.sin(a.yaw); tz = Math.cos(a.yaw); } }
        // dừng chân đúng giữa máy quay và Minh quá hai giây thì xích sang bên nửa bước, đứng tiếp ở đó; Minh đi chỗ khác hay mình đi tiếp thì thôi
        if (pd < 5 && !toi && !a.sat && !a.spot && !a.vendor) {
          const vx = px - cam.x, vz = pz - cam.z, L = Math.hypot(vx, vz); if (L > 1) { const ux = vx / L, uz = vz / L, t = (a.x - cam.x) * ux + (a.z - cam.z) * uz, ben = (a.x - cam.x) * uz - (a.z - cam.z) * ux, che = t > 0.1 && t < L - 0.5 && Math.abs(ben) < 0.38;
            a.che = che && (a.sp || 0) < 0.3 ? (a.che || 0) + dt : Math.max(0, (a.che || 0) - dt * 0.5); if (a.nep && (a.che > 7 || Math.hypot(px - a.nep[2], pz - a.nep[3]) > 2)) { a.hand = -a.hand; a.nep = null; a.che = Math.min(a.che, 1.5); } // bên này vướng tường thì thử bên kia
            if (!a.nep && a.che > 2) { const m = (Math.abs(ben) < 0.12 ? a.hand : Math.sign(ben)) * 0.85; a.nep = [uz * m, -ux * m, px, pz]; } }
          if (a.nep && (a.mate ? (a.mate.sp || 0) > 0.4 : v > 0.3)) a.nep = null; if (a.nep) { gx += a.nep[0]; gz += a.nep[1]; }
        } else if (a.nep) a.nep = null;
        // bước tới chỗ cần tới, không nhanh hơn sức chân
        // có đà: rảo dần lên, chậm dần lại rồi mới đứng
        { const dx = gx - a.x, dz = gz - a.z, d = Math.hypot(dx, dz), still = a.c === 'ngoixuong' || (!toi && a.pause > 0 && !a.nep) || (re && re.v === 0), top = still ? 0 : Math.min(d / Math.max(dt, 1e-4), a.mate ? Math.max(v, d > 0.45 ? 0.9 : 0) : Math.max(v * 1.5, d > 0.25 ? 1.1 : 0)); a.sp = (a.sp || 0) + clamp(top - (a.sp || 0), -(a.mate ? 9 : 5) * dt, (a.mate ? 6 : 3) * dt); if (still && a.sp < 0.05) a.sp = 0;
          hop = Math.min(d, a.sp * dt); if (d > 1e-4 && hop > 0) { a.x += (dx / d) * hop; a.z += (dz / d) * hop; } if (hop < a.sp * dt * 0.5) a.sp *= Math.exp(-dt * 6); v = hop / Math.max(dt, 1e-4); if (d > 0.4) { tx = tx * 0.5 + (dx / d); tz = tz * 0.5 + (dz / d); } a.dist += hop; a.bx = a.x; a.bz = a.z; a.hop = hop; if (a.den && a.spot) { const k = Math.min(1, dt * 5); a.x += (a.spot.x - a.x) * k; a.z += (a.spot.z - a.z) * k; v = hop = a.sp = a.hop = 0; } } // đã ngồi thì yên trên ghế
        { const dx = a.x - px, dz = a.z - pz, d = Math.hypot(dx, dz), r = player.mode === 'bike' ? 0.85 : 0.6; if (d < r && Math.abs((a.y || 0) - player.y) < 2) { const nx = d > 0.02 ? dx / d : tz, nz = d > 0.02 ? dz / d : -tx; a.x = px + nx * r; a.z = pz + nz * r; } } // không ai đi xuyên qua mình
        const ghe = a.spot && (a.spot.x - a.x) ** 2 + (a.spot.z - a.z) ** 2 < 1.4; if (pd < 40 && !a.sat && !ghe && !(a.ghost > 0 && (a.ghost -= dt))) { const pt = this._pt || (this._pt = { x: 0, z: 0 }); pt.x = a.x; pt.z = a.z; if (this.nav.collide(pt, 0.28)) { const ex = pt.x - a.x, ez = pt.z - a.z, el = Math.hypot(ex, ez), ek = Math.min(1, Math.max(0.02, 1.3 * dt) / el); a.x += ex * ek; a.z += ez * ek; /* tường đẩy ra không nhanh hơn 1,3 m/s: vừa đủ chặn người đang đi, không làm ai bật ra */ if (a.ox !== undefined) hop = Math.min(hop, Math.hypot(a.x - a.ox, a.z - a.oz)); if (a.hop > 0 && Math.hypot(a.x - (a.ox ?? 1e9), a.z - (a.oz ?? 1e9)) < a.hop * 0.4) { a.jam = (a.jam || 0) + dt; a.push = Math.max(-0.75, (a.push || 0) - dt * 0.7); if (a.jam > 3) { a.jam = 0; a.ghost = 1.5; } } } else a.jam = 0; a.ox = a.x; a.oz = a.z; } // vướng góc nhà, cột: dạt ra mép đường, quá ba giây thì lách qua
        // muốn đi mà sáu giây không nhích nổi nửa mét (lọt giữa đám bàn ghế xô lệch, đêm không ai dọn) thì len ra, đừng giậm chân tới sáng
        if (a.thoat > 0) a.thoat -= dt; else if (!re && !toi && !a.sat && !(a.pause > 0) && !a.vendor && (a.mate ? Math.hypot(a.mate.x - a.x, a.mate.z - a.z) > 2.2 : T && T.wait <= 0 && a.v > 0 && !(this.train && this.train.active))) { if (!a.moc6 || (a.x - a.moc6[0]) ** 2 + (a.z - a.moc6[1]) ** 2 > 0.25) { a.moc6 = [a.x, a.z]; a.dung6 = 0; } else if ((a.dung6 += dt) > 6) { a.moc6 = null; a.thoat = 2.5; } } else a.moc6 = null;
        // đồ đổ nằm giữa lối: thấy từ hai ba mét thì bước chéo sang bên, chạm tới thì lách sát mép chứ không giẫm lên
        if (this.vat && pd < 60 && a.mov && !a.sat && !ghe && !toi && !(a.ghost > 0) && !(a.thoat > 0)) for (const q of this.vat) {
          const dx = a.x - q.x, dz = a.z - q.z, d2 = dx * dx + dz * dz; if (d2 > 7 || q.tay || Math.abs((q.y || 0) - (a.y || 0)) > 1) continue; const tl = Math.hypot(tx, tz) || 1, ux = tx / tl, uz = tz / tl, ben = dz * ux - dx * uz, m = ben >= 0 ? 1 : -1, f = -(dx * ux + dz * uz);
          if (f > -0.1 && Math.abs(ben) < 0.62) a.push = clamp((a.push || 0) + m * a.hand * dt * 1.7, -0.75, 1.6);
          if (d2 < 0.24) { const d = Math.sqrt(d2) || 0.01, k = Math.min(0.49 - d, 1.4 * dt), sx = d > 0.05 ? dx / d : -uz * m, sz = d > 0.05 ? dz / d : ux * m; a.x += sx * k - uz * 0.6 * dt * m; a.z += sz * k + ux * 0.6 * dt * m; hop = Math.min(hop, Math.hypot(a.x - X0, a.z - Z0)); }
        }
        // người đang ngồi, đang đứng bán: vòng qua họ. Chỉ trừ lúc đã sát cái ghế của mình (55 cm); ghế phía trong thì vòng quanh người ngồi ngoài mà vào, mà ra
        if (pd < 100 && a.mov && !a.sat && !(ghe && (a.spot.x - a.x) ** 2 + (a.spot.z - a.z) ** 2 < 0.3) && !(toi && (toi.x - a.x) ** 2 + (toi.z - a.z) ** 2 < 1.4) && !(a.thoat > 0) && !(a.len > 0 && (a.len -= dt))) {
          let cham = false; if (a.ne > 0) { a.ne -= dt; a.push = Math.max(-1.7, (a.push || 0) - dt * 1.5); }
          for (const f of this.folk) {
            const dx = a.x - f.x, dz = a.z - f.z, d2 = dx * dx + dz * dz; if (d2 > 1.3 || (f.pid && f.pid === a.pid)) continue;
            const ben = dz * tx - dx * tz, m = a.ne > 0 ? -a.hand : ben >= 0 ? 1 : -1; // mình đang lệch về bên nào của họ thì lách tiếp về bên ấy; đã kẹt giữa hai người thì chọn hẳn phía lòng đường
            if (-(dx * tx + dz * tz) > 0.05) a.push = clamp((a.push || 0) + m * a.hand * dt * 1.4, -0.6, 1.5);
            if (d2 < 0.2) { const d = Math.sqrt(d2) || 0.01, k = Math.min(0.447 - d, Math.max(1.6, v) * dt), sx = d > 0.05 ? dx / d : -tz * m, sz = d > 0.05 ? dz / d : tx * m, r = 0.7 * dt * m; a.x += sx * k - tz * r; a.z += sz * k + tx * r; cham = true; } // chạm vai: vừa giãn ra vừa trượt ngang qua
          }
          if (cham) for (const f of this.folk) { const d2 = (a.x - f.x) ** 2 + (a.z - f.z) ** 2; if (d2 < 0.12 && d2 < (X0 - f.x) ** 2 + (Z0 - f.z) ** 2) { a.x = X0; a.z = Z0; break; } } // người này đẩy ra thì lại dồn vào lưng người kia: thôi đứng yên, đừng len vào giữa
          if (cham) { hop = Math.min(hop, Math.hypot(a.x - X0, a.z - Z0)); if (hop < 0.3 * dt) { a.ket = (a.ket || 0) + dt; if (a.ket > 0.7 && !(a.ne > 0)) a.ne = 2.5; if (a.ket > 7) { a.ket = 0; a.len = 1.2; } } } else if (a.ket) a.ket = Math.max(0, a.ket - dt); // hai người ngồi chặn hai bên thì vòng ra ngoài mâm; vòng mãi không được mới len qua, đừng giậm chân một chỗ
        }
        { const D = Math.hypot(a.x - X0, a.z - Z0), m = 3.7 * dt; if (D > m && D < 0.6) { a.x = X0 + ((a.x - X0) * m) / D; a.z = Z0 + ((a.z - Z0) * m) / D; } } // vừa chạy vừa bị xô ngang cũng không nhanh quá sức người
        a.mov = v > (a.mov ? 0.08 : 0.2);
        const there = T && T.wait > 0 && T.s >= T.len - 0.5; if (toi) a.den = false; else if (T && !a.mate) a.den = !!(there && a.spot && Math.hypot(a.spot.x - a.x, a.spot.z - a.z) < (a.den ? 0.5 : 0.15)); const sit = !toi && (a.den && a.spot || a.sat); if (face && v < 0.4) { const ty = Math.atan2(face.x - a.x, face.z - a.z), dy = wrapAngle(ty - a.yaw); if (re.turn || Math.abs(dy) > 0.9) a.yaw = dampAngle(a.yaw, re.turn ? ty : ty - Math.sign(dy) * 0.5, Math.min(4.5, (a.turnT = (a.turnT || 0) + dt) * 12), dt); } else { a.turnT = 0; if (sit && v < 0.1) a.yaw = dampAngle(a.yaw, a.sat ? T.to.yaw : a.spot.yaw, 5, dt); else if (there && !toi && v < 0.1 && T.to.yaw !== undefined && !a.mate) a.yaw = dampAngle(a.yaw, T.to.yaw, 4, dt); else if (a.mov) { a.yaw = dampAngle(a.yaw, Math.atan2(tx, tz), 5, dt); a.wait = false; } else if (a.wait && a.path) { this.at(a.path, a.s, o); a.yaw = dampAngle(a.yaw, Math.atan2(o[0] - a.x, o[1] - a.z), 4, dt); } else if (a.mate && !a.dat && v < 0.1) a.yaw = dampAngle(a.yaw, Math.atan2(a.mate.x - a.x, a.mate.z - a.z) - a.sideOf * 0.6, 2.5, dt); } // đứng trú thì quay mặt ra đường nhìn mưa; đứng lại với bạn thì xoay về phía nhau
        a.clip = sit ? (a.sat ? POSES[T.to.pose] : h1(a.phase * 5) < 0.6 ? 'tea' : 'sit') || 'sit' : 'stand'; a.kind = there && !sit && (a.act === 'theduc' || a.act === 'thamquan') ? a.act : a.pause > 0 ? a.tap : null;
        if (Math.random() < dt * (this.hours < 7.2 ? 0.025 : 0.01) && !a.mate && this.rain < 0.1 && a.pause <= 0) { const h = this.hours, tap = h > 4.7 && h < 7.2 && a.path && a.path.foot && !a.kid && !a.hold && !(a.nhom && a.nhom.length) && (a.old || a.phase < 0.45); a.tap = tap ? 'theduc' : null; a.pause = tap ? 25 + Math.random() * 50 : 1.5 + Math.random() * 4; } // sáng sớm trên lối dạo: dừng lại tập một bài
      } else { a.mov = a.ra > 0; if (a.mov) { hop = 0.75 * dt; a.sp = 0.75; } if (a.seat && a.re && a.re.look && !a.mov) { const dy = wrapAngle(Math.atan2(a.re.look.x - a.x, a.re.look.z - a.z) - a.yaw0); a.yaw = dampAngle(a.yaw, a.yaw0 + (a.re.turn && !SITTING.has(a.clip) ? dy : clamp(dy - Math.sign(dy) * Math.min(Math.abs(dy), 0.9), -0.6, 0.6)), Math.min(4, (a.turnT = (a.turnT || 0) + dt) * 10), dt); } else if (a.seat && !(a.ra > 0)) { a.turnT = 0; a.yaw = dampAngle(a.yaw, a.yaw0, a.ngoi ? 4 : 1.5, dt); } }
      // ----- tư thế và ánh mắt -----
      const ex = a.x - cam.x, ez = a.z - cam.z, d2 = ex * ex + ez * ez, seenFar = d2 > 2500; this.look(a, px, pz, player, dt, seenFar);
      const turnV = Math.abs(wrapAngle(a.yaw - yaw0)) / Math.max(dt, 1e-3), clip = this.pose(a, a.mov ? hop / Math.max(dt, 1e-4) : 0, turnV, umb, wetNo, dt); play(a, clip, dt, a.mov ? hop : turnV * dt * 0.2, a.mov ? a.sp : 0.4, stride);
      { const fl = Math.hypot(cam.fx, cam.fz); if (d2 > 200 && fl > 0.3 && ex * cam.fx + ez * cam.fz < Math.sqrt(d2) * fl * 0.25 && !this.warming) continue; } // ngoài khung hình và đủ xa để bóng cũng không lọt vào: khỏi vẽ
      const y = this.nav.groundY(a.x, a.z, a.gy); a.y = y;
      frames(a, R, d2 > 900, F); a.thua = d2 > (a.thua ? 900 : 1156); (a.thua ? L : B).put(a.x, y, a.z, a.yaw, a.scale, F[0], F[1], F[2], a.hy, a.hp, a); if (d2 > 9025) continue;
      let k = -1; const wear = (name, hue, ep = 0) => { if (k < 0) { k = ng++; E.person(k, a.x, y, a.z, a.yaw, a.scale, F[0], F[1], F[2], a.hy, a.hp, a); } E.add(k, name, hue, d2, ep); };
      const hat = umb ? null : a.hat === true ? 'nonla' : a.hat, tool = inHand(a), hair = a.hair === true ? 'bob' : a.hair; if (hair) wear(hat && (hair === 'buicao' || hair === 'xoan') ? 'bob' : hair, a.hairC || HAIR0, hat ? 1 : 0); if (hat) wear(hat, a.hatC); if (a.items) for (const it of a.items) if (it[0] !== 'khautrang' || a.role === 1 || !SITTING.has(a.c)) wear(it[0], it[1]); // ngồi uống nước thì bỏ khẩu trang
      if (tool) wear(tool === 'dienthoai' && a.b && a.b.foreign && !a.seat && a.kind === 'thamquan' && a.phase < 0.4 ? 'mayanhtay' : tool, tool === 'o' ? a.umb : tool === 'cuondai' ? a.cuonC : null); if (a.vendor) wear('ganh', null); if (a.left && /xach/.test(a.w < 0.5 && a.p ? a.p : a.c)) wear(a.left, a.leftC);
    }
    B.end(); E.end(); if (L !== B) L.end();
  }

  // Đoạn hình cần diễn lúc này. Thứ tự: phản ứng (a.re.clip), việc đang làm, đồ đang cầm, rồi mới tới dáng riêng mỗi người
  pose(a, v, turnV, umb, wet, dt) {
    const re = a.re && CLIP[a.re.clip] ? a.re.clip : null; if (a.plain) return re && (!SITTING.has(a.clip) || seated(re)) ? (SITTING.has(a.clip) ? seated(re) : re) : CLIP[a.clip] ? a.clip : 'stand';
    if (a.re !== a.re0) { a.re0 = a.re; if (re && CLIP[re].once && a.c === re) a.ph = 0; }
    if (a.mov) { // đang đi
      a.alt = null; if (wet && v > 1.6 && !a.vendor) return a.phase < 0.55 && !a.hold ? 'chay_chedau' : 'chay'; if (v > 2.05 && !a.hold) return 'chay'; const w = re && walking(re); if (w) return w;
      if (umb) return 'di_o'; if (a.dat) return `di_${a.dat}`; if (a.hold && CLIP[`di_${a.hold}`]) return a.hold === 'quet' && a.act !== 'quet' ? 'walk' : `di_${a.hold}`;
      if (this.says(a)) return 'di_khoatay'; if (!a.mate && !a.nhom && !a.old && !a.kid && a.phase > 0.86) return 'di_phone'; return 'walk';
    }
    const sit = SITTING.has(a.clip); if (re) { const c = sit ? seated(re) : re; if (c && (sit || !SITTING.has(c) || c === 'xom')) return c; }
    if (!sit) { if (turnV > 1.1) return 'cham'; if (umb) return 'o'; if (a.dat) return a.dat; if (a.wait) return a.phase < 0.5 ? 'lean' : 'dung'; if (a.vendor) return 'ganh'; if (a.hold === 'xach' || a.hold === 'be' || a.hold === 'gay' || (a.hold === 'quet' && a.act === 'quet')) return a.hold; }
    if (this.says(a)) return sit ? 'ngoi_khoatay' : 'khoatay';
    // không vướng gì: thay dáng cho đỡ mỏi, mỗi dáng vài giây tới mười mấy giây
    if ((a.altT = (a.altT ?? a.phase * 8) - dt) <= 0) { let L = FIDGET[a.kind || a.clip]; if (L) { const role = a.role; if (sit && Math.random() < 0.3) L = role === 1 ? ['ngoi_rot', 'quat', 'sitwork'] : this.cold < 0.1 && (a.old || this.sun > 0.3) ? ['quat'] : a.old && a.fem < 0.5 && this.hours < 11 ? ['ngoi_baba'] : !a.old ? ['sitphone'] : L; else if (!sit && !a.kind && a.clip === 'stand' && a.old && Math.random() < 0.4) L = ['chaptay']; a.alt = pick(L); } else a.alt = null; a.altT = a.kind === 'theduc' ? 9 + Math.random() * 8 : 5 + Math.random() * 9; if (a.alt === 'ngoi_rot') a.altT = 3.5; this.sun = this.sky().sun; }
    return a.alt || (CLIP[a.clip] ? a.clip : 'stand');
  }
  // hai người đang chuyện trò: lúc người này nói, lúc người kia nói. Không cần sổ sách: cùng một nhịp tính từ hai con số riêng của hai người
  peer(a) { const q = a.mate || a.friend || a.ban || null; return q && !q.gone && (a.x - q.x) ** 2 + (a.z - q.z) ** 2 < 3.4 ? q : null; }
  turn(a, q) { const s = a.phase + q.phase, t = this.time; return Math.sin(t * 0.21 + s * 40) < -0.35 ? 0 : (Math.sin(t * 0.9 + s * 17) + 0.5 * Math.sin(t * 0.37 + s * 5)) * (a.phase < q.phase ? 1 : -1); } // 0: hai bên im lặng
  says(a) { const q = this.peer(a); if (!q || a.role === 1 && a.seat && !a.ban) return false; return this.turn(a, q) > 0.45; }

  // Mắt nhìn đi đâu: chuyện gì vừa xảy ra (a.re.look), bạn đang nói, đường xe trước khi bước xuống, người lạ đi ngang, rồi mới tới cái nhìn vu vơ
  look(a, px, pz, player, dt, far) {
    if (a.hy === undefined) { a.hy = a.hp = 0; a.gzT = a.phase; a.lt = 0; } if (far && !a.hy) return; let ty = null, ey = 0; const re = a.re, eye = 1.55 * a.scale - (SITTING.has(a.c) ? 0.43 : 0), q = this.peer(a);
    const see = (x, z, h) => { const d = Math.hypot(x - a.x, z - a.z); ty = Math.atan2(x - a.x, z - a.z); ey = clamp((eye - h) / Math.max(d, 0.5), -0.5, 0.45); };
    if (re && re.look) see(re.look.x, re.look.z, re.look.y !== undefined ? re.look.y - (a.y || 0) : 1.35);
    else if (a.ngo > 0) { a.ngo -= dt; ty = a.yaw + (a.ngo > 0.65 ? 1.0 : -0.95); } // sắp bước xuống lòng đường: trông trái rồi trông phải
    else if (a.lt > 0) see(a.lx, a.lz, a.lh);
    else if (q && a.gzT > 0) { const t = this.turn(a, q); if (t < -0.3 || (t > 0.3 && Math.sin(this.time * 1.7 + a.phase * 30) > 0.1)) see(q.x, q.z, 1.55 * q.scale - (SITTING.has(q.c) ? 0.43 : 0)); }
    else if (a.vu) { ty = a.yaw + a.vu; ey = a.vp; }
    if ((a.gzT -= dt) <= 0) { // hai ba lần mỗi giây: có gì đáng nhìn không
      a.gzT = 0.35 + Math.random() * 0.2; const f = a.yaw, sx = Math.sin(f), sz = Math.cos(f), to = a.b ? a.b.tinh.to : 0.3, busy = a.c === 'phone' || a.c === 'sitphone' || a.c === 'di_phone' || a.c === 'work' || a.c === 'sitwork';
      if (a.mov && !far) { const low = (a.y || 0) - this.nav.groundY(a.x + sx * 1.1, a.z + sz * 1.1, a.gy) > CURB * 0.5; if (low && !a.kerb) a.ngo = 1.3; a.kerb = low; }
      a.liec = (a.liec || 0) - 0.45; if (a.liec <= 0 && !far && !(a.lt > 0)) { const pd = Math.hypot(px - a.x, pz - a.z), can = (x, z) => { const dx = x - a.x, dz = z - a.z; return dx * sx + dz * sz > -0.25 * Math.hypot(dx, dz); }; // sau lưng thì không thấy
        if (pd < 2.7 && (a.plain || (a.seat && a.role === 1)) && player.speed < 2 && can(px, pz)) { a.lx = px; a.lz = pz; a.lh = 1.55; a.lt = 1.6 + Math.random() * 2; a.liec = 0.4; } // bà hàng nước, người trong truyện: có khách đứng trước mặt thì tiếp khách
        else if (pd < 5.5 && player.mode !== 'fly' && can(px, pz) && Math.random() < (busy ? 0.1 : 0.2 + to * 0.6) * (pd < 3 ? 1 : 0.5)) { a.lx = px; a.lz = pz; a.lh = 1.5; a.lt = 0.9 + Math.random() * (0.6 + to * 1.8); a.liec = 5 + Math.random() * 9; }
        else if (!busy && this.all.length > 2) for (let i = 0; i < 5; i++) { const o = this.all[(Math.random() * this.all.length) | 0]; if (o === a || o === q || Math.abs(o.x - a.x) > 4.5 || Math.abs(o.z - a.z) > 4.5 || o.mate === a || !can(o.x, o.z) || Math.random() > 0.35 + to * 0.5) continue; a.lx = o.x; a.lz = o.z; a.lh = 1.45 * o.scale; a.lt = 0.6 + Math.random() * 0.9; a.liec = 4 + Math.random() * 7; break; } }
      if (!busy && Math.random() < (a.mov ? 0.07 : 0.16)) { a.vu = Math.random() < 0.45 ? 0 : (Math.random() - 0.5) * (a.mov ? 1 : 1.7); a.vp = (Math.random() - 0.45) * 0.3; } else if (busy) a.vu = 0;
    }
    if (ty !== null && a.dat && a.kid === false) ty = a.yaw + clamp(wrapAngle(ty - a.yaw), -MAXTURN, MAXTURN) * 0.8; gaze(a, ty, ey, dt);
  }
}
export { damp, CURB };
