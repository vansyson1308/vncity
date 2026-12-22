// Cột đèn giao thông: hai lệnh vẽ. Một InstancedMesh cho cột (trụ, cần vươn ra lòng đường, hai hộp đèn), một cho những bóng đang sáng.
// Pha đèn là hàm của thời gian (sim/mang.js light), xe và bóng cùng đọc một chỗ nên không bao giờ lệch nhau. Nút nào có đèn là SUY ĐOÁN từ cấp đường: docs/living-world/DONG-XE.md.
import * as THREE from 'three';
import { G } from '../core/geo.js';
import { propGeometry } from '../world/materials.js';

const COL = [[0.05, 1, 0.42], [1, 0.62, 0.04], [1, 0.05, 0.03]], R = 260, CAP = 72; // xanh, vàng, đỏ
const Y = [-0.3, 0, 0.3]; // xanh dưới, vàng giữa, đỏ trên
export class Lights {
  constructor(scene, mats, net, quality) {
    this.net = net; this.P = net.poles || []; this.near = []; this.last = 1e9; this.key = ''; const g = new G();
    // trục cột: x hướng ngược chiều xe tới (mặt đèn nhìn về phía người lái), z sang trái người lái, tức ra lòng đường
    const head = (x, y, z) => { g.rgb(0.035, 0.04, 0.04).box(x - 0.09, y - 0.5, z - 0.17, x + 0.09, y + 0.5, z + 0.17); for (const q of Y) { g.rgb(0.012, 0.012, 0.012).box(x + 0.09, y + q + 0.1, z - 0.13, x + 0.24, y + q + 0.125, z + 0.13); g.rgb(0.05, 0.045, 0.045).quad([x + 0.095, y + q - 0.105, z + 0.105], [x + 0.095, y + q - 0.105, z - 0.105], [x + 0.095, y + q + 0.105, z - 0.105], [x + 0.095, y + q + 0.105, z + 0.105]); } };
    g.rgb(0.3, 0.33, 0.34).gloss(0.25).cyl(0, 0, 0, 0.16, 0.14, 0.35, 8).cyl(0, 0.35, 0, 0.075, 0.06, 5.3, 8); g.push().move(0, 5.35, 0).rotX(Math.PI / 2 - 0.05).cyl(0, 0, 0, 0.05, 0.035, 3.5, 6).pop().gloss(0); head(0.14, 2.75, 0); head(0.1, 5.3, 3.3);
    const make = (geo, mat, cap) => { for (const n of ['aTint', 'aTint2']) geo.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3)); const m = new THREE.InstancedMesh(geo, mat, cap); m.count = 0; m.frustumCulled = false; scene.add(m); return m; };
    this.pole = make(propGeometry(g.pack()), mats.makeProp({ instanced: true }), CAP); this.pole.castShadow = quality.shadow > 0; const b = new G(); b.color(0xffffff, 1).glow(1); const a0 = b.v(0, 0, 0, 1, 0, 0); let p = 0; for (let i = 0; i <= 14; i++) { const t = (i / 14) * 6.28319, v = b.v(0, Math.sin(t) * 0.1, Math.cos(t) * 0.1, 1, 0, 0); if (i) b.tri(a0, v, p); p = v; } b.glow(0);
    this.bulb = make(propGeometry(b.pack()), mats.makeProp({ instanced: true, alwaysGlow: true, side: THREE.DoubleSide }), CAP * 2); this.bulb.renderOrder = 1; this._s = new Int8Array(CAP).fill(-9);
  }
  // sig: đèn chạy đủ ba màu; không thì nháy vàng
  update(t, x, z, sig) {
    const dx = x - (this.px ?? 1e9), dz = z - (this.pz ?? 1e9); let dirty = false;
    if (dx * dx + dz * dz > 900) { this.px = x; this.pz = z; this.near = this.P.filter((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < R * R).slice(0, CAP); const A = this.pole.instanceMatrix.array; this.near.forEach((p, i) => { const o = i * 16, fx = -p.tx, fz = -p.tz; A.set([fx, 0, fz, 0, 0, 1, 0, 0, -fz, 0, fx, 0, p.x, 0.12, p.z, 1], o); }); this.pole.count = this.near.length; this.pole.instanceMatrix.needsUpdate = true; dirty = true; }
    const S = this._s, N = this.net, blink = Math.floor(t * 1.1) & 1; for (let i = 0; i < this.near.length; i++) { const s = sig ? N.light(this.near[i].k, t) : blink ? 1 : -1; if (s !== S[i]) { S[i] = s; dirty = true; } } if (!dirty) return;
    const A = this.bulb.instanceMatrix.array, C = this.bulb.geometry.attributes.aTint.array; let n = 0; this.near.forEach((p, i) => { const s = S[i]; if (s < 0) return; const fx = -p.tx, fz = -p.tz; for (const [ox, oy, oz] of [[0.24, 2.75, 0], [0.2, 5.3, 3.3]]) { A.set([fx, 0, fz, 0, 0, 1, 0, 0, -fz, 0, fx, 0, p.x + fx * ox - fz * oz, 0.12 + oy + Y[s], p.z + fz * ox + fx * oz, 1], n * 16); C.set(COL[s], n * 3); n++; } });
    this.bulb.count = n; this.bulb.instanceMatrix.needsUpdate = true; this.bulb.geometry.attributes.aTint.needsUpdate = true;
  }
}
