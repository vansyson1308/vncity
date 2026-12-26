// Quầy ô mai Hàng Đường: chỗ mua món đóng dấu `o_mai_hang_duong`. Tủ và hàng do world/gen/pho_co.js dựng, ở đây là người bán, khách và một lần mua trọn vẹn.
// Tiền chỉ trừ ở một nơi: Passport.eat(), gọi đúng lúc gói chạm tay Minh. Bỏ đi trước lúc ấy thì chưa mất gì và chưa có dấu.
// Một lần mua: 'goi' (người bán xúc, gói) → 'dua' (gói đi qua mặt tủ) → trao tay → 'xong' (tờ giấy gói còn trên quầy một lúc). Đang dở thì bấm nữa không ăn.
// Khách là người đi ngang có sẵn của actors/crowd.js: rẽ vào bằng a.di, đứng xem, có người mua có người không, rồi đi tiếp đúng chuyến của mình. Không sinh thêm ai.
import * as THREE from 'three';
import { QUAY, quayRa } from '../world/gen/pho_co.js';
import { hash, clamp, dampAngle } from '../core/util.js';
import { CURB } from '../world/data.js';
import { T } from '../ui/i18n.js';
import { bio } from './bio.js';

const NOI = [['Của {c} đây. Mơ gừng để ngoài, đi đường ngậm cho ấm.', 'Here you go. Ginger apricots on top, good for the road.'], ['Gói hai lớp giấy rồi, xách thoải mái.', 'Double wrapped, it will travel fine.']], KHACH = [['Cho em lạng mơ dẻo với ít sấu.', 'A bit of soft apricot and some sấu, please.'], ['Có ô mai mận không chị ơi?', 'Do you have candied plum?'], ['Gói cho tôi hộp mang biếu.', 'A gift box to take away, please.']];
const GOI = 1.5, DUA = 0.8, BUOC = 1, _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _z = new THREE.Vector3(0, 0, 1);
const smooth = (t) => t * t * (3 - 2 * t);

export class Quay {
  constructor() { this.name = 'quay'; this.sim = null; this.gd = null; this.k = null; this.cho = null; this.t = 0; this.nghi = 6; this.n = 0; this.yen = 0; this.xong = 0; this.bao = 0; this.vang = 0; this.dem = { mua: 0, huy: 0, thieu: 0, khach: 0, khachMua: 0, nhuong: 0 }; this.so = []; }
  start(sim) {
    this.sim = sim; const [x, z] = quayRa(...QUAY.ban), b = bio('s:quay_o_mai', { job: 'buonban', fem: true, age: 52 });
    this.nguoi = { id: 'quay:o_mai', x, z, yaw: QUAY.yaw, clip: 'work', role: 3, stall: 'stall', rieng: true, look: { kid: false, quan: 1 }, b }; this.pid = b.id;
    this.P = Object.fromEntries(['mua', 'khach', 'cho'].map((k) => [k, quayRa(...QUAY[k])]));
    const g = sim.g; if (g.scene) { const mk = () => { const m = new THREE.Mesh(new THREE.BufferGeometry(), g.mats.propSolid); m.visible = false; g.scene.add(m); return m; }; this.goi = mk(); this.giay = mk(); }
  }
  ghi(ai, st) { const P = this.sim.g.player.pos, a = ai === 'minh' ? P : ai === 'ban' ? this.nguoi : this.k ? this.k.a : P; this.so.push({ t: +this.sim.clock.play.toFixed(2), ai, st, x: +a.x.toFixed(2), z: +a.z.toFixed(2), tien: this.sim.g.passport.money }); if (this.so.length > 80) this.so.shift(); }
  get mon() { return this.sim.g.passport.byId.get(QUAY.id); }
  get mo() { const h = this.sim.clock.h; return h >= QUAY.mo && h < QUAY.dong; }
  ban() { return this.sim.g.crowd.folk.find((a) => a.pid === this.pid) || null; }
  // toạ độ trong khung quầy: [dọc tường, ra phố]
  trong(p) { const c = Math.cos(QUAY.yaw), s = Math.sin(QUAY.yaw), dx = p.x - QUAY.x, dz = p.z - QUAY.z; return [dx * c - dz * s, dx * s + dz * c]; }
  gan(p, them = 0) { const [a, b] = this.trong(p); return a > QUAY.tu.x0 - 0.7 - them && a < QUAY.tu.x1 + 0.9 + them && b > QUAY.tu.z1 && b < QUAY.tu.z1 + 1.9 + them; }
  // chỉ mời khi đã dừng chân trước quầy, quầy đang mở, có người bán, chưa dở việc
  get moiMua() { const P = this.sim.g.player; return !this.gd && this.yen > 0.25 && P.mode === 'walk' && this.mo && this.gan(P.pos) && !!this.ban(); }
  loiMoi() { return { x: quayRa(-0.7, 1.12)[0], z: quayRa(-0.7, 1.12)[1], y: CURB + 1.5 }; }
  // xác nhận mua: chỗ duy nhất nhận lệnh, từ nút E, chạm hay bấm nhãn đều về đây
  mua() {
    const { passport, hud } = this.sim.g, P = this.sim.g.player.pos, it = this.mon; if (this.gd || !it || passport.visited.has(it.id) || !this.moiMua) return false;
    if (passport.money < it.price) { this.dem.thieu++; this.ghi('minh', 'thieu_tien'); hud.toast(T('g_poor'), 5); return false; }
    const a = this.ban(); this.gd = { st: 'goi', t: 0, a, x: P.x, z: P.z }; this.ghi('minh', 'goi'); this.sim.react(a, { t: GOI, clip: 'work', pri: 3 }, this.sim.bus.emit('mua_hang', { x: a.x, z: a.z, who: 'minh', to: a.pid, mag: 0.3 })); this.sim.g.audio.noise(0.25, 2600, 1.5, 0.05); return true;
  }
  huy() { const G = this.gd; this.gd = null; this.dem.huy++; this.ghi('minh', 'huy'); if (G.a) this.sim.react(G.a, { t: 0.6, clip: 'stand', pri: 3 }); this.sim.g.hud.toast(T('q_huy'), 4); }
  trao() {
    const g = this.sim.g, G = this.gd, it = this.mon; this.gd = null; if (!g.passport.eat(it)) { this.dem.thieu++; this.ghi('minh', 'thieu_tien'); g.hud.toast(T('g_poor'), 5); return; }
    g.counts(); g.audio.coin(); this.dem.mua++; this.xong = 6; this.ghi('minh', 'nhan'); this.sim.by.shop?.do.cam('o_mai', { hinh: 'goi_omai', an: 26 }); if (G.a) this.sim.say(G.a, NOI[this.dem.mua % NOI.length].map((s) => s.replace('{c}', 'cháu')), 3.5);
  }
  minh(dt, P) {
    this.yen = Math.abs(P.speed) < 0.4 ? this.yen + dt : 0; const it = this.mon, G = this.gd, gan = this.gan(P.pos, 1);
    if (it && !this.mo && !G && gan && this.yen > 0.4 && P.mode === 'walk' && !this.sim.g.passport.visited.has(it.id)) { if (!this.bao) { this.bao = 1; this.sim.g.hud.toast(T('q_dong'), 5); } } else if (!gan) this.bao = 0;
    if (!G) return; G.t += dt; const [mx, mz] = quayRa(...QUAY.ban);
    if (P.mode !== 'walk' || this.sim.g.story.busy || Math.hypot(P.pos.x - G.x, P.pos.z - G.z) > BUOC) { this.huy(); return; }
    if (this.yen > 0.1) P.yaw = dampAngle(P.yaw, Math.atan2(mx - P.pos.x, mz - P.pos.z), 5, dt);
    if (G.st === 'goi' && G.t >= GOI) { G.st = 'dua'; G.t = 0; this.ghi('ban', 'dua'); this.sim.react(G.a, { t: DUA + 0.5, clip: 'chi', look: P.pos, pri: 3 }); } else if (G.st === 'dua' && G.t >= DUA) this.trao();
  }
  // ----- khách đi ngang -----
  tim(C) { // người đang đi một mình, không vội việc gì khác, ở cùng bên hè và nhìn thấy quầy
    let best = null, bd = 100; const [x, z] = this.P.khach; for (const a of C.people) { if (!a.trip || a.trip.wait > 0 || a.mate || a.friend || (a.nhom && a.nhom.length) || a.kid || a.vendor || a.re || a.di || a.sat || a.spot || a.pause > 0 || a.b.kid || a.hold === 'be' || a.hold === 'quet' || a.pid === this.vua) continue; const d = (a.x - x) ** 2 + (a.z - z) ** 2; if (d < bd && d > 4 && this.trong(a)[1] < 5.2 && C.thay(a.x, a.z, x, z)) { bd = d; best = a; } } return best;
  }
  khach(dt, C, P) {
    const { sim } = this, k = this.k; if (!k) { if (!this.mo || sim.clock.rain > 0.15 || !this.ban() || (this.nghi -= dt) > 0) return; const a = this.tim(C); this.nghi = 0.8; if (!a) return; this.n++; this.k = { a, st: 'toi', t: 0, mua: hash(a.b.s, 470 + this.n) < 0.7, d0: Math.hypot(a.x - this.P.khach[0], a.z - this.P.khach[1]) }; a.di = { x: this.P.khach[0], z: this.P.khach[1] }; this.dem.khach++; this.ghi('khach', 'toi'); return; }
    const a = k.a, het = a.gone || !C.people.includes(a) || !a.trip; k.t += dt; if (het) { this.k = null; this.nghi = 12; return; }
    const minh = !!this.gd || (P.mode === 'walk' && Math.hypot(P.pos.x - this.P.khach[0], P.pos.z - this.P.khach[1]) < 0.85), o = minh && (k.st === 'xem' || k.st === 'toi') ? 'cho' : 'khach'; if (o !== (k.o || 'khach')) { k.o = o; a.di = { x: this.P[o][0], z: this.P[o][1] }; if (o === 'cho') { this.dem.nhuong++; this.ghi('khach', 'nhuong'); } k.t = Math.min(k.t, 1); }
    const [tx, tz] = this.P[o], d = Math.hypot(a.x - tx, a.z - tz), nhin = { x: this.nguoi.x, z: this.nguoi.z };
    if (k.st === 'toi') { if (d < 0.35 && o === 'khach') { k.st = 'xem'; k.t = 0; this.ghi('khach', 'xem'); } else if (k.t > 16) this.di(k, 'bo'); }
    else if (k.st === 'xem') { if (!a.re) sim.react(a, { t: 1.2, clip: 'dung', look: nhin, turn: 1, pri: 0 }); if (o === 'cho') return; if (k.t > 2.5 + 3 * hash(a.b.s, 471)) { if (!k.mua || !this.ban()) this.di(k, 'khong_mua'); else { k.st = 'goi'; k.t = 0; this.ghi('khach', 'goi'); if (Math.hypot(P.pos.x - a.x, P.pos.z - a.z) < 12) sim.say(a, KHACH[this.n % KHACH.length], 2.6); sim.react(this.ban(), { t: 2.2, clip: 'work', pri: 2 }, sim.bus.emit('mua_hang', { x: a.x, z: a.z, who: a.pid, to: this.pid, mag: 0.3 })); } } }
    else if (k.st === 'goi') { if (!a.re) sim.react(a, { t: 1, clip: 'dung', look: nhin, turn: 1, pri: 0 }); if (this.gd) k.t = Math.min(k.t, 1); /* đang gói cho Minh thì khách đợi */ else if (k.t > 2.4) { k.st = 'nhan'; k.t = 0; sim.react(this.ban(), { t: DUA + 0.4, clip: 'chi', look: a, pri: 2 }); sim.react(a, { t: DUA + 0.3, clip: 'chi', look: nhin, turn: 1, pri: 2 }); } }
    else if (k.st === 'nhan' && k.t > DUA) { a.left = 'tui'; a.leftC = [0.55, 0.06, 0.05]; this.dem.khachMua++; this.xong = Math.max(this.xong, 4); this.ghi('khach', 'nhan'); this.di(k, 'roi'); }
  }
  di(k, st) { this.ghi('khach', st); k.a.di = null; k.a.re = null; this.vua = k.a.pid; this.k = null; this.nghi = 14 + 50 * hash(this.n, 472); } // nghi: có lúc quầy vắng
  // ----- hình: gói trên đường trao tay, tờ giấy gói trên quầy -----
  hinh(P) {
    const V = this.sim.by.shop?.do.v; if (!this.goi || !V) return; const G = this.gd, K = this.k && this.k.st === 'nhan' ? this.k : null, k = G && G.st === 'dua' ? clamp(G.t / DUA, 0, 1) : K ? clamp(K.t / DUA, 0, 1) : -1;
    this.goi.visible = k >= 0 || !!(G && G.st === 'goi' && G.t > 0.7); if (this.goi.visible) {
      if (this.goi.geometry !== V.geo('goi_omai')) this.goi.geometry = V.geo('goi_omai'); const [ax, az] = quayRa(-0.62, 0.98), [gx, gz] = quayRa(0.48, 1.12), Y = CURB + QUAY.tu.y + 0.05; let x = gx, y = Y, z = gz;
      if (k >= 0) { const e = smooth(k); let bx, by, bz; if (G) { const h = P.bones && P.bones.Bip01_R_Hand; if (h) { const q = (n, a) => { const b = P.bones[n]; if (b) b.quaternion.multiply(_q.setFromAxisAngle(_z, a)); }; q('Bip01_R_UpperArm', -0.62 * e); q('Bip01_R_Forearm', -0.5 * e); P.root.updateMatrixWorld(true); _v.set(0.085, 0, 0); h.localToWorld(_v); bx = _v.x; by = _v.y - 0.05; bz = _v.z; } else { bx = P.pos.x; by = 1.1; bz = P.pos.z; } } else { const a = K.a, s = Math.sin(a.yaw), c = Math.cos(a.yaw); bx = a.x + s * 0.4 - c * 0.16; by = CURB + 1.12; bz = a.z + c * 0.4 + s * 0.16; }
        x = ax + (bx - ax) * e; z = az + (bz - az) * e; y = CURB + 1.18 + (by - CURB - 1.18) * e + 0.06 * Math.sin(Math.PI * e); }
      this.goi.position.set(x, y, z); this.goi.rotation.y = QUAY.yaw; }
    const on = this.xong > 0 || !!(G && G.st === 'goi') || !!(this.k && this.k.st === 'goi'); this.giay.visible = on; if (on) { if (this.giay.geometry !== V.geo('giay_goi')) this.giay.geometry = V.geo('giay_goi'); const [x, z] = quayRa(0.36, 1.18); this.giay.position.set(x, CURB + QUAY.tu.y + 0.047, z); this.giay.rotation.y = QUAY.yaw; }
  }
  update(dt) {
    const g = this.sim.g, P = g.player, C = g.crowd, xa = Math.hypot(P.pos.x - QUAY.x, P.pos.z - QUAY.z); this.xong = Math.max(0, this.xong - dt);
    if (xa > 80) { if (this.k) this.di(this.k, 'xa'); if (this.gd) this.gd = null; if (this.goi) this.goi.visible = this.giay.visible = false; this.yen = 0; return; }
    if ((this.t -= dt) <= 0) { this.t = 0.4; const i = C.cast.indexOf(this.nguoi); if (this.mo || this.gd) { if (i < 0) C.cast.push(this.nguoi); this.vang = this.ban() ? 0 : this.vang + 0.4; if (this.vang > 2 && xa < 12) C.quick = true; } else if (i >= 0) C.cast.splice(i, 1); }
    this.minh(dt, P); this.khach(dt, C, P); this.hinh(P);
  }
}
