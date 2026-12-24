// Bộ phận kiến trúc dùng chung cho các công trình cổ quanh Hồ Gươm: phong hoá, tường vôi, mái ngói cong, bờ nóc, trụ biểu,
// cột, xà, cửa bức bàn, nền gạch có bậc. Mỗi công trình (ngoc_son_gate, dinh_tran_ba, den_ngoc_son_dien) chỉ còn lo mặt bằng và tỉ lệ.
// Tệp này nằm cùng thư mục với các mô hình nhưng không có build() và không có mục trong sites.js nên không tự dựng thành công trình.
import { hash, lerp } from '../../core/util.js';
import { MAT } from '../../core/geo.js';

const s2l = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
export const lin = (h) => [s2l(((h >> 16) & 255) / 255), s2l(((h >> 8) & 255) / 255), s2l((h & 255) / 255)];

export const LIME = 0xe3dbc7;     // tường vôi trắng ngà
export const LIME_D = 0xcdc4ae;   // vôi cũ
export const STONE = 0x8c887e, STONE_D = 0x6e6b63, STONE_L = 0xa29d91;
export const RED = 0xb3241b;      // son chữ đại tự và câu đối
export const TILE = 0x5e3b2c;     // ngói mũi hài cũ
export const UNDER = 0x33221a;    // dạ mái
export const INK = 0x39423f;      // đá nghiên
export const GOLD = 0xb89848;
export const MOSS = lin(0x55602f), SOOT = lin(0x35322c);

// Chất liệu chi tiết (vữa, đá, ngói) đã tự vẽ loang màu, vệt nước và chân tường ẩm; lớp phong hoá nướng vào màu đỉnh chỉ còn
// giữ phần chuyển sắc theo từng khối (chân mỗi khối rêu hơn, dưới mỗi gờ có vệt đen), giảm cường độ bằng WK để không tối hai lần.
const WK = 0.5;
// Phong hoá theo chiều cao: chân tường rêu ẩm, dưới gờ mái có vệt nước đen, loang lổ theo băm vị trí.
export function weather(g, from, y0, y1, seed = 0, moss = 0.5, soot = 0.5) {
  for (let i = from; i < g.count; i++) {
    const x = g.pos[i * 3], y = g.pos[i * 3 + 1], z = g.pos[i * 3 + 2];
    const t = Math.min(1, Math.max(0, (y - y0) / Math.max(0.01, y1 - y0)));
    const n = hash(Math.round(x * 3.1) * 131 + Math.round(z * 3.1) * 17 + Math.round(y * 2.3) * 7, seed);
    const n2 = hash(Math.round(x * 1.3) * 57 + Math.round(z * 1.3) * 29, seed + 5);
    const low = (1 - t) * (1 - t), high = t > 0.8 ? (t - 0.8) / 0.2 : 0;
    const km = Math.min(0.5, WK * moss * (low * 1.0 + n2 * 0.22) * (0.4 + n));
    const ks = Math.min(0.5, WK * soot * (high * 0.7 + low * 0.25 + (n > 0.7 ? 0.25 : 0) + n2 * 0.1));
    const k = 0.93 + n * 0.12;
    for (let c = 0; c < 3; c++) {
      let v = g.col[i * 4 + c] * k;
      v = v * (1 - km) + MOSS[c] * km;
      g.col[i * 4 + c] = v * (1 - ks) + SOOT[c] * ks;
    }
  }
}

// Điểm của vòm (tính từ tâm chân vòm): từ chân trái qua đỉnh sang chân phải.
export function archPts(a, pointed = false, K = 6) {
  const c = pointed ? a * 0.5 : 0, R = a + c, th1 = Math.acos(c / R), L = [];
  for (let k = 0; k <= K; k++) { const th = (th1 * k) / K; L.push([c - R * Math.cos(th), R * Math.sin(th)]); }
  const pts = L.slice();
  for (let k = K - 1; k >= 0; k--) pts.push([-L[k][0], L[k][1]]);
  return pts;
}

// Hộp tường chia dải theo chiều cao để phong hoá có chuyển sắc.
export function wallBox(g, x0, y0, z0, x1, y1, z1, faces = 'xXzZ', bands = [0, 0.16, 0.8, 1]) {
  for (let b = 0; b < bands.length - 1; b++) g.box(x0, lerp(y0, y1, bands[b]), z0, x1, lerp(y0, y1, bands[b + 1]), z1, faces);
  if (faces.includes('Y')) g.box(x0, y1 - 0.01, z0, x1, y1, z1, 'Y');
}

// Tấm đắp nổi trên mặt tường z (nhìn về +z): dày t, có đủ mặt bên nên không lơ lửng và không trùng mặt với tường.
export function slab(g, x0, y0, x1, y1, z, t = 0.03) { g.box(x0, y0, z, x1, y1, z + t, 'xXyYZ'); }
// Ô câu đối để trơn: tấm vôi sáng đắp nổi 3 cm, viền son nổi thêm 3 cm. Không có chữ.
export function coupletPanel(g, cx, y0, y1, hw, z) {
  g.mat(MAT.plaster).color(0xefe9da); slab(g, cx - hw, y0, cx + hw, y1, z);
  g.mat(MAT.lacquer).color(RED).shade(0.9);
  const zf = z + 0.06, t = Math.min(0.035, hw * 0.16), m = t * 1.4;
  g.box(cx - hw + m, y0 + m, zf - 0.03, cx - hw + m + t, y1 - m, zf, 'xXZ'); g.box(cx + hw - m - t, y0 + m, zf - 0.03, cx + hw - m, y1 - m, zf, 'xXZ');
  g.box(cx - hw + m + t, y0 + m, zf - 0.03, cx + hw - m - t, y0 + m + t, zf, 'yYZ'); g.box(cx - hw + m + t, y1 - m - t, zf - 0.03, cx + hw - m - t, y1 - m, zf, 'yYZ');
  g.mat();
}
// Như G.ribbon nhưng khi hàng b chụm về một điểm (đỉnh mái chóp, mái hồi) thì dựng quạt tam giác, không sinh tam giác suy biến.
export function ribbonTo(g, a, b, flip) {
  const n = a.length, apex = b[0];
  if (!b.every((q) => Math.hypot(q[0] - apex[0], q[1] - apex[1], q[2] - apex[2]) < 1e-6)) { g.ribbon(a, b, flip); return; }
  const N = [];
  for (let i = 0; i < n; i++) {
    const i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1), tx = a[i1][0] - a[i0][0], ty = a[i1][1] - a[i0][1], tz = a[i1][2] - a[i0][2];
    const sx = apex[0] - a[i][0], sy = apex[1] - a[i][1], sz = apex[2] - a[i][2], k = flip ? -1 : 1;
    N.push([(sy * tz - sz * ty) * k, (sz * tx - sx * tz) * k, (sx * ty - sy * tx) * k]);
  }
  for (let i = 0; i < n - 1; i++) {
    const p = g.v(a[i][0], a[i][1], a[i][2], N[i][0], N[i][1], N[i][2]), q = g.v(a[i + 1][0], a[i + 1][1], a[i + 1][2], N[i + 1][0], N[i + 1][1], N[i + 1][2]);
    const t = g.v(apex[0], apex[1], apex[2], N[i][0] + N[i + 1][0], N[i][1] + N[i + 1][1], N[i][2] + N[i + 1][2]);
    if (flip) g.tri(p, q, t); else g.tri(p, t, q);
  }
}
// Như G.lathe nhưng điểm cuối của profile là chóp nhọn (bán kính 0): phần chóp dựng bằng quạt tam giác.
export function spire(g, y, profile, seg) {
  const n = profile.length - 1, p = profile[n - 1], q = profile[n];
  g.lathe(0, y, 0, profile.slice(0, n), seg);
  let dr = q[0] - p[0], dy = q[1] - p[1]; const l = Math.hypot(dr, dy) || 1; dr /= l; dy /= l;
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2, am = (a0 + a1) / 2;
    const v0 = g.v(Math.cos(a0) * p[0], y + p[1], Math.sin(a0) * p[0], Math.cos(a0) * dy, -dr, Math.sin(a0) * dy);
    const v1 = g.v(Math.cos(a1) * p[0], y + p[1], Math.sin(a1) * p[0], Math.cos(a1) * dy, -dr, Math.sin(a1) * dy);
    const vt = g.v(0, y + q[1], 0, Math.cos(am) * dy, -dr, Math.sin(am) * dy);
    g.tri(v0, vt, v1);
  }
}

// Mái ngói cong bốn mái: hiên là chữ nhật nửa cạnh (a,b) ở cao độ y0, đỉnh là chữ nhật (ta,tb) cao hơn `rise`
// (tb = 0: bờ nóc dài 2·ta; ta = tb = 0: mái chóp). lift: độ vểnh của góc đao.
export function roof(g, a, b, ta, tb, y0, rise, lift, o = {}) {
  const N = o.n || 6, M = o.m || 3, UR = o.under || 1, p = o.p || 1.3, seed = o.seed || 0, tile = o.tile || TILE;
  for (let f = 0; f < 4; f++) {
    const eh = f % 2 ? b : a, ez = f % 2 ? a : b, th = f % 2 ? tb : ta, tz = f % 2 ? ta : tb;
    const row = (j, dy) => {
      const u = j / M, r = [];
      for (let i = 0; i <= N; i++) { const s = -1 + (2 * i) / N; r.push([lerp(s * eh, s * th, u), y0 + rise * Math.pow(u, p) + lift * Math.pow(Math.abs(s), 3) * (1 - u) * (1 - u) + dy, lerp(ez, tz, u)]); }
      return r;
    };
    g.push().rotY((f * Math.PI) / 2);
    for (let j = 0; j < M; j++) {
      const from = g.count;
      g.mat(MAT.tile).color(tile).shade(0.95 + hash(seed + f, j) * 0.12);
      ribbonTo(g, row(j, 0), row(j + 1, 0), true);
      // từng viên ngói, hàng ngói và rêu do chất liệu vẽ; ở đây chỉ còn loang sắc độ rất nhẹ theo mảng
      for (let i = from; i < g.count; i++) { const k = 0.92 + hash(i, seed + 3) * 0.16; for (let c = 0; c < 3; c++) g.col[i * 4 + c] *= k; }
    }
    g.mat(MAT.wood).color(UNDER);
    for (let j = 0; j < UR; j++) ribbonTo(g, row(j, -0.08), row(j + 1, -0.08), false);
    g.mat(MAT.tile).color(tile).shade(0.6);
    g.ribbon(row(0, 0), row(0, -0.08));
    g.mat().pop();
  }
  // bờ dải theo bốn góc và đầu đao vểnh
  const hr = o.hip === undefined ? 0.075 : o.hip;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const P = (u) => [sx * lerp(a, ta, u), y0 + rise * Math.pow(u, p) + lift * (1 - u) * (1 - u) + 0.03, sz * lerp(b, tb, u)];
    g.mat(MAT.plaster).color(STONE_D).shade(0.95);
    if (hr > 0) for (let j = 0; j < M; j++) g.tube(P(j / M), P((j + 1) / M), hr, 4);
    const c = P(0), k = o.tip === undefined ? 1 : o.tip, d = 0.7071;
    const c1 = [c[0] + sx * 0.26 * k * d, c[1] + 0.13 * k, c[2] + sz * 0.26 * k * d], c2 = [c[0] + sx * 0.5 * k * d, c[1] + 0.48 * k, c[2] + sz * 0.5 * k * d];
    g.tube(c, c1, Math.max(hr, 0.05), 4, 0.055 * Math.max(0.7, k)); g.tube(c1, c2, 0.055 * Math.max(0.7, k), 4, 0.012);
  }
  g.mat();
}

// Tường lửng có đế đá và mái tường (bờ ngói nhỏ), chạy dọc x từ x0 tới x1 tại z = 0.
export function sideWall(g, x0, x1, H, th, seed) {
  let from = g.count;
  g.mat(MAT.stone).color(STONE).shade(0.95); g.box(x0, 0, -th / 2 - 0.06, x1, 0.45, th / 2 + 0.06, 'xXYzZ');
  g.mat(MAT.plaster).color(LIME).shade(0.94 + hash(seed, 1) * 0.08);
  const n = Math.max(1, Math.round((x1 - x0) / 1.9));
  for (let i = 0; i < n; i++) wallBox(g, lerp(x0, x1, i / n), 0.45, -th / 2, lerp(x0, x1, (i + 1) / n), H, th / 2, i === 0 ? 'xzZ' : i === n - 1 ? 'XzZ' : 'zZ');
  weather(g, from, 0, H, seed, 0.6, 0.55);
  from = g.count;
  g.color(LIME_D); g.box(x0 - 0.04, H, -th / 2 - 0.08, x1 + 0.04, H + 0.1, th / 2 + 0.08);
  g.mat(MAT.tile).color(TILE).shade(0.95);
  const yb = H + 0.1, yt = H + 0.36, e = th / 2 + 0.16;
  g.quad([x0 - 0.06, yb, e], [x1 + 0.06, yb, e], [x1 + 0.06, yt, 0], [x0 - 0.06, yt, 0]);
  g.quad([x1 + 0.06, yb, -e], [x0 - 0.06, yb, -e], [x0 - 0.06, yt, 0], [x1 + 0.06, yt, 0]);
  g.mat(MAT.plaster).color(LIME_D).shade(0.9);
  g.tri3([x1 + 0.06, yb, e], [x1 + 0.06, yb, -e], [x1 + 0.06, yt, 0]); g.tri3([x0 - 0.06, yb, -e], [x0 - 0.06, yb, e], [x0 - 0.06, yt, 0]);
  g.color(STONE_D); g.box(x0 - 0.08, yt - 0.04, -0.06, x1 + 0.08, yt + 0.06, 0.06);
  weather(g, from, H - 0.6, H + 0.4, seed + 1, 0.3, 0.5);
  g.mat();
}

// Trụ vuông có đế, thân quét vôi, mũ trụ; trả về cao độ đỉnh mũ để đặt lồng đèn hay nụ sen.
// panel: có ô câu đối đắp nổi ở mặt trước và mặt sau.
export function post(g, w, H, seed, panel = false) {
  let from = g.count;
  g.mat(MAT.stone).color(STONE); g.cube(0, 0, 0, w + 0.34, 0.3, w + 0.34, 'xXYzZ');
  g.color(STONE_L); g.cube(0, 0.3, 0, w + 0.18, 0.28, w + 0.18, 'xXYzZ');
  g.mat(MAT.plaster).color(LIME);
  wallBox(g, -w / 2, 0.58, -w / 2, w / 2, H, w / 2, 'xXzZ');
  weather(g, from, 0, H, seed, 0.55, 0.5);
  if (panel) for (const s of [1, -1]) { g.push(); if (s < 0) g.rotY(Math.PI); coupletPanel(g, 0, 1.0, H - 0.25, w * 0.34, w / 2); g.pop(); }
  from = g.count;
  g.mat(MAT.stone).color(STONE_L); g.cube(0, H, 0, w + 0.16, 0.12, w + 0.16);
  g.mat(MAT.plaster).color(LIME_D); g.cube(0, H + 0.12, 0, w + 0.34, 0.14, w + 0.34);
  weather(g, from, H - 0.4, H + 0.3, seed + 2, 0.2, 0.6);
  g.mat();
  return H + 0.26;
}
// Nụ sen trên đỉnh trụ.
export function bud(g, y, r) {
  g.mat(MAT.plaster).color(STONE_L).shade(0.92);
  spire(g, y, [[r * 0.5, 0], [r, r * 0.8], [r * 0.9, r * 1.35], [r * 0.4, r * 2.05], [0, r * 2.5]], 6);
  g.mat();
}


// ----- phần gỗ và nền -----
export const WOOD = 0x5b3625, WOOD_D = 0x3f2519, DOOR = 0x6d2f20, BRICK = 0x9a5540;

// Cột tròn trên chân tảng đá: tâm đáy (x, y, z), cao h. Vân gỗ chạy dọc thân.
export function cot(g, x, y, z, r, h, seg = 8) {
  g.mat(MAT.stone).color(STONE_L).shade(0.9).cyl(x, y, z, r * 1.75, r * 1.5, 0.14, seg);
  g.mat(MAT.wood).gloss(0.14).color(WOOD).cyl(x, y + 0.14, z, r * 1.04, r * 0.92, h - 0.14, seg, false).gloss(0).mat();
}
// Xà gỗ nối a→b [x, z], mặt dưới ở cao độ y, tiết diện w × h.
export function xa(g, a, b, y, w = 0.12, h = 0.2, tint = WOOD_D) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
  g.push().move((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2).rotY(Math.atan2(-dz, dx)).mat(MAT.wood).color(tint).box(-L / 2, 0, -w / 2, L / 2, h, w / 2).mat().pop();
}
// Nền lát gạch, bó mép: chữ nhật [x0, z0, x1, z1] cao y. steps: các bậc cấp { side: 'z' | 'Z', x, w, n } dẫn lên giữa cạnh.
export function nen(g, [x0, z0, x1, z1], y, steps = [], seed = 0) {
  const from = g.count;
  g.mat(MAT.brick).color(BRICK).box(x0 + 0.05, 0, z0 + 0.05, x1 - 0.05, y - 0.08, z1 - 0.05, 'xXzZ');
  g.mat(MAT.stone).color(STONE_L).shade(0.92).box(x0, y - 0.08, z0, x1, y, z1, 'xXyzZ');
  weather(g, from, -0.1, y + 0.25, seed, 0.6, 0.35);
  g.mat(MAT.pave).color(0x9c6a52).quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]);
  for (const s of steps) {
    const d = s.side === 'z' ? -1 : 1, e = s.side === 'z' ? z0 : z1, n = s.n || 2;
    for (let k = 1; k <= n; k++) { const za = e + d * 0.3 * (n - k), zb = e + d * 0.3 * (n - k + 1), h = (y * k) / (n + 1); g.mat(MAT.stone).color(STONE_L).shade(0.86 + 0.05 * k).box(s.x - s.w / 2, 0, Math.min(za, zb), s.x + s.w / 2, h, Math.max(za, zb), d > 0 ? 'xXYZ' : 'xXYz'); }
  }
  g.mat();
}
// Bờ nóc chạy dọc x từ -L/2 tới L/2 ở cao độ y, hai đầu cong vút.
export function boNoc(g, L, y, h = 0.26, w = 0.2) {
  const from = g.count;
  g.mat(MAT.plaster).color(LIME_D).shade(0.86).box(-L / 2, y - 0.1, -w / 2, L / 2, y + h - 0.07, w / 2, 'xXzZ');
  g.color(STONE_L).box(-L / 2 - 0.03, y + h - 0.07, -w / 2 - 0.04, L / 2 + 0.03, y + h, w / 2 + 0.04);
  for (const s of [-1, 1]) { g.color(STONE_L).shade(0.95); const x = (s * L) / 2; g.tube([x - s * 0.1, y + h * 0.4, 0], [x + s * 0.2, y + h + 0.1, 0], w * 0.55, 5, w * 0.42); g.tube([x + s * 0.2, y + h + 0.1, 0], [x + s * 0.12, y + h + 0.46, 0], w * 0.42, 5, 0.03); }
  weather(g, from, y - 0.3, y + h + 0.3, 7, 0.25, 0.6); g.mat();
}
// Mái một dốc: chạy dọc x từ x0 tới x1, P: các điểm [z, y] từ mép hiên lên tới nóc. Có mặt dưới bằng gỗ, mép ngói, đầu rui.
export function maiDoc(g, x0, x1, P, seed = 0, rui = true) {
  const flip = P[0][0] < P[P.length - 1][0], nx = Math.max(1, Math.round((x1 - x0) / 3)), row = ([z, y], dy) => Array.from({ length: nx + 1 }, (_, i) => [lerp(x0, x1, i / nx), y + dy, z]);
  for (let j = 0; j < P.length - 1; j++) {
    const from = g.count; g.mat(MAT.tile).color(TILE).shade(0.95 + hash(seed, j) * 0.1);
    g.ribbon(row(P[j], 0), row(P[j + 1], 0), !flip);
    for (let i = from; i < g.count; i++) { const k = 0.92 + hash(i, seed + 3) * 0.16; for (let c = 0; c < 3; c++) g.col[i * 4 + c] *= k; }
    if (j === 0 || rui === 'full') g.mat(MAT.wood).color(UNDER).ribbon(row(P[j], -0.09), row(P[j + 1], -0.09), flip);
  }
  g.mat(MAT.tile).color(TILE).shade(0.55); const [z, y] = P[0];
  if (flip) g.quad([x1, y - 0.09, z], [x0, y - 0.09, z], [x0, y, z], [x1, y, z]); else g.quad([x0, y - 0.09, z], [x1, y - 0.09, z], [x1, y, z], [x0, y, z]);
  if (rui) { // đầu rui thò dưới hiên: nhịp gỗ đều nhìn thấy từ sân
    const [z2, y2] = P[1], t = 0.55, n = Math.round((x1 - x0) / 0.62); g.mat(MAT.wood).color(WOOD_D).shade(1.15);
    for (let i = 0; i < n; i++) { const x = lerp(x0, x1, (i + 0.5) / n), a = [z + (z2 - z) * 0.03, y - 0.1], b = [lerp(z, z2, t), lerp(y, y2, t) - 0.1]; const q = [[x - 0.035, a[1] - 0.07, a[0]], [x + 0.035, a[1] - 0.07, a[0]], [x + 0.035, b[1] - 0.07, b[0]], [x - 0.035, b[1] - 0.07, b[0]]];
      if (flip) g.quad(...q); else g.quad(q[1], q[0], q[3], q[2]);
      g.quad(...(flip ? [q[1], [q[1][0], a[1], a[0]], [q[2][0], b[1], b[0]], q[2]] : [[q[1][0], a[1], a[0]], q[1], q[2], [q[2][0], b[1], b[0]]])); }
  }
  g.mat();
}
// Tường hồi (bít đốc) trên mặt phẳng x = const, dày th về hai phía. P: đường viền [z, y] theo vòng, đi hết một lượt; cap: từ điểm nào tới
// điểm nào của viền có bờ xây phủ lên (sống tường nhô khỏi mái).
export function tuongHoi(g, x, th, P, seed = 0, cap = [1, P.length - 1]) {
  const from = g.count, n = P.length; g.mat(MAT.plaster).color(LIME).shade(0.97);
  let area = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  // cắt mặt tường thành các dải ngang: vệt ẩm và vệt nước chuyển đều theo chiều cao, không loang theo tam giác lớn
  const Y = [...new Set([...P.map((p) => p[1]), 0.45, 1.1])].sort((a, b) => a - b), at = (i, y) => { const a = P[i], b = P[(i + 1) % n]; return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]); };
  for (let k = 0; k < Y.length - 1; k++) {
    const y0 = Y[k], y1 = Y[k + 1], m = (y0 + y1) / 2, E = []; if (y1 - y0 < 1e-4) continue;
    for (let i = 0; i < n; i++) { const a = P[i][1], b = P[(i + 1) % n][1]; if ((a - m) * (b - m) < 0) E.push(i); } E.sort((i, j) => at(i, m) - at(j, m));
    for (let q = 0; q + 1 < E.length; q += 2) { const a0 = at(E[q], y0), a1 = at(E[q], y1), b0 = at(E[q + 1], y0), b1 = at(E[q + 1], y1), X = x + th / 2, W = x - th / 2; g.quad([X, y0, b0], [X, y0, a0], [X, y1, a1], [X, y1, b1]); g.quad([W, y0, a0], [W, y0, b0], [W, y1, b1], [W, y1, a1]); }
  }
  const edge = (a, b, h, e) => { let [p, q] = area > 0 ? [b, a] : [a, b]; const dz = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dz, dy) || 1; if (L < 0.02) return; const nz = -dy / L * h, ny = dz / L * h, X = th / 2 + e; // p→q: bên trái là phía ngoài
    const p2 = [p[0] + nz, p[1] + ny], q2 = [q[0] + nz, q[1] + ny]; g.quad([x - X, p2[1], p2[0]], [x + X, p2[1], p2[0]], [x + X, q2[1], q2[0]], [x - X, q2[1], q2[0]]);
    if (h > 0) for (const s of [-1, 1]) { const r = [[x + s * X, p[1], p[0]], [x + s * X, q[1], q[0]], [x + s * X, q2[1], q2[0]], [x + s * X, p2[1], p2[0]]]; g.quad(...(s > 0 ? r.reverse() : r)); } };
  weather(g, from, 0, Math.max(...P.map((p) => p[1])), seed, 0.6, 0.5);
  const f2 = g.count;
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (a[1] < 0.01 && b[1] < 0.01) continue; const c = i >= cap[0] && i < cap[1]; g.color(c ? LIME_D : LIME).shade(c ? 0.84 : 0.95); edge(a, b, c ? 0.12 : 0, c ? 0.07 : 0); }
  weather(g, f2, 0, 8, seed + 1, 0.2, 0.5); g.mat();
}
// Một gian cửa bức bàn trên mặt phẳng z = 0 nhìn về +z: tâm x, chân y0, rộng w, cao h, n cánh. Trên là chấn song thưa, dưới là ván bưng.
export function cuaBucBan(g, x, y0, w, h, n = 4) {
  const x0 = x - w / 2, lw = w / n;
  g.mat().color(0x14100d).quad([x0, y0, -0.1], [x0 + w, y0, -0.1], [x0 + w, y0 + h, -0.1], [x0, y0 + h, -0.1]);
  g.mat(MAT.wood).color(WOOD_D).box(x0, y0, -0.1, x0 + w, y0 + 0.16, 0.06, 'YZ').box(x0, y0 + h - 0.14, -0.1, x0 + w, y0 + h, 0.06, 'yZ');
  const a = y0 + 0.16, b = y0 + h - 0.14, m = a + (b - a) * 0.58;
  for (let i = 0; i < n; i++) {
    const l = x0 + i * lw + 0.02, r = l + lw - 0.04; g.color(DOOR).shade(0.9 + ((i * 7 + Math.round(x * 3)) % 3) * 0.07);
    for (const [p, q] of [[l, l + 0.07], [r - 0.07, r]]) g.quad([p, a, 0], [q, a, 0], [q, b, 0], [p, b, 0]);
    g.quad([l + 0.07, a, -0.03], [r - 0.07, a, -0.03], [r - 0.07, m - 0.08, -0.03], [l + 0.07, m - 0.08, -0.03]);
    g.quad([l + 0.07, m - 0.08, 0], [r - 0.07, m - 0.08, 0], [r - 0.07, m + 0.02, 0], [l + 0.07, m + 0.02, 0]);
    const k = 4; for (let j = 0; j < k; j++) { const c = l + 0.07 + ((r - l - 0.14) * (j + 0.5)) / k; g.quad([c - 0.02, m, -0.02], [c + 0.02, m, -0.02], [c + 0.02, b, -0.02], [c - 0.02, b, -0.02]); }
  }
  g.mat();
}
