// Dòng xe Hà Nội, phần vẽ: đàn xe máy (có người lái đội mũ bảo hiểm), ô tô, taxi, xe buýt. Mỗi loại xe là một InstancedMesh (một lệnh vẽ cho cả trăm chiếc).
// Xe nghĩ gì, đi đâu, nhường ai nằm ở traffic-flow.js (không three.js). Cột đèn ở traffic-lights.js.
import * as THREE from 'three';
import { G } from '../core/geo.js';
import { hash, segDist2 } from '../core/util.js';
import { Flow } from './traffic-flow.js';
import { Lights } from './traffic-lights.js';
import { motorbike, car, bus } from '../models/vehicles.js';
import { propGeometry } from '../world/materials.js';
import { bakePose, appendBaked } from './humans.js';
import { RIDE_POSE, PILLION_POSE } from './player.js';

const BIKE_COLORS = [[0.5, 0.03, 0.03], [0.02, 0.02, 0.025], [0.7, 0.7, 0.68], [0.05, 0.12, 0.4], [0.3, 0.31, 0.33], [0.07, 0.07, 0.08], [0.55, 0.55, 0.57], [0.02, 0.2, 0.12], [0.45, 0.08, 0.2], [0.6, 0.38, 0.04], [0.02, 0.25, 0.3]];
const SHIRT_COLORS = [[0.9, 0.9, 0.88], [0.1, 0.25, 0.6], [0.7, 0.1, 0.1], [0.08, 0.08, 0.1], [0.15, 0.4, 0.2], [0.85, 0.65, 0.1], [0.5, 0.5, 0.52], [0.75, 0.3, 0.45], [0.2, 0.55, 0.6], [0.02, 0.5, 0.25], [0.9, 0.45, 0.1]];
const CAR_COLORS = [[0.75, 0.75, 0.76], [0.03, 0.03, 0.035], [0.45, 0.46, 0.48], [0.5, 0.05, 0.05], [0.05, 0.1, 0.3], [0.85, 0.85, 0.83]];
const PONCHO = [[0.04, 0.12, 0.42], [0.55, 0.04, 0.06], [0.72, 0.52, 0.03], [0.03, 0.3, 0.2], [0.5, 0.52, 0.55], [0.42, 0.08, 0.34], [0.02, 0.3, 0.46], [0.66, 0.22, 0.03]];
const TAXI_COLORS = [[0.02, 0.45, 0.22], [0.85, 0.85, 0.83], [0.0, 0.5, 0.55], [0.9, 0.75, 0.05]];
const BOX_COLORS = [[0.02, 0.42, 0.3], [0.8, 0.28, 0.03], [0.06, 0.2, 0.55], [0.55, 0.05, 0.07], [0.12, 0.12, 0.13]]; // thùng giao hàng: màu trơn, không tên hãng nào
const JACKET = [[0.02, 0.45, 0.24], [0.75, 0.5, 0.03], [0.05, 0.3, 0.5]]; // áo khoác xe ôm công nghệ: ba màu trơn

export class Traffic extends Flow {
  constructor(scene, world, nav, mats, humanFar, quality) {
    super(world, nav, quality);
    // ----- lưới hình: xe + người lái nướng sẵn -----
    const rider = bakePose(humanFar, 'idle', 0, RIDE_POSE);
    const withRider = (kind) => {
      const g = new G(); motorbike(g, kind, 0);
      g.push().move(-0.3, -0.09, 0).rotY(Math.PI / 2); appendBaked(g, rider);
      // mũ bảo hiểm nửa đầu, cùng màu xe
      g.color(0xdddddd, 1).gloss(0.7).lathe(rider.head[0], rider.head[1] + 0.085, rider.head[2], [[0.128, -0.02], [0.134, 0.02], [0.122, 0.09], [0.088, 0.14], [0.035, 0.162], [0, 0.165]], 8).gloss(0);
      g.pop(); return g;
    };
    const geos = [withRider('wave'), withRider('scooter'), withRider('cub'), car(new G(), false), car(new G(), true), bus(new G())];
    // bản xa: vài khối hộp là đủ khi xe chỉ còn vài điểm ảnh (xe máy ngoài 60 m, ô tô ngoài 90 m)
    const bikeFar = new G(); bikeFar.color(0xd8d8d8, 1).box(-0.85, 0.3, -0.15, 0.5, 0.78, 0.15).rgb(0.03, 0.03, 0.03).box(0.38, 0, -0.05, 0.9, 0.56, 0.05).box(-0.88, 0, -0.05, -0.34, 0.56, 0.05)
      .rgb(0.75, 0.75, 0.75, 0.5).box(-0.45, 0.78, -0.2, -0.1, 1.42, 0.2).rgb(0.25, 0.3, 0.38).box(-0.42, 0.42, -0.2, 0.12, 0.8, 0.2).color(0xdddddd, 1).box(-0.38, 1.42, -0.13, -0.12, 1.68, 0.13)
      .rgb(1, 0.95, 0.8).glow(0.85).box(0.5, 0.84, -0.08, 0.52, 0.98, 0.08, 'X').rgb(0.9, 0.05, 0.03).glow(0.7).box(-0.87, 0.58, -0.08, -0.85, 0.7, 0.08, 'x').glow(0);
    const carFar = new G(); carFar.color(0xdcdcdc, 1).box(-2.15, 0.2, -0.88, 2.15, 0.82, 0.88).rgb(0.03, 0.05, 0.07).gloss(1).box(-1.5, 0.82, -0.8, 0.9, 1.45, 0.8, 'xXzZ').gloss(0).color(0xdcdcdc, 1).box(-1.5, 1.45, -0.8, 0.9, 1.47, 0.8, 'Y')
      .rgb(1, 0.96, 0.85).glow(0.8).box(2.15, 0.5, -0.75, 2.16, 0.7, 0.75, 'X').rgb(0.9, 0.04, 0.03).glow(0.7).box(-2.16, 0.5, -0.75, -2.15, 0.7, 0.75, 'x').glow(0);
    geos.push(bikeFar, carFar);
    const mat = mats.makeProp({ instanced: true });
    this.meshes = geos.map((g, t) => {
      const cap = t < 3 || t === 6 ? this.maxBikes : t === 5 ? 4 : this.maxCars, geo = propGeometry(g.pack());
      geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3));
      geo.setAttribute('aTint2', new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3));
      const m = new THREE.InstancedMesh(geo, mat, cap); m.count = 0; m.frustumCulled = false; m.castShadow = quality.shadow > 0 && t < 6; m.receiveShadow = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); return m;
    });
    // áo mưa cánh dơi trùm cả người lẫn tay lái: đủ màu, bay phần phật
    const pc = new G(); pc.color(0xffffff, 1).gloss(0.45).sway(0); const ring = [[0.09, 1.44, -0.27, 0.09], [0.24, 1.3, -0.25, 0.25], [0.36, 1.02, -0.16, 0.34], [0.52, 0.72, -0.1, 0.42], [0.6, 0.5, -0.08, 0.46]], S = 10; let prev = null;
    for (const [rx, y, cx, rz] of ring) { const row = []; pc.sway(y < 0.8 ? 0.5 : y < 1.1 ? 0.18 : 0); for (let i = 0; i < S; i++) { const a = (i / S) * 6.2832, f = 1 + 0.07 * Math.sin(i * 2.5 + y * 9), nx = Math.cos(a), nz = Math.sin(a); row.push(pc.v(cx + nx * rx * f, y + (nx > 0.5 && y < 0.9 ? 0.16 : 0), nz * rz * f, nx * 0.85, 0.5, nz * 0.85)); } if (prev) for (let i = 0; i < S; i++) { const j = (i + 1) % S; pc.tri(prev[i], prev[j], row[i]); pc.tri(prev[j], row[j], row[i]); } prev = row; }
    const pg = propGeometry(pc.pack()); pg.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(this.maxBikes * 3).fill(1), 3)); pg.setAttribute('aTint2', new THREE.InstancedBufferAttribute(new Float32Array(this.maxBikes * 3).fill(1), 3));
    this.ponchos = new THREE.InstancedMesh(pg, mats.makeProp({ instanced: true, side: THREE.DoubleSide }), this.maxBikes); this.ponchos.count = 0; this.ponchos.frustumCulled = false; this.ponchos.castShadow = quality.shadow > 0; this.ponchos.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(this.ponchos);
    // người ngồi sau (khách đi xe ôm; trẻ con thì thu nhỏ) và thùng giao hàng: chỉ vẽ trong 80 m
    const inst = (g, cap, shadow) => { const q = propGeometry(g.pack()); for (const n of ['aTint', 'aTint2']) q.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3)); const m = new THREE.InstancedMesh(q, mat, cap); m.count = 0; m.frustumCulled = false; m.castShadow = shadow && quality.shadow > 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); return m; };
    const pl = bakePose(humanFar, 'idle', 0, PILLION_POSE), pil = new G(); pil.push().rotY(Math.PI / 2); appendBaked(pil, pl); pil.color(0xdddddd, 1).gloss(0.7).lathe(pl.head[0], pl.head[1] + 0.085, pl.head[2], [[0.128, -0.02], [0.134, 0.02], [0.122, 0.09], [0.088, 0.14], [0.035, 0.162], [0, 0.165]], 8).gloss(0).pop();
    const bx = new G(); bx.color(0xffffff, 1).gloss(0.25).box(-0.98, 0.82, -0.24, -0.54, 1.24, 0.24).gloss(0).rgb(0.7, 0.72, 0.72).box(-0.985, 1.06, -0.245, -0.535, 1.09, 0.245).rgb(0.05, 0.05, 0.05).box(-0.95, 0.78, -0.2, -0.55, 0.82, 0.2);
    this.meshes.push(inst(pil, this.maxBikes, true), inst(bx, this.maxBikes, true)); this.lights = new Lights(scene, mats, this.net, quality); for (const a of this.agents) this.paint(a);
  }

  // màu của từng xe, bốc một lần lúc sinh (tất định theo số xe)
  paint(a) {
    const q = (k, L) => L[Math.floor(hash(a.id, k) * L.length)]; a.tint = a.type < 3 ? q(1, BIKE_COLORS) : a.type === 5 ? [1, 1, 1] : a.type === 4 ? q(1, TAXI_COLORS) : q(1, CAR_COLORS); // loại 4 là taxi (có hộp đèn trên nóc): luôn sơn màu hãng taxi
    a.tint2 = a.ma === 'om' && a.type < 3 ? q(2, JACKET) : q(2, SHIRT_COLORS); a.tint3 = q(3, SHIRT_COLORS); a.tint4 = q(4, BOX_COLORS); a.coatC = q(5, PONCHO); a.coat = a.wear ? a.coatC : null;
  }
  eyeOf(camera) { const d = camera.getWorldDirection(this._d || (this._d = new THREE.Vector3())), l = Math.hypot(d.x, d.z) || 1, c = this._cam || (this._cam = { x: 0, z: 0, fx: 0, fz: 1 }); c.x = camera.position.x; c.z = camera.position.z; c.fx = d.x / l; c.fz = d.z / l; return c; }
  get day() { return this.sim && this.sim.clock ? this.sim.clock.day | 0 : 0; }
  // Chạy trước vài chục giây mô phỏng (không vẽ) để lúc vào game phố đã đông xe sẵn.
  prewarm(player, camera, hours) { this.warm(player, this.eyeOf(camera), hours, this.day); }

  update(dt, player, camera, hours, simOnly = false) {
    this.run(dt, player, this.eyeOf(camera), hours, this.day); if (simOnly) return;
    // ----- ghi ma trận instance -----
    let np = 0; const A = this.agents, counts = this._n || (this._n = new Array(10).fill(0)), ccx = camera.position.x, ccz = camera.position.z, M = this.meshes; counts.fill(0);
    const put = (m, i, off, arr, k, c) => { const b = m.instanceMatrix.array, o = i * 16; for (let q = 0; q < 12; q++) b[o + q] = arr[off + q] * k; for (let q = 12; q < 16; q++) b[o + q] = arr[off + q]; b[o + 13] += (1 - k) * 0.62; const t = m.geometry.attributes.aTint.array, u = m.geometry.attributes.aTint2.array; t[i * 3] = u[i * 3] = c[0]; t[i * 3 + 1] = u[i * 3 + 1] = c[1]; t[i * 3 + 2] = u[i * 3 + 2] = c[2]; }; // k thu nhỏ quanh yên xe (cao 0,62 m)
    for (const a of A) {
      const d2 = (a.x - ccx) ** 2 + (a.z - ccz) ** 2, mi = a.type < 3 ? (d2 > 3600 ? 6 : a.type) : a.type < 5 ? (d2 > 8100 ? 7 : a.type) : a.type;
      const m = M[mi], i = counts[mi]; if (i >= m.instanceMatrix.count) continue; counts[mi]++;
      const arr = m.instanceMatrix.array, off = i * 16, fx = Math.sin(a.yaw), fz = Math.cos(a.yaw), rx = -fz, rz = fx, cl = Math.cos(a.lean), sl = Math.sin(a.lean);
      // cột: X = hướng tới, Y = lên (nghiêng), Z = phải (nghiêng)
      arr[off] = fx; arr[off + 1] = 0; arr[off + 2] = fz; arr[off + 3] = 0;
      arr[off + 4] = rx * sl; arr[off + 5] = cl; arr[off + 6] = rz * sl; arr[off + 7] = 0;
      arr[off + 8] = rx * cl; arr[off + 9] = -sl; arr[off + 10] = rz * cl; arr[off + 11] = 0;
      arr[off + 12] = a.x; arr[off + 13] = a.y || 0; arr[off + 14] = a.z; arr[off + 15] = 1;
      if (a.grow < 1) for (let q = 0; q < 12; q++) arr[off + q] *= a.grow; // hiện ra ở xa tít thì lớn dần
      if (a.type < 3) {
        if (a.wear && np < this.maxBikes && d2 < 14400) { const pm = this.ponchos.instanceMatrix.array, pt = this.ponchos.geometry.attributes.aTint.array; for (let q = 0; q < 16; q++) pm[np * 16 + q] = arr[off + q]; pt[np * 3] = a.coatC[0]; pt[np * 3 + 1] = a.coatC[1]; pt[np * 3 + 2] = a.coatC[2]; np++; }
        if (d2 < 6400) { if (a.pal && counts[8] < this.maxBikes) put(M[8], counts[8]++, off, arr, a.pal, a.tint3); if (a.box && counts[9] < this.maxBikes) put(M[9], counts[9]++, off, arr, 1, a.tint4); }
      }
      const t1 = m.geometry.attributes.aTint.array, t2 = m.geometry.attributes.aTint2.array;
      t1[i * 3] = a.tint[0]; t1[i * 3 + 1] = a.tint[1]; t1[i * 3 + 2] = a.tint[2]; t2[i * 3] = a.tint2[0]; t2[i * 3 + 1] = a.tint2[1]; t2[i * 3 + 2] = a.tint2[2];
    }
    this.ponchos.count = np; if (np) { this.ponchos.instanceMatrix.needsUpdate = true; this.ponchos.geometry.attributes.aTint.needsUpdate = true; }
    for (let t = 0; t < M.length; t++) { const m = M[t]; m.count = counts[t]; if (!counts[t]) continue; m.instanceMatrix.needsUpdate = true; m.geometry.attributes.aTint.needsUpdate = true; m.geometry.attributes.aTint2.needsUpdate = true; }
    this.lights.update(this.t, player.pos.x, player.pos.z, this.sigOn);
  }
}
export { hash, segDist2 };
