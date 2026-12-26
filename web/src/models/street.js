// Đồ vật đường phố Hà Nội dựng thủ tục bằng G (chạy trong worker): cây, cột đèn, cột điện, ghế nhựa...
import { hash } from '../core/util.js';
import { MAT } from '../core/geo.js';
import { SPECIES as SP } from './species.js';

// Tô tối phần dưới của một khối vừa dựng (giả bóng đổ trong tán cây): nhân màu theo pháp tuyến y.
export function shadeByNormal(g, from, lo = 0.55, hi = 1.05) {
  for (let i = from; i < g.count; i++) { const k = lo + (hi - lo) * (g.nrm[i * 3 + 1] * 0.5 + 0.5); g.col[i * 4] *= k; g.col[i * 4 + 1] *= k; g.col[i * 4 + 2] *= k; }
}

// Loài cây phố Hà Nội. Màu tuyến tính [r,g,b].
export const TREES = {
  xacu: { h: [7.5, 10.5], r: [3.6, 5.0], trunk: 0.34, col: [0.100, 0.172, 0.052], blobs: 6, squash: 0.72, bark: [0.17, 0.135, 0.1] },   // xà cừ: cao, tán rộng
  sau: { h: [6, 8.5], r: [2.8, 3.8], trunk: 0.26, col: [0.068, 0.132, 0.044], blobs: 5, squash: 0.85, bark: [0.14, 0.11, 0.08] },         // sấu: tán dày, xanh thẫm
  bang: { h: [4.5, 6.5], r: [2.6, 3.4], trunk: 0.2, col: [0.150, 0.232, 0.058], blobs: 4, squash: 0.45, bark: [0.18, 0.155, 0.125] },        // bàng: tán xoè tầng
  banglang: { h: [4.5, 6], r: [2.0, 2.8], trunk: 0.17, col: [0.142, 0.214, 0.074], blobs: 4, squash: 0.8, flower: [0.36, 0.18, 0.42], bark: [0.25, 0.2, 0.15] }, // bằng lăng tím
  phuong: { h: [6, 8], r: [3.2, 4.4], trunk: 0.26, col: [0.160, 0.246, 0.068], blobs: 5, squash: 0.5, flower: [0.5, 0.055, 0.022], bark: [0.2, 0.17, 0.135] },    // phượng đỏ
  xacucao: { mua: 'xacu', h: [11, 12.5], r: [3.2, 3.9], trunk: 0.27, col: [0.100, 0.172, 0.052], blobs: 6, squash: 0.62, bark: [0.17, 0.135, 0.1] }, // xà cừ già bờ đông Hồ Gươm: chẻ cành cao, tán ở trên đầu
  lieu: { h: [4.5, 6], r: [2.2, 2.8], trunk: 0.18, col: [0.215, 0.300, 0.084], blobs: 5, squash: 1.5, droop: true, bark: [0.11, 0.085, 0.06] }, // liễu rủ ven hồ
  hoasua: { h: [6.5, 9], r: [2.4, 3.2], trunk: 0.22, col: [0.104, 0.180, 0.066], blobs: 5, squash: 1.0, flower: [0.5, 0.54, 0.33], bark: [0.19, 0.17, 0.145] },         // hoa sữa: tán cao thành tầng
  sua: { h: [6.5, 9], r: [2.4, 3.2], trunk: 0.2, col: [0.150, 0.226, 0.075], blobs: 5, squash: 0.85, flower: [0.72, 0.72, 0.64], bark: [0.2, 0.18, 0.15] },      // sưa: hoa trắng tháng Ba
  ban: { h: [4.5, 6], r: [2.0, 2.7], trunk: 0.15, col: [0.140, 0.214, 0.080], blobs: 4, squash: 0.8, flower: [0.62, 0.36, 0.6], bark: [0.2, 0.17, 0.14] },         // ban: hoa phớt tím
  locvung: { h: [4.5, 6.5], r: [2.8, 3.8], trunk: 0.3, col: [0.130, 0.205, 0.060], blobs: 5, squash: 0.6, flower: [0.55, 0.05, 0.05], bark: [0.17, 0.14, 0.11] }, // lộc vừng ven Hồ Gươm
};
const KINDS = Object.keys(TREES);
export const treeKind = (i) => KINDS[i % KINDS.length];

// Thẻ lá quanh một khối tán tâm (cx,cy,cz), bán kính r. cell: ô trong texture lá (0 lá to, 1 lá nhỏ, 2 liễu, 3 hoa).
// Mỗi thẻ quay một hướng riêng (pháp tuyến = hướng ra ngoài tán trộn với một hướng ngẫu nhiên) nên không có hai thẻ song song,
// và được GẬP theo đường chéo thành hình mái (hai tam giác lệch nhau 40-60 độ): nhìn từ hướng nào cũng còn ít nhất nửa thẻ
// quay mặt về mắt, hết cảnh cả thẻ nằm nghiêng thành vệt sọc. Pháp tuyến chiếu sáng vẫn hướng ra ngoài tán cho bóng đổ mềm.
// hang: thẻ treo đứng (sợi liễu rủ), mép trên của ô texture luôn ở trên.
function leafCards(lf, cx, cy, cz, r, squash, n, seed, cell, col, swayBase, hang = false, sp = 0, bloom = false) {
  lf.f[3] = bloom ? 1 : 0; // thẻ hoa: chỉ hiện vào mùa (engine/season.js)
  const u0 = (cell % 2) * 0.5, v0 = cell < 2 ? 0.5 : 0, sy = hang ? Math.min(1.5, squash) : 1;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, ph = Math.acos(1 - 1.7 * t), th = i * 2.39996 + hash(seed, i) * 0.8;
    const dx = Math.sin(ph) * Math.cos(th), dy = Math.cos(ph), dz = Math.sin(ph) * Math.sin(th);
    const k = hang ? 0.62 + hash(seed, 40 + i) * 0.22 : 0.56 + hash(seed, 40 + i) * 0.44, px = cx + dx * r * k, py = cy + dy * r * k * squash, pz = cz + dz * r * k;
    const s = r * (hang ? 0.72 + hash(seed, 60 + i) * 0.3 : 0.5 + hash(seed, 60 + i) * 0.26), a = hash(seed, 80 + i) * 6.283;
    // m: pháp tuyến thẻ; u, v: hai trục trong mặt thẻ
    let mx, my, mz, ux, uy, uz;
    if (hang) {
      mx = dx * 0.5 + Math.cos(a); my = (hash(seed, 140 + i) - 0.5) * 0.5; mz = dz * 0.5 + Math.sin(a);
      const ml = Math.hypot(mx, my, mz) || 1; mx /= ml; my /= ml; mz /= ml;
      ux = mz; uy = 0; uz = -mx; // phương ngang: v = m × u hướng lên
    } else {
      const qy = hash(seed, 140 + i) * 2 - 1, qr = Math.sqrt(1 - qy * qy), b = hash(seed, 160 + i) * 6.283;
      mx = dx * 0.6 + qr * Math.cos(b); my = dy * 0.45 + qy * 0.6; mz = dz * 0.6 + qr * Math.sin(b); // hơi ngả về phương ngang: người đi đường nhìn tán từ bên cạnh
      const ml = Math.hypot(mx, my, mz); if (ml < 0.05) { mx = dx; my = dy; mz = dz; } else { mx /= ml; my /= ml; mz /= ml; }
      // một hướng bất kỳ trong mặt thẻ: chiếu (cos a, 0.3, sin a) xuống mặt phẳng vuông góc với m
      const ex = Math.cos(a), ey = 0.3, ez = Math.sin(a), em = ex * mx + ey * my + ez * mz;
      ux = ex - mx * em; uy = ey - my * em; uz = ez - mz * em;
    }
    const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
    const vx = my * uz - mz * uy, vy = mz * ux - mx * uz, vz = mx * uy - my * ux;
    // lá ngoài rìa đón nắng, lá trong lòng và dưới bụng tán tối; mỗi túm ngả vàng hay ngả xanh một chút. gloss = độ xuyên sáng
    const sh = (0.42 + 0.62 * (dy * 0.5 + 0.5)) * (0.5 + 0.62 * (k - 0.4) / 0.6) + 0.12 + (hash(seed, 100 + i) - 0.5) * 0.24, hu = (hash(seed, 200 + i) - 0.45) * 0.3;
    lf.rgb(col[0] * sh * (1 + hu), col[1] * sh, col[2] * sh * (1 - hu), sp / 31).glow(hash(seed, 220 + i)).sway(swayBase).gloss(0.35 + 0.65 * Math.max(0, (k - 0.56) / 0.44));
    let nx = dx, ny = dy * 0.6 + 0.4, nz = dz; const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
    const fu = hash(seed, 120 + i) < 0.5, ua = fu ? u0 + 0.5 : u0, ub = fu ? u0 : u0 + 0.5;
    // gập: hai góc B, D lùi vào trong theo −m; sống mái là đường chéo A–C
    const f = s * (hang ? 0.35 : 0.75 + hash(seed, 180 + i) * 0.3), fx = -mx * f, fy = -my * f * sy, fz = -mz * f;
    const A = lf.v(px - ux * s - vx * s, py + (-uy - vy) * s * sy, pz - uz * s - vz * s, nx, ny, nz, ua, v0);
    const B = lf.v(px + ux * s - vx * s + fx, py + (uy - vy) * s * sy + fy, pz + uz * s - vz * s + fz, nx, ny, nz, ub, v0);
    const C = lf.v(px + ux * s + vx * s, py + (uy + vy) * s * sy, pz + uz * s + vz * s, nx, ny, nz, ub, v0 + 0.5);
    const D = lf.v(px - ux * s + vx * s + fx, py + (-uy + vy) * s * sy + fy, pz - uz * s + vz * s + fz, nx, ny, nz, ua, v0 + 0.5);
    lf.tri(A, B, C); lf.tri(A, C, D);
  }
  lf.sway(0).gloss(0).glow(0); lf.f[3] = 0;
}

// Cây ở (x,z). lod 0: thân, cành, lõi tán tối và các thẻ lá (ghi vào lf); lod 1: một khối tán, thân bốn cạnh.
// Tỉa phần rủ thấp: lõi tán thì nâng đáy, thẻ lá thì cắt ngắn mép dưới và cắt luôn ô ảnh theo cùng tỉ lệ để sợi lá không bị bẹp.
function tiaCanh(g, g0, lf, l0, y0, tia, seed) {
  for (let i = g0; i < g.count; i++) { const h = tia(g.pos[i * 3], g.pos[i * 3 + 2]); if (h && g.pos[i * 3 + 1] < y0 + h + 0.25) g.pos[i * 3 + 1] = y0 + h + 0.25; }
  for (let i = l0; i < lf.count; i += 4) for (const [d, t] of [[i, i + 3], [i + 1, i + 2]]) { // mỗi thẻ bốn đỉnh A B C D: A dưới D, B dưới C
    const h = Math.max(tia(lf.pos[d * 3], lf.pos[d * 3 + 2]), tia(lf.pos[t * 3], lf.pos[t * 3 + 2])); if (!h) continue; const san = y0 + h + hash(seed, 300 + i) * 0.45, yd = lf.pos[d * 3 + 1], yt = lf.pos[t * 3 + 1]; if (yd >= san) continue;
    const k = Math.min(1, (san - yd) / Math.max(0.01, yt - yd)); for (let c = 0; c < 3; c++) lf.pos[d * 3 + c] += (lf.pos[t * 3 + c] - lf.pos[d * 3 + c]) * k; lf.uv[d * 2 + 1] += (lf.uv[t * 2 + 1] - lf.uv[d * 2 + 1]) * k; if (yt < san) lf.pos[d * 3 + 1] = lf.pos[t * 3 + 1] = san; }
}
// tia(x, z): chỗ ấy có người đi thì trả về độ cao phải chừa (m), mặt nước thì 0. Cành rủ thấp hơn thì tỉa lên, như người ta vẫn tỉa liễu trên lối dạo bờ hồ.
// bán kính thân cây sát mặt đất (m), đúng cái ống tree() dựng: chỗ dựng xe đọc số này để khỏi lọt vào gốc cây
export const gocCay = (seed, kind = 'sau') => (TREES[kind] || TREES.sau).trunk * (0.8 + hash(seed, 3) * 0.5) * 1.3;
export function tree(g, x, z, seed, kind = 'sau', lod = 0, y = 0, lf = null, tia = null) {
  const T = TREES[kind] || TREES.sau, r1 = hash(seed, 1), r2 = hash(seed, 2), r3 = hash(seed, 3);
  const H = T.h[0] + (T.h[1] - T.h[0]) * r1, R = T.r[0] + (T.r[1] - T.r[0]) * r2, tr = T.trunk * (0.8 + r3 * 0.5);
  const crownY = H * (T.droop ? 0.72 : 0.68), lean = (r3 - 0.5) * 0.5, lz = (r1 - 0.5) * 0.4;
  g.push().move(x, y, z).rotY(r2 * 6.283);
  if (lf) { lf.push(); lf.m = g.m.slice(); }
  const bk = T.bark || [0.11, 0.085, 0.06], bark = () => g.rgb(bk[0], bk[1], bk[2]).mat(MAT.wood); // vỏ cây: thớ dọc, khe nứt
  bark().sway(0).gloss(0).glow(0);
  const tint = 0.82 + hash(seed, 9) * 0.36, c = T.col, sp = SP[T.mua || kind] || 0;
  if (lod === 1) {
    g.tube([0, 0, 0], [lean, crownY, lz], tr, 4, tr * 0.6);
    g.mat().rgb(c[0] * tint * 0.8, c[1] * tint * 0.8, c[2] * tint * 0.8, sp / 31).sway(0.6);
    // hai khối tán lệch nhau: nhìn xa vẫn ra dáng cây chứ không phải quả bóng
    const from = g.count; g.ball(lean, crownY + R * T.squash * 0.45, lz, R * 0.8, 6, 3, T.squash, 0.34, seed);
    for (let i = 0; i < 1; i++) { const a = r2 * 6.283, q = R * (0.42 + hash(seed, 30 + i) * 0.16); g.ball(lean + Math.cos(a) * q, crownY + R * T.squash * (0.05 + hash(seed, 40 + i) * 0.3), lz + Math.sin(a) * q, R * (0.5 + hash(seed, 50 + i) * 0.14), 5, 3, T.squash, 0.34, seed + i + 1); }
    shadeByNormal(g, from, 0.38, 1.12);
    g.sway(0).pop(); return;
  }
  // gốc xoè, thân, vòng vôi trắng chống sâu (rất Hà Nội)
  // (vòng vôi là chính đoạn gốc đổi màu, không ốp chồng lên thân: hai mặt gần trùng nhau sẽ nhấp nháy)
  const lime = hash(seed, 12) < 0.45, yl = 1.05, kl = yl / 1.3, rl = tr * 1.04;
  if (lime) { g.rgb(0.62, 0.62, 0.58).mat(MAT.plaster).tube([0, 0, 0], [lean * 0.25 * kl, yl, lz * 0.25 * kl], tr * 1.3, 6, rl); bark().tube([lean * 0.25 * kl, yl, lz * 0.25 * kl], [lean * 0.25, 1.3, lz * 0.25], rl, 6, tr); }
  else g.tube([0, 0, 0], [lean * 0.25, 1.3, lz * 0.25], tr * 1.25, 6, tr);
  g.tube([lean * 0.25, 1.3, lz * 0.25], [lean, crownY, lz], tr, 6, tr * 0.62);
  const nb = lod ? Math.min(3, T.blobs) : T.blobs; // lod 0.5: tán lá thật nhưng thưa cụm, cho công viên và dải ven hồ đông cây
  for (let i = 0; i < nb; i++) {
    const a = (i / nb) * 6.283 + hash(seed, 20 + i) * 1.2, rr = i === 0 ? 0 : R * (0.45 + hash(seed, 30 + i) * 0.2);
    const bx = lean + Math.cos(a) * rr, bz = lz + Math.sin(a) * rr;
    const by = crownY + (i === 0 ? R * 0.55 : (hash(seed, 40 + i) - 0.3) * R * 0.45) * (T.droop ? 0.4 : 1);
    const br = R * (i === 0 ? 0.74 : 0.52 + hash(seed, 50 + i) * 0.16);
    if (i > 0) { bark().sway(0.15); g.tube([lean, crownY - 0.6, lz], [bx * 0.8 + lean * 0.2, by - br * 0.3, bz * 0.8 + lz * 0.2], tr * 0.42, 4, tr * 0.2); }
    const k = tint * (0.86 + hash(seed, 60 + i) * 0.3);
    const cr = c[0] * k, cg = c[1] * k, cb = c[2] * k, sq = T.squash * (0.9 + hash(seed, 90 + i) * 0.25), sw = T.droop ? 1 : 0.55 + (by / H) * 0.45;
    g.mat();
    if (lf) {
      // lõi tán tối để nhìn xuyên qua kẽ lá không thấy trời
      { const toi = lod ? 0.62 : 0.5; g.rgb(cr * toi, cg * toi, cb * toi, (sp + 16) / 31); } g.sway(sw);
      const g0 = g.count, l0 = lf.count; g.ball(bx, by - (T.droop ? br * 0.4 : 0), bz, br * 0.62, 6, 3, sq, 0.2, seed + i);
      for (let v = g0; v < g.count; v++) { const n = g.nrm, o = v * 3, ny = n[o + 1] * 0.5 + 0.6, l = Math.hypot(n[o], ny, n[o + 2]); n[o] /= l; n[o + 1] = ny / l; n[o + 2] /= l; } // ngả lên trời như thẻ lá: để nguyên thì bụng lõi quay xuống đất, không nhận sáng, lộ qua kẽ lá thành mảng đen kịt
      if (T.droop) { leafCards(lf, bx, by - br * 0.9, bz, br * 1.05, 1.5, 9, seed * 7 + i, 2, [cr, cg, cb], 1, true, sp); if (tia) tiaCanh(g, g0, lf, l0, y, tia, seed + i); }
      else {
        leafCards(lf, bx, by, bz, br * (lod ? 1.2 : 1.08), sq, lod ? 13 : 20, seed * 7 + i, kind === 'hoasua' || kind === 'banglang' || kind === 'sua' ? 1 : 0, [cr, cg, cb], sw, false, sp);
        if (T.flower && hash(seed, 70 + i) < 0.6) leafCards(lf, bx, by + br * 0.12, bz, br * 1.12, sq, 9, seed * 13 + i, 3, [T.flower[0] * 1.35, T.flower[1] * 1.35, T.flower[2] * 1.35], sw, false, sp, true);
      }
    } else {
      let fr = cr, fg = cg, fb = cb;
      if (T.flower && hash(seed, 70 + i) < 0.55) { const f = 0.35 + hash(seed, 80 + i) * 0.4; fr += (T.flower[0] - fr) * f; fg += (T.flower[1] - fg) * f; fb += (T.flower[2] - fb) * f; }
      g.rgb(fr, fg, fb).sway(sw);
      const from = g.count; g.ball(bx, by - (T.droop ? br * 0.5 : 0), bz, br, 7, 4, sq, 0.32, seed + i);
      shadeByNormal(g, from, 0.5, 1.12);
    }
  }
  g.mat().sway(0).pop(); if (lf) lf.pop();
}

// Đèn đường cao áp: đế bê tông, chân cột có cửa thăm, cột thép mạ kẽm côn, cần vươn cong, chóa đèn LED dẹt.
// Trả về vị trí bóng đèn so với gốc cột (để đặt vệt sáng trên mặt đường).
export function streetLamp(g, x, z, yaw, tall = true, y = 0) {
  g.push().move(x, y, z).rotY(yaw).glow(0);
  const H = tall ? 8.6 : 5.6, arm = tall ? 1.9 : 1.1;
  g.rgb(0.42, 0.42, 0.4).gloss(0).mat(MAT.concrete).cube(0, 0, 0, 0.4, 0.1, 0.4, 'xXYzZ');
  g.rgb(0.3, 0.32, 0.33).gloss(0.3).mat(MAT.rust).cyl(0, 0.1, 0, 0.125, 0.115, 0.95, 6, true); // chân cột hay hoen gỉ
  g.rgb(0.36, 0.38, 0.39).gloss(0.45).mat();
  g.cyl(0, 1.05, 0, 0.09, 0.05, H - 1.1, 6, false);
  // cần đèn uốn cong lên rồi vươn ngang
  const a0 = [0, H - 0.08, 0], a1 = [arm * 0.22, H + 0.2, 0], a2 = [arm * 0.62, H + 0.31, 0], a3 = [arm + 0.02, H + 0.29, 0];
  g.tube(a0, a1, 0.048, 5, 0.042).tube(a1, a2, 0.042, 5, 0.038).tube(a2, a3, 0.038, 5, 0.036);
  // chóa đèn: thân dẹt, dày ở cổ, mỏng dần ra đầu
  g.rgb(0.25, 0.27, 0.28).gloss(0.5).push().rotX(-Math.PI / 2);
  g.prism([[arm - 0.15, H + 0.22], [arm + 0.55, H + 0.2], [arm + 0.56, H + 0.25], [arm + 0.15, H + 0.34], [arm - 0.15, H + 0.33]], -0.14, 0.14, true, true).pop();
  g.rgb(1, 0.86, 0.6).glow(1).gloss(0.2).quad([arm - 0.08, H + 0.185, -0.11], [arm + 0.5, H + 0.185, -0.11], [arm + 0.5, H + 0.185, 0.11], [arm - 0.08, H + 0.185, 0.11]);
  g.glow(0).gloss(0).pop();
  return [arm * Math.cos(yaw), H, -arm * Math.sin(yaw)]; // vị trí bóng đèn so với gốc cột
}

// Đèn vườn kiểu cổ quanh Hồ Gươm: cột gang đúc sơn đen (đế loe nhiều gờ, thân thon, đài đỡ), chụp cầu thuỷ tinh mờ.
export function parkLamp(g, x, z, y = 0) {
  g.push().move(x, y, z).glow(0).gloss(0.35).rgb(0.045, 0.06, 0.055).mat(MAT.lacquer);
  g.lathe(0, 0, 0, [[0.17, 0], [0.17, 0.07], [0.12, 0.13], [0.11, 0.42], [0.065, 0.55], [0.05, 0.62], [0.036, 2.96], [0.07, 3.02], [0.036, 3.1], [0.036, 3.2], [0.1, 3.29], [0.12, 3.3]], 6);
  g.cyl(0, 3.71, 0, 0.06, 0, 0.1, 6, false); // chóp trên chụp đèn
  g.mat().rgb(1, 0.93, 0.78).glow(1).gloss(0.3).ball(0, 3.52, 0, 0.23, 8, 5);
  g.glow(0).gloss(0).pop();
}
