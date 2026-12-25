// Ven Hồ Gươm quanh đầu cầu Thê Húc và dãy mặt phố nhìn thẳng ra vườn hoa đầu Đinh Tiên Hoàng: phần gờ khối thật mà lưới phố chung không có.
// Vị trí, chiều dài, hướng, số tầng, khoảng lùi: lấy từ bản đồ (mép hồ, tường rào, mặt bằng nhà). Kiểu gờ, ban công, mái hắt, diềm mái:
// biến thể kiến trúc minh hoạ, KHÔNG phải bản đo của từng căn. Gộp vào lưới gần/xa của ô phố nên không thêm lệnh vẽ nào.
import { MAT } from '../../core/geo.js';
import { hash } from '../../core/util.js';
import { CS, CURB } from '../data.js';

const CAU = [83.5, -215.5], CUOI = [37.5, -220], WATER_Y = -0.5;
const lech = (x, z) => { const dx = CUOI[0] - CAU[0], dz = CUOI[1] - CAU[1], L = Math.hypot(dx, dz), t = Math.max(-0.1, Math.min(1.1, ((x - CAU[0]) * dx + (z - CAU[1]) * dz) / L / L)); return Math.hypot(x - CAU[0] - dx * t, z - CAU[1] - dz * t); };

// Tường hai bên đầu cầu: bản đồ chỉ có đường tường, không có chiều cao. Dựng tường vôi thấp mũ ngói (1,45 m) cho cùng bộ với cổng, để từ bờ vẫn nhìn thấy cầu.
export function tuongDen(mx, mz) {
  if (Math.hypot(mx - 86, mz + 215.5) > 14) return null;
  return (g, ax, az, bx, bz, near) => {
    const L = Math.hypot(bx - ax, bz - az); g.push().move((ax + bx) / 2, CURB, (az + bz) / 2).rotY(Math.atan2(-(bz - az), bx - ax));
    const x = L / 2 + 0.06, bw = (y0, y1, d, f = 'xXzZ') => g.box(-x, y0, -d, x, y1, d, f);
    g.mat(MAT.stone).rgb(0.3, 0.29, 0.26); bw(0, 0.28, 0.24, 'xXYzZ'); g.mat(MAT.plaster).rgb(0.56, 0.52, 0.42); bw(0.28, 1.16, 0.17); g.rgb(0.5, 0.46, 0.37); bw(1.16, 1.24, 0.22, 'xXyzZ');
    g.mat(MAT.tile).rgb(0.17, 0.085, 0.06); for (const s of [1, -1]) g.quad([-x * s, 1.22, s * 0.3], [x * s, 1.22, s * 0.3], [x * s, 1.44, 0], [-x * s, 1.44, 0]);
    if (near) { g.rgb(0.12, 0.065, 0.05); bw(1.41, 1.48, 0.06, 'xXYzZ'); g.quad([x, 1.22, 0.3], [-x, 1.22, 0.3], [-x, 1.22, -0.3], [x, 1.22, -0.3]); }
    g.mat().pop();
  };
}

// Kè đá hai đầu cầu: tảng đậy mép (từng viên, so le chút ít) và mặt kè có ngấn nước sẫm.
export function boKe(ctx, env) {
  const { near, far, X0, Z0, inChunk } = env, cx = X0 + CS / 2, cz = Z0 + CS / 2; if (Math.hypot(cx - 62, cz + 210) > 110 + CS) return;
  for (const w of ctx.world.water) for (const ring of [w.p, ...(w.holes || [])]) for (let i = 0, n = ring.length; i < n; i += 2) {
    const ax = ring[i], az = ring[i + 1], bx = ring[(i + 2) % n], bz = ring[(i + 3) % n], L = Math.hypot(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2;
    if (L < 0.3 || Math.hypot(mx - 62, mz + 210) > 62) continue;
    let nx = (bz - az) / L, nz = -(bx - ax) / L; if (!ctx.isWater(mx + nx * 0.4, mz + nz * 0.4)) { nx = -nx; nz = -nz; }
    const m = Math.max(1, Math.round(L / 1.15)), dx = (bx - ax) / L, dz = (bz - az) / L, nhom = (a, b) => { let k = 0; for (let q = a; q < b; q++) if (inChunk(ax + (dx * L * (q + 0.5)) / m, az + (dz * L * (q + 0.5)) / m)) k++; return k > (b - a) / 2; };
    for (const [g, st] of [[near, 1], [far, 5]]) for (let k = 0; k < m; k += st) {
      const e = Math.min(m, k + st); if (!nhom(k, e)) continue; const s0 = (L * k) / m, s1 = (L * e) / m, c = (s0 + s1) / 2, x = ax + dx * c, z = az + dz * c; if (lech(x, z) < 1.9) continue;
      const h = hash(i * 61 + k, 3), hw = (s1 - s0) / 2 - (st === 1 ? 0.012 : 0), up = st === 1 ? h * 0.012 : 0, out = 0.09 + (st === 1 ? h * 0.02 : 0);
      g.push().move(x - X0, 0, z - Z0).rotY(Math.atan2(nx, nz));
      g.mat(MAT.ke).rgb(0.36, 0.345, 0.31).shade(0.9 + h * 0.2).box(-hw, CURB - 0.09, -0.3, hw, CURB + 0.045 + up, out, st === 1 ? 'xXYzZy' : 'YzZ');
      g.rgb(0.3, 0.29, 0.26).quad([-hw - 0.012, WATER_Y - 0.4, 0.045], [hw + 0.012, WATER_Y - 0.4, 0.045], [hw + 0.012, CURB - 0.08, 0.03], [-hw - 0.012, CURB - 0.08, 0.03]);
      g.mat().pop();
    }
  }
}

// Những đoạn phố có dãy mặt nhà nhìn từ tuyến dạo. Mỗi đoạn khai theo đường mặt nhà a → b (toạ độ thế giới) và `sau`: lấy mặt nhà nằm trong khoảng ấy phía sau
// đường (bên trái khi đi từ a tới b) và quay ra đường. Muốn thêm phố thì thêm một dòng, đừng thêm điều kiện toạ độ vào matPho.
// Công trình dựng tay không có trong bld.fronts (khối bản đồ đã được thay) nên không bị đắp gờ chồng lên.
export const DAY_NHA = [
  { ten: 'Đinh Tiên Hoàng, đối diện cổng đền', a: [176, -160], b: [176, -275], sau: 16, huong: 0.9 },
  { ten: 'Đinh Tiên Hoàng, mặt bắc quảng trường', a: [93, -340], b: [-34, -359], sau: 9, huong: 0.9 },
];
export const thuocDay = (x, z, nx, nz) => DAY_NHA.find(({ a, b, sau, huong }) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, t = (x - a[0]) * dx + (z - a[1]) * dz, d = -(x - a[0]) * dz + (z - a[1]) * dx; return t >= 0 && t <= L && d >= 0 && d <= sau && nx * dz - nz * dx > huong; });

// Dãy mặt nhà quay ra đường: gom gian thành căn 1-2 gian; mỗi căn có trụ ngăn, gờ tầng, ban công hay lô gia, mái hắt, đường nóc cao thấp riêng.
export function matPho(env, PAL) {
  const { near, far, X0, Z0, bld } = env, can = []; let c = null;
  for (const f of bld.fronts) {
    const mx = (f.x0 + f.x1) / 2, mz = (f.z0 + f.z1) / 2; if (!thuocDay(mx, mz, f.nx, f.nz)) { c = null; continue; }
    if (c && c.b === f.b && c.f.length < c.n && Math.abs(c.f[0].nx - f.nx) < 0.02) c.f.push(f); else can.push(c = { b: f.b, f: [f], n: hash(f.seed, 201) < 0.45 ? 1 : 2 });
  }
  for (const u of can) {
    const f = u.f[0], l = u.f.at(-1), W = u.f.length * f.w, s = f.seed, fh = f.fh, H = f.h, mx = (f.x0 + l.x1) / 2, mz = (f.z0 + l.z1) / 2, g0 = PAL[f.tint] || [0.5, 0.48, 0.42], lum = g0[0] * 0.3 + g0[1] * 0.59 + g0[2] * 0.11, t = g0.map((v, i) => (lum + (v - lum) * (f.style === 13 ? 0.7 : 0.42)) * [0.86, 0.83, 0.76][i]), kieu = f.style === 13 ? 1 : f.style === 14 ? 3 : hash(s, 202) < 0.5 ? 0 : hash(s, 203) < 0.5 ? 2 : 4;
    const mau = (g, k) => g.rgb(t[0] * k, t[1] * k, t[2] * k), hw = W / 2;
    for (const g of [near, far]) {
      const N = g === near; g.push().move(mx - X0, CURB, mz - Z0).rotY(Math.atan2(f.nx, f.nz)).mat(MAT.plaster);
      const top = H + 0.95 + Math.floor(hash(s, 204) * 3) * 0.42;
      if (kieu === 1) { mau(g, 1.12).box(-hw, H - 0.1, -0.02, hw, H + 0.06, 0.36, 'xXYyZ'); mau(g, 1.04).box(-hw, H - 0.24, -0.02, hw, H - 0.1, 0.2, 'xXyZ'); // nhà kiểu Pháp: giữ nguyên tường hoa của lưới phố, chỉ thêm gờ mái hai nấc
      } else {
        for (const e of [-1, 1]) { mau(g, 0.8); g.box(e * hw - 0.13, fh * 0.98, -0.02, e * hw + 0.13, top, 0.17, 'xXYZ'); } // trụ ngăn hai căn
        mau(g, 0.9).box(-hw + 0.13, H + 0.1, -0.2, hw - 0.13, top - 0.12, 0.1, 'YZz'); mau(g, 1.05).box(-hw, top - 0.12, -0.24, hw, top, 0.24, 'xXYyZz'); mau(g, 0.95).box(-hw, H - 0.06, -0.02, hw, H + 0.12, 0.34, 'xXYyZ'); // tường chắn mái, gờ nóc
        g.rgb(0.015, 0.016, 0.018); g.mat(); g.quad([-hw, H - 0.42, 0.025], [hw, H - 0.42, 0.025], [hw, H - 0.06, 0.025], [-hw, H - 0.06, 0.025]); g.mat(MAT.plaster); // bóng dưới gờ nóc
      }
      for (let i = 1; i < f.floors; i++) {
        const y = i * fh; mau(g, 0.98).box(-hw + 0.13, y - 0.1, -0.02, hw - 0.13, y + 0.06, kieu === 1 ? 0.16 : 0.1, 'YyZ'); if (kieu === 1 || kieu === 3) continue;
        // ban công: sàn đua, khoảng tối dưới sàn, lan can đặc hoặc chấn song. Ba tầng đầu bản gần đã có ban công của lưới phố chung nên chỉ thêm ở bản xa và các tầng trên.
        if (N && i <= 3 && (f.up === 0 || f.up === 2 || f.up === 4 || f.up === 3)) continue;
        const a = -hw + 0.24, b = hw - 0.24, d = kieu === 4 ? 0.55 : 0.8, yb = y + fh * 0.15;
        g.rgb(0.4, 0.39, 0.36).box(a, yb - 0.12, 0, b, yb, d, 'xXyYZ'); g.mat().rgb(0.02, 0.021, 0.022).quad([a, yb - 0.62, 0.02], [b, yb - 0.62, 0.02], [b, yb - 0.12, 0.02], [a, yb - 0.12, 0.02]);
        if (kieu === 0) mau(g.mat(MAT.plaster), 0.86).box(a, yb, d - 0.09, b, yb + 0.85, d, 'xXYzZ'); else { g.rgb(0.035, 0.04, 0.045); for (const y1 of [0.42, 0.84]) g.box(a, yb + y1, d - 0.05, b, yb + y1 + 0.05, d, 'YzZ'); if (N) for (let q = 0, m = Math.round((b - a) / 0.45); q <= m; q++) g.box(a + ((b - a - 0.03) * q) / m, yb, d - 0.04, a + ((b - a - 0.03) * q) / m + 0.03, yb + 0.86, d - 0.01, 'xXZ'); }
        g.mat(MAT.plaster);
      }
      // mái hắt tầng trệt: tôn hoặc bạt, mỗi căn một cao độ; phía dưới là khoảng tối
      if (f.shop && hash(s, 206) < 0.75) { const y = fh * (0.96 + hash(s, 207) * 0.05), o = 0.9 + hash(s, 208) * 0.5, p = hash(s, 209); g.mat(MAT.tin).rgb(...(p < 0.35 ? [0.05, 0.13, 0.25] : p < 0.6 ? [0.06, 0.17, 0.1] : p < 0.8 ? [0.3, 0.29, 0.27] : [0.3, 0.05, 0.035])); g.quad([-hw + 0.15, y - 0.3, o], [hw - 0.15, y - 0.3, o], [hw - 0.15, y, 0.02], [-hw + 0.15, y, 0.02]); g.shade(0.5).quad([hw - 0.15, y - 0.3, o], [-hw + 0.15, y - 0.3, o], [-hw + 0.15, y, 0.02], [hw - 0.15, y, 0.02]); }
      g.mat().pop();
    }
  }
}
