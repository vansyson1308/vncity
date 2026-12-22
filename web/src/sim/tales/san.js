// Tìm một khoảng vỉa hè để dàn cảnh: từ một điểm trên tim đường, dò hai bên vài chục mét, chọn đoạn hè rộng, thoáng, sát tường, không vướng ghế quán.
// Trả về { x, z, yaw } với gốc ở chân tường, trục z của khung hướng ra đường, trục x dọc mặt nhà. Thuần tính toán trên nav.
export const raNgoai = (F, x, z) => { const c = Math.cos(F.yaw), s = Math.sin(F.yaw); return [F.x + x * c + z * s, F.z - x * s + z * c]; };
// dò từng chỗ một: mỗi lần next() xét một điểm, để trải việc ra nhiều khung (tales.js); timSan bên dưới thì dò một mạch
export function* doSan(nav, x, z, { ghe = [], tranh = [], rong = 2.6 } = {}) {
  const h = nav.nearestRoad(x, z, 25, (r) => !r.bridge && !r.elev); if (!h) return null; const r = h.r, p = r.p, n = p.length / 2 - 1, seg = h.seg / 2, q = { x: 0, z: 0 }; let best = null, bs = -1e9;
  const s0 = h.t * Math.hypot(p[seg * 2 + 2] - p[seg * 2], p[seg * 2 + 3] - p[seg * 2 + 1]);
  // điểm trên tim đường cách chỗ gốc u mét, đi men theo các khúc (phố cong thì khúc rất ngắn); hết đường thì null
  const tim = (u) => { let k = seg, s = s0 + u; for (;;) { const a = k * 2, dx = p[a + 2] - p[a], dz = p[a + 3] - p[a + 1], L = Math.hypot(dx, dz) || 1e-6; if (s < 0) { if (--k < 0) return null; s += Math.hypot(p[k * 2 + 2] - p[k * 2], p[k * 2 + 3] - p[k * 2 + 1]); continue; } if (s > L) { if (++k >= n) return null; s -= L; continue; } return [p[a] + (dx * s) / L, p[a + 1] + (dz * s) / L, dx / L, dz / L]; } };
  // khoảng cách từ mép đường vào tới tường; -1 nếu là mặt nước. Một tia thay cho hai chục lần thử va
  const tuong = (px, pz, nx, nz) => { for (const d of [0.8, 2, 3.5]) if (nav.isWater(px + nx * d, pz + nz * d)) return -1; return Math.max(0.3, nav.raycast(px + nx * 0.25, pz + nz * 0.25, nx, nz, 6.75, 0.6) + 0.09); };
  for (const ben of [1, -1]) {
    for (let u = -12; u <= 12; u += 1.5) { const t = tim(u); if (!t) continue; yield; const [cx, cz, tx, tz] = t, nx = -tz * ben, nz = tx * ben, w = r.w / 2, mx = cx + nx * w, mz = cz + nz * w, d = tuong(mx, mz, nx, nz); if (d < 0) continue;
      const sau = d < 6.8 ? d : 4.5, bx = mx + nx * sau, bz = mz + nz * sau; let diem = -Math.abs(u) * 0.09 + Math.min(sau, 3) * 1.1 - (sau < 1.1 ? 3 : 0) - (d >= 6.8 ? 2.6 : 0) - Math.max(0, d - 4.5) * 0.25, can = 0; if (nav.onRoad(bx - nx * 0.8, bz - nz * 0.8)) diem -= 2.5; // góc phố: đừng bày giữa lòng đường cắt ngang
      for (const a of [-1.8, -0.9, 0.9, 1.8]) { const e = tuong(mx + tx * a, mz + tz * a, nx, nz); if (e < sau - 0.9) can++; if (e > sau + 1.2) can += 0.4; } diem -= can * 0.7; // hai bên phải phẳng như chỗ giữa
      for (let a = -1.6; a <= 1.61; a += 0.4) for (const o of [0.3, 0.9]) { q.x = mx + tx * a + nx * o; q.z = mz + tz * a + nz * o; if (nav.collide(q, 0.2, true) > 0 && o < sau - 0.8) diem -= 0.45; } // cột điện, gốc cây chắn trước mặt
      for (const g of ghe) { const e = Math.hypot(g.x - (bx - nx * 0.9), g.z - (bz - nz * 0.9)); if (e < rong) diem -= (rong - e) * 1.1; } for (const g of tranh) { const e = Math.hypot(g.x - bx, g.z - bz); if (e < 5) diem -= (5 - e) * 1.5; }
      if (diem > bs) { bs = diem; best = { x: bx, z: bz, yaw: Math.atan2(-nx, -nz), sau, diem }; } } }
  if (best && best.sau < 1.4) { /* ngõ hẹp: lùi sát tường, đứng hẳn ra mép đường */ best.hep = true; } return best;
}
export function timSan(...a) { const it = doSan(...a); let r = it.next(); while (!r.done) r = it.next(); return r.value; }
