// Đời sống vỉa hè: mỗi cảnh là một cụm đồ vật có lý do ở cạnh nhau, kèm đúng chỗ ngồi, chỗ đứng cho người (folk).
//   hàng ăn → nồi nước dùng, bàn ghế nhựa, khách ngồi theo bữa · quán trà đá → ấm, cốc, điếu cày, bà bán nước đội nón · cắt tóc vỉa hè → gương treo tường, ghế
//   tiệm vải → sào quần áo · tạp hoá → bình nước, két bia · sửa xe → chồng lốp, bình hơi · nhà ở → thùng xốp trồng rau, dây phơi
// Đây là dựng lại theo cảm nhận, không phải dữ liệu khảo sát; chỗ nào OSM ghi có hàng ăn thì decor.js đã đặt bàn đúng chỗ đó.
import { hash } from '../../core/util.js';
import { K, CURB, ZONE, zoneAt, isSolemn } from '../data.js';
import { L } from '../layers.js';

export const FOLK = 8; // x, y, z, hướng nhìn, tư thế, vai, giờ tới, giờ về
export const POSE = { stand: 0, sit: 1, tea: 2, phone: 3, talk: 4, work: 5, lean: 6 };
export const ROLE = { any: 0, seller: 1, elder: 2, keeper: 3 };

// Sổ địa chỉ của một ô phố: quán nào ở đâu, bày mấy chỗ, cửa nhà nào mở ra đâu. Worker gửi kèm ô phố cho phần mô phỏng (src/sim):
// ai cũng có nhà, có chỗ làm, có quán quen mà không phải tải thêm dữ liệu nào.
//   venues: { kind, x, z, yaw, seed, seats: [{ x, z, yaw, pose, role, h0, h1 }] } · doors: [x, z, yaw, là cửa hàng, số tầng, ...] (toạ độ thế giới)
export function addressBook() {
  const by = new Map(), doors = [];
  return { venues: by, doors,
    seat(f, kind, x, z, yaw, pose, role, h0, h1) { const k = `${f.seed}|${Math.round(f.x0 * 10)}|${Math.round(f.z0 * 10)}|${kind}`; let v = by.get(k); if (!v) by.set(k, (v = { kind, x: (f.x0 + f.x1) / 2, z: (f.z0 + f.z1) / 2, yaw: Math.atan2(f.nx, f.nz), seed: f.seed | 0, seats: [] })); v.seats.push({ x: Math.fround(x), z: Math.fround(z), yaw, pose, role, h0, h1 }); },
    door(f, x, z, yaw) { doors.push(x, z, yaw, f.shop ? 1 : 0, f.floors); } };
}
export function stool(g, x, z, red) { g.rgb(red ? 0.5 : 0.04, red ? 0.035 : 0.14, red ? 0.03 : 0.46).gloss(0.25).cyl(x, 0, z, 0.17, 0.13, 0.27, 5, true).gloss(0); }
export function lowTable(g, x, z, steel) { if (steel) g.rgb(0.55, 0.56, 0.58).gloss(0.6); else g.rgb(0.05, 0.16, 0.45).gloss(0.2); g.cube(x, 0.4, z, 0.62, 0.03, 0.62).cyl(x, 0, z, 0.05, 0.05, 0.4, 4, false); g.gloss(0); }
const glass = (g, x, y, z, tea) => { g.rgb(tea ? 0.42 : 0.6, tea ? 0.26 : 0.66, tea ? 0.06 : 0.66).gloss(0.8).cyl(x, y, z, 0.03, 0.036, 0.1, 4, true).gloss(0); };
const bowl = (g, x, y, z) => { g.rgb(0.8, 0.8, 0.77).cyl(x, y, z, 0.05, 0.1, 0.07, 5, false); const Y = y + 0.055, r = 0.075; g.rgb(0.5, 0.42, 0.16).quad([x - r, Y, z + r], [x + r, Y, z + r], [x + r, Y, z - r], [x - r, Y, z - r]); };
export function tableware(g, x, z, eat, s) { const y = 0.415; if (eat) { bowl(g, x - 0.17, y, z + 0.1); if (hash(s, 1) < 0.45) bowl(g, x + 0.17, y, z - 0.08); g.rgb(0.65, 0.1, 0.05).cyl(x, y, z - 0.02, 0.03, 0.03, 0.13, 4, true); } else { glass(g, x - 0.14, y, z + 0.12, hash(s, 2) < 0.6); glass(g, x + 0.16, y, z - 0.06, true); g.rgb(0.75, 0.72, 0.6).cyl(x, y, z, 0.07, 0.08, 0.02, 5, true); } }
// ô che nắng to của hàng nước: tám múi, bạc màu
function parasol(g, x, z, c, s) { g.rgb(0.4, 0.4, 0.4).tube([x, 0, z], [x + 0.06, 2.25, z], 0.02, 4).rgb(0.3, 0.3, 0.29).cyl(x, 0, z, 0.22, 0.2, 0.1, 8, true); const R = 1.25, y = 2.05, t = 2.45; for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832 + s, b = ((i + 1) / 8) * 6.2832 + s, k = i & 1 ? 1 : 0.72, o = [x + 0.06, t, z], p = [x + Math.cos(a) * R, y, z + Math.sin(a) * R], q = [x + Math.cos(b) * R, y, z + Math.sin(b) * R]; g.rgb(c[0] * k, c[1] * k, c[2] * k).sway(0.06); for (const [u, v, up] of [[q, p, 1], [p, q, -1]]) { const A = g.v(...o, 0, up, 0), B = g.v(...u, (u[0] - x) * 0.4, up * 0.9, (u[2] - z) * 0.4), C = g.v(...v, (v[0] - x) * 0.4, up * 0.9, (v[2] - z) * 0.4); g.tri(A, B, C); } } g.sway(0); }
const pot = (g, x, z, s) => { g.rgb(0.42, 0.17, 0.09).cyl(x, 0, z, 0.13, 0.19, 0.26, 7, false).rgb(0.08, 0.06, 0.04).cyl(x, 0.2, z, 0.17, 0.17, 0.02, 7, true); const n = 2 + ((hash(s, 1) * 2) | 0); for (let i = 0; i < n; i++) { const a = i * 2.4 + s, h = 0.35 + hash(s, i + 2) * 0.5; g.rgb(0.05 + hash(s, i) * 0.06, 0.16 + hash(s, i + 5) * 0.1, 0.035).sway(0.25); g.ball(x + Math.cos(a) * 0.12, 0.25 + h * 0.6, z + Math.sin(a) * 0.12, 0.2, 4, 3, 1.3, 0.4, s + i); } g.sway(0); };
const CLOTH = [[0.5, 0.05, 0.08], [0.06, 0.12, 0.36], [0.62, 0.6, 0.55], [0.6, 0.42, 0.06], [0.05, 0.28, 0.2], [0.42, 0.14, 0.32], [0.05, 0.05, 0.06], [0.58, 0.3, 0.24], [0.3, 0.45, 0.55]];
const cloth = (g, x, y, z, w, h, s, sway = 0.12) => { const c = CLOTH[(hash(s, 3) * CLOTH.length) | 0]; g.rgb(c[0], c[1], c[2]).sway(sway); const a = [x - w / 2, y - h, z], b = [x + w / 2, y - h, z], d = [x + w * 0.42, y, z], e = [x - w * 0.42, y, z]; g.quad(a, b, d, e).quad(b, a, e, d).sway(0); };

export function streetLife(ctx, env, folk) {
  const { near, X0, Z0, free, onRoad, bld } = env; let stalls = 0, barbers = 0;
  // ô phố càng đông nhà thì mỗi nhà bày càng thưa: tổng tam giác của cả ô luôn nằm trong ngân sách (tools/gen_check.mjs)
  const D = Math.min(1, 62 / Math.max(1, bld.fronts.length)), start = near.idx.length, over = () => (near.idx.length - start) / 3 > 15500;
  for (const f of bld.fronts) {
    const mx = (f.x0 + f.x1) / 2, mz = (f.z0 + f.z1) / 2, s = f.seed, bw = f.w, fh = f.fh, yaw = Math.atan2(f.nx, f.nz); if (isSolemn(mx, mz)) continue; if (over()) break;
    const at = (lx, lz) => [mx + f.nz * lx + f.nx * lz, mz - f.nx * lx + f.nz * lz];
    let vk = 'nha'; const who = (lx, lz, a, pose, role, h0, h1) => { const [x, z] = at(lx, lz); env.book.seat(f, vk, x, z, yaw + a, pose, role, h0, h1); folk.push(x, CURB, z, yaw + a, pose, role, h0, h1); };
    env.book.door(f, ...at(0, 0.35), yaw);
    // dây phơi, chậu cây trên cao: chỉ gắn ở tầng hai, tầng ba cho nhà có ban công
    const g = near; g.push().move(mx - X0, CURB, mz - Z0).rotY(yaw);
    if ((f.style === 10 || f.style === 13) && f.floors > 1) for (let i = 1; i <= Math.min(2, f.floors - 1); i++) {
      const y = i * fh + fh * 0.15; if (f.up > 4) break;
      if (hash(s, 70 + i) < 0.3 * D) { g.rgb(0.5, 0.5, 0.5).tube([-bw / 2 + 0.3, y + 1.75, 0.72], [bw / 2 - 0.3, y + 1.75, 0.72], 0.012, 3); const n = 3 + ((hash(s, 74) * 4) | 0); for (let k = 0; k < n; k++) cloth(g, -bw / 2 + 0.6 + (k + 0.5) * ((bw - 1.2) / n), y + 1.74, 0.72, 0.42, 0.5 + hash(s + k, 75) * 0.35, s * 3 + k * 7 + i); }
      else if (hash(s, 77 + i) < 0.42 * D) { const n = 2 + ((hash(s, 78) * 3) | 0); for (let k = 0; k < n; k++) { const px = -bw / 2 + 0.55 + (k + 0.5) * ((bw - 1.1) / n); g.rgb(0.4, 0.17, 0.09).cube(px, y, 0.6, 0.34, 0.16, 0.18); g.rgb(0.06, 0.17 + hash(s, k) * 0.08, 0.04).sway(0.2).ball(px, y + 0.34, 0.62, 0.24, 4, 3, 0.9, 0.4, s + k).sway(0); if (hash(s + k, 79) < 0.4) g.rgb(0.5, 0.06, 0.22).ball(px + 0.05, y + 0.42, 0.7, 0.1, 4, 2, 1, 0.3, s + k); } }
    }
    // vỉa hè trước nhà đủ rộng mới bày đồ
    const rd = ctx.nearestRoad(mx + f.nx * 2, mz + f.nz * 2, 15, (q) => !q.elev), pave = rd ? rd.d + 2 - rd.r.w / 2 : 5; const [cx, cz] = at(0, 1.1);
    if (pave < 1.6 || !free(cx, cz) || onRoad(cx, cz, 0.2)) { g.pop(); continue; }
    const kind = f.flag & 15, shop = f.shop && f.sign && (f.gnd === L.SHOP || f.gnd === L.SHOP + 2 || f.gnd === L.SHOP + 3), bikes = f.shop && hash(s, 11) < 0.42, zn = zoneAt(mx, mz);
    if (shop && !bikes && (kind === 2 || kind === 3) && pave > 2.1 && hash(s, 50) < 0.35 + 0.35 * D) { // hàng ăn, cà phê, bia hơi: bàn ghế nhựa kê ra ngoài
      const n = Math.max(1, Math.min(3, Math.floor((bw - 0.4) / 1.45))), red = hash(s, 51) < 0.5, night = kind === 3 && hash(s, 52) < 0.75; vk = kind === 2 ? 'an' : night ? 'bia' : 'caphe';
      for (let t = 0; t < n; t++) { const tx = (t - (n - 1) / 2) * 1.45, tz = 1.05, st = s * 5 + t * 17; lowTable(g, tx, tz, kind === 2); tableware(g, tx, tz, kind === 2, st);
        const busy = hash(st, 1) < 0.8, w = kind === 2 ? [[6.2, 9.4], [10.8, 13.6], [17.2, 22]][(hash(st, 2) * 3) | 0] : night ? [17, 24.5] : [7, 22];
        for (const [sx, sz, a] of [[-0.52, 0, Math.PI / 2], [0.52, 0, -Math.PI / 2], [0, 0.55, Math.PI], [0, -0.52, 0]]) { const h = hash(st + sx * 3 + sz * 5, 4); if (h > 0.85) continue; stool(g, tx + sx, tz + sz, red); if (busy && h < 0.6) who(tx + sx, tz + sz, a, h < 0.22 ? POSE.tea : h < 0.3 ? POSE.phone + 10 : POSE.sit, h < 0.1 ? ROLE.elder : 0, w[0] + h * 2, w[1] - h); } }
      if (kind === 2) { const px = bw / 2 - 0.35; g.rgb(0.45, 0.46, 0.47).gloss(0.5).cyl(px, 0.45, 0.45, 0.24, 0.24, 0.46, 9, true).rgb(0.2, 0.2, 0.2).gloss(0).cube(px, 0, 0.45, 0.5, 0.45, 0.5).rgb(0.6, 0.6, 0.6).cyl(px, 0.91, 0.45, 0.05, 0.03, 0.04, 5, true); who(px - 0.75, 0.42, 1.2, POSE.work, ROLE.keeper, 6, 21.5); }
      else if (hash(s, 53) < 0.5) pot(g, bw / 2 - 0.3, 0.3, s);
    } else if (shop && !bikes && hash(s, 54) < 0.25 + 0.37 * D) {
      const e = bw / 2; vk = kind === 8 ? 'suaxe' : kind === 4 ? 'vai' : kind === 6 ? 'long' : kind === 1 || kind === 9 ? 'taphoa' : 'hang';
      if (kind === 4) { const y = 1.65; g.rgb(0.55, 0.56, 0.58).gloss(0.5).tube([-e + 0.4, y, 0.62], [e - 1.1, y, 0.62], 0.016, 4).tube([-e + 0.4, 0, 0.62], [-e + 0.4, y, 0.62], 0.016, 4).tube([e - 1.1, 0, 0.62], [e - 1.1, y, 0.62], 0.016, 4).gloss(0); const n = Math.max(3, Math.floor((bw - 1.6) / 0.2)); for (let i = 0; i < n; i++) cloth(g, -e + 0.55 + i * ((bw - 1.8) / n), y - 0.04, 0.62 + (i % 2) * 0.07, 0.36, 0.75 + hash(s, i) * 0.3, s + i * 3, 0.05); }
      else if (kind === 8) { for (const [dx, n] of [[-e + 0.45, 4], [-e + 1.05, 2]]) for (let i = 0; i < n; i++) g.rgb(0.022, 0.022, 0.024).cyl(dx + (hash(s, i) - 0.5) * 0.06, i * 0.11, 0.5, 0.27, 0.27, 0.1, 9, true); g.rgb(0.5, 0.09, 0.05).cyl(e - 0.5, 0.12, 0.5, 0.17, 0.17, 0.5, 7, true); who(0.2, 1.1, 2.6, POSE.sit, ROLE.keeper, 7.5, 18); stool(g, 0.2, 1.1, false); }
      else if (kind === 6) { for (let i = 0; i < Math.floor(bw / 0.55); i++) { const lx = -e + 0.4 + i * 0.55, ly = fh * 0.66 - hash(s, i) * 0.5, c = [[0.62, 0.05, 0.03], [0.68, 0.36, 0.05], [0.6, 0.12, 0.26]][(hash(s + i, 5) * 3) | 0]; g.rgb(...c).glow(0.35).sway(0.12).ball(lx, ly, 0.6 + hash(s, i + 9) * 0.3, 0.19, 6, 4, 1.1, 0, 0).glow(0).rgb(0.65, 0.42, 0.06).box(lx - 0.012, ly - 0.4, 0.68, lx + 0.012, ly - 0.2, 0.7).sway(0); } }
      else if (kind === 1 || kind === 9) { for (let i = 0; i < 3; i++) g.rgb(0.14, 0.32, 0.5).gloss(0.6).cyl(-e + 0.35 + i * 0.32, 0, 0.4, 0.13, 0.13, 0.36, 7, true).gloss(0); for (let i = 0; i < 2 + hash(s, 6) * 3; i++) g.rgb(...[[0.5, 0.04, 0.03], [0.04, 0.2, 0.08], [0.55, 0.38, 0.03]][(hash(s, 7) * 3) | 0]).cube(e - 0.45, i * 0.26, 0.45, 0.44, 0.24, 0.32); }
      else pot(g, e - 0.35, 0.35, s);
      if (kind !== 8 && hash(s, 55) < 0.42) { const lx = (hash(s, 56) - 0.5) * (bw - 1.6); stool(g, lx, 0.75, hash(s, 57) < 0.5); who(lx, 0.75, (hash(s, 58) - 0.5) * 1.2, hash(s, 59) < 0.5 ? POSE.phone + 10 : POSE.sit, hash(s, 60) < 0.35 ? ROLE.elder : ROLE.keeper, 7 + hash(s, 61) * 2, 20.5); }
    } else if (!f.shop && zn !== ZONE.bank && pave > 2.6 && stalls < 2 && hash(s, 62) < 0.16) { // quán trà đá: bà bán nước, ấm ủ trong giỏ, điếu cày, dăm cái ghế thấp
      stalls++; vk = 'trada'; const red = hash(s, 63) < 0.5, z = 1.2; g.rgb(0.2, 0.115, 0.06).cube(0, 0, z, 0.95, 0.4, 0.5); g.rgb(0.62, 0.55, 0.38).cube(0, 0.4, z, 1.0, 0.03, 0.56);
      for (let i = 0; i < 6; i++) glass(g, -0.38 + (i % 3) * 0.1, 0.43, z - 0.1 + ((i / 3) | 0) * 0.12, i < 2); g.rgb(0.42, 0.3, 0.13).cyl(0.28, 0.43, z - 0.08, 0.13, 0.15, 0.24, 8, true).rgb(0.55, 0.56, 0.57).gloss(0.6).cyl(0.28, 0.67, z - 0.08, 0.1, 0.04, 0.07, 7, true).gloss(0); for (let i = 0; i < 3; i++) g.rgb(...[[0.55, 0.12, 0.04], [0.5, 0.36, 0.1], [0.12, 0.34, 0.16]][i]).gloss(0.5).cyl(-0.02 + i * 0.12, 0.43, z + 0.16, 0.045, 0.045, 0.15, 6, true).gloss(0);
      g.rgb(0.3, 0.18, 0.06).tube([0.62, 0, z + 0.1], [0.7, 0.62, z + 0.02], 0.028, 5); stool(g, 0, z - 0.62, red); who(0, z - 0.62, 0, POSE.work + 10, ROLE.seller, 6, 21.8);
      if (hash(s, 64) < 0.6 || zn !== ZONE.old) parasol(g, 0.72, z - 0.55, [[0.42, 0.05, 0.05], [0.05, 0.16, 0.4], [0.5, 0.36, 0.05], [0.05, 0.27, 0.16]][(hash(s, 65) * 4) | 0], s);
      for (const [sx, sz, a] of [[-0.95, 0.1, 1.5], [-0.42, 0.72, 2.7], [0.38, 0.75, -2.8], [0.98, 0.42, -1.9]]) { const h = hash(s + sx * 7, 66); if (h > 0.85) continue; stool(g, sx, z + sz, red); if (h < 0.66) who(sx, z + sz, a, h < 0.3 ? POSE.tea : POSE.sit, h < 0.2 ? ROLE.elder : 0, 6.5 + h * 4, 21.5 - h * 3); }
    } else if (!f.shop && pave > 2.4 && barbers < 1 && zn !== ZONE.bank && hash(s, 67) < 0.06) { // cắt tóc vỉa hè: gương treo tường, ghế xoay, thợ đứng sau
      barbers++; vk = 'cattoc'; g.rgb(0.25, 0.14, 0.07).box(-0.35, 1.05, 0, 0.35, 1.85, 0.04).rgb(0.4, 0.5, 0.55).gloss(1).box(-0.3, 1.1, 0.04, 0.3, 1.8, 0.05, 'Z').gloss(0).rgb(0.25, 0.14, 0.07).cube(0, 0.82, 0.12, 0.8, 0.04, 0.24); g.rgb(0.12, 0.05, 0.04).cube(0, 0.16, 0.95, 0.5, 0.12, 0.5).cube(0, 0.28, 1.22, 0.5, 0.5, 0.08).rgb(0.4, 0.4, 0.42).cyl(0, 0, 0.95, 0.2, 0.05, 0.16, 7, false);
      g.rgb(0.1, 0.3, 0.42).quad([-1.1, 2.15, 1.7], [1.1, 2.15, 1.7], [1.1, 2.5, 0.03], [-1.1, 2.5, 0.03]).quad([1.1, 2.15, 1.7], [-1.1, 2.15, 1.7], [-1.1, 2.5, 0.03], [1.1, 2.5, 0.03]); who(0, 0.95, Math.PI, POSE.sit, 0, 8, 17.5); who(0.12, 1.58, Math.PI, POSE.work, ROLE.keeper, 7.5, 18);
    } else if (!f.shop && hash(s, 68) < 0.3 * D) { const n = 1 + ((hash(s, 69) * 3) | 0); for (let i = 0; i < n; i++) { const lx = -bw / 2 + 0.5 + i * 0.75; if (lx > bw / 2 - 0.4) break; if (hash(s + i, 70) < 0.5) { g.rgb(0.62, 0.62, 0.58).cube(lx, 0, 0.32, 0.6, 0.28, 0.4); g.rgb(0.07, 0.2, 0.04).sway(0.15).ball(lx - 0.12, 0.38, 0.32, 0.19, 5, 3, 0.8, 0.4, s + i).ball(lx + 0.14, 0.36, 0.34, 0.17, 5, 3, 0.8, 0.4, s + i + 3).sway(0); } else pot(g, lx, 0.32, s + i); } } // thùng xốp trồng rau, chậu cảnh trước cửa
    vk = 'cua'; // người đứng tựa cửa, đứng nói chuyện
    if (hash(s, 80) < (zn === ZONE.old ? 0.16 : 0.08) && !bikes) { const lx = (hash(s, 81) - 0.5) * (bw - 1); if (hash(s, 82) < 0.5) { who(lx - 0.42, pave > 3 ? 1.9 : 1.75, Math.PI / 2, POSE.talk, 0, 7.5, 21); who(lx + 0.42, pave > 3 ? 1.95 : 1.8, -Math.PI / 2, POSE.stand, 0, 7.5, 21); } else who(lx, 0.45, 0, hash(s, 83) < 0.6 ? POSE.phone : POSE.lean, 0, 8, 22.5); }
    g.pop();
  }
  void K;
}
