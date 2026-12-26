// Đồ vật tĩnh của một ô phố, gộp sẵn thành lưới: bản gần (đủ chi tiết) và bản xa (cây một khối, bỏ đồ nhỏ).
import { G, MAT } from '../../core/geo.js';
import { hash, hash2, pointInRing } from '../../core/util.js';
import { CS, CURB, K, ZONE, zoneAt, roadY, alongAt } from '../data.js';
import { gocCay, tree, streetLamp, parkLamp } from '../../models/street.js';
import { decorate } from './decor.js';
import { WHITE_UV } from '../signs.js';
import { truocQuay } from './pho_co.js';

// Những phố có loài cây ai cũng biết: [loài, tỉ lệ], phần còn lại theo khu. Nguồn từng phố: docs/19, mục Bốn mùa.
const BANG = [['bang', 0.55]], HOASUA = [['hoasua', 0.75]];
// Phan Đình Phùng từ Cửa Bắc tới Hàng Đậu ngoài đời là hàng nhội: chưa có dáng cây riêng, tạm mượn cây sấu (cùng thường xanh, tán tròn, thay lá mùa xuân).
const STREET_TREES = {
  'Phố Phan Đình Phùng': (x) => (x < -1066 ? [['sau', 0.88], ['sua', 0.08]] : [['sau', 0.6], ['xacu', 0.22], ['sua', 0.12]]), 'Phố Trần Phú': [['sau', 0.85]], 'Đường Hoàng Diệu': [['xacu', 0.7], ['sau', 0.15], ['ban', 0.06]], 'Đường Bắc Sơn': [['ban', 0.9]],
  'Phố Quán Thánh': HOASUA, 'Phố Quang Trung': HOASUA, 'Phố Nguyễn Du': HOASUA, 'Đường Thụy Khuê': HOASUA, 'Đường Hoàng Hoa Thám': [['sua', 0.35], ['xacu', 0.4]], 'Đường Thanh Niên': [['phuong', 0.35], ['banglang', 0.25], ['lieu', 0.15], ['ban', 0.1]],
  'Phố Đinh Tiên Hoàng': [['locvung', 0.3], ['phuong', 0.2], ['banglang', 0.15], ['lieu', 0.15]], 'Phố Lê Thái Tổ': [['locvung', 0.25], ['xacu', 0.2], ['banglang', 0.15]],
  'Phố Tràng Thi': BANG, 'Phố Hàng Cân': BANG, 'Phố Cửa Nam': BANG, 'Phố Phùng Hưng': BANG, 'Phố Nguyễn Thái Học': BANG, 'Phố Cao Bá Quát': BANG,
};
// dải sân từ cổng Đắc Nguyệt vòng xuống đình Trấn Ba, chỗ nhìn vào mặt đông tả vu
const trenSanDen = (x, z) => x > 29 && x < 41 && z > -222 && z < -194;
// Bờ đông Hồ Gươm trước Bưu điện: vị trí cây lấy theo bản đồ, còn loài thì bản đồ không ghi. Phía hồ trồng xà cừ già chẻ cành cao, phía lề đường trồng
// bằng lăng thấp, để từ lối dạo nhìn chếch qua đường thấy mặt đồng hồ và Tháp Hòa Phong (đo bằng tools/bo_ho_r7.mjs nhin).
const cayBoDong = (x, z) => (z > 200 && z < 300 && x < 134 ? (x > (z > 262 && z < 282 ? 113 : 118) ? 'banglang' : 'xacucao') : null);
// Chỗ đứng ngắm Tháp Rùa bên bờ tây: nơi đi nhanh tới và đóng dấu. Hành lang nhìn từ sau lưng Minh ra tháp phải thoáng: gốc cây nào rơi vào giữa thì xê dọc bờ
// ra ngoài mép hành lang, cây kề đó là loài chẻ cành cao (đo bằng tools/bo_ho_r7.mjs rua). Số cây giữ nguyên.
const NGAM = (() => { const [x, z, tx, tz] = [-69.5, 123.8, 9.65, 102.5], L = Math.hypot(tx - x, tz - z); return { x, z, dx: (tx - x) / L, dz: (tz - z) / L }; })();
export const thoangRua = (x, z) => { const u = (x - NGAM.x) * NGAM.dx + (z - NGAM.z) * NGAM.dz, v = (z - NGAM.z) * NGAM.dx - (x - NGAM.x) * NGAM.dz; if (u < -9 || u > 16 || Math.abs(v) > 8) return null; const m = Math.max(Math.abs(v), 4.2) * (v < 0 ? -1 : 1) - v; return [x - NGAM.dz * m, z + NGAM.dx * m]; };
export function genProps(ctx, cx, cz, bld) {
  const W = ctx.world, B = W.bounds, X0 = B.x0 + cx * CS, Z0 = B.z0 + cz * CS, X1 = X0 + CS, Z1 = Z0 + CS;
  const near = new G(), far = new G(), leaf = new G(), extra = { shade: [] };
  near.u0 = far.u0 = WHITE_UV[0]; near.v0 = far.v0 = WHITE_UV[1];
  const lamps = []; // [x, y, z, bán kính, loại đèn, giờ tắt] toạ độ thế giới (engine/fields.js)
  const inChunk = (x, z) => x >= X0 && x < X1 && z >= Z0 && z < Z1;
  const free = (x, z) => !ctx.buildingAt(x, z) && !ctx.inSite(x, z) && !ctx.isWater(x, z);
  const onRoad = (x, z, pad = 0.4) => { const r = ctx.nearestRoad(x, z, 14, (q) => q.veh || q.kind === K.pedestrian); return r && r.d < r.r.w / 2 + pad; };

  // ----- cây -----
  const placed = [];
  const tia = (x, z) => (ctx.isWater(x + X0, z + Z0) ? 0 : 2.2); // liễu bờ hồ: phía mặt nước để rủ, phía có lối đi thì tỉa lên trên đầu người (và trên máy quay sau lưng)
  const addTree = (x, z, kind, seed) => {
    if (kind !== 'lieu' && trenSanDen(x, z)) kind = 'banglang'; // sân đông đền Ngọc Sơn hẹp: gốc to gần một mét đứng giữa lối là che hết mặt tả vu, nên ở đây chỉ trồng cây thân nhỏ
    kind = cayBoDong(x, z) || kind; const th = thoangRua(x, z); if (th) { kind = 'xacucao'; if (!ctx.isWater(th[0], th[1])) [x, z] = th; }
    for (const p of placed) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < 16) return;
    placed.push([x, z, kind, seed]);
    tree(far, x - X0, z - Z0, seed, kind, 1, CURB); extra.shade.push(x, CURB, z, 0, 0.75, 0.75);
    if (!ctx.isGreen(x, z)) { // hố cây trên vỉa hè: viền bê tông, đất nện; hướng theo phố
      const rd = ctx.nearestRoad(x, z, 14), a = rd ? Math.atan2(x - rd.px, z - rd.pz) : 0, R = 0.62, Y = CURB + 0.014, q = (r, y) => near.quad([-r, y, r], [r, y, r], [r, y, -r], [-r, y, -r]);
      near.push().move(x - X0, 0, z - Z0).rotY(a).rgb(0.3, 0.29, 0.26).mat(MAT.concrete); q(R, Y); near.mat().rgb(0.12, 0.085, 0.055); q(R - 0.1, Y + 0.012); near.pop(); }
  };
  const kindFor = (x, z, seed) => {
    const zn = zoneAt(x, z), r = hash(seed, 5), rd = ctx.nearestRoad(x, z, 26), st = rd && rd.r.name >= 0 ? STREET_TREES[W.names[rd.r.name]] : null;
    if (st) { let k = hash(seed, 6); for (const [kind, p] of typeof st === 'function' ? st(x) : st) if ((k -= p) < 0) return kind; }
    const nearLake = ctx.isWater(x + 9, z) || ctx.isWater(x - 9, z) || ctx.isWater(x, z + 9) || ctx.isWater(x, z - 9);
    if (nearLake) return r < 0.4 ? 'lieu' : r < 0.6 ? 'phuong' : r < 0.8 ? 'xacu' : 'banglang';
    if (zn === ZONE.french || zn === ZONE.badinh) return r < 0.5 ? 'sau' : r < 0.8 ? 'xacu' : r < 0.9 ? 'hoasua' : 'banglang';
    if (zn === ZONE.old) return r < 0.4 ? 'bang' : r < 0.7 ? 'banglang' : r < 0.85 ? 'sau' : 'hoasua';
    return r < 0.3 ? 'xacu' : r < 0.55 ? 'sau' : r < 0.75 ? 'banglang' : r < 0.9 ? 'hoasua' : 'phuong';
  };
  for (const i of ctx.treeIdx.get(cx * 1000 + cz) || []) {
    const x = W.trees[i], z = W.trees[i + 1], seed = (i * 2654435761) | 0;
    if (free(x, z) && !truocQuay(x, z) && !onRoad(x, z, 0.2)) addTree(x, z, kindFor(x, z, seed), seed);
  }
  const roads = [...ctx.roadGrid.collect(X0 - 6, Z0 - 6, X1 + 6, Z1 + 6)].filter((r) => !r.skip && !r.bridge);
  for (const r of roads) {
    if (!r.veh || r.kind > K.residential || r.w < 5.5) continue;
    const p = r.p, zn = zoneAt(p[0], p[1]);
    const leafy = zn === ZONE.french || zn === ZONE.badinh;
    if (r.kind === K.residential && !leafy && zn !== ZONE.old) continue;
    const gap = zn === ZONE.old ? 19 : leafy ? 9.5 : 12, prob = zn === ZONE.old ? 0.45 : zn === ZONE.bank ? 0.3 : 0.85;
    let d = 0;
    for (let i = 0; i < p.length - 2; i += 2) {
      const ax = p[i], az = p[i + 1], bx = p[i + 2], bz = p[i + 3], L = Math.hypot(bx - ax, bz - az); if (L < 0.01) continue;
      const dx = (bx - ax) / L, dz = (bz - az) / L;
      for (let s = Math.ceil((d + 1e-6) / gap) * gap - d; s < L; s += gap) {
        const dd = d + s; if (dd < 9 || dd > r.len - 9) continue;
        for (const side of [-1, 1]) {
          const seed = (r.i * 7919 + Math.round(dd) * 31 + side) | 0;
          if (hash(seed, 1) > prob) continue;
          const o = (r.w / 2 + 1.25) * side, x = ax + dx * s - dz * o + (hash(seed, 2) - 0.5) * 1.5 * dx, z = az + dz * s + dx * o + (hash(seed, 2) - 0.5) * 1.5 * dz;
          if (!inChunk(x, z) || !free(x, z) || truocQuay(x, z) || onRoad(x, z)) continue;
          addTree(x, z, kindFor(x, z, r.i * 13 + (leafy ? 0 : Math.round(dd / 60))), seed);
        }
      }
      d += L;
    }
  }
  // rừng cây, công viên: rải ngẫu nhiên có hạt giống
  for (const g of ctx.greenGrid.collect(X0, Z0, X1, Z1)) {
    if (g.k !== 1 && g.k !== 3) continue;
    const step = g.k === 1 ? 7.5 : 15;
    for (let x = Math.ceil(Math.max(g.bb[0], X0) / step) * step; x < Math.min(g.bb[2], X1); x += step) for (let z = Math.ceil(Math.max(g.bb[1], Z0) / step) * step; z < Math.min(g.bb[3], Z1); z += step) {
      const seed = (Math.round(x) * 73856093) ^ (Math.round(z) * 19349663);
      const px = x + (hash(seed, 1) - 0.5) * step * 0.8, pz = z + (hash(seed, 2) - 0.5) * step * 0.8;
      if (hash(seed, 3) > (g.k === 1 ? 0.8 : 0.5) || !inChunk(px, pz)) continue;
      if (!pointInRing(px, pz, g.p) || g.holes.some((h) => pointInRing(px, pz, h)) || !free(px, pz)) continue;
      if (ctx.nearestRoad(px, pz, 3)) continue;
      addTree(px, pz, kindFor(px, pz, seed), seed);
    }
  }

  extra.goc = new Float32Array(placed.flatMap(([x, z, kind, seed]) => [x, z, gocCay(seed, kind)])); // gốc cây: tâm và bán kính thật (extra.shade còn lẫn bóng đèn, bóng hàng quán nên không dùng làm vật cản được)
  // Ô nào quá nhiều cây (công viên, dải ven hồ): 56 cây gần đường nhất có tán đủ, 40 cây kế tiếp tán lá thật nhưng thưa cụm, còn lại
  // dùng bản một khối để giữ số tam giác. Nhờ vậy người đi dạo không gặp tán khối ngay trên đầu.
  if (placed.length > 56) for (const p of placed) { const r = ctx.nearestRoad(p[0], p[1], 40); p[4] = r ? r.d - r.r.w / 2 : 40; }
  const hang = new Map((placed.length > 56 ? [...placed].sort((a, b) => a[4] - b[4]) : placed).map((p, i) => [p, i < 56 ? 0 : i < 96 ? 0.5 : 1]));
  for (const p of placed) { const l = hang.get(p); if (l < 1) tree(near, p[0] - X0, p[1] - Z0, p[3], p[2], l, CURB, leaf, tia); else tree(near, p[0] - X0, p[1] - Z0, p[3], p[2], 1, CURB); }

  // ----- đèn đường -----
  for (const r of roads) {
    if (!r.veh || r.kind > K.residential || r.len < 20) continue;
    const major = r.kind <= K.tertiary, gap = major ? 34 : 44, p = r.p;
    let d = 0;
    for (let i = 0; i < p.length - 2; i += 2) {
      const ax = p[i], az = p[i + 1], bx = p[i + 2], bz = p[i + 3], L = Math.hypot(bx - ax, bz - az); if (L < 0.01) continue;
      const dx = (bx - ax) / L, dz = (bz - az) / L;
      for (let s = Math.ceil((d + 1e-6) / gap) * gap - d + gap / 2; s < L; s += gap) {
        const k = Math.round((d + s) / gap), side = major ? (k % 2 ? 1 : -1) : 1;
        const o = (r.w / 2 + 0.55) * side, x = ax + dx * s - dz * o, z = az + dz * s + dx * o;
        if (!inChunk(x, z) || !free(x, z)) continue;
        // cần đèn vươn ra lòng đường: hướng từ cột về tim đường là side·(dz, -dx)
        const head = streetLamp(near, x - X0, z - Z0, Math.atan2(dx * side, dz * side), major, CURB); extra.shade.push(x, CURB, z, 0, 0.4, 0.4);
        lamps.push(x + head[0], head[1] + CURB, z + head[2], major ? 15 : 11, major && zoneAt(x, z) !== ZONE.old ? 1 : 0, 0);
        far.push().move(x - X0, CURB, z - Z0).rgb(0.2, 0.22, 0.23).cyl(0, 0, 0, 0.1, 0.06, major ? 8.6 : 5.6, 4, false);
        far.rgb(1, 0.86, 0.6).glow(1).cube(head[0], head[1] + 0.12, head[2], 0.5, 0.12, 0.3).glow(0).pop();
      }
      d += L;
    }
  }
  // đèn trên cầu nâng (cầu Chương Dương, cầu vượt): cột đứng trên lan can mép ngoài, cách nhau 40 m
  for (const r of ctx.elevRoads) {
    if (r.w < 8 || r.len < 30 || r.bb[0] > X1 || r.bb[2] < X0 || r.bb[1] > Z1 || r.bb[3] < Z0) continue;
    const o = [0, 0, 0, 0, 0];
    for (let s = 20; s < r.len; s += 40) {
      const y = roadY(r, s); if (y < 1.5) continue;
      alongAt(r, s, o);
      for (const side of [-1, 1]) {
        const e = (r.w / 2 - 0.13) * side, x = o[0] - o[3] * e, z = o[1] + o[2] * e; if (!inChunk(x, z)) continue;
        if (ctx.deckAt(o[0] - o[3] * (e + 0.6 * side), o[1] + o[2] * (e + 0.6 * side), 0, r) > y - 1.5) continue; // mép này liền với mặt cầu khác
        const head = streetLamp(near, x - X0, z - Z0, Math.atan2(o[2] * side, o[3] * side), true, y + 0.85);
        lamps.push(x + head[0], -y, z + head[2], 15, 1, 0); // cao độ âm: vệt sáng nằm trên mặt cầu ở độ cao y
        far.push().move(x - X0, y + 0.85, z - Z0).rgb(0.2, 0.22, 0.23).cyl(0, 0, 0, 0.1, 0.06, 8.6, 4, false);
        far.rgb(1, 0.86, 0.6).glow(1).cube(head[0], head[1] + 0.12, head[2], 0.5, 0.12, 0.3).glow(0).pop();
      }
    }
  }
  // đèn vườn dọc lối dạo trong công viên và quanh hồ
  for (const r of roads) {
    if (r.veh || r.kind === K.steps || r.len < 12) continue;
    const p = r.p; let d = 0;
    for (let i = 0; i < p.length - 2; i += 2) {
      const ax = p[i], az = p[i + 1], bx = p[i + 2], bz = p[i + 3], L = Math.hypot(bx - ax, bz - az); if (L < 0.01) continue;
      const dx = (bx - ax) / L, dz = (bz - az) / L;
      for (let s = Math.ceil((d + 1e-6) / 26) * 26 - d + 13; s < L; s += 26) {
        const o = r.w / 2 + 0.5, x = ax + dx * s - dz * o, z = az + dz * s + dx * o;
        if (!inChunk(x, z) || !free(x, z) || !ctx.isGreen(x, z) || onRoad(x, z)) continue;
        parkLamp(near, x - X0, z - Z0, CURB); lamps.push(x, 3.6, z, 8, 2, 0);
        far.push().move(x - X0, CURB, z - Z0).rgb(1, 0.93, 0.78).glow(1).cube(0, 3.3, 0, 0.4, 0.4, 0.4).glow(0).pop();
      }
      d += L;
    }
  }

  decorate(ctx, { near, far, lamps, X0, Z0, X1, Z1, cx, cz, inChunk, free, onRoad, roads, bld, extra, nBikes: 0 });
  return { near: near.pack(), far: far.pack(), leaf: leaf.pack(), lamps: new Float32Array(lamps), extra };
}
export { hash2 };
