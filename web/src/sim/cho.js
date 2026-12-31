// Buổi chợ trong sảnh trước Đồng Xuân: cô bán vải, chú vác hàng, chị khách chủ tiệm vải ở Hàng Ngang, và một việc Minh làm được bằng hai tay: giữ đầu tấm vải cho chị khách nhìn.
// Khung toạ độ (u, d) của world/cho.js. Ba người có mã cố định, nằm trong crowd.extra và do hệ này dắt từng bước (a.dk). Ở xa thì không có thân thể nào; tới gần thì dựng lại theo giờ của thành phố.
// Chỉ một chỗ ghi kết quả: kep(), lúc chị khách đã nhìn và cô bán vải kẹp mẫu vào giấy đặt hàng. Buông sớm thì chưa có gì. Hôm sau tấm ấy treo ở tiệm Hàng Ngang (TIEM), không ở đâu khác.
// Giờ giấc, cách bày hàng, tiệm nhận vải đều là lựa chọn thiết kế của trò chơi, không phải ghi chép hiện trạng; và không dính tới giờ chợ đêm (world/hours.js).
import * as THREE from 'three';
import { CHO, MAT_BANG as D, choRa, choTrong, choHuong, trongSanh } from '../world/cho.js';
import { TamVai, chatVai, vaiTreo, DAI } from '../engine/tam_vai.js';
import { G as Khoi } from '../core/geo.js';
import { propGeometry } from '../world/materials.js';
import { skyU } from '../engine/sky.js';
import { hash, clamp, dampAngle } from '../core/util.js';
import { CURB } from '../world/data.js';
import { T } from '../ui/i18n.js';
import { bio } from './bio.js';
import { wearCode, pantCode } from '../actors/looks.js';

export const GIO = { sanh: [6.5, 18], vai: [7, 17.75], don: 17.35, trua: [12, 13.25], giao: 9, tiem: [8, 20.5] };
export const TIEM = { ma: 'hang_ngang_vai', x: -210.4, z: -667.05, n: [0.9025, -0.4307], treo: [1.62, 0.3, 2.3], dung: [2.35, 0.75] }; // tiệm vải Hàng Ngang nhận hàng: giữa mặt cửa, pháp tuyến ra phố; treo và dung: [dọc tường, ra phố, cao]
export const CUON = [[2.3, 6.72], [3.55, 6.72]];
const VAI = { ban: { id: 's:cho_vai', hint: { job: 'buonban', fem: true, age: 52 } }, khach: { id: 's:cho_khach', hint: { job: 'buonban', fem: true, age: 34 } }, vac: { id: 's:cho_khuan', hint: { job: 'bocvac', fem: false, age: 38 } } };
const NHAN = [['Giữ đầu tấm kẻ sọc', 'Hold the striped end'], ['Giữ đầu tấm hoa vuông', 'Hold the square-flower end']];
// áo quần cố định để nhìn từ xa cũng nhận ra: cô bán vải áo cánh nâu tím, tạp dề, thước dây quàng cổ, tóc muối tiêu búi thấp; chị khách sơ mi xanh nhạt, quần sẫm, túi chéo; chú vác áo bạc màu, khăn vắt vai, mũ mềm
const DO = { ban: { tint: [0.3, 0.12, 0.2], code: wearCode(0, 0.5, 4, 1), pants: pantCode(1, 1), hair: 'bui', hairC: [0.16, 0.15, 0.14], grey: 0.4, belly: 0.45, items: [['tapde', [0.1, 0.15, 0.27]], ['thuocday', null], ['kinh', null]] },
  khach: { tint: [0.5, 0.62, 0.66], code: wearCode(6, 0.5, 1, 1), pants: pantCode(4, 1), hair: 'tocdai', hairC: [0.05, 0.03, 0.02], items: [['tuicheo', [0.3, 0.14, 0.07]]] }, vac: { tint: [0.24, 0.3, 0.26], code: wearCode(0, 0, 4, 1), pants: pantCode(2, 0.75), hat: 'taibeo', hatC: [0.32, 0.3, 0.22], items: [['khanvai', null]], tone: 0.85 } };
const CHO_BAN = [2.95, 7.56], XEM = [4.75, 5.62], DOI = [0.75, 4.7], LOI = {
  nhan: [['Giữ cô đầu này một tí.', 'Hold this end for me a moment.']],
  lui: [['Lùi ra phía cửa, từ từ thôi.', 'Back toward the door, nice and slow.'], ['Lùi chút nữa cho nó căng.', 'A bit further, till it pulls flat.']],
  mua: [['Trời này cô bật đèn cho, cứ lùi ra là thấy.', 'With this weather I have the lamp on. Just step back.']],
  chung: [['Vải còn chùng, cháu lùi thêm bước nữa.', 'It is still slack. One more step back.']],
  ro: [['Ừ, nhìn ở cửa mới rõ.', 'Yes. You only see it properly by the door.']], den: [['Ừ, soi dưới đèn thế này mới rõ.', 'Yes. Under the lamp you can really see it.']],
  chot: [['Tấm kẻ sọc này nhé. Chị lấy nguyên cây.', 'The striped one, then. I will take the whole bolt.'], ['Tấm hoa vuông này nhé. Chị lấy nguyên cây.', 'The square flowers, then. I will take the whole bolt.']],
  camon: [['Xong rồi, cảm ơn cháu. Mai cô gửi lên Hàng Ngang.', 'All done, thank you. It goes up to Hàng Ngang tomorrow.']],
  buong: [['Không sao, để cô tự cuộn lại.', 'Never mind, I will roll it back myself.'], ['Ừ, cháu có việc thì cứ đi.', 'That is fine, you go on.']], hen: [['Thôi để em xem lại, lát em quay lại.', 'Let me think about it. I will come back later.']],
  nho: [['Tạm được đấy. Để em xem dưới kia đã.', 'Not bad. Let me look further down first.']],
  nhoBan: [['Tấm kẻ sọc hôm nọ cháu giữ hộ, cô gửi lên Hàng Ngang rồi đấy.', 'The striped cloth you held for me, it is up at Hàng Ngang now.'], ['Tấm hoa vuông hôm nọ cháu giữ hộ, cô gửi lên Hàng Ngang rồi đấy.', 'The square flower cloth you held for me, it is up at Hàng Ngang now.']],
  nhoKhach: [['Tấm sọc em giữ hộ hôm nọ đây. Treo cửa nhìn sáng hẳn.', 'Here are the stripes you held for me. They brighten up the front.'], ['Tấm hoa vuông em giữ hộ hôm nọ đây. Treo cửa ai qua cũng ngoái.', 'Here are the square flowers you held for me. Everyone turns to look.']],
  nhuong: [['Cho chú nhờ tí, cuộn này dài.', 'Let me through a second, it is a long roll.'], ['Khéo đầu nhé.', 'Mind your head.']], trua: [['Cô nghỉ tay tí, đầu giờ chiều cháu quay lại.', 'I am taking a break. Come back early afternoon.']],
};
const _v = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _s = new THREE.Quaternion();

// đưa cổ tay s của Minh tới điểm t (thế giới), khuỷu xuôi xuống: xoay cánh tay rồi cẳng tay, k 0..1
function voiTay(P, s, t, k) {
  const B = P.bones, U = B[`Bip01_${s}_UpperArm`], F = B[`Bip01_${s}_Forearm`], H = B[`Bip01_${s}_Hand`]; if (!U || !F || !H || k <= 0) return; const xoay = (b, tu, den) => { if (tu.lengthSq() < 1e-8 || den.lengthSq() < 1e-8) return; _q.setFromUnitVectors(tu.normalize(), den.normalize()); b.parent.getWorldQuaternion(_r); _s.copy(_r).invert().multiply(_q).multiply(_r); b.quaternion.premultiply(_s); b.updateMatrixWorld(true); };
  U.getWorldPosition(_a); F.getWorldPosition(_b); H.getWorldPosition(_c); const a = _a.distanceTo(_b), c = _b.distanceTo(_c); _p.copy(t).lerp(_c, 1 - k); _v.copy(_p).sub(_a); const L = clamp(_v.length(), 0.05, (a + c) * 0.985); _v.normalize(); const x = clamp((a * a + L * L - c * c) / (2 * L), -a, a), h = Math.sqrt(Math.max(0, a * a - x * x)), g = _v.y, nx = -_v.x * -g, nz = -_v.z * -g, ny = -1 + g * g, nl = Math.hypot(nx, ny, nz) || 1; // khuỷu: hướng xuống, vuông góc với đường vai tới tay
  const e = new THREE.Vector3(_a.x + _v.x * x + (nx / nl) * h, _a.y + _v.y * x + (ny / nl) * h, _a.z + _v.z * x + (nz / nl) * h), w = new THREE.Vector3(_a.x + _v.x * L, _a.y + _v.y * L, _a.z + _v.z * L); xoay(U, _b.sub(_a), e.clone().sub(_a)); F.getWorldPosition(_b); H.getWorldPosition(_c); xoay(F, _c.sub(_b), w.sub(_b));
}

export class Cho {
  constructor() { this.name = 'cho'; this.don = null; this.gd = null; this.n = {}; this.st = null; this.t = 0; this.yen = 0; this.vang = 0; this.cu = null; this.noi = {}; this.so = []; this.lop = 3; this.dem = { giu: 0, buong: 0, kep: 0 }; this.hang = null; this.tv = null; this.vacS = 'nghi'; this.vacT = 3; this.vong = 0; this.den = 0; this.mon = 0; }
  start(sim) {
    this.sim = sim; const g = sim.g; if (!CHO.co || !g.scene) return; const [x, z] = choRa(0, 0); this.y = g.nav.groundY(...choRa(0, 4));
    this.tv = new TamVai({ cuon: CUON, y: D.quay.vai[4], mep: D.quay.vai[1], don: [2.925, 6.44] }); const m = this.tv.mesh; m.position.set(x, this.y, z); m.rotation.y = CHO.yaw; m.updateMatrix(); m.matrixAutoUpdate = false; m.visible = false; g.scene.add(m);
    this.treo = new THREE.Mesh(vaiTreo(0), chatVai()); this.treo.name = 'vai_hang_ngang'; const [tx, tz] = this.tiem(TIEM.treo[0], TIEM.treo[1]); this.treo.position.set(tx, CURB + TIEM.treo[2], tz); this.treo.rotation.y = Math.atan2(...TIEM.n); this.treo.castShadow = true; this.treo.visible = false; this.treoM = 0; g.scene.add(this.treo);
    import('../world/landmarks/cho_hang.js').then((H) => this.bay(H)).catch(() => { this.hong = true; }); // hàng hoá nạp sau; thiếu nó thì sảnh vẫn đi được
  }
  bay(H) { const { scene, mats } = this.sim.g, mk = (f, ...o) => { const g = new Khoi(); f(g, ...o); const m = new THREE.Mesh(propGeometry(g.pack()), mats.landmark); m.position.set(CHO.x, this.y, CHO.z); m.rotation.y = CHO.yaw; m.updateMatrix(); m.matrixAutoUpdate = false; m.receiveShadow = true; m.visible = false; m.name = 'cho_hang'; scene.add(m); return m; }; this.hang = { mo: mk(H.hangMo), trong: mk(H.hangTrong), phu: mk(H.hangPhu), trua: mk(H.hangTrua), denMo: mk(H.hangDen, false), denDem: mk(H.hangDen, true) }; }
  tiem(a, b) { const [nx, nz] = TIEM.n; return [TIEM.x + nz * a + nx * b, TIEM.z - nx * a + nz * b]; } // dọc tường, ra phố
  // ----- lưu: một đơn hàng là đủ. m: mẫu 1 sọc, 2 hoa vuông; ngay, gio: lúc kẹp mẫu -----
  save() { return { don: this.don ? { m: this.don.m, ngay: this.don.ngay, gio: +this.don.gio.toFixed(2) } : null }; }
  load(v) { const q = v && v.don; this.don = q && (q.m === 1 || q.m === 2) && Number.isFinite(q.ngay) && Number.isFinite(q.gio) ? { m: q.m, ngay: q.ngay, gio: q.gio } : null; }
  reset() { this.buong('xoa', true); this.don = null; this.noi = {}; if (this.tv) this.tv.kepMau(0); }
  get h() { return this.sim.clock.h; }
  trong(g) { const h = this.h; return h >= g[0] && h < g[1]; }
  get daGiao() { const o = this.don, c = this.sim.clock; return !!o && (c.day > o.ngay + 1 || (c.day > o.ngay && c.h >= GIO.giao)); }
  get canDen() { const c = this.sim.clock; return this.trong(GIO.sanh) && (c.night > 0.12 || c.rain > 0.12 || c.over > 0.55 || c.h < 7.2 || c.h > 16.6); }
  ghi(ai, st) { const p = this.sim.g.player.pos, [u, d] = choTrong(p.x, p.z); this.so.push({ t: +this.sim.clock.play.toFixed(2), ai, st, u: +u.toFixed(2), d: +d.toFixed(2) }); if (this.so.length > 120) this.so.shift(); }
  noiCau(a, k, i = 0, sec = 3.2, xa = 11) { const p = this.sim.g.player.pos; if (!a || Math.hypot(a.x - p.x, a.z - p.z) > xa || this.sim.g.story.busy) return; this.sim.say(a, LOI[k][i % LOI[k].length], sec); }
  // ----- người -----
  goi(k, u, d, yaw, world = null) {
    let a = this.n[k]; if (a) return a; const S = this.sim, C = S.g.crowd, b = bio(VAI[k].id, VAI[k].hint), cu = S.life.active.get(b.id); if (cu) { const i = C.people.indexOf(cu); if (i >= 0) { if (cu.trip) cu.trip.over = true; C.drop(i); } } C.folk = C.folk.filter((f) => f.pid !== b.id);
    a = C.embody(b, k === 'ban' ? 3 : 0, 'viec'); const [x, z] = world || choRa(u, d); Object.assign(a, { x, z, yaw, yaw0: yaw, plain: true, idle: true, seat: true, path: null, trip: null, mua: 0, umbAt: 9, dist: 0, pause: 0, vendor: false, hold: null, clip: 'stand', dk: { v: 0, hop: 0 }, kid: false }); if (k !== 'vac') a.hat = null; a.left = null; a.cuonC = [0.36, 0.2, 0.13]; a.diem = []; a.vai = k; Object.assign(a, DO[k]); a.lx = a.lz = 0;
    S.life.active.set(b.id, a); C.extra.push(a); this.n[k] = a; return a;
  }
  bo(k) { const a = this.n[k]; if (!a) return; delete this.n[k]; const E = this.sim.g.crowd.extra, i = E.indexOf(a); if (i >= 0) E.splice(i, 1); if (this.sim.life.active.get(a.pid) === a) this.sim.life.active.delete(a.pid); }
  toi(a, diem, v = 1, them = {}) { a.diem = diem.map((q) => [...q]); a.van = v; a.lui = !!them.lui; a.quay = them.quay; a.xong = false; }
  // dắt một bước: qua lần lượt các điểm, có đà, không xuyên qua Minh, vấp người vác thì đứng đợi. Trả về true khi đã tới
  buoc(a, dt, clipDi, clipDung) {
    const P = this.sim.g.player, dk = a.dk, q = a.diem[0]; let v = 0; if (q) { const [x, z] = a.the ? q : choRa(q[0], q[1]), dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz); if (d < (a.diem.length > 1 ? 0.3 : 0.06)) { a.diem.shift(); if (!a.diem.length) a.xong = true; }
      else { let tx = dx / d, tz = dz / d; v = Math.min(a.van, a.diem.length > 1 ? 9 : d * 2.4 + 0.12); const mx = P.pos.x - a.x, mz = P.pos.z - a.z, md = Math.hypot(mx, mz), f = mx * tx + mz * tz; // Minh chắn trước mặt: bước chậm, vòng sang bên hở
        if (md < 1.7 && f > 0 && P.mode !== 'sit') { const ben = mx * tz - mz * tx > 0 ? -1 : 1, k = clamp((1.7 - md) / 0.9, 0, 1); a.ke = (a.ke || 0) + dt; tx += tz * ben * k * 1.3; tz -= (dx / d) * ben * k * 1.3; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; v *= 1 - 0.55 * k; } else a.ke = 0;
        dk.v += clamp(v - dk.v, -4 * dt, 2.2 * dt); const s = Math.min(d, dk.v * dt), p = { x: a.x + tx * s, z: a.z + tz * s }; if (a.vai !== 'ban') this.sim.g.nav.collide(p, 0.26, false, this.y); const e = Math.hypot(p.x - P.pos.x, p.z - P.pos.z); if (e < 0.56 && P.mode !== 'bike') { p.x = P.pos.x + ((p.x - P.pos.x) / (e || 1)) * 0.56; p.z = P.pos.z + ((p.z - P.pos.z) / (e || 1)) * 0.56; }
        dk.hop = Math.min(Math.hypot(p.x - a.x, p.z - a.z), s * 1.3); a.kt = dk.hop < s * 0.3 ? (a.kt || 0) + dt : 0; a.x = p.x; a.z = p.z; a.yaw = dampAngle(a.yaw, Math.atan2(a.lui ? -tx : tx, a.lui ? -tz : tz), 5, dt); if (a.kt > 4) { a.kt = 0; a.diem.shift(); if (!a.diem.length) a.xong = true; } } } // kẹt quá bốn giây thì bỏ điểm ấy, nhắm điểm sau
    if (!a.diem.length) { dk.v = Math.max(0, dk.v - 5 * dt); dk.hop = 0; if (a.quay !== undefined) a.yaw = dampAngle(a.yaw, a.quay, 4, dt); a.yaw0 = a.yaw; }
    a.clip = a.diem.length && dk.v > 0.06 ? clipDi : clipDung; return !a.diem.length;
  }
  nhin(a, p, t = 0.4) { a.re = { t, look: { x: p.x, z: p.z } }; }
  // ----- cô bán vải: tháo dây → trải → đo → gấp → trao, có quãng nghỉ; dừng lại hỏi giữ đầu vải khi khách cần nhìn -----
  dat(st) { this.st = st; this.t = 0; }
  moiDuoc() { const { sim } = this, P = sim.g.player, K = this.n.khach, V = this.n.ban; if (this.st !== 'hoi' || this.gd || this.don || !V || !K || K.ve || P.mode !== 'walk' || this.yen < 0.25 || sim.g.story.busy || sim.by.props?.tay || sim.by.quay?.gd) return null; const [u, d] = choTrong(P.pos.x, P.pos.z); const [ku, kd] = choTrong(K.x, K.z); return d > 3.4 && d < D.quay.vai[1] && u > 0.6 && u < 5.4 && kd > 3.8 && ku > 0.4 && ku < 6.4 ? [u, d] : null; }
  offers() {
    if (!this.tv) return null; if (this.gd && this.gd.st === 'giu') return [{ text: '', act: () => this.buong('tay') }]; const q = this.moiDuoc(); if (!q) return null; const L = [];
    CUON.forEach(([u], i) => { const [x, z] = choRa(u, D.quay.vai[1] - 0.05); L.push({ id: `vai_${i + 1}`, kind: 'giu_vai', text: NHAN[i], pri: 3, d: Math.hypot(q[0] - u, q[1] - D.quay.vai[1]), at: { x, y: this.y + 0.95, z }, act: () => this.cam(i + 1) }); }); return L;
  }
  cam(l) {
    if (this.gd || !this.moiDuoc()) return false; const P = this.sim.g.player, [x, z] = choRa(...CUON[l - 1]); this.gd = { l, st: 'giu', t: 0, ok: 0, chung: 0, keo: 0, k: 0 }; P.giuMat = { x, z, v: 0.85, ben: choTrong(this.n.khach.x, this.n.khach.z)[0] < choTrong(P.pos.x, P.pos.z)[0] ? -1 : 1 }; P.vx = P.vz = 0; this.tv.cam(l); this.dem.giu++; this.sim.g.hud.giuTay?.(true); this.ghi('minh', 'cam' + l); this.tieng('vai', 0.5);
    if (!this.noi.meo) { this.noi.meo = 1; this.sim.g.hud.toast(T(this.sim.g.hud.touch ? 'v_meo_t' : 'v_meo'), 6); } return true;
  }
  tieng(n, vol, u = 3, d = 6.4) { const [x, z] = choRa(u, d); this.sim.by.sound?.emit(n, x, this.y + 1, z, { vol, ref: 2, rate: 0.9 + Math.random() * 0.2 }); }
  // buông: tự tay, kéo quá, lên truyện, đi xa, đổi giờ, xoá bản lưu. ngay: cất vải tức thì, không diễn
  buong(vi, ngay = false) { const G = this.gd, P = this.sim && this.sim.g.player; if (!G) return; this.gd = null; P.giuMat = null; this.sim.g.hud.giuTay?.(false); this.ghi('minh', 'buong_' + vi); if (ngay) { this.tv.an(); this.tv.hien(0, true); } else this.tha = 1.3; if (G.st === 'giu') { this.dem.buong++; if (!ngay) { this.noiCau(this.n.ban, 'buong', this.dem.buong, 2.6); this.dat('thu'); this.khachDi = 6; this.noi.hen = 0; } else this.dat('nghi'); } }
  // chỗ duy nhất ghi kết quả
  kep(l) {
    if (this.don) return false; const S = this.sim, c = S.clock, M = S.memory, V = VAI.ban.id, K = VAI.khach.id; this.don = { m: l, ngay: c.day, gio: c.h }; for (const id of [V, K]) { M.meet(id, 0.5); M.learn(id, 'giu_vai', { w: 0.95, x: l }); M.like(id, 0.2); M.of(id).giu = 1; } const [x, z] = choRa(...CUON[l - 1]); S.bus.emit('kep_mau', { x, z, who: 'minh', to: K, mag: 0.4, mau: l }); this.dem.kep++; this.tv.kepMau(l); this.ghi('ban', 'kep' + l); this.tieng('keo', 0.4); S.store(); return true;
  }
  giuVai(dt, P) {
    const G = this.gd, V = this.n.ban, K = this.n.khach, [u, d] = choTrong(P.pos.x, P.pos.z), [cu, cd] = CUON[G.l - 1], X = this.sim.g; G.t += dt; G.k = Math.min(1, G.k + dt / 0.35);
    if (P.mode !== 'walk' || X.story.busy || X.G.photo || !V || !K || !trongSanh(P.pos.x, P.pos.z, 1) || Math.hypot(u - cu, d - cd) > DAI + 1.2) { this.buong('roi', Math.hypot(u - cu, d - cd) > DAI + 2.5 || !V); return; }
    const f = Math.hypot(u - cu, d - cd) - 0.44, move = Math.hypot(P.vx, P.vz), qua = f - DAI * 0.985; if (qua > 0) { const x = cu + ((u - cu) / (f + 0.44)) * (DAI * 0.985 + 0.44), y = cd + ((d - cd) / (f + 0.44)) * (DAI * 0.985 + 0.44); [P.pos.x, P.pos.z] = choRa(x, y); G.keo = move > 0.5 ? G.keo + dt : Math.max(0, G.keo - dt); if (G.keo > 1.6) { this.buong('keo'); return; } } else G.keo = Math.max(0, G.keo - dt); // hết cây vải mà cứ lùi: vải tuột khỏi tay
    const cang = this.tv.cang, sang = this.den > 0.5 ? 'den' : d < 5 ? 'ro' : null, tot = cang > 0.83 && sang && f > 0; chatVai().userData.uni.uCang.value += ((cang > 0.8 ? 1 : 0) - chatVai().userData.uni.uCang.value) * (1 - Math.exp(-dt * 3));
    if (G.st === 'giu') { if (tot) { G.ok += dt; G.chung = 0; } else { G.ok = Math.max(0, G.ok - dt * 0.7); G.chung += dt; if (G.chung > 5 && G.t > 6) { G.chung = -7; this.noiCau(V, 'chung', 0, 2.8); } } if (G.t > 0.7 && !G.noi) { G.noi = 1; this.noiCau(V, this.den > 0.5 ? 'mua' : 'lui', this.dem.giu, 3); }
      if (G.ok > 0.7 && !G.theo) { G.theo = 1; const ben = P.giuMat.ben || 1; this.toi(K, [[clamp((u + cu) / 2 + 1.15 * ben, 0.4, 5.3), clamp((d + cd) / 2 - 0.35, 3.6, 5.5)]], 0.9, { quay: choHuong(Math.PI * (ben > 0 ? 1.62 : 0.38)) }); } if (G.ok > 2.6 && G.theo && !K.diem.length) { G.st = 'chot'; G.t = 0; this.ghi('khach', 'nhin'); this.noiCau(K, sang, 0, 2.8); } }
    else if (G.st === 'chot') { if (G.t > 2.6 && !G.c) { G.c = 1; this.noiCau(K, 'chot', G.l - 1, 3); } if (G.t > 4.2) { const l = G.l; this.kep(l); this.buong('xong'); this.noiCau(V, 'camon', 0, 4); this.dat('gapsau'); this.khachDi = 9; } }
    if (G.st === 'chot' && move > 0.05 && cang < 0.6) { G.st = 'giu'; G.ok = 0; G.c = 0; G.t = 5; } // chị đang nhìn mà mình bước lại thì vải chùng, chị đợi
  }
  ban(dt) {
    const V = this.n.ban, K = this.n.khach, P = this.sim.g.player, tv = this.tv, l = this.lop; if (!V) return; this.t += dt; const t = this.t, h = this.h, trua = this.trong(GIO.trua), den = (s) => t > s, ra = choHuong(0); let clip = 'stand', q = null; V.quay = ra;
    if (this.gd) { const G = this.gd, b = CUON[G.l - 1]; if (!V.diem.length && Math.abs(choTrong(V.x, V.z)[0] - b[0] - 0.05) > 0.2) this.toi(V, [[b[0] + 0.05, 7.5]], 0.8); clip = G.st === 'chot' && G.t > 2.9 ? 'gapvai' : G.ok > 1 ? 'dovai' : 'giuvai'; q = P.pos; }
    else if (trua && !this.don0) { clip = 'quat'; if (this.st !== 'trua') { this.dat('trua'); tv.trai(l, 0, 0, 0, 0, 0); } if (!this.noi.trua && this.gan(P, 4) && this.yen > 0.6) { this.noi.trua = 1; this.noiCau(V, 'trua', 0, 3.4); } }
    else if (h >= GIO.don || h < GIO.vai[0] + 0.25) { clip = Math.floor(t / 6) % 2 ? 'gapvai' : 'work'; if (this.st !== 'dondep') { this.dat('dondep'); tv.trai(l, 0, 0, 0, 0, 0); } }
    else switch (this.st) { // mon: đã hỏi mà Minh chỉ đứng xem, cô làm trọn một món cho khách cầm về rồi mới hỏi nữa
      case 'coi': clip = t < 1 ? 'stand' : 'work'; V.quay = t < 1.8 ? choHuong(Math.PI * 0.86) : ra; if (den(3.4)) { this.dat('trai'); this.tieng('vai', 0.35, 4.6); } break;
      case 'trai': clip = 'giuvai'; tv.trai(l, 4.1, 6.62, clamp(t / 1.8, 0, 1), 0, t); if (den(2.2)) this.dat('do'); break;
      case 'do': clip = 'dovai'; tv.trai(l, 4.1, 6.62, 1, 0, t); if (den(6.5)) { this.dat('gap'); this.tieng('keo', 0.3, 4.6); } break;
      case 'gap': clip = 'gapvai'; tv.trai(l, 4.1, 6.62, 1, clamp(t / 4.6, 0, 1), t); if (den(5.4)) { this.dat('goi'); this.tieng('vai', 0.3, 4.6); } break;
      case 'goi': clip = 'work'; tv.trai(l, 4.1, 6.62, 1, 1, 0); if (den(2.2)) this.dat('dua'); break;
      case 'dua': clip = 'duavai'; tv.trai(l, 0, 0, 0, 0, 0); if (K && !K.diem.length) q = K; if (den(2.4)) { this.dat('nghi'); this.vong++; if (this.mon && K) { this.noiCau(K, 'nho', 0, 2.8); this.khachDi = 3; } this.mon = 0; } break;
      case 'thu': this.mon = 0; clip = this.tha > 0 ? 'giuvai' : 'gapvai'; if (den(4)) this.dat('nghi'); break;
      case 'gapsau': clip = 'gapvai'; if (den(6)) this.dat('nghi'); break;
      case 'hoi': { clip = this.gan(P, 4.6) ? 'chi' : 'giuvai'; q = this.gan(P, 6) ? P.pos : K; if (clip === 'chi' && t % 9 > 2.4) clip = 'giuvai'; if (this.gan(P, 4.2) && this.yen > 0.2 && !(this.noi.moi > this.sim.clock.play - 25) && this.moiDuoc()) { this.noi.moi = this.sim.clock.play; this.noiCau(V, 'nhan', 0, 3.4); this.t = 0; } if (!this.duocHoi() || t > (this.gan(P, 9) ? 30 : 14)) { this.mon = 1; this.dat(this.duocHoi() ? 'coi' : 'nghi'); } break; }
      default: clip = t % 11 < 6 ? 'work' : 'stand'; this.st = 'nghi'; if (this.duocHoi() && !this.khachDi && (den(5) || (this.gan(P, 6) && den(0.6)))) this.dat('hoi'); else if (den(9 + 5 * hash(this.vong, 7))) this.dat('coi');
    }
    if (this.st !== 'hoi' && !this.gd && this.duocHoi() && !this.khachDi && this.gan(P, 4.6) && this.yen > 0.15 && !this.mon && (this.st === 'do' || this.st === 'nghi' || this.st === 'coi')) { tv.trai(l, 0, 0, 0, 0, 0); this.dat('hoi'); }
    if (this.don && !this.gd && this.gan(P, 3.4) && this.yen > 0.5 && this.sim.clock.day > this.don.ngay && this.noi.nhoBan !== this.sim.clock.day && this.daGiao && this.sim.memory.recall(V.pid, 'giu_vai')) { this.noi.nhoBan = this.sim.clock.day; this.noiCau(V, 'nhoBan', this.don.m - 1, 4.2); q = P.pos; }
    const cho = CHO_BAN; if (!this.gd && !V.diem.length && V.xong !== 2) { const [vu, vd] = choTrong(V.x, V.z), tu = ['trai', 'do', 'gap', 'goi', 'dua', 'coi'].includes(this.st) ? 4.65 : cho[0]; if (Math.hypot(vu - tu, vd - cho[1]) > 0.3) this.toi(V, [[tu, cho[1]]], 0.8); }
    this.buoc(V, dt, 'walk', clip); if (q) this.nhin(V, q);
  }
  gan(P, r) { const [u, d] = choTrong(P.pos.x, P.pos.z); return Math.hypot(u - 3, d - 6.2) < r && trongSanh(P.pos.x, P.pos.z, 1); }
  duocHoi() { const K = this.n.khach; return !this.don && !!K && !K.ve && !this.trong(GIO.trua) && this.h < GIO.don && this.h >= GIO.vai[0] + 0.25; }
  // ----- chị khách: vào bằng cửa giữa, xem vải, tránh người vác, về bằng cửa bên; có quãng vắng -----
  khach(dt) {
    let K = this.n.khach; const { clock: c, g } = this.sim, P = g.player, mo = this.trong(GIO.vai) && !this.trong(GIO.trua) && this.h < GIO.don - 0.1 && this.h > GIO.vai[0] + 0.3; this.vang = Math.max(0, this.vang - dt * (this.gan(P, 4.6) ? 3 : 1)); // có người đứng đợi ở quầy thì chị vào sớm hơn
    const doi = !this.don && this.gan(P, 4.6) && this.yen > 0.4 && !(this.noi.moi > c.play - 40);
    if (!K) { if (mo && !this.don && !this.gd && this.vang <= 0) { K = this.goi('khach', 1.6, -7.5, choHuong(Math.PI)); this.toi(K, [[0.9, -1.4], [0.9, 1.2], DOI], 1.05, { quay: choHuong(Math.PI * 0.8) }); } return; }
    if (this.khachDi > 0 && !this.gd && (this.khachDi -= dt) <= 0) this.khachDi = 0; const di = !mo || (this.khachDi === 0 && this.khachDiR); if (this.khachDi > 0) this.khachDiR = 1;
    if (di && !K.ve && !this.gd) { K.ve = 1; this.khachDiR = 0; this.khachDi = 0; const [u, d] = choTrong(K.x, K.z); this.toi(K, [...(d > 2.6 ? [[Math.max(u, 5), 4], [12.6, 3.6]] : []), [13.6, 1.2], [13.6, -1.6], [20, -4.4], [34, -4.4]], 1.15); this.ghi('khach', 've'); }
    if (K.ve && mo && doi && this.st !== 'dua') { const [u, d] = choTrong(K.x, K.z); if (u < 20) { K.ve = 0; this.khachDi = this.khachDiR = 0; this.toi(K, [...(d < 2.6 ? [[13.6, Math.min(d, -1.6)], [13.6, 1.2], [12.6, 3.6]].filter((q) => q[1] > d - 0.1) : []), [Math.min(u, 6.2), 4.3]], 1.05); this.ghi('khach', 'ngoai'); } } // vừa về mà thấy cô có người đợi: ngoái lại, quay vào
    const V = this.n.vac, gd = this.gd, xem = this.st === 'hoi' || gd; if (!K.ve) { const muon = xem ? this.choXem(K) : ['coi', 'trai', 'do', 'gap', 'goi', 'dua'].includes(this.st) ? [4.95, 5.6] : this.gan(P, 9) ? [5.05, 5.1] : DOI, [u, d] = choTrong(K.x, K.z); K.quay = xem || muon !== DOI ? choHuong(Math.PI) : choHuong(Math.PI * 0.75);
      const ne = V && V.dk.v > 0.2 && Math.hypot(V.x - K.x, V.z - K.z) < 2.1 && !xem; if (ne && !K.ne) { K.ne = 2.6; this.toi(K, [[Math.min(u + 1, 1.9), Math.min(d + 0.35, 5.7)]], 1.1, { quay: Math.atan2(V.x - K.x, V.z - K.z) }); this.ghi('khach', 'ne'); } K.ne = Math.max(0, (K.ne || 0) - dt); if (!K.ne && !K.diem.length && !(gd && gd.theo) && Math.hypot(u - muon[0], d - muon[1]) > 0.35) this.toi(K, [muon], 0.95, { quay: K.quay }); if (gd && gd.theo) K.quay = Math.atan2(...this.huongVai(K)); }
    this.buoc(K, dt, 'walk', gd && gd.theo ? 'xemvai' : xem || this.st === 'do' ? 'xemvai' : this.st === 'dua' ? 'duavai' : 'dung'); if (this.st === 'dua' && !gd) K.clip = K.diem.length ? K.clip : 'stand'; if (gd) this.nhin(K, { x: (P.pos.x + choRa(...CUON[gd.l - 1])[0]) / 2, z: (P.pos.z + choRa(...CUON[gd.l - 1])[1]) / 2 }); else if (xem && this.gan(P, 5)) this.nhin(K, P.pos);
    if (K.ve && (!K.diem.length || (choTrong(K.x, K.z)[1] < -3 && Math.hypot(K.x - P.pos.x, K.z - P.pos.z) > 32))) { this.bo('khach'); this.vang = 18 + 24 * hash(this.vong, c.day + 3); }
  }
  // chỗ đứng xem: bình thường bên phải đầu vải; Minh đứng chắn mất lối thì chị xem ngay từ bên này
  choXem(K) { const P = this.sim.g.player.pos, [pu, pd] = choTrong(P.x, P.z), [u] = choTrong(K.x, K.z); if (this.gd && P && this.sim.g.player.giuMat?.ben < 0) return [CUON[this.gd.l - 1][0] - 1.3, 5.85]; return !this.gd && pd > 4.7 && pu < XEM[0] + 0.5 && u < pu ? [clamp(pu - 0.95, 0.9, 3.4), 5.55] : XEM; }
  huongVai(K) { const P = this.sim.g.player.pos, [x, z] = choRa(...CUON[this.gd.l - 1]); return [(P.x + x) / 2 - K.x, (P.z + z) / 2 - K.z]; }
  // ----- chú vác hàng: cuộn vải dài ngoài cửa → vác lên vai → lùi qua cửa giữa cho lọt cuộn dài → gian để kiện → nghỉ -----
  vac(dt) {
    let A = this.n.vac; const mo = this.trong([GIO.sanh[0] + 0.2, GIO.vai[1]]) && !this.trong(GIO.trua), P = this.sim.g.player; if (!A) { if (!mo) return; A = this.goi('vac', -4.4, 5.4, choHuong(Math.PI)); this.vacS = 'nghi'; this.vacT = 2 + 5 * hash(this.sim.clock.day, 11); } this.vacT -= dt; const s = this.vacS, het = this.vacT <= 0; let di = 'walk', dung = 'stand';
    if (!mo && !A.ve && s === 'nghi') { A.ve = 1; this.toi(A, [[-1.5, 3.6], [-1.5, -1.6], [-20, -4.4], [-34, -4.4]], 1.2); }
    if (A.ve) { this.buoc(A, dt, 'walk', 'stand'); if (!A.diem.length || (choTrong(A.x, A.z)[1] < -3 && Math.hypot(A.x - P.pos.x, A.z - P.pos.z) > 32)) this.bo('vac'); return; }
    if (s === 'nghi') { dung = this.vacT > 6 ? 'lean' : 'stand'; A.quay = choHuong(0.35); if (het) { this.vacS = 'ra'; this.toi(A, [[-1.9, 4.2], [-1.6, 1.4], [-1.9, -1.3], [-4.7, -0.95]], 1.15, { quay: choHuong(Math.PI) }); } }
    else if (s === 'ra') { if (!A.diem.length) { this.vacS = 'boc'; this.vacT = 1.9; } } else if (s === 'boc') { dung = 'nhat'; if (het) { this.vacS = 'vao'; A.vat = 1; A.cuonC = [[0.36, 0.1, 0.06], [0.06, 0.14, 0.12], [0.46, 0.38, 0.24]][this.vong % 3]; this.toi(A, [[-1.5, -1.9]], 0.8, { quay: choHuong(0) }); } }
    else if (s === 'vao') { di = 'di_vac'; dung = 'vac'; if (!A.diem.length) { this.vacS = 'xoay'; this.vacT = 1.3; } } else if (s === 'xoay') { dung = 'vac'; A.quay = choHuong(0); if (het) { this.vacS = 'lui'; this.toi(A, [[-1.4, 0.2], [-1.4, 2.7]], 0.55, { lui: true, quay: choHuong(0) }); this.ghi('vac', 'lui'); } }
    else if (s === 'lui') { di = 'di_lui'; dung = 'vac'; if (!A.diem.length) { this.vacS = 'quay'; this.vacT = 1.5; } } else if (s === 'quay') { dung = 'vac'; A.quay = choHuong(-Math.PI * 0.78); if (het) { this.vacS = 'cat'; this.toi(A, [[-2.6, 4.2], [-4.3, 5.7]], 0.8, { quay: choHuong(Math.PI) }); } }
    else if (s === 'cat') { di = 'di_vac'; dung = 'vac'; if (!A.diem.length) { this.vacS = 'dat'; this.vacT = 1.6; this.tieng('do_got', 0.18, -4.3, 6.4); } } else if (s === 'dat') { dung = 'chong'; A.vat = 0; if (het) { this.vacS = 'nghi'; this.vacT = 14 + 14 * hash(this.vong + 5, this.sim.clock.day); } }
    if (A.vat && A.ke > 0.5 && !(this.noi.nhuong > this.sim.clock.play - 14)) { this.noi.nhuong = this.sim.clock.play; this.noiCau(A, 'nhuong', this.dem.nhuong = (this.dem.nhuong || 0) + 1, 2.6); this.nhin(A, P.pos, 1); }
    if (A.vat && A.dk.v > 0.1) { const f = P.pos, dx = f.x - A.x, dz = f.z - A.z, m = Math.hypot(dx, dz); if (m < 0.75 && P.mode === 'walk' && !this.gd) { const p = { x: f.x + (dx / (m || 1)) * dt * 0.5, z: f.z + (dz / (m || 1)) * dt * 0.5 }; this.sim.g.nav.collide(p, 0.3, false, this.y); f.x = p.x; f.z = p.z; } }
    this.buoc(A, dt, di, dung);
  }
  // chị khách ở tiệm của mình, từ hôm nhận vải. Một người chỉ ở một nơi
  oTiem(px, pz) {
    const T0 = this.trong([GIO.giao, 18.5]) && this.daGiao && Math.hypot(px - TIEM.x, pz - TIEM.z) < 55, a = this.n.khach; if (a && !a.the && Math.hypot(px - CHO.x, pz - CHO.z) > 90) this.bo('khach'); if (!T0) { if (a && a.the) this.bo('khach'); return; }
    const K = this.goi('khach', 0, 0, Math.atan2(...TIEM.n), this.tiem(...TIEM.dung)); K.the = 1; K.left = null; K.quay = Math.atan2(...TIEM.n); K.gy = undefined; const d = Math.hypot(K.x - px, K.z - pz), c = this.sim.clock; K.dk.v = K.dk.hop = 0; K.clip = Math.floor(c.play / 9) % 3 === 1 ? 'xemvai' : 'dung'; if (d < 6) this.nhin(K, this.sim.g.player.pos); if (d < 4.5 && this.yen > 0.4 && this.noi.nhoKhach !== c.day && this.sim.memory.recall(K.pid, 'giu_vai')) { this.noi.nhoKhach = c.day; this.noiCau(K, 'nhoKhach', this.don.m - 1, 4.6); }
  }
  // hai tay Minh: đưa ra trước, ngang bụng; vải kéo càng căng tay càng duỗi. Gọi sau khi khung xương đã diễn xong khung này
  tay(P) { const k = this.gd ? this.gd.k : 0; if (!k || P.mode !== 'walk') return null; const s = Math.sin(P.yaw), c = Math.cos(P.yaw), f = 0.3 + 0.12 * clamp((this.tv.cang - 0.5) * 2, 0, 1), y = P.y + 1.07, o = []; P.root.updateMatrixWorld(true); for (const [n, e] of [['L', 1], ['R', -1]]) { voiTay(P, n, new THREE.Vector3(P.pos.x + s * f + c * e * 0.25, y, P.pos.z + c * f - s * e * 0.25), k); _v.set(0.085, 0, 0); P.bones[`Bip01_${n}_Hand`].localToWorld(_v); const [u, d] = choTrong(_v.x, _v.z); o.push([u, _v.y - this.y, -d]); } o.sort((a, b) => a[0] - b[0]); return [...o[0], ...o[1]]; }
  update(dt) {
    if (!this.tv) return; const g = this.sim.g, P = g.player, c = this.sim.clock, px = P.pos.x, pz = P.pos.z, xa = Math.hypot(px - CHO.x, pz - CHO.z), now = c.day * 24 + c.h, nhay = this.cu !== null && Math.abs(now - this.cu) > 0.25; this.cu = now; this.yen = Math.abs(P.speed) < 0.4 ? this.yen + dt : 0;
    if (nhay) { this.buong('gio', true); for (const k in this.n) this.bo(k); this.dat('nghi'); this.vang = 0; this.khachDi = 0; this.khachDiR = 0; this.tv.an(); this.tv.hien(0, true); } // tua giờ: dựng lại theo giờ mới
    // tiệm Hàng Ngang
    { const d = Math.hypot(px - TIEM.x, pz - TIEM.z), m = this.daGiao ? this.don.m : 0, on = d < 110 && this.trong(GIO.tiem); if (m !== this.treoM) { this.treoM = m; this.treo.geometry.dispose(); this.treo.geometry = vaiTreo(m); } this.treo.visible = on; if (d < 70 || (this.n.khach && this.n.khach.the)) this.oTiem(px, pz); }
    // hàng hoá và đèn
    const mo = this.trong(GIO.vai), gan = xa < 170, H = this.hang, sang = this.canDen; if (H) { const f = this.phuK === undefined || nhay || !gan ? (mo ? 0 : 1) : clamp(this.phuK + (mo ? -dt : dt) / 3.2, 0, 1); if (f !== this.phuK) { this.phuK = f; H.phu.scale.y = Math.max(0.02, f * f * (3 - 2 * f)); H.phu.updateMatrix(); } H.mo.visible = gan && f < 1; H.trong.visible = H.mo.visible && trongSanh(g.camera.position.x, g.camera.position.z, 4); H.phu.visible = gan && f > 0; /* bạt kéo lên dần trong ba giây, không bật ra trước mắt */ H.trua.visible = gan && mo && (this.trong(GIO.trua) || this.h >= GIO.don || this.h < GIO.vai[0] + 0.25); const dem = !this.trong(GIO.sanh), lit = skyU.uLit.value > 0.02; H.denMo.visible = gan && !dem && lit; H.denDem.visible = gan && dem; } this.tv.mesh.visible = xa < 90 && mo && !this.trong(GIO.trua) && this.h < GIO.don;
    const mode = !gan ? 0 : this.trong(GIO.sanh) ? (sang ? 2 : 0) : 1; if (mode !== this.dm) { this.dm = mode; g.denCho && g.denCho(this.boDen(mode)); } this.den += ((mode === 2 ? 1 : 0) - this.den) * (1 - Math.exp(-dt * 6)); { const u = skyU.uChoHat, m = c.nang ? 1.55 : 1; u.value = nhay || this.hatMoi === undefined ? m : u.value + (m - u.value) * (1 - Math.exp(-dt * 0.8)); this.hatMoi = 1; } skyU.uChoDen.value = this.den < 0.01 ? 0 : this.den;
    if (xa > 110) { if (this.gd) this.buong('xa', true); for (const k in this.n) if (!this.n[k].the) this.bo(k); return; }
    if (this.trong(GIO.vai)) { if (!this.n.ban) { this.goi('ban', ...CHO_BAN, choHuong(0)); this.dat('nghi'); } this.n.ban.ve = 0; if (!this.n.khach && !this.don && !this.vaoRoi) { this.vaoRoi = 1; const K = !this.trong(GIO.trua) && this.h < GIO.don - 0.1 && this.h > GIO.vai[0] + 0.3 && this.goi('khach', ...DOI, choHuong(Math.PI * 0.8)); if (K) K.quay = choHuong(Math.PI * 0.8); } this.ban(dt); }
    else if (this.n.ban) { const V = this.n.ban; if (this.gd) this.buong('dong'); if (!V.ve) { V.ve = 1; this.tv.trai(3, 0, 0, 0, 0, 0); this.toi(V, [[1.1, 7.5], [0.4, 4.6], [0.6, -1.6], [-20, -4.4], [-34, -4.4]], 1.05); } this.buoc(V, dt, 'walk', 'stand'); if (!V.diem.length || (choTrong(V.x, V.z)[1] < -3 && Math.hypot(V.x - px, V.z - pz) > 32)) this.bo('ban'); }
    if (!this.n.khach || !this.n.khach.the) this.khach(dt); this.vac(dt); if (this.gd) this.giuVai(dt, P);
    if (this.tv.che === 'tay') { if (!this.gd) this.tha -= dt; this.tv.buoc(Math.min(dt, 0.05), this.gd ? this.tay(P) : null, 0.4); } if (!this.gd) { const u = chatVai().userData.uni.uCang; u.value *= Math.exp(-dt * 2); }
    if (this.don && !this.tv.mauOn) { this.tv.mauOn = 1; this.tv.kepMau(this.daGiao ? 0 : this.don.m); }
  }
  boDen(mode) { if (!mode) return new Float32Array(0); const L = []; if (mode === 1) { const [x, z] = choRa(0, 4.4); L.push(x, this.y + 3.3, z, 6, 3, 24); } else { for (const [c] of D.cua) for (const s of [-1, 1]) { const [x, z] = choRa(c + s * 2.4, 4.4); L.push(x, this.y + 3.45, z, 6.5, 4, 24); } const [x, z] = choRa(D.den[0], D.den[2]); L.push(x, this.y + D.den[1], z, 5, 3, 24); } return new Float32Array(L); }
}
