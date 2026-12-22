// Người trên phố. Tất cả dùng chung một mô hình, vẽ bằng instancing với skinning trên GPU (hoạt hình nướng sẵn thành texture),
// nên cả trăm người chỉ tốn vài lệnh vẽ. Hai nhóm:
//   - người đi (people): cư dân có tên đang trong một chuyến đi có nơi đi, nơi đến (sim/life.js), nhường đường, dừng lại; mưa thì bung ô, chạy, hoặc nép vào mái hiên;
//   - người ở: ngồi quán, bán nước, cắt tóc, đứng xem điện thoại... đúng chỗ mà world/gen/life.js đã bày ghế, theo giờ trong ngày.
// Mỗi người một vóc dáng, tuổi, màu quần áo, tóc; có người đội nón, gánh hàng rong.
// Hợp đồng với phần mô phỏng: a.pid là mã lý lịch (sim/bio.js), a.b lý lịch, a.trip chuyến đi, a.mood tâm trạng, a.re phản ứng đang diễn (sim/mind.js đặt, lớp này diễn):
//   re = { t: còn mấy giây, clip?: tên đoạn, look?: { x, z } nhìn vào đâu, turn?: 1 quay cả người, v?: nhân tốc độ bước, side?: dạt ngang m/s (dương: tránh xa tim đường),
//          to?: { x, z } tạm rời lộ trình bước tới chỗ này (trú mưa, lại gần xem, đứng nói chuyện), xong thì tự về lại } · a.mua: 0 mưa mà chưa chịu chạy (sim/mind-mua.js)
import * as THREE from 'three';
import { clamp, damp, dampAngle } from '../core/util.js';
import { G } from '../core/geo.js';
import { K, CURB, ZONE, zoneAt } from '../world/data.js';
import { propGeometry } from '../world/materials.js';
import { bakeAnimation, SKIN_PARS } from './humans.js';
import { litMaterial } from '../engine/fields.js';
import { bio, seedOf } from '../sim/bio.js';

const SHIRTS = [[0.85, 0.85, 0.82], [0.1, 0.22, 0.5], [0.62, 0.08, 0.08], [0.1, 0.1, 0.12], [0.12, 0.35, 0.18], [0.8, 0.6, 0.08], [0.45, 0.45, 0.47], [0.7, 0.28, 0.42], [0.18, 0.5, 0.55], [0.85, 0.42, 0.1], [0.55, 0.4, 0.7], [0.9, 0.82, 0.6], [0.36, 0.22, 0.14], [0.72, 0.74, 0.78], [0.24, 0.3, 0.2]];
const COATS = [[0.05, 0.06, 0.09], [0.16, 0.05, 0.06], [0.04, 0.08, 0.16], [0.14, 0.12, 0.09], [0.08, 0.1, 0.07], [0.22, 0.2, 0.17], [0.3, 0.09, 0.07], [0.1, 0.1, 0.11]];
const UMB = [[0.04, 0.06, 0.2], [0.5, 0.05, 0.07], [0.05, 0.05, 0.06], [0.06, 0.26, 0.2], [0.6, 0.42, 0.06], [0.42, 0.44, 0.48], [0.4, 0.1, 0.3]];
const WALK_FRAMES = 24, STRIDE = 1.21, STILL = 12; // một chu kỳ bước đi được 1,21 m; các tư thế đứng, ngồi có 12 khung thở nhẹ
// tư thế: góc xoay thêm quanh trục z riêng của xương (cùng quy ước với RIDE_POSE)
const legs = (t, c) => [['Bip01_L_Thigh', t], ['Bip01_R_Thigh', t * 0.95], ['Bip01_L_Calf', c], ['Bip01_R_Calf', c * 1.04]];
const arms = (lu, lf, ru, rf) => [['Bip01_L_UpperArm', lu], ['Bip01_L_Forearm', lf], ['Bip01_R_UpperArm', ru], ['Bip01_R_Forearm', rf]];
const SIT = legs(1.62, -1.72);
const CLIPS = [['walk', WALK_FRAMES], ['stand', STILL, 'idle'],
  ['sit', STILL, 'idle', [...SIT, ...arms(-0.62, -0.5, -0.55, -0.62), ['Bip01_Spine', 0.2]]], ['tea', STILL, 'idle', [...SIT, ...arms(-0.6, -0.5, -0.75, -1.65), ['Bip01_Spine', 0.12]]],
  ['phone', STILL, 'idle', [...arms(-0.35, -1.35, -0.4, -1.45), ['Bip01_Neck', 0.3]]], ['talk', STILL, 'idle', [...arms(0, -0.1, -0.35, -1.25)]], ['work', STILL, 'idle', [...arms(-0.85, -0.75, -0.95, -0.6), ['Bip01_Spine', 0.12], ['Bip01_Neck', 0.2]]],
  ['lean', STILL, 'idle', [...arms(-0.25, -1.5, -0.25, -1.5)]], ['sitphone', STILL, 'idle', [...SIT, ...arms(-0.5, -1.2, -0.5, -1.3), ['Bip01_Spine', 0.25], ['Bip01_Neck', 0.3]]], ['sitwork', STILL, 'idle', [...SIT, ...arms(-0.9, -0.5, -1.0, -0.4), ['Bip01_Spine', 0.22]]]];
// mã tư thế trong life.js → tên đoạn (cộng 10: bản ngồi)
const POSES = { 0: 'stand', 1: 'sit', 2: 'tea', 3: 'phone', 4: 'talk', 5: 'work', 6: 'lean', 13: 'sitphone', 15: 'sitwork' };
const h1 = (x) => { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); };

export class Crowd {
  constructor(scene, world, nav, humanLod, quality, mats) {
    this.nav = nav; this.world = world; this.max = quality.crowd; this.maxFolk = quality.name === 'high' ? 54 : quality.name === 'medium' ? 30 : 10;
    const bake = bakeAnimation(humanLod, CLIPS); this.bake = bake; const cap = Math.ceil(this.max * 1.6) + this.maxFolk + 9; this.cap = cap;
    const attr = () => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); return a; };
    const anim = this.anim = attr(), look = this.look = attr(); this.meshes = [];
    const unit = bake.unit;
    const patchV = (sh) => {
      sh.uniforms.uAnimTex = { value: bake.tex };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${SKIN_PARS}\nvarying vec3 vTint; varying vec4 vLook; varying float vH;`)
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nmat4 hm = hnSkin(); objectNormal = mat3(hm) * objectNormal;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvH = position.z / ${unit.toFixed(5)}; transformed = (hm * vec4(hnBody(transformed, ${unit.toFixed(5)}), 1.0)).xyz; vTint = aAnim.yzw; vLook = aLook;`);
    };
    let first = null;
    for (const g of bake.groups) {
      const body = g.name === 'body', hair = g.name === 'hair', head = g.name === 'head';
      const mat = new THREE.MeshLambertMaterial({ map: g.map, alphaTest: hair ? 0.4 : 0 });
      litMaterial(mat, (sh) => {
        patchV(sh);
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vTint; varying vec4 vLook; varying float vH;
          const vec3 PANT[8] = vec3[8](vec3(0.09, 0.13, 0.22), vec3(0.03, 0.03, 0.035), vec3(0.2, 0.16, 0.11), vec3(0.22, 0.23, 0.24), vec3(0.05, 0.07, 0.12), vec3(0.42, 0.4, 0.36), vec3(0.24, 0.07, 0.12), vec3(0.08, 0.14, 0.1));`)
          .replace('#include <map_fragment>', `#include <map_fragment>\n${body ? `{ vec3 c0 = diffuseColor.rgb; float lum = dot(c0, vec3(0.3, 0.59, 0.11)); float mx = max(c0.r, max(c0.g, c0.b)), mn = min(c0.r, min(c0.g, c0.b));
            float shirt = (1.0 - smoothstep(0.035, 0.075, lum)) * (1.0 - smoothstep(0.02, 0.05, mx - mn)) * step(-0.02, vH) * step(vH, 0.69); // cao hơn cổ là tóc, không nhuộm theo áo
            float pants = (1.0 - step(-0.02, vH)) * step(-0.86, vH) * (1.0 - smoothstep(0.0, 0.05, c0.r - c0.b)); vec3 pc = vLook.x > 7.5 ? vTint * 0.8 : PANT[int(vLook.x + 0.5)];
            diffuseColor.rgb = mix(c0, vTint * (0.3 + lum * 9.0), shirt); diffuseColor.rgb = mix(diffuseColor.rgb, pc * (0.35 + lum * 7.0), pants * 0.92); if (vH > 0.69) diffuseColor.rgb = mix(c0, vec3(0.3, 0.29, 0.27) * (0.5 + 4.0 * lum), vLook.z * (1.0 - smoothstep(0.045, 0.1, lum)) * (1.0 - smoothstep(0.02, 0.06, c0.r - c0.b))); }` : hair ? '{ float l1 = dot(diffuseColor.rgb, vec3(0.33)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.35, 0.33) * (0.5 + 3.0 * l1), vLook.z * (1.0 - smoothstep(0.05, 0.12, l1))); }' : head ? '{ float l0 = dot(diffuseColor.rgb, vec3(0.33)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.29, 0.27), vLook.z * (1.0 - smoothstep(0.03, 0.09, l0)) * step(0.8, vH)); diffuseColor.rgb *= mix(vec3(1.0), vec3(1.1, 1.06, 1.04), vLook.y); }' : ''}`);
      });
      const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
      depth.onBeforeCompile = (sh) => {
        sh.uniforms.uAnimTex = { value: bake.tex };
        sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${SKIN_PARS}`).replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed = (hnSkin() * vec4(hnBody(transformed, ${unit.toFixed(5)}), 1.0)).xyz;`);
      };
      g.geo.setAttribute('aAnim', anim); g.geo.setAttribute('aLook', look);
      const m = new THREE.InstancedMesh(g.geo, mat, cap); m.count = 0; m.frustumCulled = false; m.castShadow = quality.shadow > 0; m.customDepthMaterial = depth;
      if (first) m.instanceMatrix = first.instanceMatrix; else { first = m; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }
      scene.add(m); this.meshes.push(m);
    }
    // đồ mang theo người: nón lá, tóc dài, ô, quang gánh. Mỗi thứ một lưới instance, đặt theo vị trí đầu của từng tư thế
    const mat = mats.makeProp({ instanced: true, side: THREE.DoubleSide });
    const gear = (g, tinted) => { const geo = propGeometry(g.pack()); for (const k of ['aTint', 'aTint2']) geo.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3)); const m = new THREE.InstancedMesh(geo, mat, cap); m.count = 0; m.frustumCulled = false; m.castShadow = quality.shadow > 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.userData.tinted = tinted; scene.add(m); return m; };
    const hat = new G(); hat.rgb(0.6, 0.5, 0.27).lathe(0, 0, 0, [[0.245, 0], [0.16, 0.06], [0.08, 0.115], [0, 0.155]], 14); hat.rgb(0.5, 0.06, 0.16).tube([-0.1, 0.0, 0.03], [-0.06, -0.24, 0.07], 0.008, 3).tube([0.1, 0.0, 0.03], [0.06, -0.24, 0.07], 0.008, 3);
    const hr = new G(); hr.rgb(0.018, 0.013, 0.011).gloss(0.12); for (const [y, r, z, q] of [[0.03, 0.098, -0.035, 1.0], [-0.09, 0.088, -0.062, 1.5], [-0.25, 0.066, -0.088, 1.8]]) hr.ball(0, y, z, r, 7, 5, q, 0.04, 3);
    const um = new G(); um.rgb(0.25, 0.25, 0.26).tube([0.2, -0.42, 0.24], [0.05, 0.44, 0.02], 0.009, 4); const R = 0.56; for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832, b = ((i + 1) / 8) * 6.2832, o = [0.05, 0.47, 0.02], p = [Math.cos(a) * R + 0.05, 0.27, Math.sin(a) * R + 0.02], q = [Math.cos(b) * R + 0.05, 0.27, Math.sin(b) * R + 0.02], mm = [(p[0] + q[0]) / 2 * 0.62 + 0.02, 0.42, (p[2] + q[2]) / 2 * 0.62]; um.color(i & 1 ? 0xffffff : 0xdedede, 1).gloss(0.2); const n = (v) => um.v(...v, (v[0] - 0.05) * 1.1, 0.8, v[2] * 1.1); const A = n(o), B = n(q), C = n(p), D = n(mm); um.tri(A, B, D); um.tri(A, D, C); um.tri(D, B, C); }
    const ga = new G(); ga.rgb(0.36, 0.24, 0.1).tube([0.17, -0.2, -0.78], [0.17, -0.16, 0], 0.02, 4).tube([0.17, -0.16, 0], [0.17, -0.2, 0.78], 0.02, 4); for (const z of [-0.78, 0.78]) { ga.rgb(0.3, 0.24, 0.14); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78; ga.tube([0.17, -0.2, z], [0.17 + Math.cos(a) * 0.2, -1.12, z + Math.sin(a) * 0.2], 0.006, 3); } ga.rgb(0.42, 0.3, 0.14).lathe(0.17, -1.3, z, [[0.13, 0], [0.24, 0.1], [0.27, 0.19]], 9); for (let i = 0; i < 6; i++) { const a = i * 1.05 + z; ga.rgb(...(z < 0 ? [[0.62, 0.3, 0.03], [0.5, 0.42, 0.04]] : [[0.12, 0.3, 0.05], [0.55, 0.08, 0.1]])[i & 1]).ball(0.17 + Math.cos(a) * 0.13, -1.1, z + Math.sin(a) * 0.13, 0.075, 5, 3); } }
    this.gear = { hat: gear(hat), hair: gear(hr), umb: gear(um, true), pole: gear(ga) };

    // các tuyến đi bộ: vỉa hè hai bên phố và lối dạo
    this.paths = [];
    for (const r of world.roads) {
      if (r.skip || r.bridge || r.len < 12) continue;
      const foot = !r.veh; if (r.veh && r.kind > K.residential) continue; if (r.kind === K.steps) continue;
      const p = r.p, cum = [0]; for (let i = 0; i < p.length - 2; i += 2) cum.push(cum[cum.length - 1] + Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]));
      this.paths.push({ r, p, cum, len: cum[cum.length - 1], foot });
    }
    this.max0 = this.max; this.cast = []; this.vip = []; this.busy = 0; // cast: người của phố theo giờ; vip: nhân vật truyện (luôn hiện, không tính vào hạn mức)
    this.life = null; this.away = new Set(); this.due = []; // life: sim/life.js; away: mã những người của ghế đang bận việc khác nơi khác
    this.guest = null; // khách xe ôm đang đứng vẫy
    this.folk = []; this.all = []; this.folkT = 0; this.hours = 12; this.cold = 0; this.rain = 0; this.coat = 0; this.fields = null; this.chunks = null;
    this.people = []; this.near = []; this.nearT = 0; this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._s = new THREE.Vector3(); this._p = new THREE.Vector3(); this._up = new THREE.Vector3(0, 1, 0);
  }

  // một con người: vóc dáng, tuổi, quần áo. role: 1 bà hàng nước, 2 người già, 3 chủ tiệm
  // trời rét (cold 0..1): dần dần cả phố khoác áo ấm, màu trầm, dáng dày lên
  person(seed, role = 0, b = null) { const a = this.body(seed, role, b); if (this.cold > 0.02 && h1(seed * 1.37 + 5.1) < this.cold) { a.tint = COATS[(h1(seed * 2.11) * COATS.length) | 0]; a.belly = Math.max(a.belly, 0.45); if (a.pants === 8) a.pants = 1; } return a; }
  // b: lý lịch (sim/bio.js); có thì dáng người theo đúng tuổi, giới của người ấy
  body(seed, role = 0, b = null) {
    const r = (k) => h1(seed * 0.7311 + k * 3.17), fem = b ? (b.fem ? 1 : 0) : role === 1 || r(1) < 0.5 ? 1 : 0, old = b ? b.old : role === 2 || (role === 1 && r(2) < 0.6) || r(3) < 0.14, kid = b ? b.kid : role === 0 && !old && r(4) < 0.09;
    const suit = fem && (old || r(5) < 0.2); // đồ bộ: quần cùng màu áo
    return { scale: kid ? (b ? 0.6 + (b.age - 6) * 0.027 + r(6) * 0.04 : 0.62 + r(6) * 0.16) : (fem ? 0.875 : 0.94) + r(6) * 0.1 - (old ? 0.03 : 0), fem: fem * (kid ? 0.3 : 0.85 + r(7) * 0.3), grey: old ? 0.45 + r(8) * 0.55 : 0, belly: kid ? 0 : r(9) < 0.25 ? r(10) * 0.9 : r(10) * 0.15, tint: SHIRTS[(r(11) * SHIRTS.length) | 0].map((c) => c * 0.72 + 0.05), pants: suit ? 8 : (r(12) * 8) | 0, hat: role === 1 ? r(13) < 0.75 : fem && !kid ? r(13) < 0.3 : false, hair: fem === 1, umbAt: r(14) * 1.9, umb: UMB[(r(15) * UMB.length) | 0], old, kid, phase: r(16) };
  }

  at(path, s, out) {
    const p = path.p, cum = path.cum; let i = 0; while (i < cum.length - 2 && cum[i + 1] < s) i++;
    const L = cum[i + 1] - cum[i] || 1, t = clamp((s - cum[i]) / L, 0, 1);
    out[0] = p[i * 2] + (p[i * 2 + 2] - p[i * 2]) * t; out[1] = p[i * 2 + 1] + (p[i * 2 + 3] - p[i * 2 + 1]) * t; out[2] = (p[i * 2 + 2] - p[i * 2]) / L; out[3] = (p[i * 2 + 3] - p[i * 2 + 1]) / L;
  }
  // Thân thể cho một người có lý lịch. extra ghi đè lên vóc dáng (tư thế, chỗ đứng...)
  embody(b, role = 0) { const s = (seedOf(b.id) >>> 0) % 100000, a = this.person(s * 0.1, role, b); a.pid = b.id; a.b = b; a.mood = null; a.re = null; return a; }
  // Thêm một người đi đường: hỏi phần mô phỏng xem ai đang có chuyến qua đây; hết dân phố thì tới khách vãng lai
  spawn(px, pz, cam) {
    const L = this.life; if (!L || !this.near.length) return;
    let T = null; if (!this.warming && this.due.length) T = L.toSeat(this.due.pop(), px, pz); // sắp tới giờ ngồi quán: đi bộ tới
    T = T || (Math.random() < 0.72 || this.busy < 0.2) && L.next(px, pz, this.warming) || L.passer(px, pz, this.near); if (!T || L.active.has(T.id)) return;
    const o = this._w || (this._w = []); L.pointAt(T, T.s, o); const leg = T.legs[o[4]], b = T.b, r = h1(seedOf(b.id) % 9973 * 0.31), hand = T.dir > 0 ? T.side0 * T.legs[0].dir : -T.side0 * T.legs[0].dir;
    const a = Object.assign(this.embody(b), { trip: T, act: T.act, v: T.v, hand, off: 0.75 + r * 0.9, mid: (h1(r * 91) - 0.5) * 1.7, path: leg.path, s: o[5], dir: leg.dir * T.dir, lat: 0, x: o[0], z: o[1], yaw: 0, idle: false, clip: 'stand', dist: r * 3, pause: 0, vendor: b.job === 'hangrong', mood: T.mood || null });
    a.lat = this.laneOf(a, leg.path, a.dir); a.x = o[0] - o[3] * a.lat; a.z = o[1] + o[2] * a.lat; a.yaw = Math.atan2(o[2] * a.dir, o[3] * a.dir);
    if (T.dir > 0 && T.s < 1.5 && !T.from.xa) { a.x = T.from.x; a.z = T.from.z; } // vừa bước từ cửa ra
    const x = a.x, z = a.z, d = Math.hypot(x - px, z - pz), door = T.dir > 0 && T.s < 2.5 && T.from.yaw !== undefined; if (d < (this.warming ? 6 : door ? 5 : 14) || d > 98) return;
    if (cam && !this.warming && !door && !T.seen && d < 45 && (x - cam.x) * cam.fx + (z - cam.z) * cam.fz > 0 && Math.random() < 0.8) return;
    const pt = { x, z }; if (this.nav.isWater(x, z) || (!door && this.nav.collide(pt, 0.2) && Math.hypot(pt.x - x, pt.z - z) > 0.6)) return;
    if (a.vendor) { a.hat = true; a.kid = false; } L.active.set(a.pid, a); this.people.push(a);
    // có người đi cùng: vợ chồng, bạn bè, hoặc người lớn dắt trẻ con
    if (!a.vendor && T.act !== 'theduc' && this.people.length < this.max * (1 + 0.6 * this.busy) && (a.kid ? b.age < 10 : h1(r * 17 + T.day) < 0.3)) { const h = h1(r * 23), mb = bio(`${b.id}:m`, a.kid ? { job: h < 0.5 ? 'noitro' : 'vanphong', age: b.age + 24 + Math.round(h * 12) } : { job: b.job, age: Math.round(b.age + (h - 0.5) * 6), fem: b.vo && T.act === 'dao' ? !b.fem : h < 0.7 ? b.fem : !b.fem }), c = this.embody(mb); this.people.push(Object.assign(c, { act: T.act, path: a.path, s: a.s, dir: a.dir, lat: a.lat, x, z, yaw: a.yaw, v: a.v, idle: false, clip: 'stand', dist: 0, pause: 0, mate: a })); if (a.kid) a.v = c.v = T.v = 0.85; a.friend = c; }
  }
  // đi bên nào của con đường này: trên phố thì vỉa hè bên tay mình đang đi, lối dạo và phố cấm xe thì rải khắp lòng đường
  laneOf(a, path, dir) { const w = path.r.w; return path.foot || path.r.closed ? clamp(a.hand * dir * 0.25 + a.mid, -1, 1) * Math.max(0.2, w / 2 - 0.5) : a.hand * dir * (w / 2 + a.off); }
  // khuất khỏi tầm: trả thân thể, phần mô phỏng giữ chuyến đi trên giấy
  drop(i) { const P = this.people, a = P[i]; P[i] = P[P.length - 1]; P.pop(); if (a.trip && this.life) this.life.release(a); if (a.friend) a.friend.mate = null; }

  // trời đổi rét, đổi nóng hẳn: cả phố thay áo (gọi lúc màn hình tối hoặc đang mở bảng)
  dress(cold) { const d = Math.abs(cold - (this.worn ?? cold)); this.cold = cold; if (this.worn === undefined) this.worn = cold; if (d < 0.2) return; this.worn = cold; while (this.people.length) this.drop(this.people.length - 1); this.folk = []; this.folkT = 0; this.quick = this.fresh = true; }
  prewarm(player, camera) { this.warming = true; for (let i = 0; i < 60; i++) this.update(0.1, player, camera); this.warming = false; }
  setGuest(x, z, yaw, tint) { this.guest = x === null || x === undefined ? null : { x, z, yaw, idle: true, clip: 'talk', scale: 1, tint: tint || [0.95, 0.75, 0.1], hat: false, path: null, fem: 0, grey: 0, belly: 0, pants: 0, hair: false, umbAt: 9, phase: 0 }; }

  // người đứng cố định theo mô tả {id, x, z, yaw, clip, role, look}: nét riêng ghi đè lên vóc dáng sinh theo toạ độ
  actor(c) { const pid = `s:${Math.round(c.x * 10)}:${Math.round(c.z * 10)}`, a = this.embody(bio(pid, c.role === 1 ? { job: 'buonban', fem: true } : c.role === 2 ? { job: 'huutri' } : c.role === 3 ? { job: 'buonban' } : c.look && c.look.fem === 0 ? { fem: false } : null), c.role || 0); if (!(c.look && c.look.kid)) { a.kid = false; if (a.scale < 0.8) a.scale = 0.9; } return Object.assign(a, { id: c.id, role: c.role === 1 && c.stall ? 0 : c.role || 0, x: c.x, z: c.z, yaw: c.yaw, yaw0: c.yaw, clip: c.clip, idle: true, seat: true, path: null, tag: c.tag || null }, c.look || {}); }

  // Chọn người ở quanh đây: gần trước, đúng giờ, trời mưa thì ai không có mái che đã về. Chỉ thêm bớt khi người chơi không nhìn thẳng vào chỗ đó.
  gather(px, pz, cam) {
    if (!this.chunks) return; const h = this.hours < 4 ? this.hours + 24 : this.hours, cand = [];
    const keep0 = new Set(this.folk.map((f) => f.id)), Z = this.clear; this.due.length = 0; for (const c of this.chunks.loaded.values()) { const F = c.folk; if (!F || Math.abs(c.x - px) > 130 || Math.abs(c.z - pz) > 130) continue;
      for (let i = 0; i < F.length; i += 8) { const x = F[i], z = F[i + 2], d = (x - px) ** 2 + (z - pz) ** 2; if (d > 4900 || h < F[i + 6] - 1.2 || h > F[i + 7] + 1.2 || (Z && Math.hypot(x - Z[0], z - Z[1]) < Z[2])) continue; if (this.rain > 0.2 && this.fields && this.fields.shelter(x, z) < 0.9) continue; const S = this.life && this.life.sitter(x, z, F[i + 5], F[i + 6], F[i + 7]); if (!S || h < S.h0 || h > S.h1 || this.away.has(S.b.id)) { if (S && h < S.h0 && h > S.h0 - 0.25) this.due.push([F, i, S]); continue; } cand.push([d, F, i, S]); } }
    for (const c of this.cast) { const d = (c.x - px) ** 2 + (c.z - pz) ** 2; if (d > 4900 || (this.rain > 0.2 && c.stall !== 'stall' && c.stall !== 'crates') || (c.of && c.of.hid)) continue; if (c.of && c.of.free && !keep0.has(c.id)) { const pt = { x: c.x, z: c.z }; if (this.nav.collide(pt, 0.25)) continue; } cand.push([d * 0.7, c, -1]); }
    cand.sort((a, b) => a[0] - b[0]); const keep = new Map(this.folk.map((f) => [f.id, f])), out = [], n = Math.min(cand.length, Math.round(this.maxFolk * (this.max / this.max0)));
    const seen = (x, z) => { const dx = x - cam.x, dz = z - cam.z, d = Math.hypot(dx, dz); return !this.warming && !this.quick && d < 42 && (dx * cam.fx + dz * cam.fz) / (d || 1) > 0.5; };
    for (let k = 0; k < n; k++) { const [, F, i, S] = cand[k]; if (i < 0) { const old = keep.get(F.id); if (old) { out.push(old); keep.delete(F.id); } else if (!seen(F.x, F.z)) out.push(this.actor(F)); continue; } const id = `${F[i].toFixed(1)},${F[i + 2].toFixed(1)}`, old = keep.get(id); if (old) { out.push(old); keep.delete(id); continue; } const w = this.people.findIndex((q) => q.pid === S.b.id); if (w >= 0) { if (!this.people[w].sat) continue; } else if (seen(F[i], F[i + 2])) continue; const a = this.embody(S.b, F[i + 5]); a.kid = false; a.role = F[i + 5]; if (a.scale < 0.8) a.scale = 0.9; if (w >= 0) { a.mood = this.people[w].mood; this.people[w].trip.over = true; this.drop(w); } out.push(Object.assign(a, { id, x: F[i], z: F[i + 2], yaw: F[i + 3], yaw0: F[i + 3], clip: POSES[F[i + 4]] || 'stand', idle: true, seat: true, path: null, h1: S.h1 })); }
    for (const f of keep.values()) if (f.h1 && h > f.h1 && this.life && this.people.length < this.max * 1.5 && this.getUp(f)) continue; else if (out.length < this.maxFolk && (f.x - px) ** 2 + (f.z - pz) ** 2 < 6400 && seen(f.x, f.z)) out.push(f); // đang nhìn thì chưa biến mất
    this.folk = out; this.quick = false;
  }

  // một chiếc ghế còn trống của quán, gần cửa vào nhất
  freeSeat(v, a) { let best = null, bd = 1e9, n = 0; for (const s of v.seats) { if (s.off || s.role || (s.pose !== 1 && s.pose !== 2 && s.pose !== 13)) continue; if (this.folk.some((f) => (f.x - s.x) ** 2 + (f.z - s.z) ** 2 < 0.2) || this.people.some((q) => q !== a && q.spot && q.spot.x === s.x && q.spot.z === s.z)) continue; n++; const d = (s.x - a.x) ** 2 + (s.z - a.z) ** 2; if (d < bd) { bd = d; best = s; } } return n > 1 ? best : null; } // luôn chừa một ghế cho mình
  // hết giờ ngồi: đứng dậy đi về chứ không tan biến
  getUp(f) { const T = this.life.leaveSeat(f); if (!T || this.life.active.has(f.pid)) return false; const o = this._w || (this._w = []); this.life.pointAt(T, 0, o); const leg = T.legs[0], a = Object.assign(f, { trip: T, act: T.act, v: T.v, hand: T.side0 * leg.dir, off: 0.9, mid: 0.3, path: leg.path, s: o[5], dir: leg.dir, idle: false, seat: false, clip: 'stand', dist: 0, pause: 0.8, vendor: false, id: undefined }); a.lat = this.laneOf(a, leg.path, a.dir); this.life.active.set(a.pid, a); this.people.push(a); return true; }

  update(dt, player, camera) {
    const px = player.pos.x, pz = player.pos.z, P = this.people, o = this._o || (this._o = [0, 0, 0, 0]); this.time = (this.time || 0) + dt;
    this.nearT -= dt;
    if (this.nearT <= 0) {
      this.nearT = 1.5; this.near.length = 0; let shut = 0;
      for (const path of this.paths) { const b = path.r.bb; if (b[0] < px + 95 && b[2] > px - 95 && b[1] < pz + 95 && b[3] > pz - 95) { const zn = zoneAt(path.p[0], path.p[1]); if (path.r.closed) shut += path.len; const n = Math.max(1, Math.round((path.len / 40) * (path.r.closed ? 7 : path.foot ? 2.5 : zn === ZONE.old ? 2 : path.r.kind >= K.residential ? 0.6 : 1))); for (let i = 0; i < n; i++) this.near.push(path); } } this.busy = Math.min(1, shut / 150);
    }
    const far = this._lx !== undefined && Math.hypot(px - this._lx, pz - this._lz) > 60; this._lx = px; this._lz = pz; if (far) { this.folkT = 0; this.quick = true; }
    for (let i = P.length - 1; i >= 0; i--) { const a = P[i]; if (a.gone || (a.x - px) ** 2 + (a.z - pz) ** 2 > 11025) this.drop(i); }
    const fwd = camera.getWorldDirection(this._d || (this._d = new THREE.Vector3())), cam = { x: camera.position.x, z: camera.position.z, fx: fwd.x, fz: fwd.z };
    const h = this.hours, want = Math.round(this.max * (1 + 0.6 * this.busy) * (h > 23.5 || h < 4.5 ? 0.25 : h < 5.5 ? 0.6 : 1) * (1 - 0.45 * this.rain)); if (this.fresh && this.near.length) { this.fresh = false; const w = this.warming; this.warming = true; for (let k = 0; k < want * 6 && P.length < want; k++) this.spawn(px, pz, cam); this.warming = w; } for (let k = 0; k < 3 && P.length < want; k++) this.spawn(px, pz, cam);
    this.folkT -= dt; if (this.folkT <= 0) { this.folkT = 0.8; this.gather(px, pz, cam); }

    const A = this.anim.array, Lk = this.look.array, M = this.meshes[0].instanceMatrix.array, m = this._m, heads = this.bake.heads, R = this.bake.ranges, gn = { hat: 0, hair: 0, umb: 0, pole: 0 }; let n = 0;
    const all = this.all; all.length = 0; if (this.guest) all.push(this.guest); for (const a of this.vip) all.push(a); for (const a of P) all.push(a); for (const a of this.folk) all.push(a);
    for (const a of all) {
      if (n >= this.cap) break;
      let row = -1; const umb = a.umbAt < this.coat && !a.seat && !a.vendor, wetNo = this.rain > 0.2 && !umb && !a.seat && a.mua !== 0;
      if (a.re && (a.re.t -= dt) <= 0) a.re = null;
      if (!a.idle) {
        const pd = Math.hypot(px - a.x, pz - a.z), T = a.trip, re = a.re;
        let v = a.v, face = null; if (a.pause > 0) { a.pause -= dt; v = 0; } if (re) { if (re.v !== undefined) v *= re.v; if (re.side && a.path) a.push = clamp((a.push || 0) + re.side * dt, -0.6, 1.6); if (re.look) face = re.look; }
        // mưa mà không có ô: chạy, gặp mái hiên thì nép vào đợi
        if (wetNo && !a.vendor) { v *= a.old ? 1.3 : 1.85; if (this.fields && a.pause <= 0 && Math.random() < dt * 0.9 && this.fields.shelter(a.x, a.z) > 0.9) { a.pause = 6 + Math.random() * 16; a.wait = true; } if (!a.path.foot) a.push = Math.min(1.6, (a.push || 0) + dt * 0.3); }
        // nhường đường: người chơi đứng chắn phía trước thì bước chậm và né sang bên
        if (pd < 1.3) { const fx = Math.sin(a.yaw), fz = Math.cos(a.yaw), ahead = (px - a.x) * fx + (pz - a.z) * fz; if (ahead > 0) { v *= 0.3; a.push = clamp((a.push || 0) + dt * 0.8, -0.6, 1.6); } }
        if (this.train && v > 0 && pd < 60 && this.train.blocks(a.x, a.z, a.y || 0, Math.sin(a.yaw), Math.cos(a.yaw))) v = 0;
        // người đi ngược chiều hoặc chậm phía trước: lách
        if (pd < 45 && v > 0 && !a.mate) for (const q of P) { if (q === a || q === a.friend || q.mate === a) continue; const dx = q.x - a.x, dz = q.z - a.z; if (dx * dx + dz * dz > 1.7) continue; const f = dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw); if (f > 0.1) { a.push = clamp((a.push || 0) + (dx * Math.cos(a.yaw) - dz * Math.sin(a.yaw) > 0 ? -1 : 1) * a.hand * dt * 0.9, -0.5, 1.4); if (f < 0.7) v *= 0.6; } }
        if (!re && !wetNo && a.push) a.push *= Math.exp(-dt * 0.35);
        const leg0 = a.path; let tx, tz, gx, gz, arrived = false;
        if (a.mate) { // đi cùng: cứ kè kè bên người kia
          const q = a.mate, side = a.sideOf || (a.sideOf = h1(a.phase * 7) < 0.5 ? -1 : 1); tx = Math.sin(q.yaw); tz = Math.cos(q.yaw); gx = q.x + tz * 0.58 * side - tx * 0.1; gz = q.z - tx * 0.58 * side - tz * 0.1; const g = Math.hypot(gx - a.x, gz - a.z); v = g < 0.12 ? 0 : Math.min(v * 1.7 + 0.3, g * 2.4); a.path = q.path; a.lat = q.lat; if (g > 7) { a.mate = null; a.gone = pd > 30; }
        } else if (a.di) { gx = a.di.x; gz = a.di.z; tx = gx - a.x; tz = gz - a.z; const g = Math.hypot(tx, tz) || 1; tx /= g; tz /= g; v = g < 0.08 ? 0 : Math.min(v, g * 2.5 + 0.2); if (!v) { tx = Math.sin(a.yaw); tz = Math.cos(a.yaw); } // có việc: bước thẳng tới a.di (sim/don_dep.js đặt)
        } else if (T) {
          const gap = Math.hypot((a.gx ?? a.x) - a.x, (a.gz ?? a.z) - a.z);
          if (T.wait > 0) { T.wait -= dt; v = 0; } else if (!(re && re.to)) T.s += v * dt * T.dir * clamp(1.6 - gap * 0.8, 0, 1);
          if (T.s >= T.len || T.s <= 0 && T.dir < 0) { T.s = clamp(T.s, 0, T.len); arrived = true; }
          this.life.pointAt(T, T.s, o); const leg = T.legs[o[4]], dir = leg.dir * T.dir; a.path = leg.path; a.s = o[5]; a.dir = dir;
          const want = this.laneOf(a, leg.path, dir) + (a.push || 0) * a.hand * dir; tx = o[2] * dir; tz = o[3] * dir;
          if (leg.path !== leg0) a.lat = want; else a.lat += clamp(want - a.lat, -dt * 1.3, dt * 1.3); gx = o[0] - o[3] * a.lat; gz = o[1] + o[2] * a.lat;
          const end = T.dir > 0 ? T.to : T.from, rem = T.dir > 0 ? T.len - T.s : T.s; if (rem < 7 && !end.xa) { if (T.dir > 0 && T.to.venue && !a.spot && a.spot !== 0) a.spot = this.freeSeat(T.to.venue, a) || 0; const e = T.dir > 0 && a.spot ? a.spot : end, k = 1 - rem / 7; gx += (e.x - gx) * k; gz += (e.z - gz) * k; }
          a.gx = gx; a.gz = gz; if (arrived && T.wait <= 0 && Math.hypot(gx - a.x, gz - a.z) < 0.5) { if (T.to.sit) { a.sat = true; T.wait = 1e9; } else if (this.life.arrive(a)) a.hand = -a.hand; else a.gone = true; }
          if (v > 0 && arrived && T.wait <= 0) v = Math.max(v, 0.8);
        } else { tx = Math.sin(a.yaw); tz = Math.cos(a.yaw); gx = a.x; gz = a.z; v = 0; if (pd > 30) a.gone = true; }
        if (re && re.to) { gx = re.to.x; gz = re.to.z; const g = Math.hypot(gx - a.x, gz - a.z); v = g < 0.15 ? 0 : a.v * (re.v || 1); if (v) { tx = (gx - a.x) / g; tz = (gz - a.z) / g; } } // phản ứng cần bước tới một chỗ
        // bước tới chỗ cần tới, không nhanh hơn sức chân
        { const dx = gx - a.x, dz = gz - a.z, d = Math.hypot(dx, dz), hop = a.pause > 0 || (re && re.v === 0) ? 0 : Math.min(d, Math.max(v * 1.5, d > 0.25 ? 1.1 : 0) * dt); if (d > 1e-4 && hop > 0) { a.x += (dx / d) * hop; a.z += (dz / d) * hop; } v = hop / Math.max(dt, 1e-4); if (d > 0.4) { tx = tx * 0.5 + (dx / d); tz = tz * 0.5 + (dz / d); } a.dist += hop; a.sp = v; a.bx = a.x; a.bz = a.z; a.hop = hop; }
        { const dx = a.x - px, dz = a.z - pz, d = Math.hypot(dx, dz), r = player.mode === 'bike' ? 0.85 : 0.6; if (d < r && Math.abs((a.y || 0) - player.y) < 2) { const nx = d > 0.02 ? dx / d : tz, nz = d > 0.02 ? dz / d : -tx; a.x = px + nx * r; a.z = pz + nz * r; } } // không ai đi xuyên qua mình
        if (pd < 40 && !a.sat && !(a.ghost > 0 && (a.ghost -= dt))) { const pt = this._pt || (this._pt = { x: 0, z: 0 }); pt.x = a.x; pt.z = a.z; if (this.nav.collide(pt, 0.28)) { a.x = pt.x; a.z = pt.z; if (a.hop > 0 && Math.hypot(a.x - (a.ox ?? 1e9), a.z - (a.oz ?? 1e9)) < a.hop * 0.4) { a.jam = (a.jam || 0) + dt; a.push = Math.max(-0.75, (a.push || 0) - dt * 0.7); if (a.jam > 3) { a.jam = 0; a.ghost = 1.5; } } } else a.jam = 0; a.ox = a.x; a.oz = a.z; } // vướng góc nhà, cột: dạt ra mép đường, quá ba giây thì lách qua
        const sit = T && T.wait > 0 && T.dir < 0 && a.spot || a.sat; if (face && v < 0.4) a.yaw = dampAngle(a.yaw, Math.atan2(face.x - a.x, face.z - a.z), 7, dt); else if (sit && v < 0.1) a.yaw = dampAngle(a.yaw, a.sat ? T.to.yaw : a.spot.yaw, 6, dt); else if (v > 0.12) { a.yaw = dampAngle(a.yaw, Math.atan2(tx, tz), 6, dt); a.wait = false; } else if (a.wait && a.path) { this.at(a.path, a.s, o); a.yaw = dampAngle(a.yaw, Math.atan2(o[0] - a.x, o[1] - a.z), 4, dt); } // đứng trú thì quay mặt ra đường nhìn mưa
        a.clip = sit ? (a.sat ? POSES[T.to.pose] : h1(a.phase * 5) < 0.6 ? 'tea' : 'sit') || 'sit' : T && T.wait > 0 && T.dir < 0 ? (a.act === 'thamquan' || h1(a.phase * 3) < 0.3 ? 'phone' : 'stand') : 'stand';
        if (v > 0.12) row = R.walk[0] + ((((a.dist / (STRIDE * a.scale) + a.phase) % 1) + 1) % 1) * WALK_FRAMES;
        if (Math.random() < dt * 0.01 && !a.mate && this.rain < 0.1 && a.pause <= 0) a.pause = 1 + Math.random() * 4;
      } else if (a.seat && a.re && a.re.look) { const ty = Math.atan2(a.re.look.x - a.x, a.re.look.z - a.z), dy = Math.atan2(Math.sin(ty - a.yaw0), Math.cos(ty - a.yaw0)); a.yaw = dampAngle(a.yaw, a.re.turn ? ty : a.yaw0 + clamp(dy, -0.7, 0.7), 5, dt);
      } else if (a.seat && (px - a.x) ** 2 + (pz - a.z) ** 2 < 6 && player.speed < 2) { // người lạ tới gần: ngước nhìn một chút rồi thôi
        const ty = Math.atan2(px - a.x, pz - a.z), dy = Math.atan2(Math.sin(ty - a.yaw0), Math.cos(ty - a.yaw0)); a.yaw = dampAngle(a.yaw, a.yaw0 + clamp(dy, -0.5, 0.5), 2.5, dt);
      } else if (a.seat) a.yaw = dampAngle(a.yaw, a.yaw0, 1.5, dt);
      if (row < 0) { const c = R[a.re && a.re.clip ? a.re.clip : a.wait || umb ? 'stand' : a.clip] || R.stand; row = c[0] + ((this.time * 0.16 * (0.8 + a.phase * 0.4) + a.phase) % 1) * STILL; }
      { const dx = a.x - cam.x, dz = a.z - cam.z, d2 = dx * dx + dz * dz, fl = Math.hypot(cam.fx, cam.fz); if (d2 > 200 && fl > 0.3 && dx * cam.fx + dz * cam.fz < Math.sqrt(d2) * fl * 0.25 && !this.warming) continue; } // ngoài khung hình và đủ xa để bóng cũng không lọt vào: khỏi vẽ
      const y = this.nav.groundY(a.x, a.z, a.gy); a.y = y;
      this._q.setFromAxisAngle(this._up, a.yaw); this._s.set(a.scale, a.scale, a.scale); this._p.set(a.x, y, a.z);
      m.compose(this._p, this._q, this._s); m.toArray(M, n * 16);
      A[n * 4] = row; A[n * 4 + 1] = a.tint[0]; A[n * 4 + 2] = a.tint[1]; A[n * 4 + 3] = a.tint[2]; Lk[n * 4] = a.pants; Lk[n * 4 + 1] = a.fem; Lk[n * 4 + 2] = a.grey; Lk[n * 4 + 3] = a.belly;
      if (a.hat || a.hair || umb || a.vendor) {
        const r0 = Math.floor(row), f = row - r0, hd = (i) => heads[r0 * 3 + i] * (1 - f) + heads[(r0 + 1) * 3 + i] * f, hx = hd(0), hy = hd(1), hz = hd(2), c = Math.cos(a.yaw), s = Math.sin(a.yaw);
        const put = (kind, dy, tint) => { const g = this.gear[kind], i = gn[kind]++; this._p.set(a.x + (hx * c + hz * s) * a.scale, y + (hy + dy) * a.scale, a.z + (-hx * s + hz * c) * a.scale); m.compose(this._p, this._q, this._s); m.toArray(g.instanceMatrix.array, i * 16); if (tint) { const t = g.geometry.attributes.aTint.array; t[i * 3] = tint[0]; t[i * 3 + 1] = tint[1]; t[i * 3 + 2] = tint[2]; } };
        if (a.hat && !umb) put('hat', 0.13); if (a.hair) put('hair', 0.085); if (umb) put('umb', 0.1, a.umb); if (a.vendor) put('pole', 0);
      }
      n++;
    }
    for (const mesh of this.meshes) mesh.count = n;
    this.meshes[0].instanceMatrix.needsUpdate = true; this.anim.needsUpdate = true; this.look.needsUpdate = true;
    for (const k in this.gear) { const g = this.gear[k]; g.count = gn[k]; g.visible = gn[k] > 0; if (gn[k]) { g.instanceMatrix.needsUpdate = true; if (g.userData.tinted) g.geometry.attributes.aTint.needsUpdate = true; } }
  }
}
export { damp, CURB };
