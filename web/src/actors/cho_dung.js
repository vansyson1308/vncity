// Chỗ đặt chân và chỗ để xe: tìm một điểm hợp lệ TRƯỚC khi ai đó xuống xe, lên xe hay dịch chỗ, để không có bước nào phải sửa sai sau khi đã đổi trạng thái.
// Chỉ đọc Nav (va chạm, mặt nước, cao độ), nên bài kiểm trong Node gọi thẳng được (tools/xuong_xe_test.mjs).
import { segDist2, pointInRing } from '../core/util.js';

export const NGUOI = 0.3, XE = 0.42; // bán kính va chạm của người đi bộ và của xe, đúng số mà player.js dùng
const LECH = 0.02, BUOC = 0.1, BAC = 0.42; // xê dịch cho phép khi thử va chạm, bước dò dọc lối, bậc cao nhất một bước chân qua được
const _p = { x: 0, z: 0 }, _t = [0];

// Một vòng tròn bán kính r đặt ở (x, z), đang ở cao độ y, vướng tường, kè, thành cầu bao nhiêu mét; 0 là thoáng.
// Nav.collide đẩy lần lượt từng bức tường nên trong khe hẹp có thể đẩy qua đẩy lại về đúng chỗ cũ: đo thêm khoảng hở thật tới bức tường gần nhất.
export function lech(nav, x, z, r, y) {
  _p.x = x; _p.z = z; nav.collide(_p, r, false, y); const d = Math.hypot(_p.x - x, _p.z - z), cau = nav.decks.length ? nav.deckAt(x, z, 0.6) : null;
  if ((cau && nav.deckT > 0.04 && nav.deckT < 0.96) || (nav.hasElev && y > 0.7 && nav.elevatedAt(x, z, y, 3) && nav.eY > 0.7)) return d; // trên cầu chỉ có thành cầu giữ lại
  let m = r * r; nav.eachSeg(x, z, r, (s, i) => { if (cau && s[i + 4] < 0) return; const q = segDist2(x, z, s[i], s[i + 1], s[i + 2], s[i + 3], _t); if (q < m) m = q; }); return Math.max(d, r - Math.sqrt(m));
}
// đang đứng trên mặt cầu (cầu đi bộ, cầu xe chạy): dưới chân là ván, là bê tông, có nước ở dưới cũng đứng được
const trenCau = (nav, x, z, y) => !!nav.deckAt(x, z, 0) || (nav.hasElev && y > 0.7 && !!nav.elevatedAt(x, z, y, 0) && nav.eY > 0.7);
const uot = (nav, x, z, y) => nav.isWater(x, z) && !trenCau(nav, x, z, y);
// đường tim từ a tới b có cắt ngang bức tường hay mép kè nào không (tường mỏng thì vòng tròn hai bên không thấy)
function catTuong(nav, ax, az, bx, bz) {
  let hit = false; const cau = nav.decks.length && nav.deckAt(ax, az, 0.6) && nav.deckAt(bx, bz, 0.6), dx = bx - ax, dz = bz - az;
  nav.eachSeg((ax + bx) / 2, (az + bz) / 2, Math.hypot(dx, dz) / 2 + 0.05, (s, i) => {
    if (hit || (cau && s[i + 4] < 0)) return; const ex = s[i + 2] - s[i], ez = s[i + 3] - s[i + 1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) return;
    const px = s[i] - ax, pz = s[i + 1] - az, t = (px * ez - pz * ex) / den, u = (px * dz - pz * dx) / den; if (t >= 0 && t <= 1 && u >= 0 && u <= 1) hit = true;
  }); return hit;
}

// Người (bán kính r) đi thẳng từ a tới b được không: không cắt tường, không chạm nước, không qua bậc cao quá một bước chân, và đứng yên được ở b.
// Chỗ xuất phát có thể đang tì sẵn vào tường (xe dựng sát kè): dọc đường chỉ không được lún sâu hơn lúc đầu.
export function loiThong(nav, ax, az, bx, bz, y, r = NGUOI) {
  const raised = nav.hasElev && y > 0.7 && nav.elevatedAt(ax, az, y) && nav.eY > 0.7;
  if (!raised && catTuong(nav, ax, az, bx, bz)) return false; // trên cầu nâng thì tường nhà nằm ở dưới gầm
  const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / BUOC)), l0 = Math.max(LECH, lech(nav, ax, az, r, y) + 1e-3); let h = nav.groundY(ax, az, y);
  for (let i = 1; i <= n; i++) {
    const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, g = nav.groundY(x, z, h); if (Math.abs(g - h) > BAC || uot(nav, x, z, g)) return false;
    if (lech(nav, x, z, r, g) > (i === n ? LECH : l0)) return false; h = g;
  }
  return Math.abs(h - nav.groundY(ax, az, y)) <= BAC;
}

// Xuống xe ở đâu. Theo thứ tự: bên trái như mọi khi, bên phải, bốn góc chéo, rồi sau và trước xe; không chỗ nào được thì null (đừng xuống).
// Tay phải của xe hướng yaw là (−cos, sin). tranh(x, z): chỗ đang vướng ghế, vướng người thì xếp sau, không cấm hẳn.
const QUANH = [[0.75, 0], [-0.75, 0], [0.68, -0.5], [-0.68, -0.5], [0.68, 0.5], [-0.68, 0.5], [0.62, 0], [-0.62, 0], [0.4, -0.95], [-0.4, -0.95], [0, -1.15], [0.4, 0.95], [-0.4, 0.95], [0, 1.25]];
export function choXuong(nav, x, z, yaw, y, tranh = null) {
  const c = Math.cos(yaw), s = Math.sin(yaw); let du = null;
  for (const [a, f] of QUANH) { const px = x + c * a + s * f, pz = z - s * a + c * f; if (!loiThong(nav, x, z, px, pz, y)) continue; if (tranh && tranh(px, pz)) { du = du || { x: px, z: pz }; continue; } return { x: px, z: pz }; }
  return du;
}
// Chỗ cho xe của người đang đứng ở (x, z) muốn lên xe: xe to hơn người nên có thể phải nhích ra khỏi tường một chút. null là hẹp quá, xe không vào được.
export function choLen(nav, x, z, y) {
  const q = { x, z }; nav.collide(q, XE, false, y); if (Math.hypot(q.x - x, q.z - z) > 0.6 || lech(nav, q.x, q.z, XE, y) > LECH) return null;
  const g = nav.groundY(q.x, q.z, y); return Math.abs(g - nav.groundY(x, z, y)) > BAC || uot(nav, q.x, q.z, g) || !loiThong(nav, x, z, q.x, q.z, y, 0.05) ? null : q;
}

// Xe dựng ở (x, z) quay hướng yaw lấn vào gốc cây bao nhiêu mét; ≤ 0 là không chạm. Xe tính là một thanh dài 1,5 m, mỗi bên 0,3 m, không phải hình tròn.
const DAI = 0.75, RONG = 0.3;
export function vuongGoc(nav, x, z, yaw) {
  const s = Math.sin(yaw) * DAI, c = Math.cos(yaw) * DAI; let m = -1;
  if (nav.eachGoc) nav.eachGoc(x, z, 2.5, (gx, gz, r) => { m = Math.max(m, RONG + r - Math.sqrt(segDist2(gx, gz, x - s, z - c, x + s, z + c, _t))); });
  return m;
}
// Xe đang nằm trong gốc cây (chạy chậm qua gốc rồi xuống, hay bản lưu cũ để lại): nhích ra chỗ trống gần nhất, tối đa hơn một mét. Không vướng thì trả lại đúng chỗ cũ.
export function raKhoiGoc(nav, x, z, yaw, y) {
  if (vuongGoc(nav, x, z, yaw) <= 0) return { x, z };
  for (const ngoaiDuong of nav.onRoad(x, z) ? [false] : [true, false]) for (let d = 0.2; d < 1.35; d += 0.15) for (let k = 0; k < 16; k++) {
    const px = x + Math.cos(k * 0.3927) * d, pz = z + Math.sin(k * 0.3927) * d; if (vuongGoc(nav, px, pz, yaw) > 0 || (ngoaiDuong && nav.onRoad(px, pz)) || lech(nav, px, pz, XE, y) > LECH || !loiThong(nav, x, z, px, pz, y, 0.05)) continue; return { x: px, z: pz };
  }
  return { x, z };
}

// Để xe ở đâu khi Minh được đưa tới (x, z). Bình thường xe dựng ngay bên cạnh, cùng mặt đất. Trên cầu, trên nền đình, trong sân đền, hoặc hai bên vướng hết,
// thì xe nằm lại ngoài phố xe chạy gần nhất, sát mép vỉa hè; bấm lên xe thì Minh vẫn dắt lại được như mọi khi.
const phoXe = (r) => r.veh && !r.bridge && !r.elev && !r.skip;
const trenDao = (nav, x, z) => nav.world.water.some((w) => (w.holes || []).some((h) => pointInRing(x, z, h))); // đảo giữa hồ: đảo Ngọc, gò Rùa
const matDat = (nav, x, z) => !nav.isWater(x, z) && !nav.deckAt(x, z, 0.6) && !nav.floorAt(x, z) && !(nav.hasElev && nav.elevatedAt(x, z, Infinity) && nav.eY > 0.45);
export const deDuoc = (nav, x, z) => matDat(nav, x, z) && lech(nav, x, z, XE, 0) < 0.15; // chỗ để xe đã lưu còn dùng được không
export function choDe(nav, x, z, yaw, y, camXe = null, mepPho = false) { // mepPho: tìm thẳng ở mép phố
  const c = Math.cos(yaw), s = Math.sin(yaw), ngoaiPho = !(trenDao(nav, x, z) || (camXe && camXe(x, z))) || !!nav.nearestRoad(x, z, 14, phoXe);
  if (y > 0.7 && nav.hasElev && nav.elevatedAt(x, z, y) && nav.eY > 0.7 && !nav.deckAt(x, z, 0)) { for (const a of [1.1, -1.1, 0]) { const px = x + c * a, pz = z - s * a; if (a === 0 || loiThong(nav, x, z, px, pz, y)) return { x: px, z: pz, yaw, y }; } } // cầu xe chạy: xe ở cạnh mình
  if (ngoaiPho && !mepPho && matDat(nav, x, z)) for (const tranhDuong of nav.onRoad(x, z) ? [false] : [true, false]) for (const [a, f] of [[1.1, 0], [-1.1, 0], [0.9, -0.9], [-0.9, -0.9], [0.9, 0.9], [-0.9, 0.9], [0, -1.6], [0, 1.6]]) { const px = x + c * a + s * f, pz = z - s * a + c * f; if (tranhDuong && nav.onRoad(px, pz)) continue; if (matDat(nav, px, pz) && lech(nav, px, pz, XE, y) <= LECH && vuongGoc(nav, px, pz, yaw) <= 0 && loiThong(nav, x, z, px, pz, y)) return { x: px, z: pz, yaw, y: undefined }; }
  const h = nav.nearestRoad(x, z, 260, phoXe); if (!h) return null; // giữa hồ, giữa công viên lớn mà không phố nào gần: để nguyên chỗ cũ
  const r = h.r, p = r.p, i = h.seg, L = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]) || 1, dx = (p[i + 2] - p[i]) / L, dz = (p[i + 3] - p[i + 1]) / L, nx = -dz, nz = dx, gan = (x - h.px) * nx + (z - h.pz) * nz >= 0 ? 1 : -1, x0 = h.px, z0 = h.pz, w = r.w / 2;
  for (const k of [0, 2, -2, 4, -4, 7, -7, 11, -11]) for (const [b, d] of [[gan, 0.75], [gan, 1.3], [-gan, 0.75], [gan, -0.7], [-gan, -0.7]]) { const px = x0 + dx * k + nx * b * (w + d), pz = z0 + dz * k + nz * b * (w + d); if (matDat(nav, px, pz) && lech(nav, px, pz, XE, 0) <= LECH && vuongGoc(nav, px, pz, Math.atan2(dx, dz)) <= 0) return { x: px, z: pz, yaw: Math.atan2(dx, dz), y: undefined }; }
  return { x: x0 + nx * gan * Math.max(0, w - 0.7), z: z0 + nz * gan * Math.max(0, w - 0.7), yaw: Math.atan2(dx, dz), y: undefined };
}
