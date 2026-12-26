// Dấu đời của mặt tiền: ống nước, cục nóng điều hoà, bó cáp chạy dọc tường, mái tôn che thêm, phòng cơi nới, biển số nhà, công tơ điện, rao vặt, biển dọc, hàng bày trước cửa, cầu dắt xe.
// Đặt theo ngữ cảnh: nhà cũ mới có ống nước và cơi nới; máy điều hoà ở đúng chỗ shader mặt đứng vẽ vệt nước (facades.js); cầu dắt xe ở nơi có bó vỉa; phố nghề được bày hàng trước, còn dư tam giác mới tới phố thường.
import { hash } from '../../core/util.js';
import { MAT } from '../../core/geo.js';
import { CURB, ZONE, zoneAt, isSolemn, ST } from '../data.js';
import { L, closeHour } from '../layers.js';
import { CELL, partUV, signUV, vertOf, PAL } from '../signs.js';
import { STALL } from '../../story/frames.js';
import { wareOf, isTrade, seal, face } from './wares.js';
import { hatDen, laQuay, tuOMai } from './pho_co.js';

const LIMIT = 66500, SHARE = 9000; // trần tam giác của cả ô gần, và phần thêm tối đa của tệp này
const lin = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255].map((c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
const PL = PAL.map(lin), TIN = [[0.1, 0.21, 0.42], [0.32, 0.1, 0.06], [0.32, 0.33, 0.33], [0.09, 0.24, 0.13]];
// Cục nóng của tầng fl: đúng công thức trong shader. Trả về vị trí ngang 0..1 hoặc -1.
export const acAt = (fxs, fl) => ((fxs * 7 + fl * 13) % 10 < 2.5 ? ((fxs + fl) % 2 < 0.5 ? 0.14 : 0.86) : -1);
export function acUnit(g, x, y) { g.rgb(0.66, 0.66, 0.63).box(x - 0.4, y, 0.04, x + 0.4, y + 0.56, 0.34, 'xXyY').rgb(0.95, 0.95, 0.93); face(g, partUV(CELL.bits, 0.004, 0.246), x - 0.4, y, x + 0.4, y + 0.56, 0.34); g.rgb(0.2, 0.2, 0.2).box(x - 0.3, y - 0.05, 0, x - 0.26, y, 0.34, 'xXyZ').box(x + 0.26, y - 0.05, 0, x + 0.3, y, 0.34, 'xXyZ'); }
// chữ xếp dọc: ô chữ trong bảng nằm ngang, xoay lại cho đứng
function tall(g, uv, a, b, y0, y1) { // a, b: [x, z] mép trái, mép phải khi nhìn thẳng vào mặt biển
  let nx = b[1] - a[1], nz = -(b[0] - a[0]); const l = Math.hypot(nx, nz) || 1; nx = -nx / l; nz = -nz / l;
  const p = g.v(a[0], y0, a[1], nx, 0, nz, uv[2], uv[1]), q = g.v(b[0], y0, b[1], nx, 0, nz, uv[2], uv[3]), r = g.v(b[0], y1, b[1], nx, 0, nz, uv[0], uv[3]), t = g.v(a[0], y1, a[1], nx, 0, nz, uv[0], uv[1]); g.tri(p, q, r); g.tri(p, r, t); }
export function verticalSign(g, sign, s, bw, fh, floors) {
  const k = vertOf(sign, hash(s, 6)), uv = signUV(CELL.vert + k), sx = (hash(s, 7) < 0.5 ? -1 : 1) * (bw / 2 - 0.14), h = Math.min(2.5, (floors - 1) * fh * 0.85), w = h / 4 + 0.04, y = fh * 1.08, z0 = 0.16, z1 = z0 + w, t = 0.055;
  g.rgb(0.3, 0.3, 0.3).box(sx - t, y, z0, sx + t, y + h, z1, 'yYzZ').box(sx - 0.015, y + 0.3, 0, sx + 0.015, y + 0.34, z0, 'xXY').box(sx - 0.015, y + h - 0.34, 0, sx + 0.015, y + h - 0.3, z0, 'xXY');
  g.rgb(1, 1, 1).glow(0.34); tall(g, uv, [sx + t, z1], [sx + t, z0], y, y + h); tall(g, uv, [sx - t, z0], [sx - t, z1], y, y + h); g.glow(0);
}
// Số nhà: một bên phố số chẵn, bên kia số lẻ, tăng dần dọc theo phố.
function houseNumber(rd, f) { const r = rd.r, p = r.p; let best = 1e9, s = 0, side = 1; for (let i = 0; i < p.length - 2; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], q = dx * dx + dz * dz || 1, mx = (f.x0 + f.x1) / 2 - p[i], mz = (f.z0 + f.z1) / 2 - p[i + 1], t = Math.max(0, Math.min(1, (mx * dx + mz * dz) / q)), d = (mx - dx * t) ** 2 + (mz - dz * t) ** 2; if (d < best) { best = d; s = r.cum[i / 2] + Math.sqrt(q) * t; side = mx * dz - mz * dx > 0 ? 0 : 1; } } return Math.min(999, 2 * Math.floor(s / 4.4) + 1 + side); }

export function frontHistory(ctx, env) {
  const { near: g, X0, Z0, bld, lamps } = env, shade = env.extra.shade, tris = () => g.idx.length / 3, t0 = tris(), room = () => { const t = tris(); return t < LIMIT && t - t0 < SHARE; };
  const D = Math.min(1, 70 / Math.max(1, bld.fronts.length)), list = [];
  // bỏ qua khu trang nghiêm, và chỗ quán của bà ở Hàng Bè (ròng rọc, dây phơi ảnh) để nguyên cho truyện
  for (const f of bld.fronts) { const mx = (f.x0 + f.x1) / 2, mz = (f.z0 + f.z1) / 2; if (isSolemn(mx, mz) || (mx - STALL.x) ** 2 + (mz - STALL.z) ** 2 < 20) continue; const open = f.shop && f.sign && (f.gnd === L.SHOP || f.gnd === L.SHOP + 2 || f.gnd === L.SHOP + 3); list.push({ f, mx, mz, open, pri: open && isTrade(f.sign) ? hash(f.seed, 201) * 0.5 : 0.5 + hash(f.seed, 201) }); }
  list.sort((a, b) => a.pri - b.pri);
  for (const { f, mx, mz, open } of list) {
    if (!room()) break;
    const s = f.seed, bw = f.w, e = bw / 2, fh = f.fh, zn = zoneAt(mx, mz), rd = ctx.nearestRoad(mx + f.nx * 2, mz + f.nz * 2, 15, (q) => !q.elev), pave = rd ? rd.d + 2 - rd.r.w / 2 : 0, old = f.style === ST.TUBE || f.style === ST.APART;
    g.push().move(mx - X0, CURB, mz - Z0).rotY(Math.atan2(f.nx, f.nz));
    // ----- hàng bày trước cửa -----
    const ware = !open || (f.tc && laQuay(mx, mz)) ? null : f.tc && f.tc.t.k === 'duong' && (f.flag & 15) === 12 ? tuOMai : wareOf(f.sign), bikes = env.bikeAt.has(f), life = !(hash(s, 11) < 0.42), kind = f.flag & 15; // life: gen/life.js có thể đã bày bàn ghế, chậu cây ở mép phải
    const clear = (q) => { for (const k of [-e, 0, e]) if (env.onRoad(mx + f.nz * k + f.nx * q, mz - f.nx * k + f.nz * q, 0.1)) return false; return true; }; // nhà góc phố, nhà chéo: cả ba điểm mép hàng phải còn trên hè
    if (ware && pave > 1.2 && bw > 1.8 && clear(1) && (isTrade(f.sign) || hash(s, 202) < 0.25 + 0.5 * D)) {
      const n0 = g.count, eat = kind === 2 || kind === 3, out = bikes ? (pave > 3 ? 0.55 : 0.36) : eat ? 0.45 : Math.min(1, pave - 0.75), x1 = life ? e - 0.72 : e - 0.12; ware(g, { e, fh, s, out, x1 }); if (ware === tuOMai) hatDen(g, n0, 0.09); seal(g, n0, f.flag >> 4);
      if (isTrade(f.sign)) shade.push(mx + f.nx * out * 0.5, CURB, mz + f.nz * out * 0.5, Math.atan2(f.nx, f.nz), e * 0.95, out * 0.75);
    }
    // ----- biển số nhà, công tơ, rao vặt -----
    if (rd && rd.r.name >= 0 && bw > 1.6) { const n = String(houseNumber(rd, f)), w = 0.1, x = -e + 0.05, y = Math.min(2.35, fh * 0.68); g.rgb(1, 1, 1); for (let i = 0; i < n.length; i++) { const d = +n[i]; face(g, partUV(CELL.num, d / 10 + 0.002, d / 10 + 0.098), x + i * w, y, x + (i + 1) * w, y + 0.165, f.shop ? 0.03 : 0.02); } }
    if (old && !f.sign && hash(s, 204) < 0.3) { const x = (hash(s, 205) < 0.5 ? -1 : 1) * (e - 0.36); g.rgb(0.4, 0.41, 0.4).box(x - 0.27, 1.95, 0, x + 0.27, 2.45, 0.17, 'xXyY').rgb(0.95, 0.95, 0.95); face(g, partUV(CELL.bits, 0.254, 0.496), x - 0.27, 1.95, x + 0.27, 2.45, 0.17); }
    if ((f.gnd === L.SHOP + 1 || f.gnd === L.SHOP + 4 || f.gnd === L.DOOR) && hash(s, 206) < 0.5) { const a = Math.floor(hash(s, 207) * 3) / 3, x = (hash(s, 208) - 0.5) * (bw - 1.2); g.rgb(0.85, 0.85, 0.82); face(g, partUV(CELL.ads, a + 0.01, a + 0.32), x - 0.3, 1.25, x + 0.3, 1.7, 0.03); }
    // ----- cầu dắt xe trước cửa -----
    if (rd && rd.r.veh && !rd.r.elev && pave > 1.3 && pave < 9 && hash(s, 209) < (f.shop ? 0.15 : 0.34) && !env.onRoad(mx + f.nx * (pave - 0.35), mz + f.nz * (pave - 0.35), 0) && env.onRoad(mx + f.nx * (pave + 0.25), mz + f.nz * (pave + 0.25), 0)) {
      const w = 0.34 + hash(s, 210) * 0.24, z = pave - 0.03, z1 = z + 0.34, steel = hash(s, 211) < 0.45, y = -CURB + 0.012; steel ? g.rgb(0.2, 0.19, 0.18).gloss(0.25).mat(MAT.rust) : g.rgb(0.25, 0.24, 0.215).mat(MAT.concrete); g.quad([-w, y, z1], [w, y, z1], [w, 0.006, z], [-w, 0.006, z]).tri3([w, y, z1], [w, y, z], [w, 0.006, z]).tri3([-w, y, z], [-w, y, z1], [-w, 0.006, z]).gloss(0).mat();
    }
    // ----- chủ nhà tự lát lại đoạn hè trước cửa -----
    if (pave > 1.6 && pave < 7 && f.style !== ST.FRENCH && hash(s, 212) < 0.13 && clear(Math.min(pave - 0.42, 3.2))) { const k = hash(s, 213), z = Math.min(pave - 0.42, 3.2), a = e - 0.04; k < 0.45 ? g.rgb(0.36, 0.15, 0.09).mat(MAT.pave) : k < 0.75 ? g.rgb(0.4, 0.38, 0.33).mat(MAT.pave) : g.rgb(0.33, 0.32, 0.3).mat(MAT.concrete); g.quad([-a, 0.014, z], [a, 0.014, z], [a, 0.014, 0], [-a, 0.014, 0]).mat(); }
    if (f.style !== ST.TUBE && f.style !== ST.FRENCH && f.style !== ST.APART) { g.pop(); continue; }
    // ----- trên cao -----
    const top = f.floors, H = f.h;
    for (let i = 1; i < Math.min(top, 5); i++) { const u = acAt(f.fxs, i); if (u < 0 || bw < 2.6 || (f.style === ST.FRENCH && hash(s, 214) < 0.4)) continue; acUnit(g, (u - 0.5) * bw, i * fh + fh * 0.705); }
    if (hash(s, 215) < (f.style === ST.FRENCH ? 0.2 : 0.4)) { const x = (hash(s, 216) < 0.5 ? -1 : 1) * (e - 0.07), r = 0.045, c = hash(s, 217) < 0.55 ? [0.55, 0.55, 0.52] : [0.26, 0.15, 0.1]; g.rgb(...c).box(x - r, 0, 0.02, x + r, H - 0.3, 0.11, 'xXZ'); } // ống thoát nước mưa
    if ((zn === ZONE.old || zn === ZONE.city) && f.shop && top > 1 && hash(s, 218) < 0.62) { const y = fh * 1.0 + 0.03, d = hash(s, 219) * 0.12; g.rgb(0.014, 0.014, 0.017).quad([-e, y, 0.13], [0, y - 0.09 - d, 0.16], [0, y - 0.01 - d, 0.16], [-e, y + 0.08, 0.13]).quad([0, y - 0.09 - d, 0.16], [e, y, 0.13], [e, y + 0.08, 0.13], [0, y - 0.01 - d, 0.16]); } // bó cáp bắt dọc tường
    if (f.style === ST.TUBE && top > 1 && hash(s, 220) < 0.27) { const i = hash(s, 221) < 0.6 ? top - 1 : 1, y = Math.min(i * fh + fh * 0.97, H + 0.5), c = TIN[(hash(s, 222) * 4) | 0], o = 0.85 + hash(s, 223) * 0.35, a = e - 0.05; g.rgb(...c).mat(MAT.tin).quad([-a, y - 0.3, o], [a, y - 0.3, o], [a, y, 0.02], [-a, y, 0.02]).shade(0.45).quad([a, y - 0.32, o], [-a, y - 0.32, o], [-a, y - 0.02, 0.02], [a, y - 0.02, 0.02]).mat(); } // mái tôn che thêm
    if (f.style === ST.TUBE && top > 2 && bw > 2.6 && hash(s, 224) < 0.11) { // phòng cơi nới đua ra khỏi mặt nhà: vách tôn, cửa nhôm
      const i = 2 + ((hash(s, 225) * (top - 2)) | 0), y = i * fh + 0.02, h = fh * 0.86, a = e - 0.12, o = 0.95, c = hash(s, 226) < 0.5 ? TIN[(hash(s, 227) * 4) | 0] : PL[(f.tint + 4) % 12].map((v) => v * 0.8); g.rgb(...c).mat(hash(s, 226) < 0.5 ? MAT.tin : MAT.plaster).box(-a, y, 0, a, y + h, o, 'xXyZ').mat(); g.rgb(0.3, 0.31, 0.31).mat(MAT.tin).quad([-a - 0.1, y + h, o + 0.16], [a + 0.1, y + h, o + 0.16], [a + 0.1, y + h + 0.16, 0], [-a - 0.1, y + h + 0.16, 0]).mat(); g.rgb(0.95, 0.95, 0.95); for (const q of bw > 3.4 ? [-a * 0.5, a * 0.5] : [0]) face(g, partUV(CELL.bits, 0.504, 0.746), q - 0.55, y + h * 0.3, q + 0.55, y + h * 0.84, o + 0.012); }
    else if (kind === 3 && open && top > 1 && (f.up === 0 || f.up === 2) && hash(s, 228) < 0.55) { // quán tầng hai: dây đèn vàng dọc lan can
      const n0 = g.count, y = fh * 1.15 + 1.75, n = 6; g.rgb(1, 0.62, 0.24).glow(1); for (let k = 0; k < n; k++) { const x = -e + 0.4 + k * ((bw - 0.8) / (n - 1)), yy = y - 0.18 * Math.sin((k / (n - 1)) * Math.PI); g.box(x - 0.035, yy - 0.09, 0.72, x + 0.035, yy, 0.79, 'xXyZ'); } g.glow(0); seal(g, n0, Math.max(10, f.flag >> 4)); lamps.push(mx + f.nx, 5.5, mz + f.nz, 3.6, 3, closeHour(f.flag >> 4)); }
    g.pop();
  }
}
