// Đoàn tàu chạy trên tuyến đường sắt thật (OSM): từ ga Hà Nội qua phố đường tàu, ga Long Biên, lên cầu Long Biên rồi sang sông, và ngược lại.
// Tàu đi chậm như ngoài đời (khoảng 27 km/h), kéo còi trước chỗ giao cắt; xe cộ và người đi bộ tự dừng, người chơi đứng gần thì được đẩy nép ra.
// Lịch chạy là của game, không phải giờ tàu thật.
import * as THREE from 'three';
import { G } from '../core/geo.js';
import { roadY } from '../world/data.js';
import { propGeometry } from '../world/materials.js';

const V = 7.5, CARS = 7, GAP = 15.2, STEP = 4; // m/s, số toa kể cả đầu máy, khoảng cách tâm hai toa, bước lấy mẫu đường ray (m)

// toa xe: x dọc tàu, dài 14,4 m, rộng 2,7 m. Kính sáng đèn ban đêm nhờ kênh glow.
function coach(g) {
  const w = 1.35, L = 7.2;
  for (const x of [-5, 5]) { g.rgb(0.03, 0.03, 0.032).cube(x, 0.28, 0, 2.6, 0.5, 1.7); for (const dx of [-0.8, 0.8]) for (const z of [-0.75, 0.75]) g.push().move(x + dx, 0.42, z).rotX(Math.PI / 2).rgb(0.09, 0.08, 0.075).cyl(0, -0.06, 0, 0.42, 0.42, 0.12, 10, true, true).pop(); }
  g.rgb(0.05, 0.05, 0.055).cube(0, 0.55, 0, 6, 0.35, 2.0);
  g.gloss(0.35).rgb(0.035, 0.09, 0.27).box(-L, 0.85, -w, L, 1.85, w, 'xXzZ').rgb(0.5, 0.03, 0.03).box(-L, 1.85, -w, L, 1.95, w, 'zZ').rgb(0.62, 0.62, 0.58).box(-L, 1.95, -w, L, 3.0, w, 'xXzZ');
  g.rgb(0.3, 0.31, 0.32).gloss(0.1).quad([-L, 3.0, w], [L, 3.0, w], [L, 3.55, 0.7], [-L, 3.55, 0.7]).quad([-L, 3.55, 0.7], [L, 3.55, 0.7], [L, 3.55, -0.7], [-L, 3.55, -0.7]).quad([-L, 3.55, -0.7], [L, 3.55, -0.7], [L, 3.0, -w], [-L, 3.0, -w]);
  for (let i = 0; i < 9; i++) { const x = -5.4 + i * 1.35; g.rgb(0.55, 0.42, 0.22).gloss(0.9).glow(0.5).box(x - 0.45, 2.05, -w - 0.015, x + 0.45, 2.75, w + 0.015, 'zZ').glow(0); }
  g.gloss(0).rgb(0.02, 0.02, 0.02).cube(-L - 0.2, 0.9, 0, 0.5, 2.1, 1.1).cube(L + 0.2, 0.9, 0, 0.5, 2.1, 1.1);
}
// đầu máy diesel: hai buồng lái, thân đỏ kem, đèn pha
function loco(g) {
  const w = 1.36, L = 7.4;
  for (const x of [-4.4, 4.4]) { g.rgb(0.03, 0.03, 0.032).cube(x, 0.22, 0, 3.6, 0.62, 1.9); for (const dx of [-1.25, 0, 1.25]) for (const z of [-0.8, 0.8]) g.push().move(x + dx, 0.46, z).rotX(Math.PI / 2).rgb(0.1, 0.09, 0.08).cyl(0, -0.06, 0, 0.46, 0.46, 0.12, 10, true, true).pop(); }
  g.gloss(0.4).rgb(0.42, 0.035, 0.03).box(-L + 0.5, 0.85, -w, L - 0.5, 2.0, w, 'zZ').rgb(0.66, 0.58, 0.4).box(-L + 0.5, 2.0, -w, L - 0.5, 2.22, w, 'zZ').rgb(0.42, 0.035, 0.03).box(-L + 0.5, 2.22, -w, L - 0.5, 3.1, w, 'zZ');
  g.rgb(0.12, 0.12, 0.13).box(-L + 0.5, 3.1, -w, L - 0.5, 3.4, w, 'zZY').rgb(0.05, 0.05, 0.055).cube(0, 3.4, 0, 5, 0.25, 1.3); for (const x of [-2.4, -0.8, 0.8, 2.4]) g.rgb(0.06, 0.06, 0.065).box(x - 0.6, 2.3, -w - 0.02, x + 0.6, 2.95, w + 0.02, 'zZ');
  for (const s of [-1, 1]) { const a = s * (L - 0.5), b = s * L, q = (p0, p1, p2, p3) => (s > 0 ? g.quad(p0, p1, p2, p3) : g.quad(p1, p0, p3, p2));
    g.rgb(0.42, 0.035, 0.03); q([b, 0.85, w * 0.92], [b, 0.85, -w * 0.92], [b, 2.2, -w * 0.92], [b, 2.2, w * 0.92]); g.rgb(0.05, 0.07, 0.09).gloss(1); q([b, 2.2, w * 0.92], [b, 2.2, -w * 0.92], [a, 3.1, -w * 0.9], [a, 3.1, w * 0.9]); g.gloss(0.4).rgb(0.42, 0.035, 0.03);
    for (const z of [-1, 1]) { const p = [[a, 0.85, w * z], [b, 0.85, w * 0.92 * z], [b, 2.2, w * 0.92 * z], [a, 3.1, w * z]]; if (z * s > 0) g.quad(p[0], p[1], p[2], p[3]); else g.quad(p[1], p[0], p[3], p[2]); }
    g.rgb(0.66, 0.58, 0.4); q([b + s * 0.01, 1.25, 1.1], [b + s * 0.01, 1.25, -1.1], [b + s * 0.01, 1.5, -1.1], [b + s * 0.01, 1.5, 1.1]);
    g.rgb(1, 0.9, 0.66).glow(1); for (const z of [-0.85, 0.85]) g.cube(b + s * 0.03, 1.75, z, 0.08, 0.26, 0.26); g.cube(b - s * 0.42, 3.05, 0, 0.3, 0.24, 0.4); g.glow(0).gloss(0).rgb(0.03, 0.03, 0.03).cube(b + s * 0.15, 0.4, 0, 0.3, 0.45, 2.3); }
}

export class Train {
  constructor(scene, world, mats, shadow) {
    this.P = this.chain(world); this.len = (this.P.length / 3 - 1) * STEP; this.active = false; this.nx = this.nz = 0; this.wait = 25; this.dir = 1; this.s = 0; this.cars = Array.from({ length: CARS }, () => ({ x: 0, y: -99, z: 0, tx: 1, tz: 0 })); this.near = Infinity; this.horn = 0; this.onHorn = null;
    const mat = mats.makeProp({ instanced: true, side: THREE.DoubleSide });
    const mk = (f, n) => { const g = new G(); f(g); const geo = propGeometry(g.pack()); for (const k of ['aTint', 'aTint2']) geo.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3)); const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = shadow; m.visible = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); return m; };
    this.head = mk(loco, 1); this.body = mk(coach, CARS - 1); this._m = new THREE.Matrix4(); this._o = new THREE.Object3D(); this._o.rotation.order = 'YXZ';
  }
  // Nối các đoạn ray của OSM thành một đường liền: bắt đầu từ nhịp cầu dài nhất rồi lần ngược về ga, luôn chọn đoạn rẽ ít nhất.
  chain(world) {
    const R = world.rails, end = (r, e) => (e ? [r.p[r.p.length - 2], r.p[r.p.length - 1]] : [r.p[0], r.p[1]]), near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.6;
    const bridge = R.filter((r) => r.elev).sort((a, b) => b.len - a.len)[0]; if (!bridge) return [];
    const used = new Set([bridge]), list = [[bridge, end(bridge, 0)[0] > end(bridge, 1)[0]]]; // [đoạn, đi ngược], từ cầu về ga
    for (let k = 0; k < 40; k++) {
      const [r, rev] = list[list.length - 1], p = r.p, n = p.length, tail = end(r, rev ? 1 : 0), q = rev ? [p[n - 4], p[n - 3]] : [p[2], p[3]], dx = tail[0] - q[0], dz = tail[1] - q[1], dl = Math.hypot(dx, dz) || 1; let best = null, bs = 0.5;
      for (const c of R) if (!used.has(c)) for (const e of [0, 1]) if (near(end(c, e), tail)) { const m = c.p.length, u = e ? [c.p[m - 4], c.p[m - 3]] : [c.p[2], c.p[3]], vx = u[0] - tail[0], vz = u[1] - tail[1], cs = (vx * dx + vz * dz) / ((Math.hypot(vx, vz) || 1) * dl) + Math.min(c.len, 200) * 0.0002; if (cs > bs) { bs = cs; best = [c, e === 0]; } }
      if (!best) break; used.add(best[0]); list.push(best);
    }
    // lấy mẫu đều, thứ tự từ ga ra cầu. rev = true: đi theo chiều p tăng dần khi lần từ cầu về ga
    const raw = []; for (const [r, rev] of list) { const pts = []; for (let i = 0; i < r.p.length; i += 2) pts.push([r.p[i], r.p[i + 1], r.cum[i / 2]]); if (!rev) pts.reverse(); for (let i = 0; i < pts.length - 1; i++) { const [x0, z0, s0] = pts[i], [x1, z1, s1] = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 2)); for (let j = 0; j < n; j++) { const t = j / n; raw.push([x0 + (x1 - x0) * t, roadY(r, s0 + (s1 - s0) * t), z0 + (z1 - z0) * t]); } } }
    raw.reverse(); const out = []; let acc = 0, want = 0; for (let i = 0; i < raw.length; i++) { if (i) { const a = raw[i - 1], b = raw[i], d = Math.hypot(b[0] - a[0], b[2] - a[2]); while (want <= acc + d && d > 0) { const t = (want - acc) / d; out.push(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); want += STEP; } acc += d; } }
    return out;
  }
  at(s, o) { const P = this.P, n = P.length / 3 - 1, f = Math.max(0, Math.min(n - 0.001, s / STEP)), i = Math.floor(f), t = f - i, a = i * 3; o.x = P[a] + (P[a + 3] - P[a]) * t; o.y = P[a + 1] + (P[a + 4] - P[a + 1]) * t; o.z = P[a + 2] + (P[a + 5] - P[a + 2]) * t; return o; }
  start(dir = Math.random() < 0.5 ? 1 : -1, s = null) { this.active = true; this.dir = dir; this.s = s ?? (dir > 0 ? 0 : this.len); this.horn = 4; }
  // cho tàu tới gần (x, z): đầu máy còn cách chừng dist mét, chạy từ ga ra cầu. quiet: hẹn vắng tàu trong bấy nhiêu giây
  pass(x, z, dist) { const o = {}; let best = 1e9, bs = 0; for (let s = 0; s < this.len; s += 4) { this.at(s, o); const d = (o.x - x) ** 2 + (o.z - z) ** 2; if (d < best) { best = d; bs = s; } } this.start(1, Math.max(0, bs - dist)); this.horn = 1; }
  quiet(secs) { this.active = false; this.near = Infinity; this.wait = secs; this.head.visible = this.body.visible = false; }
  // xe hay người ở (x, z) đi theo hướng (tx, tz) có sắp cắt ngang đoàn tàu không
  blocks(x, z, y, tx, tz) {
    if (!this.active || this.near > 400) return false;
    for (let i = -2; i < CARS; i++) { const c = this.cars[Math.max(0, i)], ox = i < 0 ? c.tx * -i * 13 * this.dir : 0, oz = i < 0 ? c.tz * -i * 13 * this.dir : 0, dx = x - c.x - ox, dz = z - c.z - oz; if (dx * dx + dz * dz > 160 || Math.abs(y - c.y) > 3) continue; const along = dx * c.tx + dz * c.tz, lat = -dx * c.tz + dz * c.tx; if (Math.abs(along) < 8.5 && Math.abs(lat) < 7.5 && Math.abs(lat) > 1.2 && Math.abs(-tx * c.tz + tz * c.tx) > 0.55 && (-tx * c.tz + tz * c.tx) * lat < 0) return true; }
    return false;
  }
  update(dt, player) {
    if (!this.P.length) return;
    if (!this.active) { this.near = Infinity; this.wait -= dt; if (this.wait <= 0) this.start(); else { this.head.visible = this.body.visible = false; return; } }
    this.s += V * this.dir * dt; const tail = this.s - this.dir * GAP * CARS;
    if (this.dir > 0 ? tail > this.len : tail < 0) { this.active = false; this.wait = 50 + Math.random() * 90; this.head.visible = this.body.visible = false; return; }
    const o = this._o, a = this._a || (this._a = {}), b = this._b || (this._b = {}); let near = Infinity, nb = 0, nh = 0; this.nx = 0; this.nz = 0;
    for (let i = 0; i < CARS; i++) {
      const c = this.cars[i], s = this.s - this.dir * (i * GAP + 7), inside = s > 5 && s < this.len - 5; this.at(s + 4.6, a); this.at(s - 4.6, b); const dx = a.x - b.x, dz = a.z - b.z, l = Math.hypot(dx, dz) || 1; c.x = (a.x + b.x) / 2; c.y = inside ? (a.y + b.y) / 2 : -99; c.z = (a.z + b.z) / 2; c.tx = dx / l; c.tz = dz / l;
      if (!inside) continue; const d = Math.hypot(c.x - player.pos.x, c.z - player.pos.z); if (d < near) { near = d; this.nx = c.x; this.nz = c.z; }
      o.position.set(c.x, c.y + 0.16, c.z); o.rotation.set(0, Math.atan2(-dz, dx) + (this.dir > 0 ? 0 : Math.PI), Math.atan2(a.y - b.y, l) * this.dir); o.updateMatrix(); if (i) this.body.setMatrixAt(nb++, o.matrix); else { this.head.setMatrixAt(0, o.matrix); nh = 1; }
      // người chơi đứng sát ray: nép hẳn sang bên, tàu lướt qua cách một cánh tay
      if (d < 12 && Math.abs(player.y - c.y) < 2.5) { const px = player.pos.x - c.x, pz = player.pos.z - c.z, along = px * c.tx + pz * c.tz, lat = -px * c.tz + pz * c.tx; if (Math.abs(along) < 8.4 && Math.abs(lat) < 2.15) { const k = (2.15 * (lat < 0 ? -1 : 1) - lat); player.pos.x += -c.tz * k; player.pos.z += c.tx * k; if (player.speed > 2) player.speed = 2; } }
    }
    this.near = near; this.body.count = nb; this.head.count = nh; this.head.visible = nh > 0 && near < 1100; this.body.visible = nb > 0 && near < 1100; this.head.instanceMatrix.needsUpdate = this.body.instanceMatrix.needsUpdate = true;
    this.horn -= dt; if (this.horn <= 0) { this.horn = near < 160 ? 11 + Math.random() * 8 : 26 + Math.random() * 20; if (this.onHorn && near < 420) this.onHorn(near); }
  }
}
