// Minh, anh xe ôm phố cổ: đi bộ, chạy, lên xuống xe máy. Xe chạy kiểu arcade: dễ lái, nghiêng khi vào cua,
// đâm vào tường chỉ khựng lại và lảo đảo chứ không ngã, không hỏng (xem docs/17, mục thiết kế).
import * as THREE from 'three';
import { clamp, damp, dampAngle, wrapAngle, lerp } from '../core/util.js';
import { CURB } from '../world/data.js';
import { G } from '../core/geo.js';
import { xeMinh } from '../models/xe-minh.js';
import { propGeometry } from '../world/materials.js';
import { litMaterial } from '../engine/fields.js';
import { bakePose, appendBaked } from './humans.js';
import { BIKE, WALK, leanFor, wallHit, stepUp, approach } from './physics.js';
import { BikeRide } from './bike-ride.js';
import { choDe, choLen, choXuong, lech, loiThong, raKhoiGoc, vuongGoc, XE } from './cho_dung.js';
import { BikeRig, footDown, handsOn, twist } from './bike-look.js';

// Tốc độ gốc của các đoạn hoạt hình (m/s), đo từ chuyển động gốc trong tệp mô hình.
const CLIP_SPEED = { walk: 1.01, jog: 2.4, run: 2.9 };
// Tư thế ngồi lái: xoay thêm quanh trục z cục bộ của xương (radian), áp lên tư thế đứng yên.
// khách ngồi sau: đùi gập, tay đưa ra trước ôm eo người lái
export const PILLION_POSE = [['Bip01_L_Thigh', 1.22], ['Bip01_R_Thigh', 1.22], ['Bip01_L_Calf', -1.3], ['Bip01_R_Calf', -1.3], ['Bip01_L_UpperArm', -0.72], ['Bip01_R_UpperArm', -0.72], ['Bip01_L_Forearm', -0.55], ['Bip01_R_Forearm', -0.55], ['Bip01_Spine', 0.04]];
export const RIDE_POSE = [['Bip01_L_Thigh', 1.18], ['Bip01_R_Thigh', 1.18], ['Bip01_L_Calf', -1.2], ['Bip01_R_Calf', -1.2], ['Bip01_L_UpperArm', -0.98], ['Bip01_R_UpperArm', -0.98], ['Bip01_L_Forearm', -0.3], ['Bip01_R_Forearm', -0.3], ['Bip01_Spine', 0.1]];

// Bỏ chuyển động tịnh tiến ngang của xương gốc để nhân vật không trôi rồi giật về.
export function stripRootMotion(clips) {
  for (const c of clips) for (const t of c.tracks) if (t.name === 'Bip01.position') { const v = t.values; for (let i = 3; i < v.length; i += 3) { v[i] = v[0]; v[i + 2] = v[2]; } }
  return clips;
}
export function tintMasked(g, tint) { for (let i = 0; i < g.count; i++) { const k = g.col[i * 4 + 3]; if (k > 0) { g.col[i * 4] *= lerp(1, tint[0], k); g.col[i * 4 + 1] *= lerp(1, tint[1], k); g.col[i * 4 + 2] *= lerp(1, tint[2], k); } } return g; }

// ngồi ghế thấp, tay phải cầm cốc trà (cùng tư thế 'tea' của crowd.js)
const SIT_POSE = [['Bip01_L_Thigh', 1.62], ['Bip01_R_Thigh', 1.54], ['Bip01_L_Calf', -1.72], ['Bip01_R_Calf', -1.79], ['Bip01_L_UpperArm', -0.6], ['Bip01_L_Forearm', -0.5], ['Bip01_R_UpperArm', -0.75], ['Bip01_R_Forearm', -1.65], ['Bip01_Spine', 0.12]];
const _q = new THREE.Quaternion(), _z = new THREE.Vector3(0, 0, 1), _v = new THREE.Vector3();

export class Player {
  constructor(scene, nav, gltf, mats, guestGltf, light = false) { // light: máy yếu, xe dựng ít mảnh hơn
    this.nav = nav; this.scene = scene;
    this.pos = { x: 0, z: 0 }; this.y = CURB; this.yaw = 0; this.speed = 0; this.vx = 0; this.vz = 0;
    this.mode = 'walk'; this.lean = 0; this.steer = 0; this.wobble = 0; this.bump = 0; this.passenger = false;
    this.onCrash = null; this.onStep = null; this.onCurb = null; this.stepPhase = 0;
    this.noRide = null; // hàm (x,z) → true nếu khu vực cấm xe
    this.vuong = null; // hàm (x,z) → true nếu chỗ ấy đang có người, có ghế: xuống xe thì tránh ra nếu còn chỗ khác (bike-sys.js gắn vào)

    this.root = new THREE.Group(); this.root.rotation.order = 'YXZ'; scene.add(this.root);
    this.model = gltf.scene; this.root.add(this.model);
    this.bones = {};
    this.model.traverse((o) => { if (o.isBone) this.bones[o.name] = o; if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; litMaterial(o.material); } });
    this.mixer = new THREE.AnimationMixer(this.model);
    this.act = {};
    for (const c of stripRootMotion(gltf.animations)) { const a = this.mixer.clipAction(c); a.play(); a.setEffectiveWeight(c.name === 'idle' ? 1 : 0); this.act[c.name] = a; }
    this.w = { idle: 1, walk: 0, jog: 0, run: 0 };

    // xe của Minh: xe số đỏ
    const xm = xeMinh(light ? 0 : 1), g = tintMasked(xm.g, [0.62, 0.03, 0.03]);
    this.rig = new BikeRig(propGeometry(g.pack()), mats.propSolid, xm.joint); this.bike = this.rig.mesh; // bốn khớp: thân, tay lái, hai bánh
    scene.add(this.bike);
    this.bikePos = { x: 0, z: 0, yaw: 0 };
    // khách ngồi yên sau: người mẫu nướng sẵn ở tư thế ngồi ôm eo, đội mũ bảo hiểm, gắn vào xe nên nghiêng theo xe.
    // passT chạy 0 → 1 khi khách bước từ vỉa hè lên yên (0,6 giây) và ngược lại khi xuống.
    this.passT = 0; this.guest = null;
    if (guestGltf) {
      const b = bakePose(guestGltf, 'idle', 0, PILLION_POSE); this.guestGeo = (tint) => { const pg = new G();
      pg.push().rotY(Math.PI / 2); appendBaked(pg, b);
      pg.rgb(0.86, 0.86, 0.84).gloss(0.7).lathe(b.head[0], b.head[1] + 0.085, b.head[2], [[0.128, -0.02], [0.134, 0.02], [0.122, 0.09], [0.088, 0.14], [0.035, 0.162], [0, 0.165]], 10).gloss(0).pop();
      return propGeometry(tintMasked(pg, tint).pack()); }; // mặc định áo vàng, cùng màu với khách đứng vẫy
      this.guest = new THREE.Mesh(this.guestGeo([0.95, 0.75, 0.1]), mats.makeProp({ side: THREE.DoubleSide })); this.guest.castShadow = true; this.guest.visible = false; this.rig.body.add(this.guest); // khách ngồi trên thân xe: nhún, chúi cùng xe
    }
    // mũ bảo hiểm (đội khi lên xe)
    const hg = new G(); hg.rgb(0.8, 0.62, 0.06).gloss(0.8).lathe(0, 0, 0, [[0.128, -0.02], [0.134, 0.02], [0.122, 0.09], [0.088, 0.14], [0.035, 0.162], [0, 0.165]], 12).gloss(0);
    hg.rgb(0.05, 0.05, 0.05).box(-0.09, -0.02, 0.1, 0.09, 0.0, 0.2); // lưỡi trai
    this.helmet = new THREE.Mesh(propGeometry(hg.pack()), mats.makeProp({ side: THREE.DoubleSide })); this.helmet.visible = false; scene.add(this.helmet);
    this._col = { x: 0, z: 0 }; this.ride = new BikeRide(nav); this._d = [0, 0]; this.near = null; this.shoulder = 0; this.hop = 0; this.ms = 0; // near: người đi đường quanh đây (actors/bike-sys.js gắn vào)
  }

  // đổi màu áo người ngồi sau (khách có tên trong truyện); không truyền gì thì về áo vàng
  dress(tint) { if (!this.guest) return; const t = tint || [0.95, 0.75, 0.1], key = t.join(); if (key === (this._dress || '0.95,0.75,0.1')) return; this._dress = key; this.guest.geometry.dispose(); this.guest.geometry = this.guestGeo(t); }

  teleport(x, z, yaw = this.yaw, onDeck = true) {
    // onDeck: đặt lên mặt cầu nếu điểm đó có cầu (đi nhanh tới một điểm trên cầu); mặc định đặt xuống đất
    if (this.mode === 'sit') { this.back = [x, z]; this.stand(); }
    { const q = this.raKhoi && this.raKhoi(x, z); if (q) [x, z] = q; } // rơi đúng vào lòng quầy, cột trong chợ: ra chỗ trống gần nhất
    this.pos.x = x; this.pos.z = z; this.yaw = yaw; this.speed = 0; this.vx = this.vz = 0; this.phi = 0; this.curv = 0; this.lean = 0; this.ride.reset(); this.y = this.nav.groundY(x, z, onDeck ? Infinity : 0);
    if (this.mode === 'walk') { const ng = this.ngoaiCua && this.ngoaiCua(x, z), b = (ng ? choDe(this.nav, ng[0], ng[1], ng[2], 0, this.noRide) : choDe(this.nav, x, z, yaw, this.y, this.noRide)) || { x, z, yaw, y: undefined }; this.bikePos.x = b.x; this.bikePos.z = b.z; this.bikePos.yaw = b.yaw; this.bikePos.y = b.y; this.xeXa = Math.hypot(b.x - x, b.z - z) > 4; }
    this.sync(0);
  }

  // Trả về: 'on' đã lên, 'off' đã xuống; còn 'fast', 'forbidden', 'chat' (hai bên vướng hết) là chưa đổi gì cả.
  // Tìm được chỗ đứng rồi mới đổi trạng thái: người, xe, mũ, tốc độ, tiếng động đổi cùng một lúc hoặc không đổi gì.
  toggleBike() {
    if (this.mode === 'sit') this.stand();
    const { x, z } = this.pos;
    if (this.mode === 'bike') {
      if (Math.abs(this.speed) > 3) return 'fast';
      const e = raKhoiGoc(this.nav, x, z, this.yaw, this.y), q = choXuong(this.nav, e.x, e.z, this.yaw, this.y, this.vuong); if (!q) return 'chat';
      this.pos.x = e.x; this.pos.z = e.z; this.xuong(q); return 'off';
    }
    if (this.noRide && this.noRide(x, z)) return 'forbidden';
    // xe ngay cạnh, lối tới xe thông thì bước ra chỗ xe; xe ở xa, hay cách một bức tường, một mép kè, thì Minh dắt xe vòng lại chỗ đang đứng
    const b = this.bikePos, gan = Math.hypot(b.x - x, b.z - z) < 4 && lech(this.nav, b.x, b.z, XE, b.y ?? this.y) < 0.15 && loiThong(this.nav, x, z, b.x, b.z, this.y, 0.05), q = gan ? b : choLen(this.nav, x, z, this.y); if (!q) return 'chat';
    if (gan) this.yaw = b.yaw; this.pos.x = q.x; this.pos.z = q.z;
    this.mode = 'bike'; this.speed = 0; this.lean = 0; this.phi = 0; this.curv = 0; this.pitch = 0; this.bump = 0; this.ride.reset(); this.helmet.visible = true;
    return 'on';
  }
  // rời yên, đứng xuống q (đã kiểm tra); không truyền q thì đứng ngay chỗ xe: chỉ dành cho cảnh truyện sắp tự đặt người vào chỗ của cảnh
  xuong(q = this.pos) { const b = this.bikePos; this.mode = 'walk'; b.x = this.pos.x; b.z = this.pos.z; b.y = this.y; b.yaw = this.yaw; this.speed = 0; this.vx = this.vz = 0; this.ride.reset(); this.helmet.visible = false; this.pos.x = q.x; this.pos.z = q.z; }

  // xe để lại ngoài phố lúc va chạm của ô phố ấy chưa nạp: Minh tới gần thì xem lại chỗ để một lần
  soatXe() { const b = this.bikePos; if (this.mode === 'bike' || Math.hypot(b.x - this.pos.x, b.z - this.pos.z) > 50) return; this.xeXa = false; if (lech(this.nav, b.x, b.z, XE, 0) < 0.03 && vuongGoc(this.nav, b.x, b.z, b.yaw) <= 0) return; const q = choDe(this.nav, b.x, b.z, b.yaw, 0, null, true); if (q) { b.x = q.x; b.z = q.z; b.yaw = q.yaw; b.y = q.y; } }

  update(dt, input, camYaw) {
    if (this.xeXa) this.soatXe();
    const on = performance.now();
    if (this.mode === 'sit') { this.speed = 0; const m = Math.hypot(input.move.x, input.move.y); if (m < 0.2) this.still = true; else if (m > 0.4 && this.still) this.stand(); } // còn giữ phím đi lúc ngồi xuống thì chưa tính là muốn đứng dậy
    else if (this.mode === 'bike') this.updateBike(dt, input, camYaw); else this.updateWalk(dt, input, camYaw);
    this.sync(dt); this.ms = this.ms * 0.95 + (performance.now() - on) * 0.05;
  }

  // ngồi xuống một chiếc ghế nhựa ở (x, z), mặt quay về yaw; bấm hướng đi là đứng dậy
  sit(x, z, yaw, stool) { this.back = [this.pos.x, this.pos.z]; this.mode = 'sit'; this.still = false; this.pos.x = x; this.pos.z = z; this.yaw = yaw; this.speed = 0; this.stoolMesh = stool; stool.visible = true; stool.position.set(x, this.nav.groundY(x, z, this.y), z); }
  stand() { if (this.mode !== 'sit') return; this.mode = 'walk'; this.stoolMesh.visible = false; const p = this._col; [p.x, p.z] = this.back; this.nav.collide(p, 0.3, false, this.y); this.pos.x = p.x; this.pos.z = p.z; this.onStand && this.onStand(); }

  // Đi bộ: vận tốc là một mũi tên có quán tính. Muốn đổi hướng phải bẻ nó đi, chạy nhanh thì vòng rộng hơn, quay ngoắt lại thì phải hãm trước đã;
  // gạch ướt thì chân bám kém, dừng dài hơn nửa bước. Đi sát người ta thì nghiêng vai lách qua.
  updateWalk(dt, input, camYaw) {
    if (this.giuMat) return this.updateGiu(dt, input, camYaw);
    const mx = input.move.x, my = input.move.y, m = Math.min(1, Math.hypot(mx, my)), wet = this.groundWet(), grip = 1 - 0.38 * wet;
    if (Math.abs(Math.hypot(this.vx, this.vz) - this.speed) > 0.02) { this.vx = Math.sin(this.yaw) * this.speed; this.vz = Math.cos(this.yaw) * this.speed; } // hệ khác vừa đặt lại tốc độ
    let target = m * (input.run ? WALK.run : WALK.speed), lat = 0;
    if (m > 0.05) {
      // hướng đi theo hướng nhìn của camera
      const wx = Math.cos(camYaw) * mx - Math.sin(camYaw) * my, wz = -Math.sin(camYaw) * mx - Math.cos(camYaw) * my, to = Math.atan2(wx, wz), off = Math.abs(wrapAngle(to - this.yaw));
      if (this.speed > 2) target *= clamp(1.35 - off * 0.62, 0.15, 1); // đang chạy mà quay ngoắt: hãm lại rồi mới bật đi
      this.yaw = dampAngle(this.yaw, to, 11 - 3.5 * clamp((this.speed - 1.5) / 3, 0, 1), dt);
    }
    // phần dọc theo hướng mặt: tăng, giảm tốc của người thật (3,5 và 5,5 m/s²); phần ngang: chân ghì xuống đất, ướt thì ghì được ít
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), along = this.vx * fx + this.vz * fz; lat = this.vx * fz - this.vz * fx;
    const va = approach(Math.max(0, along), target, WALK.accel * (0.6 + 0.4 * grip), WALK.decel * grip, dt), hold = 13 * grip * dt, vl = Math.abs(lat) <= hold ? 0 : lat - Math.sign(lat) * hold; this.skid = Math.abs(vl);
    this.vx = fx * va + fz * vl; this.vz = fz * va - fx * vl;
    const p = this._col, ox = this.pos.x, oz = this.pos.z; p.x = ox + this.vx * dt; p.z = oz + this.vz * dt; this.slipBy(dt, p, fx, fz);
    if (this.nav.collide(p, 0.3, false, this.y)) { const k = 1 / Math.max(dt, 1e-4), nx = (p.x - ox) * k, nz = (p.z - oz) * k, s = Math.hypot(nx, nz), lim = Math.hypot(this.vx, this.vz) + 0.3; if (s < lim) { this.vx = nx; this.vz = nz; } } // bị tường cản: chỉ còn phần trượt dọc tường
    this.pos.x = p.x; this.pos.z = p.z; this.speed = Math.hypot(this.vx, this.vz);
    // bước lên bó vỉa: nhấc người một nhịp và chậm lại chút; bước xuống thì chùng gối
    const gy = this.nav.groundY(p.x, p.z, this.y), dh = gy - (this.gy ?? gy); this.gy = gy; if (Math.abs(dh) > 0.07 && Math.abs(dh) < 0.4 && dt > 0) { this.hop = dh > 0 ? 0.6 : -1; const k = dh > 0 ? 0.72 : 0.92; this.vx *= k; this.vz *= k; this.speed *= k; }
    this.hop *= Math.exp(-dt * 7); this.y = damp(this.y, gy, 14, dt);
    const turn = wrapAngle(this.yaw - (this.yaw0 ?? this.yaw)) / Math.max(dt, 1e-3); this.yaw0 = this.yaw; this.lean = damp(this.lean, clamp(-turn * this.speed * 0.016, -0.17, 0.17), 8, dt); // vòng bên nào ngả người bên ấy
    this.pitch = 0; this.accel = damp(this.accel || 0, (va - Math.max(0, along)) / Math.max(dt, 1e-4), 8, dt);
    // nhịp bước chân cho âm thanh
    if (this.speed > 0.4) { this.stepPhase += dt * (this.speed < 2 ? this.speed / 1.01 / 0.6 : this.speed / 2.4 / 0.385); if (this.stepPhase >= 1) { this.stepPhase -= 1; this.stepSide = !this.stepSide; this.onStep && this.onStep(this.speed); } }
  }
  // Hai tay đang giữ một đầu tấm vải (sim/cho.js): mặt luôn quay về người ở đầu kia, bước lùi, bước ngang chầm chậm. giuMat: { x, z, v: tốc độ tối đa }
  updateGiu(dt, input, camYaw) {
    const M = this.giuMat, mx = input.move.x, my = input.move.y, m = Math.min(1, Math.hypot(mx, my)), c = Math.cos(camYaw), s = Math.sin(camYaw), k = 1 - Math.exp(-dt * 7), n = m > 0.05 ? (M.v * m) / Math.hypot(mx, my) : 0;
    this.vx += ((c * mx - s * my) * n - this.vx) * k; this.vz += ((-s * mx - c * my) * n - this.vz) * k; this.yaw = dampAngle(this.yaw, Math.atan2(M.x - this.pos.x, M.z - this.pos.z), 6, dt);
    const p = this._col, ox = this.pos.x, oz = this.pos.z; p.x = ox + this.vx * dt; p.z = oz + this.vz * dt; this.slipBy(dt, p, Math.sin(this.yaw), Math.cos(this.yaw)); this.nav.collide(p, 0.3, false, this.y); this.pos.x = p.x; this.pos.z = p.z;
    this.speed = Math.hypot(p.x - ox, p.z - oz) / Math.max(dt, 1e-4); if (this.speed > M.v) this.speed = M.v; this.lui = this.vx * Math.sin(this.yaw) + this.vz * Math.cos(this.yaw) < -0.05; this.yaw0 = this.yaw; this.lean = damp(this.lean, 0, 8, dt); this.pitch = 0; this.accel = 0;
    const gy = this.nav.groundY(p.x, p.z, this.y); this.gy = gy; this.y = damp(this.y, gy, 14, dt); if (this.speed > 0.3) { this.stepPhase += dt * this.speed / 0.6; if (this.stepPhase >= 1) { this.stepPhase -= 1; this.stepSide = !this.stepSide; this.onStep && this.onStep(this.speed); } }
  }
  groundWet() { const w = this.ride.water; if (!w) return this.wet ? 1 : 0; const s = w(this.pos.x, this.pos.z); return Math.min(1, Math.max(s.wet, s.puddle)); }
  // Lách qua người: tới gần ai thì xoay vai về phía hở, còn quá sát thì bị cản lại chứ không xuyên qua. Người đứng yên cũng tính.
  slipBy(dt, p, fx, fz) {
    let want = 0; const L = this.near ? this.near() : null; if (L && this.speed > 0.15) for (let i = 0; i < L.length; i++) {
      const a = L[i], dx = a.x - p.x, dz = a.z - p.z; if (dx > 1.3 || dx < -1.3 || dz > 1.3 || dz < -1.3 || Math.abs((a.y || 0) - this.y) > 1 || a.gone) continue; const d = Math.hypot(dx, dz), f = dx * fx + dz * fz, r = dx * fz - dz * fx; if (f < -0.35 || d < 1e-3) continue; // r > 0: người ta ở bên trái mình
      const k = clamp((1.15 - d) / 0.6, 0, 1); if (k > Math.abs(want)) want = (r > 0 ? 1 : -1) * k; if (Math.abs(r) < 0.42 && f > 0) { const s = (r > 0 ? -1 : 1) * k * 0.55 * dt; p.x += fz * s; p.z -= fx * s; }
      const R = 0.36; if (d < R) { const q = Math.min(R - d, 2.4 * dt) / d; p.x -= dx * q; p.z -= dz * q; }
    }
    this.shoulder = damp(this.shoulder, want, want ? 9 : 4, dt);
  }

  // Xe máy: lực thật theo đơn vị SI (actors/physics.js, bike-dyn.js; mặt đường, tay người ở bike-ride.js). W vặn ga vừa, Shift mở hết ga,
  // S phanh vừa, giữ lâu thì bóp sâu hơn (đứng yên thì lùi bằng chân), Space phanh gấp. Xe rẽ nhờ nghiêng: muốn ôm cua gắt phải giảm tốc như ngoài đời.
  updateBike(dt, input) {
    const R = this.ride, v0 = this.speed, x0 = this.pos.x, z0 = this.pos.z, d = this._d;
    // độ dốc mặt đường theo hướng xe (dốc cầu); bậc vỉa hè không phải dốc
    const hx = Math.sin(this.yaw), hz = Math.cos(this.yaw);
    const ya = this.nav.groundY(this.pos.x + hx * 0.7, this.pos.z + hz * 0.7, this.y), yb = this.nav.groundY(this.pos.x - hx * 0.7, this.pos.z - hz * 0.7, this.y);
    const slope = Math.abs(ya - yb) > 0.13 ? 0 : (ya - yb) / 1.4;
    this.slope = damp(this.slope || 0, slope, 8, dt);
    this._o = this._o || { run: false, brake: false, touch: false }; this._o.run = !!input.run; this._o.brake = !!input.brake; this._o.touch = !!(input.touch && input.stick && input.stick.id !== null);
    if (dt > 0) R.step(dt, this, input.move, this._o, this.slope, d); else d[0] = d[1] = 0;
    let v = this.speed; const curv = this.curv, steps = Math.max(1, Math.ceil(Math.hypot(d[0], d[1]) / 0.35)), p = this._col; let hitN = 0, scale = 1;
    for (let i = 0; i < steps; i++) {
      p.x = this.pos.x + (d[0] * scale) / steps; p.z = this.pos.z + (d[1] * scale) / steps;
      if (this.nav.collide(p, 0.42, false, this.y)) {
        // va vào tường: thành phần vuông góc mất đi, phần dọc tường bị ma sát ăn bớt (physics.wallHit)
        const into = Math.max(0, -(Math.sin(this.yaw) * this.nav.nx + Math.cos(this.yaw) * this.nav.nz) * Math.sign(v || 1));
        const [nv, vn] = wallHit(v, into); if (vn > 2.2) { hitN = Math.max(hitN, vn); this.hitX = -this.nav.nx; this.hitZ = -this.nav.nz; } scale = v ? scale * (nv / v) : 0; v = nv;
        // đầu xe bị bẻ dọc theo tường
        const tx = -this.nav.nz, tz = this.nav.nx, side = Math.sin(this.yaw) * tx + Math.cos(this.yaw) * tz >= 0 ? 1 : -1;
        this.yaw = dampAngle(this.yaw, Math.atan2(tx * side, tz * side), 6 * into, dt);
      }
      this.pos.x = p.x; this.pos.z = p.z;
    }
    this.yaw = wrapAngle(this.yaw);
    if (hitN > 0) { this.wobble = Math.min(1, hitN / 6); this.phi *= 0.3; R.t.w -= Math.min(2.2, hitN * 0.3); this.onCrash && this.onCrash(hitN); }
    if (this.noRide && this.noRide(this.pos.x, this.pos.z)) { v = Math.min(v, 1.5); this.inNoRide = true; } else this.inNoRide = false;
    const gy = this.nav.groundY(this.pos.x, this.pos.z, this.y), dh = gy - this.y;
    if (Math.abs(dh) > 0.07 && Math.abs(dh) < 0.4 && Math.abs(v) > 1.5) { // leo bó vỉa: động năng đổi thành thế năng, xe nảy
      v = stepUp(v, dh); if (this.kerb !== Math.sign(dh)) { this.kerb = Math.sign(dh); this.onCurb && this.onCurb(Math.abs(v)); }
    } else if (Math.abs(dh) < 0.02) this.kerb = 0;
    this.speed = v; this.accel = damp(this.accel || 0, (v - v0) / Math.max(dt, 1e-4), 10, dt); R.bounce(dt, this, x0, z0, this.pos.x, this.pos.z, gy, this.slope);
    this.y = damp(this.y, gy, 20, dt);
    this.lean = damp(this.lean, clamp(leanFor(v, curv), -0.66, 0.66), 12, dt); // dương: nghiêng sang phải
    this.rig.pose(R.t, this.barAngle(v, curv), !!this.passenger); this.bump = this.rig.seat(-0.3); this.pitch = Math.atan(this.slope) + this.rig.th; // chúi, ngóc đầu là do phuộc nén chứ không vẽ thêm
    this.rig.roll(v * dt); this.wobble *= Math.exp(-dt * 2.6);
  }
  // góc bẻ tay lái nhìn thấy: chạy chậm thì bẻ thật, chạy nhanh gần như thẳng; đuôi văng thì tay tự bẻ ngược lại
  barAngle(v, curv) { const k = clamp(Math.abs(v) / 2.5, 0, 1), still = this.steer * 0.42; return clamp(still * (1 - k) + Math.atan(curv * BIKE.wheelbase) * k - this.ride.s.beta * 0.9 + this.wobble * Math.sin(performance.now() * 0.021) * 0.25, -0.6, 0.6); }

  // cập nhật hình: vị trí, hoạt hình, tư thế lái
  sync(dt) {
    const r = this.root, riding = this.mode === 'bike', t = performance.now() / 1000;
    const R = this.ride, wob = Math.sin(t * 17) * this.wobble * 0.22, tail = riding ? R.s.beta : 0, turned = this.yaw - tail; // đuôi văng ra ngoài cua: mũi xe chĩa vào trong hơn hướng chạy
    r.position.set(this.pos.x, this.y + (riding ? this.bump + clamp(R.me.y, -0.035, 0.035) * 0.8 : -Math.abs(this.hop) * 0.045), this.pos.z);
    r.rotation.set(riding ? -(this.pitch || 0) : 0, turned, riding ? this.lean + wob : this.lean);
    // trọng số hoạt hình theo tốc độ
    const s = Math.abs(this.speed), w = this.w;
    let ti, tw, tj, tr;
    if (riding) { ti = 1; tw = tj = tr = 0; }
    else { tw = clamp(s / 0.5, 0, 1) * (1 - clamp((s - 1.5) / 0.7, 0, 1)); tj = clamp((s - 1.5) / 0.7, 0, 1) * (1 - clamp((s - 3.9) / 0.8, 0, 1)); tr = clamp((s - 3.9) / 0.8, 0, 1); ti = 1 - clamp(s / 0.5, 0, 1); }
    const k = dt > 0 ? 1 - Math.exp(-dt * 12) : 1;
    w.idle += (ti - w.idle) * k; w.walk += (tw - w.walk) * k; w.jog += (tj - w.jog) * k; w.run += (tr - w.run) * k;
    const A = this.act;
    A.idle.setEffectiveWeight(w.idle); A.walk.setEffectiveWeight(w.walk); A.jog.setEffectiveWeight(w.jog); A.run.setEffectiveWeight(w.run);
    A.walk.timeScale = clamp(s / CLIP_SPEED.walk, 0.7, 1.7) * (this.giuMat && this.lui ? -1 : 1); A.jog.timeScale = clamp(s / CLIP_SPEED.jog, 0.8, 1.6); A.run.timeScale = clamp(s / CLIP_SPEED.run, 0.9, 1.9);
    this.mixer.update(dt || 1e-4); // dt = 0 (vừa dịch chỗ) thì khung xương không được ghi lại, các góc bẻ thêm bên dưới sẽ cộng dồn: tay vung lên trời một khung
    { const h = this.bones.Bip01_Head; if (h) h.scale.setScalar(this.headless ? 0.001 : 1); } // nhìn bằng mắt mình: giấu đầu, vẫn thấy tay lái, chân bước, bóng mình
    if (riding) {
      this.model.position.set(0, -0.09, -0.3);
      for (const [name, a] of RIDE_POSE) { const b = this.bones[name]; if (b) b.quaternion.multiply(_q.setFromAxisAngle(_z, a)); }
      const B = this.bones, m = R.me; handsOn(B, this.barAngle(this.speed, this.curv || 0)); footDown(B, R.foot, R.side, R.s.foot > 0 || R.s.beta * R.side > 0.12);
      twist(B.Bip01_Spine1, 2, clamp(m.a, -0.2, 0.26) * 0.8); twist(B.Bip01_Neck, 2, clamp(-m.a * 0.55 - this.pitch * 0.6, -0.2, 0.2)); twist(B.Bip01_Spine1, 1, clamp(this.lean - m.r, -0.2, 0.2)); twist(B.Bip01_Head, 1, clamp(-this.lean * 0.45, -0.24, 0.24)); // thân chúi theo quán tính, đầu cố giữ ngang tầm mắt
      this.bike.position.set(this.pos.x, this.y, this.pos.z); this.bike.rotation.set(0, turned - Math.PI / 2, 0); this.bike.rotateZ(Math.atan(this.slope || 0)); this.bike.rotateX(this.lean + wob);
    } else {
      const sit = this.mode === 'sit'; this.model.position.set(0, sit ? this.sitDrop || -0.5 : 0, 0);
      if (sit) for (const [name, a0] of SIT_POSE) { const a = this.camCoc || !name.startsWith('Bip01_R_') || name.endsWith('Thigh') || name.endsWith('Calf') ? a0 : name.endsWith('Forearm') ? -0.5 : -0.6; /* chưa có cốc thì tay phải cũng để lên đùi */ const b = this.bones[name]; if (b) b.quaternion.multiply(_q.setFromAxisAngle(_z, a)); }
      if (this.tuThe) this.tuThe(this); // hai tay đang bê đồ (sim/props.js)
      if (!sit) { const c = this.shoulder; twist(this.bones.Bip01_Spine, 0, c * 0.42); twist(this.bones.Bip01_Spine1, 0, c * 0.3); twist(this.bones.Bip01_Head, 0, -c * 0.5); twist(this.bones.Bip01_Spine, 2, clamp(this.accel * 0.02 * clamp(this.speed, 0, 1), -0.12, 0.12)); }
      this.rig.pose(R.t, -0.34, false); // xe dựng chân chống: tay lái ngả sang trái
      this.bike.position.set(this.bikePos.x, this.nav.groundY(this.bikePos.x, this.bikePos.z, this.bikePos.y ?? 0), this.bikePos.z); this.bike.rotation.set(0.17, this.bikePos.yaw - Math.PI / 2, 0);
    }
    if (this.guest) { // khách lên, xuống xe: bước ngang từ bên phải (phía vỉa hè) vào yên sau
      this.passT = clamp(this.passT + (this.passenger && riding ? dt : -dt) / 0.6, 0, 1);
      const t = this.passT, e = t * t * (3 - 2 * t);
      this.guest.visible = t > 0.02;
      if (this.guest.visible) { // khách nhún trễ hơn xe một nhịp, chúi vào lưng Minh khi phanh, ngả ra sau khi vọt ga, vào cua thì nghiêng theo chậm hơn
        const q = R.pax, a = clamp(q.a, -0.2, 0.24) * e, l = clamp(q.r - this.lean, -0.2, 0.2) * 0.7 * e, h = 0.84, ca = Math.cos(a), sa = Math.sin(a); this.guest.rotation.set(l, 0, -a);
        this.guest.position.set(-0.72 - h * sa, -0.07 + (1 - e) * 0.07 + Math.sin(e * Math.PI) * 0.12 + h * (1 - ca * Math.cos(l)) + clamp(q.y, -0.05, 0.05) * 1.3, (1 - e) * 0.62 - h * Math.sin(l)); this.guest.scale.setScalar(0.94); }
    }
    if (this.helmet.visible) {
      const h = this.bones.Bip01_Head; r.updateMatrixWorld(true); h.getWorldPosition(_v);
      this.helmet.position.set(_v.x, _v.y + 0.085, _v.z); this.helmet.rotation.set(0, turned, this.lean * 0.55);
    }
  }
}
