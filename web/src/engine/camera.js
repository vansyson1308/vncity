// Hai cách nhìn: sau lưng (mặc định) và bằng chính mắt mình (phím C). Đi bộ thì khung hình nhún theo nhịp bước, ngồi xe thì nghiêng theo cua,
// tất cả rất khẽ; calm = true (Cài đặt, hoặc máy đặt giảm chuyển động) thì tắt hết nhún, nghiêng, rung và đổi góc rộng.
// Camera góc ba: xoay quanh nhân vật bằng chuột/cảm ứng, tự về sau lưng khi đang chạy xe, không chui vào tường.
import * as THREE from 'three';
import { clamp, damp, dampAngle, wrapAngle } from '../core/util.js';
import { BikeCam } from '../actors/bike-cam.js';

export class FollowCamera {
  constructor(camera, nav) {
    this.cam = camera; this.nav = nav;
    this.yaw = 0; this.pitch = 0.2; this.dist = 4.6; this.zoom = 1; this.cur = 4.6;
    this.target = new THREE.Vector3(); this.shake = 0; this.fov = 58; this.cine = null; this._first = true;
    this.sens = 0.0026; this.first = false; this.calm = false; this.roll = 0; this.lens = 1; this.pyaw = 0; this.bob = 0;
  }
  snap(player) { this.yaw = player.yaw + Math.PI; this.pyaw = player.yaw; this._first = true; }

  // Soi ảnh cũ: hold = { x, y, z, yaw, pitch, fov, k } kéo máy về đúng tư thế của người chụp năm xưa (k = 0..1). yaw: hướng nhìn (sin, cos) như player.yaw.
  update(dt, player, input) {
    this.move(dt, player, input); (this.bike || (this.bike = new BikeCam())).apply(this, dt, player, this.first); const o = this.hold; if (!o || !(o.k > 0)) return;
    const c = this.cam, q = this._hq || (this._hq = new THREE.Object3D()), cp = Math.cos(o.pitch), k = o.k * o.k * (3 - 2 * o.k); q.position.set(o.x, o.y, o.z);
    this._ht = (this._ht || new THREE.Vector3()).set(o.x - Math.sin(o.yaw) * cp, o.y - Math.sin(o.pitch), o.z - Math.cos(o.yaw) * cp); q.lookAt(this._ht); // Object3D quay +z về đích, máy ảnh nhìn theo -z
    c.position.lerp(q.position, k); c.quaternion.slerp(q.quaternion, k);
  }
  move(dt, player, input) {
    if (this.first) return this.updateFirst(dt, player, input);
    this.lensTo(dt, player);
    const riding = player.mode === 'bike', speed = Math.abs(player.speed);
    if (input) {
      this.yaw -= input.look.x * this.sens; this.pitch = clamp(this.pitch + input.look.y * this.sens * 0.8, -0.35, 1.25);
      if (this.photo) this.lens = clamp(this.lens * (1 + input.zoom * 0.09), 0.35, 1.25); else if (input.zoom) this.zoom = clamp(this.zoom * (1 + input.zoom * 0.12), 0.55, 2.6);
      // đang chạy mà không đụng chuột thì camera trôi về sau lưng
      const idle = (performance.now() - input.lastLook) / 1000;
      if (idle > (riding ? 0.9 : 2.5) && speed > (riding ? 1.2 : 2.2)) this.yaw = dampAngle(this.yaw, player.yaw + Math.PI, riding ? 2.4 : 0.9, dt);
    }
    const sit = player.mode === 'sit', want = (riding ? 5.6 + speed * 0.12 : sit ? 3.5 : 4.4) * this.zoom;
    this.dist = damp(this.dist, want, 4, dt);
    const head = riding ? 1.45 : sit ? 1.05 : 1.55;
    const tx = player.pos.x, ty = player.y + head, tz = player.pos.z;
    if (this._first || this.target.distanceToSquared({ x: tx, y: ty, z: tz }) > 400) { this.target.set(tx, ty, tz); this._first = false; }
    else { this.target.x = damp(this.target.x, tx, 18, dt); this.target.z = damp(this.target.z, tz, 18, dt); this.target.y = damp(this.target.y, ty, 9, dt); }
    const cp = Math.cos(this.pitch), dx = Math.sin(this.yaw) * cp, dy = Math.sin(this.pitch), dz = Math.cos(this.yaw) * cp;
    // Va chạm. Người chơi luôn đứng ngoài mọi khối đặc, nên camera chỉ cần không vượt qua bức tường nào tính từ đầu nhân vật:
    // bắn tia từ đầu nhân vật tới đúng vị trí camera muốn đứng (đã cộng độ lệch ngang), dừng trước tường 0,35 m.
    // Sau đó coi camera là một vòng tròn bán kính 0,5 m và đẩy nó ra khỏi tường bên cạnh, để mặt cắt gần của ống kính
    // (0,3 m) không bao giờ cắt vào trong khối nhà. Camera có thể áp sát đầu nhân vật; khi đó nhân vật được ẩn đi.
    const want3 = this.dist, flat = Math.hypot(dx, dz);
    const sideW = riding ? 0 : 0.38 * Math.min(1, this.cur / 3), rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    let d = want3;
    if (flat > 0.02) {
      const ox = dx * want3 + rx * sideW, oz = dz * want3 + rz * sideW, ol = Math.hypot(ox, oz) || 1;
      const hit = this.nav.raycast(tx, tz, ox / ol, oz / ol, ol + 0.5, ty, (dy * want3) / ol);
      if (hit < ol + 0.5) d = Math.max(0.05, ((hit - 0.35) / ol) * want3);
    }
    // Ô tô, xe buýt đứng giữa ống kính và mình: tiến lại gần mình cho khỏi thành một mảng sơn choán khung hình. Xe đi ngang vụt tới nên lùi tiến có nhịp, không giật.
    // Nhấc máy lên là nhìn qua được nóc xe con thì nhấc, giữ nguyên khoảng cách; chỉ xe buýt, xe quá sát mới phải tiến lại (vòng 7: đi trước mũi ô tô là máy áp gáy suốt cả đoạn vào quán kem).
    let o = 1, nang = 0; if (flat > 0.02) { const xe = (h) => this.behindCar(tx, ty, tz, dx * d + rx * sideW, dy * d + h, dz * d + rz * sideW); o = xe(0); if (o < 0.98) for (const h of [0.8, 1.6, 2.4]) if (xe(h) >= 0.98) { nang = h; o = 1; break; } }
    this.nang = damp(this.nang || 0, nang, nang > (this.nang || 0) ? 7 : 1.6, dt); this.shy = damp(this.shy ?? 1, o, o < (this.shy ?? 1) ? 6 : 2, dt); if (d * this.shy < d - 0.02) d = Math.max(1.3, d * this.shy);
    this.cur = d < this.cur ? d : damp(this.cur, d, 5, dt);
    const c = this.cam, side = sideW * Math.min(1, this.cur / Math.max(0.5, want3));
    const P = this._p || (this._p = { x: 0, z: 0 });
    P.x = tx + dx * this.cur + rx * side; P.z = tz + dz * this.cur + rz * side;
    const cy = Math.max(player.y + 0.35, ty + dy * this.cur + this.nang * Math.min(1, this.cur / Math.max(0.5, want3)));
    if (cy < 9) { // dưới tầm mái nhà: giữ khoảng hở với tường hai bên
      const bx = P.x, bz = P.z; this.nav.collide(P, 0.5, true, player.y > 0.7 ? player.y : 0);
      // nếu bị đẩy sang phía bên kia một bức tường (góc hẹp) thì lui hẳn về sát đầu nhân vật
      const mx = P.x - tx, mz = P.z - tz, ml = Math.hypot(mx, mz);
      if ((P.x !== bx || P.z !== bz) && ml > 0.3 && this.nav.raycast(tx, tz, mx / ml, mz / ml, ml + 0.3, ty, (cy - ty) / ml) < ml + 0.3) { P.x = tx + dx * 0.05; P.z = tz + dz * 0.05; this.cur = 0.05; }
    }
    c.position.set(P.x, cy, P.z);
    this.close = Math.hypot(P.x - tx, P.z - tz, cy - ty); // main.js ẩn nhân vật khi camera áp sát (dưới 0,8 m)
    if (this.shake > 0.001 && !this.calm) { c.position.x += (Math.random() - 0.5) * this.shake; c.position.y += (Math.random() - 0.5) * this.shake; this.shake *= Math.exp(-dt * 9); }
    if (this.close < 0.5) c.lookAt(tx - dx * 4, ty - dy * 4 + 0.1, tz - dz * 4); else c.lookAt(tx + rx * side, ty + 0.1, tz + rz * side);
    this.quaVai(dt, player, tx, ty, tz, dx, dy, dz, rx, rz);
    if (c.aspect < 1 && !this.photo) c.rotateX(0.17 * clamp((this.close - 1) / 2, 0, 1)); // màn dọc: ngẩng máy lên cho người nằm ở phần ba dưới, đỡ nửa màn toàn mặt đường
    if (!this.calm && !this.photo) { // hơi thở của người cầm máy: nhún theo bước chân, ngả nhẹ theo xe
      const b = this.step(dt, player); c.position.y += b * 0.018; this.roll = damp(this.roll, riding ? -player.lean * 0.16 : 0, 5, dt); c.rotateZ(this.roll); }
  }
  // Đang giữ đầu tấm vải (player.giuMat): máy dạt sang một bên vai (giuMat.ben: 1 trái, -1 phải, phía không có người đứng xem), thấp hơn đầu một chút, để thấy tay, vải và người bên kia quầy, kể cả khi lưng sát tường. Hướng xoay vẫn của người chơi; buông tay thì về chỗ cũ.
  quaVai(dt, player, tx, ty, tz, dx, dy, dz, rx, rz) {
    this.vai = damp(this.vai || 0, player.giuMat && player.mode === 'walk' && !this.photo ? 1 : 0, 3.2, dt); if (this.vai < 0.01) { this.vai = 0; return; }
    if (player.giuMat) this.benVai = player.giuMat.ben || 1; const ben = this.benVai || 1, N = this.nav, k = this.vai * this.vai * (3 - 2 * this.vai), l = Math.hypot(dx, dz) || 1, bx = dx / l, bz = dz / l, s = Math.max(0, Math.min(this.cam.aspect < 1 ? 1.25 : 1.7, N.raycast(tx, tz, -rx * ben, -rz * ben, 2.2, ty, 0) - 0.4)), ax = tx - rx * s * ben, az = tz - rz * s * ben, b = Math.max(0, Math.min(2.1 * this.zoom, N.raycast(ax, az, bx, bz, 5, ty, 0) - 0.4)); if (Math.hypot(s, b) < 0.95) return;
    const c = this.cam, q = this._vq || (this._vq = new THREE.Object3D()), t = this._vt || (this._vt = new THREE.Vector3()); q.position.set(ax + bx * b, Math.max(player.y + 0.5, ty + 0.12 + dy * 1.6), az + bz * b); t.set(2 * q.position.x - (tx - bx * 1.5), 2 * q.position.y - (ty - 0.42 - dy * 0.5), 2 * q.position.z - (tz - bz * 1.5)); q.lookAt(t); // Object3D quay +z về đích, máy ảnh nhìn theo -z
    c.position.lerp(q.position, k); c.quaternion.slerp(q.quaternion, k); this.close = Math.hypot(c.position.x - tx, c.position.z - tz, c.position.y - ty);
  }
  // phần đoạn thẳng từ đầu nhân vật tới máy (0..1) còn thoáng, tính theo hộp của ô tô (nới 0,45 m) ở quanh đó
  behindCar(x, y, z, vx, vy, vz) {
    let t = 1; for (const a of this.xe || []) {
      if (a.type < 3 || Math.abs(a.x - x) > 14 || Math.abs(a.z - z) > 14) continue; const bus = a.type === 5, hl = (bus ? 4.5 : 2.2) + 0.45, hw = (bus ? 1.2 : 0.9) + 0.45, top = (a.y || 0) + (bus ? 3.1 : 1.55) + 0.3, s = Math.sin(a.yaw), c = Math.cos(a.yaw), px = x - a.x, pz = z - a.z;
      let t0 = 0, t1 = 1; for (const [p, v, h] of [[px * s + pz * c, vx * s + vz * c, hl], [px * c - pz * s, vx * c - vz * s, hw], [y - top + 5, vy, 5]]) { if (Math.abs(v) < 1e-5) { if (Math.abs(p) > h) { t0 = 2; break; } continue; } const u = (-h - p) / v, w = (h - p) / v; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); }
      if (t0 < t1 && t0 > 0) t = Math.min(t, t0); }
    return t;
  }
  // nhịp bước: -1..1, tắt dần khi đứng lại
  step(dt, player) { const w = player.mode === 'walk' ? clamp(player.speed / 1.6, 0, 1.3) : 0; this.bob = damp(this.bob, w, 6, dt); return -Math.cos(player.stepPhase * Math.PI * 2) * this.bob; }
  // góc ống kính: rộng dần theo tốc độ; khi chụp ảnh thì lăn chuột (hay kéo hai ngón) để kéo gần
  lensTo(dt, player) {
    const c = this.cam, rong = c.aspect < 1 ? clamp(2 * Math.atan(0.41 / c.aspect) * 57.3, 58, 76) : 58, base = this.first ? Math.max(66, rong) : rong, speed = Math.abs(player.speed); if (this.photo) this.lens = clamp(this.lens, 0.35, 1.25);
    const fov = this.fovHold ? this.fovHold : this.photo ? base * this.lens : base + (this.calm ? 0 : clamp(speed - 3, 0, 14) * (c.aspect < 1 ? 0.5 : 0.85)), near = this.first ? 0.12 : 0.3;
    if (Math.abs(fov - this.fov) > 0.05 || c.near !== near) { this.fov = damp(this.fov, fov, this.photo ? 9 : 3, dt); c.fov = this.fov; c.near = near; c.updateProjectionMatrix(); }
  }
  // Nhìn bằng mắt mình: ngồi xe thì hướng nhìn quay theo xe, vẫn ngoái được; đi bộ thì người đi theo hướng nhìn.
  updateFirst(dt, player, input) {
    const riding = player.mode === 'bike', c = this.cam; this.lensTo(dt, player);
    const dy = wrapAngle(player.yaw - this.pyaw); this.pyaw = player.yaw; if (riding && Math.abs(dy) < 0.5) this.yaw += dy;
    if (input) {
      const k = this.sens * (this.photo ? this.lens : 1); this.yaw -= input.look.x * k; this.pitch = clamp(this.pitch + input.look.y * k * 0.8, -1.2, 1.3);
      if (this.photo) this.lens = clamp(this.lens * (1 + input.zoom * 0.09), 0.35, 1.25);
      const idle = (performance.now() - input.lastLook) / 1000; if (riding && idle > 1.2 && Math.abs(player.speed) > 1.2) { this.yaw = dampAngle(this.yaw, player.yaw + Math.PI, 2.2, dt); this.pitch = damp(this.pitch, 0.06, 1.2, dt); }
    }
    const b = this.calm || this.photo ? 0 : this.step(dt, player), side = this.calm || this.photo ? 0 : Math.sin(player.stepPhase * Math.PI + (player.stepSide ? Math.PI : 0)) * this.bob;
    const fwd = riding ? -0.2 : 0.1, eye = riding ? 1.44 : player.mode === 'sit' ? 1.02 : 1.6, tx = player.pos.x, tz = player.pos.z; this._eyeY = this._first ? player.y + eye : damp(this._eyeY, player.y + eye + (riding ? player.bump : 0), riding ? 16 : 11, dt); this._first = false;
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), lean = riding ? player.lean : 0, rx = Math.cos(player.yaw), rz = -Math.sin(player.yaw);
    c.position.set(tx - rx * lean * 0.7 + Math.cos(this.yaw) * side * 0.012 + Math.sin(player.yaw) * fwd, this._eyeY + b * 0.022, tz - rz * lean * 0.7 - Math.sin(this.yaw) * side * 0.012 + Math.cos(player.yaw) * fwd);
    if (this.shake > 0.001) { if (!this.calm) c.position.y += (Math.random() - 0.5) * this.shake * 0.5; this.shake *= Math.exp(-dt * 9); }
    const cp = Math.cos(this.pitch); c.lookAt(c.position.x + fx * cp, c.position.y - Math.sin(this.pitch), c.position.z + fz * cp);
    this.roll = damp(this.roll, this.calm ? 0 : lean * -0.32, 6, dt); c.rotateZ(this.roll + side * 0.002); this.close = 0; this.target.set(tx, player.y + eye, tz);
  }
}
export { wrapAngle };
